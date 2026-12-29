/**
 * Stick Rōnin 3D — Islas de los cerezos (mapa 1, 27 dic 2026)
 *
 * Trazado puro y determinista, sin DOM ni Three: islas, terrazas, puentes, casas, cajas de colisión, columnas para trepar,
 * agua, faroles y alturas pisables. `index.html` lo dibuja (cerBuild) y lo engancha en setMap(1); los modelos de
 * `models/cerezos` (Blender y sculta) salen del mismo plano (`models/src/cerezos/plano.mjs`).
 *
 * Es el concept de Daniel: cuatro islas de roca que flotan sobre las nubes, unidas por puentes de cuerda. Entre ellas no hay suelo.
 *   Las islas están a 10 m o más y el juego sigue teniendo su suelo en 0, muy por debajo de las nubes: así «suelo = 0» significa
 *   vacío y no hace falta ningún caso raro en la física. Quien baja de `VOID` ha caído (cerVoid en index.html).
 *
 * Composición (metros; la cámara empieza mirando a +z, así que en pantalla la derecha es −x):
 *   aldea      izquierda, la mayor: calle y plaza a 10 m, terraza de madera a 12, loma del cerezo gigante a 14, arroyo con cascada,
 *              muelle colgado y barco volador amarrado
 *   pagoda     arriba: patio con torii a 13 m, escalinatas y explanada a 17 con la pagoda roja, dos salones y otro cerezo gigante
 *   huertos    arriba a la derecha: tres bancales (12, 14 y 16 m) partidos por un arroyo con dos molinos de agua, chozas y monte detrás
 *   árbol casa abajo a la derecha: tronco colosal con escaleras en cuadro a su alrededor, balcón a 16 m y mirador a 22
 *   puentes    aldea–pagoda, aldea–huertos, aldea–árbol, pagoda–huertos, huertos–árbol; y el paso por el barco (aldea–árbol)
 */
const BOUND = 39;
const BASE = 10; // altura de la aldea y del árbol casa
const VOID = 4.5; // por debajo de aquí se ha caído
const CELL = 0.5; // rejilla con la que se recortan las islas
const STEP = 0.62; // escalón que se sube andando (physics.js)
const SEED = 3927;

/* ---------------------------------------------------------------- islas: contorno (x, z) y terrazas */
const ISLANDS = [
  {
    id: 'aldea', base: 10, depth: 15, tip: [21, -12],
    poly: [[38, -10], [37.6, -2], [36.4, 4], [30, 7.8], [22, 8.2], [14, 7.8], [8.5, 8.2], [2.8, 6.6], [1.4, 1.6], [3.4, -4], [4, -9], [2.4, -13], [2.6, -18], [4.4, -22.5], [5, -28], [10, -31.8], [19, -32.4], [27, -31.8], [33.5, -30], [37.4, -25], [38.4, -17]],
    ter: [{ y: 12, x0: 15, x1: 37.5, z0: -9, z1: 6.5, k: 'madera' }],
    mound: { y: 14, x: 26, z: 0, r: 5.2 },
  },
  {
    id: 'pagoda', base: 13, depth: 19, tip: [5, 27],
    poly: [[18.2, 30], [17.2, 35.6], [11, 38.2], [4, 38.4], [-3, 37.6], [-7.6, 33.4], [-8.2, 27], [-8, 20.5], [-4.4, 16.4], [2, 14.4], [8, 13.8], [13.4, 15], [17, 19], [18.4, 24]],
    ter: [{ y: 17, x0: -9, x1: 19, z0: 23.5, z1: 39, k: 'roca' }],
  },
  {
    id: 'huertos', base: 12, depth: 16, tip: [-26, 22],
    poly: [[-38.4, 21], [-38.2, 29], [-35.6, 35.6], [-28, 38], [-21, 37], [-16.4, 33], [-15, 27], [-14, 22], [-13.6, 17.5], [-12.6, 12.5], [-15, 8.8], [-21, 8], [-29, 8.4], [-35.6, 9.4], [-38, 14.5]],
    ter: [{ y: 14, x0: -39, x1: -18, z0: 17, z1: 39, k: 'piedra' }, { y: 16, x0: -39, x1: -18, z0: 25, z1: 39, k: 'piedra' }],
  },
  {
    id: 'arbol', base: 10, depth: 17, tip: [-25, -18],
    poly: [[-10, -12.6], [-10.4, -18], [-12, -22], [-11.8, -28.4], [-15, -31.6], [-22, -32.8], [-30, -32.4], [-36, -30.4], [-38.4, -25], [-38.4, -16], [-37.4, -9], [-33, -5.4], [-26, -4.4], [-19, -4.9], [-14, -7], [-11, -10]],
    ter: [],
  },
];
/* arroyos: el cauce baja 0,55 m, así que se cruza andando */
const CUTS = [
  { i: 0, x0: 28.2, x1: 30.6, z0: -40, z1: -19 },
  { i: 1, x0: 10.6, x1: 12.4, z0: 0, z1: 18.4 },
  { i: 2, x0: -30, x1: -27.6, z0: 0, z1: 34 },
];
const CUTD = 0.55;
const WATER = 0.3; // el agua queda 25 cm por debajo de la orilla y 30 por encima del cauce

/* puentes de cuerda: de punta a punta, ancho y cuánto se comba */
const BRIDGES = [
  { id: 'aldea-pagoda', a: [8.6, 10, 7.4], b: [7.2, 13, 14.8], w: 2.3, sag: 0.35 },
  { id: 'aldea-huertos', a: [2.9, 10, 4.4], b: [-13.8, 12, 11.4], w: 2.4, sag: 0.9 },
  { id: 'aldea-arbol', a: [3.2, 10, -15.4], b: [-11, 10, -15.4], w: 2.6, sag: 0.85 },
  { id: 'pagoda-huertos', a: [-7.4, 13, 20.4], b: [-14.4, 12, 20.4], w: 2.3, sag: 0.4 },
  { id: 'huertos-arbol', a: [-24.4, 12, 9.0], b: [-24.4, 10, -5.2], w: 2.4, sag: 0.8 },
];

/* tronco colosal: centro, medio lado por dentro y por fuera del anillo de escaleras, alturas de los balcones */
const TREE = { x: -26, z: -15, r: 3.3, in: 3.5, out: 5.5, y1: 16, y2: 22 };

/* cajas de cada pieza en metros locales: [x0, x1, z0, z1, y0, y1, marcas] (1 = se sube andando, 2 = sin gancho, 4 = tejado) */
const PAG = (() => {
  const c = [[-3, 3, -3, 3, 0, 0.8]];
  let y = 0.8;
  let w = 4.2;
  for (let i = 0; i < 5; i++) {
    const h = i ? 1.35 : 1.9;
    c.push([-w / 2, w / 2, -w / 2, w / 2, y, y + h]);
    const rw = ((w + 2.5 - i * 0.2) / 2) * 0.72;
    c.push([-rw, rw, -rw, rw, y + h, y + h + 0.45]);
    y += h + 0.95;
    w -= 0.44;
  }
  return c;
})();
const trunk = (r, h) => [[-r, r, -r * 0.6, r * 0.6, 0, h, 2], [-r * 0.6, r * 0.6, -r, r, 0, h, 2], [-r * 0.84, r * 0.84, -r * 0.84, r * 0.84, 0, h, 2]];
const KIT = {
  /* Blender */
  casa_a: { c: [[-2.5, 2.5, -2.2, 2.2, 0, 4.9, 4], [-2.2, 2.2, -1.2, 1.2, 4.9, 5.8]], col: 1 },
  casa_b: { c: [[-2.1, 2.1, -1.9, 1.9, 0, 4.5, 4], [-1.8, 1.8, -1, 1, 4.5, 5.3]], col: 1 },
  casa_c: { c: [[-1.7, 1.7, -1.6, 1.6, 0, 2.8, 4], [-1.5, 1.5, -0.8, 0.8, 2.8, 3.5]], col: 1 },
  casa_p: { c: [[-2.2, 2.2, -1.9, 1.9, 0, 3.6, 4], [-1.9, 1.9, -0.9, 0.9, 3.6, 4.5]], col: 1 },
  choza: { c: [[-2.1, 2.1, -1.8, 1.8, 0, 2.7, 4], [-1.6, 1.6, -0.8, 0.8, 2.7, 3.7]], col: 1 },
  cabana: { c: [[-1.4, 1.4, -1.4, 1.4, 0, 2.4], [-1.2, 1.2, -0.6, 0.6, 2.4, 3]] },
  salon: { c: [[-2.3, 2.3, -1.9, 1.9, 0, 3.4, 4], [-1.9, 1.9, -0.8, 0.8, 3.4, 4.4]], col: 1 },
  pagoda5: { c: PAG, col: 1 },
  sakura_a: { c: [[-0.26, 0.26, -0.26, 0.26, 0, 3, 2]] },
  sakura_b: { c: [[-0.3, 0.3, -0.3, 0.3, 0, 3.2, 2]] },
  sakura_g: { c: trunk(1.9, 9) },
  sakura_g2: { c: trunk(1.7, 8.5) },
  arbol_casa: { c: trunk(TREE.r, 21) },
  roca_a: { c: [[-1.1, 1.1, -0.9, 0.9, 0, 1.5]] },
  roca_b: { c: [[-0.7, 0.7, -0.6, 0.6, 0, 0.75]] },
  monte: { c: [[-8.4, 8.4, -1.2, 2.4, 0, 6.2], [-6.6, 3.6, -0.6, 2.4, 6.2, 8.6]] },
  arbusto: { c: [] },
  hierba: { c: [] },
  /* sculta */
  puesto_a: { c: [[-1.2, 1.2, -0.5, 0.45, 0, 0.95, 2]] },
  puesto_b: { c: [[-1.2, 1.2, -0.5, 0.45, 0, 0.95, 2]] },
  puesto_c: { c: [[-1.2, 1.2, -0.5, 0.45, 0, 0.95, 2]] },
  puesto_d: { c: [[-1.2, 1.2, -0.5, 0.45, 0, 0.95, 2]] },
  torii: { c: [[-1.95, -1.45, -0.26, 0.26, 0, 4.2, 2], [1.45, 1.95, -0.26, 0.26, 0, 4.2, 2], [-2.7, 2.7, -0.3, 0.3, 4.1, 4.7]] },
  puente_arco: { c: [[-2.3, -1.6, -1, 1, 0, 0.22, 3], [-1.6, -0.9, -1, 1, 0, 0.44, 3], [-0.9, 0.9, -1, 1, 0.3, 0.6, 3], [0.9, 1.6, -1, 1, 0, 0.44, 3], [1.6, 2.3, -1, 1, 0, 0.22, 3]] },
  /* molino de agua: la rueda va dentro del arroyo (origen en el eje, tapa el cauce hasta la terraza); el eje entra en la caseta por un lado y se apoya al otro */
  rueda: { c: [[-1.2, 1.2, -1.1, 1.5, -1.3, 1.2, 2]] },
  molino: { c: [[-1.35, 1.35, -1.5, 1.05, 0, 2.1], [-1.2, 1.2, -0.6, 0.6, 2.1, 2.9]] },
  apoyo: { c: [[-0.15, 0.15, -0.5, 0.5, 0, 1, 2]] },
  grua: { c: [[-0.2, 0.2, -0.2, 0.2, 0, 3.6, 2]] },
  barco: { c: [[-5.2, 4.6, -1.7, 1.7, -1.4, 0], [4.6, 5.8, -1, 1, -1, 0.45, 1], [-5.2, -3.1, -1.5, 1.5, 0, 0.55, 1], [-2.9, -0.9, -1.05, 1.05, 0, 2.1]] },
  torre: { c: [[-1.2, -0.95, -1.2, -0.95, 0, 6, 2], [0.95, 1.2, -1.2, -0.95, 0, 6, 2], [-1.2, -0.95, 0.95, 1.2, 0, 6, 2], [0.95, 1.2, 0.95, 1.2, 0, 6, 2], [-1.35, 1.35, -1.35, 1.35, 5.8, 6.05], [-1.5, 1.5, -1.5, 1.5, 8.2, 8.9]] },
  mirador: { c: [[-1.5, -1.3, -1.5, -1.3, 0, 2.5, 2], [1.3, 1.5, -1.5, -1.3, 0, 2.5, 2], [-1.5, -1.3, 1.3, 1.5, 0, 2.5, 2], [1.3, 1.5, 1.3, 1.5, 0, 2.5, 2], [-1.7, 1.7, -1.7, 1.7, 2.5, 3.2]] },
  valla: { c: [[-1, 1, -0.08, 0.08, 0, 0.9, 2]] },
  baranda: { c: [[-1, 1, -0.07, 0.07, 0, 0.95, 2]] },
  toro: { c: [[-0.34, 0.34, -0.34, 0.34, 0, 1.6, 2]] },
  komainu: { c: [[-0.36, 0.36, -0.5, 0.5, 0, 1.35, 2]] },
  farol_poste: { c: [[-0.09, 0.09, -0.09, 0.09, 0, 2.5, 2]] },
  poste_puente: { c: [[-0.14, 0.14, -0.14, 0.14, 0, 1.45, 2]] },
  barriles: { c: [[-0.7, 0.7, -0.45, 0.45, 0, 0.85, 2]] },
  cajas: { c: [[-0.7, 0.7, -0.5, 0.5, 0, 0.7, 2]] },
  tendedero: { c: [] },
  bancal: { c: [[-1.7, 1.7, -1.15, 1.15, 0, 0.05, 3]] }, arrozal: { c: [[-1.7, 1.7, -1.15, 1.15, 0, 0.05, 3]] }, espantapajaros: { c: [[-0.12, 0.12, -0.12, 0.12, 0, 1.6, 2]] },
  banderines: { c: [] }, farolillo: { c: [] },
  puente_tramo: { c: [] }, tablon: { c: [] }, pilote: { c: [] }, peldano_piedra: { c: [] }, peldano_madera: { c: [] }, tramo_escalera: { c: [] },
  col: { c: [] }, calabaza: { c: [] }, maiz: { c: [] }, arroz: { c: [] }, nabo: { c: [] },
  balcon: { c: [] }, escala: { c: [] }, plancha: { c: [] }, tocon: { c: [[-0.4, 0.4, -0.4, 0.4, 0, 0.5, 2]] },
};

/* cultivos (29 dic 2026): plantas por bancal = filas × columnas en metros del bancal, altura del pie, giro libre y tamaño */
const CROPS = {
  col: { rows: 3, cols: 5, dx: 0.62, y: 0.1, h: 0.4 },
  calabaza: { rows: 3, cols: 3, dx: 1, y: 0.1, h: 0.4, stag: 0.4 },
  maiz: { rows: 3, cols: 5, dx: 0.64, y: 0.09, h: 1.25 },
  arroz: { rows: 4, cols: 6, dx: 0.5, dz: 0.5, y: 0.04, h: 0.65, flat: 1 },
  nabo: { rows: 3, cols: 6, dx: 0.52, y: 0.1, h: 0.55 },
};

function rng(seed) {
  let i = seed % 2147483647;
  return () => {
    i = (i * 16807) % 2147483647;
    return i / 2147483647;
  };
}
/** gira en cuartos de vuelta como rotation.y */
const rot = (x, z, r) => (r === 1 ? [z, -x] : r === 2 ? [-x, -z] : r === 3 ? [-z, x] : [x, z]);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

/** contorno suave y algo irregular que pasa por los puntos (Catmull-Rom cerrada); lo usan las colisiones y el modelo */
export function outline(poly, seed = 1, per = 7) {
  const n = poly.length;
  const out = [];
  for (let i = 0; i < n; i++) {
    const [p0, p1, p2, p3] = [poly[(i + n - 1) % n], poly[i], poly[(i + 1) % n], poly[(i + 2) % n]];
    for (let k = 0; k < per; k++) {
      const t = k / per;
      const q = [0, 1].map((c) => 0.5 * (2 * p1[c] + (p2[c] - p0[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t * t + (3 * p1[c] - p0[c] - 3 * p2[c] + p3[c]) * t * t * t));
      const s = i * per + k + seed * 13.7;
      const j = 0.16 * Math.sin(s * 1.9) + 0.12 * Math.sin(s * 0.83 + 2);
      const d = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) || 1;
      out.push([q[0] + ((p2[1] - p1[1]) / d) * j, q[1] - ((p2[0] - p1[0]) / d) * j]);
    }
  }
  return out;
}
function inPoly(p, x, z) {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    if (p[i][1] > z !== p[j][1] > z && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c;
  }
  return c;
}

function build(seed = SEED) {
  const R0 = rng(seed);
  const rr = (a, b) => a + R0() * (b - a);
  const L = {
    bound: BOUND, base: BASE, voidY: VOID, P: [], boxes: [], cols: [], steps: [], safe: [], lamps: [], falls: [], brooks: [], bridges: [], wheels: [], crops: [], beds: 0, trees: [], hang: [],
    start: [9.4, BASE, -13.6], isles: ISLANDS.map((q, i) => ({ id: q.id, base: q.base, depth: q.depth, tip: q.tip, out: outline(q.poly, i + 1), ter: q.ter, mound: q.mound || null })), tree: TREE,
  };
  const N = Math.round((BOUND * 2) / CELL);
  const at = (v) => clamp(Math.floor((v + BOUND) / CELL), 0, N - 1);
  const mid = (i) => -BOUND + (i + 0.5) * CELL;

  const box = (x0, x1, z0, z1, y0, y1, f = {}) => {
    const b = { x0, x1, z0, z1, y0, y1, fix: 1, ...f };
    L.boxes.push(b);
    return b;
  };

  /* ---------- islas: se recortan en una rejilla y se cubren con pocas cajas ---------- */
  const lev = new Float64Array(N * N); // altura del suelo en cada casilla (0 = vacío)
  const isl = new Int8Array(N * N).fill(-1);
  L.isles.forEach((I, k) => {
    const xs = I.out.map((q) => q[0]);
    const zs = I.out.map((q) => q[1]);
    const [i0, i1, j0, j1] = [at(Math.min(...xs)), at(Math.max(...xs)), at(Math.min(...zs)), at(Math.max(...zs))];
    const seen = new Set();
    for (let i = i0; i <= i1; i++) {
      for (let j = j0; j <= j1; j++) {
        const x = mid(i);
        const z = mid(j);
        if (!inPoly(I.out, x, z)) continue;
        let y = I.base;
        for (const t of I.ter) if (x > t.x0 && x < t.x1 && z > t.z0 && z < t.z1) y = Math.max(y, t.y);
        /* la loma es un octógono de tres cajas: no depende de la rejilla y sus muros quedan rectos */
        for (const c of CUTS) if (c.i === k && x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1) y -= CUTD;
        lev[i * N + j] = y;
        isl[i * N + j] = k;
        seen.add(y);
      }
    }
    for (const y of [...seen].sort((a, b) => a - b)) {
      const need = new Uint8Array(N * N);
      let left = 0;
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) if (lev[i * N + j] === y) { need[i * N + j] = 1; left++; }
      /* cajas grandes primero: pueden pasar por debajo de lo que está más alto */
      const ok = (i, j) => i >= i0 && i <= i1 && j >= j0 && j <= j1 && lev[i * N + j] >= y;
      let last = 1e9;
      while (left > 0) {
        /* los restos del borde (retales de pocas casillas) se cubren de una pasada, por tiras: buscarles la mejor caja era casi todo el tiempo */
        if (last <= 14) {
          for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
            if (!need[i * N + j]) continue;
            let b = j;
            while (b < j1 && need[i * N + b + 1]) b++;
            let e = i;
            const row = (q) => { for (let o = j; o <= b; o++) if (!ok(q, o) || !need[q * N + o]) return false; return true; };
            while (e < i1 && row(e + 1)) e++;
            for (let q = i; q <= e; q++) for (let o = j; o <= b; o++) { need[q * N + o] = 0; left--; }
            const c = box(-BOUND + i * CELL, -BOUND + (e + 1) * CELL, -BOUND + j * CELL, -BOUND + (b + 1) * CELL, 0, y, { walk: 1, land: k + 1 });
            if (Math.min(e - i, b - j) < 3) c.nh = 1;
          }
          break;
        }
        let best = null;
        const h = new Int16Array(j1 - j0 + 2);
        const g = new Int16Array(j1 - j0 + 2);
        for (let i = i0; i <= i1; i++) {
          for (let j = j0; j <= j1; j++) {
            const o = j - j0;
            h[o] = ok(i, j) ? h[o] + 1 : 0;
            g[o] = need[i * N + j] ? g[o] + 1 : 0;
          }
          for (let a = 0; a <= j1 - j0; a++) {
            let m = 1e9;
            let gain = 0;
            for (let b = a; b <= j1 - j0; b++) {
              m = Math.min(m, h[b]);
              if (!m) break;
              gain += Math.min(g[b], m);
              if (!best || gain > best.gain) best = { gain, i0: i - m + 1, i1: i, j0: j0 + a, j1: j0 + b };
            }
          }
        }
        last = best.gain;
        for (let i = best.i0; i <= best.i1; i++) for (let j = best.j0; j <= best.j1; j++) if (need[i * N + j]) { need[i * N + j] = 0; left--; }
        const b = box(-BOUND + best.i0 * CELL, -BOUND + (best.i1 + 1) * CELL, -BOUND + best.j0 * CELL, -BOUND + (best.j1 + 1) * CELL, 0, y, { walk: 1, land: k + 1 });
        /* recortes del borde: sin puntos de gancho propios (los dan las cajas grandes) */
        if (Math.min(best.i1 - best.i0, best.j1 - best.j0) < 3) b.nh = 1;
      }
    }
  });

  /** suelo del terreno (sin puentes, casas ni balcones); 0 = vacío */
  const ground = (x, z) => {
    if (Math.abs(x) >= BOUND || Math.abs(z) >= BOUND) return 0;
    let y = lev[at(x) * N + at(z)];
    for (const m of L.lomas) if (x > m.x0 && x < m.x1 && z > m.z0 && z < m.z1) y = Math.max(y, m.y1);
    return y;
  };
  const isle = (x, z) => (Math.abs(x) >= BOUND || Math.abs(z) >= BOUND ? -1 : isl[at(x) * N + at(z)]);
  L.lomas = [];
  for (const I of ISLANDS) {
    if (!I.mound) continue;
    const { x, z, r, y } = I.mound;
    for (const [a, b] of [[r, r * 0.5], [r * 0.5, r], [r * 0.8, r * 0.8]]) L.lomas.push(box(x - a, x + a, z - b, z + b, 0, y, { walk: 1, land: 1 }));
  }

  /* ---------- piezas ---------- */
  const climb = (x, z, r, top, T, y0) => L.cols.push({ x, z, r, top, T, y0 });
  const put = (n, x, y, z, r = 0, o = {}) => {
    /* cada cerezo pequeño, con su giro y su tamaño: solo hay dos modelos */
    const h = /^sakura_[ab]$/.test(n) ? Math.abs(Math.sin(x * 12.9 + z * 78.2) * 43758.5) % 1 : -1;
    const u = o.s || (h < 0 ? 1 : 0.92 + h * 0.3);
    const s = Array.isArray(o.s) ? o.s : [u, u, u];
    const p = { n, x, y, z, r: r & 3, ry: o.ry || (h < 0 ? 0 : h * 40), rx: o.rx || 0, s, own: [] };
    if (!o.ghost) {
      for (const q of KIT[n].c) {
        const u = rot(q[0] * s[0], q[2] * s[2], p.r);
        const v = rot(q[1] * s[0], q[3] * s[2], p.r);
        const m = q[6] || 0;
        const f = {};
        if (m & 1) f.st = 1;
        if (m & 2) f.nh = 1;
        if (m & 4) f.roof = 1;
        p.own.push(box(x + Math.min(u[0], v[0]), x + Math.max(u[0], v[0]), z + Math.min(u[1], v[1]), z + Math.max(u[1], v[1]), y + q[4] * s[1], y + q[5] * s[1], f));
      }
      if (KIT[n].col) {
        const b = p.own[0];
        for (const [cx, cz] of [[b.x0, b.z0], [b.x1, b.z1]]) climb(cx + (cx < x ? 0.35 : -0.35), cz + (cz < z ? 0.35 : -0.35), 0.35, b.y1, b, y);
      }
    }
    L.P.push(p);
    return p;
  };
  const lamp = (x, y, z, k = 1) => L.lamps.push([x, y, z, k]);
  /** pone algo a ras de suelo */
  const on = (n, x, z, r, o) => put(n, x, ground(x, z), z, r, o);
  /** farol de poste y su luz (el brazo sale hacia +x local) */
  const post = (x, z, r = 0) => {
    const y = ground(x, z);
    put('farol_poste', x, y, z, r);
    const o = rot(0.5, 0, r);
    lamp(x + o[0], y + 2.02, z + o[1], 0.9);
  };
  /** escalera maciza: arranca en (x,z) hacia dir, ancho w, sube h en len metros; cada escalón ≤ 0,4 m */
  const stair = (x, z, dir, w, h, len, y0, kind = 'peldano_piedra') => {
    const n = Math.max(2, Math.ceil(h / 0.4 - 1e-6));
    const d = len / n;
    const [dx, dz] = dir === '+x' ? [1, 0] : dir === '-x' ? [-1, 0] : dir === '+z' ? [0, 1] : [0, -1];
    const r = dx ? 1 : 0;
    for (let i = 0; i < n; i++) {
      const [a, b] = [i * d, (i + 1) * d];
      const y1 = y0 + (h * (i + 1)) / n;
      L.steps.push(box(
        dx ? Math.min(x + dx * a, x + dx * b) : x - w / 2, dx ? Math.max(x + dx * a, x + dx * b) : x + w / 2,
        dz ? Math.min(z + dz * a, z + dz * b) : z - w / 2, dz ? Math.max(z + dz * a, z + dz * b) : z + w / 2,
        y0 - 0.1, y1, { st: 1, nh: 1, stair: 1 },
      ));
      L.P.push({ n: kind, x: x + dx * (a + b) / 2, y: y1, z: z + dz * (a + b) / 2, r, ry: 0, rx: 0, s: [w / 2.4, (y1 - y0) < 0.45 ? 1 : 1, d / 0.5], own: [] });
    }
  };
  /** cubierta de tablas maciza por arriba y con pilotes: muelles y balcones */
  const deck = (x0, x1, z0, z1, y, f = {}) => box(x0, x1, z0, z1, y - 0.3, y, { walk: 1, deck: 1, ...f });
  const tiles = (n, x0, x1, z0, z1, y, u = 2) => {
    const nx = Math.max(1, Math.round((x1 - x0) / u));
    const nz = Math.max(1, Math.round((z1 - z0) / u));
    const [w, d] = [(x1 - x0) / nx, (z1 - z0) / nz];
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) L.P.push({ n, x: x0 + (i + 0.5) * w, y, z: z0 + (j + 0.5) * d, r: 0, ry: 0, rx: 0, s: [w / u, 1, d / u], own: [] });
  };
  /** barandilla recta con hueco opcional; va de (x0,z0) a (x1,z1), paralela a un eje */
  const rail = (n, x0, z0, x1, z1, y) => {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const k = Math.max(1, Math.round(len / 2));
    const r = Math.abs(x1 - x0) > Math.abs(z1 - z0) ? 0 : 1;
    for (let i = 0; i < k; i++) {
      const t = (i + 0.5) / k;
      put(n, x0 + (x1 - x0) * t, y ?? ground(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t), z0 + (z1 - z0) * t, r, { s: [len / k / 2, 1, 1] });
    }
  };

  /* ---------- puentes de cuerda ---------- */
  for (const B of BRIDGES) {
    const [dx, dy, dz] = [B.b[0] - B.a[0], B.b[1] - B.a[1], B.b[2] - B.a[2]];
    const len = Math.hypot(dx, dz);
    const [ux, uz] = [dx / len, dz / len];
    const y = (t) => B.a[1] + dy * t - B.sag * 4 * t * (1 - t);
    const n = Math.ceil(len / 0.5);
    const h = B.w / (Math.abs(ux) + Math.abs(uz)) / 2;
    /* cajas: cuadrados pequeños que se solapan; a lo largo del eje no hace falta que sobresalgan */
    const [hx, hz] = Math.abs(uz) < 0.2 ? [0.32, B.w / 2] : Math.abs(ux) < 0.2 ? [B.w / 2, 0.32] : [h, h];
    const own = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const [x, z] = [B.a[0] + dx * t, B.a[2] + dz * t];
      const q = y(t);
      own.push(box(x - hx, x + hx, z - hz, z + hz, q - 0.25, q, { st: 1, nh: 1, walk: 1, bridge: 1 }));
    }
    /* peldaño en las puntas: el motor solo salva 5 cm sin marcar, y donde el lateral del puente toca tierra más alta se quedaba parado quien cruzaba por ahí */
    const lip = 0.3;
    for (const d of own.slice()) for (const b of L.boxes) {
      const up = b.y1 - d.y1;
      if (!b.land || up < 0.04 || up > 0.6) continue;
      const [x0, x1, z0, z1] = [Math.max(d.x0, b.x0 - lip), Math.min(d.x1, b.x1 + lip), Math.max(d.z0, b.z0 - lip), Math.min(d.z1, b.z1 + lip)];
      if (x1 - x0 > 0.01 && z1 - z0 > 0.01 && !own.some((o) => o.y1 === b.y1 - 0.02 && o.x0 <= x0 && o.x1 >= x1 && o.z0 <= z0 && o.z1 >= z1)) own.push(box(x0, x1, z0, z1, d.y1 - 0.25, b.y1 - 0.02, { st: 1, nh: 1, walk: 1, bridge: 1 }));
    }
    const m = Math.max(3, Math.round(len / 1));
    const ry = Math.atan2(ux, uz);
    for (let i = 0; i < m; i++) {
      const t = (i + 0.5) / m;
      const slope = Math.atan2(y((i + 1) / m) - y(i / m), len / m);
      L.P.push({ n: 'puente_tramo', x: B.a[0] + dx * t, y: y(t), z: B.a[2] + dz * t, r: 0, ry, rx: -slope, s: [B.w / 2.4, 1, len / m / Math.cos(slope)], own: [] });
    }
    for (const [e, o] of [[B.a, -0.15], [B.b, 0.15]]) {
      for (const sd of [-1, 1]) put('poste_puente', e[0] + ux * o - uz * sd * (B.w / 2 + 0.16), e[1], e[2] + uz * o + ux * sd * (B.w / 2 + 0.16), 0);
    }
    L.bridges.push({ ...B, len, own, y });
  }

  /* ================= ALDEA ================= */
  {
    const T = 12;
    put('sakura_g', 26, 14, 0, 0);
    L.trees.push({ n: 'sakura_g', x: 26, y: 14, z: 0 });
    for (const [x, y, z] of [[20.6, 18.2, -4.2], [23.2, 18.8, -6.6], [27.4, 18.4, -7], [31.2, 18.2, -4.6], [32.6, 18.8, 0.6], [19.6, 18.9, 1.2]]) { put('farolillo', x, y, z, 0, { ghost: 1 }); lamp(x, y - 0.5, z, 1); }
    /* subidas: calle → terraza → loma */
    stair(20.2, -12, '+z', 2.8, 2, 3, 10, 'peldano_madera');
    stair(32.4, -12, '+z', 2.6, 2, 3, 10, 'peldano_madera');
    stair(12, 0.6, '+x', 2.6, 2, 3, 10, 'peldano_madera');
    stair(17.9, 0, '+x', 2.2, 2, 2.9, T);
    stair(34.1, -0.6, '-x', 2.2, 2, 2.9, T);
    /* casas de la terraza */
    put('casa_b', 17.7, T, 4.2, 1);
    put('casa_a', 34.4, T, -5.9, 2);
    on('sakura_a', 34.6, 3.2, 0);
    on('sakura_b', 28, 6, 1);
    /* fila del arroyo (izquierda), centro y sur */
    put('casa_a', 33.8, 10, -23.4, 2);
    put('casa_b', 34.6, 10, -16.2, 3);
    put('casa_b', 23.8, 10, -17.4, 2);
    put('casa_c', 19.6, 10, -17.1, 2);
    put('casa_b', 24.4, 10, -27.6, 2);
    put('casa_c', 20.2, 10, -28, 2);
    put('casa_a', 13.8, 10, -26.4, 2);
    put('casa_b', 9.2, 10, -5.6, 2);
    put('casa_c', 9, 10, 3.6, 1);
    /* puestos */
    put('puesto_a', 24, 10, -10.4, 2);
    put('puesto_b', 26.8, 10, -10.4, 2);
    put('puesto_c', 13.8, 10, -4.4, 3);
    put('puesto_d', 13.8, 10, -7.8, 3);
    put('puesto_b', 16.4, 10, -10.4, 2);
    put('puesto_c', 7.2, 10, -21.2, 1);
    put('puesto_a', 4.6, 10, -1.6, 1);
    put('puesto_d', 21.6, T, 5.5, 2);
    /* arroyo y puentecito */
    put('puente_arco', 29.4, 10, -20, 0);
    /* sueltos */
    for (const [x, z, r] of [[17.3, -23.5, 0], [32.4, -27.6, 1], [6.2, -8.2, 1], [22.2, -14.7, 0], [35.6, -11.6, 0]]) on('barriles', x, z, r);
    for (const [x, z, r] of [[11, -9.4, 0], [27, -24.2, 0], [16.2, -3, 1], [5.7, 5.9, 0], [36.2, -13, 1]]) on('cajas', x, z, r);
    on('tendedero', 31.6, -13.9, 0);
    on('tendedero', 18.9, -6.6, 0);
    for (const [x, z, r] of [[5.4, -12, 0], [17.4, -13.6, 2], [26.4, -14, 0], [17, -21.8, 0], [27, -20.4, 2], [11.8, 5.6, 0], [23, -8, 0], [30.8, -8, 2]]) post(x, z, r);
    for (const [x, z, k] of [[7.6, -29.2, 'a'], [36.4, -20.5, 'b'], [5, 3.4, 'b'], [36.2, 0.4, 'a']]) on('sakura_' + k, x, z, 0);
    for (const [x, z, ry] of [[12, -20.4, 0.1], [21.8, -22.2, -0.15], [10.2, 0.2, 1.4]]) put('banderines', x, ground(x, z), z, 0, { ry, ghost: 1 });
    on('tocon', 13.4, -14.9, 0);
    /* cantos de la terraza y de la loma */
    rail('valla', 23, -8.8, 29.2, -8.8);
    rail('valla', 15.2, -8.4, 15.2, -1.4);
    rail('valla', 35.8, -8.8, 37, -8.8);
    rail('valla', 15.2, 2.6, 15.2, 6);
  }

  /* ---------- muelles y barco volador ---------- */
  {
    deck(-1.8, 5.8, -28.2, -24.2, 10);
    tiles('tablon', -1.8, 5.8, -28.2, -24.2, 10);
    for (const x of [-1.4, 1.1, 3.4]) for (const z of [-27.8, -24.6]) L.P.push({ n: 'pilote', x, y: 9.8, z, r: 0, ry: 0, rx: 0, s: [1, 1, 1], own: [] });
    put('grua', 3.4, 10, -27.6, 3);
    put('cajas', 4.2, 10, -24.9, 0);
    put('barriles', -1, 10, -24.8, 0);
    /* barco: 12 m, cubierta a 9,7 */
    put('barco', -4.7, 9.7, -31.4, 0);
    deck(-0.9, 0.9, -30, -28, 9.95, { st: 1, nh: 1 });
    put('plancha', 0, 9.95, -29, 0, { ghost: 1 });
    /* muelle del árbol casa */
    deck(-14.4, -9.4, -29.6, -25.6, 10);
    tiles('tablon', -14.4, -9.4, -29.6, -25.6, 10);
    for (const x of [-9.8, -11.6]) for (const z of [-29.2, -26]) L.P.push({ n: 'pilote', x, y: 9.8, z, r: 0, ry: 0, rx: 0, s: [1, 1, 1], own: [] });
    deck(-9.6, -8.4, -30.8, -29.4, 9.95, { st: 1, nh: 1 });
    put('plancha', -9, 9.95, -30.1, 0, { ghost: 1, s: [0.66, 1, 0.7] });
    put('grua', -10, 10, -26.2, 2);
    put('farol_poste', -12.4, 10, -29.2, 0);
    lamp(-11.9, 12.02, -29.2, 0.9);
    put('farol_poste', 1.2, 10, -24.6, 2);
    lamp(0.7, 12.02, -24.6, 0.9);
  }

  /* ================= PAGODA ================= */
  {
    const T = 17;
    stair(4.6, 18.5, '+z', 3.2, 4, 5, 13);
    stair(13.6, 18.9, '+z', 2.6, 4, 4.6, 13);
    put('torii', -4.6, 13, 20.4, 1);
    put('komainu', 2.2, 13, 17.4, 2);
    put('komainu', 7, 13, 17.4, 2);
    put('pagoda5', 12.2, T, 32.2, 2);
    put('salon', 3.5, T, 31, 2);
    put('salon', -4.2, T, 31.2, 2);
    put('sakura_g2', 5.4, T, 35.8, 0);
    L.trees.push({ n: 'sakura_g2', x: 5.4, y: T, z: 35.8 });
    for (const [x, y, z] of [[-1.2, 21.4, 28.6], [1.4, 21.8, 28], [7.4, 21.4, 28.8], [9, 21, 27.6]]) { put('farolillo', x, y, z, 0, { ghost: 1 }); lamp(x, y - 0.5, z, 1); }
    for (const [x, z] of [[1.6, 25], [7.8, 25], [-1.2, 20.6], [9.4, 17.6], [10.4, 27.4], [16.2, 26]]) { const p = on('toro', x, z, 0); lamp(x, p.y + 1.1, z, 0.8); }
    for (const [x, z, k] of [[-6.2, 25.6, 'a'], [16, 21.2, 'b'], [-5.4, 35.2, 'b'], [15.6, 35.6, 'a']]) on('sakura_' + k, x, z, 0);
    on('roca_a', -1, 17.4, 1);
    on('roca_b', 14, 17.2, 0);
    on('roca_a', -6.9, 28.2, 1);
    rail('baranda', -7.4, 23.7, 2.6, 23.7);
    rail('baranda', 6.6, 23.7, 12, 23.7);
    rail('baranda', 15.2, 23.7, 17.6, 23.7);
  }

  /* ================= HUERTOS ================= */
  {
    stair(-20.2, 14, '+z', 2.6, 2, 3, 12);
    stair(-35, 14, '+z', 2.4, 2, 3, 12);
    stair(-21.4, 22, '+z', 2.6, 2, 3, 14);
    stair(-34.4, 22, '+z', 2.4, 2, 3, 14);
    stair(-15.6, 23, '-x', 2.2, 2, 2.4, 12);
    put('monte', -28.6, 16, 35.2, 0);
    put('choza', -22.2, 16, 31.8, 2);
    put('choza', -34.4, 16, 30.8, 2);
    put('puente_arco', -28.8, 14, 21, 0);
    put('puente_arco', -28.8, 16, 28.8, 0);
    /* dos molinos: cada cascada cae sobre las palas de su rueda y el arroyo se las lleva (por arriba hacia +z, por abajo hacia −z) */
    for (const [y, z, d] of [[12, 15.5, -1], [14, 23.5, 1]]) {
      put('rueda', -28.8, y + 0.8, z, 0);
      put('molino', -28.8 + d * 2.63, y, z, 2);
      put('apoyo', -28.8 - d * 1.45, y, z, 0, { s: [1, 1.08, 1] });
      L.wheels.push({ x: -28.8, y: y + 0.8, z, d: 1 });
    }
    /* huertos: ocho bancales con sus plantas (L.crops); b = bancal */
    for (const [k, x, z, r] of [['calabaza', -23.4, 13, 0], ['nabo', -33.2, 12, 0], ['maiz', -16.6, 14.6, 1], ['col', -24.6, 20.2, 0], ['arroz', -34.8, 19.6, 0], ['maiz', -20.6, 19.6, 1], ['arroz', -24.6, 27.6, 0], ['col', -36, 27.2, 1]]) {
      const c = CROPS[k];
      const p = on(c.flat ? 'arrozal' : 'bancal', x, z, r);
      for (let i = 0; i < c.rows; i++) for (let j = 0; j < c.cols; j++) {
        const h = (a) => Math.abs(Math.sin(x * 12.9 + z * 78.2 + i * 37.7 + j * 11.3 + a) * 43758.5) % 1;
        const q = rot((j - (c.cols - 1) / 2) * c.dx + (c.stag ? (i % 2 ? c.stag : -c.stag) / 2 : 0) + (h(1) - 0.5) * 0.1, (i - (c.rows - 1) / 2) * (c.dz || 0.72) + (h(2) - 0.5) * 0.08, r);
        L.crops.push({ k, x: x + q[0], y: p.y + c.y, z: z + q[1], ry: h(3) * 6.283, s: 0.9 + h(4) * 0.28, h: c.h, b: L.beds });
      }
      L.beds++;
    }
    on('espantapajaros', -25.7, 12.2, 0);
    on('espantapajaros', -31.4, 18.4, 0);
    on('tendedero', -19, 10.4, 0);
    on('tendedero', -33.4, 27.4, 0);
    on('barriles', -25.2, 32.4, 0);
    on('cajas', -31.6, 32, 1);
    for (const [x, z, k] of [[-15, 11.4, 'b'], [-35.4, 12.2, 'a'], [-17.2, 31, 'a'], [-36.8, 24, 'b'], [-16.4, 25.8, 'b']]) on('sakura_' + k, x, z, 0);
    for (const [x, z, r] of [[-22.4, 10, 0], [-17.4, 20, 2], [-26, 29.8, 0], [-31.8, 21, 2]]) post(x, z, r);
    on('roca_a', -26, 9.9, 1);
    on('roca_b', -31.4, 10.2, 0);
    rail('valla', -27, 17.3, -22, 17.3);
    rail('valla', -33.4, 17.3, -31, 17.3);
    rail('valla', -27, 25.3, -23, 25.3);
  }

  /* ================= ÁRBOL CASA ================= */
  {
    const { x: cx, z: cz } = TREE;
    const [a, b] = [TREE.in, TREE.out];
    const m = (a + b) / 2;
    /* al árbol no se trepa por el tronco: los zombis suben por las escaleras. Por el tronco chocaban con el suelo del balcón y caían una y otra vez */
    put('arbol_casa', cx, 10, cz, 0);
    L.trees.push({ n: 'arbol_casa', x: cx, y: 10, z: cz });
    /* cuatro tramos de 3 m alrededor del tronco: +x hacia −z, −z hacia −x, −x hacia +z, +z hacia +x */
    const fl = (x0, z0, dir, y0) => {
      const n = 8;
      const len = 2 * a;
      const [dx, dz] = dir === '+x' ? [1, 0] : dir === '-x' ? [-1, 0] : dir === '+z' ? [0, 1] : [0, -1];
      for (let i = 0; i < n; i++) {
        const [p, q] = [(i * len) / n, ((i + 1) * len) / n];
        const y1 = y0 + (3 * (i + 1)) / n;
        L.steps.push(box(
          dx ? Math.min(x0 + dx * p, x0 + dx * q) : x0 - 1, dx ? Math.max(x0 + dx * p, x0 + dx * q) : x0 + 1,
          dz ? Math.min(z0 + dz * p, z0 + dz * q) : z0 - 1, dz ? Math.max(z0 + dz * p, z0 + dz * q) : z0 + 1,
          y0 < 11 ? 9.9 : y1 - 0.4, y1, { st: 1, nh: 1, stair: 1 },
        ));
      }
      L.P.push({ n: 'tramo_escalera', x: x0 + (dx * len) / 2, y: y0, z: z0 + (dz * len) / 2, r: dz > 0 ? 0 : dx > 0 ? 1 : dz < 0 ? 2 : 3, ry: 0, rx: 0, s: [1, 1, 1], own: [] });
    };
    const land = (x0, x1, z0, z1, y, f) => { deck(x0, x1, z0, z1, y, f); tiles('balcon', x0, x1, z0, z1, y); };
    fl(cx + m, cz + a, '-z', 10);
    land(cx + a, cx + b, cz - b, cz - a, 13);
    fl(cx + a, cz - m, '-x', 13);
    /* balcón bajo (16 m), delante a la derecha, con su cabaña */
    land(cx - 9.6, cx - a, cz - 9.4, cz - a, TREE.y1, { roof: 1 });
    fl(cx - m, cz - a, '+z', TREE.y1);
    land(cx - b, cx - a, cz + a, cz + b, 19);
    fl(cx - a, cz + m, '+x', 19);
    /* mirador (22 m), detrás a la izquierda */
    land(cx + a, cx + 9.8, cz + 1.6, cz + 8, TREE.y2, { roof: 1 });
    put('cabana', cx - 7.9, TREE.y1, cz - 7.7, 2);
    put('mirador', cx + 7.8, TREE.y2, cz + 5.8, 0);
    const y1 = TREE.y1;
    const y2 = TREE.y2;
    rail('baranda', cx - 9.6, cz - 9.3, cx - 5.6, cz - 9.3, y1);
    rail('baranda', cx - 9.5, cz - 9.4, cx - 9.5, cz - a, y1);
    rail('baranda', cx + 9.7, cz + 1.6, cx + 9.7, cz + 8, y2);
    rail('baranda', cx + a + 0.4, cz + 7.9, cx + 9.8, cz + 7.9, y2);
    rail('baranda', cx + 5.8, cz + 1.7, cx + 9.8, cz + 1.7, y2);
    rail('baranda', cx + b - 0.1, cz - b, cx + b - 0.1, cz - a, 13);
    for (const [x, z, y] of [[cx - 9.3, cz - 9, y1], [cx - 9.3, cz - 3.9, y1], [cx - 4, cz - 9, y1], [cx + b - 0.3, cz - b + 0.3, 13], [cx - b + 0.3, cz + b - 0.3, 19]]) L.P.push({ n: 'pilote', x, y: y - 0.25, z, r: 0, ry: 0, rx: 0, s: [1, (y - 10) / 9, 1], own: [] });
    put('torre', -16.4, 10, -17.4, 0);
    /* casas al pie */
    put('casa_p', -18, 10, -24.2, 2);
    put('casa_p', -27, 10, -28.4, 2);
    put('casa_c', -33.6, 10, -28.2, 2);
    put('casa_p', -14.4, 10, -10.4, 1, { s: 0.92 });
    for (const [x, z, r] of [[-21.4, -28.4, 0], [-30.9, -29.4, 0], [-22.6, -7.2, 0], [-35.8, -11.8, 1]]) on('barriles', x, z, r);
    for (const [x, z, r] of [[-15.6, -21.4, 0], [-30.2, -25.8, 0], [-33.4, -7.6, 0]]) on('cajas', x, z, r);
    for (const [x, z, r] of [[-12.4, -18.2, 0], [-15.4, -29, 0], [-23.6, -24.4, 0], [-22, -6.4, 0], [-30.4, -8, 2]]) post(x, z, r);
    for (const [x, z, k] of [[-13.4, -20.8, 'b'], [-36.6, -21.6, 'a'], [-36, -10.4, 'b'], [-18.2, -6, 'a'], [-22.4, -31.2, 'b']]) on('sakura_' + k, x, z, 0);
    for (const [x, y, z] of [[-21.4, 20.6, -20.6], [-29.4, 20.8, -21.4], [-32.4, 21, -17], [-19, 25, -14.4]]) { put('farolillo', x, y, z, 0, { ghost: 1 }); lamp(x, y - 0.5, z, 1); }
    put('escala', cx + 4.6, 13, cz - 5.62, 2, { ghost: 1 });
    on('roca_a', -19, -11.2, 1);
    on('tocon', -20.4, -19.6, 0);
    on('tendedero', -33.2, -22, 0);
    rail('valla', -34, -31, -30, -32);
  }

  /* ---------- agua: láminas y cascadas ---------- */
  const edgeZ = (I, x) => { // borde sur de la isla en x
    let z = 1e9;
    const o = L.isles[I].out;
    for (let i = 0, j = o.length - 1; i < o.length; j = i++) if (o[i][0] > x !== o[j][0] > x) z = Math.min(z, ((o[j][1] - o[i][1]) * (x - o[i][0])) / (o[j][0] - o[i][0]) + o[i][1]);
    return z;
  };
  const brook = (I, x0, x1, z1, z0, y) => L.brooks.push({ i: I, x0, x1, z0: Math.max(z0, edgeZ(I, (x0 + x1) / 2)), z1, y: y - CUTD + WATER });
  const fall = (x, z, w, y1, y0, o = 0.35) => L.falls.push({ x, z, w, y1, y0, o });
  brook(0, 28.2, 30.6, -19, -40, 10);
  fall(29.4, edgeZ(0, 29.4), 2.4, 9.75, -3, 0.5);
  brook(1, 10.6, 12.4, 18.4, 0, 13);
  fall(11.5, edgeZ(1, 11.5), 1.8, 12.75, -3, 0.5);
  fall(-2.4, edgeZ(1, -2.4) + 0.25, 1.6, 11.4, -3, 0.5);
  brook(2, -30, -27.6, 34, 25, 16);
  brook(2, -30, -27.6, 25, 17, 14);
  brook(2, -30, -27.6, 17, 0, 12);
  fall(-28.8, 33.7, 1.9, 21.6, 15.75, 0.3);
  fall(-28.8, 25, 2.4, 15.75, 13.75);
  fall(-28.8, 17, 2.4, 13.75, 11.75);
  fall(-28.8, edgeZ(2, -28.8), 2.4, 11.75, -3, 0.5);

  /* ---------- hierba y matas en los bordes: solo dibujo ---------- */
  const busy = (x, z, r) => L.crops.some((c) => Math.abs(c.x - x) < r + 0.3 && Math.abs(c.z - z) < r + 0.3) || L.boxes.some((b) => !b.land && b.y0 < ground(x, z) + 1.5 && b.y1 > ground(x, z) + 0.05 && x + r > b.x0 && x - r < b.x1 && z + r > b.z0 && z - r < b.z1);

  /* ---------- superficies: todo lo que se pisa en el primer piso (tierra, puentes, muelles, barco) ---------- */
  const floor = new Float64Array(N * N); // 0 = vacío
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) floor[i * N + j] = ground(mid(i), mid(j));
  const paint = (b, y) => {
    for (let i = at(b.x0 + 0.05); i <= at(b.x1 - 0.05); i++) for (let j = at(b.z0 + 0.05); j <= at(b.z1 - 0.05); j++) {
      const [x, z] = [mid(i), mid(j)];
      if (x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && floor[i * N + j] < y && (!floor[i * N + j] || b.stair)) floor[i * N + j] = y;
    }
  };
  for (const b of L.boxes) if (b.bridge || (b.deck && b.y1 < 10.5)) paint(b, b.y1);
  for (const p of L.P) if (p.n === 'barco') paint(p.own[0], p.own[0].y1);
  for (const b of L.steps) if (b.y0 < ground((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2)) paint(b, b.y1);
  /* distancia con signo al borde del vacío, en metros: + dentro, − fuera */
  const sd = new Float32Array(N * N);
  {
    const W = [[-1, 0, 1], [1, 0, 1], [0, -1, 1], [0, 1, 1], [-1, -1, 1.414], [1, 1, 1.414], [-1, 1, 1.414], [1, -1, 1.414]];
    for (const inside of [true, false]) {
      const D = new Float32Array(N * N).fill(1e6);
      const Q = [];
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if ((floor[i * N + j] > 0) !== inside) { D[i * N + j] = 0; }
      for (let pass = 0; pass < 2; pass++) {
        const [s, e, st] = pass ? [N - 1, -1, -1] : [0, N, 1];
        for (let i = s; i !== e; i += st) for (let j = s; j !== e; j += st) {
          const k = i * N + j;
          for (const [u, v, c] of W) {
            const [a, b] = [i + u, j + v];
            /* fuera del mapa es vacío */
            const d = a < 0 || b < 0 || a >= N || b >= N ? (inside ? 0 : 1e6) : D[a * N + b];
            if (d + c < D[k]) D[k] = d + c;
          }
        }
      }
      for (let k = 0; k < N * N; k++) if ((floor[k] > 0) === inside) sd[k] = (inside ? 1 : -1) * (D[k] - 0.5) * CELL;
      Q.length = 0;
    }
  }
  const depth = (x, z) => (Math.abs(x) >= BOUND || Math.abs(z) >= BOUND ? -Math.max(Math.abs(x) - BOUND, Math.abs(z) - BOUND, 0.25) - 1 : sd[at(x) * N + at(z)]);
  /** ¿hay donde pisar a m metros o más del vacío? */
  const inside = (x, z, m = 0) => depth(x, z) > m;
  /** el sitio pisable más cercano que cumple el margen */
  const pull = (x, z, m = 0) => {
    if (inside(x, z, m)) return [x, z];
    let [bx, bz, bd] = [L.start[0], L.start[2], 1e9];
    const [ci, cj] = [at(x), at(z)];
    for (let r = 1; r < N; r++) {
      if (r * CELL - CELL > bd) break;
      for (let u = -r; u <= r; u++) {
        for (const [i, j] of [[ci + u, cj - r], [ci + u, cj + r], [ci - r, cj + u], [ci + r, cj + u]]) {
          if (i < 0 || j < 0 || i >= N || j >= N || sd[i * N + j] <= m) continue;
          const d = Math.hypot(mid(i) - x, mid(j) - z);
          if (d < bd) [bx, bz, bd] = [mid(i), mid(j), d];
        }
      }
    }
    return [bx, bz];
  };
  /** altura del primer piso (0 = vacío) */
  const floorAt = (x, z) => (Math.abs(x) >= BOUND || Math.abs(z) >= BOUND ? 0 : Math.max(floor[at(x) * N + at(z)], ground(x, z)));
  /** lo más alto que se pisa en (x,z) sin pasar de `up` */
  const walkable = L.boxes.filter((b) => b.walk || b.st || b.roof);
  const height = (x, z, up = 99) => {
    let h = 0;
    for (const b of walkable) if (b.y1 <= up && b.y1 > h && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) h = b.y1;
    return h;
  };
  /** sitio libre de cajas a ras de suelo */
  const free = (x, z, r = 0.5, h = 1.9) => {
    const y = ground(x, z);
    return inside(x, z, 1) && y > 0 && !L.boxes.some((b) => b.y1 > y + 0.06 && b.y0 < y + h && x + r > b.x0 && x - r < b.x1 && z + r > b.z0 && z - r < b.z1);
  };
  for (let x = -38; x <= 38; x += 2) for (let z = -38; z <= 38; z += 2) if (free(x, z, 0.6)) L.safe.push([x, z, ground(x, z)]);

  /* columnas para trepar por los muros de las terrazas (los zombis suben por ahí si no van por la escalera) */
  for (const I of L.isles) for (const t of I.ter) {
    for (let x = t.x0 + 1.7; x < t.x1 - 1; x += 3.4) {
      const z = t.z0 + 0.4;
      const g = ground(x, z + 0.4);
      const f = ground(x, t.z0 - 0.6);
      if (L.boxes.some((b) => !b.land && !b.st && b.y0 < f + 1.5 && b.y1 > f + 0.5 && b.x0 < x + 0.4 && b.x1 > x - 0.4 && b.z0 < t.z0 && b.z1 > t.z0 - 0.9)) continue; // tapado por una caseta o una rueda
      if (g === t.y && f > 0 && f < t.y) climb(x, z, 0.4, t.y, L.boxes.find((b) => b.land && b.y1 === t.y && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) || null, f);
    }
  }

  /* matas, hierba y flores: cerca de los bordes y junto a los muros */
  for (let k = 0, n = 0; k < 900 && n < 150; k++) {
    const x = rr(-38, 38);
    const z = rr(-37, 38);
    const y = ground(x, z);
    if (!y) continue;
    const d = depth(x, z);
    if (d < 0.5 || (d > 2.6 && R0() < 0.72)) continue;
    if (busy(x, z, 0.55) || CUTS.some((c) => x > c.x0 - 0.4 && x < c.x1 + 0.4 && z < c.z1 + 0.4 && c.i === isle(x, z))) continue;
    if (L.bridges.some((b) => Math.hypot(x - b.a[0], z - b.a[2]) < 2.6 || Math.hypot(x - b.b[0], z - b.b[2]) < 2.6)) continue;
    const big = d < 1.8 && R0() < 0.5;
    put(big ? 'arbusto' : 'hierba', x, y, z, 0, { ghost: 1, ry: rr(0, 6.28), s: big ? rr(0.7, 1.25) : rr(0.8, 1.5) });
    n++;
  }

  return Object.assign(L, { inside, pull, height, floorAt, ground, isle, depth, free, lev, N, cell: CELL });
}

const SRCEREZOS = { build, outline, BOUND, BASE, VOID, STEP, CELL, ISLANDS, CUTS, CUTD, WATER, BRIDGES, TREE, KIT, CROPS };
globalThis.SRCEREZOS = SRCEREZOS;
export { build, BOUND, BASE, VOID, STEP, CELL, ISLANDS, CUTS, CUTD, WATER, BRIDGES, TREE, KIT, CROPS, SRCEREZOS };
