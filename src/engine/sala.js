/* Reglas de las salas (SRSALA): qué se puede elegir (modo, mapa, dificultad, jugadores), cuánta carga lleva el Asedio según
   cuántos sois y dónde aparece cada uno. Puro: sin dibujo ni red. Pruebas en tests/unit/sala.test.js */
export const MODES = ['duel', 'ffa', 'siege'];
/* fin de partida de los modos entre jugadores: bajas para ganar y segundos */
export const PVP = { duel: { goal: 5, time: 240, pause: 2.2 }, ffa: { goal: 10, time: 300 } };
/* dificultad del Asedio: vida y daño de los enemigos, cuántos salen y oro */
export const DIF = [
  { n: 'Fácil', hp: 0.7, dmg: 0.65, num: 0.8, gold: 0.8 },
  { n: 'Normal', hp: 1, dmg: 1, num: 1, gold: 1 },
  { n: 'Difícil', hp: 1.35, dmg: 1.3, num: 1.2, gold: 1.25 },
  { n: 'Infernal', hp: 1.8, dmg: 1.7, num: 1.45, gold: 1.6 },
];
export const MAPS = 5, MAX = 4;
const int = (v, a, b, d) => { v = Math.round(+v); return v >= a && v <= b ? v : d; };

/* deja una elección en regla: lo que falte o no exista, lo normal; open(id) = mapas abiertos (solo cuentan en el Asedio) */
export function norm(c, open) {
  c = c || {};
  const q = { mode: MODES.includes(c.mode) ? c.mode : 'ffa', map: int(c.map, 0, MAPS - 1, 0), dif: int(c.dif, 0, DIF.length - 1, 1), n: int(c.n, 1, MAX, MAX) };
  if (q.mode === 'siege' && q.map && open && !open(q.map)) q.map = 0;
  return q;
}
/* equipo del Asedio: las personas entran siempre; los aliados de la máquina rellenan hasta el número elegido */
export function team(cfg, people) {
  const p = Math.min(MAX, Math.max(1, people | 0)), n = Math.max(p, cfg.n);
  return { n, people: p, bots: n - p };
}
/* carga del Asedio: 1 = una persona con 3 aliados (el equilibrio de siempre). Una persona pesa bastante más que un aliado */
export const load = (people, bots) => 0.6 + (0.4 / 3) * bots + 0.43 * (people - 1);
export function siege(cfg, people) {
  const t = team(cfg, people), D = DIF[cfg.dif], k = load(t.people, t.bots);
  return { ...t, hp: D.hp, dmg: D.dmg, gold: D.gold, num: D.num * k, boss: D.hp * (0.45 + 0.55 * k), cap: Math.min(1.6, Math.max(0.6, D.num * k)) };
}
/* null = se puede empezar; si no, qué falta */
export function why(cfg, people) {
  if (cfg.mode === 'siege') return null;
  if (people < 2) return 'Falta gente: comparte el código';
  return cfg.mode === 'duel' && people > 2 ? 'El 1 contra 1 es para 2' : null;
}
/* de una lista de sitios [x,z,y], n lo más separados posible */
export function spread(A, n) {
  if (!A.length) return [];
  const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  let f = A[0]; for (const q of A) if (d(q, A[0]) > d(f, A[0])) f = q;
  const S = [f];
  while (S.length < n && S.length < A.length) {
    let b = null, bd = -1;
    for (const q of A) { let m = 1e9; for (const s of S) m = Math.min(m, d(q, s)); if (m > bd) { bd = m; b = q; } }
    S.push(b);
  }
  return S;
}
/* pareja del duelo: a unos `far` metros y a la misma altura */
export function facing(A, far) {
  let b = null, bs = 1e9;
  for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) {
    const p = A[i], q = A[j], s = Math.abs(Math.hypot(p[0] - q[0], p[1] - q[1]) - far) + 3 * Math.abs(p[2] - q[2]) + 0.05 * Math.hypot(p[0] + q[0], p[1] + q[1]);
    if (s < bs) { bs = s; b = [p, q]; }
  }
  return b || [A[0], A[0]];
}

if (typeof window !== 'undefined') window.SRSALA = { MODES, PVP, DIF, MAPS, MAX, norm, team, load, siege, why, spread, facing };
