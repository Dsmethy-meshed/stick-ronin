/* Modelos de las armas del rōnin (27 dic 2026, Daniel: «sigue con el resto de armas»), con el estilo del kanabō: pocas caras, hierro oscuro, hueso claro, cordón rojo y contorno de tinta.
   Los usan el juego y el editor. Solo son dibujo: el largo, el agarre y la boca del cañón son los de siempre. La mano está en el 0, el arma sube por +y, el filo mira a +z (en las hoces, la hoja sale por +x).
   Cada arma son dos mallas con el color en los vértices: `metal` (la hoja, que engorda con la rareza) y `body` (todo lo demás). El contorno lo comparten todas: hullMat(THREE).visible lo apaga de una vez. */
import { kanabo } from './kanabo.js';
import { SIL } from './siluetas.js';
const C = { edge: 0xf3f4f6, flat: 0x7d818e, back: 0x3a3843, iron: 0x3f3c48, bone: 0xd6d2cc, red: 0x9c2b22, dark: 0x241f26, gold: 0xc9a24a, wood: 0x573a26, paper: 0xf3efe6, paper2: 0xddd5c6, seal: 0xc8102e };
const TAU = Math.PI * 2, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = (a) => Math.hypot(...a), nrm = (a) => { const l = len(a) || 1; return a.map((v) => v / l); };
/* ---- piezas: cada una es una lista de triángulos { p: [a, b, c], c: color }, cerrada y mirando hacia fuera ---- */
/* une anillos de puntos (todos con los mismos). col: un color, o (lado, tramo) → color */
function sweep(R, col, loop) {
  const f = typeof col === 'function' ? col : () => col, L = [], m = R[0].length, tri = (a, b, c, k) => { if (len(cross(sub(b, a), sub(c, a))) > 2e-9) L.push({ p: [a, b, c], c: k }); };
  for (let i = 0; i < R.length - (loop ? 0 : 1); i++) { const A = R[i], B = R[(i + 1) % R.length]; for (let j = 0; j < m; j++) { const j1 = (j + 1) % m, k = f(j, i); tri(A[j], A[j1], B[j1], k); tri(A[j], B[j1], B[j], k); } }
  if (!loop) for (let j = 1; j < m - 1; j++) { const a = R[0], b = R[R.length - 1]; tri(a[0], a[j + 1], a[j], f(0, 0)); tri(b[0], b[j], b[j + 1], f(0, R.length - 2)); }
  let v = 0; for (const { p: [a, b, c] } of L) { const n = cross(b, c); v += a[0] * n[0] + a[1] * n[1] + a[2] * n[2]; }
  return v < 0 ? L.map((t) => ({ p: [t.p[0], t.p[2], t.p[1]], c: t.c })) : L;
}
/* torno sobre y: perfil [altura, radio]. sx/sz lo aplastan; o: giro en vueltas de cara */
const lathe = (prof, col, n = 8, { sx = 1, sz = 1, x = 0, z = 0, o = 0.5 } = {}) => sweep(prof.map(([y, r]) => Array.from({ length: n }, (_, i) => { const a = ((i + o) / n) * TAU; return [x + Math.sin(a) * r * sx, y, z + Math.cos(a) * r * sz]; })), col);
/* tubo por un camino; r: radio, o [ancho en x, alto] por punto */
function tube(P, r, col, n = 6) {
  return sweep(P.map((p, i) => { const d = nrm(sub(P[Math.min(i + 1, P.length - 1)], P[Math.max(i - 1, 0)])), u = Math.abs(d[0]) > 0.9 ? [0, 0, 1] : [1, 0, 0], a = nrm(sub(u, d.map((v) => v * (u[0] * d[0] + u[1] * d[1] + u[2] * d[2])))), b = cross(d, a), q = Array.isArray(r) ? r[i] : r, [ra, rb] = Array.isArray(q) ? q : [q, q];
    return Array.from({ length: n }, (_, k) => { const t = ((k + 0.5) / n) * TAU; return add(add(p, a, Math.sin(t) * ra), b, Math.cos(t) * rb); }); }), col);
}
const ringY = (y, R, r, col, n = 9) => sweep(Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU; return Array.from({ length: 4 }, (_, j) => { const b = (j / 4) * TAU, q = R + Math.cos(b) * r; return [Math.sin(b) * r, y + Math.cos(a) * q, Math.sin(a) * q]; }); }), col, true);
const box = (c, s, col, f = (p) => p) => sweep([-1, 1].map((k) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => f([c[0] + (a * s[0]) / 2, c[1] + (k * s[1]) / 2, c[2] + (b * s[2]) / 2]))), col);
/* remache o rombo sobre una cara que mira a x (lado ±1) */
const gem = (x, y, h, w, k, col, z = 0) => sweep([[[x, y - h, z], [x, y, z + w], [x, y + h, z], [x, y, z - w]], Array(4).fill([x + k, y, z])], col);
/* pincho de base cuadrada */
const spike = (a, b, r, col) => tube([a, b], [r, 0], col, 4);
/* hoja: P = [centro, hacia el filo, al filo, al lomo, medio grosor]; b: hacia dónde va el grosor. Filo claro, cara oscura y lomo casi negro */
function blade(P, b = [1, 0, 0]) { const side = [C.edge, C.flat, C.back, C.flat, C.edge]; return sweep(P.map(([c, e, we, ws, t]) => { const zr = we * 0.12, at = (x, z) => add(add(c, b, x), e, z); return [at(0, we), at(t, zr), at(t * 0.6, -ws), at(-t * 0.6, -ws), at(-t, zr)]; }), (j) => side[j]); }
/* hoja de espada: de y0 a y1, ancho w, curva s (la punta se va hacia atrás) y punta en los últimos k */
function sword(y0, y1, w, s, k, t = 0.0075, n = 7, grow = 0) {
  const P = [], z = (u) => s * (0.55 * u - u * u), at = (u, a, b, th) => P.push([[0, y0 + (y1 - y0) * u, z(u)], [0, 0, 1], a, b, th]);
  for (let i = 0; i <= n; i++) { const u = (i / n) * (1 - k), q = w * (1 + grow * u * u); at(u, q * 0.55, q * 0.45, t); }
  const q = w * (1 + grow); at(1 - k * 0.45, q * 0.26, q * 0.45, t * 0.8); P.push([[0, y1, z(1) - q * 0.4], [0, 0, 1], 0, 0, 0]); return blade(P);
}
/* cordón: vueltas hinchadas de y0 a y1; cada vuelta puede llevar su color */
function wrap(y0, y1, n, r, col, o = {}) { const P = [], h = (y1 - y0) / n, f = typeof col === 'function' ? col : () => col; for (let i = 0; i < n; i++) { const a = y0 + h * i; P.push([a, r * 0.8], [a + h * 0.3, r], [a + h * 0.7, r]); } P.push([y1, r * 0.8]); return lathe(P, (j, i) => f(Math.min(n - 1, (i / 3) | 0)), o.n || 6, o); }
const band = (y, h, r, col, o) => lathe([[y - h, r - 0.004], [y - h * 0.6, r], [y + h * 0.6, r], [y + h, r - 0.004]], col, (o && o.n) || 8, o);
/* empuñadura de espada: pomo, cordón con rombos claros a los lados, guarda y collar */
function hilt({ y0, y1, n, r, cord, gemC, guard, gn = 8, pommel = C.iron }) {
  const o = { sx: 0.82, sz: 1.12 }, h = (y1 - y0) / n, B = [lathe([[y0 - 0.02, r * 0.75], [y0 - 0.012, r * 1.12], [y0 + 0.012, r * 1.12]], pommel, 6, o), wrap(y0 + 0.01, y1, n, r, cord, o)];
  for (let i = 0; i < n; i += 2) for (const s of [1, -1]) B.push(gem(s * r * 0.66, y0 + 0.01 + h * (i + 0.9), h * 0.72, r * 0.62, s * r * 0.36, gemC));
  B.push(lathe([[y1, guard - 0.008], [y1 + 0.004, guard], [y1 + 0.014, guard], [y1 + 0.018, guard - 0.008]], (j, i) => (i === 1 ? C.bone : C.iron), gn, { sz: 1.12 }), lathe([[y1 + 0.016, 0.018], [y1 + 0.05, 0.016]], C.gold, 6, { sx: 0.6, sz: 1.7 }));
  return B;
}
/* hoja de hoz: media luna en el plano xy, con el filo por dentro */
function crescent(P, w, t = 0.008) { return blade(P.map((p, i) => { const d = nrm(sub(P[Math.min(i + 1, P.length - 1)], P[Math.max(i - 1, 0)])), k = i === P.length - 1 ? 0 : w[i]; return [p, [d[1], -d[0], 0], k * 0.6, k * 0.4, k ? t : 0]; }), [0, 0, 1]); }

const DEF = {
  /* cordón rojo y rombos de hueso */
  katana: () => ({ metal: [sword(0.08, 1.06, 0.05, 0.13, 0.09)], body: hilt({ y0: -0.16, y1: 0.06, n: 7, r: 0.024, cord: C.red, gemC: C.bone, guard: 0.057 }), blood: 0.55 }),
  /* la misma hoja que la katana; cordón de hueso y rombos rojos */
  ryusui: () => ({ ...DEF.katana(), body: hilt({ y0: -0.16, y1: 0.06, n: 7, r: 0.024, cord: C.bone, gemC: C.red, guard: 0.057 }) }),
  /* las dos del nitō: cordón negro, rombos de oro y guarda cuadrada; el pomo, rojo */
  nito: () => ({ metal: [sword(0.08, 1.06, 0.044, 0.09, 0.14)], body: hilt({ y0: -0.16, y1: 0.06, n: 7, r: 0.023, cord: C.dark, gemC: C.gold, guard: 0.06, gn: 4, pommel: C.red }), blood: 0.55 }),
  /* mango larguísimo a franjas y el arranque de la hoja vendado */
  odachi: () => ({ metal: [sword(0.09, 1.655, 0.068, 0.2, 0.07, 0.009, 9)], body: [...hilt({ y0: -0.26, y1: 0.075, n: 11, r: 0.026, cord: (i) => (i % 4 === 3 ? C.dark : C.red), gemC: C.bone, guard: 0.074 }), wrap(0.13, 0.33, 5, 0.022, (i) => (i % 2 ? C.paper2 : C.paper), { sx: 0.75, sz: 1.95, z: 0.012 })], blood: 0.85 }),
  naginata: () => ({ metal: [sword(1.07, 1.615, 0.05, 0.16, 0.16, 0.009, 6, 0.55)], body: [lathe([[-0.66, 0.018], [1.03, 0.018]], C.dark, 8), lathe([[-0.695, 0.004], [-0.66, 0.021], [-0.58, 0.023], [-0.57, 0.017]], C.iron, 8), wrap(-0.16, 0.14, 7, 0.0245, C.red), wrap(0.5, 0.62, 3, 0.0235, C.red), band(-0.18, 0.012, 0.025, C.bone), band(0.16, 0.012, 0.025, C.bone), band(0.7, 0.01, 0.024, C.bone), lathe([[0.86, 0.034], [0.875, 0.036], [0.965, 0.021]], C.red, 7), band(0.975, 0.014, 0.026, C.bone), lathe([[0.98, 0.026], [1.03, 0.032], [1.04, 0.024]], C.iron, 8), lathe([[1.035, 0.036], [1.042, 0.044], [1.054, 0.044], [1.061, 0.036]], (j, i) => (i === 1 ? C.bone : C.iron), 8), lathe([[1.055, 0.019], [1.1, 0.016]], C.gold, 6, { sx: 0.65, sz: 1.6 })], blood: 1.25 }),
  /* guantelete: placas de hierro, barra de nudillos con pinchos y muñequera de cordón */
  tekko: () => ({ metal: [box([0, 0.072, 0], [0.142, 0.03, 0.08], (j) => (j % 2 ? C.edge : C.bone)), ...[-0.051, -0.017, 0.017, 0.051].map((x) => spike([x, 0.08, 0], [x, 0.132, 0], 0.021, C.edge))], body: [lathe([[-0.065, 0.058], [-0.055, 0.066], [0.0, 0.074], [0.052, 0.072], [0.068, 0.058]], C.iron, 8), wrap(-0.11, -0.055, 2, 0.064, C.red, { n: 8 }), band(-0.052, 0.009, 0.071, C.bone), ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const a = (i / 8) * TAU, d = [Math.sin(a), 0, Math.cos(a)]; return spike(add([0, 0.012, 0], d, 0.066), add([0, 0.012, 0], d, 0.084), 0.013, C.bone); })], blood: 0.05 }),
  /* puño de piedra: nudillos anchos de roca negra con brasa roja en las grietas y muñequera de hueso. Más ancho que el tekkō, igual de corto */
  kudaki: () => ({ metal: [...[-0.054, -0.018, 0.018, 0.054].map((x, i) => box([x, 0.098, i % 3 ? 0.004 : -0.004], [0.032, i % 3 ? 0.056 : 0.046, 0.1], (j) => (j % 2 ? C.flat : C.edge))), box([0, 0.062, 0], [0.168, 0.014, 0.106], C.red)], body: [lathe([[-0.068, 0.06], [-0.056, 0.07], [0.0, 0.084], [0.046, 0.086], [0.056, 0.074]], (j) => (j % 2 ? C.dark : C.iron), 8), wrap(-0.11, -0.058, 2, 0.066, C.bone, { n: 8 }), band(-0.052, 0.009, 0.076, C.red), ...[0, 2, 4, 6].map((i) => { const a = (i / 8) * TAU, d = [Math.sin(a), 0, Math.cos(a)]; return spike(add([0, 0.018, 0], d, 0.074), add([0, 0.034, 0], d, 0.106), 0.02, C.iron); })], blood: 0.05 }),
  /* una hoz larga con la anilla de la cadena */
  kusarigama: () => ({ metal: [crescent([[-0.012, 0.262, 0], [0.07, 0.274, 0], [0.15, 0.256, 0], [0.215, 0.205, 0], [0.252, 0.12, 0]], [0.036, 0.042, 0.042, 0.032])], body: [lathe([[-0.125, 0.017], [0.29, 0.019]], C.wood, 6), wrap(-0.075, 0.06, 4, 0.0245, C.red), band(-0.09, 0.012, 0.024, C.iron), band(0.075, 0.012, 0.025, C.iron), lathe([[0.215, 0.024], [0.225, 0.029], [0.285, 0.029], [0.297, 0.018]], C.iron, 6), band(0.225, 0.008, 0.032, C.bone), lathe([[-0.135, 0.016], [-0.115, 0.022], [-0.1, 0.018]], C.iron, 6), ringY(-0.147, 0.02, 0.0065, C.bone, 8)], blood: 0.18, fat: [0.3, 1], pivot: [0, 0.26, 0] }),
  /* dos hoces cortas con contrapeso de pico */
  kama: () => ({ metal: [crescent([[-0.012, 0.255, 0], [0.06, 0.282, 0], [0.135, 0.276, 0], [0.2, 0.236, 0], [0.24, 0.16, 0]], [0.04, 0.05, 0.05, 0.036]), spike([-0.015, 0.262, 0], [-0.075, 0.275, 0], 0.019, (j) => (j % 2 ? C.edge : C.flat))], body: [lathe([[-0.16, 0.016], [0.29, 0.018]], C.dark, 6), lathe([[-0.17, 0.014], [-0.163, 0.024], [-0.142, 0.024], [-0.135, 0.017]], C.bone, 6), wrap(-0.13, 0.05, 6, 0.0235, (i) => (i % 2 ? C.dark : C.red)), band(0.065, 0.01, 0.024, C.gold), lathe([[0.22, 0.021], [0.23, 0.027], [0.288, 0.027], [0.3, 0.014]], C.iron, 6), band(0.215, 0.008, 0.027, C.gold)], blood: 0.18, fat: [0.3, 1], pivot: [0, 0.26, 0] }),
  /* abanico de talismanes atados con cordón: un sol rojo y trazos, sin letras */
  ofuda: () => { const B = [], L = [[-0.3, -0.009, C.paper2], [0.27, -0.0015, C.paper2], [-0.02, 0.006, C.paper]]; for (const [a, z0, c] of L) { const s = Math.sin(a), k = Math.cos(a), f = ([x, y, z]) => [x * k + (y - 0.02) * s, 0.02 + (y - 0.02) * k, z + z0 + 0.35 * (y - 0.02) * (y - 0.02)], R = (y, h) => [[-h, y, -0.0022], [h, y, -0.0022], [h, y, 0.0022], [-h, y, 0.0022]].map(f), on = (y, w, h, q, m = 4, o = 0.5) => { const P = [-0.0034, 0.0034].map((z) => Array.from({ length: m }, (_, i) => { const t = ((i + o) / m) * TAU, r = m === 4 ? Math.SQRT2 : 1; return f([(Math.sin(t) * w * r) / 2, y + (Math.cos(t) * h * r) / 2, z]); })); B.push(sweep(P, q)); }; B.push(sweep([R(0.004, 0.036), R(0.09, 0.043), R(0.17, 0.044), R(0.244, 0.042)], c)); on(0.185, 0.05, 0.05, C.seal, 8, 0); on(0.135, 0.056, 0.009, C.dark); on(0.112, 0.036, 0.009, C.dark); on(0.085, 0.05, 0.009, C.dark); on(0.232, 0.066, 0.007, C.red); } B.push(wrap(0.018, 0.058, 2, 0.05, C.red, { n: 8, sz: 0.34 }), box([0, 0.038, 0.017], [0.02, 0.026, 0.012], C.gold)); return { metal: [], body: B, blood: 0.12 }; },
  /* mosquete: cañón de ocho caras con abrazaderas, caja de madera que cae hacia la culata, llave de latón */
  tanegashima: () => ({ metal: [lathe([[-0.095, 0.021], [-0.085, 0.026], [-0.03, 0.026], [-0.02, 0.022], [0.98, 0.019], [0.99, 0.028], [1.045, 0.03], [1.055, 0.024]], (j, i) => (i > 4 ? C.flat : j === 3 || j === 4 ? C.flat : C.back), 8)], body: [tube([[0, -0.318, 0.088], [0, -0.29, 0.086], [0, -0.17, 0.052], [0, -0.06, 0.03], [0, 0.1, 0.022], [0, 0.42, 0.02], [0, 0.7, 0.016]], [[0.026, 0.05], [0.03, 0.056], [0.027, 0.04], [0.026, 0.03], [0.027, 0.026], [0.024, 0.02], [0.014, 0.01]], (j, i) => (i ? C.wood : C.iron), 8), ...[0.3, 0.52, 0.9].map((y) => band(y, 0.012, y > 0.8 ? 0.025 : 0.034, C.gold, { z: y > 0.8 ? 0 : 0.011 })), wrap(0.12, 0.23, 4, 0.036, C.red, { z: 0.012 }), box([0.029, 0.03, 0.008], [0.01, 0.11, 0.034], C.gold), tube([[0.036, 0.0, 0.0], [0.038, -0.015, -0.035], [0.034, 0.012, -0.058], [0.02, 0.045, -0.052]], [0.007, 0.007, 0.006, 0.004], C.gold, 5), tube([[0, 0.045, 0.045], [0, 0.03, 0.072], [0, 0.036, 0.09]], [0.005, 0.005, 0.003], C.bone, 5), box([0, 1.0, -0.032], [0.008, 0.03, 0.014], C.bone)], blood: 0.75, fat: [0.3, 0.3] }),
  /* arco lacado en negro con ataduras rojas; las puntas, donde nace la cuerda (SRBOW.CFG.tip) */
  yumi: () => { const B = [wrap(-0.075, 0.075, 5, 0.0245, C.red), band(-0.083, 0.011, 0.026, C.bone), band(0.083, 0.011, 0.026, C.bone)]; for (const s of [1, -1]) { const Z = [[0.06, 0], [0.24, 0.004], [0.42, -0.012], [0.6, -0.046], [0.74, -0.082], [0.83, -0.1]], at = (y) => { let i = 1; while (i < Z.length - 1 && Z[i][0] < y) i++; const [a, b] = [Z[i - 1], Z[i]]; return [0, s * y, a[1] + ((b[1] - a[1]) * (y - a[0])) / (b[0] - a[0])]; }; B.push(tube(Z.map(([y]) => at(y)), [[0.018, 0.015], [0.019, 0.014], [0.018, 0.0125], [0.016, 0.011], [0.013, 0.0095], [0.011, 0.009]], C.dark, 6)); for (const [y, r] of [[0.2, 0.0235], [0.38, 0.0225], [0.56, 0.0205], [0.71, 0.018]]) B.push(tube([at(y - 0.022), at(y + 0.022)], [[r, r * 0.86], [r, r * 0.86]], C.red, 6)); B.push(tube([at(0.815), [0, s * 0.858, -0.107], [0, s * 0.886, -0.102]], [[0.0135, 0.0115], [0.012, 0.011], [0.005, 0.005]], C.bone, 6)); } return { metal: [], body: B, blood: 0.35, bloodTop: 0.6, str: true }; },
  /* kunai */
  shuriken: () => ({ metal: [sweep([[0.045, 0.007, 0.012], [0.095, 0.0085, 0.031], [0.17, 0.007, 0.02], [0.25, 0, 0]].map(([y, a, b]) => [[0, y, b], [a, y, 0], [0, y, -b], [-a, y, 0]]), (j) => (j === 0 || j === 3 ? C.edge : C.flat))], body: [wrap(-0.075, 0.045, 5, 0.0145, C.red), band(0.045, 0.01, 0.0185, C.bone, { n: 6 }), band(-0.082, 0.008, 0.0165, C.iron, { n: 6 }), ringY(-0.107, 0.018, 0.0065, C.iron, 8)], blood: 0.15 }),
};
export const IDS = Object.keys(DEF);
export const pieces = (id) => { const d = DEF[id](); return [...d.metal, ...d.body]; };
export const parts = (id) => { const d = DEF[id](); return { ...d, metal: d.metal.flat(), body: d.body.flat() }; };
/* infla una lista de triángulos: cada punto se aparta k por la media de sus caras (contorno y sangre) */
function puff(L, k) { const N = new Map(), q = (v) => Math.round(v * 1e4) + 65536, key = (p) => (q(p[0]) * 131072 + q(p[1])) * 131072 + q(p[2]); for (const { p: [a, b, c] } of L) { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const v of [a, b, c]) { const h = key(v), n = N.get(h); if (n) { n[0] += x; n[1] += y; n[2] += z; } else N.set(h, [x, y, z]); } } for (const n of N.values()) { const l = k / (Math.hypot(n[0], n[1], n[2]) || 1); n[0] *= l; n[1] *= l; n[2] *= l; } return L.map(({ p, c }) => ({ p: p.map((v) => { const n = N.get(key(v)); return [v[0] + n[0], v[1] + n[1], v[2] + n[2]]; }), c })); }
function geom(THREE, L, o = [0, 0, 0], colors = true) { const n = L.length * 3, a = new Float32Array(n * 3), q = colors && new Float32Array(n * 3), K = new Map(); L.forEach((t, i) => { let k = K.get(t.c); if (q && !k) K.set(t.c, k = new THREE.Color(t.c)); t.p.forEach((v, j) => { const s = (i * 3 + j) * 3; a[s] = v[0] - o[0]; a[s + 1] = v[1] - o[1]; a[s + 2] = v[2] - o[2]; if (q) { q[s] = k.r; q[s + 1] = k.g; q[s + 2] = k.b; } }); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); if (q) g.setAttribute('color', new THREE.BufferAttribute(q, 3)); g.computeVertexNormals(); return g; }
let HM = null;
/** El contorno de tinta de todas las armas, también las copias del suelo y de otros jugadores: un solo material */
/* se hunde BACK metros en profundidad: perfila el arma contra el fondo, pero no pinta de negro la mano que la agarra (31 dic 2026) */
const BACK = 0.09;
export const hullMat = (THREE) => { if (HM) return HM; HM = new THREE.MeshBasicMaterial({ color: 0x0f0d10, side: THREE.BackSide });
  HM.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>\n{vec4 q=projectionMatrix*vec4(mvPosition.xy,mvPosition.z-${BACK},1.);gl_Position.z=q.z/q.w*gl_Position.w;}`); };
  HM.customProgramCacheKey = () => 'armaOut'; return HM; };
/** El grupo listo para la mano. glow: luz propia (el editor la sube porque su fondo es negro). userData: blood, saya (katana), str (yumi), hull y glow (kanabō); no se copian al clonar */
export function make(THREE, id, { glow = 0 } = {}) {
  const keep = (g, k, v) => Object.defineProperty(g.userData, k, { value: v, enumerable: false, configurable: true, writable: true });
  if (id === 'maza') { const g = kanabo(THREE, glow || undefined), u = { ...g.userData }; g.userData = {}; for (const k in u) keep(g, k, u[k]); u.hull.material = hullMat(THREE); return g; }
  const g = new THREE.Group(), D = parts(id), o = D.pivot || [0, 0, 0], hm = hullMat(THREE), mesh = (L, m, at, c) => { const q = new THREE.Mesh(geom(THREE, L, at, c), m); return q; };
  const bm = new THREE.MeshBasicMaterial({ color: 0xa50d1c, transparent: true, opacity: 0 }), part = (L, m, at) => { const q = mesh(L, m, at, true); q.castShadow = true; q.position.set(...at); q.add(mesh(puff(L, id === 'ofuda' ? 0.007 : 0.0105), hm, at, false)); g.add(q); return q; };
  let M = null; if (D.metal.length) { M = part(D.metal, new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true, emissive: glow || 0x101014 }), o); M.userData.metal = 1; /* la hoja: engorda y brilla con la rareza y el afilado (wpLook) */ if (D.fat) M.userData.fat = D.fat; }
  const B = part(D.body, new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true, emissive: glow }), [0, 0, 0]);
  const wet = puff(M ? D.metal : D.body, 0.0025).filter((t) => t.p.every((p) => p[1] >= D.blood && p[1] <= (D.bloodTop || 9))); (M || B).add(mesh(wet, bm, M ? o : [0, 0, 0], false)); keep(g, 'blood', bm);
  if (id === 'katana') { /* vaina: solo mientras carga el desenvaine */ const s = mesh([...lathe([[0.085, 0.024], [0.1, 0.027], [0.6, 0.026], [1.05, 0.022], [1.085, 0.012]], (j, i) => (i ? C.dark : C.gold), 8, { sx: 0.75, sz: 1.5 }), ...wrap(0.17, 0.27, 4, 0.031, C.red, { sx: 0.75, sz: 1.45 }), ...band(0.29, 0.012, 0.031, C.bone, { sx: 0.75, sz: 1.45 })], new THREE.MeshLambertMaterial({ vertexColors: true, emissive: glow }), [0, 0, 0], true); s.castShadow = true; s.visible = false; g.add(s); keep(g, 'saya', s); }
  if (D.str) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.004, 1.77, 0.004), new THREE.MeshLambertMaterial({ color: 0xeeeeee, emissive: glow })); s.position.z = -0.108; g.add(s); keep(g, 'str', s); }
  return g;
}
/* ---- lo que se lanza ---- */
const SHOT = {
  /* estrella de cuatro puntas, de radio 1, tumbada; el centro, rojo */
  shur: () => { const n = 4, R = [], h = 0.085, at = (r, a, y) => [Math.sin(a) * r, y, Math.cos(a) * r], L = [], T = []; for (let i = 0; i < n * 2; i++) R.push(at(i % 2 ? 0.34 : 1, (i / (n * 2)) * TAU, 0)); for (const s of [1, -1]) for (let i = 0; i < n * 2; i++) { const a = R[i], b = R[(i + 1) % (n * 2)], c = [0, s * h, 0]; T.push({ p: s > 0 ? [a, b, c] : [b, a, c], c: i % 2 ? C.flat : C.edge }); } L.push(...T, ...lathe([[-0.095, 0.17], [0.095, 0.17]], C.seal, 6)); return L; },
  /* de la punta (0) hacia atrás (−1) */
  kunai: () => [...sweep([[-0.5, 0.05, 0.06], [-0.36, 0.045, 0.13], [0, 0, 0]].map(([y, a, b]) => [[0, y, b], [a, y, 0], [0, y, -b], [-a, y, 0]]), (j) => (j % 3 ? C.flat : C.edge)), ...wrap(-0.86, -0.5, 3, 0.055, C.red), ...ringY(-0.93, 0.055, 0.022, C.iron, 6)],
  arrow: () => [...lathe([[-0.98, 0.014], [-0.1, 0.014]], C.wood, 4), ...sweep([[-0.15, 0.012, 0.012], [-0.11, 0.016, 0.036], [0, 0, 0]].map(([y, a, b]) => [[0, y, b], [a, y, 0], [0, y, -b], [-a, y, 0]]), C.edge), ...band(-0.17, 0.018, 0.02, C.red, { n: 4 }), ...[0, 1, 2].flatMap((i) => { const a = (i / 3) * TAU, s = Math.sin(a), k = Math.cos(a), q = (r, y, t) => [s * r + k * t, y, k * r - s * t]; return sweep([-0.004, 0.004].map((t) => [q(0.008, -0.78, t), q(0.055, -0.86, t), q(0.055, -1, t), q(0.008, -0.94, t)]), i ? C.paper : C.red); })],
  /* puño de piedra del Kudaki: nudillos hacia +y, palma a +z y pulgar a +x; mide unas 2 unidades. Los vértices van algo movidos para que parezca roca */
  puno: () => { const j = (L) => L.map((t) => ({ c: t.c, p: t.p.map((p) => p.map((v, i) => v + 0.045 * Math.sin(p[0] * 9.1 + p[1] * 14.7 + p[2] * 11.3 + i * 2.4))) })), rock = (a, b, c) => (k, i) => [a, b, c][(k * 2 + i) % 3];
    return [j(tube([[0, -0.85, 0.02], [0, -0.5, 0], [0, 0.05, -0.04], [0, 0.42, -0.06]], [[0.5, 0.42], [0.74, 0.54], [0.84, 0.56], [0.76, 0.42]], rock(C.iron, C.back, C.iron), 8)),
      ...[-0.6, -0.2, 0.2, 0.6].flatMap((x, i) => { const h = [0.72, 0.86, 0.9, 0.78][i], r = [0.2, 0.225, 0.225, 0.21][i], X = x * 1.02; return [j(tube([[X, 0.1, -0.44], [X, h - 0.16, -0.4], [X, h, 0.02], [X, h - 0.2, 0.46], [X * 0.96, 0.12, 0.56], [X * 0.92, -0.02, 0.36]], [r * 0.9, r * 1.08, r * 1.12, r * 1.05, r, r * 0.8], rock(C.bone, C.flat, C.flat), 6))]; }),
      j(tube([[0.7, -0.5, 0.2], [0.92, -0.12, 0.44], [0.78, 0.26, 0.72], [0.36, 0.38, 0.84], [0.02, 0.34, 0.82]], [0.2, 0.24, 0.22, 0.2, 0.15], rock(C.flat, C.bone, C.flat), 6)),
      box([0, 0.36, 0.02], [1.3, 0.34, 0.66], C.seal), j(lathe([[-1.32, 0.3], [-1.16, 0.47], [-0.72, 0.56]], rock(C.back, C.iron, C.flat), 7)), band(-0.84, 0.055, 0.6, C.seal, { n: 8 })].flat(); },
  /* hoz girando: tumbada, de radio 1 */
  kama: () => { const f = ([x, y, z]) => [(x - 0.08) * 4.1, z * 4.1, -(y - 0.1) * 4.1]; return [...DEF.kama().metal, lathe([[-0.16, 0.017], [0.29, 0.019]], C.dark, 5), lathe([[-0.12, 0.025], [0.05, 0.025]], C.red, 5)].flatMap((P) => P.map((t) => ({ p: t.p.map(f), c: t.c }))); },
};
export const shot = (k) => SHOT[k]();
/* una malla repetida por tipo, con su contorno: D = { tipo: [triángulos, grosor del contorno] }. tint: el color de cada una va al contorno en vez de al cuerpo */
function bank(THREE, scene, D, cap, mat, hull) {
  const S = {}, w = new THREE.Color(1, 1, 1); let cold = 1;
  for (const k in D) { const [L, t] = D[k], a = new THREE.InstancedMesh(geom(THREE, L), mat, cap), b = new THREE.InstancedMesh(geom(THREE, puff(L, t), [0, 0, 0], false), hull, cap); a.setColorAt(0, w); b.instanceMatrix = a.instanceMatrix; for (const q of [a, b]) { q.frustumCulled = false; q.count = 0; q.visible = false; scene.add(q); } S[k] = { a, b, n: 0 }; }
  return { mat, hull, now: S, begin() { for (const k in S) S[k].n = 0; },
    add(k, m, col) { const q = S[k]; if (!q || q.n >= cap) return false; q.a.setMatrixAt(q.n, m); q.a.setColorAt(q.n, col || w); q.n++; return true; },
    end() { for (const k in S) { const { a, b } = S[k], n = S[k].n || cold; /* la primera vez se dibuja una vacía: así estrenarla no da un tirón */ a.count = b.count = n; a.visible = b.visible = n > 0; if (n) { a.instanceMatrix.needsUpdate = true; a.instanceColor.needsUpdate = true; } } cold = 0; } };
}
/** Los proyectiles. put(tipo, sitio, giro o [dirección], tamaño, color que multiplica) */
export function shots(THREE, scene, cap = 96) {
  const m = new THREE.Matrix4(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), D = {}; for (const k in SHOT) D[k] = [SHOT[k](), k === 'shur' || k === 'kama' ? 0.07 : k === 'puno' ? 0.045 : 0.016];
  const B = bank(THREE, scene, D, cap, new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x101014 }), hullMat(THREE));
  B.put = (k, p, dir, s, col, thick = s) => { if (typeof dir === 'number') m.makeRotationY(dir); else { Y.set(dir[0], dir[1], dir[2]).normalize(); X.set(Y.z, 0, -Y.x); if (X.lengthSq() < 1e-6) X.set(1, 0, 0); X.normalize(); Z.crossVectors(X, Y); m.makeBasis(X, Y, Z); } X.set(thick, s, thick); m.scale(X); m.setPosition(p[0], p[1], p[2]); return B.add(k, m, col); };
  return B;
}
/* ---- las armas del suelo ---- */
/** Solo la silueta (siluetas.js), plana y del color de la rareza, de cara a la cámara, con un haz de luz fino. Todas en una malla: 2 llamadas de dibujo, haya las armas que haya. put(id, sitio, ojo de la cámara, vaivén, color, altura del suelo, color del haz).
    mat y beam van en los `fx` de SUMIE y de la noche: si no, sus filtros apagan la rareza */
export function floor(THREE, scene, cap = 28) {
  const S = {}, w = new THREE.Color(1, 1, 1), m = new THREE.Matrix4(), r = new THREE.Matrix4(), mat = new THREE.MeshBasicMaterial({ transparent: true, vertexColors: true }), beam = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.3, depthWrite: false }); /* de una cara: con dos y transparentes, three dibuja dos veces y rehace el material en cada fotograma (costaba hasta 7 fps) */
  for (const id in SIL) { const [P, I] = SIL[id].map((t) => t.split(' ').map(Number)), p = P.map((v) => v / 1000); S[id] = [p, I]; }
  const V = Math.max(...Object.values(S).map((s) => s[0].length / 2)) * cap, T = Math.max(...Object.values(S).map((s) => s[1].length)) * cap, G = new THREE.BufferGeometry(), pos = new Float32Array(V * 3), co = new Float32Array(V * 3), ix = new Uint16Array(T); let nv = 0, ni = 0;
  for (const [k, a] of [['position', pos], ['color', co]]) G.setAttribute(k, new THREE.BufferAttribute(a, 3).setUsage(THREE.DynamicDrawUsage)); G.setIndex(new THREE.BufferAttribute(ix, 1).setUsage(THREE.DynamicDrawUsage));
  const sil = new THREE.Mesh(G, mat); sil.frustumCulled = false; sil.visible = false; scene.add(sil);
  const send = (a, n) => { a.clearUpdateRanges(); a.addUpdateRange(0, n); a.needsUpdate = true; };
  const g = new THREE.CylinderGeometry(0.03, 0.13, 2.6, 8, 1, true); g.translate(0, 1.3, 0); const light = new THREE.InstancedMesh(g, beam, cap); light.setColorAt(0, w); light.frustumCulled = false; light.count = 0; light.visible = false; scene.add(light);
  return { mat, beam, light, sil, ids: Object.keys(S), begin() { light.count = nv = ni = 0; },
    put(id, p, eye, sway, col, y = p[1], ray = col) {
      const a = S[id], n = light.count; if (!a || n >= cap) return false; const x = eye[0] - p[0], h = eye[1] - p[1], z = eye[2] - p[2];
      m.makeRotationY(Math.atan2(x, z)).multiply(r.makeRotationX(-Math.atan2(h, Math.hypot(x, z)))).multiply(r.makeRotationZ(sway)); const E = m.elements, [P, I] = a, v0 = nv; for (const i of I) ix[ni++] = v0 + i;
      for (let i = 0; i < P.length; i += 2, nv++) { const j = nv * 3; for (let k = 0; k < 3; k++) pos[j + k] = E[k] * P[i] + E[4 + k] * P[i + 1] + p[k]; co[j] = col.r; co[j + 1] = col.g; co[j + 2] = col.b; }
      light.setMatrixAt(n, m.makeTranslation(p[0], y, p[2])); light.setColorAt(light.count++, ray); return true; },
    end() { G.setDrawRange(0, ni); if ((light.visible = sil.visible = ni > 0)) { light.instanceMatrix.needsUpdate = true; light.instanceColor.needsUpdate = true; send(G.attributes.position, nv * 3); send(G.attributes.color, nv * 3); send(G.index, ni); } } };
}
/* vuelo del puño de piedra del Kudaki, el mismo en el juego y en el editor. k = carga 0-1 · hand/big = tamaño en la mano y volando (1 = 2 m de largo) · D = metros hasta reventar.
   fistAt(t, k, D) → d recorrido, s tamaño, end = ya revienta. Sale rápido y llega frenado, para que se vea venir el estallido */
export const PUNO = { hand: 0.46, big: 1.1, D: 9, D0: 5, T: 0.068, held: (k) => 0.1 + 0.36 * k };
export function fistAt(t, k, D = k >= 0.95 ? PUNO.D : PUNO.D0) {
  const q = Math.min(1, t / (D * PUNO.T)), g = Math.min(1, t / 0.2), a = PUNO.held(k), b = PUNO.big * (0.62 + 0.38 * k);
  return { d: D * q * (1.3 - 0.3 * q), s: a + (b - a) * (1 - (1 - g) ** 3), end: q >= 1 };
}
if (typeof window !== 'undefined') window.SRARMAS = { IDS, pieces, parts, make, hullMat, shot, shots, floor, PUNO, fistAt };
