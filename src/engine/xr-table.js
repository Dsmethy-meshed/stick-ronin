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

  /* ---- paneles con CanvasTexture (HUD y menús) ---- */
  function panel(w, h, pw) {
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const tex = new THREE.CanvasTexture(cv);
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(pw, (pw * h) / w),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide })
    );
    mesh.renderOrder = 40;
    mesh.visible = false;
    return { cv, x: cv.getContext('2d'), tex, mesh, sig: '' };
  }
  const HUD = panel(512, 200, 0.3);
  const MENU = panel(640, 720, 0.42);
  MENU.mesh.renderOrder = 41;
  rig.add(HUD.mesh, MENU.mesh);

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
    ret.visible = HUD.mesh.visible = MENU.mesh.visible = false;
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

    /* agarre (una o dos manos) */
    const hands = [];
    for (const s of srcs) {
      if (!s.gamepad || !s.gripSpace) continue;
      const g = s.handedness === 'left' ? bi.gripL : bi.gripR;
      if (!g) continue;
      const p = xf.getPose(s.gripSpace, ref);
      if (p) hands.push({ h: s.handedness, p: pose3(p), yaw: quatYaw(quat4(p)) });
    }
    hands.sort((a, b) => (a.h < b.h ? -1 : 1));
    if (!T.placing && hands.length) {
      if (!grab || grab.n !== hands.length) {
        grab = { n: hands.length, s0: { board: cloneB(T.board), hands } };
        if (anchor)
          try {
            anchor.delete();
          } catch (_) {}
        anchor = null;
      } else {
        const nb = grabSolve(grab.s0, hands, cfg);
        T.board.pos = nb.pos;
        T.board.yaw = nb.yaw;
        T.board.scale = nb.scale;
      }
    } else if (grab) {
      grab = null;
      makeAnchor(xf, ref, null);
    }

    /* stick derecho: girar por pasos y zoom; clics: recolocar y seguir */
    if (!T.placing && !grab) {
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
    T.vpad = T.placing || T.needRelease ? null : xrToPad(srcs);

    /* HUD y panel de menús, en el borde de la mesa que tienes más cerca */
    placePanels(head, dt);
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
  function placePanels(head, dt) {
    const b = T.board,
      halfR = cfg.size / 2;
    if (!head) return;
    // dirección del centro del tablero hacia ti (en la mesa)
    let dx = head[0] - b.pos[0],
      dz = head[2] - b.pos[2];
    const l = Math.hypot(dx, dz) || 1;
    dx /= l;
    dz /= l;
    const tableY = b.pos[1];
    const k = 1 - Math.exp(-6 * dt);
    const H = HUD.mesh,
      M = MENU.mesh;
    const tH = [b.pos[0] + dx * (halfR - 0.08), tableY + cfg.hudH, b.pos[2] + dz * (halfR - 0.08)];
    const tM = [b.pos[0] + dx * 0.12, tableY + 0.34, b.pos[2] + dz * 0.12];
    if (!H.userData.ok) {
      H.position.set(...tH);
      M.position.set(...tM);
      H.userData.ok = 1;
    }
    H.position.lerp(hv.set(...tH), k);
    M.position.lerp(hv.set(...tM), k);
    // mirar a la cabeza en metros reales (lookAt usaría coordenadas de mundo = de juego, por el rig)
    for (const P of [H, M]) {
      const ex = head[0] - P.position.x,
        ey = head[1] - P.position.y,
        ez = head[2] - P.position.z;
      P.rotation.order = 'YXZ';
      P.rotation.set(-Math.atan2(ey, Math.hypot(ex, ez)) * 0.6, Math.atan2(ex, ez), 0);
    }
  }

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

  /* ---- dibujar panel de menús: copia los botones del menú DOM que esté abierto ---- */
  T.drawMenu = function (m) {
    const P = MENU;
    P.mesh.visible = T.on && !!m;
    if (!m) {
      P.sig = '';
      return;
    }
    const sig = m.title + '|' + m.sub + '|' + m.sel + '|' + m.items.join('¦');
    if (sig === P.sig) return;
    P.sig = sig;
    const x = P.x,
      W = P.cv.width,
      H = P.cv.height;
    x.clearRect(0, 0, W, H);
    x.fillStyle = 'rgba(236,228,214,.96)';
    rr(x, 4, 4, W - 8, H - 8, 22);
    x.fill();
    x.strokeStyle = '#1a1512';
    x.lineWidth = 5;
    x.stroke();
    x.textAlign = 'center';
    x.textBaseline = 'top';
    x.fillStyle = '#1a1512';
    x.font = '900 40px "Noto Serif JP",serif';
    x.fillText(fit(x, m.title || '', W - 60), W / 2, 22);
    x.font = '600 22px system-ui,sans-serif';
    x.fillStyle = '#5a4e46';
    if (m.sub) x.fillText(fit(x, m.sub, W - 60), W / 2, 72);
    const rows = 9,
      rowH = 58,
      y0 = 112;
    const n = m.items.length,
      sel = clamp(m.sel, -1, n - 1);
    const first = clamp((sel < 0 ? 0 : sel) - 4, 0, Math.max(0, n - rows));
    x.textAlign = 'left';
    for (let i = first; i < Math.min(n, first + rows); i++) {
      const y = y0 + (i - first) * rowH;
      const on = i === sel;
      x.fillStyle = on ? '#c8102e' : 'rgba(26,21,18,.08)';
      rr(x, 28, y, W - 56, rowH - 8, 10);
      x.fill();
      x.fillStyle = on ? '#fff' : '#1a1512';
      x.font = (on ? '800 ' : '600 ') + '24px system-ui,sans-serif';
      x.fillText(fit(x, m.items[i], W - 100), 46, y + 13);
    }
    if (first > 0 || first + rows < n) {
      x.textAlign = 'center';
      x.fillStyle = '#5a4e46';
      x.font = '600 18px system-ui';
      x.fillText((first > 0 ? '▲ ' : '') + (sel + 1) + ' / ' + n + (first + rows < n ? ' ▼' : ''), W / 2, H - 44);
    }
    x.textAlign = 'center';
    x.fillStyle = '#5a4e46';
    x.font = '600 17px system-ui';
    x.fillText('Stick: elegir · Gatillo/A: aceptar · B: atrás', W / 2, H - 24);
    P.tex.needsUpdate = true;
  };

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
  createTable,
};

if (typeof globalThis !== 'undefined') globalThis.SRXR = SRXR;
