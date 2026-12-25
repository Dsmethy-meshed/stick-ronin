/* Stick Rōnin 3D — cuerpo de arquero (SRBOW, 25 dic 2026). Lógica pura: la usan index.html y editor.html para que se vea igual.
 * Las animaciones del arco se dibujan quieto y de perfil. Al moverte, la cadera se orienta hacia donde corres y el tronco, los brazos y la cabeza siguen apuntando al enemigo.
 * Puntos en el local del muñeco (x derecha, y arriba, z delante). Diseño: 02-DOCS/wiki/ftd/armas-exageradas.md */
import { rotOf, slerp3 } from './anim-sample.js';
const D2R = Math.PI / 180, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), wrap = (d) => ((((d + 180) % 360) + 360) % 360) - 180;
const lp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
/* hips: giro de la cadera que se permite al correr (grados respecto al tiro; negativo = hombro del arco delante) · turn/hz: a qué velocidad cambia (grados/s) · pitch: cuánto se puede apuntar arriba o abajo
 * in/out: entrada y salida (inAir: en el aire, las piernas vienen de más lejos) · cut: paso de una ráfaga a otra · tip: puntas del arco [alto, atrás] · draw: la cuerda va a la mano si está detrás del arco, a menos de `off` de la línea y entre near y far (m) */
export const CFG = { hips: [-125, -30], hz: 480, pitch: 55, in: 0.05, inAir: 0.085, out: 0.17, cut: 0.066, tip: [0.885, 0.108], near: 0.13, far: 0.92, off: 0.095 };
export const SLOTS = { r1: 'Yumi · ráfaga 1', r2: 'Yumi · ráfaga 2', r3: 'Yumi · ráfaga 3', ca: 'Yumi · tensar (mantener)', su: 'Yumi · tiro cargado', ai: 'Yumi · ráfaga en el aire' };

/* hacia dónde mira la cadera: quieto, la de la animación (ry); en marcha (m 0..1), lo más cerca de hacia dónde corres (a, grados respecto al tiro) que deja la espalda. was: la de antes, para no dudar entre los dos lados */
export function hips(ry, a, m, was) {
  const [lo, hi] = CFG.hips; a = wrap(a); let h = a;
  if (a < lo || a > hi) { const dl = Math.abs(wrap(a - lo)), dh = Math.abs(wrap(a - hi)), stay = was == null ? 0 : was < (lo + hi) / 2 ? -25 : 25; h = dl + stay < dh ? lo : hi; }
  return ry + (h - ry) * m;
}
const spin = (l, r) => { const c = Math.cos(r), s = Math.sin(r); return [l[0] * c - l[2] * s, l[1], l[0] * s + l[2] * c]; };
const each = (H, f) => { const p = {}, ext = {}; for (const j in H.p) p[j] = f(H.p[j], j); for (const j in H.ext) ext[j] = f(H.ext[j], j); return { p, ext }; };
/* postura dibujada (con su giro ry) → mirando al tiro, que es como se mezclan una ráfaga y la siguiente */
export function toAim(H, ry) { const r = ry * D2R; return { ...each(H, (q) => spin(q, r)), blade: spin(H.blade, r) }; }
export function blend(A, B, k) { return { ...each(B, (q, j) => lp3((A.p[j] || A.ext[j]) ?? q, q, k)), blade: slerp3(A.blade, B.blade, k) }; }
/* al revés: a la cadera de ahora (hip, grados), apuntando `pitch` grados arriba o abajo. pel: cadera ya mezclada con la carrera; el tronco se coloca encima, así los brazos no se estiran */
const LEG = { pel: 1, fL: 1, fR: 1, kL: 1, kR: 1 }, ARM = { hL: 1, hR: 1, eL: 1, eR: 1 };
export function fromAim(A, hip, pitch, pel) {
  const r = -hip * D2R, a = clamp(pitch || 0, -CFG.pitch, CFG.pitch) * D2R, X = [-1, 0, 0]; /* girar sobre X: + = arriba */
  const P0 = A.p.pel, up = (q) => (a ? add(P0, rotOf(sub(q, P0), X, a * 0.25)) : q), nk = up(A.p.neck), arm = (q) => (a ? add(nk, rotOf(sub(q, A.p.neck), X, a)) : q);
  const o = each(A, (q, j) => spin(LEG[j] ? q : j === 'neck' ? nk : ARM[j] ? arm(q) : up(q), r)), d = pel ? sub(pel, o.p.pel) : null;
  if (d) { for (const j in o.p) if (!LEG[j]) o.p[j] = add(o.p[j], d); for (const j in o.ext) if (!LEG[j]) o.ext[j] = add(o.ext[j], d); }
  return { ...o, blade: spin(a ? rotOf(A.blade, X, a) : A.blade, r) };
}
/* para el esqueleto de huesos (SRRIG.solve, o.aim): giro del pecho y de la cabeza respecto a la cadera, y cuánto manda */
export function twist(ry, hip, w) { return { chest: clamp(wrap(ry - hip), -62, 62) * D2R, head: clamp(-hip, -100, 100) * D2R, w }; }

/* cuerda: puntos [arriba, medio, abajo]. pos: mano del arco; dir: hacia dónde va el arco; fwd: hacia dónde dispara; hand: mano de la cuerda. held: la mano la tiene cogida */
export function string(pos, dir, fwd, hand, k = 1) {
  const at = (u, b) => add(pos, [dir[0] * u - fwd[0] * b, dir[1] * u - fwd[1] * b, dir[2] * u - fwd[2] * b].map((v) => v * k)), [h, b] = CFG.tip, d = sub(hand, pos);
  const z = -(d[0] * fwd[0] + d[1] * fwd[1] + d[2] * fwd[2]) / k, off = Math.hypot(...d.map((v, i) => v + fwd[i] * z * k)) / k, held = z > CFG.near && z < CFG.far && off < CFG.off;
  return { pts: [at(h, b), held ? hand.slice() : at(0, b), at(-h, b)], held, pull: z };
}
if (typeof window !== 'undefined') window.SRBOW = { CFG, SLOTS, hips, toAim, blend, fromAim, twist, string };
