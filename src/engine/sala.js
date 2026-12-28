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

/* ---------- Asedio entre amigos: manda el anfitrión ----------
   Cada enemigo tiene una ficha (lo fijo, se manda una vez) y unas 10 veces por segundo va una foto con sitio, giro y lo que ha
   cambiado respecto a la ficha. Cada foto vale por sí sola: si una se pierde, la siguiente lo arregla. */
const SKIP = new Set(['x', 'y', 'z', 'vx', 'vy', 'vz', 'yaw', 't', 'ph', 'walkT', 'alive', 'hurtT', 'iaiT', 'nid']);
/* lo que cambia y hace falta para dibujar o pegar */
export const DYN = ['st', 'stT', 'hp', 'maxHp', 'yr', 'yrMax', 'stun', 'spawnT', 'atkWind', 'atkAnim', 'stumT', 'mass', 'scr', 'pitch', 'reachUp', 'grounded', 'onGround', 'climbT', 'po', 'phase', 'zt', 'champ', 's', 'h', 'r', 'second'];
const r3 = (v) => Math.round(v * 1000) / 1000, cm = (v) => Math.round(v * 100);
const plain = (v) => typeof v === 'string' || typeof v === 'boolean' || (typeof v === 'number' && Number.isFinite(v));
const val = (v) => (typeof v === 'number' ? r3(v) : v);
export function rec(e) { const o = { id: e.nid }; for (const k in e) if (!SKIP.has(k) && plain(e[k])) o[k] = val(e[k]); return o; }
/* fila de la foto: [id, x, y, z, giro (cm y centésimas), cambios?]; ex = extras que calcula el juego */
export function row(e, r, ex) {
  const d = { ...ex }; for (const k of DYN) { const v = e[k]; if (plain(v) && val(v) !== r[k]) d[k] = val(v); }
  const q = [e.nid, cm(e.x), cm(e.y), cm(e.z), cm(Math.atan2(Math.sin(e.yaw), Math.cos(e.yaw)))];
  for (const k in d) { if (d[k] !== undefined) { q.push(d); break; } } return q;
}
export function unrow(q, r) {
  const d = q[5] || {}, o = { id: q[0], x: q[1] / 100, y: q[2] / 100, z: q[3] / 100, yaw: q[4] / 100, set: {}, ex: {} };
  for (const k of DYN) { const v = d[k] !== undefined ? d[k] : r[k]; if (v !== undefined) o.set[k] = v; }
  for (const k in d) if (!DYN.includes(k)) o.ex[k] = d[k]; return o;
}
/* cuentas de los golpes propios: lo que el anfitrión aún no ha contado se resta de la vida que manda */
export function ledger() {
  let cur = {}, sent = [], seq = 0;
  const at = (id) => cur[id] || (cur[id] = {});
  return {
    get next() { return seq + 1; }, /* número con el que saldrá lo que se apunte ahora */
    at, add(id, k, v) { const o = at(id); o[k] = (o[k] || 0) + v; },
    flush() { const l = Object.entries(cur).map(([id, o]) => { const q = { ...o }; for (const k in q) if (typeof q[k] === 'number') q[k] = r3(q[k]); return [+id, q]; }); if (!l.length) return null; cur = {}; sent.push({ s: ++seq, l }); if (sent.length > 200) sent.shift(); return { s: seq, l }; },
    ack(s) { sent = sent.filter((q) => q.s > s); },
    pend(n = 8) { return sent.slice(-n); },   /* lo mandado y aún sin confirmar: por relevo se repite hasta que llega */
    owed(id, k) { let n = (cur[id] && cur[id][k]) || 0; for (const q of sent) for (const [i, o] of q.l) if (i === id) n += o[k] || 0; return n; },
  };
}
/* a quién se espera: null = ya están todos */
export const waiting = (ids, ready) => { const L = ids.filter((i) => !ready.has(i)); return L.length ? L : null; };

/* reloj de reproducción de otro móvil: los mensajes llegan a saltos, así que se enseña lo suyo un pelín más tarde y a ritmo parejo.
   at(n, now): llegó algo fechado n (ms de su reloj); time(now): qué instante suyo toca dibujar */
/* hold: cuánto recuerda los atascos; slack: margen sobre lo que tarda en llegar el siguiente */
export function clock(min = 60, max = 340, hold = 0.985, slack = 1.1) {
  let off = null, jit = 0, gap = 60, T = null, ln = null, lt = 0;
  const goal = () => Math.min(max, Math.max(min, gap * slack + jit));
  return {
    at(n, now) { const d = now - n; if (off === null || Math.abs(d - off) > 2000) { off = d; jit = 0; T = null; ln = null; } else off = d < off ? d : off + (d - off) * 0.004;
      jit = Math.max(d - off, jit * hold); if (ln !== null && n > ln) gap += (Math.min(400, n - ln) - gap) * 0.1; ln = n; },
    /* se acerca a su sitio acelerando o frenando un poco, nunca a saltos (salvo que se quede muy lejos) */
    time(now) { if (off === null) return null; const w = now - off - goal(), dt = Math.max(0, now - lt); lt = now;
      if (T === null || Math.abs(w - T - dt) > 600) T = w; else T += dt * Math.min(1.15, Math.max(0.7, 1 + (w - T - dt) / 250)); return T; },
    get delay() { return off === null ? 0 : lt - off - T; },
  };
}
/* fotos de los enemigos en el móvil invitado: se guardan con la hora del anfitrión y se pasan a su ritmo. push(n, m, foto): llegó algo
   fechado n; due(now): lo que ya toca, en orden; mix(): [antes, después, cuánto] para colocar a cada uno entre dos fotos de verdad,
   sin adivinar por dónde irá (adivinar con fotos que llegan juntas los hacía volar) */
export function reel(min = 120, max = 420) {
  const ck = clock(min, max, 0.997, 1.3), Q = []; let last = null, next = null, T = null;
  return {
    push(n, m, shot) { if (shot) ck.at(n, performance.now()); let i = Q.length; while (i && Q[i - 1].n > n) i--; Q.splice(i, 0, { n, m, shot: !!shot }); },
    due(now) { T = ck.time(now); const o = []; while (Q.length && (T !== null && Q[0].n <= T || Q.length > 60)) { const q = Q.shift(); if (q.shot) last = q; o.push(q); } next = Q.find((q) => q.shot) || null; return o; },
    flush() { const o = Q.splice(0); for (const q of o) if (q.shot) last = q; next = null; return o; },
    mix() { return last && next && next.n > last.n ? [last, next, Math.min(1, Math.max(0, (T - last.n) / (next.n - last.n)))] : [last, null, 0]; },
    get delay() { return ck.delay; }, get time() { return T; },
  };
}
/* estela del arma para mandarla: solo los puntos nuevos y sin los que casi se repiten. seen guarda el último de cada pincelada.
   Devuelve [[id, ancho, [ms de antigüedad, ax, ay, az, bx, by, bz (cm), avance u ×100 (−1 = sin él), …]], …] */
export function packTrail(trail, time, seen, step = 0.2) {
  const G = new Map(); let i = trail.length; while (i > 0 && !trail[i - 1].sn) i--;
  for (; i < trail.length; i++) { const q = trail[i], l = seen.get(q.id); q.sn = 1; if (l && Math.hypot(q.b[0] - l[0], q.b[1] - l[1], q.b[2] - l[2]) < step) continue; seen.set(q.id, q.b);
    let g = G.get(q.id); if (!g) G.set(q.id, g = [q.id, q.w ?? 1, []]); g[2].push(Math.round((time - q.t) * 1000), ...q.a.map(cm), ...q.b.map(cm), q.u == null ? -1 : cm(q.u)); }
  while (seen.size > 12) seen.delete(seen.keys().next().value); return [...G.values()];
}
export function unpackTrail(L) {
  const o = []; for (const [id, w, v] of L || []) for (let i = 0; i + 7 < v.length; i += 8) o.push({ id, w, age: v[i], a: [v[i + 1] / 100, v[i + 2] / 100, v[i + 3] / 100], b: [v[i + 4] / 100, v[i + 5] / 100, v[i + 6] / 100], u: v[i + 7] < 0 ? null : v[i + 7] / 100 }); return o;
}
if (typeof window !== 'undefined') window.SRSALA = { MODES, PVP, DIF, MAPS, MAX, norm, team, load, siege, why, spread, facing, DYN, rec, row, unrow, ledger, waiting, clock, reel, packTrail, unpackTrail };
