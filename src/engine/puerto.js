/**
 * Stick Rōnin 3D — Puerto Fantasma (mapa 2, Campaña 2, c2-7)
 *
 * Trazado puro y determinista del mapa, sin DOM ni Three: piezas, cajas de colisión, borde de la orilla, columnas para trepar,
 * altura pisable, orilla y marea. `index.html` lo dibuja (ptoBuild) y lo engancha en setMap(2).
 *
 * Composición (metros; la cámara empieza mirando a +z):
 *   norte  dos barcos encallados, proa con proa, unidos por una plancha que se rompe; detrás, un torii medio hundido
 *   este   muelle en L (1,2 m) con los dos almacenes detrás y una pasarela al barco grande
 *   sur    calavera de pez gigante y la proa partida, a la que se sube desde el muelle
 *   oeste  muelle recto con rampa, almacén viejo y pasarela al otro barco
 *   centro plaza de losas y arena, sin nada en 18 m de ancho: ahí se pelea
 *   9 mástiles con cofa cierran el anillo: se puede dar la vuelta entera al mapa por el aire
 */
import KITJ from '../../models/puerto/kit.json' with { type: 'json' };

const KIT = KITJ.pieces;
const BOUND = 32;
const N = 120; // puntos del borde (los mismos que T_N en index.html: comparten tRad)
const SEED = 1185; // año de la batalla de Dan-no-ura
const STEP = 0.62; // escalón que se sube andando (physics.js)
/** Números de la marea: todo lo ajustable. */
const TIDE = {
  every: 5, // oleadas múltiplo de 5
  low: -0.22, // nivel normal: la orilla queda fuera del borde
  high: 0.55, // nivel con la marea: cubre el suelo, muelles (1,2) y cubiertas (2,4) secos
  rise: 4, // s en subir (y en bajar)
  slow: 0.8, // velocidad de quien está dentro (-20 %)
  bolt: { n: 2, r: 1.5 }, // rayos de Raijin en el agua: +2 saltos y alcance ×1,5
};
/** La plancha entre los barcos: se rompe con un enemigo pesado, con `many` encima o con una caída fuerte; vuelve cada oleada. */
const PLANK = { many: 6, heavy: 0.5, creak: 0.7, land: 13 };

function rng(seed) {
  let i = seed % 2147483647;
  return () => {
    i = (i * 16807) % 2147483647;
    return i / 2147483647;
  };
}
/** gira en cuartos de vuelta como rotation.y */
function rot(x, z, r) {
  return r === 1 ? [z, -x] : r === 2 ? [-x, -z] : r === 3 ? [-z, x] : [x, z];
}
function radAt(R, a) {
  const f = ((((a / (2 * Math.PI)) % 1) + 1) % 1) * N;
  const i = f | 0;
  const t = f - i;
  return R[i % N] * (1 - t) + R[(i + 1) % N] * t;
}

/** Banderas de caja del juego: st = se sube andando, nh = sin punto de gancho. Propias: walk = suelo alto de verdad, roof = ahí puede salir un enemigo. */
const WALK = { muelle: 1, muelle_roto: 1, muelle_esquina: 1, barco: 1, barco_proa: 1 };
const NOHOOK = /^(red|farol_mar|noray|ancla|concha|coral|barril_sal|cajas_pescado|torii_mar|barca)$/;

function build(seed = SEED) {
  const R0 = rng(seed);
  const rr = (a, b) => a + R0() * (b - a);
  const L = { bound: BOUND, seed, P: [], boxes: [], cols: [], masts: [], veils: [], planks: [], lamps: [], safe: [], R: [], clear: 9.2 };

  const box = (x0, x1, z0, z1, y0, y1, f = {}) => {
    const b = { x0, x1, z0, z1, y0, y1, fix: 1, ...f };
    L.boxes.push(b);
    return b;
  };
  /** pieza del kit: base en (x,y,z), giro r en cuartos, escala s, ry = giro extra solo del dibujo */
  const put = (n, x, y, z, r = 0, s = 1, o = {}) => {
    const p = { n, x, y, z, r: r & 3, s, ry: o.ry || 0, own: [] };
    if (!o.ghost) {
      for (const k of KIT[n].boxes) {
        let [a0, b0, c0, a1, b1, c1] = k.b;
        if (n === 'mastil') {
          if (k.b[4] !== 9) continue; // la verga es de tela rota y la anilla va en la cofa
        }
        if (n === 'calavera_pez' && c0 < -5) c0 = -5.6;
        const u = rot(a0 * s, c0 * s, p.r);
        const v = rot(a1 * s, c1 * s, p.r);
        const f = {};
        if (k.st) f.st = 1;
        if (NOHOOK.test(n) || n === 'mastil' || n === 'rampa') f.nh = 1;
        if (WALK[n] && k.st) f.walk = 1;
        const big = Math.min(Math.abs(u[0] - v[0]), Math.abs(u[1] - v[1])) > 2;
        if (big && (b1 * s > 2 || WALK[n]) && n !== 'calavera_pez') f.roof = 1;
        p.own.push(box(x + Math.min(u[0], v[0]), x + Math.max(u[0], v[0]), z + Math.min(u[1], v[1]), z + Math.max(u[1], v[1]), y + b0 * s, y + b1 * s, f));
      }
    }
    L.P.push(p);
    return p;
  };
  /** pasarela inclinada de (x0,z0,y0) a (x1,z1,y1): una plancha ancha y sus escalones macizos */
  const gang = (x0, z0, y0, x1, z1, y1, w = 1.5) => {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const n = Math.max(3, Math.ceil((y1 - y0) / 0.2));
    L.P.push({ n: 'plancha', x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, r: 0, s: 1, ry: 0, own: [], m: [[x0, y0 - 0.15, z0], [x1, y1 - 0.15, z1], 4.5 / 1, w / 0.95] });
    const dx = (x1 - x0) / len;
    const dz = (z1 - z0) / len;
    const p = L.P[L.P.length - 1];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * len;
      const b = ((i + 1) / n) * len;
      const ax = x0 + dx * a;
      const az = z0 + dz * a;
      const bx = x0 + dx * b;
      const bz = z0 + dz * b;
      const hw = w / 2;
      p.own.push(box(Math.min(ax, bx) - Math.abs(dz) * hw, Math.max(ax, bx) + Math.abs(dz) * hw, Math.min(az, bz) - Math.abs(dx) * hw, Math.max(az, bz) + Math.abs(dx) * hw, 0, y0 + ((i + 1) / n) * (y1 - y0), { st: 1, nh: 1, gang: 1 }));
    }
    return p;
  };
  const climb = (x, z, r, top, T, y0 = 0) => L.cols.push({ x, z, r, top, T, y0 });
  /** mástil con cofa: tronco sin gancho y plataforma de 2 × 2 m a 8,2 m donde engancharse y posarse */
  const mast = (x, y, z, r) => {
    put('mastil', x, y, z, r);
    const c = box(x - 1, x + 1, z - 1, z + 1, y + 8, y + 8.2, { nest: 1, walk: 1 });
    L.masts.push({ x, y: y + 8.2, z, base: y });
    climb(x, z, 0.3, y + 8.2, c, y);
    /* la vela rota no choca con nadie, pero tapa: la ventana de tinta la tiene en cuenta */
    const [w, d] = r & 1 ? [0.3, 2.7] : [2.7, 0.3];
    L.veils.push({ x0: x - w, x1: x + w, z0: z - d, z1: z + d, y0: y + 4.2, y1: y + 7.6 });
  };

  /* ---------- norte: los dos barcos, proa con proa, y la plancha que se rompe ---------- */
  const A = put('barco', -9.5, 0, 16.6, 1); // x -17,5 … -1,5 · cabina al oeste
  const B = put('barco', 10.5, 0, 18.4, 3); // x 2,5 … 18,5 · cabina al este
  gang(-6, 9.8, 0, -6, 14.2, 2.4); // playa → barco A
  const pl = { n: 'plancha', x: 0.5, y: 2.4, z: 17.5, r: 1, s: 1, ry: 0, own: [], brk: 1, m: [[-1.75, 2.25, 17.5], [2.75, 2.25, 17.5], 4.5, 1.25] };
  pl.own.push(box(-1.6, 2.6, 16.95, 18.05, 2.2, 2.4, { st: 1, nh: 1, walk: 1, brk: 1 }));
  L.P.push(pl);
  L.planks.push(pl);

  /* ---------- oeste: muelle recto y rampa al sur ---------- */
  put('muelle', -13, 0, 7.1);
  put('muelle', -13, 0, 1.1);
  put('muelle', -13, 0, -4.9);
  put('rampa', -13, 0, -9.9);
  gang(-12.6, 10.1, 1.2, -12.6, 14.2, 2.4);
  /* ---------- este: muelle en L, rampa en la punta y pasarela al barco B ---------- */
  put('muelle', 13.5, 0, 8.6);
  put('muelle', 13.5, 0, 2.6);
  put('muelle', 13.5, 0, -3.4);
  put('muelle_esquina', 12, 0, -9.4, 3);
  put('muelle', 6, 0, -10.9, 1);
  put('rampa', 1, 0, -10.9, 1);
  gang(12.6, 11.6, 1.2, 12.6, 16, 2.4);

  /* ---------- sur: proa partida (se sube desde el muelle) y calavera ---------- */
  const C = put('barco_proa', 8, 0, -19.9, 2);
  gang(8, -12.4, 1.2, 8, -16.9, 2.4);
  put('calavera_pez', -5, 0, -18.6, 0, 1.45);

  /* ---------- almacenes ---------- */
  const W = [put('almacen', 21.6, 0, 2.5, 3), put('almacen', 21.6, 0, -8.5, 3), put('almacen', -21.2, 0, -3, 1)];

  /* ---------- anillo de mástiles: cada uno a menos de 14 m del siguiente ---------- */
  mast(-6.5, 2.4, 17.6, 0);
  mast(6.5, 2.4, 19.4, 0);
  mast(16.6, 0, 9.4, 1);
  mast(16.6, 0, -3.2, 1);
  mast(15.8, 0, -15.4, 1);
  mast(3.2, 0, -15.6, 0);
  mast(-9.8, 0, -13.6, 0);
  mast(-16, 0, -5.4, 1);
  mast(-16, 0, 7.6, 1);

  /* ---------- torii: uno donde la playa se hunde y otros dos mar adentro, en fila ---------- */
  put('torii_mar', 0.6, -0.5, 24.2, 0, 1.5);
  put('torii_mar', 1.4, -1.6, 33.5, 0, 1.9, { ghost: 1, ry: 0.05 });
  put('torii_mar', 3.2, -2.6, 45, 0, 2.2, { ghost: 1, ry: -0.06 });

  /* ---------- faroles de piedra: dicen dónde está el suelo firme ---------- */
  for (const [x, z, s] of [[-10.2, 10.4, 0.85], [9.9, 10.6, 0.85], [-9.9, -9.4, 0.85], [4.8, -8.7, 0.7], [-18.8, 11.5, 0.9], [19.6, 13.2, 0.9], [-1.2, 22.6, 0.75], [13.4, -20.6, 0.85], [-19.2, -13.6, 0.9]]) {
    put('farol_mar', x, 0, z, 0, s);
    L.lamps.push([x, 2.35 * s, z]);
  }
  /* norays en el canto de los muelles, por la cara del mar */
  for (const [x, z, r] of [[-14.1, 9.4, 2], [-14.1, 3, 2], [-14.1, -3, 2], [14.6, 5.6, 0], [14.6, -0.6, 0], [14.6, -11.9, 0], [3.4, -12, 1]]) put('noray', x, 1.2, z, r, 0.9);

  /* ---------- lo que dejó la gente: en grupos contra los bordes, nunca en la plaza ---------- */
  const props = [
    // lonja del este, entre el muelle y los almacenes
    ['cajas_pescado', 18.2, 6.2, 1], ['cajas_pescado', 18.1, -1.7, 1, 0.9], ['barril_sal', 18.3, 0.4, 0], ['barril_sal', 18.2, -12.6, 2], ['red', 24.9, -3, 1],
    // varadero del oeste
    ['barca', -20.6, 4.9, 1], ['red', -17.6, 1.6, 1], ['barril_sal', -18, -7.6, 1], ['cajas_pescado', -20.4, -8.6, 0], ['ancla', -20.6, 9.2, 0, 1.1],
    // playa del sur
    ['barca', 19.4, -17.4, 2], ['red', -13.6, -19.6, 0], ['concha', -10.4, -20.8, 1, 1.3], ['coral', -0.6, -22.4, 0, 1.2], ['coral', -15.4, -15.6, 1], ['concha', 2.6, -21.8, 0], ['ancla', 13, -23, 1],
    // detrás de los barcos
    ['red', -9.4, 22.8, 0], ['barril_sal', -5.4, 21.4, 3], ['cajas_pescado', 7.2, 23.2, 0], ['coral', 13.6, 23.3, 0], ['concha', -15.2, 21.6, 2, 1.2],
  ];
  for (const [n, x, z, r, s] of props) put(n, x, 0, z, r, s || 1);
  /* rocas en los cabos de la orilla */
  for (const [n, x, z, r, s] of [['rocas_mar', -24.6, 12.2, 1, 1.1], ['rocas_mar_b', -25, -13.6, 3, 1], ['rocas_mar', 25.4, 11.6, 0, 1.15], ['rocas_mar_b', 24.6, -18.2, 1, 1.1], ['rocas_mar', -17.4, -22.2, 2, 1.1], ['rocas_mar_b', -19.4, 20.4, 0, 1], ['rocas_mar', 20.4, 22, 3, 1]]) put(n, x, 0, z, r, s);

  /* ---------- borde: superelipse con calas, que se aparta de lo importante ---------- */
  const prot = L.boxes.filter((b) => !b.nest);
  for (let k = 0; k < N; k++) {
    const a = (2 * Math.PI * k) / N;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const se = 28.6 / Math.pow(Math.abs(c) ** 3.6 + Math.abs(s) ** 3.6, 1 / 3.6);
    const w = 1.1 + 0.9 * Math.sin(3 * a + 1.2) + 0.6 * Math.sin(5 * a + 0.4) + 0.35 * Math.sin(11 * a);
    const sq = (BOUND - 0.5) / Math.max(Math.abs(c), Math.abs(s));
    let need = 0;
    for (let t = 8; t < sq; t += 0.3) {
      const x = c * t;
      const z = s * t;
      if (prot.some((b) => x > b.x0 - 1.1 && x < b.x1 + 1.1 && z > b.z0 - 1.1 && z < b.z1 + 1.1)) need = t + 0.3;
    }
    L.R.push([Math.min(sq, se - Math.max(0, w)), Math.min(sq, need)]);
  }
  L.R = L.R.map((_, k) => {
    let m = 0;
    for (let d = -2; d <= 2; d++) m += Math.max(...L.R[(k + d + N) % N]);
    return Math.max(m / 5, L.R[k][1]);
  });
  const inside = (x, z, m = 0) => Math.hypot(x, z) < radAt(L.R, Math.atan2(z, x)) - m;

  /* ---------- mar adentro (solo se ve): rocas, mástiles hundidos y dos barcos fantasma ---------- */
  for (let k = 0, n = 0; k < 200 && n < 22; k++) {
    const a = rr(0, Math.PI * 2);
    const d = radAt(L.R, a) + rr(2.6, 13);
    const x = Math.cos(a) * d;
    const z = Math.sin(a) * d;
    if (Math.abs(x) < 6 && z > 0) continue; // el camino de los torii, limpio
    if (L.P.some((p) => p.sea && Math.hypot(p.x - x, p.z - z) < 4.5)) continue;
    const p = put(n % 3 ? 'rocas_mar' : 'rocas_mar_b', x, rr(-1.6, -0.9), z, 0, rr(0.9, 1.7), { ghost: 1, ry: rr(0, 6.28) });
    p.sea = 1;
    n++;
  }
  for (const [x, z, y, ry, s] of [[-32, 24, -4.6, 0.5, 1], [33, 17, -5, 2.1, 1], [29.5, -27, -4.2, 1, 1], [-33, -12, -5.2, 0.2, 1]]) put('mastil', x, y, z, 0, s, { ghost: 1, ry }).sea = 1;
  put('barco', -35, -1.3, 4, 0, 1.15, { ghost: 1, ry: 0.35 }).sea = 1;
  put('barco', 37, -1.5, -5, 0, 1.15, { ghost: 1, ry: 2.7 }).sea = 1;
  put('barca', -8, -0.55, -33.5, 0, 1, { ghost: 1, ry: 1.2 }).sea = 1;

  /* ---------- columnas para trepar: costados de los barcos y esquinas de los almacenes ---------- */
  for (const S of [A, B, C]) {
    const b = S.own[0];
    const n = Math.max(1, Math.round((b.x1 - b.x0) / 3.5));
    for (let i = 0; i < n; i++) for (const [z, o] of [[b.z0, 0.4], [b.z1, -0.4]]) climb(b.x0 + ((i + 0.5) / n) * (b.x1 - b.x0), z + o, 0.4, b.y1, b);
    L.boxes.forEach((q) => { if (q.y0 > 2 && q.roof && S.own.includes(q)) climb((q.x0 + q.x1) / 2, q.z0 + 0.4, 0.4, q.y1, q, 2.4); });
  }
  for (const S of W) {
    const b = S.own[0];
    for (const [x, z] of [[b.x0, b.z0], [b.x1, b.z1], [b.x0, b.z1], [b.x1, b.z0]]) climb(x + (x < S.x ? 0.35 : -0.35), z + (z < S.z ? 0.35 : -0.35), 0.35, b.y1, b);
  }

  /** suelo pisable más alto en (x,z) que no pase de `up` (playa 0, escalones, muelles, cubiertas, cofas, azoteas) */
  const walkable = L.boxes.filter((b) => b.walk || b.st || b.roof);
  const height = (x, z, up = 99) => {
    let h = 0;
    for (const b of walkable) if (!b.off && b.y1 <= up && b.y1 > h && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) h = b.y1;
    return h;
  };
  /** terreno que se dibuja: plano dentro, baja al mar fuera */
  const terrain = (x, z) => {
    const d = Math.hypot(x, z) - radAt(L.R, Math.atan2(z, x));
    if (d < -0.6) return 0;
    const t = d + 0.6;
    return -Math.min(2.6, 0.06 * t + 0.075 * t * t);
  };
  /** sitio libre de cajas a ras de playa */
  const free = (x, z, r = 0.5, h = 1.9) => inside(x, z, 1) && !L.boxes.some((b) => b.y1 > 0.06 && b.y0 < h && x + r > b.x0 && x - r < b.x1 && z + r > b.z0 && z - r < b.z1);
  for (let x = -28; x <= 28; x += 2) for (let z = -28; z <= 28; z += 2) if (free(x, z, 0.6)) L.safe.push([x, z]);
  return Object.assign(L, { inside, height, terrain, free, rad: (a) => radAt(L.R, a) });
}

/** nivel del agua un paso después */
function tideStep(level, up, dt) {
  const v = ((TIDE.high - TIDE.low) / TIDE.rise) * dt;
  return up ? Math.min(TIDE.high, level + v) : Math.max(TIDE.low, level - v);
}
/** ¿toca marea en esta oleada? */
const tideWave = (w) => w > 0 && w % TIDE.every === 0;
/** ¿está con los pies en el agua? Solo cuenta si cubre algo el tobillo */
const wet = (level, y) => level > 0.12 && y < level - 0.08;

const SRPUERTO = { build, tideStep, tideWave, wet, TIDE, PLANK, BOUND, STEP, KIT };
globalThis.SRPUERTO = SRPUERTO;
export { build, tideStep, tideWave, wet, TIDE, PLANK, BOUND, STEP, KIT, SRPUERTO };
