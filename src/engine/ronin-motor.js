/* Stick Rōnin 3D — peso del protagonista (SRMOTOR): giro con inercia y cuerpo que acompaña con muelles. Lógica pura, sin globales del juego.
 * Todos los números de cómo se siente están en CFG. Ángulos en radianes; + = hacia la izquierda del rōnin (igual que P.yaw).
 * Diseño: 02-DOCS/wiki/sdd/specs/ronin-peso-y-transiciones.md */
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), D = Math.PI / 180, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const CFG = {
  /* giro: rapidez del muelle y tope (rad/s), casi parado y a toda velocidad. Parado no hay peso que frenar: sale ya hacia el joystick */
  wSlow: 28, wFast: 14, maxSlow: 630 * D, maxFast: 420 * D,
  /* lo deprisa que coge velocidad el giro (rad/s²): sin esto, un giro grande arrancaría de golpe */
  accSlow: 24000 * D, accFast: 6600 * D,
  /* cuerpo: cuánto del giro que falta adelanta el pecho y la cabeza, y sus topes */
  chest: 0.6, chestMax: 34 * D, wChest: 20, head: 0.9, headMax: 46 * D, wHead: 26,
  /* inclinación en curva (por m/s²) y al acelerar o frenar (con un poco de rebote) */
  roll: 0.0115, rollMax: 15 * D, wRoll: 13, pitch: 0.0125, pitchMax: 10 * D, wPitch: 14, zPitch: 0.6,
  out: 0.08, in: 0.12,
};
const H = 1 / 120, sp0 = () => ({ x: 0, v: 0 });
export function createMotor() { return { om: 0, h: null, chest: sp0(), head: sp0(), roll: sp0(), pitch: sp0(), w: 0 }; }

/* muelle a 120 Hz: da lo mismo vaya el juego a 30 o a 60. z = 1 sin rebote; menos, se pasa un poco y vuelve */
export function spring(s, target, w, dt, z = 1) {
  const n = Math.max(1, Math.round(dt / H)), h = dt / n;
  for (let i = 0; i < n; i++) { s.v = (s.v + w * w * (target - s.x) * h) / (1 + 2 * z * w * h); s.x += s.v * h; }
  return s.x;
}
/* rumbo nuevo. k: 0 parado … 1 a toda velocidad; grip: agarre del suelo y del arma */
export function turn(M, heading, want, { dt, k, grip = 1 }) {
  if (M.h == null || Math.abs(wrap(heading - M.h)) > 0.05) M.om = 0; /* un muro, un golpe o un dash han cambiado el rumbo */
  const w = (CFG.wSlow + (CFG.wFast - CFG.wSlow) * k) * grip, mx = (CFG.maxSlow + (CFG.maxFast - CFG.maxSlow) * k) * grip, ac = (CFG.accSlow + (CFG.accFast - CFG.accSlow) * Math.min(1, k * 1.8)) * grip, n = Math.max(1, Math.round(dt / H)), h = dt / n;
  let d = wrap(want - heading), a = 0;
  for (let i = 0; i < n; i++) { const o = clamp((M.om + w * w * d * h) / (1 + 2 * w * h), -mx, mx); M.om = Math.abs(o) > Math.abs(M.om) || o * M.om < 0 ? clamp(o, M.om - ac * h, M.om + ac * h) : o; /* frenar, lo que pida el muelle */ a += M.om * h; d -= M.om * h; }
  return (M.h = heading + a);
}
export function halt(M) { M.om = 0; M.h = null; }

/* cuerpo. turn: giro que falta hasta el joystick (0 si no se toca); angV: giro del rumbo; acc: aceleración hacia delante; on: false al atacar, cargar, apuntar o en el aire.
 * roll y pitch salen como los usa el juego: x a la derecha, z delante */
export function body(M, { dt, turn: t, speed, angV, acc, on }) {
  M.w = clamp(M.w + (on ? dt / CFG.in : -dt / CFG.out), 0, 1); if (M.w < 1e-9) M.w = 0;
  if (!on) { t = 0; angV = 0; acc = 0; }
  const c = spring(M.chest, clamp(t * CFG.chest, -CFG.chestMax, CFG.chestMax), CFG.wChest, dt), h = spring(M.head, clamp(t * CFG.head, -CFG.headMax, CFG.headMax), CFG.wHead, dt);
  const r = spring(M.roll, -clamp(angV * speed * CFG.roll, -CFG.rollMax, CFG.rollMax), CFG.wRoll, dt), p = spring(M.pitch, clamp(acc * CFG.pitch, -CFG.pitchMax, CFG.pitchMax), CFG.wPitch, dt, CFG.zPitch), w = M.w * M.w * (3 - 2 * M.w);
  return { w, chest: c * w, head: h * w, roll: r * w, pitch: p * w };
}
/* mueve los puntos del juego: el tronco se vence desde la cadera (sin cambiar de largo) y manos, codos y hoja giran con el pecho. Los pies no se tocan */
export function applyBody(q, B) {
  if (!B.w) return q;
  const { p, ext, blade } = q, o = p.pel, c = Math.cos(B.chest), s = Math.sin(B.chest);
  const lean = (v) => { const x = v[0] - o[0], y = v[1] - o[1], z = v[2] - o[2], X = x + B.roll * y, Z = z + B.pitch * y, k = Math.sqrt((x * x + y * y + z * z) / (X * X + y * y + Z * Z || 1)); return [o[0] + X * k, o[1] + y * k, o[2] + Z * k]; };
  const rot = (v) => [v[0] * c - v[2] * s, v[1], v[0] * s + v[2] * c], nk = p.neck, n2 = lean(nk), arm = (v) => { const r = rot([v[0] - nk[0], v[1] - nk[1], v[2] - nk[2]]); return [n2[0] + r[0], n2[1] + r[1], n2[2] + r[2]]; };
  const P = { ...p, neck: n2, head: lean(p.head), hL: arm(p.hL), hR: arm(p.hR) }, E = ext && { ...ext };
  if (E) { if (E.chest) E.chest = lean(E.chest); if (E.eL) E.eL = arm(E.eL); if (E.eR) E.eR = arm(E.eR); }
  return { p: P, ext: E, blade: blade && rot(blade) };
}
if (typeof window !== 'undefined') window.SRMOTOR = { CFG, createMotor, spring, turn, halt, body, applyBody };
