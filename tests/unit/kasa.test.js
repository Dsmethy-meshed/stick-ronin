/* Sombrero de paja del rōnin (src/engine/kasa.js) y aguada (models/inkstyle.js) */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { HAT, BONE, build, place, back, fit, prof } from '../../src/engine/kasa.js';
const RIG = JSON.parse(readFileSync('models/ronin_rig.json', 'utf8')), glb = readFileSync('models/ronin.glb');
const js = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString()), bin = glb.subarray(28 + glb.readUInt32LE(12)), at = js.meshes[0].primitives[0].attributes;
const acc = (i, n) => { const a = js.accessors[i]; return new Float32Array(bin.buffer.slice(bin.byteOffset + js.bufferViews[a.bufferView].byteOffset, bin.byteOffset + js.bufferViews[a.bufferView].byteOffset + a.count * n * 4)); };

describe('sombrero de paja', () => {
  it('ancho y calado: por delante el ala baja hasta la barbilla y tapa la cara', () => {
    expect(RIG.skel.bones[BONE]).toBe('Head');
    const front = place(0, prof(1), HAT.r), back = place(0, prof(1), -HAT.r);
    expect(HAT.r * 2 * 1.8).toBeGreaterThan(0.6); expect(front[1]).toBeLessThan(0.885); expect(front[1]).toBeGreaterThan(0.85); expect(back[1]).toBeGreaterThan(front[1] + 0.04);
  });
  it('la cabeza se amolda: el pelo no sale por la paja, nada da saltos y el cuerpo no se toca', () => {
    const P0 = acc(at.POSITION, 3), P = fit(P0); let out = 0, n = 0, far = 0;
    for (let i = 0; i < P.length; i += 3) { far = Math.max(far, Math.hypot(P[i] - P0[i], P[i + 1] - P0[i + 1], P[i + 2] - P0[i + 2])); if (P0[i + 1] < 0.87) expect(P[i + 1]).toBe(P0[i + 1]); const [x, ly, lz] = back(P[i], P[i + 1], P[i + 2]), u = Math.hypot(x, lz) / HAT.r; if (ly < 0 || u > 1 || P0[i + 1] < 0.87) continue; n++; if (ly > prof(u) - HAT.thick) out++; }
    expect(n).toBeGreaterThan(20); expect(out).toBe(0); expect(far).toBeLessThan(0.035);
  });
  it('malla ligera, sin huecos raros y con normales de largo 1', () => {
    const B = build(); expect(B.pos.length).toBe(B.nor.length); expect(B.pos.length).toBe(B.col.length); expect(B.pos.length / 9).toBeLessThan(2000); expect(B.hull.length % 3).toBe(0);
    for (const v of B.pos) expect(Number.isFinite(v)).toBe(true);
    for (let i = 0; i < B.nor.length; i += 3) expect(Math.hypot(B.nor[i], B.nor[i + 1], B.nor[i + 2])).toBeCloseTo(1, 3);
    for (const i of B.hull) expect(B.nor[i * 3 + 1]).toBeGreaterThan(0); /* el contorno sale solo de la cara de arriba */
  });
});
describe('hombros del rōnin', () => {
  it('el hombro tiene músculo: es más ancho que el brazo', () => {
    const P = acc(at.POSITION, 3), H = RIG.skel.head, [S, C] = [H[7], H[8]], u = [0, 1, 2].map((k) => C[k] - S[k]), L = Math.hypot(...u), d = u.map((v) => v / L), o = [-d[1], d[0], 0], l = Math.hypot(o[0], o[1]);
    const wide = (t) => { let m = 0; for (let i = 0; i < P.length; i += 3) { const r = [0, 1, 2].map((k) => P[i + k] - S[k]), q = r[0] * d[0] + r[1] * d[1] + r[2] * d[2]; if (Math.abs(q / L - t) < 0.05 && r[0] > -0.01) m = Math.max(m, (r[0] * o[0] + r[1] * o[1]) / l); } return m; };
    expect(wide(0.18)).toBeGreaterThan(wide(0.9) * 1.35);
  });
});
