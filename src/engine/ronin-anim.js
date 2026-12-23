/* Stick Rōnin 3D — qué animación de Mixamo toca en cada momento (SRANIM). Lógica pura: index.html le cuenta cómo se mueve el rōnin.
 * El movimiento manda y la animación lo sigue: el paso avanza con los metros recorridos, así los pies no patinan, y ningún clip retrasa un botón.
 * Diseño: 02-DOCS/wiki/ftd/ronin-esqueleto-mixamo.md */
import { sample, mixPose, newPose, copyPose, mirror, joints, qmix } from './ronin-rig.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/* de un solo uso: velocidad de reproducción, tramo del clip (u0→u1) y fundido de entrada */
export const ONE = {
  aterriza: { clip: 'aterriza', rate: 1.7, u0: 0.06, u1: 1, fade: 0.1 },
  aterriza_c: { clip: 'aterriza_c', rate: 2.1, u0: 0.06, u1: 0.8, fade: 0.1 },
  rodar: { clip: 'rodar', rate: 1.9, u0: 0, u1: 0.86, fade: 0.14 },
  frenar: { clip: 'frenar', rate: 1.5, u0: 0.12, u1: 1, fade: 0.09 },
  impulso: { clip: 'dash', rate: 1.7, u0: 0.5, u1: 1, fade: 0.04 },
};
export const CFG = { rollV: 15, hardV: 11, maxCad: 2.9, stopFrom: 3.8, airHip: 0.97 };

export function createAnim() { return { key: '', ph: 0, idleT: 0, airT: 0, one: null, oneT: 0, fast: 0, wasG: true, wasDash: false, out: newPose(), from: newPose(), fade: 0, fadeT: 0, mv: 0, idle: 1, vy: 0, a: newPose(), b: newPose(), c: newPose(), cad: 0 }; }

/* mezcla del suelo: de guardia a andar, correr y esprintar, y hacia los lados o atrás si el cuerpo mira a otro sitio */
function ground(rig, A, s, out) {
  /* la mezcla sigue a la velocidad con un tope: un cambio de golpe no cambia de postura en un fotograma */
  const dv = s.sp - A.mv; A.mv += clamp(dv, -70 * s.dt, 28 * s.dt); const sp = A.mv, C = rig.clips, ninja = s.ninja ?? 0.5;
  const f = s.sp > 0.05 ? s.vz / s.sp : 1, l = s.sp > 0.05 ? s.vx / s.sp : 0, wk = 1 - ss(1.9, 4.2, sp), fa = ss(4.4, 6.2, sp);
  /* zancada de lo que va hacia delante */
  const Sf = C.andar.stride * wk + (1 - wk) * (C.correr.stride * (1 - fa) + fa * (C.sprint.stride * (1 - ninja) + C.ninja.stride * ninja)), Ss = C.izq.stride * (0.45 + 0.55 * ss(1.5, 4.5, sp));
  const af = Math.abs(f) / Sf, as = Math.abs(l) / Ss, side = af + as > 0 ? as / (af + as) : 0, stride = 1 / Math.max(1e-3, Math.hypot(af, as)) / (af + as > 0 ? (af + as) / Math.hypot(af, as) : 1);
  const back = f < -0.25;
  A.cad = Math.min(CFG.maxCad, s.sp / Math.max(0.6, stride)); A.ph = (A.ph + (back ? -1 : 1) * A.cad * s.dt + 1) % 1;
  sample(rig, 'andar', A.ph, out);
  if (wk < 1) { sample(rig, 'correr', A.ph, A.a); if (fa > 0) { sample(rig, 'sprint', A.ph, A.b); if (ninja > 0) mixPose(A.b, A.b, sample(rig, 'ninja', A.ph, A.c), ninja); mixPose(A.a, A.a, A.b, fa); } mixPose(out, out, A.a, 1 - wk); }
  if (back) { const h = out.h[1]; sample(rig, 'atras', 1 - A.ph, A.a); mixPose(out, out, A.a, 0.9, 0, 14); out.h[1] = h; } /* hacia atrás: tronco del trote de espaldas, piernas del paso al revés */
  if (side > 0.02) { sample(rig, l > 0 ? 'izq' : 'der', back ? 1 - A.ph : A.ph, A.a); mixPose(out, out, A.a, side); }
  const iw = 1 - ss(0.25, 1.3, sp); A.idle += clamp(iw - A.idle, -s.dt / 0.12, s.dt / 0.12); const idle = A.idle * A.idle * (3 - 2 * A.idle);
  if (idle > 0) { sample(rig, 'guardia', A.idleT / C.guardia.dur, A.a); mixPose(out, out, A.a, idle); }
  return out;
}
/* en el aire: la pose la marca la velocidad vertical (subir, arriba del todo, caer), no un reloj */
function air(rig, A, s, out) {
  /* la velocidad vertical cambia de golpe tras un dash o un rebote: la pose la sigue con tope */
  A.vy = A.airT <= s.dt * 1.5 ? s.vy : A.vy + clamp(s.vy - A.vy, -80 * s.dt, 80 * s.dt); const vy = A.vy;
  const run = ss(1.5, 4.5, A.mv), u = vy > 0 ? 0.52 - 0.45 * clamp(vy / 10, 0, 1) : 0.52 + 0.4 * clamp(-vy / 10, 0, 1), fall = ss(9, 15, -vy), top = 1 - ss(2.5, 7, Math.abs(vy));
  sample(rig, 'salto_q', clamp(A.airT / 0.14, 0, 1), out); mixPose(out, out, sample(rig, 'caer', A.airT / 1.07, A.a), ss(1, -5, vy));
  mixPose(out, out, sample(rig, 'flotar', A.airT / 1.07, A.a), top * 0.45);
  if (run > 0) mixPose(out, out, sample(rig, 'salto', u, A.b), run * (1 - fall));
  out.h[0] = out.h[2] = 0; out.h[1] = CFG.airHip; return out; /* la altura la pone el juego, no el clip */
}
/* mirada: los clips corren y saltan mirando al suelo; aquí se mira hacia los enemigos (cuello y cabeza hacia el frente, k = cuánto) */
const ID = [0, 0, 0, 1];
function gaze(O, k) { for (const [b, m] of [[4, 0.35], [5, 0.65]]) { const q = qmix([O.G[b * 4], O.G[b * 4 + 1], O.G[b * 4 + 2], O.G[b * 4 + 3]], ID, m * k); for (let c = 0; c < 4; c++) O.G[b * 4 + c] = q[c]; } }
/* saltar un obstáculo pequeño apoyando una mano (clip «valla»: apoya la izquierda y las piernas pasan por la derecha; en espejo, al revés).
 * u: 0..1 del salto; onto: se queda encima en vez de pasar al otro lado.
 * Devuelve: c (momento del clip), up (0→1: del suelo de salida a la altura del borde), end (0→1: al suelo de llegada), hand (cuánto se clava la mano), land (cuánto se posa encima) */
const VAL = { f0: 8, f1: 30, over: [[0, 9.5], [0.2, 13.5], [0.62, 20], [1, 29]], onto: [[0, 9.5], [0.22, 13.5], [0.62, 19], [1, 22]] };
export function vaultAt(u, onto) {
  const T = onto ? VAL.onto : VAL.over; let i = 0; while (i < 2 && u > T[i + 1][0]) i++;
  const f = T[i][1] + (T[i + 1][1] - T[i][1]) * clamp((u - T[i][0]) / (T[i + 1][0] - T[i][0]), 0, 1);
  return { c: (f - VAL.f0) / (VAL.f1 - VAL.f0), up: ss(9.5, 13.5, f), end: onto ? ss(0.5, 0.88, u) : ss(20, 27, f), hand: ss(11.3, 13.3, f) * (1 - (onto ? ss(0.62, 0.8, u) : ss(20.5, 22.5, f))), land: onto ? ss(0.5, 0.92, u) : 0 };
}
/* altura del puño apoyado en el clip: con ella se coloca el cuerpo sobre un borde de cualquier altura */
export function vaultGrip(rig) { return rig.vGrip ?? (rig.vGrip = joints(rig, sample(rig, 'valla', (16 - VAL.f0) / (VAL.f1 - VAL.f0), newPose()))[5][1]); }
function start(A, k) { A.one = k; A.oneT = 0; }

/* s: { dt, sp (m/s), vx, vz (en el cuerpo: x = izquierda, z = delante), ground, vault ({u, onto, right} o null), vy, landV (m/s al caer, solo el fotograma en que toca), stop (sin tocar el joystick), skid, dash (0..1 o null), busy (ataque o carga), ninja } */
export function step(rig, A, s) {
  const dt = s.dt; let key; A.idleT += dt; A.airT = s.ground ? 0 : A.airT + dt; A.fast = Math.max(s.sp, A.fast - 8 * dt);
  if (s.ground && s.landV > 0) {
    if (s.landV > CFG.rollV && s.sp > 3 && !s.busy) start(A, 'rodar'); else if (s.landV > CFG.hardV * (s.sp > 2 ? 1 : 0.6)) start(A, s.sp > 2 ? 'aterriza_c' : 'aterriza');
  }
  if (A.wasDash && s.dash == null && s.ground) start(A, s.sp > 2.5 ? 'impulso' : 'frenar');
  else if (!A.one && s.ground && !s.skid && s.dash == null && s.stop && A.fast > CFG.stopFrom && s.sp < A.fast - 0.5 && !s.busy) { start(A, 'frenar'); A.fast = 0; }
  A.wasDash = s.dash != null;
  if (A.key === 'valla' && !s.vault) { if (A.onto) start(A, s.stop ? 'aterriza' : 'aterriza_c'); else A.ph = A.right ? 0 : 0.5; /* sale con la pierna que venía por delante */ }
  if (A.one) {
    const o = ONE[A.one], c = rig.clips[o.clip]; A.oneT += dt; const u = o.u0 + (A.oneT * o.rate) / c.dur;
    const stay = A.one === 'frenar' || A.one === 'aterriza', off = !s.ground || s.dash != null || s.skid || u >= o.u1 || (stay ? !s.stop && s.sp > 1.2 : s.stop && s.sp < 1.2) || (A.one === 'rodar' && s.busy);
    if (off) A.one = null; else { key = A.one; sample(rig, o.clip, u, A.tmp || (A.tmp = newPose())); A.tmp.h[0] = A.tmp.h[2] = 0; }
  }
  const O = A.next || (A.next = newPose());
  if (s.vault) {
    const v = s.vault, k = vaultAt(v.u, v.onto); key = 'valla'; A.one = null; A.onto = v.onto; A.right = v.right; sample(rig, 'valla', k.c, O);
    if (k.land > 0) mixPose(O, O, sample(rig, 'aterriza_c', 0.06, A.a), k.land); if (v.right) mirror(O); O.h[0] = O.h[2] = 0;
  } else if (s.dash != null) { key = 'dash'; sample(rig, 'dash', 0.08 + 0.42 * clamp(s.dash, 0, 1), O); O.h[0] = O.h[2] = 0; }
  else if (key) { copyPose(O, A.tmp); /* el paso sigue contando por debajo para salir bien */ A.ph = (A.ph + A.cad * dt) % 1; }
  else if (!s.ground) { key = 'aire'; air(rig, A, s, O); }
  else if (s.skid) { key = 'derrape'; sample(rig, 'frenar', 0.12 + 0.3 * clamp(s.skidK ?? 0, 0, 1), O); O.h[0] = O.h[2] = 0; }
  else { key = 'suelo'; ground(rig, A, s, O); }
  if (key !== 'suelo') { A.mv += clamp(Math.min(s.sp, 8) - A.mv, -28 * dt, 28 * dt); A.idle = 1 - ss(0.25, 1.3, A.mv); }
  if (key !== 'rodar') gaze(O, key === 'suelo' ? 0.8 + 0.2 * ss(1, 4, s.sp) : 1);
  /* cambio de animación: se funde desde la última pose dibujada */
  if (key !== A.key) { copyPose(A.from, A.out); const was = A.key; A.fadeT = A.fade = was === '' ? 0 : key === 'dash' ? 0.03 : key === 'aire' ? 0.08 : ONE[key] ? ONE[key].fade : key === 'derrape' ? 0.07 : was === 'aire' ? 0.09 : key === 'valla' ? 0.12 : 0.16; A.key = key; }
  if (A.fade > 0) { A.fade = Math.max(0, A.fade - dt); const k = 1 - A.fade / A.fadeT; mixPose(A.out, A.from, O, k * k * (3 - 2 * k)); } else copyPose(A.out, O);
  A.wasG = s.ground; return A.out;
}
/* lleva la última pose a otra (al volver de una pose que no es de aquí) */
export function reset(A) { A.key = ''; A.one = null; A.fade = 0; A.fast = 0; A.wasDash = false; }

if (typeof window !== 'undefined') window.SRANIM = { createAnim, step, vaultAt, vaultGrip, reset, ONE, CFG };
