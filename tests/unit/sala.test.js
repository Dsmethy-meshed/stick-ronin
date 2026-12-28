import { describe, it, expect } from 'vitest';
import { norm, team, load, siege, why, spread, facing, DIF } from '../../src/engine/sala.js';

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
