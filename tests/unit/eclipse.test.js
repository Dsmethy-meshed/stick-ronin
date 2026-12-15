import { describe, it, expect } from 'vitest';
import { build, BOUND, STEP, KIT, TOP, CIRCLE } from '../../src/engine/eclipse.js';
import { createWorld } from '../../src/engine/physics.js';

const L = build();
const G = 0.5;
const R = 0.3;
const H = 1.8;
const key = (i, j, y) => `${i},${j},${y.toFixed(2)}`;
function floors(x, z) {
  if (!L.inside(x, z, 0.2)) return [];
  const near = L.boxes.filter((b) => x + R > b.x0 && x - R < b.x1 && z + R > b.z0 && z - R < b.z1);
  const ys = [0, ...near.filter((b) => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1).map((b) => b.y1)];
  return [...new Set(ys)].filter((y) => !near.some((b) => b.y1 > y + STEP && b.y0 < y + H));
}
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

describe('Eclipse del santuario roto: trazado', () => {
  it('es determinista', () => {
    const q = build();
    expect(q.P.map((p) => [p.n, p.x, p.z])).toEqual(L.P.map((p) => [p.n, p.x, p.z]));
    expect(q.boxes.length).toBe(L.boxes.length);
    expect(q.R).toEqual(L.R);
  });
  it('mide unos 60 m y ninguna caja sale del borde', () => {
    expect(BOUND).toBe(32);
    expect(Math.min(...L.R)).toBeGreaterThan(21);
    for (const b of L.boxes) for (const x of [b.x0, b.x1]) for (const z of [b.z0, b.z1]) expect(L.inside(x, z, 0.2), JSON.stringify(b)).toBe(true);
  });
  it('el claro del jefe está despejado de cajas (10 m) y el círculo ritual no estorba', () => {
    expect(L.clear).toBeGreaterThanOrEqual(10);
    for (const b of L.boxes) {
      const d = Math.hypot(Math.max(b.x0, Math.min(0, b.x1)), Math.max(b.z0, Math.min(0, b.z1)));
      expect(d, JSON.stringify(b)).toBeGreaterThanOrEqual(L.clear - 0.01);
    }
    const c = L.P.find((p) => p.n === 'circulo_ritual');
    expect(c.own.length).toBe(0);
    expect((KIT.circulo_ritual.size[0] / 2) * c.s).toBeCloseTo(CIRCLE, 0);
  });
  it('se llega andando a las dos terrazas, al pabellón y a los lados', () => {
    for (const [n, x, z, y] of [['terraza norte', 3, 16.5, TOP], ['terraza norte oeste', -7, 17, TOP], ['plinto del pabellón', 0, 19.6, TOP + 0.5], ['terraza este', 22, 0, TOP], ['terraza oeste', -22, 0, TOP]]) {
      expect(can(x, z, y), n).toBe(true);
    }
    for (const [n, x, z] of [['este', 17, 4], ['oeste', -20, -8], ['sur', 0, -18], ['detrás de los muros', 0, -22], ['sandō', 0, 8]]) expect(can(x, z, 0), n).toBe(true);
  });
  it('a ras de suelo no hay ningún hueco cerrado', () => {
    const bad = [];
    for (let i = -60; i <= 60; i++) for (let j = -60; j <= 60; j++) if (L.inside(i * G, j * G, 0.6) && floors(i * G, j * G).includes(0) && !W.has(key(i, j, 0))) bad.push([i * G, j * G]);
    expect(bad).toEqual([]);
  });
  it('la física del juego sube por la escalera a la terraza', () => {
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
    expect(go({ x: 4.4, y: 0, z: 8, vx: 0, vy: 0, vz: 0, r: 0.3, h: 1.75 }, 4.4, 15.9)).toBeCloseTo(TOP, 1);
    expect(go({ x: 14, y: 0, z: -2.6, vx: 0, vy: 0, vz: 0, r: 0.3, h: 1.75 }, 22, -2.6)).toBeCloseTo(TOP, 1);
  });
  it('sitios seguros de aparición: libres, dentro y alcanzables', () => {
    expect(L.safe.length).toBeGreaterThan(200);
    for (const [x, z] of L.safe) {
      expect(L.free(x, z, 0.5)).toBe(true);
      expect(can(x, z, 0), `${x},${z}`).toBe(true);
    }
  });
  it('el terreno es plano dentro y cae al vacío fuera', () => {
    for (const [x, z] of L.safe) expect(L.terrain(x, z)).toBeGreaterThan(-0.05);
    for (let k = 0; k < 40; k++) {
      const a = (k / 40) * 6.283;
      const d = L.rad(a) + 2.2;
      expect(L.terrain(Math.cos(a) * d, Math.sin(a) * d)).toBeLessThan(-1);
    }
  });
  it('columnas para trepar, ganchos (columnas altas) y peñascos de fondo', () => {
    expect(L.cols.length).toBeGreaterThan(14);
    for (const c of L.cols) expect(c.top).toBeGreaterThan(1.5);
    expect(L.P.filter((p) => p.n === 'columna_alta').length).toBeGreaterThanOrEqual(4);
    expect(L.P.filter((p) => p.sea).length).toBeGreaterThan(10);
  });
  it('presupuesto: menos de 180 000 triángulos si se dibujara todo lo del trazado', () => {
    let t = 0;
    for (const p of L.P) t += KIT[p.n].tris;
    expect(t).toBeLessThan(180000);
  });
});
