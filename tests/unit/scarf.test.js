import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { CAPS, CFG, NECK, W, body, near, list, push, root, drape, ribbon, collar, faces, count, scaleOf } from '../../src/engine/scarf.js';

/* matrices de todos los huesos en reposo: el modelo tal cual, a tamaño K */
const K = 1.8, M = new Float32Array(32 * 16); for (let b = 0; b < 32; b++) { M[b * 16] = M[b * 16 + 5] = M[b * 16 + 10] = K; M[b * 16 + 15] = 1; }
const C = body(M, 0), B = list(C), back = [0, 0, -1], right = [1, 0, 0], L = 0.11, len = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
/* distancia a la superficie de la cápsula más cercana (negativa = dentro) */
const dist = (p) => { let d = 9; for (let k = 0; k < C.length; k += W) { const e = [C[k + 4], C[k + 5], C[k + 6]], l = e[0] ** 2 + e[1] ** 2 + e[2] ** 2, t = Math.max(0, Math.min(1, e.reduce((s, v, i) => s + v * (p[i] - C[k + i]), 0) / l)); d = Math.min(d, Math.hypot(...e.map((v, i) => p[i] - C[k + i] - v * t)) - C[k + 3] - C[k + 7] * t); } return d; };
const nodes = (dx, dy, dz) => [...Array(8)].map((_, i) => { const r = root(M, 0), x = r[0] + dx * i * L, y = r[1] + dy * i * L, z = r[2] + dz * i * L; return { x, y, z, px: x, py: y, pz: z }; });
const opt = { B, root: root(M, 0), back, right, l: L, k: 1, time: 0 };

describe('bufanda del rōnin', () => {
  it('las cápsulas usan huesos que existen y el tamaño sale de la matriz', () => {
    const rig = JSON.parse(fs.readFileSync('models/ronin_rig.json', 'utf8')), n = rig.skel.bones.length + rig.skel.help.names.length;
    for (const [a, ra, b, rb] of CAPS) { expect(a[0]).toBeLessThan(n); expect(b[0]).toBeLessThan(n); expect(ra).toBeGreaterThan(0.015); expect(rb).toBeGreaterThan(0.015); }
    expect(rig.skel.bones.length + rig.skel.help.names.indexOf('Hair')).toBe(30); expect(rig.skel.bones.length + rig.skel.help.names.indexOf('LeftHem')).toBe(28); expect(scaleOf(M, 0)).toBeCloseTo(K);
  });
  it('un punto dentro del pecho sale, y por la espalda', () => { for (const x of [-0.08, 0, 0.08]) { const p = [x, 1.3, 0.01]; push(p, B, CFG.gap, back); expect(dist(p)).toBeGreaterThan(CFG.gap - 0.004); expect(p[2]).toBeLessThan(0); } });
  it('un punto fuera no se mueve', () => { const p = [0, 1.3, -0.6]; expect(push(p, B, CFG.gap, back)).toBe(0); expect(p).toEqual([0, 1.3, -0.6]); });
  for (const [name, d] of [['caída', [0, -1, 0]], ['metida por el pecho', [-0.3, -0.6, 0.74]], ['hacia atrás', [0, -0.2, -0.98]], ['cruzada', [-0.95, -0.3, 0]]]) it(`cinta ${name}: ningún punto ni borde queda dentro y no se estira`, () => {
    const N = nodes(...d); for (let i = 0; i < 30; i++) drape(N, opt); for (let i = 1; i < 8; i++) { expect(dist([N[i].x, N[i].y, N[i].z])).toBeGreaterThan(CFG.gap - 0.006); expect(len(N[i], N[i - 1])).toBeLessThan(L * 1.15); }
    const P = new Float32Array(count(19) * 3); ribbon(N, 19, opt, P); for (let i = 3; i < 57; i++) expect(dist([P[i * 3], P[i * 3 + 1], P[i * 3 + 2]])).toBeGreaterThan(-0.002);
  });
  it('mirar solo lo cercano da lo mismo que mirar todo el cuerpo', () => { for (const d of [[0, -1, 0], [-0.3, -0.6, 0.74], [-0.95, -0.3, 0]]) { const N = nodes(...d), F = near(C, N, 0.12, list()); expect(F.n).toBeLessThan(C.length); for (const s of N) { const a = [s.x, s.y, s.z], b = [...a]; push(a, B, CFG.gap, back); push(b, F, CFG.gap, back); expect(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])).toBeLessThan(1e-6); } } });
  it('empujar no inventa velocidad', () => { const N = nodes(0, -1, 0); N[4].z += 0.1; N[4].pz += 0.1; drape(N, opt); for (const s of N.slice(1)) expect(Math.hypot(s.x - s.px, s.y - s.py, s.z - s.pz)).toBeLessThan(1e-6); });
  it('el pañuelo rodea el cuello y todas las caras tienen vértice', () => {
    const P = new Float32Array(count(19) * 3); collar(M, 0, P, 19 * 9); expect(P.every(Number.isFinite)).toBe(true); for (let i = 57; i < count(19); i++) { expect(P[i * 3 + 1]).toBeGreaterThan(1.44); expect(P[i * 3 + 1]).toBeLessThan(1.6); }
    const I = faces(19); expect(Math.max(...I)).toBe(count(19) - 1); expect(I.length / 3).toBe(18 * 4 + NECK.cols * (NECK.rows.length - 1) * 2);
  });
});
