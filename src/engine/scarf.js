/* Bufanda del protagonista 3D (SRSCARF): choca con el cuerpo y nace de un pañuelo al cuello. Solo dibujo.
 * El cuerpo son cápsulas (dos puntas con su grosor). Cada punta va en coordenadas del modelo en reposo y pegada a un hueso, así que con la matriz de ese hueso
 * (la misma que dobla la malla: ZMP.data) sale su sitio exacto, también tumbado en la pared, dando volteretas, con la transformación de oni o en la mesa AR.
 * Medidas sacadas de models/ronin.glb: si cambia la malla, pasar tests/unit/scarf.test.js y tests/e2e/verify-bufanda.mjs. Ficha: 02-DOCS/wiki/ftd/bufanda-sin-atravesar.md */

const L = (b, x, y, z) => [b, 0.002 + x, y, z];
/* tronco: es más ancho que hondo, así que son dos columnas de cápsulas. [hueso, altura, centro z, grosor, separación al eje] */
const TRUNK = [[0, 0.46, -0.005, 0.071, 0.043], [0, 0.55, 0.002, 0.074, 0.02], [1, 0.62, 0.005, 0.059, 0.018], [2, 0.67, 0.006, 0.049, 0.013], [3, 0.73, 0, 0.062, 0.012], [3, 0.79, -0.006, 0.058, 0.04]];
/* cada cápsula: punta A, grosor A, punta B, grosor B, axial (1 = tronco y cabeza: la tela sale siempre hacia la espalda, nunca por el pecho) */
export const CAPS = [];
for (let i = 0; i + 1 < TRUNK.length; i++) for (const s of [-1, 1]) { const a = TRUNK[i], b = TRUNK[i + 1]; CAPS.push([L(a[0], s * a[4], a[1], a[2]), a[3], L(b[0], s * b[4], b[1], b[2]), b[3], 1]); }
CAPS.push([L(3, -0.095, 0.797, -0.014), 0.04, L(3, 0.095, 0.797, -0.014), 0.04, 1]); /* hombros */
CAPS.push([L(3, 0, 0.8, -0.02), 0.046, L(4, 0, 0.87, 0.002), 0.034, 1]); /* cuello */
CAPS.push([L(5, 0, 0.89, -0.002), 0.052, L(5, 0, 0.955, 0.012), 0.066, 1]); /* cabeza */
CAPS.push([L(5, 0, 0.862, -0.04), 0.026, L(30, 0, 0.795, -0.066), 0.02, 1]); /* melena */
for (const s of [1, -1]) {
  const l = s > 0, A = l ? 7 : 11, T = l ? 14 : 18, H = l ? 28 : 29, m = l ? [0.0957, 0.1841, 0.2598, 0.0527, 0.08, 0.1152] : [0.0918, 0.1802, 0.2578, 0.0488, 0.0761, 0.1113], p = (b, x, y, z) => [b, s * x, y, z];
  CAPS.push([p(A, m[0], 0.8062, -0.012), 0.034, p(A, m[1], 0.6766, -0.0137), 0.028, 0]); /* brazo */
  CAPS.push([p(A + 1, m[1], 0.6766, -0.0137), 0.028, p(A + 1, m[2], 0.5713, 0.0123), 0.02, 0]); /* antebrazo */
  CAPS.push([p(A + 2, m[2], 0.5713, 0.0123), 0.032, p(A + 2, m[2] + 0.018, 0.524, 0.018), 0.04, 0]); /* puño */
  CAPS.push([p(T, m[3], 0.5173, 0.008), 0.069, p(T, m[4], 0.3104, -0.002), 0.077, 0]); /* muslo, con el pantalón */
  CAPS.push([p(T + 1, m[4], 0.3104, -0.002), 0.079, p(H, m[4] + 0.02, 0.15, -0.022), 0.08, 0]); /* pantalón hasta el bajo */
}

/* holguras en metros: gap = de la piel al centro de la cinta; skin = de la piel a su borde */
export const CFG = { iters: 4, gap: 0.02, skin: 0.01, back: 0.7, slip: 0.35, stretch: 1.2, w0: 0.066, w1: 0.036, knot: 0.026 };
/* pañuelo: óvalo alrededor del cuello, más alto en la nuca, y de dónde cuelga la cinta (lado izquierdo de la nuca, junto a la melena) */
export const NECK = { cols: 18, x: 0.045, z: 0.037, zc: -0.006, y: 0.846, tilt: 0.011, rows: [[0.003, -0.017, 0.25], [0.013, -0.006, 0.4], [0.012, 0.005, 0.6], [0.001, 0.014, 0.8]], root: [0.047, 0.846, -0.036] };

const put = (M, o, b, x, y, z, w, out) => { const i = o + b * 16; out[0] += w * (M[i] * x + M[i + 4] * y + M[i + 8] * z + M[i + 12]); out[1] += w * (M[i + 1] * x + M[i + 5] * y + M[i + 9] * z + M[i + 13]); out[2] += w * (M[i + 2] * x + M[i + 6] * y + M[i + 10] * z + M[i + 14]); return out; };
/* metros por unidad del modelo */
export const scaleOf = (M, o) => Math.hypot(M[o], M[o + 1], M[o + 2]);
/* cápsulas en el mundo, W números cada una: A, rA, vector A→B, rB−rA, axial, 1/largo², centro y radio de la esfera que la encierra */
export const W = 14; const p0 = [0, 0, 0], q0 = [0, 0, 0], zero = (v) => { v[0] = v[1] = v[2] = 0; return v; };
export function body(M, o, out) {
  out = out || new Float64Array(CAPS.length * W); const s = scaleOf(M, o);
  for (let i = 0; i < CAPS.length; i++) {
    const [a, ra, b, rb, ax] = CAPS[i], p = put(M, o, a[0], a[1], a[2], a[3], 1, zero(p0)), q = put(M, o, b[0], b[1], b[2], b[3], 1, zero(q0)), k = i * W, x = q[0] - p[0], y = q[1] - p[1], z = q[2] - p[2], l2 = x * x + y * y + z * z || 1e-9;
    out[k] = p[0]; out[k + 1] = p[1]; out[k + 2] = p[2]; out[k + 3] = ra * s; out[k + 4] = x; out[k + 5] = y; out[k + 6] = z; out[k + 7] = (rb - ra) * s; out[k + 8] = ax; out[k + 9] = 1 / l2; out[k + 10] = p[0] + x / 2; out[k + 11] = p[1] + y / 2; out[k + 12] = p[2] + z / 2; out[k + 13] = Math.sqrt(l2) / 2 + Math.max(ra, rb) * s;
  }
  return out;
}
/* deja en `out` solo las cápsulas que la cinta N puede tocar, con pad metros de sobra; devuelve { a: datos, n: cuántos números } */
export function near(B, N, pad, out) {
  let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9; for (const s of N) { if (s.x < x0) x0 = s.x; if (s.x > x1) x1 = s.x; if (s.y < y0) y0 = s.y; if (s.y > y1) y1 = s.y; if (s.z < z0) z0 = s.z; if (s.z > z1) z1 = s.z; }
  let n = 0; const a = out.a;
  for (let k = 0; k < B.length; k += W) { const r = B[k + 13] + pad, x = B[k + 10], y = B[k + 11], z = B[k + 12]; if (x + r < x0 || x - r > x1 || y + r < y0 || y - r > y1 || z + r < z0 || z - r > z1) continue; for (let i = 0; i < W; i++) a[n++] = B[k + i]; }
  out.n = n; return out;
}
export const list = (B) => ({ a: B ? Float64Array.from(B) : new Float64Array(CAPS.length * W), n: B ? B.length : 0 });
/* saca p = [x, y, z] del cuerpo; devuelve cuánto lo ha movido. L = near() o list(). core = solo tronco, cuello y cabeza */
export function push(p, L, gap, back, core) {
  const B = L.a, end = L.n; let moved = 0;
  for (let pass = 0; pass < 3; pass++) {
    let hit = 0;
    for (let k = 0; k < end; k += W) {
      let x = p[0] - B[k + 10], y = p[1] - B[k + 11], z = p[2] - B[k + 12]; const R = B[k + 13] + gap; if (x * x + y * y + z * z >= R * R || (core && !B[k + 8])) continue;
      const ax = B[k], ay = B[k + 1], az = B[k + 2], ex = B[k + 4], ey = B[k + 5], ez = B[k + 6]; let t = ((p[0] - ax) * ex + (p[1] - ay) * ey + (p[2] - az) * ez) * B[k + 9]; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const r = B[k + 3] + B[k + 7] * t + gap; x = p[0] - ax - ex * t; y = p[1] - ay - ey * t; z = p[2] - az - ez * t; const d2 = x * x + y * y + z * z; if (d2 >= r * r * 0.9999) continue;
      if (B[k + 8] && back) { /* cuanto más hondo, más tira hacia la espalda */ const w = CFG.back * (r - Math.sqrt(d2)); x += back[0] * w; y += back[1] * w; z += back[2] * w; }
      let n = Math.sqrt(x * x + y * y + z * z); if (n < 1e-6) { x = back ? back[0] : 0; y = back ? back[1] : 1; z = back ? back[2] : 0; n = Math.sqrt(x * x + y * y + z * z) || 1; }
      const q = r / n, nx = ax + ex * t + x * q, ny = ay + ey * t + y * q, nz = az + ez * t + z * q, m = Math.sqrt((nx - p[0]) ** 2 + (ny - p[1]) ** 2 + (nz - p[2]) ** 2); if (m > hit) hit = m; p[0] = nx; p[1] = ny; p[2] = nz;
    }
    if (L.hat) { const m = L.hat(p, gap); if (m > hit) hit = m; } /* el ala del sombrero (SRKASA.under) */
    if (hit > moved) moved = hit; if (hit < 1e-3) break;
  }
  return moved;
}
/* de dónde cuelga la cinta */
export const root = (M, o) => { const [x, y, z] = NECK.root, p = put(M, o, 3, x, y, z, 0.5, [0, 0, 0]); return put(M, o, 4, x, y, z, 0.5, p); };
/* coloca los puntos de la cinta fuera del cuerpo sin estirarla. N = [{x,y,z,px,py,pz}]; o = { B, root, back, l, k (tamaño), floor }. Mueve también px… para no inventar velocidad */
export function drape(N, o) {
  const n = N.length, gap = CFG.gap * (o.k || 1), was = N.map((s) => [s.x, s.y, s.z]), hit = new Array(n).fill(0), v = [0, 0, 0], a = N[0];
  a.x = o.root[0]; a.y = o.root[1]; a.z = o.root[2];
  const out = (i) => { const s = N[i]; v[0] = s.x; v[1] = s.y; v[2] = s.z; const m = push(v, o.B, gap, o.back); if (m) { s.x = v[0]; s.y = v[1]; s.z = v[2]; hit[i] = 1; } if (o.floor != null && s.y < o.floor) s.y = o.floor; };
  for (let it = 0; it < CFG.iters; it++) {
    for (let i = 1; i < n; i++) { const A = N[i - 1], B = N[i], x = B.x - A.x, y = B.y - A.y, z = B.z - A.z, d = Math.hypot(x, y, z) || 1e-3, f = (d - o.l) / d; B.x -= x * f; B.y -= y * f; B.z -= z * f; out(i); }
    /* el tramo entre dos puntos tampoco corta el cuerpo */
    for (let i = 1; i < n; i++) { const A = N[i - 1], B = N[i], x = (A.x + B.x) / 2, y = (A.y + B.y) / 2, z = (A.z + B.z) / 2; v[0] = x; v[1] = y; v[2] = z; if (push(v, o.B, gap, o.back)) { const w = i === 1 ? 2 : 1; B.x += (v[0] - x) * w; B.y += (v[1] - y) * w; B.z += (v[2] - z) * w; if (i > 1) { A.x += v[0] - x; A.y += v[1] - y; A.z += v[2] - z; } hit[i] = 1; } }
  }
  for (let i = 1; i < n; i++) out(i);
  /* un brazo o una pierna que cruza a toda velocidad no parte la cinta en dos: si un tramo se estira de más, vuelve a su largo y solo respeta tronco y cabeza */
  for (let i = 1; i < n; i++) { const A = N[i - 1], s = N[i], x = s.x - A.x, y = s.y - A.y, z = s.z - A.z, d = Math.hypot(x, y, z) || 1e-3, m = o.l * CFG.stretch; if (d <= m) continue; v[0] = A.x + (x / d) * m; v[1] = A.y + (y / d) * m; v[2] = A.z + (z / d) * m; push(v, o.B, gap, o.back, true); s.x = v[0]; s.y = v[1]; s.z = v[2]; hit[i] = 1; }
  for (let i = 0; i < n; i++) { const s = N[i], w = was[i]; s.px += s.x - w[0]; s.py += s.y - w[1]; s.pz += s.z - w[2]; if (hit[i]) { s.px += (s.x - s.px) * CFG.slip; s.py += (s.y - s.py) * CFG.slip; s.pz += (s.z - s.pz) * CFG.slip; } }
}
const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
/* cinta: rows filas de 3 vértices (borde, centro, borde) por una curva suave entre los puntos; ningún vértice queda dentro. right = derecha del cuerpo */
export function ribbon(N, rows, o, P, at = 0) {
  const n = N.length, k = o.k || 1, C = [], v = [0, 0, 0];
  for (let i = 0; i < rows; i++) { const u = (i / (rows - 1)) * (n - 1), j = Math.min(n - 2, u | 0), t = u - j, q = [N[Math.max(0, j - 1)], N[j], N[j + 1], N[Math.min(n - 1, j + 2)]]; const p = [cr(q[0].x, q[1].x, q[2].x, q[3].x, t), cr(q[0].y, q[1].y, q[2].y, q[3].y, t), cr(q[0].z, q[1].z, q[2].z, q[3].z, t)]; if (i) push(p, o.B, CFG.gap * 0.8 * k, o.back); C.push(p); }
  for (let i = 0; i < rows; i++) {
    const A = C[Math.max(0, i - 1)], B = C[Math.min(rows - 1, i + 1)], c = C[i]; let dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2]; const dl = Math.hypot(dx, dy, dz) || 1; dx /= dl; dy /= dl; dz /= dl;
    let [ax, ay, az] = o.right; const dd = ax * dx + ay * dy + az * dz; ax -= dx * dd; ay -= dy * dd; az -= dz * dd; const al = Math.hypot(ax, ay, az) || 1; ax /= al; ay /= al; az /= al;
    const nx = dy * az - dz * ay, ny = dz * ax - dx * az, nz = dx * ay - dy * ax, t = i / (rows - 1), f = Math.sin(o.time * 6 + t * 6.3) * 0.45 * t, cf = Math.cos(f), sf = Math.sin(f); ax = ax * cf + nx * sf; ay = ay * cf + ny * sf; az = az * cf + nz * sf;
    const w = (CFG.knot + (CFG.w0 + (CFG.w1 - CFG.w0) * t - CFG.knot) * Math.min(1, t / 0.16)) * k, last = i === rows - 1, ex = last ? 0.035 * k : 0, cx = last ? -0.075 * k : 0;
    for (let j = 0; j < 3; j++) { const s = (j - 1) * w, e = j === 1 ? cx : ex, q = at + (i * 3 + j) * 3; v[0] = c[0] + ax * s + dx * e; v[1] = c[1] + ay * s + dy * e; v[2] = c[2] + az * s + dz * e; if (i) push(v, o.B, CFG.skin * k, o.back); P[q] = v[0]; P[q + 1] = v[1]; P[q + 2] = v[2]; }
  }
}
/* pañuelo del cuello: NECK.rows filas × NECK.cols columnas, en reposo [x, y, z, cuánto sigue al cuello] */
const RING = []; NECK.rows.forEach(([r, h, w], j) => { for (let i = 0; i < NECK.cols; i++) { const a = (i / NECK.cols) * 6.28319, wob = Math.sin(a * 3 + j * 1.7) * 0.0022; RING.push([0.002 + Math.sin(a) * (NECK.x + r + wob), NECK.y - NECK.tilt * Math.cos(a) + h + Math.sin(a * 2 + j) * 0.0018, NECK.zc + Math.cos(a) * (NECK.z + r + wob), w]); } });
export function collar(M, o, P, at = 0) { for (let i = 0; i < RING.length; i++) { const [x, y, z, w] = RING[i], p = put(M, o, 3, x, y, z, 1 - w, zero(p0)); put(M, o, 4, x, y, z, w, p); const q = at + i * 3; P[q] = p[0]; P[q + 1] = p[1]; P[q + 2] = p[2]; } }
/* caras: la cinta (rows filas de 3) y, detrás, el pañuelo */
export function faces(rows) {
  const I = [], n = NECK.cols, b0 = rows * 3; for (let i = 0; i < rows - 1; i++) { const a = i * 3, b = a + 3; I.push(a, a + 1, b, a + 1, b + 1, b, a + 1, a + 2, b + 1, a + 2, b + 2, b + 1); }
  for (let j = 0; j + 1 < NECK.rows.length; j++) for (let i = 0; i < n; i++) { const a = b0 + j * n + i, b = b0 + j * n + ((i + 1) % n), c = a + n, d = b + n; I.push(a, b, c, b, d, c); }
  return I;
}
export const count = (rows) => rows * 3 + NECK.cols * NECK.rows.length;

if (typeof window !== 'undefined') window.SRSCARF = { CAPS, CFG, NECK, W, body, near, list, scaleOf, push, root, drape, ribbon, collar, faces, count };
