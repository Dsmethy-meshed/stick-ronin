import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
/* Kanabō del Ō-oni (27 dic 2026): el mismo estilo que el del rōnin, más bruto. Se mira el archivo que carga el juego. */
const RIG = JSON.parse(readFileSync('models/kanabo_rig.json', 'utf8')), glb = readFileSync('models/kanabo.glb');
const jl = glb.readUInt32LE(12), js = JSON.parse(glb.subarray(20, 20 + jl).toString()), bin = glb.subarray(28 + jl), pr = js.meshes[0].primitives[0];
const acc = (i) => { const a = js.accessors[i], v = js.bufferViews[a.bufferView], n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type], [sz, rd, k] = { 5126: [4, 'readFloatLE', 1], 5121: [1, 'readUInt8', 255], 5123: [2, 'readUInt16LE', 65535], 5125: [4, 'readUInt32LE', 1] }[a.componentType], st = v.byteStride || sz * n, o = (v.byteOffset || 0) + (a.byteOffset || 0); return Array.from({ length: a.count }, (_, j) => Array.from({ length: n }, (_, c) => bin[rd](o + j * st + c * sz) / (a.normalized ? k : 1))); };
const P = acc(pr.attributes.POSITION), I = acc(pr.indices).map((q) => q[0]), pal = acc(pr.attributes.COLOR_0).map((c) => Math.round(c[3] * 63)), r = (p) => Math.hypot(p[0], p[2]);
const of = (k) => P.filter((_, i) => pal[i] === k), [IRON, SPIKE, GRIP] = [0, 1, 2];
describe('kanabō del Ō-oni', () => {
  it('tiene hierro, pinchos claros y mango rojo, no un solo color', () => {
    expect(RIG.pal?.length).toBe(3); for (const k of [IRON, SPIKE, GRIP]) expect(of(k).length).toBeGreaterThan(20);
    const [i, s, g] = RIG.pal.map((h) => [1, 3, 5].map((j) => parseInt(h.slice(j, j + 2), 16))); expect(Math.min(...s)).toBeGreaterThan(Math.max(...i) * 1.8); expect(g[0]).toBeGreaterThan(g[1] * 2);
  });
  it('mide lo mismo: la mano en el 0 y la punta en el 1 (2,7 m)', () => { expect(RIG.K).toBe(2.7); expect(RIG.RJ).toEqual([[0, 0, 0], [0, 1, 0]]); expect(Math.max(...P.map((p) => p[1]))).toBeCloseTo(1, 2); });
  it('se ensancha hacia la punta y el mango queda a la altura de la mano', () => {
    const w = (a, b) => Math.max(...of(IRON).filter((p) => p[1] >= a && p[1] <= b).map(r)); expect(w(0.8, 0.95)).toBeGreaterThan(w(0.4, 0.5) * 1.3);
    const g = of(GRIP).map((p) => p[1]); expect(Math.min(...g)).toBeLessThan(0); expect(Math.max(...g)).toBeGreaterThan(0.15); expect(Math.max(...of(GRIP).map(r))).toBeLessThan(0.05);
  });
  it('los pinchos salen de verdad del hierro, en al menos cinco alturas', () => {
    const tips = of(SPIKE).filter((p) => p[1] > 0.38 && p[1] < 0.97 && r(p) > Math.max(...of(IRON).filter((q) => Math.abs(q[1] - p[1]) < 0.35).map(r)) + 0.02); expect(new Set(tips.map((p) => Math.round(p[1] * 25))).size).toBeGreaterThanOrEqual(5);
  });
  it('las caras miran hacia fuera, sin triángulos vacíos, y pesa poco (menos de 1300)', () => {
    let bad = 0; expect(I.length / 3).toBeLessThan(1300); for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [P[I[i]], P[I[i + 1]], P[I[i + 2]]], u = b.map((t, j) => t - a[j]), v = c.map((t, j) => t - a[j]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], m = a.map((t, j) => (t + b[j] + c[j]) / 3); if (Math.hypot(...n) < 1e-9) bad++; if (pal[I[i]] === IRON && m[1] > 0.4 && m[1] < 0.9 && n[0] * m[0] + n[2] * m[2] < 0) bad++; }
    expect(bad).toBe(0);
  });
});
