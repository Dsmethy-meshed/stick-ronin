/* Siluetas de las armas del suelo: aplasta cada modelo por su cara ancha, saca el contorno y lo guarda en src/engine/siluetas.js.
   Si cambia un modelo de src/engine/armas.js o kanabo.js: `node tools/armas/siluetas.mjs` y después `npm run build:engine`. */
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import * as THREE from 'three';
import { IDS, parts } from '../../src/engine/armas.js';
import { parts as club } from '../../src/engine/kanabo.js';

const LEN = 1.15, TILT = 0.62, Q = 0.004, FAT = 0.011, EPS = 0.006; /* largo parecido, inclinación, tamaño del punto, cuánto engorda (las hojas finas se pierden de lejos) y cuánto se simplifica */
const PAIR = { nito: 0, kama: 0.1, tekko: 0.3, kudaki: 0.3 }; /* las dobles, una espejo de la otra: cuánto se separa cada una del centro */
const LONG = { odachi: 1.3, naginata: 1.3, kama: 0.85, yumi: 1.15 }, WIDE = { katana: 1.35, ryusui: 1.35, nito: 1.35, odachi: 1.7, naginata: 2.3, tanegashima: 1.35, yumi: 1.9 }; /* exageradas para que de lejos no sean un palito */
const bar = (a, b, w) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), x = (-(b[1] - a[1]) / l) * w, y = ((b[0] - a[0]) / l) * w, [A, B, C, D] = [[a[0] + x, a[1] + y], [a[0] - x, a[1] - y], [b[0] - x, b[1] - y], [b[0] + x, b[1] + y]]; return [A, B, C, A, C, D]; };

/* centrada, a un largo parecido (los puños crecen, las lanzas encogen) y con la cara ancha hacia x */
function flat(id) {
  if (id === 'ofuda') return [-0.42, 0, 0.42].flatMap((a) => bar([Math.sin(a) * 0.2, Math.cos(a) * 0.2 - 0.4], [Math.sin(a) * 0.72, Math.cos(a) * 0.72 - 0.4], 0.085)); /* tres talismanes en abanico, sueltos: juntos parecían un trapo */
  const P = id === 'maza' ? Object.values(club()).filter(Array.isArray).flat() : [...parts(id).metal, ...parts(id).body].flatMap((t) => t.p);
  const lo = [9, 9, 9], hi = [-9, -9, -9]; for (const v of P) for (let j = 0; j < 3; j++) { lo[j] = Math.min(lo[j], v[j]); hi[j] = Math.max(hi[j], v[j]); }
  const k = Math.min(2.5, Math.max(0.5, LEN / (hi[1] - lo[1]))), j = hi[2] - lo[2] > hi[0] - lo[0] ? 2 : 0;
  const s = k * (LONG[id] || 1), F = P.map((v) => [(v[j] - (lo[j] + hi[j]) / 2) * s * (WIDE[id] || 1), (v[1] - (lo[1] + hi[1]) / 2) * s]);
  if (id === 'yumi') { const t = F.reduce((a, b) => (b[1] > a[1] ? b : a)), u = F.reduce((a, b) => (b[1] < a[1] ? b : a)); F.push(...bar(t, u, 0.002)); } /* la cuerda: sin ella el arco es una vara */
  return F;
}
function placed(id) {
  const P = flat(id), out = [];
  for (const s of id in PAIR ? [1, -1] : [1]) { const c = Math.cos(TILT * s), n = Math.sin(TILT * s), o = (PAIR[id] || 0) * s; for (const [x, y] of P) out.push([s * x * c + y * n + o, -s * x * n + y * c]); }
  return out;
}
/* mancha de puntos: cada triángulo relleno, y engordada */
function stain(P) {
  const N = Math.ceil(2 / Q), g = new Uint8Array(N * N), h = N / 2;
  for (let i = 0; i < P.length; i += 3) {
    const T = [P[i], P[i + 1], P[i + 2]].map(([x, y]) => [x / Q + h, y / Q + h]), x0 = Math.floor(Math.min(...T.map((p) => p[0]))), x1 = Math.ceil(Math.max(...T.map((p) => p[0]))), y0 = Math.floor(Math.min(...T.map((p) => p[1]))), y1 = Math.ceil(Math.max(...T.map((p) => p[1])));
    const e = (a, b, x, y) => (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const a = e(T[0], T[1], x, y), b = e(T[1], T[2], x, y), c = e(T[2], T[0], x, y); if ((a >= 0 && b >= 0 && c >= 0) || (a <= 0 && b <= 0 && c <= 0)) g[y * N + x] = 1; }
  }
  const r = Math.ceil(FAT / Q), o = new Uint8Array(N * N);
  for (let y = r; y < N - r; y++) for (let x = r; x < N - r; x++) if (g[y * N + x]) for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) if (u * u + v * v <= (FAT / Q) ** 2) o[(y + v) * N + x + u] = 1;
  return { g: o, N, h };
}
/* contornos: los de fuera giran a la izquierda y los agujeros a la derecha */
function loops({ g, N, h }) {
  const at = (x, y) => g[y * N + x], E = new Map(), add = (a, b) => { const k = a.join(); if (!E.has(k)) E.set(k, []); E.get(k).push(b); };
  for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) if (at(x, y)) { if (!at(x, y - 1)) add([x, y], [x + 1, y]); if (!at(x + 1, y)) add([x + 1, y], [x + 1, y + 1]); if (!at(x, y + 1)) add([x + 1, y + 1], [x, y + 1]); if (!at(x - 1, y)) add([x, y + 1], [x, y]); }
  const L = []; while (E.size) { const s = E.keys().next().value; let p = s.split(',').map(Number); const l = []; for (;;) { const k = p.join(), n = E.get(k); if (!n) break; l.push([(p[0] - h) * Q, (p[1] - h) * Q]); p = n.pop(); if (!n.length) E.delete(k); } L.push(l); }
  return L;
}
function thin(l) { /* Douglas-Peucker, partiendo por los dos puntos más lejanos */
  let b = 0, d = 0; l.forEach((p, i) => { const q = Math.hypot(p[0] - l[0][0], p[1] - l[0][1]); if (q > d) { d = q; b = i; } });
  const cut = (P) => { const a = P[0], z = P[P.length - 1], L = Math.hypot(z[0] - a[0], z[1] - a[1]) || 1; let m = 0, k = 0; for (let i = 1; i < P.length - 1; i++) { const q = Math.abs((z[0] - a[0]) * (P[i][1] - a[1]) - (z[1] - a[1]) * (P[i][0] - a[0])) / L; if (q > m) { m = q; k = i; } } return m > EPS ? [...cut(P.slice(0, k + 1)).slice(0, -1), ...cut(P.slice(k))] : [a, z]; };
  return [...cut(l.slice(0, b + 1)).slice(0, -1), ...cut([...l.slice(b), l[0]]).slice(0, -1)];
}
const area = (l) => l.reduce((s, p, i) => { const q = l[(i + 1) % l.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2, V = (l) => l.map((p) => new THREE.Vector2(...p));
const inside = (p, l) => { let c = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) if (l[i][1] > p[1] !== l[j][1] > p[1] && p[0] < ((l[j][0] - l[i][0]) * (p[1] - l[i][1])) / (l[j][1] - l[i][1]) + l[i][0]) c = !c; return c; };
export function build() {
  const out = {};
  for (const id of ['maza', ...IDS]) {
    const L = loops(stain(placed(id))).filter((l) => Math.abs(area(l)) > 4e-4).map(thin).filter((l) => l.length > 2), P = [], I = [];
    for (const o of L.filter((l) => area(l) > 0)) { const H = L.filter((l) => area(l) < 0 && inside(l[0], o)), n = P.length; for (const f of THREE.ShapeUtils.triangulateShape(V(o), H.map(V))) I.push(...f.map((i) => i + n)); P.push(...o, ...H.flat()); }
    out[id] = [P.flat().map((v) => Math.round(v * 1000)).join(' '), I.join(' ')]; /* en texto: ocupa la mitad */
  }
  return out;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const out = build();
  fs.writeFileSync(new URL('../../src/engine/siluetas.js', import.meta.url), `/* Generado por tools/armas/siluetas.mjs. No editar a mano. Por arma: [puntos x, y en milímetros, triángulos] */\nexport const SIL = {\n${Object.entries(out).map(([k, v]) => `  ${k}: ${JSON.stringify(v)},`).join('\n')}\n};\n`);
  console.log(Object.entries(out).map(([k, v]) => `${k} ${v[1].length / 3}`).join(' · '));
}
