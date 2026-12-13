/**
 * Stick Rōnin 3D — Mesa AR 卓 (SRXR, 10 dic 2026)
 *
 * Realidad mixta para Meta Quest 3 (WebXR `immersive-ar` con passthrough): el mapa del juego
 * aparece en miniatura encima de una mesa real, como un diorama.
 *
 * Idea clave: NO se mueve ni se escala el mundo del juego. La física, la IA y el dibujo siguen
 * en metros de juego. Lo que se escala es la cámara: va colgada de un grupo «rig» cuya matriz es
 * la INVERSA del tablero (juego → habitación). Three.js multiplica la pose de los ojos por la
 * matriz del padre de la cámara, así que el mundo se ve a escala `ARM.scale` sobre la mesa.
 * Todo lo que cuelga del rig (retícula, HUD, panel de menús) vive en metros REALES.
 *
 *   tablero (juego → real):  real = T(pos) · Ry(yaw) · S(scale) · T(−center) · juego
 *   rig     (real → juego):  inversa del tablero
 *
 * Partes:
 *  - Lógica pura (exportada, con tests): matrices del tablero, mando XR → mando virtual
 *    «standard», dirección de la cabeza → camYaw, agarre a una y dos manos, seguir al rōnin,
 *    planos de recorte del diorama.
 *  - `createTable(opts)`: sesión WebXR, hit-test, anclas, retícula, base del diorama, recorte,
 *    HUD y panel de menús en el mundo (CanvasTexture), etiquetas 3D (危, 忍殺, 箱…) y vibración.
 */

export const ARM_DEFAULTS = {
  scale: 1 / 45, // 1 m de juego = 2,2 cm en la mesa (el rōnin mide ~4 cm)
  minScale: 1 / 70, // tope de lejos: más pequeño no se juega (el rōnin, ~4 cm)
  maxScale: 1 / 12,
  size: 1.2, // lado del tablero en la mesa (m reales)
  baseDepth: 3.2, // grosor de la peana bajo el suelo (m de juego)
  follow: 'auto', // 'auto' | true | false: el tablero se desplaza para tener al rōnin en el centro
  followK: 2.2, // rapidez del seguimiento (1/s)
  charK: 1.5, // el rōnin se dibuja más grande en AR (a 1/45 mide ~6 cm)
  labelK: 1.7, // y las etiquetas (危, 忍殺, 箱…)
  fb: 0.9, // framebufferScaleFactor
  hudH: 0.02, // altura del HUD sobre el suelo del mapa (m reales)
  zoomSpeed: 0.9, // zoom con el stick derecho (×/s)
  snap: Math.PI / 2, // giro del mapa con el stick derecho: cuartos de vuelta, la zona de la mesa no se mueve
  grow: 1.6, // s que tarda el mapa en montarse desde el centro
  shakeK: 0.35, // temblor: mueve el tablero (nunca la cabeza)
};

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

/* ------------------------------------------------------------------ */
/* Lógica pura                                                          */
/* ------------------------------------------------------------------ */

/** Matriz 4×4 (column-major, como THREE.Matrix4.elements) juego → real. */
export function boardMatrix(b) {
  const s = b.scale,
    c = Math.cos(b.yaw),
    n = Math.sin(b.yaw);
  const [px, py, pz] = b.pos,
    [cx, cy, cz] = b.center;
  // R·S·T(−center): columnas de la rotación escaladas; traslación = pos − R·S·center
  const tx = px - s * (c * cx + n * cz),
    ty = py - s * cy,
    tz = pz - s * (-n * cx + c * cz);
  return [s * c, 0, -s * n, 0, 0, s, 0, 0, s * n, 0, s * c, 0, tx, ty, tz, 1];
}

/** Inversa de boardMatrix: real → juego (la matriz del rig de la cámara). */
export function rigMatrix(b) {
  const k = 1 / b.scale,
    c = Math.cos(b.yaw),
    n = Math.sin(b.yaw);
  const [px, py, pz] = b.pos,
    [cx, cy, cz] = b.center;
  // juego = center + (1/s)·Ry(−yaw)·(real − pos)
  const tx = cx - k * (c * px - n * pz),
    ty = cy - k * py,
    tz = cz - k * (n * px + c * pz);
  return [k * c, 0, k * n, 0, 0, k, 0, 0, -k * n, 0, k * c, 0, tx, ty, tz, 1];
}

/** Aplica una matriz column-major a un punto. */
export function applyM(m, p) {
  return [
    m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12],
    m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13],
    m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14],
  ];
}

/** Dirección real (p. ej. hacia donde miras) → camYaw del juego (adelante = (sin, cos)). */
export function realDirToCamYaw(dir, boardYaw) {
  const c = Math.cos(boardYaw),
    n = Math.sin(boardYaw);
  // Ry(−yaw)·dir
  const gx = c * dir[0] - n * dir[2],
    gz = n * dir[0] + c * dir[2];
  if (Math.hypot(gx, gz) < 1e-6) return null; // mirando justo hacia abajo/arriba: no cambiar
  return Math.atan2(gx, gz);
}

/** Yaw de una dirección real (para orientar el tablero hacia donde miras). */
export function yawOf(dir) {
  return Math.atan2(dir[0], dir[2]);
}

/** Adelante (−Z) de un cuaternión [x,y,z,w]. */
export function quatForward(q) {
  const [x, y, z, w] = q;
  return [-(2 * (x * z + w * y)), -(2 * (y * z - w * x)), -(1 - 2 * (x * x + y * y))];
}

/**
 * «Adelante» de la cabeza sobre el suelo, también asomado encima de la mesa: mirando hacia abajo, el adelante
 * casi no tiene parte horizontal (y se da la vuelta al pasar de la vertical); ahí manda la coronilla.
 */
export function headDir(q) {
  const [x, y, z, w] = q,
    f = quatForward(q),
    up = [2 * (x * y - w * z), 1 - 2 * (x * x + z * z), 2 * (y * z + w * x)],
    k = Math.max(0, -f[1]);
  return [f[0] + up[0] * k, 0, f[2] + up[2] * k];
}

/** Yaw (giro sobre Y) de un cuaternión, a partir de su adelante. */
export function quatYaw(q) {
  const f = quatForward(q);
  return Math.atan2(f[0], f[2]);
}

const btn = (gp, i) => !!(gp && gp.buttons && gp.buttons[i] && (gp.buttons[i].pressed || gp.buttons[i].value > 0.5));
const ax = (gp, i) => (gp && gp.axes && Number.isFinite(gp.axes[i]) ? gp.axes[i] : 0);

/**
 * Mandos del Quest (mapeo `xr-standard`: gatillo 0, agarre 1, stick 3, A/X 4, B/Y 5; stick en ejes 2/3)
 * → mando virtual con el mapeo «standard» del juego (PAD_DEF):
 *   A(0)=SALTO, B(1)=LANZAR/dash, X(2)=ATACAR, Y(3)=cambiar arma, RB(5)=GANCHO, Start(9)=pausa.
 *   Derecho: gatillo = atacar, A = salto, B = lanzar.  Izquierdo: gatillo = gancho, X = arma, Y = pausa.
 *   Stick izquierdo = mover (ejes 0/1). Agarres y stick derecho son del tablero (no van al juego).
 */
export function xrToPad(sources) {
  let L = null,
    R = null;
  for (const s of sources || []) {
    if (!s || !s.gamepad) continue;
    if (s.handedness === 'left') L = s.gamepad;
    else if (s.handedness === 'right') R = s.gamepad;
    else if (!R) R = s.gamepad;
  }
  if (!L && !R) return null;
  const b = new Array(17).fill(false);
  b[0] = btn(R, 4);
  b[1] = btn(R, 5);
  b[2] = btn(R, 0);
  b[3] = btn(L, 4);
  b[5] = btn(L, 0);
  b[9] = btn(L, 5);
  // sin mando izquierdo (p. ej. solo el derecho): el stick derecho mueve
  const mv = L || R;
  return {
    id: 'xr-quest',
    index: 99,
    mapping: 'standard',
    connected: true,
    buttons: b.map((p) => ({ pressed: p, value: p ? 1 : 0 })),
    axes: [ax(mv, 2), ax(mv, 3), 0, 0],
  };
}

/** Lo que el tablero lee de los mandos (fuera del juego). */
export function xrBoardInput(sources) {
  const o = { gripL: false, gripR: false, rx: 0, ry: 0, stickL: false, stickR: false, trig: false };
  let hasL = false;
  for (const s of sources || []) {
    const g = s && s.gamepad;
    if (!g) continue;
    if (s.handedness === 'left') {
      hasL = true;
      o.gripL = btn(g, 1);
      o.stickL = btn(g, 3);
    } else {
      o.gripR = btn(g, 1);
      o.stickR = btn(g, 3);
      o.rx = ax(g, 2);
      o.ry = ax(g, 3);
      o.trig = btn(g, 0) || btn(g, 4);
    }
  }
  if (!hasL) {
    o.rx = 0;
    o.ry = 0;
  } // con un solo mando, su stick mueve al rōnin
  return o;
}

/**
 * Agarre del tablero. `s0` = estado al empezar (tablero y manos), `now` = manos ahora.
 * Una mano: el tablero sigue a la mano (posición y giro). Dos manos: además escala con la distancia.
 * manos: {p:[x,y,z], yaw}
 */
export function grabSolve(s0, now, cfg = ARM_DEFAULTS) {
  const b = s0.board;
  if (s0.hands.length >= 2 && now.length >= 2) {
    const [a0, b0] = s0.hands,
      [a1, b1] = now;
    const m0 = mid(a0.p, b0.p),
      m1 = mid(a1.p, b1.p);
    const d0 = Math.hypot(b0.p[0] - a0.p[0], b0.p[2] - a0.p[2]) || 1e-3,
      d1 = Math.hypot(b1.p[0] - a1.p[0], b1.p[2] - a1.p[2]) || 1e-3;
    const g0 = Math.atan2(b0.p[0] - a0.p[0], b0.p[2] - a0.p[2]),
      g1 = Math.atan2(b1.p[0] - a1.p[0], b1.p[2] - a1.p[2]);
    const dy = g1 - g0;
    const rel = rotY(sub(b.pos, m0), dy);
    return {
      pos: [m1[0] + rel[0], b.pos[1] + (m1[1] - m0[1]), m1[2] + rel[2]],
      yaw: b.yaw + dy,
      scale: clamp((b.scale * d1) / d0, cfg.minScale, cfg.maxScale),
      center: b.center.slice(),
    };
  }
  const h0 = s0.hands[0],
    h1 = now[0];
  const dy = h1.yaw - h0.yaw;
  const rel = rotY(sub(b.pos, h0.p), dy);
  return { pos: [h1.p[0] + rel[0], h1.p[1] + rel[1], h1.p[2] + rel[2]], yaw: b.yaw + dy, scale: b.scale, center: b.center.slice() };
}
const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
/** Gira un vector sobre Y en el mismo sentido que Ry(a) de three.js. */
export function rotY(v, a) {
  const c = Math.cos(a),
    n = Math.sin(a);
  return [c * v[0] + n * v[2], v[1], -n * v[0] + c * v[2]];
}

/** Medio lado de la ventana del diorama en metros de juego. */
export function windowHalf(scale, size) {
  return size / 2 / scale;
}

/** ¿Hay que seguir al rōnin? 'auto': solo si el mapa no cabe en el tablero. */
export function followOn(mode, half, bound) {
  if (mode === true || mode === false) return mode;
  return half < bound + 0.5;
}

/**
 * Centro de la ventana: se acerca suavemente al rōnin y no deja ver fuera del mapa.
 * Si el mapa cabe entero, se queda en el centro del mapa.
 */
export function followCenter(center, target, dt, k, half, bound, on) {
  const [hx, hz] = pair(half);
  const lx = Math.max(0, bound - hx),
    lz = Math.max(0, bound - hz);
  const tx = on ? clamp(target[0], -lx, lx) : 0,
    tz = on ? clamp(target[2], -lz, lz) : 0;
  const a = 1 - Math.exp(-k * dt);
  return [center[0] + (tx - center[0]) * a, center[1], center[2] + (tz - center[2]) * a];
}
/** medio lado: un número (cuadrado) o [x, z] */
const pair = (h) => (Array.isArray(h) ? h : [h, h]);

/**
 * Planos de recorte del diorama en coordenadas de juego: 4 paredes verticales alrededor de la
 * ventana y un suelo bajo la peana. Formato three.js Plane: normal·p + constant ≥ 0 se ve.
 * El orden importa: el borde deshecho (EDGE_GLSL) lee de aquí las distancias a cada lado.
 */
export function clipPlanes(center, half, floorY) {
  const [cx, , cz] = center,
    [hx, hz] = pair(half);
  return [
    { n: [1, 0, 0], c: -(cx - hx) },
    { n: [-1, 0, 0], c: cx + hx },
    { n: [0, 0, 1], c: -(cz - hz) },
    { n: [0, 0, -1], c: cz + hz },
    { n: [0, 1, 0], c: -floorY },
  ];
}

/** ¿Toca la ventana un círculo (x, z, radio) del juego? Decide qué se dibuja en AR: nunca la mirada. */
export function inWindow(center, half, x, z, r = 0) {
  const [hx, hz] = pair(half);
  return Math.abs(x - center[0]) <= hx + r && Math.abs(z - center[2]) <= hz + r;
}

/* ---- sala y zona de juego ---- */

export const ZONE_DEF = { min: 0.35, max: 2, drag: 0.1, view: 16, yMin: 0.25, yMax: 1.4 };

/**
 * Qué hacer con la sala. o = {t: s a la vista, planes: nº de planos, can: ¿se puede escanear?}
 * st = {asked, doneT}. Los planos tardan en llegar: se esperan 3 s antes de decir que no hay sala.
 */
export function roomStep(st, o) {
  if (o.planes > 0) return 'lista';
  if (st.asked) {
    if (st.doneT != null) return o.t - st.doneT > 4 ? 'sin-sala' : 'esperar';
    return o.t - (st.askT || 0) > 20 ? 'sin-sala' : 'escaneando';
  }
  if (o.t < 3) return 'esperar';
  return o.can ? 'escanear' : 'sin-sala';
}

const toYaw = (p, yaw) => {
  const c = Math.cos(yaw),
    n = Math.sin(yaw);
  return [c * p[0] - n * p[1], n * p[0] + c * p[1]];
};
const fromYaw = (p, yaw) => toYaw(p, -yaw);

/** ¿Punto [x,z] dentro del polígono? */
export function inPoly(p, poly) {
  let ok = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i],
      b = poly[j];
    if (a[1] > p[1] !== b[1] > p[1] && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) ok = !ok;
  }
  return ok;
}

/** Giro del lado más largo de la mesa, en el cuarto de vuelta más cercano a hacia donde miras. */
export function polyYaw(poly, look) {
  let best = 0,
    ang = look;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i],
      b = poly[(i + 1) % poly.length],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l > best) {
      best = l;
      ang = Math.atan2(b[0] - a[0], b[1] - a[1]);
    }
  }
  const q = Math.PI / 2;
  return ang + Math.round((look - ang) / q) * q;
}

/** El rectángulo más grande que cabe en la mesa con ese giro. poly = [[x,z]…] reales → {x,z,yaw,w,d} */
export function fitZone(poly, yaw, near, o = ZONE_DEF) {
  const q = poly.map((p) => toYaw(p, yaw));
  let x0 = 1e9,
    x1 = -1e9,
    z0 = 1e9,
    z1 = -1e9;
  for (const p of q) {
    x0 = Math.min(x0, p[0]);
    x1 = Math.max(x1, p[0]);
    z0 = Math.min(z0, p[1]);
    z1 = Math.max(z1, p[1]);
  }
  const N = 32,
    cw = (x1 - x0) / N,
    ch = (z1 - z0) / N;
  if (!(cw > 0) || !(ch > 0)) return null;
  const e = 1e-4,
    // una casilla vale si sus 4 esquinas (un pelo hacia dentro) están en la mesa
    cell = (i, j) => {
      for (const a of [e, 1 - e]) for (const b of [e, 1 - e]) if (!inPoly([x0 + (i + a) * cw, z0 + (j + b) * ch], q)) return false;
      return true;
    };
  const H = new Array(N).fill(0);
  let best = null,
    area = 0;
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) H[i] = cell(i, j) ? H[i] + 1 : 0;
    for (let i = 0; i < N; i++) {
      let h = H[i];
      for (let k = i; k < N && h > 0; k++) {
        h = Math.min(h, H[k]);
        const A = h * ch * (k - i + 1) * cw;
        if (A > area + 1e-9) {
          area = A;
          best = [x0 + i * cw, x0 + (k + 1) * cw, z0 + (j - h + 1) * ch, z0 + (j + 1) * ch];
        }
      }
    }
  }
  if (!best) return null;
  let [a0, a1, b0, b1] = best;
  // mesa enorme: como mucho 2 m, cerca de donde apuntas
  const n = near ? toYaw(near, yaw) : [(a0 + a1) / 2, (b0 + b1) / 2];
  const lim = (lo, hi, c) => {
    if (hi - lo <= o.max) return [lo, hi];
    const m = clamp(c, lo + o.max / 2, hi - o.max / 2);
    return [m - o.max / 2, m + o.max / 2];
  };
  [a0, a1] = lim(a0, a1, n[0]);
  [b0, b1] = lim(b0, b1, n[1]);
  return rectOf(a0, a1, b0, b1, yaw);
}
function rectOf(a0, a1, b0, b1, yaw) {
  const c = fromYaw([(a0 + a1) / 2, (b0 + b1) / 2], yaw);
  return { x: c[0], z: c[1], yaw, w: a1 - a0, d: b1 - b0 };
}
/** Esquinas reales [x,z] de una zona. */
export function zoneCorners(Z) {
  const c = toYaw([Z.x, Z.z], Z.yaw);
  return [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map((k) => fromYaw([c[0] + (k[0] * Z.w) / 2, c[1] + (k[1] * Z.d) / 2], Z.yaw));
}

/** Zona dibujada de esquina a esquina. Con mesa, se encoge hasta no salirse. null = demasiado pequeña. */
export function dragZone(p0, p1, yaw, poly, o = ZONE_DEF) {
  const a = toYaw(p0, yaw),
    b = toYaw(p1, yaw);
  const mk = (k) => {
    const ex = clamp((b[0] - a[0]) * k, -o.max, o.max),
      ez = clamp((b[1] - a[1]) * k, -o.max, o.max);
    return rectOf(Math.min(a[0], a[0] + ex), Math.max(a[0], a[0] + ex), Math.min(a[1], a[1] + ez), Math.max(a[1], a[1] + ez), yaw);
  };
  let Z = mk(1);
  if (poly && !zoneCorners(Z).every((c) => inPoly(c, poly))) {
    let lo = 0,
      hi = 1;
    for (let i = 0; i < 12; i++) {
      const m = (lo + hi) / 2;
      if (zoneCorners(mk(m)).every((c) => inPoly(c, poly))) lo = m;
      else hi = m;
    }
    Z = mk(lo);
  }
  return Z.w < o.min || Z.d < o.min ? null : Z;
}

/** Límites del zoom: de lejos nunca se ve fuera del mapa ni más pequeño que cfg.minScale; de cerca, al menos 16 m de mapa. */
export function zoomRange(Z, bound, cfg = ARM_DEFAULTS) {
  const min = Math.max(cfg.minScale, Math.max(Z.w, Z.d) / (2 * bound)),
    max = Math.max(min, Math.min(cfg.maxScale, Math.min(Z.w, Z.d) / ZONE_DEF.view));
  return { min, max };
}

/* ---- borde del mapa: se deshace en piezas y tinta, no en un corte recto ----
 * Va dentro de los trozos de three que recortan con planos, así que solo existe con los 5 planos de la Mesa AR:
 * fuera de AR el sombreador que se compila es el de siempre.
 *   SR_SHARD: la malla trae el centro de cada pedazo (atributo arC) → los pedazos se encogen, giran y se separan.
 *   SR_TILE:  sin ese atributo → losas que se encogen, recortadas por píxel.
 *   nada:     personajes y efectos → se deshacen en grano de tinta. */
export const EDGE_GLSL = `
vec2 srEdge(vec3 p){
  vec4 d=vec4(clippingPlanes[0].w-dot(p,clippingPlanes[0].xyz),clippingPlanes[1].w-dot(p,clippingPlanes[1].xyz),clippingPlanes[2].w-dot(p,clippingPlanes[2].xyz),clippingPlanes[3].w-dot(p,clippingPlanes[3].xyz));
  vec2 W=vec2(d.x+d.y,d.z+d.w);float S=max(min(W.x,W.y),1e-4),B=.1*S,r=.2*S;
  vec2 m=vec2(min(d.x,d.y),min(d.z,d.w)),q=max(vec2(r)-m,0.);
  float e=min(min(m.x,m.y),r-length(q));
  vec2 t=vec2(d.x-d.y,d.z-d.w)/S*3.1;
  e-=B*.5*(.5+.5*sin(t.x*2.3+1.4*sin(t.y*1.9))*sin(t.y*2.7+1.1*sin(t.x*1.6)+1.));
  return vec2(e/B,B);}
float srH(vec3 p){p=fract(p*vec3(.1031,.11369,.13787));p+=dot(p,p.yzx+19.19);return fract((p.x+p.y)*p.z);}
`;

/* movimiento reducido: los pedazos solo se encogen y el mapa aparece de golpe */
const CALM = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export function installEdge(THREE, calm = CALM) {
  const C = THREE.ShaderChunk;
  if (!C || C.__srEdge) return false;
  C.__srEdge = 1;
  const orig = C.clipping_planes_fragment;
  C.clipping_planes_pars_vertex = `#if NUM_CLIPPING_PLANES > 0
varying vec3 vClipPosition;
#endif
#if NUM_CLIPPING_PLANES > 4 && defined( SR_SHARD )
uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
attribute vec3 arC;
${EDGE_GLSL}
#endif`;
  C.clipping_planes_vertex = `#if NUM_CLIPPING_PLANES > 4 && defined( SR_SHARD )
{ vec4 srC=vec4(arC,1.);
#ifdef USE_INSTANCING
srC=instanceMatrix*srC;
#endif
vec4 srV=modelViewMatrix*srC;vec2 srE=srEdge(-srV.xyz);
if(srE.x<1.){
  float a=srH(floor(srC.xyz*7.)+3.),b=srH(floor(srC.zxy*9.)+17.);
  float g=clamp((1.-srE.x)*(1.+.7*a),0.,1.);g=g*g*(3.-2.*g);
  vec3 q=mvPosition.xyz-srV.xyz,ax=normalize(vec3(a-.5,b-.5,.35));float mv=${calm ? '0.' : '1.'},th=mv*g*(b-.5)*3.4;
  q=q*cos(th)+cross(ax,q)*sin(th)+ax*dot(ax,q)*(1.-cos(th));
  vec3 up=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);
  mvPosition.xyz=srV.xyz+q*(1.-g)+mv*(up*srE.y*g*(a*1.1-.45)+cross(up,ax)*srE.y*g*(b-.5)*.5);
  gl_Position=projectionMatrix*mvPosition;}}
#endif
#if NUM_CLIPPING_PLANES > 0
vClipPosition = - mvPosition.xyz;
#endif`;
  C.clipping_planes_pars_fragment += `
#if NUM_CLIPPING_PLANES > 4
${EDGE_GLSL}
#endif`;
  C.clipping_planes_fragment = `#if NUM_CLIPPING_PLANES > 4
#define SR_EDGE
float srK=1.;
{ if(dot(vClipPosition,clippingPlanes[4].xyz)>clippingPlanes[4].w)discard;
  srK=srEdge(vClipPosition).x;
#ifdef SR_SHARD
  if(srK<-.35)discard;
#else
  if(srK<=0.)discard;
  if(srK<1.){
    float s2=dot(viewMatrix[0].xyz,viewMatrix[0].xyz);
    if(s2>1e-9){
      vec3 w=((-vClipPosition-viewMatrix[3].xyz)*mat3(viewMatrix))/s2;
#ifdef SR_TILE
      vec3 nn=abs(normalize(cross(dFdx(w),dFdy(w)))),c=w/.95+.013,f=abs(fract(c)-.5)*2.*step(nn,vec3(.6));
      float g=clamp((1.-srK)*(1.+.7*srH(floor(c)+40.)),0.,1.);
      if(max(f.x,max(f.y,f.z))>1.-g*g*(3.-2.*g))discard;
#else
      if(srH(floor(w*16.)+200.)>srK*1.4)discard;
#endif
    }else if(srK<.35)discard;
  }
#endif
  srK=clamp(srK,0.,1.);}
#else
${orig}
#endif`;
  // el papel se quema en tinta, con un hilo rojo en la punta
  C.fog_fragment += `
#ifdef SR_EDGE
#ifdef SR_SHARD
#define SR_RED .22
#else
#define SR_RED .75
#endif
gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.07,.055,.05),(1.-srK)*.6);
gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.784,.063,.18),smoothstep(.3,.05,srK)*SR_RED);
#endif`;
  return true;
}

/**
 * Centro del pedazo de cada triángulo (malla sin índices): los triángulos vecinos, por casillas de `cell` m,
 * comparten centro y se mueven juntos.
 */
export function shardCenters(pos, cell = 0.7) {
  const n = pos.length / 9,
    out = new Float32Array(pos.length),
    by = new Map(),
    key = new Array(n);
  for (let t = 0; t < n; t++) {
    const o = t * 9,
      c = [0, 1, 2].map((a) => (pos[o + a] + pos[o + 3 + a] + pos[o + 6 + a]) / 3);
    const k = (key[t] = c.map((v) => Math.floor(v / cell)).join());
    const g = by.get(k) || [0, 0, 0, 0];
    for (let a = 0; a < 3; a++) g[a] += c[a];
    g[3]++;
    by.set(k, g);
  }
  for (let t = 0; t < n; t++) {
    const g = by.get(key[t]);
    for (let v = 0; v < 3; v++) for (let a = 0; a < 3; a++) out[t * 9 + v * 3 + a] = g[a] / g[3];
  }
  return out;
}

/** Zoom suave con el stick (escala multiplicativa, con límites). */
export function zoomScale(scale, stickY, dt, cfg = ARM_DEFAULTS) {
  if (Math.abs(stickY) < 0.25) return scale;
  return clamp(scale * Math.exp(-stickY * cfg.zoomSpeed * dt), cfg.minScale, cfg.maxScale);
}

/** Giro por pasos con el stick: devuelve {d, armed}. */
export function snapTurn(rx, armed, step) {
  if (armed && Math.abs(rx) > 0.7) return { d: rx > 0 ? -step : step, armed: false };
  if (Math.abs(rx) < 0.3) return { d: 0, armed: true };
  return { d: 0, armed };
}

/* ------------------------------------------------------------------ */
/* Menú 3D (metros reales). Plano local del panel: x derecha, y arriba, */
/* z hacia ti. Origen en el centro del panel.                           */
/* ------------------------------------------------------------------ */

export const MENU_DEF = {
  W: 0.5, // ancho del panel
  maxH: 0.56, // alto máximo (lo que no cabe se desplaza)
  pad: 0.018,
  gap: 0.009,
  head: 0.072, // título y subtítulo
  foot: 0.03, // ayuda de controles
  cardW: 0.15, // carta de bendición (alto ×1,4)
  btnH: 0.048,
  dist: 0.46, // distancia del panel a la cabeza (al alcance de la mano)
  drop: 0.2, // por debajo de los ojos
};

/**
 * Coloca las tarjetas y botones. items: [{kind:'card'|'btn'|'info'}]. Cartas en filas de hasta 4,
 * botones en 1-3 columnas. Devuelve rects {x,y,w,h,cy,vis} (x,y = esquina inferior izquierda).
 */
export function menuLayout(items, scroll = 0, o = MENU_DEF) {
  const cards = [],
    btns = [];
  (items || []).forEach((it, i) => it && (it.kind === 'card' ? cards : btns).push(i));
  const inner = o.W - 2 * o.pad;
  const rows = [];
  if (cards.length) {
    const per = Math.min(4, cards.length);
    const w = Math.min(o.cardW, (inner - o.gap * (per - 1)) / per),
      h = w * 1.4;
    for (let r = 0; r * per < cards.length; r++) {
      const row = cards.slice(r * per, r * per + per);
      const tw = row.length * w + (row.length - 1) * o.gap;
      rows.push({ h, cells: row.map((ix, k) => ({ ix, x: -tw / 2 + k * (w + o.gap), w })) });
    }
  }
  if (btns.length) {
    const cols = o.cols || (btns.length <= 6 ? 1 : btns.length <= 14 ? 2 : 3);
    const w = (inner - o.gap * (cols - 1)) / cols;
    for (let r = 0; r * cols < btns.length; r++) {
      const row = btns.slice(r * cols, r * cols + cols);
      rows.push({ h: o.btnH, cells: row.map((ix, k) => ({ ix, x: -inner / 2 + k * (w + o.gap), w })) });
    }
  }
  let total = 0;
  for (const r of rows) total += r.h + o.gap;
  total = Math.max(0, total - o.gap);
  const viewH = Math.min(total, o.maxH - o.head - o.foot - o.pad);
  const maxScroll = Math.max(0, total - viewH);
  scroll = clamp(scroll, 0, maxScroll);
  const H = o.head + viewH + o.foot + o.pad;
  const top = H / 2 - o.head;
  const rects = new Array((items || []).length).fill(null);
  let y = 0;
  for (const r of rows) {
    for (const c of r.cells) {
      const vy = y - scroll;
      rects[c.ix] = { x: c.x, y: top - vy - r.h, w: c.w, h: r.h, cy: y, vis: vy >= -1e-6 && vy + r.h <= viewH + 1e-6 };
    }
    y += r.h + o.gap;
  }
  return { W: o.W, H, rects, total, viewH, scroll, maxScroll, top };
}

/** Desplazamiento para que se vea entero el elemento i. */
export function scrollToShow(lay, i) {
  const r = lay.rects[i];
  if (!r || r.arc) return lay.scroll;
  if (r.cy < lay.scroll) return r.cy;
  if (r.cy + r.h > lay.scroll + lay.viewH) return r.cy + r.h - lay.viewH;
  return lay.scroll;
}

/** Gira v por el cuaternión q [x,y,z,w] (como Vector3.applyQuaternion). */
export function qrot(q, v) {
  const [x, y, z, w] = q,
    [vx, vy, vz] = v;
  const ix = w * vx + y * vz - z * vy,
    iy = w * vy + z * vx - x * vz,
    iz = w * vz + x * vy - y * vx,
    iw = -x * vx - y * vy - z * vz;
  return [ix * w + iw * -x + iy * -z - iz * -y, iy * w + iw * -y + iz * -x - ix * -z, iz * w + iw * -z + ix * -y - iy * -x];
}
const qinv = (q) => [-q[0], -q[1], -q[2], q[3]];

/** Punto real → plano local del panel (pp posición, pq cuaternión). */
export function toPanel(p, pp, pq) {
  return qrot(qinv(pq), sub(p, pp));
}

/** Rayo (origen o, dirección d, reales) contra el panel: {x,y,t} en local, o null si no lo toca por delante. */
export function rayPanel(o, d, pp, pq) {
  const lo = toPanel(o, pp, pq),
    ld = qrot(qinv(pq), d);
  if (lo[2] <= 0 || ld[2] >= -1e-6) return null;
  const t = -lo[2] / ld[2];
  return { x: lo[0] + ld[0] * t, y: lo[1] + ld[1] * t, t };
}

/** Índice del rect visible que contiene (x,y), o −1. */
export function pickRect(rects, x, y, m = 0.002) {
  for (let i = 0; i < rects.length; i++) {
    const r = rects[i];
    if (r && r.vis && !r.arc && x >= r.x - m && x <= r.x + r.w + m && y >= r.y - m && y <= r.y + r.h + m) return i;
  }
  return -1;
}

/** Stick en el panel: el vecino en esa dirección según el dibujo (abajo = el de justo debajo). */
export function gridNav(rects, cur, dir, pickable = () => true) {
  const ok = (i) => rects[i] && pickable(i);
  if (cur < 0 || !ok(cur)) {
    for (let i = 0; i < rects.length; i++) if (ok(i)) return i;
    return -1;
  }
  const v = { u: [0, 1], d: [0, -1], l: [-1, 0], r: [1, 0] }[dir];
  if (!v) return cur;
  const c = rects[cur],
    cx = c.x + c.w / 2,
    cy = c.y + c.h / 2;
  let best = cur,
    bs = Infinity;
  for (let i = 0; i < rects.length; i++) {
    if (i === cur || !ok(i)) continue;
    const r = rects[i],
      dx = r.x + r.w / 2 - cx,
      dy = r.y + r.h / 2 - cy;
    const f = dx * v[0] + dy * v[1];
    if (f <= 1e-4) continue;
    const side = Math.abs(dx * v[1]) + Math.abs(dy * v[0]);
    const sc = f + side * 2.5;
    if (sc < bs) {
      bs = sc;
      best = i;
    }
  }
  return best;
}

/**
 * Toque con el dedo o la punta del mando: pulsa al cruzar el panel desde delante.
 * st = {armed}; z = distancia local al plano (positivo = delante). Se rearma al apartarse 3 cm.
 */
export function pokeStep(st, z, inside) {
  if (z > 0.03 || z < -0.08) st.armed = true;
  if (st.armed && inside && z < 0.006 && z > -0.05) {
    st.armed = false;
    return true;
  }
  return false;
}

/* ---- cartas en arco a tu alrededor, que se eligen de un puñetazo ---- */

export const ARC_DEF = {
  R: 0.52, // distancia de las cartas a la cabeza: un puñetazo sin estirarse del todo
  w: 0.24, // ancho de la carta (alto ×1,4)
  step: 0.63, // separación entre cartas (36°)
  spread: 1.1, // la carta más lateral, como mucho a 63°
  drop: 0.2, // centro de las cartas por debajo de los ojos (altura del hombro)
  max: 5, // con más cartas se usa el panel plano
};
/* bandeja de botones bajo las cartas */
export const TRAY_DEF = { ...MENU_DEF, W: 0.42, head: 0.02, cols: 2, dist: 0.5, drop: 0.52 };

export const PUNCH_DEF = {
  r: 0.05, // radio del puño
  speed: 0.9, // m/s hacia la carta: menos no es un puñetazo
  depth: 0.09, // empujarla despacio hasta aquí también la elige
  arm: 0.04, // hay que venir desde delante
  lost: 14, // más rápido es un salto del seguimiento, no una mano
};

/** n cartas en arco: ángulo a (positivo = derecha), ancho y alto. */
export function arcLayout(n, o = ARC_DEF) {
  const step = n > 1 ? Math.min(o.step, (2 * o.spread) / (n - 1)) : 0;
  const w = n > 1 ? Math.min(o.w, 2 * o.R * Math.tan(step / 2) * 0.9) : o.w;
  return Array.from({ length: n }, (_, i) => ({ a: (i - (n - 1) / 2) * step, w, h: w * 1.4 }));
}

/** Menú con cartas: las cartas en arco y el resto en una bandeja. Sin cartas (o con demasiadas), el panel de siempre. */
export function arcMenu(items, scroll = 0, o = ARC_DEF, tray = TRAY_DEF) {
  const ix = [];
  (items || []).forEach((it, i) => it && it.kind === 'card' && ix.push(i));
  if (!ix.length || ix.length > o.max) return menuLayout(items, scroll);
  const rest = items.map((it) => (it && it.kind === 'card' ? null : it));
  const lay = menuLayout(rest, scroll, rest.filter(Boolean).length < 2 ? { ...tray, cols: 1 } : tray);
  lay.arc = true;
  lay.tray = rest.some(Boolean);
  // x,y solo sirven para moverse con el stick: las cartas quedan «encima» de la bandeja
  arcLayout(ix.length, o).forEach((c, k) => {
    lay.rects[ix[k]] = { x: c.a * o.R - c.w / 2, y: lay.H / 2 + 0.05, w: c.w, h: c.h, cy: 0, vis: true, arc: c };
  });
  return lay;
}

/** Posición y giro reales de una carta del arco. arc = {pos (altura de las cartas), yaw}. */
export function cardPose(arc, c, o = ARC_DEF) {
  const l = rotY([Math.sin(c.a) * o.R, 0, -Math.cos(c.a) * o.R], arc.yaw);
  const y = (arc.yaw - c.a) / 2,
    x = (-Math.atan2(o.drop, o.R) * 0.7) / 2; // mirando un poco hacia arriba, a tus ojos
  return {
    p: [arc.pos[0] + l[0], arc.pos[1], arc.pos[2] + l[2]],
    q: [Math.cos(y) * Math.sin(x), Math.sin(y) * Math.cos(x), -Math.sin(y) * Math.sin(x), Math.cos(y) * Math.cos(x)],
  };
}

/**
 * Puño contra una carta. p = centro del puño en local de la carta (z positivo = tu lado); hw, hh = media carta.
 * Mira el recorrido entero del fotograma, así un golpe rápido no la atraviesa sin contar.
 * Devuelve {hit: ''|'punch'|'push', v, push, near, x, y}. st guarda el estado de ese puño con esa carta.
 */
export function punchStep(st, p, dt, hw, hh, o = PUNCH_DEF) {
  const z = p[2] - o.r,
    a = st.p,
    out = { hit: '', v: 0, push: 0, near: false, x: p[0], y: p[1] };
  st.p = [p[0], p[1], z];
  const inside = (x, y, m) => Math.abs(x) <= hw + m && Math.abs(y) <= hh + m;
  if (!a || !(dt > 0) || Math.hypot(p[0] - a[0], p[1] - a[1], z - a[2]) / dt > o.lost) {
    st.armed = z > o.arm;
    st.in = false;
    st.v = 0;
    st.h = [[0, z]];
    return out;
  }
  // velocidad en una ventana de ~50 ms: con un solo fotograma, el temblor de la mano parece un golpe
  const h = st.h;
  for (const e of h) e[0] += dt;
  h.push([0, z]);
  while (h.length > 2 && h[1][0] >= 0.045) h.shift();
  const v = (h[0][1] - z) / h[0][0];
  st.v = Math.max(v, (st.v || 0) * Math.exp(-dt / 0.06)); // el pico de los últimos instantes
  out.v = st.v;
  if (z > o.arm) st.armed = true;
  if (a[2] > 0 && z <= 0 && st.armed) {
    const k = a[2] / (a[2] - z),
      x = a[0] + (p[0] - a[0]) * k,
      y = a[1] + (p[1] - a[1]) * k;
    if (inside(x, y, 0.015)) {
      out.x = x;
      out.y = y;
      if (st.v >= o.speed) {
        out.hit = 'punch';
        st.armed = st.in = false;
        return out;
      }
      // un tirón se comió el movimiento: el puño ya ha salido por detrás de la carta
      if (dt > 0.08 && -z >= o.depth) {
        out.hit = 'push';
        st.armed = st.in = false;
        return out;
      }
      st.in = true; // apoyado despacio: la carta cede
    }
  }
  if (z > 0 || !inside(p[0], p[1], 0.03)) st.in = false;
  if (st.in) {
    out.push = Math.min(-z, o.depth);
    if (-z >= o.depth) {
      out.hit = 'push';
      st.armed = st.in = false;
    }
  }
  out.near = st.in || (z > -0.02 && z < 0.14 && inside(p[0], p[1], 0.01));
  return out;
}

/* ---- banco de forja: coges la piedra y la frotas contra la hoja; el acero es un martillo ---- */

export const BENCH_DEF = {
  W: 0.56,
  pad: 0.018,
  gap: 0.01,
  head: 0.09,
  foot: 0.036,
  tab: 0.046, // fila de armas y «Seguir»
  blade: 0.19,
  stone: 0.108,
  merge: 0.042, // su hueco se reserva siempre: el banco no cambia de alto
  dist: 0.46,
  drop: 0.32,
};
/* arma del suelo, sin parar la partida: pequeña, a tu derecha y solo con la mano */
export const PICK_DEF = { W: 0.34, pad: 0.016, gap: 0.009, head: 0.07, foot: 0.03, info: 0.1, btn: 0.06, dist: 0.44, drop: 0.36, side: 0.62 };

const rowRects = (rects, ix, x, y, w, h, gap) => {
  const cw = (w - gap * (ix.length - 1)) / Math.max(1, ix.length);
  ix.forEach((i, k) => (rects[i] = { x: x + k * (cw + gap), y, w: cw, h, cy: 0, vis: true }));
};
const flatLay = (o, H, rects) => ({ W: o.W, H, rects, total: 0, viewH: 0, scroll: 0, maxScroll: 0, top: H / 2 - o.head });

/** items: tab · btn (Seguir) · blade · stone/steel · merge. Cada tipo tiene su fila fija. */
export function benchLayout(items, o = BENCH_DEF) {
  const of = (...k) => items.map((d, i) => (d && k.includes(d.kind) ? i : -1)).filter((i) => i >= 0);
  const H = o.head + o.tab + o.blade + o.stone + o.merge + 3 * o.gap + o.foot + o.pad,
    rects = new Array(items.length).fill(null),
    iw = o.W - 2 * o.pad,
    x = -iw / 2,
    go = 0.15;
  let y = H / 2 - o.head - o.tab;
  rowRects(rects, of('tab'), x, y, iw - go - 2 * o.gap, o.tab, o.gap);
  rowRects(rects, of('btn'), x + iw - go, y, go, o.tab, o.gap);
  y -= o.gap + o.blade;
  rowRects(rects, of('blade'), x, y, iw, o.blade, o.gap);
  y -= o.gap + o.stone;
  rowRects(rects, of('stone', 'steel'), x, y, iw, o.stone, o.gap);
  y -= o.gap + o.merge;
  rowRects(rects, of('merge'), x, y, iw, o.merge, o.gap);
  return { ...flatLay(o, H, rects), bench: true };
}

/** Tarjeta del arma del suelo: el arma arriba y los botones en una fila. */
export function pickLayout(items, o = PICK_DEF) {
  const H = o.head + o.info + o.gap + o.btn + o.foot + o.pad,
    rects = new Array(items.length).fill(null),
    iw = o.W - 2 * o.pad,
    ix = items.map((_, i) => i);
  rowRects(rects, ix.filter((i) => items[i].kind === 'info'), -iw / 2, H / 2 - o.head - o.info, iw, o.info, o.gap);
  rowRects(rects, ix.filter((i) => items[i].kind !== 'info'), -iw / 2, H / 2 - o.head - o.info - o.gap - o.btn, iw, o.btn, o.gap);
  return { ...flatLay(o, H, rects), live: true };
}

const onRect = (r, p, m = 0) => !!r && p[0] >= r.x - m && p[0] <= r.x + r.w + m && p[1] >= r.y - m && p[1] <= r.y + r.h + m;
export const RUB_DEF = { len: 0.32, z: 0.07 }; // 32 cm de roce, hasta a 7 cm de la hoja

/**
 * Frotar la piedra: p en local del banco, r = hoja. k sube con el recorrido; al llegar a 1 se gasta UNA piedra
 * y hay que apartarla para empezar otra (seguir frotando sin querer no gasta más).
 */
export function rubStep(st, p, r, o = RUB_DEF) {
  const on = onRect(r, p, 0.01) && Math.abs(p[2]) < o.z,
    out = { on, d: 0, k: 0, done: false };
  if (!on) {
    st.p = null;
    st.lock = false;
    st.l = (st.l || 0) * 0.94; // apartarla un instante no lo pierde todo
  } else {
    if (st.p && !st.lock) {
      const d = Math.hypot(p[0] - st.p[0], p[1] - st.p[1]);
      if (d < 0.25) st.l = (st.l || 0) + (out.d = d); // un salto del seguimiento no frota
      if (st.l >= o.len) {
        out.done = st.lock = true;
        st.l = 0;
      }
    }
    st.p = p.slice();
  }
  out.k = out.done ? 1 : Math.min(1, (st.l || 0) / o.len);
  return out;
}

/** Martillo: golpea al llegar a la hoja desde delante con algo de velocidad. Hay que levantarlo para volver a dar. */
export function hammerStep(st, p, r, dt, o = { speed: 0.35, up: 0.05, at: 0.012 }) {
  const z = p[2],
    v = st.z == null || !(dt > 0) ? 0 : (st.z - z) / dt;
  st.v = Math.max(v, (st.v || 0) * Math.exp(-dt / 0.06));
  st.z = z;
  if (z > o.up) st.armed = true;
  if (st.armed && z <= o.at && onRect(r, p, 0.02)) {
    st.armed = false;
    if (st.v >= o.speed && st.v < 14) return st.v;
  }
  return 0;
}

/** Pose del menú: delante de la cabeza, hacia el tablero, al alcance de la mano. */
export function menuPose(head, board, o = MENU_DEF) {
  let dx = board[0] - head[0],
    dz = board[2] - head[2];
  const l = Math.hypot(dx, dz) || 1;
  dx /= l;
  dz /= l;
  const pos = [head[0] + dx * o.dist, head[1] - o.drop, head[2] + dz * o.dist];
  if (o.side) {
    // a un lado: no tapa la mesa
    const r = rotY([dx, 0, dz], -o.side);
    dx = r[0];
    dz = r[2];
    pos[0] = head[0] + dx * o.dist;
    pos[2] = head[2] + dz * o.dist;
  }
  const yaw = Math.atan2(-dx, -dz); // la cara (+z local) mira a la cabeza
  const pitch = -Math.atan2(o.drop, o.dist) * 0.85;
  return { pos, yaw, pitch };
}

/* ------------------------------------------------------------------ */
/* Sesión WebXR                                                         */
/* ------------------------------------------------------------------ */

export function createTable(opts) {
  const { THREE, renderer, scene, camera, hooks } = opts;
  const cfg = Object.assign({}, ARM_DEFAULTS, opts.cfg || {});
  const T = {
    cfg,
    on: false,
    placing: false,
    supported: false,
    session: null,
    ref: null,
    camYaw: null,
    vpad: null,
    board: { pos: [0, 0.75, -0.8], yaw: 0, scale: cfg.scale, center: [0, 0, 0] },
    placedOnce: false,
    followMode: cfg.follow,
    lastHit: null,
    err: '',
    stage: 'off', // 'room' (escanear) → 'aim' (elegir zona) → 'confirm' → 'play'
    zone: { w: cfg.size, d: cfg.size },
    grow: 0,
    half: [0, 0],
  };
  installEdge(THREE);
  const rig = new THREE.Group();
  rig.matrixAutoUpdate = false;
  rig.name = 'XR_RIG';
  T.rig = rig;

  /* ---- materiales de la interfaz: ShaderMaterial, que NO se recorta con los planos del diorama
     (renderer.clippingPlanes es global y se come cualquier MeshBasicMaterial que flote fuera del tablero) ---- */
  const UIV = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
  function uiMat(map) {
    return new THREE.ShaderMaterial({
      uniforms: { map: { value: map }, opacity: { value: 1 } },
      vertexShader: UIV,
      fragmentShader: `uniform sampler2D map;uniform float opacity;varying vec2 vUv;void main(){vec4 c=texture2D(map,vUv);gl_FragColor=vec4(c.rgb,c.a*opacity);
#include <colorspace_fragment>
}`,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
  }
  function colMat(hex, op) {
    const m = new THREE.ShaderMaterial({
      uniforms: { color: { value: new THREE.Color(hex) }, opacity: { value: op == null ? 1 : op } },
      vertexShader: UIV,
      fragmentShader: `uniform vec3 color;uniform float opacity;void main(){gl_FragColor=vec4(color,opacity);
#include <colorspace_fragment>
}`,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    m.color = m.uniforms.color.value; // como MeshBasicMaterial: m.color.setHex(…)
    Object.defineProperty(m, 'opacity', { get: () => m.uniforms.opacity.value, set: (v) => (m.uniforms ? (m.uniforms.opacity.value = v) : 0) });
    return m;
  }
  T.uiMat = uiMat;

  /* ---- zona de juego: rectángulo rojo sobre la mesa y contorno de las mesas detectadas (metros reales) ---- */
  const ret = new THREE.Group();
  ret.name = 'XR_ZONE';
  ret.visible = false;
  rig.add(ret);
  const zFill = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), colMat(0xc8102e, 0.22));
  zFill.material.side = THREE.DoubleSide;
  const zBars = [0, 1, 2, 3].map(() => new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), colMat(0xc8102e, 0.95)));
  zFill.renderOrder = 30;
  for (const b of zBars) b.renderOrder = 31;
  ret.add(zFill, ...zBars);
  function showZone(Z, y, ok) {
    ret.visible = true;
    ret.position.set(Z.x, y + 0.004, Z.z);
    ret.rotation.set(0, Z.yaw, 0);
    zFill.scale.set(Z.w, 1, Z.d);
    const t = 0.007;
    zBars.forEach((b, i) => {
      const s = i % 2 ? 1 : -1;
      if (i < 2) {
        b.position.set(0, 0, (s * Z.d) / 2);
        b.scale.set(Z.w + t, 0.003, t);
      } else {
        b.position.set((s * Z.w) / 2, 0, 0);
        b.scale.set(t, 0.003, Z.d + t);
      }
      b.material.color.setHex(ok ? 0xc8102e : 0x6b625a);
    });
    zFill.material.color.setHex(ok ? 0xc8102e : 0x6b625a);
  }
  const TBL = { g: new THREE.Group(), list: [] };
  TBL.g.visible = false;
  rig.add(TBL.g);
  function showTables(L) {
    TBL.g.visible = L.length > 0;
    let n = 0;
    for (const t of L)
      for (let i = 0; i < t.poly.length; i++) {
        const a = t.poly[i],
          b = t.poly[(i + 1) % t.poly.length];
        let m = TBL.list[n++];
        if (!m) {
          m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), colMat(0xefe6d6, 0.7));
          m.renderOrder = 29;
          TBL.list.push(m);
          TBL.g.add(m);
        }
        m.visible = true;
        m.position.set((a[0] + b[0]) / 2, t.y + 0.003, (a[1] + b[1]) / 2);
        m.rotation.set(0, Math.atan2(b[0] - a[0], b[1] - a[1]), 0);
        m.scale.set(0.004, 0.002, Math.hypot(b[0] - a[0], b[1] - a[1]));
      }
    for (; n < TBL.list.length; n++) TBL.list[n].visible = false;
  }

  /* ---- humo de tinta: tapa el final del mapa y el hueco hasta la mesa (metros reales) ---- */
  const SMOKE = new THREE.Group();
  SMOKE.name = 'XR_SMOKE';
  SMOKE.visible = false;
  rig.add(SMOKE);
  const smU = { uT: { value: 0 }, uH: { value: new THREE.Vector2(0.6, 0.6) }, uG: { value: 0 } };
  [
    { h: 0, a: 0.92, c: 0x15110f, k: 0 },
    { h: 0.45, a: 0.62, c: 0x2a2421, k: 1 },
    { h: 0.95, a: 0.55, c: 0xcfc6b8, k: 2 },
    { h: 1.5, a: 0.4, c: 0xe8e1d4, k: 3 },
  ].forEach((L) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2),
      new THREE.ShaderMaterial({
        uniforms: { ...smU, uA: { value: L.a }, uC: { value: new THREE.Color(L.c) }, uK: { value: L.k } },
        vertexShader: 'uniform vec2 uH;varying vec2 vP;void main(){float m=.22*min(uH.x,uH.y)*2.;vP=position.xz*(uH+m);gl_Position=projectionMatrix*modelViewMatrix*vec4(vP.x,0.,vP.y,1.);}',
        fragmentShader: `uniform vec2 uH;uniform float uT,uG,uA,uK;uniform vec3 uC;varying vec2 vP;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
void main(){float S=2.*min(uH.x,uH.y);vec2 a=abs(vP);float r=.2*S;vec2 q=a-uH+r;
float e=(length(max(q,0.))+min(max(q.x,q.y),0.)-r)/S;/* <0 dentro del borde, en lados del tablero */
vec2 p=vP*9.+vec2(uK*7.3,uK*3.1);float w=n(p*.8+vec2(uT*.11,-uT*.07));float f=n(p+2.2*w+vec2(-uT*.09,uT*.12))*.65+n(p*2.7+3.*w-uT*.1)*.35;
float A;
if(uK<.5)A=smoothstep(.09,-.12,e+(f-.5)*.16);
else{float c=-.035+.02*uK;A=smoothstep(.15,.0,abs(e-c)+(.55-f)*.17)*smoothstep(.2,.62,f);}
A*=smoothstep(.2,.1,e)*uA*uG;if(A<.01)discard;gl_FragColor=vec4(uC*(.82+.36*f),A);
#include <colorspace_fragment>
}`,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    m.frustumCulled = false;
    m.userData.h = L.h;
    m.renderOrder = 20 + L.k;
    SMOKE.add(m);
  });

  /* ---- paneles con CanvasTexture (HUD y menús) ---- */
  function panel(w, h, pw) {
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const tex = new THREE.CanvasTexture(cv);
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(pw, (pw * h) / w), uiMat(tex));
    mesh.renderOrder = 40;
    mesh.visible = false;
    return { cv, x: cv.getContext('2d'), tex, mesh, sig: '' };
  }
  const HUD = panel(512, 200, 0.3);
  rig.add(HUD.mesh);

  /* ---- menú 3D: papel washi con tarjetas que se tocan o se apuntan con el láser ---- */
  const MN = {
    g: new THREE.Group(), // en metros reales, cuelga del rig
    bg: null,
    items: [], // pool de tarjetas {mesh, cv, x, tex, sig, lift, flash}
    m: null, // descriptor actual (title, sub, items, sel)
    lay: null,
    scroll: 0,
    hover: -1,
    hoverSrc: null,
    pose: null, // {pos,yaw,pitch} objetivo
    anchorHead: null,
    poke: new Map(),
    sel: [], // selectstart pendientes
    open: false,
  };
  MN.g.name = 'XR_MENU';
  MN.g.visible = false;
  MN.g.rotation.order = 'YXZ';
  rig.add(MN.g);
  {
    const cv = document.createElement('canvas');
    cv.width = 1024;
    cv.height = 1024;
    const tex = new THREE.CanvasTexture(cv);
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), uiMat(tex));
    mesh.renderOrder = 41;
    MN.bg = { mesh, cv, x: cv.getContext('2d'), tex, sig: '' };
    MN.g.add(mesh);
  }
  /* cartas en arco: cada una con su sitio alrededor de ti; el título, en una tira de papel encima */
  MN.arc = new THREE.Group();
  MN.arc.name = 'XR_ARC';
  MN.arc.visible = false;
  rig.add(MN.arc);
  MN.arcCur = null; // {pos, yaw} en metros reales
  MN.fist = new Map(); // mando o mano → {p, sp, c: [estado por carta]}
  MN.down = new Map(); // gatillo apretado → carta apuntada al apretar
  MN.push = [];
  const BAN = panel(1024, 220, 0.54);
  BAN.mesh.visible = true;
  BAN.mesh.renderOrder = 41;
  BAN.mesh.position.set(0, ARC_DEF.w * 0.7 + 0.085, -ARC_DEF.R - 0.01);
  MN.arc.add(BAN.mesh);

  /* lo que sale volando al golpear: la carta, jirones de papel y una mancha de tinta */
  const FX = { g: new THREE.Group(), list: [], splat: null };
  FX.g.name = 'XR_PUNCH';
  rig.add(FX.g);
  function splatTex() {
    if (FX.splat) return FX.splat;
    const cv = document.createElement('canvas');
    cv.width = cv.height = 256;
    const x = cv.getContext('2d');
    let sd = 11;
    const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    x.fillStyle = '#c8102e';
    x.beginPath();
    x.arc(128, 128, 40, 0, 7);
    x.fill();
    for (let i = 0; i < 26; i++) {
      const a = rnd() * 6.283,
        l = 46 + rnd() * 70,
        w = 3 + rnd() * 11;
      x.beginPath(); // salpicadura: trazo que se afina y acaba en gota
      x.moveTo(128 + Math.cos(a - 0.16) * 34, 128 + Math.sin(a - 0.16) * 34);
      x.lineTo(128 + Math.cos(a) * l, 128 + Math.sin(a) * l);
      x.lineTo(128 + Math.cos(a + 0.16) * 34, 128 + Math.sin(a + 0.16) * 34);
      x.fill();
      x.beginPath();
      x.arc(128 + Math.cos(a) * l, 128 + Math.sin(a) * l, w * 0.5, 0, 7);
      x.fill();
    }
    FX.splat = new THREE.CanvasTexture(cv);
    if (THREE.SRGBColorSpace) FX.splat.colorSpace = THREE.SRGBColorSpace;
    return FX.splat;
  }
  const triG = new THREE.BufferGeometry();
  triG.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, -0.4, 0, 0.6, -0.2, 0, -0.1, 0.6, 0]), 3));
  triG.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(6), 2));
  const quadG = new THREE.PlaneGeometry(1, 1);
  function fxAdd(mesh, life, vel, rot, o) {
    mesh.renderOrder = (o && o.ro) || 44;
    FX.g.add(mesh);
    FX.list.push({ mesh, life, t: 0, vel, rot, s0: mesh.scale.clone(), ...(o || {}) });
  }
  function fxStep(dt) {
    for (let i = FX.list.length - 1; i >= 0; i--) {
      const f = FX.list[i];
      f.t += dt;
      const k = f.t / f.life;
      if (k >= 1) {
        FX.g.remove(f.mesh);
        f.mesh.material.dispose();
        if (f.tex) f.tex.dispose();
        if (f.own) f.mesh.geometry.dispose();
        FX.list.splice(i, 1);
        continue;
      }
      f.vel[1] -= (f.grav || 0) * dt;
      const dr = Math.exp(-2.5 * dt);
      for (let a = 0; a < 3; a++) f.vel[a] *= dr;
      f.mesh.position.x += f.vel[0] * dt;
      f.mesh.position.y += f.vel[1] * dt;
      f.mesh.position.z += f.vel[2] * dt;
      f.mesh.rotateX(f.rot[0] * dt);
      f.mesh.rotateY(f.rot[1] * dt);
      f.mesh.rotateZ(f.rot[2] * dt);
      const g = f.grow ? 1 + f.grow * (1 - Math.pow(1 - k, 3)) : 1 - 0.75 * k * k;
      f.mesh.scale.copy(f.s0).multiplyScalar(g);
      f.mesh.material.uniforms.opacity.value = k < 0.45 ? 1 : 1 - (k - 0.45) / 0.55;
    }
  }
  function fxClear() {
    for (const f of FX.list) f.t = f.life;
    fxStep(0);
  }
  /* la carta i sale despedida desde el punto del golpe (x,y en local), más fuerte cuanto más rápido */
  function burst(i, v, x, y) {
    const it = MN.items[i],
      d = MN.m.items[i],
      r = MN.lay.rects[i],
      c = cardPose(MN.arcCur, r.arc),
      n = qrot(c.q, [0, 0, 1]),
      k = clamp(v / 4, 0.25, 1.2);
    drawItem(it, d, r.w, r.h, true, true, true); // con el sello 印
    MN.items[i] = newItem();
    it.mesh.removeFromParent();
    it.mesh.position.set(...c.p);
    it.mesh.quaternion.set(...c.q);
    it.mesh.scale.set(r.w, r.h, 1);
    fxAdd(it.mesh, 0.6, [-n[0] * 3 * k, 0.5 * k, -n[2] * 3 * k], [(-y / r.h) * 16 * k, (x / r.w) * 16 * k, 1.5], { grav: 2, tex: it.tex, own: 1, ro: 43 });
    const at = qrot(c.q, [x, y, 0.004]),
      o = [c.p[0] + at[0], c.p[1] + at[1], c.p[2] + at[2]];
    const sp = new THREE.Mesh(quadG, uiMat(splatTex()));
    sp.position.set(...o);
    sp.quaternion.set(...c.q);
    sp.scale.setScalar(0.1 + 0.08 * k);
    fxAdd(sp, 0.4, [0, 0, 0], [0, 0, 0.6], { grow: 1.4, ro: 46 });
    const cols = [d.col || '#c8102e', '#efe6d6', '#16110e'];
    for (let j = 0; j < 18; j++) {
      const m = new THREE.Mesh(triG, colMat(cols[j % 3], 1));
      m.material.side = THREE.DoubleSide;
      const a = (j / 18) * 6.283 + Math.random() * 0.3,
        sv = (0.5 + Math.random() * 1.3) * (0.5 + k),
        u = qrot(c.q, [Math.cos(a) * sv, Math.sin(a) * sv, -0.6 * k + Math.random() * 0.5]);
      m.position.set(...o);
      m.quaternion.set(...c.q);
      m.scale.setScalar(0.012 + Math.random() * 0.026);
      fxAdd(m, 0.45 + Math.random() * 0.3, u, [Math.random() * 18 - 9, Math.random() * 18 - 9, 6], { grav: 3.5 });
    }
  }
  /* ---- banco de forja ---- */
  const BN = { held: null, gq: new Set(), rq: new Set(), rocks: {}, anim: 0, jolt: 0, rub: 0, buzzT: 0, hintT: 0, icons: new Map(), iv: 0 };
  /* material con luz fija en 3 tonos y borde de tinta: no depende de las luces del juego ni de los planos de recorte */
  function litMat(hex) {
    const m = new THREE.ShaderMaterial({
      uniforms: { color: { value: new THREE.Color(hex) }, opacity: { value: 1 } },
      vertexShader: 'varying vec3 vN;void main(){vN=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform vec3 color;uniform float opacity;varying vec3 vN;void main(){vec3 n=normalize(vN);float l=dot(n,normalize(vec3(-.4,.8,.5)));
vec3 c=color*(l>.55?1.25:l>.05?.8:.42);c=mix(vec3(.05,.04,.035),c,smoothstep(.12,.3,n.z));gl_FragColor=vec4(c,opacity);
#include <colorspace_fragment>
}`,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    return m;
  }
  let rockG = null;
  function rockGeo() {
    if (rockG) return rockG;
    const g = new THREE.IcosahedronGeometry(1, 1),
      a = g.attributes.position;
    for (let i = 0; i < a.count; i++) {
      const x = a.getX(i),
        y = a.getY(i),
        z = a.getZ(i),
        k = 1 + 0.13 * Math.sin(x * 5.1 + y * 3.7) * Math.cos(z * 4.3 - y * 2.9);
      a.setXYZ(i, x * k * 1.3, y * k * 0.72, z * k * 0.8);
    }
    g.computeVertexNormals(); // sin índices: caras planas
    return (rockG = g);
  }
  function rock(hex, ro) {
    const m = new THREE.Mesh(rockGeo(), litMat(hex));
    m.renderOrder = ro;
    m.scale.setScalar(0.021);
    return m;
  }
  function hammer(ro) {
    const g = new THREE.Group(),
      h = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0075, 0.15, 8).rotateX(Math.PI / 2).translate(0, 0, 0.07), litMat(0x8a5a34)),
      b = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.062, 0.03), litMat(0x9fb3c8));
    h.renderOrder = ro;
    b.renderOrder = ro + 1;
    g.add(h, b);
    g.mats = [h.material, b.material];
    return g;
  }
  BN.tool = new THREE.Group(); // lo que llevas en la mano
  BN.tool.visible = false;
  BN.hRock = rock(0xffffff, 50);
  BN.hHam = hammer(50);
  BN.tool.add(BN.hRock, BN.hHam);
  BN.ghost = rock(0xffffff, 49); // enseña el gesto la primera vez
  BN.ghost.visible = false;
  BN.weap = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), uiMat(null));
  BN.weap.renderOrder = 44;
  BN.weap.visible = false;
  BN.bar = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0.5, 0, 0), colMat(0xffd23a, 1));
  BN.bar.renderOrder = 45;
  BN.bar.visible = false;
  MN.g.add(BN.tool, BN.ghost, BN.weap, BN.bar);

  /* icono del arma (SVG del juego) como imagen; al cargar se repinta la tarjeta */
  function icon(type, col) {
    const k = type + col;
    let im = BN.icons.get(k);
    if (!im) {
      im = new Image();
      im.onload = () => {
        im.ok = true;
        BN.iv++;
      };
      im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(hooks.icon(type, col).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '));
      BN.icons.set(k, im);
    }
    return im.ok ? im : null;
  }
  const DIAG = { katana: 1, odachi: 1, maza: 1, naginata: 1, tanegashima: 1 }; // dibujos en diagonal: se tumban sobre el banco
  const toReal = (l) => {
    const a = qrot(pq(), l),
      b = pp();
    return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  };
  /* chispas desde un punto del banco */
  function sparks(l, n, cols, k) {
    const at = toReal(l),
      q = pq();
    for (let j = 0; j < n && FX.list.length < 90; j++) {
      const m = new THREE.Mesh(triG, colMat(cols[j % cols.length], 1));
      m.material.side = THREE.DoubleSide;
      const a = Math.random() * 6.283,
        v = (0.25 + Math.random()) * k;
      m.position.set(...at);
      m.quaternion.set(...q);
      m.scale.setScalar(0.005 + Math.random() * 0.011 * k);
      fxAdd(m, 0.3 + Math.random() * 0.35, qrot(q, [Math.cos(a) * v, Math.abs(Math.sin(a)) * v + 0.2, 0.3 + Math.random() * 0.5 * k]), [Math.random() * 18 - 9, Math.random() * 18 - 9, 5], { grav: 3.2, ro: 52 });
    }
  }
  /* resultado: el kanji cae sobre la hoja como un sello */
  const ANI = {
    up: ['#ffd23a', '#fff3cf', '#c8102e'],
    div: ['#ffd23a', '#ffffff', '#ffe9a0'],
    terr: ['#b65cff', '#3a1456', '#e0283c'],
    rar: ['#ffb020', '#ffffff', '#c8102e'],
    steel: ['#ffb45a', '#fff0c8', '#9fb3c8'],
    down: ['#5b6b7a', '#2a2a2e', '#8fa0b0'],
    fail: ['#6f6a64', '#3a3632', '#9a948c'],
  };
  function result(a, r) {
    const cols = ANI[a.t] || ANI.up,
      big = a.t === 'div' || a.t === 'rar' || a.t === 'terr',
      bad = a.t === 'fail' || a.t === 'down',
      c = [r.x + 0.17, r.y + r.h / 2, 0.035];
    BN.jolt = 1;
    sparks(c, big ? 44 : bad ? 10 : 24, cols, big ? 1.5 : bad ? 0.5 : 1);
    if (a.k) {
      const cv = document.createElement('canvas');
      cv.width = cv.height = 256;
      const x = cv.getContext('2d');
      x.fillStyle = bad ? '#3a3632' : '#c8102e';
      rr(x, 10, 10, 236, 236, 26);
      x.fill();
      x.strokeStyle = '#f7f0e2';
      x.lineWidth = 8;
      rr(x, 26, 26, 204, 204, 16);
      x.stroke();
      x.fillStyle = '#f7f0e2';
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.font = `900 ${a.k.length > 1 ? 92 : 150}px ${SERIF}`;
      x.fillText(a.k, 128, 136);
      const tex = new THREE.CanvasTexture(cv);
      if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
      const m = new THREE.Mesh(quadG, uiMat(tex));
      m.position.set(...toReal([c[0], c[1], 0.06]));
      m.quaternion.set(...pq());
      m.rotateZ(-0.12);
      m.scale.setScalar(big ? 0.34 : 0.26);
      fxAdd(m, big ? 1.5 : 1.1, [0, 0, 0], [0, 0, 0], { grow: -0.58, tex, ro: 54 });
    }
    buzz(BN.last, bad ? 0.35 : 1, bad ? 40 : big ? 180 : 90);
  }
  const bladeRect = () => MN.lay.rects[MN.m.items.findIndex((d) => d.kind === 'blade')];
  const GRAB = { stone: 1, steel: 1 };
  function drop() {
    BN.held = null;
    BN.tool.visible = false;
    BN.rub = 0;
  }
  function useTool(H) {
    H.used = true;
    BN.last = H.s;
    T.lastForge = { kind: H.kind, key: H.key, how: H.mode };
    hooks.forge && hooks.forge(H.kind, H.key);
  }
  /* una mano en el banco. tip, o, d reales; hit = láser sobre el panel (local) */
  function benchStep(s, tip, d, q, hit, dt) {
    const lay = MN.lay,
      items = MN.m.items;
    if (BN.gq.delete(s)) {
      let i = -1,
        mode = 'hand';
      const lt = tip && toPanel(tip, pp(), pq());
      if (lt && Math.abs(lt[2]) < 0.08) i = pickRect(lay.rects, lt[0], lt[1], 0.008);
      if (i < 0) {
        i = s._lzHit == null ? -1 : s._lzHit;
        mode = 'laser';
      }
      const it = items[i];
      if (it && GRAB[it.kind]) {
        if (!it.off && !BN.held) {
          BN.held = { s, i, key: it.key, kind: it.kind, mode, t: 0, st: {}, l0: null, mv: 0 };
          BN.hRock.visible = it.kind === 'stone';
          BN.hHam.visible = it.kind === 'steel';
          BN.hRock.material.uniforms.color.value.set(it.col || '#b8a68a');
          buzz(s, 0.5, 25);
        }
      } else if (i >= 0) {
        s._lzHit = i;
        MN.sel.push(s);
      }
    }
    const H = BN.held;
    if (!H || H.s !== s) {
      BN.rq.delete(s);
      return;
    }
    H.t += dt;
    const ham = H.kind === 'steel',
      hand = H.mode === 'hand';
    const l = hand ? tip && toPanel(ham ? [tip[0] + d[0] * 0.1, tip[1] + d[1] * 0.1, tip[2] + d[2] * 0.1] : tip, pp(), pq()) : hit ? [hit.x, hit.y, 0.02] : null;
    if (l) H.l = l;
    if (!H.l) return;
    if (!H.l0) H.l0 = H.l.slice();
    H.mv = Math.max(H.mv, Math.hypot(H.l[0] - H.l0[0], H.l[1] - H.l0[1], H.l[2] - H.l0[2]));
    const b = bladeRect(),
      over = onRect(b, H.l, 0.01) && Math.abs(H.l[2]) < 0.12;
    if (!over) H.used = false;
    BN.tool.visible = true;
    BN.tool.position.set(H.l[0], H.l[1], Math.max(H.l[2], 0.012));
    if (hand) BN.tool.quaternion.copy(MN.g.quaternion).invert().multiply(hq.set(...q));
    else BN.tool.rotation.set(ham ? 0.9 : 0.3, 0, ham ? -0.5 : 0);
    if (!ham) {
      const r = rubStep(H.st, H.l, b);
      BN.rub = r.k;
      if (r.d > 0.0015) {
        BN.buzzT += dt;
        if (BN.buzzT > 0.05) {
          BN.buzzT = 0;
          buzz(s, 0.2 + 0.4 * r.k, 25);
          sparks([H.l[0], H.l[1], 0.03], 2, ANI.steel, 0.5 + r.k * 0.5);
          hooks.forgeRub && hooks.forgeRub(r.k);
        }
      }
      if (r.done) useTool(H);
    } else if (hand) {
      const v = hammerStep(H.st, H.l, b, dt);
      if (v) {
        sparks([H.l[0], H.l[1], 0.03], 14, ANI.steel, clamp(v, 0.7, 1.6));
        useTool(H);
      }
    }
    if (BN.rq.delete(s)) {
      const used = H.used;
      drop();
      // soltar encima de la hoja también vale; un toque corto elige la piedra (y luego se toca la hoja)
      if (over && !used && (!ham || !hand)) useTool(H);
      else if (H.t < 0.45 && H.mv < 0.03) {
        const i = MN.m.items.findIndex((x) => x.kind === H.kind && x.key === H.key);
        if (i >= 0) press(i, s, 'laser');
      }
    }
  }
  const hq = new THREE.Quaternion();
  /* piedras, arma, barra de afilado y resultado */
  function drawBench(m, lay, t) {
    const on = !!lay.bench;
    for (const k in BN.rocks) BN.rocks[k].visible = false;
    BN.ghost.visible = BN.weap.visible = BN.bar.visible = false;
    if (!on) {
      if (BN.held) drop();
      BN.gq.clear();
      BN.rq.clear();
      return;
    }
    const H = BN.held;
    if (H && !m.items.some((d) => d.kind === H.kind && d.key === H.key && !d.off)) drop(); // se acabó
    let first = null;
    const b = bladeRect();
    m.items.forEach((d, i) => {
      const r = lay.rects[i];
      if (!r || !GRAB[d.kind]) return;
      const key = d.kind + (d.key || '');
      let K = BN.rocks[key];
      if (!K) {
        K = BN.rocks[key] = d.kind === 'steel' ? hammer(43) : rock(d.col, 43);
        K.mats = K.mats || [K.material];
        K.base = d.kind === 'steel' ? 0.5 : 0.021;
        MN.g.add(K);
      }
      const held = BN.held && BN.held.kind === d.kind && BN.held.key === d.key;
      if (K.n != null && d.n > K.n) K.pop = 1; // ha llegado una más
      K.n = d.n;
      K.pop = Math.max(0, (K.pop || 0) - 0.03);
      const h = MN.items[i].lift;
      K.visible = !(held && d.n <= 1);
      K.position.set(r.x + r.w / 2, r.y + r.h * 0.66, 0.02 + 0.02 * h);
      if (d.kind === 'steel') {
        K.rotation.set(0.3, -1.25, 0.35);
        K.position.x += 0.022;
      }
      else K.rotation.set(0.35, 0.5 * Math.sin(t * 0.9 + i) + 0.4, 0.08);
      K.scale.setScalar(K.base * (1 + 0.2 * h + 0.7 * Math.sin(K.pop * 3.14)) * (d.sel ? 1.12 : 1));
      for (const q of K.mats) q.uniforms.opacity.value = d.off ? 0.16 : 1;
      if (!first && !d.off && d.kind === 'stone') first = { d, K };
    });
    // el arma, por delante de su tarjeta: se sacude al trabajarla
    const w = b && m.items.find((d) => d.kind === 'blade');
    if (w) {
      const im = icon(w.type, w.rc);
      if (im) {
        if (BN.wk !== w.type + w.rc) {
          BN.wk = w.type + w.rc;
          const cv = document.createElement('canvas');
          cv.width = cv.height = 512;
          const x = cv.getContext('2d');
          x.shadowColor = w.rc;
          x.shadowBlur = 18;
          x.drawImage(im, 16, 16, 480, 480);
          const M = BN.weap.material.uniforms.map;
          if (M.value) M.value.dispose();
          M.value = new THREE.CanvasTexture(cv);
          if (THREE.SRGBColorSpace) M.value.colorSpace = THREE.SRGBColorSpace;
          M.value.anisotropy = 4;
        }
        BN.jolt = Math.max(0, BN.jolt - 0.05);
        const j = BN.jolt * BN.jolt,
          sh = j + (BN.held && BN.rub > 0 ? 0.12 : 0);
        BN.weap.visible = true;
        BN.weap.position.set(b.x + 0.17 + (Math.random() - 0.5) * 0.012 * sh, b.y + b.h / 2 + (Math.random() - 0.5) * 0.012 * sh, 0.022 - 0.014 * j);
        BN.weap.rotation.set(0, 0.1 * Math.sin(t * 0.7), DIAG[w.type] ? -Math.PI / 4 : 0);
        BN.weap.scale.setScalar((DIAG[w.type] ? 0.235 : 0.155) * (1 + 0.06 * j));
      }
      if (BN.held && BN.rub > 0.01) {
        BN.bar.visible = true;
        BN.bar.position.set(b.x + 0.012, b.y + 0.014, 0.024);
        BN.bar.scale.set((b.w - 0.024) * BN.rub, 0.007, 1);
      }
    }
    // la primera vez, una piedra fantasma enseña el gesto
    if (m.hint && first && b && !BN.held) {
      const k = (t % 2.6) / 2.6,
        e = clamp((k - 0.1) / 0.35, 0, 1),
        ez = e * e * (3 - 2 * e),
        F = first.K.position,
        rub = k > 0.45 ? Math.sin((k - 0.45) * 22) * 0.07 : 0;
      BN.ghost.visible = true;
      BN.ghost.material.uniforms.color.value.set(first.d.col);
      BN.ghost.material.uniforms.opacity.value = 0.6 * (1 - clamp((k - 0.85) / 0.15, 0, 1));
      BN.ghost.position.set(F.x + (b.x + 0.17 + rub - F.x) * ez, F.y + (b.y + b.h / 2 + rub * 0.3 - F.y) * ez, 0.04 + 0.04 * Math.sin(ez * 3.14));
    }
    if (m.anim && m.anim.id !== BN.anim) {
      BN.anim = m.anim.id;
      if (b) result(m.anim, b);
    }
  }
  T.punchFx = () => FX.list.length;
  T.forgeHeld = () => BN.held && { kind: BN.held.kind, key: BN.held.key, mode: BN.held.mode, rub: BN.rub };
  T.menuLay = () => MN.lay;
  T.menuHover = () => MN.hover;
  T.drawn = () => (MN.m ? MN.m.items : []);

  /* láser de cada mano: trazo de tinta fino con punta roja */
  const LZ = {};
  function laser(h) {
    if (LZ[h]) return LZ[h];
    const g = new THREE.Group();
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(1, 0.35, 1, 6, 1, true).rotateX(Math.PI / 2).translate(0, 0, -0.5),
      colMat(0x1a1512, 0.55)
    );
    beam.scale.set(0.0016, 0.0016, 1);
    const dot = new THREE.Mesh(
      new THREE.SphereGeometry(1, 12, 8),
      colMat(0xc8102e, 1)
    );
    dot.scale.setScalar(0.005);
    beam.renderOrder = dot.renderOrder = 45;
    g.add(beam, dot);
    g.visible = false;
    rig.add(g);
    return (LZ[h] = { g, beam, dot });
  }

  /* ---- etiquetas 3D (sprites, metros de juego) ---- */
  const LAB = { pool: [], n: 0, cache: new Map() };
  function labTex(txt, col) {
    const k = txt + '|' + col;
    let t = LAB.cache.get(k);
    if (t) return t;
    const cv = document.createElement('canvas');
    cv.width = cv.height = 128;
    const x = cv.getContext('2d');
    x.font = '900 72px "Noto Serif JP","Yu Mincho",serif';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.lineWidth = 12;
    x.strokeStyle = '#0d0b0a';
    x.strokeText(txt, 64, 68);
    x.fillStyle = col || '#fff';
    x.fillText(txt, 64, 68);
    t = new THREE.CanvasTexture(cv);
    if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
    if (LAB.cache.size > 80) {
      for (const v of LAB.cache.values()) v.dispose();
      LAB.cache.clear();
    }
    LAB.cache.set(k, t);
    return t;
  }
  T.labels = {
    begin() {
      LAB.n = 0;
    },
    put(x, y, z, txt, col, sc) {
      let s = LAB.pool[LAB.n];
      if (!s) {
        if (LAB.pool.length >= 40) return;
        s = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthTest: false }));
        s.renderOrder = 35;
        s.userData.arW = 1;
        LAB.pool.push(s);
        scene.add(s);
      }
      LAB.n++;
      const tx = labTex(String(txt), col);
      if (s.material.map !== tx) {
        s.material.map = tx;
        s.material.needsUpdate = true;
      }
      // los sprites suman su tamaño en el espacio de la cámara (metros reales): se escala por el tablero
      const k = 0.9 * cfg.labelK * (sc || 1) * T.board.scale;
      s.scale.set(k, k, 1);
      s.position.set(x, y, z);
      s.visible = true;
    },
    end() {
      for (let i = LAB.n; i < LAB.pool.length; i++) LAB.pool[i].visible = false;
    },
  };

  /* ---- soporte ---- */
  T.check = async function () {
    try {
      T.supported = !!(navigator.xr && (await navigator.xr.isSessionSupported('immersive-ar')));
    } catch (_) {
      T.supported = false;
    }
    return T.supported;
  };

  /* ---- entrar / salir ---- */
  const ZN = { src: null, down: false, up: false, p0: null, Z: null, y: 0, poly: null, yaw: 0, room: {}, t: 0 };
  let hitSrc = null,
    hitSrcFor = null,
    viewerSpace = null,
    anchor = null,
    grab = null,
    snapArm = true,
    prevB = {},
    lastT = 0;

  T.enter = async function () {
    if (T.on || !navigator.xr) return false;
    T.err = '';
    const init = {
      requiredFeatures: ['local-floor', 'hit-test'],
      optionalFeatures: ['plane-detection', 'anchors', 'hand-tracking'],
    };
    if (cfg.depth) {
      init.optionalFeatures.push('depth-sensing');
      init.depthSensing = { usagePreference: ['gpu-optimized'], dataFormatPreference: ['luminance-alpha', 'float32'] };
    }
    let session;
    try {
      session = await navigator.xr.requestSession('immersive-ar', init);
    } catch (e) {
      T.err = String((e && e.message) || e);
      if (hooks.onError) hooks.onError(T.err);
      return false;
    }
    T.session = session;
    renderer.xr.enabled = true;
    renderer.xr.setReferenceSpaceType('local-floor');
    try {
      renderer.xr.setFramebufferScaleFactor(cfg.fb);
    } catch (_) {}
    T.save = {
      clear: renderer.getClearAlpha(),
      clipping: renderer.clippingPlanes,
      near: camera.near,
      parent: camera.parent,
    };
    await renderer.xr.setSession(session);
    try {
      renderer.xr.setFoveation(1);
    } catch (_) {}
    T.ref = renderer.xr.getReferenceSpace();
    try {
      viewerSpace = await session.requestReferenceSpace('viewer');
    } catch (_) {
      viewerSpace = null;
    }
    renderer.setClearAlpha(0);
    camera.near = 0.03;
    camera.updateProjectionMatrix();
    scene.add(rig);
    rig.add(camera);
    T.on = true;
    T.placing = true; // la mesa es de esta sesión: siempre se elige al entrar
    T.stage = 'room';
    T.grow = 0;
    ZN.t = 0;
    ZN.room = {};
    ZN.down = ZN.up = false;
    ZN.p0 = null;
    grab = null;
    anchor = null;
    hitSrc = null;
    hitSrcFor = null;
    prevB = {};
    lastT = 0;
    session.addEventListener('end', onEnd);
    session.addEventListener('inputsourceschange', () => {
      hitSrc = null;
      hitSrcFor = null;
    });
    // gatillo o pellizco: pulsa en el menú lo que apunta ese láser
    // con las cartas en arco cuenta al soltar: al cerrar el puño también se aprieta el gatillo, y eso no debe elegir
    session.addEventListener('selectstart', (e) => {
      if (T.stage === 'aim') {
        ZN.src = e.inputSource;
        ZN.down = true;
        return;
      }
      if (!MN.open || !MN.lay) return;
      const s = e.inputSource;
      if (MN.lay.arc) MN.down.set(s, { i: s._lzHit, sp: 0 });
      else if (MN.lay.bench) BN.gq.add(s);
      else if (!MN.lay.live) MN.sel.push(s);
    });
    session.addEventListener('selectend', (e) => {
      if (T.stage === 'aim' && ZN.p0) ZN.up = true;
      const s = e.inputSource,
        d = MN.down.get(s);
      if (BN.held && BN.held.s === s) BN.rq.add(s);
      MN.down.delete(s);
      if (d && MN.open && d.i >= 0 && d.i === s._lzHit && d.sp < 0.8) MN.sel.push(s);
    });
    MN.sel = [];
    MN.poke.clear();
    MN.fist.clear();
    MN.down.clear();
    MN.anchorHead = null;
    // three calcula mal el frustum común de los dos ojos con la cámara escalada (ver fixUnion)
    T.saveAuto = renderer.xr.cameraAutoUpdate;
    renderer.xr.cameraAutoUpdate = false;
    hooks.onEnter && hooks.onEnter();
    renderer.setAnimationLoop(hooks.frame);
    return true;
  };

  T.exit = function () {
    if (T.session)
      try {
        T.session.end();
      } catch (_) {
        onEnd();
      }
  };

  function onEnd() {
    if (!T.on) return;
    T.on = false;
    T.placing = false;
    T.stage = 'off';
    SMOKE.visible = TBL.g.visible = false;
    renderer.setAnimationLoop(null);
    try {
      if (hitSrc) hitSrc.cancel();
    } catch (_) {}
    hitSrc = null;
    if (anchor)
      try {
        anchor.delete();
      } catch (_) {}
    anchor = null;
    rig.remove(camera);
    if (T.save.parent) T.save.parent.add(camera);
    camera.position.set(0, 0, 0);
    camera.quaternion.identity();
    camera.scale.set(1, 1, 1);
    camera.near = T.save.near;
    camera.updateProjectionMatrix();
    scene.remove(rig);
    renderer.clippingPlanes = T.save.clipping || [];
    renderer.setClearAlpha(T.save.clear);
    T.labels.begin();
    T.labels.end();
    drop();
    ret.visible = HUD.mesh.visible = MN.g.visible = MN.arc.visible = false;
    fxClear();
    MN.open = false;
    MN.m = null;
    for (const k in LZ) LZ[k].g.visible = false;
    renderer.xr.cameraAutoUpdate = T.saveAuto !== false;
    T.vpad = null;
    T.camYaw = null;
    T.session = null;
    hooks.onExit && hooks.onExit();
  }

  T.replace = function () {
    T.placing = true;
    T.stage = 'aim';
    T.grow = 0;
    ZN.down = ZN.up = false;
    ZN.p0 = null;
    if (anchor)
      try {
        anchor.delete();
      } catch (_) {}
    anchor = null;
  };

  T.toggleFollow = function () {
    const cur = followOn(T.followMode, Math.min(...halfNow()), hooks.bound());
    T.followMode = !cur;
    return T.followMode;
  };

  const halfNow = () => [T.zone.w / 2 / T.board.scale, T.zone.d / 2 / T.board.scale];

  /* ---- sala: el Quest solo deja lanzar el escaneo una vez por sesión ---- */
  T.canScan = () => !!(T.session && T.session.initiateRoomCapture && !ZN.room.asked);
  T.scan = function () {
    if (!T.canScan()) return false;
    const r = ZN.room;
    r.asked = true;
    r.askT = ZN.t;
    r.doneT = null;
    const end = () => (r.doneT = ZN.t);
    try {
      T.session.initiateRoomCapture().then(end, end);
    } catch (_) {
      end();
    }
    return true;
  };
  T.rescan = function () {
    if (!T.canScan()) return false;
    T.replace();
    T.stage = 'room';
    ZN.force = true; // aunque ya haya planos
    T.scan();
    return true;
  };

  /* mesas de la sala: planos horizontales a la altura de una mesa */
  function tables(xf, ref) {
    const out = [],
      ps = xf.detectedPlanes;
    if (!ps || !ps.forEach) return out;
    ps.forEach((p) => {
      if (p.orientation && p.orientation !== 'horizontal') return;
      if (/floor|ceiling|wall|door|window/.test(p.semanticLabel || '')) return;
      const q = xf.getPose(p.planeSpace, ref);
      if (!q || !p.polygon || p.polygon.length < 3) return;
      const m = q.transform.matrix,
        poly = [];
      let y = 0;
      for (const v of p.polygon) {
        const w = applyM(m, [v.x, v.y, v.z]);
        poly.push([w[0], w[2]]);
        y += w[1] / p.polygon.length;
      }
      if (y > ZONE_DEF.yMin && y < ZONE_DEF.yMax) out.push({ poly, y, label: p.semanticLabel || '' });
    });
    return out;
  }

  /* apuntar, arrastrar y soltar la zona */
  function aimStep(xf, ref, srcs, head, headF) {
    const L = tables(xf, ref);
    T.tables = L.length;
    T.tableList = () => L;
    showTables(L);
    let src = null;
    for (const s of srcs) if (s.targetRaySpace && (s === ZN.src || (!src && s.handedness === 'right'))) src = s;
    if (!src) for (const s of srcs) if (s.targetRaySpace) src = s;
    const want = src ? src.targetRaySpace : viewerSpace;
    if (want && hitSrcFor !== want && T.session.requestHitTestSource) {
      hitSrcFor = want;
      try {
        if (hitSrc) hitSrc.cancel();
      } catch (_) {}
      hitSrc = null;
      T.session
        .requestHitTestSource({ space: want })
        .then((h) => {
          if (hitSrcFor === want) hitSrc = h;
          else h.cancel();
        })
        .catch(() => {});
    }
    const rp = want && xf.getPose(want, ref),
      o = rp && pose3(rp),
      d = rp && quatForward(quat4(rp));
    const onY = (y) => {
      if (!o || Math.abs(d[1]) < 1e-3) return null;
      const t = (y - o[1]) / d[1];
      return t > 0 && t < 6 ? { t, p: [o[0] + d[0] * t, o[2] + d[2] * t] } : null;
    };
    const look = headF ? yawOf([headF[0], 0, headF[2]]) : 0;
    let len = 0.6;
    if (ZN.p0) {
      // arrastrando: de esquina a esquina sobre el mismo plano
      const h = onY(ZN.y);
      if (h) {
        len = h.t;
        if (Math.hypot(h.p[0] - ZN.p0[0], h.p[1] - ZN.p0[1]) > ZONE_DEF.drag) ZN.drag = true;
        if (ZN.drag) {
          const Z = dragZone(ZN.p0, h.p, ZN.yaw); // libre: la cama o una mesa mal detectada también valen
          ZN.Z = Z;
          const g = Z || rectOf2(ZN.p0, h.p, ZN.yaw);
          showZone(g, ZN.y, !!Z);
        }
      }
      if (ZN.up) {
        ZN.up = false;
        ZN.p0 = null;
        if (ZN.Z && ZN.drag) {
          T.stage = 'confirm';
          T.pulse(40, 0.7);
        } else T.short = true; // un toque o una zona diminuta: hay que dibujarla
      }
    } else {
      let best = null;
      for (const t of L) {
        const h = onY(t.y);
        if (h && inPoly(h.p, t.poly) && (!best || h.t < best.h.t)) best = { h, t };
      }
      let p = null;
      if (best) {
        p = best.h.p;
        len = best.h.t;
        ZN.y = best.t.y;
        ZN.poly = best.t.poly;
        ZN.yaw = polyYaw(best.t.poly, look);
      } else {
        // sin mesa detectada: la superficie que toque el rayo, o delante de ti a la altura de una mesa
        ZN.poly = null;
        ZN.yaw = look;
        let y = null;
        if (hitSrc)
          for (const r of xf.getHitTestResults(hitSrc)) {
            const q = r.getPose(ref);
            if (!q) continue;
            const k = quat4(q);
            if (1 - 2 * (k[0] * k[0] + k[2] * k[2]) > 0.9) {
              const c = pose3(q);
              p = [c[0], c[2]];
              y = c[1];
              T.lastHit = { p: c };
              break;
            }
          }
        if (!p && head && headF) {
          const f = Math.hypot(headF[0], headF[2]) || 1;
          p = [head[0] + (headF[0] / f) * 0.8, head[2] + (headF[2] / f) * 0.8];
          y = Math.max(0.55, head[1] - 0.55);
        }
        if (p) {
          ZN.y = y;
          if (o) len = Math.hypot(p[0] - o[0], y - o[1], p[1] - o[2]);
        }
      }
      // punta del pincel: la primera esquina
      if (p) showZone({ x: p[0], z: p[1], yaw: ZN.yaw, w: 0.04, d: 0.04 }, ZN.y, true);
      else ret.visible = false;
      if (ZN.down && p) {
        ZN.p0 = p;
        ZN.Z = null;
        ZN.drag = T.short = false;
      }
    }
    ZN.down = false;
    for (const k in LZ) LZ[k].g.visible = false;
    if (o && src) {
      const Lz = laser(src.handedness === 'left' ? 'L' : 'R'),
        q = quat4(rp);
      Lz.g.visible = Lz.dot.visible = true;
      Lz.g.position.set(...o);
      Lz.g.quaternion.set(...q);
      Lz.beam.scale.z = len;
      Lz.dot.position.set(0, 0, -len);
      Lz.beam.material.opacity = 0.8;
    }
  }
  const rectOf2 = (p0, p1, yaw) => dragZone(p0, p1, yaw, null, { ...ZONE_DEF, min: 0 });

  /* menú de cada paso (lo dibuja drawMenu como cualquier otro) */
  T.stageMenu = function () {
    const info = (ico, label) => ({ kind: 'info', ico, label });
    if (T.stage === 'room') {
      const asked = ZN.room.asked;
      return { title: '卓 Tu habitación', sub: asked ? 'Mira alrededor y sigue los pasos del Quest' : 'Buscando tu habitación…', high: 1, sel: -1, foot: ' ', items: [info('🏠', asked ? 'Escaneando paredes y mesas' : 'Si no está escaneada, se abre el escaneo')] };
    }
    if (T.stage === 'confirm') {
      const Z = ZN.Z,
        items = [{ kind: 'btn', ico: '⚔', label: 'Jugar aquí', primary: true }];
      T.acts = ['ok'];
      if (ZN.poly) {
        items.push({ kind: 'btn', ico: '⛶', label: 'Usar toda la mesa' });
        T.acts.push('all');
      }
      items.push({ kind: 'btn', ico: '↺', label: 'Elegir otra vez' });
      T.acts.push('again');
      return { title: '卓 Zona de juego', sub: zoneTxt(Z), high: 1, sel: -1, foot: 'Láser y gatillo', items };
    }
    return {
      title: '卓 Dibuja tu zona',
      sub: ZN.p0 && ZN.Z ? zoneTxt(ZN.Z) : ZN.p0 || T.short ? 'Más grande: al menos ' + ZONE_DEF.min * 100 + ' cm por lado' : 'En la mesa, la cama, el suelo…',
      high: 1,
      sel: -1,
      foot: ' ',
      items: [info('⤢', 'Gatillo apretado y arrastra'), info('🗺', 'Más grande = ves más mapa')],
    };
  };
  /* medida de la zona y cuánto mapa cabe: 1/45 fijo, así que más zona = más mapa */
  function zoneTxt(Z) {
    const r = zoomRange(Z, hooks.bound(), cfg),
      k = clamp(cfg.scale, r.min, r.max),
      a = Math.min(1, (Z.w * Z.d) / k / k / (4 * hooks.bound() * hooks.bound()));
    return Math.round(Z.w * 100) + ' × ' + Math.round(Z.d * 100) + ' cm · ves el ' + Math.round(a * 100) + ' % del mapa';
  }
  function stagePress(i) {
    const a = (T.acts || [])[i];
    if (T.stage !== 'confirm' || !a) return;
    if (a === 'ok') T._go = true;
    else if (a === 'all') {
      ZN.Z = fitZone(ZN.poly, ZN.yaw) || ZN.Z;
      ZN.poly = null;
    } else T.replace();
  }
  function startPlay(xf, ref) {
    const Z = ZN.Z;
    T.zone = { w: Z.w, d: Z.d };
    T.range = zoomRange(T.zone, hooks.bound(), cfg);
    T.board.scale = clamp(cfg.scale, T.range.min, T.range.max);
    T.board.yaw = Z.yaw;
    T.board.pos = [Z.x, ZN.y + cfg.baseDepth * T.board.scale, Z.z];
    T.placing = false;
    T.placedOnce = true;
    T.stage = 'play';
    T.grow = CALM ? 1 : 0;
    T.needRelease = true; // el gatillo que coloca no ataca ni pulsa el menú
    ret.visible = TBL.g.visible = false;
    const h = halfNow(),
      b = hooks.bound();
    T.board.center = followCenter(T.board.center, hooks.focus(), 10, 10, h, b, followOn(T.followMode, Math.min(...h), b));
    makeAnchor(xf, ref, null);
    hooks.onPlaced && hooks.onPlaced();
  }

  /* vibración en los mandos (en AR no hay navigator.vibrate) */
  T.pulse = function (ms, k) {
    if (!T.session) return;
    for (const s of T.session.inputSources) {
      const h = s.gamepad && s.gamepad.hapticActuators && s.gamepad.hapticActuators[0];
      if (h && h.pulse)
        try {
          h.pulse(k == null ? 0.6 : k, ms);
        } catch (_) {}
    }
  };

  /* ---- por fotograma (antes de step) ---- */
  const pose3 = (p) => [p.transform.position.x, p.transform.position.y, p.transform.position.z];
  const quat4 = (p) => [p.transform.orientation.x, p.transform.orientation.y, p.transform.orientation.z, p.transform.orientation.w];

  T.update = function (t, xf) {
    if (!T.on || !xf) return;
    T.frames = (T.frames || 0) + 1;
    const dt = lastT ? clamp((t - lastT) / 1000, 0, 0.1) : 1 / 72;
    const rdt = lastT ? (t - lastT) / 1000 : 0; // sin tope: la velocidad del puño es la de verdad
    lastT = t;
    const ref = renderer.xr.getReferenceSpace() || T.ref;
    const srcs = T.session.inputSources;
    const bi = xrBoardInput(srcs);

    /* cabeza */
    const vpose = xf.getViewerPose(ref);
    let head = null,
      headF = null;
    if (vpose) {
      head = pose3(vpose);
      headF = headDir(quat4(vpose));
    }

    /* sala → zona → jugar */
    if (T.placing) {
      ZN.t += dt;
      if (T.stage === 'room') {
        const ps = xf.detectedPlanes,
          n = ps ? ps.size : 0;
        // «Volver a escanear»: los planos viejos no cuentan hasta que acabe
        const q = roomStep(ZN.room, { t: ZN.t, planes: ZN.force && ZN.room.doneT == null ? 0 : n, can: T.canScan() });
        T.room = q;
        if (q === 'escanear') T.scan();
        else if (q === 'lista' || q === 'sin-sala') {
          ZN.force = false;
          T.stage = 'aim';
          if (q === 'sin-sala') hooks.onToast && hooks.onToast('卓 Sin sala escaneada: dibuja tu zona donde quieras');
        }
      } else if (T.stage === 'aim') aimStep(xf, ref, srcs, head, headF);
      else if (T.stage === 'confirm') {
        showZone(ZN.Z, ZN.y, true);
        if (T._go) {
          T._go = false;
          startPlay(xf, ref);
        }
      }
    } else {
      ret.visible = false;
      /* ancla: si el Quest la sigue, el tablero no se mueve aunque se reajuste el mapa de la sala */
      if (anchor && !grab && xf.trackedAnchors && xf.trackedAnchors.has(anchor)) {
        const p = xf.getPose(anchor.anchorSpace, ref);
        if (p) {
          const a = pose3(p);
          T.board.pos = [a[0], a[1] + cfg.baseDepth * T.board.scale, a[2]];
        }
      }
    }

    /* sin agarre: con los gatillos laterales era incómodo (Daniel, 10 dic 2026).
       El tablero se coloca otra vez con el clic del stick izquierdo o desde la pausa. */

    /* menú abierto: láser, toque y stick derecho para desplazar */
    if (MN.open && head && T.stage !== 'aim') menuStep(xf, ref, srcs, head, bi, dt, rdt);
    else if (T.stage !== 'aim') {
      for (const k in LZ) LZ[k].g.visible = false;
      MN.sel.length = 0;
    }

    /* stick derecho: girar por pasos y zoom; clics: recolocar y seguir (no con el menú abierto) */
    if (!T.placing && (!MN.open || MN.m.live)) {
      const sn = snapTurn(bi.rx, snapArm, cfg.snap);
      snapArm = sn.armed;
      if (sn.d) {
        // gira el mapa un cuarto de vuelta: la zona de la mesa es la misma, cambian ancho y fondo
        T.board.yaw += sn.d;
        T.zone = { w: T.zone.d, d: T.zone.w };
      }
      T.range = zoomRange(T.zone, hooks.bound(), cfg); // el mapa puede haber cambiado
      const ns = clamp(zoomScale(T.board.scale, bi.ry, dt, cfg), T.range.min, T.range.max);
      if (ns !== T.board.scale) {
        T.board.pos[1] += cfg.baseDepth * (ns - T.board.scale); // la peana sigue apoyada en la mesa
        T.board.scale = ns;
      }
      if (bi.stickR && !prevB.stickR) hooks.onToast && hooks.onToast(T.toggleFollow() ? '卓 Seguir al rōnin' : '卓 Tablero fijo');
      if (bi.stickL && !prevB.stickL) {
        T.replace();
        hooks.onToast && hooks.onToast('卓 Dibuja otra vez tu zona');
      }
    }
    prevB = bi;

    /* seguir al rōnin */
    const bound = hooks.bound();
    const half = halfNow();
    const fon = followOn(T.followMode, Math.min(...half), bound);
    T.board.center = followCenter(T.board.center, T.held ? T.board.center : hooks.focus(), dt, cfg.followK, half, bound, fon);

    /* temblor: mueve un poco el tablero, nunca la cabeza (mareo) */
    const sk = (hooks.shake ? hooks.shake() : 0) * cfg.shakeK * T.board.scale;
    const B = sk > 1e-5 ? { ...T.board, pos: [T.board.pos[0] + (Math.random() - 0.5) * sk, T.board.pos[1] + (Math.random() - 0.5) * sk, T.board.pos[2]] } : T.board;

    /* rig = inversa del tablero */
    rig.matrix.fromArray(rigMatrix(B));
    rig.matrixWorldNeedsUpdate = true;

    /* ventana: el mapa se monta desde el centro. Los 5 planos están siempre (al elegir la zona, con medida 0),
       así los sombreadores se compilan antes de jugar */
    T.grow = T.placing ? 0 : Math.min(1, T.grow + dt / cfg.grow);
    const c = T.board.center,
      bd = cfg.baseDepth,
      ge = 1 - Math.pow(1 - T.grow, 3);
    T.half = [half[0] * ge, half[1] * ge];
    const pl = clipPlanes(c, T.half, -bd - 0.2);
    if (!T.planes) T.planes = Array.from({ length: 5 }, () => new THREE.Plane());
    renderer.clippingPlanes = T.planes;
    for (let i = 0; i < pl.length; i++) {
      T.planes[i].normal.set(pl[i].n[0], pl[i].n[1], pl[i].n[2]);
      T.planes[i].constant = pl[i].c;
    }
    SMOKE.visible = !T.placing;
    if (SMOKE.visible) {
      const y0 = B.pos[1] - bd * B.scale + 0.002,
        hh = bd * B.scale;
      SMOKE.position.set(B.pos[0], y0, B.pos[2]);
      SMOKE.rotation.set(0, B.yaw, 0);
      for (const m of SMOKE.children) m.position.y = m.userData.h * hh;
      smU.uT.value = (t / 1000) % 1000;
      smU.uH.value.set(Math.max(0.01, (T.zone.w / 2) * ge), Math.max(0.01, (T.zone.d / 2) * ge));
      smU.uG.value = Math.min(1, T.grow * 3);
    }

    /* camYaw: «adelante» del stick = hacia donde miras sobre la mesa */
    if (headF) {
      const cy = realDirToCamYaw(headF, T.board.yaw);
      if (cy != null) T.camYaw = cy;
    }

    /* mando virtual para el juego */
    if (T.needRelease && !bi.trig) T.needRelease = false;
    if (T.menuHold && !anyTrigger(srcs)) T.menuHold = false;
    T.vpad = T.placing || T.needRelease ? null : xrToPad(srcs);
    if (T.vpad && ((MN.open && !MN.m.live) || T.menuHold)) {
      // en los menús los gatillos son del láser: solo A acepta y B vuelve (con el stick)
      T.vpad.buttons[2] = { pressed: false, value: 0 };
      T.vpad.buttons[5] = { pressed: false, value: 0 };
    }

    /* HUD y panel de menús, en el borde de la mesa que tienes más cerca */
    placePanels(head, dt, headF);
    if (FX.list.length) fxStep(dt);
  };

  function cloneB(b) {
    return { pos: b.pos.slice(), yaw: b.yaw, scale: b.scale, center: b.center.slice() };
  }

  function makeAnchor(xf, ref, hit) {
    try {
      const y = T.board.pos[1] - cfg.baseDepth * T.board.scale;
      const s = Math.sin(T.board.yaw / 2),
        c = Math.cos(T.board.yaw / 2);
      let pr = null;
      if (hit && hit.r && hit.r.createAnchor) pr = hit.r.createAnchor();
      else if (xf.createAnchor && typeof XRRigidTransform !== 'undefined')
        pr = xf.createAnchor(new XRRigidTransform({ x: T.board.pos[0], y, z: T.board.pos[2] }, { x: 0, y: s, z: 0, w: c }), ref);
      if (pr && pr.then)
        pr.then((a) => {
          if (T.on && !grab) anchor = a;
          else a.delete();
        }).catch(() => {});
    } catch (_) {}
  }

  const hv = new THREE.Vector3();
  function placePanels(head, dt, headF) {
    const b = T.board;
    if (!head) return;
    // HUD: en el borde de la mesa que tienes más cerca
    let dx = head[0] - b.pos[0],
      dz = head[2] - b.pos[2];
    const l = Math.hypot(dx, dz) || 1;
    dx /= l;
    dz /= l;
    // del centro de la zona a su borde, en esa dirección
    const ld = toYaw([dx, dz], b.yaw),
      halfR = Math.min(T.zone.w / 2 / Math.max(1e-3, Math.abs(ld[0])), T.zone.d / 2 / Math.max(1e-3, Math.abs(ld[1])));
    const k = 1 - Math.exp(-6 * dt);
    const H = HUD.mesh;
    const tH = [b.pos[0] + dx * (halfR + 0.07), b.pos[1] + cfg.hudH, b.pos[2] + dz * (halfR + 0.07)]; // por fuera y bajo: no tapa el mapa
    H.scale.setScalar(clamp(Math.min(T.zone.w, T.zone.d) / 0.9, 0.6, 1));
    if (!H.userData.ok) {
      H.position.set(...tH);
      H.userData.ok = 1;
    }
    H.position.lerp(hv.set(...tH), k);
    {
      const ex = head[0] - H.position.x,
        ey = head[1] - H.position.y,
        ez = head[2] - H.position.z;
      H.rotation.order = 'YXZ';
      H.rotation.set(-Math.atan2(ey, Math.hypot(ex, ez)) * 0.6, Math.atan2(ex, ez), 0);
    }
    // menú: fijo en el mundo, al alcance de la mano; se recoloca solo si te alejas o giras mucho
    if (MN.open) {
      const ah = MN.anchorHead;
      const moved = !ah || Math.hypot(head[0] - ah[0], head[2] - ah[2]) > 0.45 || Math.abs(head[1] - ah[1]) > 0.35;
      if (moved) {
        MN.anchorHead = head.slice();
        // al colocar: más alto y más lejos, para no tapar la mesa a la que apuntas
        const arc = MN.lay && MN.lay.arc;
        // encima mismo del tablero no hay «hacia el tablero»: entonces, hacia donde miras
        const to = headF && Math.hypot(dx * l, dz * l) < 0.3 ? [head[0] + headF[0], 0, head[2] + headF[2]] : b.pos;
        MN.pose = menuPose(head, to, MN.m && MN.m.high ? { ...MENU_DEF, dist: 0.85, drop: -0.04 } : arc ? TRAY_DEF : MN.mode === 'bench' ? BENCH_DEF : MN.mode === 'live' ? PICK_DEF : MENU_DEF);
        MN.arcTo = { pos: [head[0], head[1] - ARC_DEF.drop, head[2]], yaw: MN.pose.yaw };
        if (!MN.g.userData.ok) {
          MN.g.position.set(...MN.pose.pos);
          MN.g.rotation.set(MN.pose.pitch, MN.pose.yaw, 0);
          MN.g.userData.ok = 1;
          MN.arcCur = { pos: MN.arcTo.pos.slice(), yaw: MN.arcTo.yaw };
        }
      }
      const p = MN.pose,
        km = 1 - Math.exp(-8 * dt);
      MN.g.position.lerp(hv.set(...p.pos), km);
      let dy = p.yaw - MN.g.rotation.y;
      dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      MN.g.rotation.set(MN.g.rotation.x + (p.pitch - MN.g.rotation.x) * km, MN.g.rotation.y + dy * km, 0);
      MN.g.updateMatrix();
      const A = MN.arcCur,
        B = MN.arcTo;
      for (let i = 0; i < 3; i++) A.pos[i] += (B.pos[i] - A.pos[i]) * km;
      A.yaw += Math.atan2(Math.sin(B.yaw - A.yaw), Math.cos(B.yaw - A.yaw)) * km;
      MN.arc.position.set(...A.pos);
      MN.arc.rotation.set(0, A.yaw, 0);
    }
  }

  /* gatillo de cualquier mando (para no atacar al cerrar un menú con el láser) */
  function anyTrigger(srcs) {
    for (const s of srcs) if (s.gamepad && btn(s.gamepad, 0)) return true;
    return false;
  }

  /* ---- interacción con el menú: láser (gatillo o pellizco), toque con el dedo o la punta del mando ---- */
  const pq = () => [MN.g.quaternion.x, MN.g.quaternion.y, MN.g.quaternion.z, MN.g.quaternion.w];
  const pp = () => [MN.g.position.x, MN.g.position.y, MN.g.position.z];
  const pickable = (i) => MN.m && MN.m.items[i] && MN.m.items[i].kind !== 'info' && !MN.m.items[i].off;
  // en el banco, el roce de la mano solo pulsa botones: las piedras se cogen y la hoja se trabaja
  const pokable = (i) => pickable(i) && !(MN.lay.bench && (GRAB[MN.m.items[i].kind] || MN.m.items[i].kind === 'blade'));
  function menuStep(xf, ref, srcs, head, bi, dt, rdt) {
    if (!MN.lay) return;
    const P = pp(),
      Q = pq(),
      lay = MN.lay;
    let hov = -1,
      hovSrc = null,
      edge = 0;
    const arc = lay.arc && MN.arcCur;
    const ready = performance.now() - MN.openAt > 350; // lo que ya venía moviéndose al abrirse no elige
    const tray = !lay.arc || lay.tray;
    const cards = []; // {i, r, c: pose real}
    if (arc) lay.rects.forEach((r, i) => r && r.arc && cards.push({ i, r, c: cardPose(arc, r.arc) }));
    const push = [];
    let hitP = null;
    const seen = {};
    for (const s of srcs) {
      const h = s.handedness === 'left' ? 'L' : 'R';
      seen[h] = 1;
      const Lz = laser(h);
      const rp = s.targetRaySpace && xf.getPose(s.targetRaySpace, ref);
      if (!rp) {
        Lz.g.visible = false;
        continue;
      }
      const o = pose3(rp),
        q = quat4(rp),
        d = quatForward(q);
      // puño contra las cartas
      let fs = 0;
      if (arc) {
        let f = null;
        if (s.hand && xf.getJointPose) {
          const j = s.hand.get && s.hand.get('middle-finger-phalanx-proximal'); // los nudillos
          const jp = j && xf.getJointPose(j, ref);
          if (jp) f = pose3(jp);
        } else {
          const gp = s.gripSpace && xf.getPose(s.gripSpace, ref);
          f = gp ? pose3(gp) : o;
        }
        let F = MN.fist.get(s);
        if (!F) MN.fist.set(s, (F = { p: null, sp: 0, c: [] }));
        if (f) {
          if (F.p && rdt > 0) F.sp += (Math.hypot(f[0] - F.p[0], f[1] - F.p[1], f[2] - F.p[2]) / rdt - F.sp) * 0.6;
          F.p = f;
          for (const k of cards) {
            const st = F.c[k.i] || (F.c[k.i] = {});
            const res = punchStep(st, toPanel(f, k.c.p, k.c.q), rdt, k.r.w / 2, k.r.h / 2);
            if (res.near && hov < 0) {
              hov = k.i;
              hovSrc = s;
            }
            if (res.push) push[k.i] = Math.max(push[k.i] || 0, res.push);
            if (res.hit && ready && !hitP && pickable(k.i)) hitP = { i: k.i, s, ...res };
          }
        } else F.p = null;
        fs = F.sp;
        const dn = MN.down.get(s);
        if (dn) dn.sp = Math.max(dn.sp, fs);
      }
      // toque: yema del índice (manos) o punta del mando
      let tip = null;
      if (s.hand && xf.getJointPose) {
        const j = s.hand.get && s.hand.get('index-finger-tip');
        const jp = j && xf.getJointPose(j, ref);
        if (jp) tip = pose3(jp);
      } else tip = [o[0] + d[0] * 0.012, o[1] + d[1] * 0.012, o[2] + d[2] * 0.012];
      if (tip && tray && fs < 1) {
        const lt = toPanel(tip, P, Q);
        const inPanel = Math.abs(lt[0]) <= lay.W / 2 && Math.abs(lt[1]) <= lay.H / 2;
        const i = inPanel ? pickRect(lay.rects, lt[0], lt[1]) : -1;
        const ok = i >= 0 && pickable(i);
        let st = MN.poke.get(s);
        if (!st) MN.poke.set(s, (st = { armed: true }));
        if (ok && lt[2] < 0.07 && lt[2] > -0.04) {
          hov = i;
          hovSrc = s;
        }
        T.lastPoke = { h, x: +lt[0].toFixed(3), y: +lt[1].toFixed(3), z: +lt[2].toFixed(3), i, ok, armed: st.armed };
        const holding = BN.held && BN.held.s === s;
        if (pokeStep(st, lt[2], ok && pokable(i) && !holding)) press(i, s, 'poke');
        if (!MN.lay) return;
      }
      if (lay.live) {
        // la partida sigue: aquí no hay láser, que el gatillo es para atacar
        Lz.g.visible = false;
        continue;
      }
      // láser
      let hit = tray ? rayPanel(o, d, P, Q) : null,
        ci = -1;
      for (const k of cards) {
        const a = rayPanel(o, d, k.c.p, k.c.q);
        if (a && Math.abs(a.x) <= k.r.w / 2 && Math.abs(a.y) <= k.r.h / 2 && (ci < 0 || a.t < hit.t)) {
          hit = a;
          ci = k.i;
        }
      }
      const onP = ci >= 0 ? hit.t < 4 : hit && Math.abs(hit.x) <= lay.W / 2 + 0.01 && Math.abs(hit.y) <= lay.H / 2 + 0.01 && hit.t < 4;
      Lz.g.visible = true;
      Lz.g.position.set(o[0], o[1], o[2]);
      Lz.g.quaternion.set(q[0], q[1], q[2], q[3]);
      const len = onP ? hit.t : 0.35;
      Lz.beam.scale.z = len;
      Lz.dot.position.set(0, 0, -len);
      Lz.dot.visible = !!onP;
      Lz.beam.material.opacity = onP ? 0.8 : 0.3;
      if (onP) {
        const i = ci >= 0 ? ci : pickRect(lay.rects, hit.x, hit.y);
        if (i >= 0 && pickable(i) && hov < 0) {
          hov = i;
          hovSrc = s;
        }
        // apuntar al borde de arriba/abajo de la lista la desplaza
        if (ci < 0 && lay.maxScroll > 0 && Math.abs(hit.x) < lay.W / 2) {
          const yTop = lay.top,
            yBot = lay.top - lay.viewH;
          if (hit.y > yTop - 0.02 && hit.y < yTop + 0.03) edge = -1;
          else if (hit.y < yBot + 0.02 && hit.y > yBot - 0.035) edge = 1;
        }
        Lz.dot.material.color.setHex(i >= 0 && pickable(i) ? 0xc8102e : 0x1a1512);
        s._lzHit = i;
      } else s._lzHit = -1;
      if (lay.bench) benchStep(s, tip, d, q, hit, rdt);
    }
    if (BN.held && !Array.from(srcs).includes(BN.held.s)) drop();
    for (const k in LZ) if (!seen[k]) LZ[k].g.visible = false;
    // gatillo o pellizco: pulsa lo que apunta ese láser
    MN.push = push;
    if (hitP) {
      MN.sel.length = 0;
      press(hitP.i, hitP.s, 'punch', hitP);
      return;
    }
    for (const s of MN.sel.splice(0)) {
      const i = s._lzHit;
      if (i != null && i >= 0 && pickable(i)) press(i, s, 'laser');
    }
    // desplazar: borde apuntado o stick derecho
    let sv = edge * 0.28;
    if (Math.abs(bi.ry) > 0.3) sv += bi.ry * 0.35;
    if (sv) MN.scroll = clamp(MN.scroll + sv * dt, 0, lay.maxScroll);
    if (hov !== MN.hover) {
      MN.hover = hov;
      if (hov >= 0) {
        hooks.menuHover && hooks.menuHover(hov);
        buzz(hovSrc, 0.18, 10);
      }
    }
  }
  function buzz(s, k, ms) {
    const h = s && s.gamepad && s.gamepad.hapticActuators && s.gamepad.hapticActuators[0];
    if (h && h.pulse)
      try {
        h.pulse(k, ms);
      } catch (_) {}
  }
  function press(i, s, how, hit) {
    const it = MN.items[i],
      r = MN.lay && MN.lay.rects[i];
    if (it) it.flash = 1;
    if (r && r.arc && MN.arcCur) {
      const v = how === 'punch' ? Math.max(hit.v, 1.5) : 1.2;
      burst(i, v, hit ? hit.x : 0, hit ? hit.y : 0);
      MN.gone = { i, until: performance.now() + 900 }; // el hueco queda vacío mientras el juego cierra el menú
      buzz(s, how === 'punch' ? clamp(v / 3.5, 0.6, 1) : 0.7, how === 'punch' ? 80 : 35);
      MN.openAt = performance.now(); // un puñetazo, una carta
      for (const F of MN.fist.values()) F.c.length = 0;
      MN.down.clear();
      T.lastPunch = { i, how, v: +v.toFixed(2) };
    } else buzz(s, 0.7, 35);
    T.lastPress = { i, how };
    if (!MN.lay.live) T.menuHold = true; // el gatillo que pulsa no ataca al volver al juego
    if (T.placing) return stagePress(i);
    hooks.menuPress && hooks.menuPress(i, how, hit ? hit.v : 0);
  }

  /* para las pruebas: centro real de una tarjeta, su normal, y si un punto real entra en el recorte de la cámara */
  T.menuPoint = function (i) {
    const r = MN.lay && MN.lay.rects[i];
    if (!r) return null;
    if (r.arc) {
      if (!MN.arcCur) return null;
      const k = cardPose(MN.arcCur, r.arc);
      return { p: k.p, n: qrot(k.q, [0, 0, 1]), vis: true, arc: true };
    }
    const Q = pq(),
      P = pp(),
      c = qrot(Q, [r.x + r.w / 2, r.y + r.h / 2, 0]),
      n = qrot(Q, [0, 0, 1]);
    return { p: [P[0] + c[0], P[1] + c[1], P[2] + c[2]], n, vis: r.vis };
  };
  /** ¿Se dibuja algo del juego en (x, z) con ese radio? Solo depende de la ventana de la mesa. */
  T.sees = (x, z, r) => inWindow(T.board.center, T.half, x, z, r);
  /* para las pruebas: la cámara común, la escala y parar el seguimiento del rōnin */
  T.xrCam = () => renderer.xr.getCamera();
  T.setScale = (v) => {
    T.board.pos[1] += cfg.baseDepth * (v - T.board.scale);
    T.board.scale = v;
  };
  T.hold = (v) => (T.held = v);
  T.hudPos = () => HUD.mesh.position.toArray();
  /* stick [x, y] → dirección real sobre la mesa en la que andará el rōnin */
  T.walkDir = (st) => {
    const a = T.camYaw,
      g = [Math.sin(a) * -st[1], Math.cos(a) * -st[1]];
    return fromYaw(g, T.board.yaw);
  };
  /** Medidas para ?ardebug=1 y las pruebas. */
  T.stats = () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles });

  /* diagnóstico: dónde cae el centro del menú en la pantalla del ojo izquierdo */
  T.dbgMenu = function () {
    const X = renderer.xr.getCamera(),
      L = X.cameras && X.cameras[0];
    MN.g.updateMatrixWorld(true);
    const w = new THREE.Vector3().setFromMatrixPosition(MN.g.matrixWorld);
    const ndc = L ? w.clone().project(L) : null;
    const items = MN.items.filter((i) => i.mesh.visible).length;
    return { vis: MN.g.visible, open: MN.open, local: MN.g.position.toArray().map((v) => +v.toFixed(3)), world: w.toArray().map((v) => +v.toFixed(2)), ndc: ndc && ndc.toArray().map((v) => +v.toFixed(3)), items, bgVis: MN.bg.mesh.visible, bgScale: MN.bg.mesh.scale.toArray(), scale: MN.g.scale.x, near: L && L.near, calls: renderer.info.render.calls };
  };

  /** Stick en el menú: un hueco por toque, según el dibujo del panel. */
  T.menuNav = function (cur, dir) {
    if (!MN.lay) return cur;
    const n = gridNav(MN.lay.rects, cur, dir, pickable);
    if (n >= 0 && MN.lay.rects[n]) MN.scroll = scrollToShow(MN.lay, n);
    return n;
  };

  /** three descarta lo que queda fuera de un cono común a los dos ojos, y con la cámara escalada (rig ×1/escala) lo
   *  calcula mal: el plano cercano se aleja al alejar el zoom y las piezas desaparecían al girar la cabeza.
   *  Sobre una mesa se ve casi todo a la vez, así que aquí no se descarta nada por la mirada: una caja de 100 m
   *  alrededor de la cabeza (mantiene el orden por distancia). Qué sobra lo decide T.sees. */
  T.preRender = function (cam) {
    if (!T.on || !renderer.xr.isPresenting) return;
    rig.updateMatrixWorld(true);
    renderer.xr.updateCamera(cam);
    const X = renderer.xr.getCamera();
    X.projectionMatrix.makeOrthographic(-50, 50, 50, -50, -50, 50);
    X.projectionMatrixInverse.copy(X.projectionMatrix).invert();
    T.unionFixed = (T.unionFixed || 0) + 1;
  };

  /* ---- dibujar HUD ---- */
  T.drawHud = function (d) {
    const P = HUD;
    P.mesh.visible = T.on && !T.placing && !!d;
    if (!P.mesh.visible) return;
    const sig = [d.hp.toFixed(3), d.wave, d.kills, d.banner, (d.banA || 0).toFixed(1), d.boss ? d.boss.n + d.boss.f.toFixed(3) : '', d.pips, d.combo, (d.dmg || 0).toFixed(1), d.hint, d.dbg].join('|');
    if (sig === P.sig) return;
    P.sig = sig;
    const x = P.x,
      W = P.cv.width,
      Hh = P.cv.height;
    x.clearRect(0, 0, W, Hh);
    x.fillStyle = d.dmg > 0 ? `rgba(120,10,20,${0.78 + 0.2 * d.dmg})` : 'rgba(16,13,11,.78)';
    rr(x, 4, 4, W - 8, Hh - 8, 18);
    x.fill();
    x.strokeStyle = '#c8102e';
    x.lineWidth = 3;
    x.stroke();
    // vida
    x.fillStyle = '#2a2220';
    rr(x, 24, 22, W - 48, 22, 6);
    x.fill();
    x.fillStyle = d.hp > 0.3 ? '#c8102e' : '#ff3a3a';
    rr(x, 24, 22, Math.max(0, (W - 48) * d.hp), 22, 6);
    x.fill();
    x.font = '800 26px system-ui,sans-serif';
    x.fillStyle = '#efe9df';
    x.textBaseline = 'top';
    x.textAlign = 'left';
    x.fillText(d.wave, 24, 56);
    x.textAlign = 'right';
    x.fillText(d.kills, W - 24, 56);
    // cargas de dash / especial
    x.textAlign = 'left';
    for (let i = 0; i < (d.pips || []).length; i++) {
      const p = d.pips[i];
      x.beginPath();
      x.arc(36 + i * 26, 106, 9, 0, 7);
      x.fillStyle = p.on ? (p.sp ? '#e0283c' : '#efe9df') : 'rgba(239,233,223,.18)';
      x.fill();
    }
    if (d.combo) {
      x.textAlign = 'right';
      x.font = '900 30px system-ui,sans-serif';
      x.fillStyle = '#ffd23a';
      x.fillText(d.combo, W - 24, 92);
    }
    // jefe
    if (d.boss) {
      x.textAlign = 'center';
      x.font = '800 18px system-ui,sans-serif';
      x.fillStyle = '#efe9df';
      x.fillText(d.boss.n, W / 2, 128);
      x.fillStyle = '#2a2220';
      x.fillRect(40, 150, W - 80, 10);
      x.fillStyle = '#c8102e';
      x.fillRect(40, 150, (W - 80) * clamp(d.boss.f, 0, 1), 10);
    }
    if (d.dbg) {
      x.textAlign = 'right';
      x.font = '700 17px ui-monospace,monospace';
      x.fillStyle = '#ffd23a';
      x.fillText(d.dbg, W - 24, 34);
    }
    if (d.hint && !d.boss) {
      x.textAlign = 'center';
      x.font = '600 17px system-ui,sans-serif';
      x.fillStyle = 'rgba(239,233,223,.7)';
      x.fillText(d.hint, W / 2, 138);
    }
    // aviso grande
    if (d.banner && d.banA > 0.02) {
      x.globalAlpha = Math.min(1, d.banA);
      x.fillStyle = 'rgba(200,16,46,.92)';
      rr(x, 14, Hh - 50, W - 28, 40, 8);
      x.fill();
      x.fillStyle = '#fff';
      x.textAlign = 'center';
      x.font = '900 24px system-ui,sans-serif';
      x.fillText(fit(x, d.banner, W - 44), W / 2, Hh - 43);
      x.globalAlpha = 1;
    }
    P.tex.needsUpdate = true;
  };

  /* ---- menú 3D: estilo tinta (papel washi, pincel, sello rojo, cartas de los kami) ----
   m = {title, sub, sel, items:[{kind:'card'|'btn'|'info', label, ico, tag, name, desc, hint, kbg, col, rc, primary}]} */
  const SERIF = '"Noto Serif JP","Yu Mincho","Hiragino Mincho ProN",serif',
    SANS = 'system-ui,"Segoe UI",Roboto,sans-serif';
  T.drawMenu = function (m) {
    MN.open = T.on && !!m;
    if (!m) {
      MN.g.visible = MN.arc.visible = false;
      MN.key = '';
      MN.fist.clear();
      MN.down.clear();
      MN.m = null;
      MN.lay = null;
      MN.hover = -1;
      MN.anchorHead = null;
      MN.g.userData.ok = 0;
      for (const it of MN.items) it.mesh.visible = false;
      MN.mode = '';
      drawBench(null, {}, 0);
      return;
    }
    const keyNew = m.title + '|' + m.items.length + '|' + m.items.map((d) => d.kind + (d.name || d.label || '')).join('¦');
    if (MN.m && !!MN.m.high !== !!m.high) MN.anchorHead = null;
    if (MN.key !== keyNew) {
      // menú nuevo: arriba del todo y el panel aparece con un pequeño rebote
      if (!MN.m || MN.m.title !== m.title) MN.pop = 0;
      MN.openAt = performance.now();
      MN.gone = null;
      MN.down.clear();
      for (const F of MN.fist.values()) F.c.length = 0;
      MN.key = keyNew;
      MN.scroll = 0;
    }
    MN.m = m;
    // el desplazamiento solo sigue al foco cuando lo mueve el stick (menuNav): el juego enfoca solo botones de abajo
    const lay = (MN.lay = m.bench ? benchLayout(m.items) : m.live ? pickLayout(m.items) : arcMenu(m.items, MN.scroll)),
      mode = lay.arc ? 'arc' : lay.bench ? 'bench' : lay.live ? 'live' : 'menu';
    MN.scroll = lay.scroll;
    if (MN.mode !== mode) {
      // de panel a cartas, a la forja…: se coloca de nuevo delante de ti
      MN.mode = mode;
      MN.anchorHead = null;
      MN.g.userData.ok = 0;
    }
    MN.arc.visible = MN.open && !!lay.arc;
    MN.g.visible = MN.open && (!lay.arc || lay.tray);
    if (lay.arc) drawBan(m);
    if (MN.g.visible) drawBg(m, lay);
    const age = (performance.now() - MN.openAt) / 1000;
    let cn = 0;
    // tarjetas
    while (MN.items.length < m.items.length) MN.items.push(newItem());
    const t = performance.now() / 1000;
    MN.pop = Math.min(1, (MN.pop || 0) + 0.08);
    const popS = 0.9 + 0.1 * easeBack(MN.pop);
    MN.g.scale.setScalar(popS);
    for (let i = 0; i < MN.items.length; i++) {
      const it = MN.items[i],
        d = m.items[i],
        r = lay.rects[i];
      if (!d || !r || !r.vis || (MN.gone && MN.gone.i === i && performance.now() < MN.gone.until)) {
        it.mesh.visible = false;
        continue;
      }
      const hov = i === MN.hover,
        foc = i === m.sel;
      const st = (hov ? 'h' : '') + (foc ? 'f' : '') + (it.flash > 0.5 ? 'p' : '');
      const sig = st + (d.type ? BN.iv : '') + JSON.stringify(d) + r.w.toFixed(3) + r.h.toFixed(3);
      if (sig !== it.sig) {
        it.sig = sig;
        drawItem(it, d, r.w, r.h, hov, foc, it.flash > 0.5);
      }
      const lift = d.kind === 'info' ? 0 : hov ? 1 : foc ? 0.55 : 0;
      it.lift += (lift - it.lift) * 0.3;
      it.flash = Math.max(0, it.flash - 0.06);
      const k = 1 + 0.045 * it.lift - 0.05 * it.flash;
      it.mesh.visible = true;
      if (r.arc) {
        // carta del arco: sale desde delante de ti hasta su sitio, flota un poco y cede si la empujas
        if (it.mesh.parent !== MN.arc) MN.arc.add(it.mesh);
        const a = clamp((age - cn * 0.07) / 0.3, 0, 1),
          e = easeBack(a),
          c = cardPose({ pos: [0, 0, 0], yaw: 0 }, { a: r.arc.a * e }),
          n = qrot(c.q, [0, 0, 1]),
          f = 0.03 * it.lift - (MN.push[i] || 0);
        cn++;
        it.mesh.position.set(c.p[0] + n[0] * f, c.p[1] + n[1] * f + Math.sin(t * 1.4 + i * 1.9) * 0.004, c.p[2] + n[2] * f);
        it.mesh.quaternion.set(...c.q);
        it.mesh.scale.set(r.w * k * Math.max(0.01, e), r.h * k * Math.max(0.01, e), 1);
        continue;
      }
      if (it.mesh.parent !== MN.g) MN.g.add(it.mesh);
      it.mesh.position.set(r.x + r.w / 2, r.y + r.h / 2, 0.003 + 0.016 * it.lift);
      it.mesh.scale.set(r.w * k, r.h * k, 1);
      // la carta apuntada se inclina un poco hacia ti
      if (d.kind === 'blade') it.mesh.scale.set(r.w, r.h, 1);
      it.mesh.rotation.set(d.kind === 'card' ? -0.12 * it.lift : 0, d.kind === 'card' ? Math.sin(t * 2 + i) * 0.02 * it.lift : 0, 0);
    }
    drawBench(m, lay, t);
  };
  const easeBack = (x) => 1 + 2.7 * Math.pow(x - 1, 3) + 1.7 * Math.pow(x - 1, 2);

  function newItem() {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 16;
    const tex = new THREE.CanvasTexture(cv);
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), uiMat(tex));
    mesh.renderOrder = 42;
    mesh.visible = false;
    MN.g.add(mesh);
    return { mesh, cv, x: cv.getContext('2d'), tex, sig: '', lift: 0, flash: 0 };
  }

  /* tira de papel con el título, encima de las cartas */
  function drawBan(m) {
    const sig = m.title + '|' + (m.sub || '');
    if (sig === BAN.sig) return;
    BAN.sig = sig;
    const x = BAN.x,
      W = 1024,
      H = 220;
    let sd = 23;
    const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    x.clearRect(0, 0, W, H);
    x.fillStyle = '#f1eadc';
    x.beginPath(); // bordes rasgados
    x.moveTo(14, 16);
    x.lineTo(W - 14, 10);
    for (let y = 10; y < H - 14; y += 16) x.lineTo(W - 12 - rnd() * 18, y + 8);
    x.lineTo(14, H - 10);
    for (let y = H - 14; y > 16; y -= 16) x.lineTo(10 + rnd() * 18, y - 8);
    x.closePath();
    x.fill();
    brush(x, 40, H - 24, W - 46, H - 30, 9, rnd);
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillStyle = '#16110e';
    let fs = 78;
    do x.font = `900 ${fs}px ${SERIF}`;
    while (x.measureText(m.title || '').width > W - 110 && (fs -= 4) > 40);
    x.fillText(fit(x, m.title || '', W - 110), W / 2, 76);
    x.fillStyle = '#c8102e';
    x.font = '800 38px ' + SANS;
    x.fillText('👊 Dale un puñetazo a una · o láser y gatillo', W / 2, 148);
    BAN.tex.needsUpdate = true;
  }

  /* fondo: papel con fibras, marco de pincel, sello rojo y título */
  function drawBg(m, lay) {
    const B = MN.bg;
    B.mesh.scale.set(lay.W, lay.H, 1);
    if (lay.arc) m = { title: '', sub: '', foot: m.foot }; // el título va encima de las cartas
    const sig = (lay.arc ? 'arc' : '') + m.title + '|' + m.sub + '|' + lay.H.toFixed(3) + '|' + (lay.maxScroll > 0 ? (lay.scroll > 0.001 ? 'u' : '') + (lay.scroll < lay.maxScroll - 0.001 ? 'd' : '') : '') + '|' + (m.foot || '');
    if (sig === B.sig) return;
    B.sig = sig;
    const PX = 2048,
      W = 1024,
      Hh = Math.round((W * lay.H) / lay.W);
    if (B.cv.height !== Hh) {
      B.cv.height = Hh;
      B.tex.dispose(); // la textura de la GPU tiene tamaño fijo: si cambia el lienzo hay que rehacerla
    }
    const x = B.x;
    x.clearRect(0, 0, W, Hh);
    // papel
    const g = x.createLinearGradient(0, 0, 0, Hh);
    g.addColorStop(0, '#f1eadc');
    g.addColorStop(1, '#e3d8c4');
    x.fillStyle = g;
    rr(x, 10, 10, W - 20, Hh - 20, 26);
    x.fill();
    // fibras del washi (siempre iguales)
    let sd = 7;
    const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    x.strokeStyle = 'rgba(120,96,70,.07)';
    x.lineWidth = 1.2;
    for (let i = 0; i < 260; i++) {
      const px = 20 + rnd() * (W - 40),
        py = 20 + rnd() * (Hh - 40),
        a = rnd() * 6.28,
        l = 6 + rnd() * 22;
      x.beginPath();
      x.moveTo(px, py);
      x.quadraticCurveTo(px + Math.cos(a) * l * 0.5 + rnd() * 4, py + Math.sin(a) * l * 0.5, px + Math.cos(a) * l, py + Math.sin(a) * l);
      x.stroke();
    }
    // marco de pincel: trazos que no cierran del todo y se secan
    brush(x, 26, 26, W - 26, 26, 9, rnd);
    brush(x, W - 26, 22, W - 28, Hh - 30, 7, rnd);
    brush(x, W - 22, Hh - 26, 30, Hh - 28, 10, rnd);
    brush(x, 26, Hh - 22, 28, 34, 6, rnd);
    // sello rojo 印 con el primer kanji del título (o 卓)
    const kj = (String(m.title).match(/[\u3040-\u30ff\u3400-\u9fff]/) || ['卓'])[0];
    if (!lay.arc) {
    x.save();
    x.translate(W - 92, 84);
    x.rotate(-0.06);
    x.fillStyle = '#c8102e';
    rr(x, -44, -44, 88, 88, 10);
    x.fill();
    x.strokeStyle = '#f1eadc';
    x.lineWidth = 4;
    rr(x, -36, -36, 72, 72, 6);
    x.stroke();
    x.fillStyle = '#f7f0e2';
    x.font = '900 52px ' + SERIF;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText(kj, 0, 3);
    x.restore();
    // título y subtítulo
    x.textAlign = 'left';
    x.textBaseline = 'alphabetic';
    x.fillStyle = '#16110e';
    x.font = '900 60px ' + SERIF;
    x.fillText(fit(x, m.title || '', W - 210), 52, 92);
    if (m.sub) {
      x.fillStyle = '#6a5a4c';
      x.font = '600 30px ' + SANS;
      x.fillText(fit(x, m.sub, W - 210), 54, 134);
    }
    // pincelada roja bajo el título
    x.strokeStyle = 'rgba(200,16,46,.85)';
    x.lineCap = 'round';
    x.lineWidth = 6;
    x.beginPath();
    x.moveTo(50, (lay.H / 2 - lay.top) * (W / lay.W) - 6);
    x.quadraticCurveTo(W * 0.4, (lay.H / 2 - lay.top) * (W / lay.W) - 12, W * 0.62, (lay.H / 2 - lay.top) * (W / lay.W) - 4);
    x.stroke();
    }
    // flechas de desplazamiento
    const py = (yy) => (lay.H / 2 - yy) * (W / lay.W);
    x.fillStyle = 'rgba(26,21,18,.55)';
    x.font = '800 30px ' + SANS;
    x.textAlign = 'center';
    if (sig.includes('|u')) x.fillText('▲', W / 2, py(lay.top) + 2);
    if (/\|u?d\|/.test(sig)) x.fillText('▼', W / 2, py(lay.top - lay.viewH) + 28);
    // ayuda
    x.fillStyle = '#6a5a4c';
    x.font = '600 25px ' + SANS;
    x.fillText(fit(x, m.foot || '☝ Toca con la mano · 🎯 apunta y gatillo · stick + A', W - 80), W / 2, Hh - (m.bench || m.live ? 46 : 34));
    B.tex.needsUpdate = true;
    void PX;
  }
  function brush(x, x0, y0, x1, y1, w, rnd) {
    const n = 22;
    x.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const a = i / n,
        b = (i + 1) / n;
      const dry = a > 0.75 ? 1 - (a - 0.75) * 3 : 1;
      x.strokeStyle = `rgba(22,17,14,${0.85 * dry})`;
      x.lineWidth = w * (0.6 + 0.6 * Math.sin(a * 3.1)) * (0.8 + rnd() * 0.4);
      x.beginPath();
      x.moveTo(x0 + (x1 - x0) * a + (rnd() - 0.5) * 2, y0 + (y1 - y0) * a + (rnd() - 0.5) * 2);
      x.lineTo(x0 + (x1 - x0) * b, y0 + (y1 - y0) * b);
      x.stroke();
    }
  }

  /* tarjetas de la forja */
  const ink = (x, W, H, on, bg, br) => {
    x.fillStyle = bg;
    rr(x, 4, 4, W - 8, H - 8, Math.min(20, H * 0.2));
    x.fill();
    x.strokeStyle = on ? '#e0283c' : br;
    x.lineWidth = on ? 8 : 4;
    x.stroke();
  };
  const txt = (x, s, X, Y, f, c, al, w) => {
    x.font = f;
    x.fillStyle = c;
    x.textAlign = al || 'left';
    x.textBaseline = 'middle';
    x.fillText(w ? fit(x, s, w) : s, X, Y);
  };
  const DRAW = {
    blade(x, d, W, H, on) {
      ink(x, W, H, on, '#15110f', d.rc);
      const g = x.createRadialGradient(W * 0.32, H / 2, 10, W * 0.32, H / 2, W * 0.34);
      g.addColorStop(0, mix(d.rc, '#15110f', 0.42));
      g.addColorStop(1, 'rgba(21,17,15,0)');
      x.fillStyle = g;
      x.fillRect(12, 12, W * 0.66, H - 24);
      if (d.afi) {
        x.globalAlpha = 0.16;
        txt(x, d.afi, W * 0.32, H * 0.54, `900 ${Math.round(H * (d.afi.length > 1 ? 0.5 : 0.8))}px ${SERIF}`, '#f2ebdf', 'center');
        x.globalAlpha = 1;
      }
      const X = W * 0.645,
        w = W - X - 26;
      txt(x, d.name, X, H * 0.15, `900 ${Math.round(H * 0.115)}px ${SERIF}`, '#f7f0e2', 'left', w);
      txt(x, '★'.repeat(d.rar) + ' ' + d.rarN, X, H * 0.285, `800 ${Math.round(H * 0.08)}px ${SANS}`, d.rc, 'left', w);
      txt(x, d.afiN, X, H * 0.43, `800 ${Math.round(H * 0.095)}px ${SANS}`, '#f2ebdf', 'left', w * 0.5);
      txt(x, '×' + d.mul, W - 26, H * 0.43, `900 ${Math.round(H * 0.15)}px ${SANS}`, '#ffd23a', 'right');
      // barra hacia la siguiente rareza
      const by = H * 0.55,
        bh = H * 0.11;
      x.fillStyle = '#2c2522';
      rr(x, X, by, w, bh, bh / 2);
      x.fill();
      x.fillStyle = d.nc || d.rc;
      rr(x, X, by, Math.max(bh, w * (d.next ? d.fp : 1)), bh, bh / 2);
      if (!d.next || d.fp > 0) x.fill();
      txt(x, d.next ? '⛓ ' + Math.round(d.fp * 100) + ' % → ' + d.next : '★★★', X + w / 2, by + bh / 2 + 1, `800 ${Math.round(H * 0.066)}px ${SANS}`, '#fff', 'center', w - 10);
      if (d.ex) {
        x.font = `600 ${Math.round(H * 0.068)}px ${SANS}`;
        x.fillStyle = 'rgba(232,224,210,.85)';
        x.textAlign = 'left';
        x.textBaseline = 'middle';
        wrap(x, d.ex, X, H * 0.75, w, H * 0.085, 3);
      }
    },
    stone(x, d, W, H, on) {
      x.globalAlpha = d.off ? 0.5 : 1;
      ink(x, W, H, on || d.sel, d.sel ? '#fff8e6' : '#f7f1e6', '#16110e');
      x.fillStyle = d.col;
      x.globalAlpha *= 0.28;
      x.beginPath();
      x.ellipse(W / 2, H * 0.36, W * 0.36, H * 0.22, 0, 0, 7);
      x.fill();
      x.globalAlpha = d.off ? 0.5 : 1;
      wrapC(x, d.name, W / 2, H * 0.72, W - 20, H * 0.12, `700 ${Math.round(H * 0.105)}px ${SANS}`, '#3a2f28');
      // cuántas tienes
      x.fillStyle = d.off ? '#8a8078' : '#c8102e';
      x.beginPath();
      x.arc(W - 30, 30, 23, 0, 7);
      x.fill();
      txt(x, String(d.n), W - 30, 32, `900 28px ${SANS}`, '#fff', 'center');
      if (d.k) txt(x, d.k, 14, 30, `900 ${Math.round(H * 0.13)}px ${SERIF}`, '#16110e', 'left');
      x.globalAlpha = 1;
    },
    tab(x, d, W, H, on) {
      ink(x, W, H, on, d.sel ? '#16110e' : '#f7f1e6', d.rc);
      const im = icon(d.type, d.rc);
      if (im) x.drawImage(im, 14, H * 0.12, H * 0.76, H * 0.76);
      txt(x, d.name, H + 14, H / 2 + 1, `800 ${Math.round(H * 0.36)}px ${SANS}`, d.sel ? '#f7f0e2' : '#16110e', 'left', W - H - 30);
    },
    merge(x, d, W, H, on) {
      ink(x, W, H, on, on ? '#16110e' : '#efe6d6', '#16110e');
      const r = H * 0.27,
        f = `900 ${Math.round(H * 0.24)}px ${SERIF}`;
      let X = 22 + r;
      const dot = (c, k) => {
        x.fillStyle = c;
        x.beginPath();
        x.arc(X, H / 2, r, 0, 7);
        x.fill();
        txt(x, k, X, H / 2 + 1, f, '#12100e', 'center');
      };
      for (let i = 0; i < d.n; i++, X += r * 1.25) dot(d.ca, d.ka[0]);
      X += r * 0.5;
      txt(x, '→', X, H / 2, `900 ${Math.round(H * 0.44)}px ${SANS}`, on ? '#f7f0e2' : '#c8102e', 'center');
      X += r * 1.8;
      dot(d.cb, d.kb[0]);
      txt(x, 'Juntar', X + r + 12, H / 2 + 1, `800 ${Math.round(H * 0.34)}px ${SANS}`, on ? '#f7f0e2' : '#16110e', 'left', W - X - r - 24);
    },
  };
  DRAW.steel = DRAW.stone;
  /* arma del suelo: solo informa; el que pesa es ▲ o ▼ */
  const floorCard = (x, d, W, H) => {
    ink(x, W, H, false, '#15110f', d.rc);
    const im = icon(d.type, d.rc);
    if (im) x.drawImage(im, 16, 12, H - 24, H - 24);
    const X = H + 8,
      w = W - X - 24;
    txt(x, '★'.repeat(d.rar) + ' ' + d.rarN, X, H * 0.24, `800 ${Math.round(H * 0.15)}px ${SANS}`, d.rc, 'left', w);
    txt(x, (d.better ? '▲' : '▼') + ' ×' + d.mul, X, H * 0.54, `900 ${Math.round(H * 0.27)}px ${SANS}`, d.better ? '#7bd88f' : '#e0737f', 'left', w);
    txt(x, d.cur, X, H * 0.82, `600 ${Math.round(H * 0.125)}px ${SANS}`, 'rgba(232,224,210,.85)', 'left', w);
  };
  function wrapC(x, s, X, Y, w, lh, f, c) {
    x.font = f;
    x.fillStyle = c;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    wrap(x, s, X, Y, w, lh, 2);
  }

  /* una tarjeta o botón */
  function drawItem(it, d, w, h, hov, foc, pressed) {
    const ppm = d.kind === 'card' ? 2800 : 2000,
      cw = Math.min(d.kind === 'blade' ? 1024 : 768, Math.round(w * ppm)),
      ch = Math.max(16, Math.round((cw * h) / w));
    if (it.cv.width !== cw || it.cv.height !== ch) {
      it.cv.width = cw;
      it.cv.height = ch;
      it.tex.dispose();
    }
    const x = it.x,
      W = cw,
      H = ch,
      u = W / (w * 1000); // px por mm
    x.clearRect(0, 0, W, H);
    const on = hov || foc;
    if (d.kind === 'info' && d.type) floorCard(x, d, W, H);
    else if (DRAW[d.kind]) DRAW[d.kind](x, d, W, H, on);
    else if (d.kind === 'card') {
      const kc = d.col || '#c8102e';
      const g = x.createLinearGradient(0, 0, W * 0.4, H);
      g.addColorStop(0, mix(kc, '#1d1916', 0.22));
      g.addColorStop(0.72, '#141110');
      x.fillStyle = g;
      rr(x, 4, 4, W - 8, H - 8, 22);
      x.fill();
      if (on) {
        x.shadowColor = 'rgba(200,16,46,.9)';
        x.shadowBlur = 26;
      }
      x.strokeStyle = on ? '#e0283c' : d.rc || kc;
      x.lineWidth = on ? 9 : 5;
      rr(x, 6, 6, W - 12, H - 12, 20);
      x.stroke();
      x.shadowBlur = 0;
      // kanji grande y tenue
      if (d.kbg) {
        x.fillStyle = kc;
        x.globalAlpha = 0.13;
        x.font = `900 ${Math.round(H * 0.42)}px ${SERIF}`;
        x.textAlign = 'right';
        x.textBaseline = 'alphabetic';
        x.fillText(d.kbg, W - 8, H - 10);
        x.globalAlpha = 1;
      }
      const P = Math.round(W * 0.08);
      let y = P;
      x.textBaseline = 'top';
      x.textAlign = 'left';
      x.font = `${Math.round(W * 0.15)}px ${SANS}`;
      x.fillText(d.ico || '', P, y);
      x.fillStyle = kc;
      x.font = `800 ${Math.round(W * 0.062)}px ${SANS}`;
      x.fillText(fit(x, (d.tag || '').toUpperCase(), W - P * 2 - W * 0.18), P + W * 0.2, y + W * 0.045);
      y += W * 0.2;
      x.fillStyle = '#f2ebdf';
      x.font = `800 ${Math.round(W * 0.095)}px ${SERIF}`;
      y = wrap(x, d.name || d.label || '', P, y, W - P * 2, W * 0.11, 2);
      y += W * 0.03;
      x.fillStyle = 'rgba(232,224,210,.82)';
      x.font = `500 ${Math.round(W * 0.07)}px ${SANS}`;
      y = wrap(x, d.desc || '', P, y, W - P * 2, W * 0.087, d.hint ? 5 : 6);
      if (d.hint) {
        x.fillStyle = '#ffd23a';
        x.font = `800 ${Math.round(W * 0.064)}px ${SANS}`;
        wrap(x, d.hint, P, Math.max(y + W * 0.02, H - P - W * 0.16), W - P * 2, W * 0.075, 2);
      }
      if (pressed) {
        // sello 印 al elegir
        x.save();
        x.translate(W - P - W * 0.12, P + W * 0.12);
        x.rotate(-0.12);
        x.fillStyle = '#efe6d6';
        rr(x, -W * 0.12, -W * 0.12, W * 0.24, W * 0.24, 8);
        x.fill();
        x.strokeStyle = '#c8102e';
        x.lineWidth = 5;
        x.stroke();
        x.fillStyle = '#c8102e';
        x.font = `900 ${Math.round(W * 0.15)}px ${SERIF}`;
        x.textAlign = 'center';
        x.textBaseline = 'middle';
        x.fillText('印', 0, 2);
        x.restore();
      }
    } else {
      const info = d.kind === 'info';
      const prim = !!d.primary;
      let bg, fg, br;
      if (info) {
        bg = 'rgba(26,21,18,.06)';
        fg = '#3a2f28';
        br = null;
      } else if (on) {
        bg = prim ? '#e0283c' : '#16110e';
        fg = '#f7f0e2';
        br = '#c8102e';
      } else if (prim) {
        bg = '#c8102e';
        fg = '#fff6ea';
        br = '#7a0a1c';
      } else {
        bg = '#f7f1e6';
        fg = '#16110e';
        br = '#16110e';
      }
      x.fillStyle = bg;
      rr(x, 4, 4, W - 8, H - 8, Math.min(18, H * 0.3));
      x.fill();
      if (br) {
        x.strokeStyle = br;
        x.lineWidth = on ? 7 : 4;
        x.stroke();
      }
      if (on && !info && !d.big) {
        // pincelada roja a la izquierda
        x.fillStyle = '#c8102e';
        rr(x, 10, H * 0.18, 12, H * 0.64, 6);
        x.fill();
      }
      x.fillStyle = fg;
      x.textBaseline = 'middle';
      x.textAlign = info ? 'left' : 'center';
      const fs = Math.round(H * (info ? 0.36 : 0.42));
      x.font = `${prim || on ? 800 : 650} ${fs}px ${SANS}`;
      if (d.big) {
        // símbolo grande y una palabra debajo
        x.font = `900 ${Math.round(H * 0.42)}px ${SERIF}`;
        x.fillText(d.big, W / 2, H * (d.label ? 0.36 : 0.52));
        x.font = `800 ${Math.round(H * 0.2)}px ${SANS}`;
        x.fillText(fit(x, d.label, W - 16), W / 2, H * 0.76);
        it.tex.needsUpdate = true;
        return;
      }
      const txt = (d.ico ? d.ico + ' ' : '') + (d.label || d.name || '');
      if (x.measureText(txt).width > W - 60 && !info) {
        x.font = `${prim || on ? 800 : 650} ${Math.round(fs * 0.8)}px ${SANS}`;
      }
      x.fillText(fit(x, txt, W - 60), info ? 30 : W / 2, H / 2 + 1);
      if (pressed) {
        x.fillStyle = 'rgba(255,255,255,.35)';
        rr(x, 4, 4, W - 8, H - 8, 16);
        x.fill();
      }
    }
    void u;
    it.tex.needsUpdate = true;
  }
  function wrap(x, s, X, Y, w, lh, max) {
    const words = String(s).replace(/\s+/g, ' ').trim().split(' ');
    let line = '',
      n = 0;
    for (let i = 0; i < words.length; i++) {
      const t = line ? line + ' ' + words[i] : words[i];
      if (x.measureText(t).width > w && line) {
        n++;
        if (n >= max) {
          x.fillText(fit(x, line + ' ' + words.slice(i).join(' '), w), X, Y);
          return Y + lh;
        }
        x.fillText(line, X, Y);
        Y += lh;
        line = words[i];
      } else line = t;
    }
    if (line) {
      x.fillText(fit(x, line, w), X, Y);
      Y += lh;
    }
    return Y;
  }
  function mix(a, b, k) {
    const p = (c) => {
      c = String(c).trim();
      if (c.startsWith('#')) {
        if (c.length === 4) c = '#' + c[1] + c[1] + c[2] + c[2] + c[3] + c[3];
        return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
      }
      const m = c.match(/\d+(\.\d+)?/g);
      return m ? m.slice(0, 3).map(Number) : [200, 16, 46];
    };
    const A = p(a),
      B = p(b);
    return `rgb(${A.map((v, i) => Math.round(v * k + B[i] * (1 - k))).join(',')})`;
  }

  function rr(x, X, Y, w, h, r) {
    x.beginPath();
    x.moveTo(X + r, Y);
    x.arcTo(X + w, Y, X + w, Y + h, r);
    x.arcTo(X + w, Y + h, X, Y + h, r);
    x.arcTo(X, Y + h, X, Y, r);
    x.arcTo(X, Y, X + w, Y, r);
    x.closePath();
  }
  function fit(x, s, w) {
    s = String(s).replace(/\s+/g, ' ').trim();
    if (x.measureText(s).width <= w) return s;
    while (s.length > 1 && x.measureText(s + '…').width > w) s = s.slice(0, -1);
    return s + '…';
  }

  return T;
}

export const SRXR = {
  ARM_DEFAULTS,
  boardMatrix,
  rigMatrix,
  applyM,
  realDirToCamYaw,
  yawOf,
  quatForward,
  quatYaw,
  headDir,
  xrToPad,
  xrBoardInput,
  grabSolve,
  rotY,
  windowHalf,
  followOn,
  followCenter,
  clipPlanes,
  inWindow,
  ZONE_DEF,
  roomStep,
  inPoly,
  polyYaw,
  fitZone,
  dragZone,
  zoneCorners,
  zoomRange,
  installEdge,
  shardCenters,
  zoomScale,
  snapTurn,
  MENU_DEF,
  menuLayout,
  scrollToShow,
  qrot,
  toPanel,
  rayPanel,
  pickRect,
  gridNav,
  pokeStep,
  menuPose,
  BENCH_DEF,
  PICK_DEF,
  benchLayout,
  pickLayout,
  rubStep,
  hammerStep,
  createTable,
};

if (typeof globalThis !== 'undefined') globalThis.SRXR = SRXR;
