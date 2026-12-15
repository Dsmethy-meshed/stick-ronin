/**
 * Stick Rōnin 3D — Eclipse del santuario roto (mapa 4, Campaña 2, c2-9)
 *
 * Trazado puro y determinista, sin DOM ni Three: piezas, cajas de colisión, escaleras, borde de la meseta, columnas para trepar
 * y altura pisable. `index.html` lo dibuja (eclBuild) y lo engancha en setMap(4).
 *
 * Composición (metros; la cámara empieza mirando a +z):
 *   centro  círculo ritual (r 6,75, sin colisión) y un claro de 10 m: ahí se pelea y ahí vive el jefe final
 *   norte   sandō con un torii roto, linternas y dos perros de piedra; dos escaleras suben a la terraza (2 m) con el pabellón partido; la pagoda sin pico, detrás
 *   este    terraza de sillares con escalera, muros caídos, estelas y la roca sagrada
 *   oeste   terraza gemela, roca con cuerda, perros guardianes, un torii tumbado y árboles secos
 *   sur     segundo torii roto, muros con el hueco del camino, columnas para el gancho y otra pagoda
 *   columnas de 6 m en las esquinas del claro: ruta por el aire con el gancho
 *   fuera   peñascos que flotan en el vacío (solo se ven)
 */
import KITJ from '../../models/eclipse/kit.json' with { type: 'json' };

const KIT = KITJ.pieces;
const BOUND = 32;
const N = 120; // puntos del borde (los mismos que T_N en index.html: comparten tRad)
const SEED = 1185; // año de Dan-no-ura
const STEP = 0.62; // escalón que se sube andando (physics.js)
const TILE = 2.8; // lado útil de una terraza de sillares
const TOP = 2.0; // altura de las terrazas
const CIRCLE = 6.75; // radio del círculo ritual (dibujo, sin colisión)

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
/** sin punto de gancho: lo pequeño */
const NOHOOK = /^(toro_pie|toro_caido|torii_caido|estela|komainu_roto|muro_ruina|columna_baja)$/;

function build(seed = SEED) {
  const R0 = rng(seed);
  const rr = (a, b) => a + R0() * (b - a);
  const L = { bound: BOUND, seed, P: [], boxes: [], cols: [], steps: [], safe: [], R: [], clear: 10, circle: CIRCLE, hang: [] };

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
    }
    L.P.push(p);
    return p;
  };
  const climb = (x, z, r, top, T, y0 = 0) => L.cols.push({ x, z, r, top, T, y0 });
  /** terraza de sillares de nx × nz losetas (2,8 m) con la esquina (x0,z0): una sola caja con tapa a y+2; las losetas son solo dibujo */
  const plat = (x0, z0, nx, nz, y = 0) => {
    const b = box(x0, x0 + nx * TILE, z0, z0 + nz * TILE, y, y + TOP, { roof: 1, walk: 1 });
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) L.P.push({ n: 'terraza_ruina', x: x0 + (i + 0.5) * TILE, y: y + ((i * 7 + j * 3) % 5) * 0.0015, z: z0 + (j + 0.5) * TILE, r: (i * 3 + j) & 3, s: 1, ry: 0, own: i + j ? [] : [b] });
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

  /* ---------- centro: el círculo ritual (solo dibujo) ---------- */
  put('circulo_ritual', 0, 0, 0, 0, 1.25, { ghost: 1 });

  /* ---------- norte: sandō, escaleras, terraza con el pabellón partido y la pagoda sin pico ---------- */
  put('torii_roto', 0, 0, 10.4, 0, 1.15);
  put('toro_pie', -7.2, 0, 10.2);
  put('toro_caido', 7.4, 0, 10.4, 1);
  put('toro_pie', 7.4, 0, 13.4);
  put('toro_pie', -7.2, 0, 13.4);
  put('komainu_roto', -1.7, 0, 12.8, 0);
  put('komainu_roto', 1.7, 0, 12.8, 0, 1, { ry: 0.2 });
  plat(-8.4, 15.4, 6, 3);
  stair(-4.4, 12.4, '+z', 2.4, TOP, 3.0);
  stair(4.4, 12.4, '+z', 2.4, TOP, 3.0);
  put('pabellon_partido', 0, TOP, 19.6, 0);
  put('pagoda_rota', -16.5, 0, 21.5, 0);
  put('columna_alta', 12.6, 0, 14.8);
  put('columna_alta', -12.6, 0, 14.8, 0, 1, { ry: 0.5 });
  put('columna_baja', 14.4, 0, 20.4, 1);
  put('estela', 20.0, 0, 22.4, 2);

  /* ---------- este: terraza de sillares, muros caídos, estelas y la roca sagrada ---------- */
  plat(19.6, -4.2, 2, 3);
  stair(17.4, -2.6, '+x', 2.4, TOP, 2.2);
  put('muro_ruina', 14.0, 0, -7.4, 1);
  put('muro_ruina', 14.0, 0, -12.4, 1);
  put('estela', 23.6, 0, -10.0, 3);
  put('estela', 24.4, 0, 9.0, 3);
  put('roca_sagrada', 21.0, 0, 14.0, 3);
  put('toro_pie', 11.8, 0, 3.8, 1);
  put('toro_pie', 11.8, 0, -3.8, 1);
  put('arbol_muerto', 26.0, 0, -15.5);
  put('toro_caido', 17.0, 0, 8.6, 0, 1, { ry: 0.5 });

  /* ---------- oeste: terraza gemela, roca con cuerda, perros guardianes, torii tumbado y árboles secos ---------- */
  plat(-25.2, -4.2, 2, 3);
  stair(-17.4, -2.6, '-x', 2.4, TOP, 2.2);
  put('roca_sagrada', -17.4, 0, 6.8, 1);
  put('komainu_roto', -14.6, 0, 1.6, 1);
  put('komainu_roto', -14.6, 0, -1.6, 1, 1, { ry: 0.3 });
  put('torii_caido', -10.8, 0, -14.8, 1);
  put('toro_caido', -12.2, 0, -6.4, 2);
  put('toro_pie', -12.2, 0, 6.4, 3);
  put('arbol_muerto', -21.0, 0, 11.6);
  put('arbol_muerto', -26.6, 0, -13.0, 0, 1.15);
  put('muro_ruina', -22.0, 0, 15.0, 0);

  /* ---------- sur: segundo torii roto, muros con el hueco del camino, columnas, otra pagoda ---------- */
  put('torii_roto', 0, 0, -12.8, 2, 1.1);
  put('toro_pie', -4.8, 0, -10.6);
  put('toro_pie', 4.8, 0, -10.6);
  for (const x of [-14, -9.8, 9.8, 14]) put('muro_ruina', x, 0, -24.0, 0);
  put('estela', 0, 0, -26.4, 0);
  put('pagoda_rota', 16.0, 0, -19.0, 2);
  put('columna_alta', -9.4, 0, -18.0);
  put('columna_alta', 9.4, 0, -19.4, 0, 1, { ry: 0.7 });
  put('columna_baja', -17.4, 0, -19.6, 1);
  put('columna_baja', 5.6, 0, -21.0, 2);
  put('arbol_muerto', -5.4, 0, -22.4, 0, 0.9);

  /* ---------- borde: superelipse con entrantes, que se aparta de lo importante ---------- */
  const prot = L.boxes.filter((b) => !b.nest);
  for (let k = 0; k < N; k++) {
    const a = (2 * Math.PI * k) / N;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const se = 29.6 / Math.pow(Math.abs(c) ** 3.2 + Math.abs(s) ** 3.2, 1 / 3.2);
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

  /* ---------- más allá del borde (solo se ve): peñascos que flotan en el vacío ---------- */
  for (let k = 0, n = 0; k < 160 && n < 20; k++) {
    const a = rr(0, Math.PI * 2);
    const d = radAt(L.R, a) + rr(3, 15);
    const x = Math.cos(a) * d;
    const z = Math.sin(a) * d;
    if (L.P.some((p) => p.sea && Math.hypot(p.x - x, p.z - z) < 4.6)) continue;
    const p = put('risco', x, rr(-3.8, -2.2), z, 0, rr(0.9, 1.9), { ghost: 1, ry: rr(0, 6.28) });
    p.sea = 1;
    n++;
  }

  /** suelo pisable más alto en (x,z) que no pase de `up` (suelo 0, escalones, terrazas, plinto) */
  const walkable = L.boxes.filter((b) => b.walk || b.st || b.roof);
  const height = (x, z, up = 99) => {
    let h = 0;
    for (const b of walkable) if (b.y1 <= up && b.y1 > h && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) h = b.y1;
    return h;
  };
  /** terreno que se dibuja: plano dentro, cae al vacío fuera */
  const terrain = (x, z) => {
    const d = Math.hypot(x, z) - radAt(L.R, Math.atan2(z, x));
    if (d < -0.6) return 0;
    const t = d + 0.6;
    return -Math.min(3.1, 0.25 * t + 0.28 * t * t);
  };
  /** sitio libre de cajas a ras de suelo */
  const free = (x, z, r = 0.5, h = 1.9) => inside(x, z, 1) && !L.boxes.some((b) => b.y1 > 0.06 && b.y0 < h && x + r > b.x0 && x - r < b.x1 && z + r > b.z0 && z - r < b.z1);
  for (let x = -28; x <= 28; x += 2) for (let z = -28; z <= 28; z += 2) if (free(x, z, 0.6)) L.safe.push([x, z]);
  return Object.assign(L, { inside, height, terrain, free, rad: (a) => radAt(L.R, a) });
}

const SRECLIPSE = { build, BOUND, STEP, TILE, TOP, CIRCLE, KIT };
globalThis.SRECLIPSE = SRECLIPSE;
export { build, BOUND, STEP, TILE, TOP, CIRCLE, KIT, SRECLIPSE };
