/* Kanabō del rōnin (27 dic 2026, lámina de Daniel): porra de hierro de ocho caras con remaches, aros, mango trenzado y anilla. Lo usan el juego y el editor.
   Mide lo mismo que el anterior (la mano en el 0, la punta en 1,19): solo cambia el dibujo. Tres piezas (hierro, remaches, mango) y su contorno de tinta. */
export const LEN = 1.19;
/* perfil del hierro: [altura, radio]. El aro de abajo, la porra que se ensancha y la cabeza con el canto matado */
export const CLUB = [[0.27, 0.03], [0.28, 0.058], [0.325, 0.058], [0.335, 0.05], [0.4, 0.06], [1.08, 0.108], [1.15, 0.1], [LEN, 0.062], [LEN, 0]];
const N = 8, TAU = Math.PI * 2, off = Math.PI / N;
/* radio de la porra a una altura (en la cara, no en la arista) */
const rad = (y) => { for (let i = 1; i < CLUB.length; i++) if (y <= CLUB[i][0]) { const [a, b] = [CLUB[i - 1], CLUB[i]]; return a[1] + ((b[1] - a[1]) * (y - a[0])) / (b[0] - a[0] || 1); } return 0; };
/* torno de n caras; twist gira cada anillo (para el trenzado) */
function lathe(out, prof, n = N, o = off) { const at = ([y, r], i) => [Math.sin((i / n) * TAU + o) * r, y, Math.cos((i / n) * TAU + o) * r]; for (let j = 1; j < prof.length; j++) for (let i = 0; i < n; i++) { const a = at(prof[j - 1], i), b = at(prof[j - 1], i + 1), c = at(prof[j], i + 1), d = at(prof[j], i); if (prof[j - 1][1]) out.push(a, b, c); if (prof[j][1]) out.push(a, c, d); else if (prof[j - 1][1]) continue; } return out; }
/* remache: pirámide achatada que sale de la cara */
function stud(out, a, y, s, h) { const r = rad(y) * Math.cos(off) - 0.004, d = [Math.sin(a), 0, Math.cos(a)], t = [d[2], 0, -d[0]], p = (u, v, k) => [d[0] * (r + k) + t[0] * u, y + v, d[2] * (r + k) + t[2] * u], q = s * 0.42, B = [p(-s, -s, 0), p(s, -s, 0), p(s, s, 0), p(-s, s, 0)], T = [p(-q, -q, h), p(q, -q, h), p(q, q, h), p(-q, q, h)]; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; out.push(B[i], B[j], T[j], B[i], T[j], T[i]); } out.push(T[0], T[1], T[2], T[0], T[2], T[3]); }
/* anilla del pomo: un toro de caras planas, de pie */
function torus(out, y, R, r, n = 10, m = 4) { const at = (i, j) => { const a = (i / n) * TAU, b = (j / m) * TAU, q = R + Math.cos(b) * r; return [Math.sin(a) * q, y + Math.cos(a) * q, Math.sin(b) * r]; }; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1); out.push(a, c, b, a, d, c); } }
/** Las listas de triángulos, sin three: { iron, studs, grip, hull } */
export function parts() {
  const iron = lathe([], CLUB), studs = [], grip = [];
  lathe(iron, [[-0.2, 0], [-0.2, 0.034], [-0.165, 0.04], [-0.15, 0.03]]); torus(iron, -0.25, 0.042, 0.012);
  /* seis filas al tresbolillo, más grandes hacia la punta */
  for (let k = 0; k < 6; k++) { const y = 0.47 + k * 0.115, s = 0.019 + k * 0.0022; for (let i = 0; i < 4; i++) stud(studs, ((i + (k % 2 ? 0.5 : 0)) / 4) * TAU, y, s, 0.036 + k * 0.002); }
  /* aro claro en el cuello y otro en la cabeza */
  for (const [y, r] of [[0.302, 0.064], [1.105, 0.112]]) lathe(studs, [[y - 0.014, r - 0.012], [y - 0.01, r], [y + 0.01, r], [y + 0.014, r - 0.012]]);
  /* mango: vueltas de cordón, cada una un anillo hinchado */
  const pr = [], n = 9, y0 = -0.155, y1 = 0.275; for (let i = 0; i < n; i++) { const a = y0 + ((y1 - y0) * i) / n, h = (y1 - y0) / n; pr.push([a, 0.024], [a + h * 0.28, 0.034], [a + h * 0.72, 0.034]); } pr.push([y1, 0.024]); lathe(grip, pr, 6);
  const hull = lathe([], [[-0.21, 0], ...[[-0.21, 0.045], [-0.15, 0.045], [0.26, 0.046]], ...CLUB.slice(1, -1).map(([y, r], i, L) => [y + (i === L.length - 1 ? 0.014 : i ? 0 : -0.012), r + 0.014]), [LEN + 0.014, 0]]);
  return { iron, studs, grip, hull };
}
/** El grupo listo para la mano. userData.hull: contorno de tinta · userData.glow: brillo al cargar · userData.blood: sangre en la cabeza */
export function kanabo(THREE, glow = 0x0c0b10) { /* glow: luz propia del hierro; el editor la sube porque su fondo es negro */
  const g = new THREE.Group(), P = parts(), geo = (L, k = 1, dy = 0) => { const a = new Float32Array(L.length * 3); L.forEach((p, i) => a.set([p[0] * k, p[1] + dy, p[2] * k], i * 3)); const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(a, 3)); q.computeVertexNormals(); return q; };
  const add = (L, m, k) => { const o = new THREE.Mesh(geo(L, k), m); g.add(o); return o; }, basic = (o) => new THREE.MeshBasicMaterial(o);
  add(P.iron, new THREE.MeshStandardMaterial({ color: 0x3f3c48, metalness: 0.25, roughness: 0.6, emissive: glow })).castShadow = true;
  add(P.studs, new THREE.MeshLambertMaterial({ color: 0xd6d2cc }));
  add(P.grip, new THREE.MeshLambertMaterial({ color: 0x9c2b22 })).castShadow = true;
  g.userData.hull = add(P.hull, basic({ color: 0x0f0d10, side: THREE.BackSide }));
  g.userData.blood = basic({ color: 0xa50d1c, transparent: true, opacity: 0 }); add(lathe([], [[0.93, 0.101], [1.08, 0.112], [1.152, 0.104], [LEN + 0.004, 0.064], [LEN + 0.004, 0]]), g.userData.blood);
  g.userData.glow = basic({ color: 0xff5a2a, transparent: true, opacity: 0, depthWrite: false }); add(lathe([], [[0.33, 0], [0.34, 0.075], [0.4, 0.085], [1.08, 0.142], [1.2, 0.125], [1.24, 0]]), g.userData.glow);
  return g;
}
if (typeof window !== 'undefined') window.SRKANABO = { LEN, CLUB, parts, kanabo };
