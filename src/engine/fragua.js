/**
 * Stick Rōnin 3D — Fragua volcánica (mapa 3, Campaña 2, c2-8)
 *
 * Trazado puro y determinista, sin DOM ni Three: piezas, cajas de colisión, escaleras, borde de la ladera, columnas para trepar,
 * canales de escoria (zonas que matan) y altura pisable. `index.html` lo dibuja (fraBuild) y lo engancha en setMap(3).
 *
 * Composición (metros; la cámara empieza mirando a +z):
 *   centro  plaza de basalto despejada (18 m): ahí se pelea; dos yunques y pilas en el borde
 *   norte   terraza mayor (2,4 m) con la calavera de oni, a la que se sube por dos escaleras; detrás, dos torres, el horno grande y la puerta del oni
 *   este    canal de escoria recto con dos puentes de hierro; al otro lado, una terraza con grúa
 *   oeste   canal que baja por el norte, gira en el sur y entra hacia la plaza; tres puentes y un horno
 *   sur     martillo gigante, grúa con cadena (puntos de gancho), pilas de lingotes y muro de basalto
 *   columnas de basalto en el borde: ruta por el aire con el gancho
 */
import KITJ from '../../models/fragua/kit.json' with { type: 'json' };

const KIT = KITJ.pieces;
const BOUND = 32;
const N = 120; // puntos del borde (los mismos que T_N en index.html: comparten tRad)
const SEED = 1553; // año de la quema del Hiei
const STEP = 0.62; // escalón que se sube andando (physics.js)
const TILE = 2.8; // lado útil de una terraza de basalto
/** Canales de escoria: dentro de la zona (hasta `reach` por encima de su superficie) se está en escoria */
const SLAG = { reach: 0.3 };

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
/** sin punto de gancho: lo pequeño y lo que cuelga */
const NOHOOK = /^(yunque|fuelle|cadena|pila_lingotes|pila_carbon|mena_volcanica|chimenea)$/;

function build(seed = SEED) {
  const R0 = rng(seed);
  const rr = (a, b) => a + R0() * (b - a);
  const L = { bound: BOUND, seed, P: [], boxes: [], cols: [], zones: [], glows: [], steps: [], safe: [], R: [], clear: 9.2, hang: [] };

  const box = (x0, x1, z0, z1, y0, y1, f = {}) => {
    const b = { x0, x1, z0, z1, y0, y1, fix: 1, ...f };
    L.boxes.push(b);
    return b;
  };
  /** pieza del kit: base en (x,y,z), giro r en cuartos, escala s */
  const put = (n, x, y, z, r = 0, s = 1, o = {}) => {
    const p = { n, x, y, z, r: r & 3, s, ry: o.ry || 0, own: [] };
    if (!o.ghost) {
      for (const k of KIT[n].boxes) {
        const [a0, b0, c0, a1, b1, c1] = k.b;
        const u = rot(a0 * s, c0 * s, p.r);
        const v = rot(a1 * s, c1 * s, p.r);
        const f = {};
        if (k.st) f.st = 1;
        if (NOHOOK.test(n) || o.nh) f.nh = 1;
        const big = Math.min(Math.abs(u[0] - v[0]), Math.abs(u[1] - v[1])) > 2;
        if (big && b1 * s > 2) f.roof = 1;
        p.own.push(box(x + Math.min(u[0], v[0]), x + Math.max(u[0], v[0]), z + Math.min(u[1], v[1]), z + Math.max(u[1], v[1]), y + b0 * s, y + b1 * s, f));
      }
      for (const q of KIT[n].zones || []) {
        const [a0, b0, c0, a1, b1, c1] = q.b;
        const u = rot(a0 * s, c0 * s, p.r);
        const v = rot(a1 * s, c1 * s, p.r);
        L.zones.push({ t: q.t, x0: x + Math.min(u[0], v[0]), x1: x + Math.max(u[0], v[0]), z0: z + Math.min(u[1], v[1]), z1: z + Math.max(u[1], v[1]), y0: y + b0 * s, y1: y + b1 * s });
      }
    }
    L.P.push(p);
    return p;
  };
  const climb = (x, z, r, top, T, y0 = 0) => L.cols.push({ x, z, r, top, T, y0 });
  /** terraza de basalto de nx × nz losetas (2,8 m) con la esquina (x0,z0): una sola caja con tapa a y+2,4; las losetas son solo dibujo */
  const plat = (x0, z0, nx, nz, y = 0) => {
    const b = box(x0, x0 + nx * TILE, z0, z0 + nz * TILE, y, y + 2.4, { roof: 1, walk: 1 });
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) L.P.push({ n: 'terraza_basalto', x: x0 + (i + 0.5) * TILE, y: y + ((i * 7 + j * 3) % 5) * 0.0015, z: z0 + (j + 0.5) * TILE, r: (i * 3 + j) & 3, s: 1, ry: 0, own: i + j ? [] : [b] });
    /* columnas para trepar: una cada ~3,5 m por los cuatro lados */
    const side = (len, f) => {
      const n = Math.max(1, Math.round(len / 3.5));
      for (let k = 0; k < n; k++) f((k + 0.5) / n);
    };
    side(nx * TILE, (t) => { climb(x0 + t * nx * TILE, z0 - 0.4, 0.4, b.y1, b, y); climb(x0 + t * nx * TILE, z0 + nz * TILE + 0.4, 0.4, b.y1, b, y); });
    side(nz * TILE, (t) => { climb(x0 - 0.4, z0 + t * nz * TILE, 0.4, b.y1, b, y); climb(x0 + nx * TILE + 0.4, z0 + t * nz * TILE, 0.4, b.y1, b, y); });
    return b;
  };
  /** escalera maciza: arranca en (x,z) con la dirección dir (+x −x +z −z), ancho w, sube h en len metros; cada escalón sube ≤0,4 */
  const stair = (x, z, dir, w, h, len) => {
    const n = Math.max(2, Math.ceil(h / 0.4));
    const d = len / n;
    const [dx, dz] = dir === '+x' ? [1, 0] : dir === '-x' ? [-1, 0] : dir === '+z' ? [0, 1] : [0, -1];
    for (let i = 0; i < n; i++) {
      const a = i * d;
      const b = (i + 1) * d;
      const x0 = dx ? Math.min(x + dx * a, x + dx * b) : x - w / 2;
      const x1 = dx ? Math.max(x + dx * a, x + dx * b) : x + w / 2;
      const z0 = dz ? Math.min(z + dz * a, z + dz * b) : z - w / 2;
      const z1 = dz ? Math.max(z + dz * a, z + dz * b) : z + w / 2;
      L.steps.push(box(x0, x1, z0, z1, 0, (h * (i + 1)) / n, { st: 1, nh: 1, stair: 1 }));
    }
  };

  /* ---------- centro: yunques y pilas en el borde de la plaza ---------- */
  put('yunque', 8.4, 0, 2.4, 1);
  put('yunque', -8.2, 0, -3.2, 3);
  put('pila_carbon', -7.2, 0, 8.4, 0);
  put('pila_lingotes', 7.4, 0, 9.4, 0, 1, { ry: 0.15 });
  put('pila_lingotes', -6.8, 0, -9.2, 2);
  put('pila_carbon', 6.6, 0, -9.8, 3);

  /* ---------- norte: la terraza mayor, las torres, el horno grande y la puerta del oni ---------- */
  plat(-8.4, 14.2, 6, 2);
  stair(-4.4, 11.2, '+z', 2.4, 2.4, 3.0);
  stair(4.4, 11.2, '+z', 2.4, 2.4, 3.0);
  put('craneo_oni', 0, 2.4, 17.2, 2, 1.1);
  put('torre_forja', -12.4, 0, 23, 2);
  put('torre_forja', 12.4, 0, 23, 2);
  put('horno', 0, 0, 23.8, 2);
  put('chimenea', -4.4, 0, 24.6);
  put('chimenea', 4.4, 0, 24.6);
  put('fuelle', 5.2, 0, 21.2, 2);
  put('puerta_oni', 0, 0, 28.8, 0);

  /* ---------- este: canal recto (x 16 … 19) con dos puentes, y la terraza con grúa al otro lado ---------- */
  for (const z of [-21, -15, -9, -3, 3]) put('canal_escoria', 17.5, 0, z);
  put('puente_hierro', 17.5, 0, -12, 1);
  put('puente_hierro', 17.5, 0, 1.4, 1);
  stair(11.6, -12, '+x', 2.8, 1.0, 2.0);
  stair(23.4, -12, '-x', 2.8, 1.0, 2.0);
  stair(11.6, 1.4, '+x', 2.8, 1.0, 2.0);
  plat(21.6, -4.4, 2, 3);
  stair(19.4, -2.8, '+x', 2.4, 2.4, 2.2);
  put('grua', 22.4, 0, -9.2, 1);
  put('basalto_medio', 26.6, 0, 9.6);
  put('basalto_bajo', 24.2, 0, 10.2, 1);
  put('basalto_alto', 25.8, 0, 14.6, 1);

  /* ---------- oeste: canal que baja por el norte, gira en el sur y entra hacia la plaza; tres puentes ---------- */
  for (const z of [21, 15, 9, 3, -3]) put('canal_escoria', -17.5, 0, z);
  put('canal_escoria_esquina', -16, 0, -9);
  put('canal_escoria', -10, 0, -10.5, 1);
  put('canal_escoria', -4, 0, -10.5, 1);
  put('puente_hierro', -17.5, 0, 10, 1);
  put('puente_hierro', -17.5, 0, -1.5, 1);
  put('puente_hierro', -9, 0, -10.5, 0);
  stair(-23.4, 10, '+x', 2.8, 1.0, 2.0);
  stair(-11.6, 10, '-x', 2.8, 1.0, 2.0);
  stair(-11.6, -1.5, '-x', 2.8, 1.0, 2.0);
  stair(-9, -6.2, '+z', 2.8, 1.0, 1.9);
  put('horno', -24.6, 0, 3.4, 1);
  put('chimenea', -26.4, 0, -1.6);
  put('fuelle', -21.8, 0, 6.8, 1);
  put('basalto_alto', -25.6, 0, 16.6);
  put('basalto_medio', -22.6, 0, 17.4, 1);
  put('basalto_bajo', -20.9, 0, 14.6);

  /* ---------- sur: martillo gigante, grúa con cadena, lingotes y muro de basalto ---------- */
  put('martillo_gigante', 0.6, 0, -21.6, 0);
  put('grua', 6.6, 0, -19.6, 0);
  put('cadena', 10.2, 0.8, -19.6, 0, 1, { ghost: 1 });
  L.hang.push({ x: 10.2, y: 0.8, z: -19.6 });
  put('pila_lingotes', -5.6, 0, -19.4, 1);
  put('pila_lingotes', -8.4, 0, -20.6, 0, 1, { ry: 0.3 });
  put('pila_carbon', 14.6, 0, -22.6, 2);
  for (const x of [-16, -11, 11]) put('muro_basalto', x, 0, -27, 0);
  put('basalto_alto', -14.2, 0, -24.2, 0);
  put('basalto_medio', 21.4, 0, -19.6);
  put('basalto_bajo', 23.8, 0, -18.6);
  put('basalto_medio', -22.6, 0, -9.4, 2);
  put('mena_volcanica', -13, 0, -17.2, 1, 1, { nh: 1 });
  put('mena_volcanica', 12.6, 0, 16.6, 3, 1.1, { nh: 1 });

  /* ---------- brillo: dónde brilla la escoria (el dibujo pone halos) ---------- */
  for (const z of L.zones) L.glows.push([(z.x0 + z.x1) / 2, z.y1 + 0.2, (z.z0 + z.z1) / 2, Math.max(z.x1 - z.x0, z.z1 - z.z0)]);
  for (const p of L.P) if (p.n === 'horno') L.glows.push([p.x + rot(0, 2.4, p.r)[0], 1.5, p.z + rot(0, 2.4, p.r)[1], 3]);

  /* ---------- borde: superelipse con entrantes, que se aparta de lo importante ---------- */
  const prot = L.boxes.filter((b) => !b.nest);
  for (let k = 0; k < N; k++) {
    const a = (2 * Math.PI * k) / N;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const se = 29.4 / Math.pow(Math.abs(c) ** 3.2 + Math.abs(s) ** 3.2, 1 / 3.2);
    const w = 0.9 + 0.8 * Math.sin(3 * a + 0.7) + 0.55 * Math.sin(5 * a + 2.1) + 0.3 * Math.sin(11 * a);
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

  /* ---------- más allá del borde (solo se ve): columnas de basalto en la lava ---------- */
  for (let k = 0, n = 0; k < 160 && n < 18; k++) {
    const a = rr(0, Math.PI * 2);
    const d = radAt(L.R, a) + rr(3, 14);
    const x = Math.cos(a) * d;
    const z = Math.sin(a) * d;
    if (L.P.some((p) => p.sea && Math.hypot(p.x - x, p.z - z) < 4.2)) continue;
    const p = put(['basalto_alto', 'basalto_medio', 'basalto_bajo'][n % 3], x, rr(-3.3, -2.2), z, 0, rr(0.9, 1.6), { ghost: 1, ry: rr(0, 6.28) });
    p.sea = 1;
    n++;
  }

  /** suelo pisable más alto en (x,z) que no pase de `up` (suelo 0, escalones, terrazas, puentes) */
  const walkable = L.boxes.filter((b) => b.walk || b.st || b.roof);
  const height = (x, z, up = 99) => {
    let h = 0;
    for (const b of walkable) if (b.y1 <= up && b.y1 > h && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) h = b.y1;
    return h;
  };
  /** ¿está en escoria? (x,z dentro de un canal y a ras del fondo, no encima del borde del canal) */
  const slag = (x, y, z, m = 0) => {
    for (const q of L.zones) if (x > q.x0 - m && x < q.x1 + m && z > q.z0 - m && z < q.z1 + m && y < q.y1 + SLAG.reach) return q;
    return null;
  };
  /** terreno que se dibuja: plano dentro, baja a la lava fuera */
  const terrain = (x, z) => {
    const d = Math.hypot(x, z) - radAt(L.R, Math.atan2(z, x));
    if (d < -0.6) return 0;
    const t = d + 0.6;
    return -Math.min(3.1, 0.25 * t + 0.28 * t * t);
  };
  /** sitio libre de cajas a ras de suelo y fuera de la escoria */
  const free = (x, z, r = 0.5, h = 1.9) => inside(x, z, 1) && !slag(x, 0.2, z, r + 0.5) && !L.boxes.some((b) => b.y1 > 0.06 && b.y0 < h && x + r > b.x0 && x - r < b.x1 && z + r > b.z0 && z - r < b.z1);
  for (let x = -28; x <= 28; x += 2) for (let z = -28; z <= 28; z += 2) if (free(x, z, 0.6)) L.safe.push([x, z]);
  return Object.assign(L, { inside, height, terrain, free, slag, rad: (a) => radAt(L.R, a) });
}

const SRFRAGUA = { build, SLAG, BOUND, STEP, TILE, KIT };
globalThis.SRFRAGUA = SRFRAGUA;
export { build, SLAG, BOUND, STEP, TILE, KIT, SRFRAGUA };
