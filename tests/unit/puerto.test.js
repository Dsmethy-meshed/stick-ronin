import { describe, it, expect, vi } from 'vitest';
/* cuentan mucho: con el equipo cargado pasan de los 5 s que da vitest y fallaban a ratos (r0-4) */
vi.setConfig({ testTimeout: 60000 });
import { build, tideStep, tideWave, wet, TIDE, BOUND, STEP } from '../../src/engine/puerto.js';
import { createWorld } from '../../src/engine/physics.js';

const L = build();
const G = 0.5;
const R = 0.3;
const H = 1.8;
const key = (i, j, y) => `${i},${j},${y.toFixed(2)}`;
/* alturas donde cabe un cuerpo en (x,z): playa y tapas de caja con 1,8 m libres encima */
function floors(x, z, planks = true) {
  if (!L.inside(x, z, 0.2)) return [];
  const near = L.boxes.filter((b) => (planks || !b.brk) && x + R > b.x0 && x - R < b.x1 && z + R > b.z0 && z - R < b.z1);
  const ys = [0, ...near.filter((b) => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1).map((b) => b.y1)];
  return [...new Set(ys)].filter((y) => !near.some((b) => b.y1 > y + STEP && b.y0 < y + H));
}
/* relleno andando: sube como mucho un escalón en cajas que se suben (st) y baja lo que sea (por eso se apunta también la vuelta) */
function walk(sx, sz, planks = true) {
  const seen = new Set([key(sx / G, sz / G, 0)]);
  const Q = [[sx / G, sz / G, 0]];
  const st = L.boxes.filter((b) => b.st && (planks || !b.brk));
  while (Q.length) {
    const [i, j, y] = Q.pop();
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = (i + a) * G;
      const z = (j + b) * G;
      for (const f of floors(x, z, planks)) {
        if (f > y + 1e-6) {
          if (f - y > STEP) continue;
          if (!st.some((q) => Math.abs(q.y1 - f) < 1e-6 && x >= q.x0 && x <= q.x1 && z >= q.z0 && z <= q.z1)) continue;
        }
        const k = key(i + a, j + b, f);
        if (!seen.has(k)) {
          seen.add(k);
          Q.push([i + a, j + b, f]);
        }
      }
    }
  }
  return seen;
}
const W = walk(0, 0);
const can = (x, z, y) => W.has(key(Math.round(x / G), Math.round(z / G), y));

describe('Puerto Fantasma: trazado', () => {
  it('es determinista', () => {
    const q = build();
    expect(q.P.map((p) => [p.n, p.x, p.z])).toEqual(L.P.map((p) => [p.n, p.x, p.z]));
    expect(q.boxes.length).toBe(L.boxes.length);
    expect(q.R).toEqual(L.R);
  });
  it('mide unos 64 m y ninguna caja sale del mapa ni del borde', () => {
    expect(BOUND).toBe(32);
    expect(Math.min(...L.R)).toBeGreaterThan(22);
    for (const b of L.boxes) for (const x of [b.x0, b.x1]) for (const z of [b.z0, b.z1]) expect(L.inside(x, z, b.nest ? 0 : 0.2), JSON.stringify(b)).toBe(true);
  });
  it('la plaza del centro está despejada (18 m)', () => {
    expect(L.clear).toBeGreaterThanOrEqual(9);
    for (const b of L.boxes) {
      const d = Math.hypot(Math.max(b.x0, Math.min(0, b.x1)), Math.max(b.z0, Math.min(0, b.z1)));
      if (b.y0 < 2) expect(d, JSON.stringify(b)).toBeGreaterThanOrEqual(9);
    }
  });
  it('se llega andando a los muelles, a las cubiertas, a la proa partida y detrás de los barcos', () => {
    for (const [n, x, z, y] of [['muelle oeste', -13, 5, 1.2], ['muelle oeste sur', -13, -6, 1.2], ['muelle este', 13.5, 5, 1.2], ['muelle sur', 7, -11, 1.2], ['barco A', -10, 15.5, 2.4], ['proa A', -3, 16.5, 2.4], ['barco B', 10, 17, 2.4], ['proa B', 4, 18, 2.4], ['proa partida', 8, -19, 2.4], ['detrás de los barcos', -4, 22.5, 0], ['playa este', 25.5, 1.5, 0], ['playa oeste', -25.5, -1.5, 0], ['playa sur', 4, -25, 0]]) expect(can(x, z, y), n).toBe(true);
  });
  it('a ras de playa no hay ningún hueco cerrado', () => {
    const bad = [];
    for (let i = -60; i <= 60; i++) for (let j = -60; j <= 60; j++) if (L.inside(i * G, j * G, 0.6) && floors(i * G, j * G).includes(0) && !W.has(key(i, j, 0))) bad.push([i * G, j * G]);
    expect(bad).toEqual([]);
  });
  it('con la plancha rota se sigue llegando a los dos barcos', () => {
    const w = walk(0, 0, false);
    for (const [x, z] of [[-10, 15.5], [10, 17]]) expect(w.has(key(x / G, z / G, 2.4))).toBe(true);
  });
  it('la física del juego sube de la playa al barco por la pasarela', () => {
    const ground = { x0: -40, x1: 40, z0: -40, z1: 40, y0: -1, y1: 0 };
    const boxes = [ground, ...L.boxes];
    const w = createWorld(() => boxes, () => ground, () => BOUND);
    const go = (o, tx, tz) => {
      for (let i = 0; i < 400 && Math.hypot(tx - o.x, tz - o.z) > 0.3; i++) {
        const d = Math.hypot(tx - o.x, tz - o.z);
        o.vx = ((tx - o.x) / d) * 5;
        o.vz = ((tz - o.z) / d) * 5;
        o.vy = Math.max(o.vy - 24 / 60, -30);
        w.moveBody(o);
      }
      return o.y;
    };
    const o = { x: -6, y: 0, z: 7, vx: 0, vy: 0, vz: 0, r: 0.3, h: 1.75 };
    expect(go(o, -6, 15.4)).toBeCloseTo(2.4, 1);
    expect(go(o, -3, 17.4)).toBeCloseTo(2.4, 1);
    expect(go(o, 4.5, 17.5)).toBeCloseTo(2.4, 1);
    const p = { x: -13, y: 0, z: -13, vx: 0, vy: 0, vz: 0, r: 0.3, h: 1.75 };
    expect(go(p, -13, 0)).toBeCloseTo(1.2, 1);
  });
  it('anillo de mástiles: cada cofa está a tiro de gancho de la siguiente, sin nada en medio', () => {
    const ground = { x0: -40, x1: 40, z0: -40, z1: 40, y0: -1, y1: 0 };
    const boxes = [ground, ...L.boxes];
    const w = createWorld(() => boxes, () => ground, () => BOUND);
    const M = L.masts;
    expect(M.length).toBeGreaterThanOrEqual(8);
    M.forEach((a, i) => {
      const b = M[(i + 1) % M.length];
      const d = Math.hypot(a.x - b.x, a.z - b.z);
      expect(d - 1.3, `${i}`).toBeLessThan(14); // saltas hacia él: 1,3 m como mínimo antes de lanzar
      const k = 1.3 / d; // ya fuera de la cofa, cayendo
      const from = [a.x + (b.x - a.x) * k, b.y - 2.2, a.z + (b.z - a.z) * k];
      const to = [b.x - (b.x - a.x) * (1.6 / d), b.y - 0.15, b.z - (b.z - a.z) * (1.6 / d)];
      expect(w.losClear(from, to), `visión ${i}`).toBe(true);
    });
  });
  it('sitios seguros de aparición: libres, dentro y alcanzables', () => {
    expect(L.safe.length).toBeGreaterThan(150);
    for (const [x, z] of L.safe) {
      expect(L.free(x, z, 0.5)).toBe(true);
      expect(can(x, z, 0), `${x},${z}`).toBe(true);
    }
  });
  it('el terreno es plano dentro y baja al mar fuera', () => {
    for (const [x, z] of L.safe) expect(L.terrain(x, z)).toBeGreaterThan(-0.05);
    for (let k = 0; k < 40; k++) {
      const a = k / 40 * 6.283;
      const d = L.rad(a) + 2.2;
      expect(L.terrain(Math.cos(a) * d, Math.sin(a) * d)).toBeLessThan(TIDE.low);
    }
  });
});
describe('Puerto Fantasma: marea', () => {
  it('sube en 4 s, cubre el suelo y deja secos muelles y cubiertas', () => {
    let v = TIDE.low;
    let n = 0;
    while (v < TIDE.high) {
      v = tideStep(v, true, 1 / 60);
      n++;
    }
    expect(n / 60).toBeCloseTo(4, 1);
    expect(wet(v, 0)).toBe(true);
    expect(wet(v, 1.2)).toBe(false);
    expect(wet(v, 2.4)).toBe(false);
    expect(wet(TIDE.low, 0)).toBe(false);
    for (let i = 0; i < 300; i++) v = tideStep(v, false, 1 / 60);
    expect(v).toBe(TIDE.low);
  });
  it('solo en oleadas múltiplo de 5', () => {
    expect([0, 1, 4, 5, 6, 10, 15].map(tideWave)).toEqual([false, false, false, true, false, true, true]);
  });
});
