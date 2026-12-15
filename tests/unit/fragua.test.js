import { describe, it, expect } from 'vitest';
import { build, BOUND, STEP, SLAG, KIT } from '../../src/engine/fragua.js';
import { createWorld } from '../../src/engine/physics.js';

const L = build();
const G = 0.5;
const R = 0.3;
const H = 1.8;
const key = (i, j, y) => `${i},${j},${y.toFixed(2)}`;
/* alturas donde cabe un cuerpo en (x,z): suelo y tapas de caja con 1,8 m libres encima */
function floors(x, z) {
  if (!L.inside(x, z, 0.2)) return [];
  const near = L.boxes.filter((b) => x + R > b.x0 && x - R < b.x1 && z + R > b.z0 && z - R < b.z1);
  const ys = [0, ...near.filter((b) => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1).map((b) => b.y1)];
  return [...new Set(ys)].filter((y) => !near.some((b) => b.y1 > y + STEP && b.y0 < y + H));
}
/* relleno andando: sube como mucho un escalón en cajas que se suben (st) y baja lo que sea */
function walk(sx, sz) {
  const seen = new Set([key(sx / G, sz / G, 0)]);
  const Q = [[sx / G, sz / G, 0]];
  const st = L.boxes.filter((b) => b.st);
  while (Q.length) {
    const [i, j, y] = Q.pop();
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = (i + a) * G;
      const z = (j + b) * G;
      for (const f of floors(x, z)) {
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

describe('Fragua volcánica: trazado', () => {
  it('es determinista', () => {
    const q = build();
    expect(q.P.map((p) => [p.n, p.x, p.z])).toEqual(L.P.map((p) => [p.n, p.x, p.z]));
    expect(q.boxes.length).toBe(L.boxes.length);
    expect(q.R).toEqual(L.R);
    expect(q.zones).toEqual(L.zones);
  });
  it('mide unos 64 m y ninguna caja sale del borde', () => {
    expect(BOUND).toBe(32);
    expect(Math.min(...L.R)).toBeGreaterThan(22);
    for (const b of L.boxes) for (const x of [b.x0, b.x1]) for (const z of [b.z0, b.z1]) expect(L.inside(x, z, 0.2), JSON.stringify(b)).toBe(true);
  });
  it('la plaza del centro está despejada (18 m)', () => {
    expect(L.clear).toBeGreaterThanOrEqual(9);
    for (const b of L.boxes) {
      const d = Math.hypot(Math.max(b.x0, Math.min(0, b.x1)), Math.max(b.z0, Math.min(0, b.z1)));
      if (b.y0 < 2) expect(d, JSON.stringify(b)).toBeGreaterThanOrEqual(7.5);
    }
    for (const z of L.zones) expect(Math.hypot(Math.max(z.x0, Math.min(0, z.x1)), Math.max(z.z0, Math.min(0, z.z1)))).toBeGreaterThan(9);
  });
  it('los canales de escoria tienen zona: 5 + 2 + 5 rectas y una esquina de 2 tramos', () => {
    expect(L.zones.length).toBe(5 + 5 + 2 + 2);
    for (const z of L.zones) expect(z.t).toBe('escoria');
  });
  it('slag() distingue el fondo del canal, el borde y el suelo', () => {
    const z = L.zones[0];
    const cx = (z.x0 + z.x1) / 2;
    const cz = (z.z0 + z.z1) / 2;
    expect(L.slag(cx, 0.3, cz)).toBeTruthy();
    expect(L.slag(cx, 0.9, cz)).toBeNull(); // encima del borde, no
    expect(L.slag(cx + 3, 0.3, cz)).toBeNull();
    expect(SLAG.reach).toBeGreaterThan(0);
  });
  it('se llega andando a las terrazas, a los puentes y al otro lado de cada canal', () => {
    for (const [n, x, z, y] of [['terraza norte', 3, 16.5, 2.4], ['terraza norte oeste', -7, 17, 2.4], ['terraza este', 24, 0, 2.4], ['puente este 1', 17.5, -12, 1.0], ['puente este 2', 17.5, 1.4, 1.0], ['puente oeste 1', -17.5, 10, 1.0], ['puente oeste 2', -17.5, -1.5, 1.0], ['puente sur', -9, -10.5, 1.0]]) {
      expect(can(x, z, y), n).toBe(true);
    }
    for (const [n, x, z] of [['este lejos', 24, -12], ['oeste lejos', -22, -4], ['oeste norte', -23.5, 13]]) expect(can(x, z, 0), n).toBe(true);
  });
  it('a ras de suelo no hay ningún hueco cerrado fuera de los canales', () => {
    const bad = [];
    for (let i = -60; i <= 60; i++) for (let j = -60; j <= 60; j++) if (L.inside(i * G, j * G, 0.6) && floors(i * G, j * G).includes(0) && !L.slag(i * G, 0.2, j * G, 1.3) && !W.has(key(i, j, 0))) bad.push([i * G, j * G]);
    expect(bad).toEqual([]);
  });
  it('la física del juego sube por la escalera a la terraza y cruza el puente', () => {
    const ground = { x0: -40, x1: 40, z0: -40, z1: 40, y0: -1, y1: 0 };
    const boxes = [ground, ...L.boxes];
    const w = createWorld(() => boxes, () => ground, () => BOUND);
    const go = (o, tx, tz) => {
      for (let i = 0; i < 500 && Math.hypot(tx - o.x, tz - o.z) > 0.3; i++) {
        const d = Math.hypot(tx - o.x, tz - o.z);
        o.vx = ((tx - o.x) / d) * 5;
        o.vz = ((tz - o.z) / d) * 5;
        o.vy = Math.max(o.vy - 24 / 60, -30);
        w.moveBody(o);
      }
      return o.y;
    };
    const o = { x: 4.4, y: 0, z: 8, vx: 0, vy: 0, vz: 0, r: 0.3, h: 1.75 };
    expect(go(o, 4.4, 16.5)).toBeCloseTo(2.4, 1);
    const p = { x: 13, y: 0, z: -12, vx: 0, vy: 0, vz: 0, r: 0.3, h: 1.75 };
    expect(go(p, 17.5, -12)).toBeCloseTo(1.0, 1);
    expect(go(p, 24.6, -12)).toBeCloseTo(0, 1);
  });
  it('sitios seguros de aparición: libres, dentro, fuera de la escoria y alcanzables', () => {
    expect(L.safe.length).toBeGreaterThan(150);
    for (const [x, z] of L.safe) {
      expect(L.free(x, z, 0.5)).toBe(true);
      expect(L.slag(x, 0.2, z), `${x},${z}`).toBeNull();
      expect(can(x, z, 0), `${x},${z}`).toBe(true);
    }
  });
  it('el terreno es plano dentro y cae a la lava fuera', () => {
    for (const [x, z] of L.safe) expect(L.terrain(x, z)).toBeGreaterThan(-0.05);
    for (let k = 0; k < 40; k++) {
      const a = (k / 40) * 6.283;
      const d = L.rad(a) + 2.2;
      expect(L.terrain(Math.cos(a) * d, Math.sin(a) * d)).toBeLessThan(-1);
    }
  });
  it('columnas para trepar: terrazas con todas sus caras y tope a su tapa', () => {
    expect(L.cols.length).toBeGreaterThan(14);
    for (const c of L.cols) expect(c.top).toBeGreaterThan(2);
  });
  it('presupuesto: menos de 180 000 triángulos si se dibujara todo lo del trazado', () => {
    let t = 0;
    for (const p of L.P) t += KIT[p.n].tris;
    expect(t).toBeLessThan(180000);
  });
});
