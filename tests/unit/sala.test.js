import { describe, it, expect } from 'vitest';
import { norm, team, load, siege, why, spread, facing, DIF, rec, row, unrow, ledger, waiting, clock, reel, packTrail, unpackTrail } from '../../src/engine/sala.js';

describe('elección de la sala', () => {
  it('arregla lo que falta o no existe', () => {
    expect(norm(null)).toEqual({ mode: 'ffa', map: 0, dif: 1, n: 4 });
    expect(norm({ mode: 'x', map: 9, dif: -1, n: 7 })).toEqual({ mode: 'ffa', map: 0, dif: 1, n: 4 });
    expect(norm({ mode: 'duel', map: '3', dif: 2, n: 1 })).toEqual({ mode: 'duel', map: 3, dif: 2, n: 1 });
  });
  it('el Asedio solo deja mapas abiertos; entre jugadores valen todos', () => {
    const shut = () => false;
    expect(norm({ mode: 'siege', map: 2 }, shut).map).toBe(0);
    expect(norm({ mode: 'siege', map: 2 }, () => true).map).toBe(2);
    expect(norm({ mode: 'ffa', map: 2 }, shut).map).toBe(2);
  });
  it('las personas entran siempre y los aliados rellenan', () => {
    expect(team({ n: 4 }, 1)).toEqual({ n: 4, people: 1, bots: 3 });
    expect(team({ n: 1 }, 1)).toEqual({ n: 1, people: 1, bots: 0 });
    expect(team({ n: 2 }, 3)).toEqual({ n: 3, people: 3, bots: 0 });
  });
  it('una persona con 3 aliados en Normal es el Asedio de siempre', () => {
    const s = siege({ n: 4, dif: 1 }, 1);
    for (const k of ['hp', 'dmg', 'num', 'boss', 'gold']) expect(s[k]).toBeCloseTo(1, 6);
  });
  it('más gente y más dificultad, más carga', () => {
    expect(load(1, 0)).toBeLessThan(load(1, 1)); expect(load(1, 3)).toBeLessThan(load(2, 2)); expect(load(3, 1)).toBeLessThan(load(4, 0));
    for (let i = 1; i < DIF.length; i++) for (const k of ['hp', 'dmg', 'num', 'gold']) expect(DIF[i][k]).toBeGreaterThan(DIF[i - 1][k]);
  });
  it('cuándo se puede empezar', () => {
    expect(why({ mode: 'siege' }, 1)).toBe(null); expect(why({ mode: 'ffa' }, 1)).toBeTruthy(); expect(why({ mode: 'ffa' }, 4)).toBe(null);
    expect(why({ mode: 'duel' }, 2)).toBe(null); expect(why({ mode: 'duel' }, 3)).toBeTruthy();
  });
});
describe('sitios de aparición', () => {
  const A = []; for (let x = -18; x <= 18; x += 2) for (let z = -18; z <= 18; z += 2) A.push([x, z, x > 0 ? 2 : 0]);
  it('separados', () => {
    const S = spread(A, 6); expect(S.length).toBe(6);
    for (let i = 0; i < 6; i++) for (let j = 0; j < i; j++) expect(Math.hypot(S[i][0] - S[j][0], S[i][1] - S[j][1])).toBeGreaterThan(9);
  });
  it('el duelo: a la distancia pedida y a la misma altura', () => {
    const [p, q] = facing(A, 16); expect(Math.hypot(p[0] - q[0], p[1] - q[1])).toBeCloseTo(16, 0); expect(p[2]).toBe(q[2]);
  });
});

describe('Asedio entre amigos', () => {
  const e = { nid: 7, x: 1.234, y: 0.5, z: -3.456, yaw: 7, vx: 1, hp: 12, yr: 3, st: 'walk', stT: 0, s: 1.1, kind: 'oni', alive: true, stun: 0, blobs: [1], col: {}, malo: NaN, web: null };
  it('la ficha lleva solo datos sencillos, sin sitio ni objetos', () => {
    const r = rec(e); expect(r).toEqual({ id: 7, hp: 12, yr: 3, st: 'walk', stT: 0, s: 1.1, kind: 'oni', stun: 0 }); expect(JSON.parse(JSON.stringify(r))).toEqual(r);
  });
  it('la foto manda solo lo que cambia y vale por sí sola', () => {
    const r = rec(e); expect(row(e, r)).toHaveLength(5);
    const q = JSON.parse(JSON.stringify(row({ ...e, hp: 4, st: 'wind', stT: 0.85 }, r, { gr: 1, no: undefined }))), o = unrow(q, r);
    expect(q[5]).toEqual({ gr: 1, hp: 4, st: 'wind', stT: 0.85 }); expect(o.set).toMatchObject({ hp: 4, st: 'wind', yr: 3, s: 1.1 }); expect(o.ex).toEqual({ gr: 1 });
    expect(o.x).toBeCloseTo(1.23, 5); expect(o.yaw).toBeCloseTo(7 - 2 * Math.PI, 1); expect(unrow(row(e, r), r).set.hp).toBe(12);
  });
  it('un golpe propio no se cuenta dos veces ni desaparece mientras viaja', () => {
    const L = ledger(); L.add(7, 'd', 2); L.add(7, 'd', 1); expect(L.owed(7, 'd')).toBe(3);
    const a = L.flush(); expect(a).toEqual({ s: 1, l: [[7, { d: 3 }]] }); expect(L.flush()).toBe(null); L.add(7, 'd', 5); L.flush();
    expect(L.owed(7, 'd')).toBe(8); L.ack(1); expect(L.owed(7, 'd')).toBe(5); expect(L.owed(8, 'd')).toBe(0); L.ack(2); expect(L.owed(7, 'd')).toBe(0);
  });
  it('se espera a quien falta por estar listo', () => {
    expect(waiting(['a', 'b'], new Set(['a']))).toEqual(['b']); expect(waiting(['a'], new Set(['a', 'x']))).toBe(null);
  });
});

describe('lo que hace el compañero, visto en otro móvil', () => {
  /* mensajes cada 70 ms que tardan 90-190: el instante que se enseña debe avanzar a ritmo parejo */
  const run = (lag) => { const C = clock(), M = []; for (let n = 0; n < 6000; n += 70) M.push([n + 5000, n + lag()]); M.sort((a, b) => a[1] - b[1]);
    let last = null, min = 1e9, max = 0, dry = 0, seen = -1, k = 0; for (let t = 0; t < 6000; t += 16) { while (k < M.length && M[k][1] <= t) { C.at(M[k][0], t); seen = Math.max(seen, M[k++][0]); } const T = C.time(t); if (T !== null && t > 1500) { if (last !== null) { min = Math.min(min, T - last); max = Math.max(max, T - last); } if (T > seen) dry++; last = T; } }
    return { min, max, dry, D: C.delay }; };
  it('va a ritmo parejo aunque los mensajes lleguen a saltos', () => {
    let i = 0; const r = run(() => 90 + [0, 60, 15, 100, 30, 5][i++ % 6]);
    expect(r.min).toBeGreaterThan(9); expect(r.max).toBeLessThan(19); expect(r.dry).toBeLessThan(6); expect(r.D).toBeLessThan(240);
  });
  it('con buena conexión casi no espera', () => { const r = run(() => 20); expect(r.D).toBeLessThan(100); expect(r.dry).toBe(0); });
  it('se recoloca si el otro móvil reinicia su reloj', () => { const C = clock(); C.at(1000, 0); C.at(90000, 100); expect(Math.abs(C.time(100) - 90000)).toBeLessThan(200); });
  it('la estela viaja una sola vez, sin puntos casi repetidos, y vuelve igual', () => {
    const tr = [], S = new Map(); for (let i = 0; i < 20; i++) tr.push({ id: 7, w: 1, t: i * 0.01, u: i * 0.05, a: [0, 1, 0], b: [i * 0.1, 1, 0] });
    const L = unpackTrail(JSON.parse(JSON.stringify(packTrail(tr, 0.2, S)))); expect(L.length).toBeGreaterThan(7); expect(L.length).toBeLessThan(13); expect(L[0]).toMatchObject({ id: 7, w: 1, age: 200, a: [0, 1, 0], b: [0, 1, 0] });
    expect(packTrail(tr, 0.2, S)).toEqual([]); tr.push({ id: 8, w: 0.7, t: 0.2, a: [0, 0, 0], b: [1, 1, 1] }); expect(unpackTrail(packTrail(tr, 0.2, S))).toEqual([{ id: 8, w: 0.7, age: 0, a: [0, 0, 0], b: [1, 1, 1], u: null }]);
  });
  it('un golpe sin confirmar se vuelve a mandar hasta que se confirma', () => {
    const L = ledger(); L.add(3, 'd', 2); const a = L.flush(); L.add(3, 'd', 1); const b = L.flush(); expect(L.pend().map((q) => q.s)).toEqual([a.s, b.s]); L.ack(a.s); expect(L.pend().map((q) => q.s)).toEqual([b.s]);
  });
});

describe('fotos de los enemigos en el móvil invitado', () => {
  /* un zombi que anda a 3 m/s, una foto cada 100 ms, por una red que las suelta a ráfagas */
  const walk = (lag) => { const now = performance.now, R = reel(), M = []; let t = 0; performance.now = () => t;
    try { for (let n = 0; n < 9000; n += 100) M.push([n, lag(n)]); let due = 0; for (const m of M) { due = Math.max(due, m[0] + m[1]); m[2] = due; }
      let last = null, max = 0, back = 0; for (t = 0; t < 9000; t += 16) { while (M.length && M[0][2] <= t) { const m = M.shift(); R.push(m[0] + 777, { x: m[0] * 0.003 }, true); }
        R.due(t); const [a, b, u] = R.mix(); if (!a) continue; const x = a.m.x + (b ? (b.m.x - a.m.x) * u : 0); if (last !== null && t > 2500) { const v = (x - last) / 0.016; max = Math.max(max, v); if (v < -1e-6) back++; } last = x; }
      return { max, back }; } finally { performance.now = now; } };
  it('anda a su paso aunque lleguen a tirones', () => { const r = walk((n) => 80 + ((n * 7919) % 50) + (n % 2100 < 100 ? 220 : 0)); expect(r.back).toBe(0); expect(r.max).toBeLessThan(5); });
  it('con red buena va clavado', () => { const r = walk(() => 40); expect(r.back).toBe(0); expect(r.max).toBeLessThan(3.6); });
  it('lo fechado sale en su orden, y todo al vaciar', () => { const R = reel(); R.push(20, 'b', false); R.push(10, 'a', false); expect(R.flush().map((q) => q.m)).toEqual(['a', 'b']); expect(R.mix()[1]).toBe(null); });
});
