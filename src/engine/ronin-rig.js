/* Stick Rōnin 3D — esqueleto del protagonista (SRRIG): 22 huesos de Mixamo con largo fijo.
 * Lógica pura, sin globales del juego. Los datos (huesos y animaciones) vienen de models/ronin-clips.js (globalThis.RONIN).
 *
 * Espacio «modelo»: Y arriba, mira a +Z, su izquierda en +X, metros. (El local del juego, toW, lleva la X al revés.)
 * Pose = { G, h }: G[b] = giro del hueso b respecto a la pose en T, en ejes del modelo (no relativo al padre: así tronco, brazos y piernas se
 * mezclan por separado) y h = posición de la cadera.
 * solve() parte de los 12 puntos del juego (J) y, si la hay, de la pose de la animación (ref): respeta manos, pies y tronco de J y saca de ref lo
 * que los puntos no dicen (giro de pecho y cadera, clavículas, hacia dónde doblan codos y rodillas, muñecas y tobillos).
 * Diseño: 02-DOCS/wiki/ftd/ronin-esqueleto-mixamo.md */
export const HIPS = 0, SPINE = 1, SPINE1 = 2, SPINE2 = 3, NECK = 4, HEAD = 5, NB = 22;
/* clavícula, brazo, antebrazo, mano · muslo, pierna, pie, punta */
export const ARM_B = [[6, 7, 8, 9], [10, 11, 12, 13]], LEG_B = [[14, 15, 16, 17], [18, 19, 20, 21]];
const JA = [[4, 5], [6, 7]], JL = [[8, 9], [10, 11]]; /* codo y mano, rodilla y pie, en los 12 puntos */

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.hypot(a[0], a[1], a[2]);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nrm = (a) => { const l = len(a) || 1e-9; return [a[0] / l, a[1] / l, a[2] / l]; }, mix3 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
export const qmul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
export const qrot = (q, v) => { const x = q[0], y = q[1], z = q[2], w = q[3], tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]); return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx]; };
const qinv = (q) => [-q[0], -q[1], -q[2], q[3]], ID = [0, 0, 0, 1];
const qnorm = (q) => { const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1; return [q[0] / l, q[1] / l, q[2] / l, q[3] / l]; };
export const qmix = (a, b, k) => { const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -k : k, j = 1 - k; return qnorm([a[0] * j + b[0] * s, a[1] * j + b[1] * s, a[2] * j + b[2] * s, a[3] * j + b[3] * s]); };
const qaxis = (ax, t) => { const s = Math.sin(t / 2); return [ax[0] * s, ax[1] * s, ax[2] * s, Math.cos(t / 2)]; };
export const qang = (q) => 2 * Math.acos(clamp(Math.abs(q[3]), 0, 1));
const qlimit = (q, max) => { const a = qang(q); return a <= max ? q : qmix(ID, q, max / a); };
/* giro mínimo de a a b (unitarios) */
function qbetween(a, b) {
  const d = dot(a, b);
  if (d < -0.9995) { const ax = nrm(Math.abs(a[0]) < 0.8 ? cross([1, 0, 0], a) : cross([0, 1, 0], a)); return [ax[0], ax[1], ax[2], 0]; }
  const c = cross(a, b); return qnorm([c[0], c[1], c[2], 1 + d]);
}
/* giro que lleva la dirección a y su lado p a b y q (el lado se toma perpendicular) */
function qframe(a, p, b, q) {
  const r = qbetween(a, b), p1 = qrot(r, p), u = nrm(sub(p1, mul(b, dot(p1, b)))), v = nrm(sub(q, mul(b, dot(q, b))));
  return qmul(qaxis(b, Math.atan2(dot(cross(u, v), b), clamp(dot(u, v), -1, 1))), r);
}
/* giro de q alrededor del eje ax (parte de torsión) */
function twistOf(q, ax) { const d = q[0] * ax[0] + q[1] * ax[1] + q[2] * ax[2]; let a = 2 * Math.atan2(d, q[3]); if (a > Math.PI) a -= 2 * Math.PI; if (a < -Math.PI) a += 2 * Math.PI; return a; }

const get = (G, b) => { const i = b * 4; return [G[i], G[i + 1], G[i + 2], G[i + 3]]; }, put = (G, b, q) => { const i = b * 4; G[i] = q[0]; G[i + 1] = q[1]; G[i + 2] = q[2]; G[i + 3] = q[3]; };
export function newPose() { const G = new Float32Array(NB * 4); for (let b = 0; b < NB; b++) G[b * 4 + 3] = 1; return { G, h: [0, 0, 0] }; }
export function copyPose(o, a) { o.G.set(a.G); o.h[0] = a.h[0]; o.h[1] = a.h[1]; o.h[2] = a.h[2]; return o; }

/* esqueleto en metros, con los huesos en la pose en T de Mixamo, y las animaciones descomprimidas */
export function makeRig(R) {
  const K = R.K, S = R.skel, off = [], A = S.A;
  for (let b = 0; b < NB; b++) { const p = S.par[b]; off[b] = p < 0 ? [0, 0, 0] : mul(qrot(A[p], sub(S.head[b], S.head[p])), K); }
  const rig = { K, par: S.par, bones: S.bones, A, meshHead: S.head, off, top: mul(sub(S.top, S.head[HEAD]), K), grip: [0, 1].map((s) => mul(qrot(A[ARM_B[s][3]], S.grip[s]), K)),
    ankle: [0, 1].map((s) => (S.head[LEG_B[s][2]][1] - S.sole) * K), clips: {} };
  rig.legLen = len(off[LEG_B[0][1]]) + len(off[LEG_B[0][2]]); rig.hipY = (S.head[0][1] - S.sole) * K;
  const bin = typeof atob === 'function' ? atob(R.data) : Buffer.from(R.data, 'base64').toString('binary'), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  const dv = new DataView(u8.buffer), ST = NB * 6 + 6;
  /* alturas: la cadera viene en «piernas» de Mixamo contando el tobillo; se ajusta para que la planta del modelo toque el suelo igual */
  const hipSrc = R.src.rest[0][1] / R.src.leg, kH = rig.hipY / hipSrc;
  for (const n in R.clips) {
    const c = R.clips[n], G = new Float32Array(c.n * NB * 4), H = new Float32Array(c.n * 3);
    for (let f = 0; f < c.n; f++) {
      const o = c.o + f * ST;
      for (let b = 0; b < NB; b++) { const x = dv.getInt16(o + b * 6, true) / 32767, y = dv.getInt16(o + b * 6 + 2, true) / 32767, z = dv.getInt16(o + b * 6 + 4, true) / 32767, i = (f * NB + b) * 4; G[i] = x; G[i + 1] = y; G[i + 2] = z; G[i + 3] = Math.sqrt(Math.max(0, 1 - x * x - y * y - z * z)); }
      for (let k = 0; k < 3; k++) H[f * 3 + k] = dv.getInt16(o + NB * 6 + k * 2, true) / 8192 * kH;
    }
    rig.clips[n] = { n: c.n, dur: c.dur, loop: !!c.loop, G, H, adv: [c.adv[0] * rig.legLen, c.adv[1] * rig.legLen] };
    rig.clips[n].stride = Math.hypot(...rig.clips[n].adv);
  }
  /* huesos de ayuda de la malla (malla_ronin.py): dónde nace cada uno en la malla en reposo */
  if (S.help) { const at = { LeftArm0: 7, RightArm0: 11, LeftForeArm0: 8, RightForeArm0: 12, LeftUpLeg0: 14, RightUpLeg0: 18, LeftHem: 15, RightHem: 19 }; rig.help = S.help.names.map((n) => (n in at ? { n, b: at[n], head: S.head[at[n]], A: A[at[n]] } : { n, b: n === 'Hair' ? HEAD : HIPS, head: S.help[n.toLowerCase()], A: ID })); }
  return rig;
}
/* animación n en el momento u (0..1): escribe en out */
export function sample(rig, n, u, out) {
  const c = rig.clips[n]; let x = c.loop ? (((u % 1) + 1) % 1) * c.n : clamp(u, 0, 1) * (c.n - 1), i = Math.floor(x); if (i >= c.n) i = c.n - 1;
  const j = c.loop ? (i + 1) % c.n : Math.min(c.n - 1, i + 1), k = x - i, a = i * NB * 4, b = j * NB * 4, S = c.G, G = out.G;
  for (let q = 0; q < NB * 4; q += 4) lerpQ(G, q, S, a + q, S, b + q, k);
  for (let d = 0; d < 3; d++) out.h[d] = c.H[i * 3 + d] * (1 - k) + c.H[j * 3 + d] * k;
  return out;
}
function lerpQ(O, o, A, a, B, b, k) {
  const s = A[a] * B[b] + A[a + 1] * B[b + 1] + A[a + 2] * B[b + 2] + A[a + 3] * B[b + 3] < 0 ? -k : k, j = 1 - k;
  const x = A[a] * j + B[b] * s, y = A[a + 1] * j + B[b + 1] * s, z = A[a + 2] * j + B[b + 2] * s, w = A[a + 3] * j + B[b + 3] * s, l = Math.sqrt(x * x + y * y + z * z + w * w) || 1;
  O[o] = x / l; O[o + 1] = y / l; O[o + 2] = z / l; O[o + 3] = w / l;
}
/* out = a·(1−k) + b·k, solo los huesos de `from` a `to` (por defecto todos) */
export function mixPose(out, a, b, k, from = 0, to = NB) {
  for (let q = from * 4; q < to * 4; q += 4) lerpQ(out.G, q, a.G, q, b.G, q, k);
  if (from === 0) for (let d = 0; d < 3; d++) out.h[d] = a.h[d] * (1 - k) + b.h[d] * k;
  return out;
}
/* posición de cada hueso de una pose */
/* la misma pose en el espejo (izquierda por derecha): los giros son respecto a la pose en T, que es simétrica */
const TWIN = [0, 1, 2, 3, 4, 5, 10, 11, 12, 13, 6, 7, 8, 9, 18, 19, 20, 21, 14, 15, 16, 17];
export function mirror(a) {
  const G = a.G.slice(); for (let b = 0; b < NB; b++) { const i = b * 4, j = TWIN[b] * 4; a.G[i] = G[j]; a.G[i + 1] = -G[j + 1]; a.G[i + 2] = -G[j + 2]; a.G[i + 3] = G[j + 3]; }
  a.h[0] = -a.h[0]; return a;
}
export function fk(rig, pose, P) { P = P || []; for (let b = 0; b < NB; b++) { const p = rig.par[b]; P[b] = p < 0 ? [pose.h[0], pose.h[1], pose.h[2]] : add(P[p], qrot(get(pose.G, p), rig.off[b])); } return P; }
/* los 12 puntos del juego (en espacio modelo): manos = centro del puño, pies = planta bajo el tobillo */
export function joints(rig, pose, P) {
  P = P || fk(rig, pose); const G = pose.G, J = [];
  J[0] = add(P[HEAD], qrot(get(G, HEAD), mul(rig.top, 0.5))); J[1] = P[NECK]; J[2] = P[SPINE1]; J[3] = P[HIPS];
  for (let s = 0; s < 2; s++) {
    const a = ARM_B[s], l = LEG_B[s]; J[JA[s][0]] = P[a[2]]; J[JA[s][1]] = add(P[a[3]], qrot(get(G, a[3]), rig.grip[s]));
    J[JL[s][0]] = P[l[1]]; J[JL[s][1]] = sub(P[l[2]], qrot(get(G, l[2]), [0, rig.ankle[s], 0]));
  }
  return J;
}

/* dos huesos de largo fijo: de S a T doblando hacia pole. Devuelve codo, punta real y el lado del doblez */
function twoBone(S, T, a, b, pole, back) {
  let d = sub(T, S), l = len(d); const u = l > 1e-6 ? mul(d, 1 / l) : [0, -1, 0], L = clamp(l, Math.abs(a - b) + 0.01, (a + b) * 0.9995);
  let p = sub(pole, mul(u, dot(pole, u))); if (len(p) < 1e-3 * (len(pole) || 1) || len(p) < 1e-6) p = sub(back, mul(u, dot(back, u))); p = nrm(p);
  const x = (a * a - b * b + L * L) / (2 * L), h = Math.sqrt(Math.max(0, a * a - x * x)), m = add(add(S, mul(u, x)), mul(p, h));
  return { m, e: add(S, mul(u, L)), p, miss: Math.abs(l - L) };
}
/* lado hacia el que dobla el punto medio m entre a y b; null si va casi recto */
function bendOf(a, m, b) { const d = sub(b, a), l2 = dot(d, d) || 1e-9, k = dot(sub(m, a), d) / l2, p = sub(m, add(a, mul(d, k))), l = len(p); return l < 0.025 ? null : { d: mul(p, 1 / l), k: clamp((l - 0.025) / 0.07, 0, 1) }; }

/* El codo y el antebrazo no entran en el tronco. El tronco es un óvalo (TORSO: medio ancho, medio fondo, con el grosor del brazo ya sumado) alrededor del eje cadera→cuello, en los
 * ejes del pecho q. Si el codo cae dentro se le empuja hacia fuera y gira alrededor de la línea hombro→mano: la mano no se mueve ni cambia ningún largo. Devuelve el lado del doblez. */
export const TORSO = [0.17, 0.135];
export function torsoDepth(p, hip, neck, q) {
  const ax = sub(neck, hip), t = dot(sub(p, hip), ax) / dot(ax, ax); if (t < -0.05 || t > 0.98) return null;
  const d = qrot(qinv(q), sub(p, add(hip, mul(ax, t)))), e = Math.hypot(d[0] / TORSO[0], d[2] / TORSO[1]); if (e >= 1) return null;
  const n = nrm([d[0] / TORSO[0] ** 2, 0, d[2] / TORSO[1] ** 2 + (e < 0.05 ? 1 : 0)]), k = (1 - e) * TORSO[1] * clamp((0.98 - t) / 0.12, 0, 1); return { d: k, n: qrot(q, n) };
}
function clearTorso(S, W, a, b, pole, back, hip, neck, q, k, was) {
  const u = nrm(sub(W, S)), p0 = nrm(sub(pole, mul(u, dot(pole, u)))), side = cross(u, p0), w0 = was && sub(was, mul(u, dot(was, u))), wa = w0 && len(w0) > 0.2 ? Math.atan2(dot(w0, side), dot(w0, p0)) : null;
  const at = (f) => add(mul(p0, Math.cos(f)), mul(side, Math.sin(f)));
  const cost = (f) => { const r = twoBone(S, W, a, b, at(f), back); let c = 0; for (const [t, w] of [[0, 1], [0.3, 0.8], [0.6, 0.4]]) { const g = torsoDepth(mix3(r.m, r.e, t), hip, neck, q); if (g) c += w * (g.d / 0.03) ** 2; }
    if (wa !== null) { const d = Math.atan2(Math.sin(f - wa), Math.cos(f - wa)); c += 0.12 * d * d; } return c + 0.15 * f * f; };
  if (cost(0) - (wa === null ? 0 : 0.12 * wa * wa) < 1e-6) return pole; /* ya está fuera: no se toca */
  let bf = 0, bc = 1e9; for (let i = -9; i <= 9; i++) { const f = i * 0.3, c = cost(f); if (c < bc) { bc = c; bf = f; } }
  for (let d = 0.15; d > 0.01; d /= 2) for (const f of [bf - d, bf + d]) { const c = cost(f); if (c < bc) { bc = c; bf = f; } }
  return at(bf * k);
}

/* hacia dónde queda el codo o la rodilla en la animación: su bisagra más la dirección del hueso (con el miembro muy plegado la bisagra sola se invierte) */
const hinge = (o, z) => { const l = 2 / len(o); return [o[0] * l, o[1] * l, o[2] * l + z]; };

/* el giro r, dado en los ejes de q, en ejes del modelo */
const qrotIn = (q, r) => qmul(qmul(q, r), qinv(q));
const LIM = { scap: 0.6, twist: 0.8, clav: 0.45, uln: 0.85, rad: 0.45, flex: 0.28, roll: 1.6, pole: 0.3, drop: 0.16 };
export const newSolve = () => ({ G: newPose().G, pos: [], miss: [0, 0, 0, 0] });
/* Cómo se empuña: giro de la mano (respecto al antebrazo, en sus ejes) para que el mango vaya hacia bl. En una persona el mango cruza la palma en diagonal (AGARRE: x hacia los
 * dedos, z hacia el pulgar; el puño de models/tools/puno.py está modelado así) y casi todo lo hacen el giro del antebrazo (roll) y la inclinación de la muñeca hacia el meñique
 * (uln) o el pulgar (rad). Hacia la palma o el dorso (flex) se dobla muy poco: ahí es donde la mano parecía un gancho. */
export const AGARRE = [0.545, 0, 0.839];
function gripTurn(f0, bl, out, s, smooth) {
  const z = nrm(sub([0, 0, 1], mul(f0, f0[2]))), n = cross(f0, z), a = dot(bl, f0), pz = dot(bl, z), pn = dot(bl, n), l = Math.hypot(pz, pn);
  let t = Math.atan2(pn, pz); const mem = smooth && (out.roll || (out.roll = [0, 0])); if (mem && Math.abs(t) > 2.3 && Math.abs(t - mem[s]) > Math.PI) t += t < 0 ? 2 * Math.PI : -2 * Math.PI; /* con la hoja hacia atrás no cambia de lado de golpe */
  t = clamp(t, -LIM.roll, LIM.roll) * clamp(l / 0.3, 0, 1); if (mem) mem[s] = t;
  const R = qaxis(f0, t), b = qrot(qinv(R), bl), h = nrm(add(mul(f0, AGARRE[0]), mul(z, AGARRE[2]))), d = clamp(Math.atan2(dot(b, f0), dot(b, z)) - Math.atan2(AGARRE[0], AGARRE[2]), -LIM.rad, LIM.uln);
  const dev = qaxis(n, -d), h2 = dot(qrot(dev, h), f0) >= dot(h, f0) === d >= 0 ? dev : qaxis(n, d);
  return qmul(R, qmul(qlimit(qbetween(qrot(h2, h), b), LIM.flex), h2));
}
/* J: 12 puntos (espacio modelo, metros). o: { ref: pose de la animación, wT, wA:[izq,der], wL (cuánto manda ref en tronco, brazos y piernas),
 *   lead: { chest, head } giro añadido al pecho y a la cabeza (radianes, + = a su izquierda); quien lo use gira también las manos (SRMOTOR.applyBody),
 *   smooth: codos con memoria entre llamadas (el juego),
 *   tw (0..1: cuánto gira el pecho hacia las manos), live (vivo: pisa el suelo; false = cuerpo suelto), blade:[izq,der] (dirección de la hoja de cada mano, o null) } */
export function solve(rig, J, o, out) {
  o = o || {}; out = out || newSolve(); const G = out.G, P = out.pos, ref = o.ref || null, live = o.live !== false, wT = ref ? o.wT ?? 1 : 0, wA = ref ? o.wA || [1, 1] : [0, 0], wL = ref ? o.wL ?? 1 : 0, off = rig.off;
  const RG = (b) => (ref ? get(ref.G, b) : ID);
  /* --- tronco: giro de la animación + giro hacia las manos, y luego se inclina hasta que el cuello queda donde dicen los puntos --- */
  let tw = 0; const twK = live ? o.tw ?? 1 - wT : 0;
  if (twK > 0) { const m = sub(mul(add(J[5], J[7]), 0.5), J[1]), hd = Math.hypot(m[0], m[2]), f = Math.atan2(m[0], m[2]), a = Math.abs(f); tw = clamp(f * 0.55, -LIM.twist, LIM.twist) * clamp((hd - 0.08) / 0.2, 0, 1) * clamp((2.9 - a) / 0.8, 0, 1); }
  const aim = o.aim || null; if (aim) tw += (aim.chest - tw) * aim.w; /* arco: el pecho y la cabeza miran al tiro aunque la cadera vaya a otro lado (SRBOW.twist) */
  const lead = o.lead || null, LF = [0, 0.3, 0.7, 1]; /* al girar corriendo el pecho y la cabeza se adelantan a la cadera (SRMOTOR.body); la cadera no se mueve */
  const FR = [0.3, 0.5, 0.75, 1]; for (let b = 0; b < 4; b++) { let q = wT > 0 ? qmix(ID, RG(b), wT) : ID; if (twK > 0) q = qmix(q, qaxis([0, 1, 0], tw * FR[b]), twK); if (lead && b) q = qmul(qaxis([0, 1, 0], lead.chest * LF[b]), q); put(G, b, q); }
  let base = [J[3][0], J[3][1], J[3][2]]; const upTo = (from) => { let e = [0, 0, 0]; for (let b = from; b < 4; b++) e = add(e, qrot(get(G, b), off[b + 1])); return e; };
  const want = nrm(sub(J[1], J[3])); { const c = qbetween(nrm(upTo(0)), want); put(G, 0, qmul(qmix(ID, c, live ? 0.45 : 1), get(G, 0))); for (let b = 1; b < 4; b++) put(G, b, qmul(c, get(G, b))); }
  { const s = add(J[3], qrot(get(G, 0), off[1])), c = qbetween(nrm(upTo(1)), nrm(sub(J[1], s))); for (let b = 1; b < 4; b++) put(G, b, qmul(c, get(G, b))); }
  /* --- pies: apoyo y altura de la cadera (si una pierna no llega al suelo, baja la cadera; nunca se estira) --- */
  const low = Math.min(J[9][1], J[11][1]), foot = [], ank = [];
  for (let s = 0; s < 2; s++) {
    const f = J[JL[s][1]], kn = J[JL[s][0]], l = LEG_B[s];
    if (!live) { foot[s] = null; ank[s] = add(f, mul(nrm(sub(kn, f)), rig.ankle[s])); continue; }
    const up = clamp((f[1] - low - 0.05) * 2.2, 0, 0.75), hy = twistOf(get(G, 0), [0, 1, 0]);
    const def = qmul(qaxis([0, 1, 0], hy * 0.5 + (s ? -0.16 : 0.16)), qaxis([1, 0, 0], up)); foot[s] = wL > 0 ? qmix(def, RG(l[2]), wL) : def;
    ank[s] = add(f, qrot(foot[s], [0, rig.ankle[s], 0]));
  }
  if (live) {
    let drop = 0; for (let s = 0; s < 2; s++) { const h = add(base, qrot(get(G, 0), off[LEG_B[s][0]])), a = ank[s], L = rig.legLen * 0.998, hz = Math.hypot(h[0] - a[0], h[2] - a[2]), y = hz < L ? a[1] + Math.sqrt(L * L - hz * hz) : a[1]; if (J[JL[s][1]][1] < low + 0.12) drop = Math.max(drop, h[1] - y); }
    base[1] -= clamp(drop, 0, LIM.drop);
  }
  P[0] = base; for (let b = 1; b < 5; b++) P[b] = add(P[b - 1], qrot(get(G, b - 1), off[b]));
  /* --- cabeza: el cuello sigue a los puntos y la cara mira al frente (o a donde diga la animación) --- */
  {
    let n = wT > 0 ? qmix(ID, RG(NECK), wT) : ID, h = wT > 0 ? qmix(ID, RG(HEAD), wT) : ID; if (aim) { n = qmul(qaxis([0, 1, 0], (aim.chest + aim.head) * 0.5 * aim.w), n); h = qmul(qaxis([0, 1, 0], aim.head * aim.w), h); }
    if (lead) { n = qmul(qaxis([0, 1, 0], (lead.chest + lead.head) * 0.5), n); h = qmul(qaxis([0, 1, 0], lead.head), h); }
    const d0 = nrm(add(qrot(n, off[HEAD]), qrot(h, mul(rig.top, 0.5)))), c = qbetween(d0, nrm(sub(J[0], J[1])));
    const cn = qmix(ID, c, live ? 0.8 : 1), ch = qmix(ID, c, live ? 0.4 : 1); put(G, NECK, qmul(cn, n)); put(G, HEAD, qmul(ch, h)); P[HEAD] = add(P[NECK], qrot(get(G, NECK), off[HEAD]));
  }
  /* --- brazos --- */
  const S2 = get(G, SPINE2), iS2 = ref ? qinv(RG(SPINE2)) : ID;
  for (let s = 0; s < 2; s++) {
    const [c, u, f, h] = ARM_B[s], T = J[JA[s][1]], La = len(off[f]), Lb = len(off[h]), Lg = len(rig.grip[s]), sg = s ? -1 : 1, blade = o.blade && o.blade[s];
    const rel = ref ? qmix(ID, qmul(iS2, RG(c)), Math.max(wT, wA[s])) : ID; let C = qmul(S2, rel); P[c] = add(P[SPINE2], qrot(S2, off[c]));
    /* la clavícula acompaña al brazo cuando sube o cruza por delante (en una persona, cerca de un tercio del movimiento): si no, el hombro queda cortado en plano */
    { const d = nrm(sub(J[JA[s][0]], add(P[c], qrot(C, off[u])))), x = dot(d, qrot(S2, [sg, 0, 0])), y = dot(d, qrot(S2, [0, 1, 0])), z = dot(d, qrot(S2, [0, 0, 1])), k = 1 - Math.max(wT, wA[s]);
      if (k > 0) C = qmul(qrotIn(S2, qmul(qaxis([0, 1, 0], -sg * LIM.scap * k * clamp(z * 0.75 - x * 0.45, 0, 1)), qaxis([0, 0, 1], sg * LIM.scap * k * clamp(y + 0.1, 0, 1)))), C); }
    let sh = add(P[c], qrot(C, off[u]));
    /* si no llega, el hombro se adelanta hacia la mano, con tope */
    const need = len(sub(T, sh)) - (La + Lb + Lg) * 0.985; if (need > 0) { const cl = qbetween(nrm(sub(sh, P[c])), nrm(sub(T, P[c]))), a = qang(cl); if (a > 1e-3) C = qmul(qmix(ID, cl, Math.min(1, Math.min(LIM.clav, need * 9) / a)), C); sh = add(P[c], qrot(C, off[u])); }
    put(G, c, C); P[u] = sh;
    /* codo: hacia donde dicen los puntos o la animación; si van rectos, atrás, abajo y algo afuera */
    const back = qrot(S2, nrm([0.45 * sg, -0.5, -0.75])), bp = bendOf(live ? J[1] : sh, J[JA[s][0]], T); let pole = bp ? nrm(mix3(back, bp.d, bp.k)) : back; if (wA[s] > 0) { const ap = qrot(RG(u), hinge(off[f], -1)); pole = nrm(mix3(pole, lead ? qrot(qaxis([0, 1, 0], lead.chest), ap) : ap, wA[s])); }
    if (live && wA[s] < 1) pole = clearTorso(sh, sub(T, mul(nrm(sub(T, sh)), Lg)), La, Lb, pole, back, P[0], P[NECK], S2, 1 - wA[s], o.smooth && out.pole && out.pole[s] ? qrot(S2, out.pole[s]) : null);
    /* o.smooth: el codo no cambia de lado de golpe (tope de giro por fotograma, visto desde el pecho) */
    if (o.smooth) { const st = out.pole || (out.pole = []), q = qrot(qinv(S2), pole), was = st[s]; if (was) { const c = qbetween(was, q), a = qang(c); const m = torsoDepth(twoBone(sh, sub(T, mul(nrm(sub(T, sh)), Lg)), La, Lb, qrot(S2, was), back).m, P[0], P[NECK], S2) ? LIM.pole * 2.5 : LIM.pole; st[s] = a > m ? nrm(qrot(qmix(ID, c, m / a), was)) : q; pole = qrot(S2, st[s]); } else st[s] = q; }
    const u0 = nrm(off[f]), f0 = nrm(off[h]), g0 = rig.grip[s]; let H = null, wr = sub(T, mul(nrm(sub(T, sh)), Lg)), k = null, F = null;
    for (let it = 0; it < 4; it++) {
      k = twoBone(sh, wr, La, Lb, pole, back); const df = nrm(sub(k.e, k.m)); F = qframe(f0, [0, 0, -1], df, k.p);
      /* muñeca: sigue al antebrazo (más lo que diga la animación); con arma, el puño se gira para que el mango cruce la palma, con tope */
      H = wA[s] > 0 ? qmix(F, qmul(qbetween(qrot(RG(f), f0), df), RG(h)), wA[s]) : F;
      if (blade) H = qmul(F, gripTurn(f0, qrot(qinv(F), blade), out, s, o.smooth));
      const w2 = sub(T, qrot(H, g0)); wr = it < 3 ? mix3(wr, w2, 0.7) : w2;
    }
    k = twoBone(sh, wr, La, Lb, pole, back); F = qframe(f0, [0, 0, -1], nrm(sub(k.e, k.m)), k.p); /* con el puño ya girado, el codo se recoloca: la mano acaba en el mango */
    const df = nrm(sub(k.e, k.m)); put(G, u, qframe(u0, [0, 0, -1], nrm(sub(k.m, sh)), k.p)); P[f] = k.m; P[h] = k.e; put(G, h, H);
    /* casi todo el giro de la mano lo hace el antebrazo (cúbito y radio); el brazo sin giro (ForeArm0) lo reparte hasta el codo */
    put(G, f, qmul(qaxis(df, twistOf(qmul(H, qinv(F)), df) * 0.75), F)); out.miss[s] = len(sub(T, add(k.e, qrot(H, g0))));
  }
  /* --- piernas --- */
  for (let s = 0; s < 2; s++) {
    const [t, c, f, q] = LEG_B[s], La = len(off[c]), Lb = len(off[f]), hip = add(P[0], qrot(get(G, 0), off[t])), fw = qrot(get(G, 0), [0, 0, 1]), bp = bendOf(live ? J[3] : hip, J[JL[s][0]], J[JL[s][1]]);
    let pole = bp ? nrm(mix3(fw, bp.d, bp.k)) : fw; if (wL > 0) pole = nrm(mix3(pole, qrot(RG(t), hinge(off[c], 1)), wL)); if (live && wL < 0.5 && dot(pole, fw) < 0.15) pole = nrm(add(pole, mul(fw, 0.4 - dot(pole, fw))));
    /* la rodilla se abre lo que pida la postura, pero siempre algo hacia delante de la cadera (mezclas, cuerpos muy agachados y, sobre todo, el arco corriendo de lado) */
    if (live) { const lo = 0.1 + (aim ? 0.2 * aim.w : 0), ax = nrm(sub(ank[s], hip)), flat = (v) => nrm(sub(v, mul(ax, dot(v, ax)))), f1 = nrm(cross(ax, qrot(get(G, 0), [1, 0, 0]))) /* delante de ESTA pierna: con la pierna hacia atrás, abajo; con el tronco muy doblado no vale el frente de la cadera */, p1 = flat(pole), c = dot(p1, f1); if (c < lo) pole = nrm(add(p1, mul(f1, lo - c))); }
    const k = twoBone(hip, ank[s], La, Lb, pole, fw), dt = nrm(sub(k.m, hip)), dc = nrm(sub(k.e, k.m));
    put(G, t, qframe(nrm(off[c]), [0, 0, 1], dt, k.p)); const Cq = qframe(nrm(off[f]), [0, 0, 1], dc, k.p); put(G, c, Cq); P[t] = hip; P[c] = k.m; P[f] = k.e;
    let Fq = foot[s] || Cq; { const w = qlimit(qmul(qinv(Cq), Fq), 1.25); Fq = qmul(Cq, w); } put(G, f, Fq); P[q] = add(k.e, qrot(Fq, off[q]));
    put(G, q, wL > 0 ? qmix(Fq, qmul(Fq, qmul(qinv(RG(f)), RG(q))), wL) : Fq); out.miss[2 + s] = k.miss;
  }
  return out;
}

/* huesos de ayuda (rig.help): solo para que la piel y la tela se deformen bien; no mueven nada del juego. S = salida de solve, g = gravedad (unitaria, en el espacio del
 * modelo), lag = hacia dónde se queda atrás la tela al moverte. Devuelve [{ q: giro, p: posición }]
 *   …0      brazo, antebrazo y muslo sin girar sobre sí mismos: con ellos el giro se reparte por todo el miembro y la articulación no se estrangula
 *   …Hem    bajo del pantalón: va con la espinilla y cae un poco con la gravedad (tope: la tela no atraviesa la pierna)
 *   Hair y Sash  melena y puntas del fajín, que cuelgan; las puntas se apartan con el muslo */
export const HANG = { hem: 0.3, hemK: 0.55, hair: 0.7, hairK: 0.8, sash: 0.9, sashK: 1.2, turn: 1.7 };
export function helpers(rig, S, g, lag, out) {
  const G = S.G, P = S.pos; g = g || [0, -1, 0]; const pull = lag ? add(g, lag) : g; out = out || [];
  /* si el miembro gira más que HANG.turn respecto a su padre, este hueso se lleva lo que sobra: con más de media vuelta entre los dos la piel se rasgaría */
  const swing = (par, b, c) => { const q = get(G, par), u = nrm(rig.off[c]), g = get(G, b), d = nrm(qrot(g, u)), r = qmul(qbetween(nrm(qrot(q, u)), d), q), t = twistOf(qmul(g, qinv(r)), d), x = Math.abs(t) - HANG.turn; return x > 0 ? qmul(qaxis(d, Math.sign(t) * x), r) : r; };
  const fall = (q, d0, k, max) => { const d = qrot(q, d0); return qmul(qlimit(qbetween(d, nrm(add(d, mul(pull, k)))), max), q); };
  rig.help.forEach((h, i) => {
    let q, p = P[h.b]; const s = h.n[0] === 'R' ? 1 : 0, a = ARM_B[s], l = LEG_B[s];
    if (h.n.endsWith('ForeArm0')) q = swing(a[1], a[2], a[3]); else if (h.n.endsWith('Arm0')) q = swing(a[0], a[1], a[2]); else if (h.n.endsWith('UpLeg0')) q = swing(0, l[0], l[1]);
    else if (h.n.endsWith('Hem')) q = fall(get(G, l[1]), nrm(rig.off[l[2]]), HANG.hemK, HANG.hem);
    else { const b = get(G, h.b); p = add(P[h.b], qrot(b, mul(sub(h.head, rig.meshHead[h.b]), rig.K)));
      q = h.n === 'Hair' ? fall(b, [0, -0.96, -0.28], HANG.hairK, HANG.hair) : qmix(fall(b, [0, -1, 0], HANG.sashK, HANG.sash), swing(0, 14, 15), 0.4); }
    out[i] = { q, p };
  });
  return out;
}

if (typeof window !== 'undefined') window.SRRIG = { helpers, HANG, TORSO, torsoDepth, NB, ARM_B, LEG_B, makeRig, sample, mixPose, newPose, copyPose, mirror, fk, joints, newSolve, solve, qmul, qrot, qmix, qang };
