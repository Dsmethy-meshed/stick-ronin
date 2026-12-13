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
  minScale: 1 / 110,
  maxScale: 1 / 12,
  size: 1.2, // lado del tablero en la mesa (m reales)
  baseDepth: 3.2, // grosor de la peana bajo el suelo (m de juego)
  follow: 'auto', // 'auto' | true | false: el tablero se desplaza para tener al rōnin en el centro
  followK: 2.2, // rapidez del seguimiento (1/s)
  charK: 1.5, // el rōnin se dibuja más grande en AR (a 1/45 mide ~6 cm)
  labelK: 1.7, // y las etiquetas (危, 忍殺, 箱…)
  fb: 0.9, // framebufferScaleFactor
  hudH: 0.2, // altura del HUD sobre la mesa (m reales)
  zoomSpeed: 0.9, // zoom con el stick derecho (×/s)
  snap: Math.PI / 6, // giro del tablero con el stick derecho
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
  const lim = Math.max(0, bound - half);
  const tx = on ? clamp(target[0], -lim, lim) : 0,
    tz = on ? clamp(target[2], -lim, lim) : 0;
  const a = 1 - Math.exp(-k * dt);
  return [center[0] + (tx - center[0]) * a, center[1], center[2] + (tz - center[2]) * a];
}

/**
 * Planos de recorte del diorama en coordenadas de juego: 4 paredes verticales alrededor de la
 * ventana y un suelo bajo la peana. Formato three.js Plane: normal·p + constant ≥ 0 se ve.
 */
export function clipPlanes(center, half, floorY) {
  const [cx, , cz] = center;
  return [
    { n: [1, 0, 0], c: -(cx - half) },
    { n: [-1, 0, 0], c: cx + half },
    { n: [0, 0, 1], c: -(cz - half) },
    { n: [0, 0, -1], c: cz + half },
    { n: [0, 1, 0], c: -floorY },
  ];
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

/** Pose del menú: delante de la cabeza, hacia el tablero, al alcance de la mano. */
export function menuPose(head, board, o = MENU_DEF) {
  let dx = board[0] - head[0],
    dz = board[2] - head[2];
  const l = Math.hypot(dx, dz) || 1;
  dx /= l;
  dz /= l;
  const pos = [head[0] + dx * o.dist, head[1] - o.drop, head[2] + dz * o.dist];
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
  };
  const rig = new THREE.Group();
  rig.matrixAutoUpdate = false;
  rig.name = 'XR_RIG';
  T.rig = rig;

  /* ---- retícula de colocación (metros reales, cuelga del rig) ---- */
  const ret = new THREE.Group();
  {
    const m = new THREE.MeshBasicMaterial({ color: 0xc8102e, transparent: true, opacity: 0.9, depthTest: false });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.07, 0.085, 40).rotateX(-Math.PI / 2), m);
    const sq = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)),
      new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthTest: false })
    );
    sq.name = 'sq';
    ring.renderOrder = sq.renderOrder = 30;
    ret.add(ring, sq);
    ret.visible = false;
    rig.add(ret);
  }

  /* ---- peana del diorama (metros de juego, cuelga de la escena) ---- */
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshBasicMaterial({ color: 0x15110f })
  );
  base.visible = false;
  base.name = 'XR_BASE';
  const baseRim = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)),
    new THREE.LineBasicMaterial({ color: 0xc8102e })
  );
  base.add(baseRim);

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
  T.punchFx = () => FX.list.length;
  T.menuLay = () => MN.lay;
  T.menuHover = () => MN.hover;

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
    scene.add(base);
    T.on = true;
    T.placing = !T.placedOnce;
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
      if (!MN.open || !MN.lay) return;
      const s = e.inputSource;
      if (MN.lay.arc) MN.down.set(s, { i: s._lzHit, sp: 0 });
      else MN.sel.push(s);
    });
    session.addEventListener('selectend', (e) => {
      const s = e.inputSource,
        d = MN.down.get(s);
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
    scene.remove(base);
    renderer.clippingPlanes = T.save.clipping || [];
    renderer.setClearAlpha(T.save.clear);
    T.labels.begin();
    T.labels.end();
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
    if (anchor)
      try {
        anchor.delete();
      } catch (_) {}
    anchor = null;
  };

  T.toggleFollow = function () {
    const half = windowHalf(T.board.scale, cfg.size);
    const cur = followOn(T.followMode, half, hooks.bound());
    T.followMode = !cur;
    return T.followMode;
  };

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
      headF = quatForward(quat4(vpose));
    }

    /* colocar */
    if (T.placing) {
      let src = null;
      for (const s of srcs) if (s.handedness === 'right' && s.targetRaySpace) src = s;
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
      let hit = null;
      if (hitSrc) {
        const rs = xf.getHitTestResults(hitSrc);
        for (const r of rs) {
          const p = r.getPose(ref);
          if (!p) continue;
          const q = quat4(p);
          // normal (eje Y del cuaternión): solo superficies horizontales que miran arriba
          const upY = 1 - 2 * (q[0] * q[0] + q[2] * q[2]);
          if (upY > 0.9) {
            hit = { r, p: pose3(p) };
            break;
          }
        }
      }
      if (hit) {
        T.lastHit = hit;
        T.board.pos = [hit.p[0], hit.p[1] + cfg.baseDepth * T.board.scale, hit.p[2]];
        if (headF) T.board.yaw = yawOf([headF[0], 0, headF[2]]);
        T.onTable = tableLabel(xf, hit.p[1]);
      } else if (!T.lastHit && head && headF) {
        // sin superficie todavía: delante de ti, a la altura de una mesa
        const f = Math.hypot(headF[0], headF[2]) || 1;
        T.board.pos = [head[0] + (headF[0] / f) * 0.8, Math.max(0.55, head[1] - 0.55), head[2] + (headF[2] / f) * 0.8];
        T.board.yaw = yawOf([headF[0], 0, headF[2]]);
      }
      ret.visible = true;
      ret.position.set(T.board.pos[0], T.board.pos[1] - cfg.baseDepth * T.board.scale + 0.003, T.board.pos[2]);
      ret.rotation.set(0, T.board.yaw, 0);
      ret.getObjectByName('sq').scale.setScalar(cfg.size);
      ret.children[0].material.color.setHex(T.onTable ? 0xffd23a : 0xc8102e);
      if (bi.trig && !prevB.trig) {
        T.placing = false;
        T.placedOnce = true;
        T.needRelease = true; // el gatillo que coloca no ataca ni pulsa el menú
        ret.visible = false;
        makeAnchor(xf, ref, hit);
        hooks.onPlaced && hooks.onPlaced();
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
    if (MN.open && head) menuStep(xf, ref, srcs, head, bi, dt, rdt);
    else {
      for (const k in LZ) LZ[k].g.visible = false;
      MN.sel.length = 0;
    }

    /* stick derecho: girar por pasos y zoom; clics: recolocar y seguir (no con el menú abierto) */
    if (!T.placing && !MN.open) {
      const sn = snapTurn(bi.rx, snapArm, cfg.snap);
      snapArm = sn.armed;
      if (sn.d) T.board.yaw += sn.d;
      const ns = zoomScale(T.board.scale, bi.ry, dt, cfg);
      if (ns !== T.board.scale) {
        T.board.pos[1] += cfg.baseDepth * (ns - T.board.scale); // la peana sigue apoyada en la mesa
        T.board.scale = ns;
      }
      if (bi.stickR && !prevB.stickR) hooks.onToast && hooks.onToast(T.toggleFollow() ? '卓 Seguir al rōnin' : '卓 Tablero fijo');
      if (bi.stickL && !prevB.stickL) {
        T.replace();
        hooks.onToast && hooks.onToast('卓 Apunta a la mesa y pulsa el gatillo');
      }
    }
    prevB = bi;

    /* seguir al rōnin */
    const bound = hooks.bound();
    const half = windowHalf(T.board.scale, cfg.size);
    const fon = followOn(T.followMode, half, bound);
    T.board.center = followCenter(T.board.center, hooks.focus(), dt, cfg.followK, half, bound, fon);

    /* temblor: mueve un poco el tablero, nunca la cabeza (mareo) */
    const sk = (hooks.shake ? hooks.shake() : 0) * cfg.shakeK * T.board.scale;
    const B = sk > 1e-5 ? { ...T.board, pos: [T.board.pos[0] + (Math.random() - 0.5) * sk, T.board.pos[1] + (Math.random() - 0.5) * sk, T.board.pos[2]] } : T.board;

    /* rig = inversa del tablero */
    rig.matrix.fromArray(rigMatrix(B));
    rig.matrixWorldNeedsUpdate = true;

    /* peana y recorte (metros de juego) */
    const c = T.board.center,
      bd = cfg.baseDepth;
    base.visible = true;
    base.position.set(c[0], -bd / 2 - 0.06, c[2]);
    base.scale.set(half * 2 * 0.999, bd - 0.1, half * 2 * 0.999);
    const pl = T.placing ? [] : clipPlanes(c, half, -bd - 0.2);
    if (!T.planes) T.planes = Array.from({ length: 5 }, () => new THREE.Plane());
    renderer.clippingPlanes = pl.length ? T.planes : [];
    for (let i = 0; i < pl.length; i++) {
      T.planes[i].normal.set(pl[i].n[0], pl[i].n[1], pl[i].n[2]);
      T.planes[i].constant = pl[i].c;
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
    if (T.vpad && (MN.open || T.menuHold)) {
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

  function tableLabel(xf, y) {
    const ps = xf.detectedPlanes;
    if (!ps || !ps.forEach) return false;
    let ok = false;
    ps.forEach((p) => {
      if (ok || p.orientation !== 'horizontal') return;
      const pp = xf.getPose(p.planeSpace, T.ref);
      if (pp && Math.abs(pp.transform.position.y - y) < 0.04 && (p.semanticLabel === 'table' || p.semanticLabel === 'desk')) ok = true;
    });
    return ok;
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
    const b = T.board,
      halfR = cfg.size / 2;
    if (!head) return;
    // HUD: en el borde de la mesa que tienes más cerca
    let dx = head[0] - b.pos[0],
      dz = head[2] - b.pos[2];
    const l = Math.hypot(dx, dz) || 1;
    dx /= l;
    dz /= l;
    const k = 1 - Math.exp(-6 * dt);
    const H = HUD.mesh;
    const tH = [b.pos[0] + dx * (halfR - 0.08), b.pos[1] + cfg.hudH, b.pos[2] + dz * (halfR - 0.08)];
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
        MN.pose = menuPose(head, to, MN.m && MN.m.high ? { ...MENU_DEF, dist: 0.85, drop: -0.04 } : arc ? TRAY_DEF : MENU_DEF);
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
  const pickable = (i) => MN.m && MN.m.items[i] && MN.m.items[i].kind !== 'info';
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
        if (pokeStep(st, lt[2], ok)) press(i, s, 'poke');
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
    }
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
    T.menuHold = true; // el gatillo que pulsa no ataca al volver al juego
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
  const _fr = new THREE.Frustum(),
    _m4 = new THREE.Matrix4(),
    _v = new THREE.Vector3();
  T.inView = function (real) {
    const X = renderer.xr.getCamera();
    _m4.multiplyMatrices(X.projectionMatrix, X.matrixWorldInverse);
    _fr.setFromProjectionMatrix(_m4);
    _v.set(real[0], real[1], real[2]).applyMatrix4(rig.matrixWorld); // real → juego
    return _fr.containsPoint(_v);
  };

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

  /** three junta los dos ojos en un frustum para recortar, pero con la cámara escalada (rig ×1/escala)
   *  mezcla metros reales y de juego y deja el plano cercano a ~1,3 m: lo cercano aparece y desaparece
   *  al girar la cabeza. Se rehace aquí: vértice entre los ojos y el campo de visión de los dos, con margen. */
  const _vL = new THREE.Vector3(),
    _vR = new THREE.Vector3(),
    _q = new THREE.Quaternion(),
    _s = new THREE.Vector3(),
    _p = new THREE.Vector3(),
    _t = new THREE.Vector3();
  T.preRender = function (cam) {
    if (!T.on || !renderer.xr.isPresenting) return;
    rig.updateMatrixWorld(true);
    renderer.xr.updateCamera(cam);
    const X = renderer.xr.getCamera(),
      cs = X.cameras;
    if (!cs || cs.length < 2) return;
    const L = cs[0],
      R = cs[1],
      pl = L.projectionMatrix.elements,
      pr = R.projectionMatrix.elements;
    const near = pl[14] / (pl[10] - 1),
      far = pl[14] / (pl[10] + 1);
    if (!(near > 0) || !(far > near)) return;
    const m = 1.08; // margen
    const lf = Math.min((pl[8] - 1) / pl[0], (pr[8] - 1) / pr[0]) * m,
      rf = Math.max((pl[8] + 1) / pl[0], (pr[8] + 1) / pr[0]) * m,
      tf = Math.max((pl[9] + 1) / pl[5], (pr[9] + 1) / pr[5]) * m,
      bf = Math.min((pl[9] - 1) / pl[5], (pr[9] - 1) / pr[5]) * m;
    _vL.setFromMatrixPosition(L.matrixWorld);
    _vR.setFromMatrixPosition(R.matrixWorld);
    L.matrixWorld.decompose(_p, _q, _s);
    // vértice entre los ojos, retrasado lo justo para que el cono contenga los dos (en metros reales ×escala)
    const ipd = _vL.distanceTo(_vR) / (_s.x || 1),
      zb = ipd / 2 / Math.max(0.2, Math.min(-lf, rf));
    _p.copy(_vL).add(_vR).multiplyScalar(0.5).add(_t.set(0, 0, zb * _s.x).applyQuaternion(_q));
    X.matrixWorld.compose(_p, _q, _s);
    X.matrixWorldInverse.copy(X.matrixWorld).invert();
    const n2 = near * 0.5 + zb;
    X.projectionMatrix.makePerspective(lf * n2, rf * n2, tf * n2, bf * n2, n2, far);
    X.projectionMatrixInverse.copy(X.projectionMatrix).invert();
    T.unionFixed = (T.unionFixed || 0) + 1;
  };

  /* ---- dibujar HUD ---- */
  T.drawHud = function (d) {
    const P = HUD;
    P.mesh.visible = T.on && !T.placing && !!d;
    if (!P.mesh.visible) return;
    const sig = [d.hp.toFixed(3), d.wave, d.kills, d.banner, (d.banA || 0).toFixed(1), d.boss ? d.boss.n + d.boss.f.toFixed(3) : '', d.pips, d.combo, (d.dmg || 0).toFixed(1), d.hint].join('|');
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
    const wasArc = !!(MN.lay && MN.lay.arc);
    const lay = (MN.lay = arcMenu(m.items, MN.scroll));
    MN.scroll = lay.scroll;
    if (wasArc !== !!lay.arc) {
      // de panel a cartas (o al revés): se coloca de nuevo delante de ti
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
      const sig = st + JSON.stringify(d) + r.w.toFixed(3) + r.h.toFixed(3);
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
      it.mesh.rotation.set(d.kind === 'card' ? -0.12 * it.lift : 0, d.kind === 'card' ? Math.sin(t * 2 + i) * 0.02 * it.lift : 0, 0);
    }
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
    x.fillText(fit(x, m.foot || '☝ Toca con la mano · 🎯 apunta y gatillo · stick + A', W - 80), W / 2, Hh - 34);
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

  /* una tarjeta o botón */
  function drawItem(it, d, w, h, hov, foc, pressed) {
    const ppm = d.kind === 'card' ? 2800 : 2000,
      cw = Math.min(768, Math.round(w * ppm)),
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
    if (d.kind === 'card') {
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
      if (on && !info) {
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
  xrToPad,
  xrBoardInput,
  grabSolve,
  rotY,
  windowHalf,
  followOn,
  followCenter,
  clipPlanes,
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
  createTable,
};

if (typeof globalThis !== 'undefined') globalThis.SRXR = SRXR;
