/* Monturas de papel de la ofuda (27 dic 2026, ficha 02-DOCS/wiki/ftd/monturas-papel.md): una por dios y la grulla sin dios */
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { MOUNTS, BY_GOD, mountOf, build, pose, skin, look, mounts } from '../../src/engine/mounts.js';

const GODS = ['raijin', 'fujin', 'kagu', 'yuki', 'hachi', 'tsuku', 'benzai', 'inari'], ALL = [null, ...GODS].map(mountOf);
const T = Array.from({ length: 24 }, (_, i) => i * 0.043), sub = (a, b) => a.map((v, i) => v - b[i]), len = (a) => Math.hypot(...a);
const at = (M, t, sp = 1) => skin(M, pose(M, t, { sp }));

describe('monturas de papel', () => {
  it('cada dios trae su animal y sin dios sale la grulla', () => {
    expect(mountOf(null)).toBe('grulla'); expect(mountOf('nadie')).toBe('grulla');
    expect(mountOf('raijin')).toBe('dragon'); expect(mountOf('fujin')).toBe('corcel'); expect(mountOf('kagu')).toBe('leon'); expect(mountOf('yuki')).toBe('ciervo');
    expect(mountOf('tsuku')).toBe('conejo'); expect(mountOf('inari')).toBe('zorro'); expect(mountOf('hachi')).toBe('jabali'); expect(mountOf('benzai')).toBe('carpa');
    expect(new Set(ALL).size).toBe(9); expect(Object.keys(BY_GOD).sort()).toEqual([...GODS].sort());
    for (const n of ALL) { expect(MOUNTS[n].name.length).toBeGreaterThan(3); expect(MOUNTS[n].name).not.toMatch(/[\u3000-\u9fff]/); }
  });
  it('las mallas son sanas, ligeras y del tamaño de una montura', () => {
    for (const n of ALL) { const M = build(n), P = at(M, 0.2), lo = [9, 9, 9], hi = [-9, -9, -9];
      expect(build(n)).toBe(M); expect(M.tris.length).toBeGreaterThan(150); expect(M.tris.length).toBeLessThan(1500);
      for (const p of P) p.forEach((v, i) => { if (!Number.isFinite(v)) throw new Error(n + ' tiene un punto roto'); lo[i] = Math.min(lo[i], v); hi[i] = Math.max(hi[i], v); });
      const bad = M.tris.filter(({ v: [a, b, c] }) => { const u = sub(P[b], P[a]), w = sub(P[c], P[a]); return len([u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]) < 1e-6; });
      expect(bad.length, n + ': caras sin superficie').toBe(0);
      expect(hi[2] - lo[2], n + ' largo').toBeLessThan(4); expect(hi[2] - lo[2], n + ' largo').toBeGreaterThan(1.7); expect(hi[1], n + ' alto').toBeLessThan(1.75); expect(lo[1], n + ' patas').toBeGreaterThan(-1.3); }
  });
  it('el sitio del jinete está libre: nada de la montura le atraviesa el tronco ni la cara', () => {
    for (const n of ALL) { const M = build(n); for (const t of T) { const P = at(M, t), inside = P.filter(([x, y, z]) => Math.abs(x) < 0.16 && y > 0.12 && y < 1.02 && z > -0.2 && z < 0.24); expect(inside.length, n + ' en t=' + t.toFixed(2)).toBe(0); } }
  });
  it('el lomo queda justo debajo del jinete', () => {
    for (const n of ALL) { const M = build(n); for (const t of T) { const top = Math.max(...at(M, t).filter(([x, , z], i) => Math.abs(z) < 0.3 && Math.abs(x) < 0.2 && !M.plate[i]).map((p) => p[1])); expect(top, n).toBeGreaterThan(-0.1); expect(top, n).toBeLessThan(0.13); } }
  });
  it('patas con sentido: huesos de largo fijo, codo atrás, rodilla de detrás adelante y corvejón atrás', () => {
    let seen = 0;
    for (const n of ALL) { const M = build(n); for (const L of M.legs) { seen++; const rest = M.joints(pose(M, 0, { sp: 0 }), L), ln = [0, 1, 2].map((i) => len(sub(rest[i + 1], rest[i])));
        for (const sp of [0, 1]) for (const t of T) { const J = M.joints(pose(M, t, { sp }), L); [0, 1, 2].forEach((i) => expect(len(sub(J[i + 1], J[i]))).toBeCloseTo(ln[i], 5));
            /* de qué lado de la recta queda la articulación, visto de perfil: + = delante para una pata que cuelga */
            const side = (p, k, q) => { const y = q[1] - p[1], z = q[2] - p[2], l = Math.hypot(y, z); return ((k[1] - p[1]) * z - (k[2] - p[2]) * y) / l; };
            if (L.front) expect(side(J[0], J[1], J[2]), n + ' codo t=' + t).toBeLessThan(0.002); else { expect(side(J[0], J[1], J[2]), n + ' rodilla t=' + t).toBeGreaterThan(-0.002); expect(side(J[1], J[2], J[3]), n + ' corvejón t=' + t).toBeLessThan(0.002); } } } }
    expect(seen).toBe(7 * 4);
  });
  it('se mueve de un fotograma a otro sin saltos, y en marcha mueve más que parada', () => {
    for (const n of ALL) { const M = build(n); let mx = 0, run = 0, idle = 0; for (let i = 0; i < 90; i++) for (const sp of [0, 1]) { const A = at(M, i / 60, sp), B = at(M, (i + 1) / 60, sp); let s = 0; A.forEach((a, j) => { const d = len(sub(a, B[j])); mx = Math.max(mx, d); s += d; }); if (sp) run += s; else idle += s; }
      expect(mx, n).toBeLessThan(0.3); expect(run, n).toBeGreaterThan(idle * 1.2); }
  });
  it('los colores salen del dios y dibuja en dos llamadas solo cuando hace falta', () => {
    const S = mounts(THREE); expect(S.mesh.visible).toBe(false);
    for (const ka of [null, ...GODS]) { const L = look(ka, [0.2, 0.9, 0.4]); expect(L.pal.length).toBe(6); for (const c of L.pal) for (const v of c) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(1); }
      S.draw({ look: L, p: [1, 2, 3], yaw: 0.4, t: 0.3, sp: 1 }); expect(S.mesh.visible).toBe(true); expect(S.mesh.geometry.drawRange.count).toBe(build(mountOf(ka)).tris.length * 3); expect(S.hull.geometry.drawRange.count).toBeLessThanOrEqual(S.mesh.geometry.drawRange.count);
      const a = S.mesh.geometry.attributes.position; expect(a.updateRanges[0].count).toBe(S.mesh.geometry.drawRange.count * 3); }
    S.hide(); expect(S.mesh.visible || S.hull.visible).toBe(false);
    const st = look('raijin', [1, 0.8, 0.2]).pal[0], sf = look('yuki', [0.5, 0.9, 1]).pal[0]; expect(st[0]).toBeGreaterThan(st[2] + 0.3); expect(sf[2]).toBeGreaterThan(sf[0]);
  });
  it('lo que se manda a dibujar es la misma piel que comprueban las demás pruebas', () => {
    const S = mounts(THREE); for (const ka of [null, ...GODS]) { const L = look(ka, null), M = build(L.name), P = at(M, 0.31, 0.7); S.draw({ look: L, p: [3, 2, -4], yaw: 0.8, t: 0.31, sp: 0.7, s: 0.5 });
      const a = S.mesh.geometry.attributes.position.array, c = Math.cos(0.8), s = Math.sin(0.8); let mx = 0;
      M.tris.forEach((t, i) => t.v.forEach((v, j) => { const [x, y, z] = P[v], w = [(x * c + z * s) * 0.5 + 3, y * 0.5 + 2, (-x * s + z * c) * 0.5 - 4]; w.forEach((q, k) => { mx = Math.max(mx, Math.abs(q - a[(i * 3 + j) * 3 + k])); }); })); expect(mx, L.name).toBeLessThan(1e-5); }
  });
});
