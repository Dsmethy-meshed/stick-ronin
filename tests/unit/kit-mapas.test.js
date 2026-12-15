import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

/* Kits de piezas de los mapas nuevos (models/<mapa>/*.glb + kit.json). Se leen los GLB a mano, sin three:
   comprobamos que existen, que el presupuesto de triángulos y las medidas del kit.json coinciden con la geometría,
   que todo descansa en y=0, que las cajas caben en la pieza y que llevan color por material. */
const ROOT = path.resolve(import.meta.dirname, '../..');
const KITS = ['puerto', 'fragua', 'eclipse'];
const TRIS_MAX = 1500; /* pieza grande */
const EPS = 0.06;

function qrot(q, p) {
  const [x, y, z, w] = q, [px, py, pz] = p;
  const tx = 2 * (y * pz - z * py), ty = 2 * (z * px - x * pz), tz = 2 * (x * py - y * px);
  return [px + w * tx + y * tz - z * ty, py + w * ty + z * tx - x * tz, pz + w * tz + x * ty - y * tx];
}
function medir(file) {
  const d = fs.readFileSync(file);
  expect(d.toString('latin1', 0, 4)).toBe('glTF');
  const jl = d.readUInt32LE(12), j = JSON.parse(d.toString('utf8', 20, 20 + jl)), bin = d.subarray(20 + jl + 8);
  const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; let tris = 0, sinColor = 0, sinNormal = 0, nan = 0; const cols = [];
  for (const nd of j.nodes) {
    if (nd.mesh == null) continue;
    const t = nd.translation || [0, 0, 0], s = nd.scale || [1, 1, 1], q = nd.rotation || [0, 0, 0, 1];
    for (const pr of j.meshes[nd.mesh].primitives) {
      const ac = j.accessors[pr.attributes.POSITION], ic = j.accessors[pr.indices], bv = j.bufferViews[ac.bufferView];
      tris += ic.count / 3;
      if (pr.attributes.NORMAL == null) sinNormal++;
      const m = pr.material == null ? null : j.materials[pr.material];
      const c = m && m.pbrMetallicRoughness && m.pbrMetallicRoughness.baseColorFactor;
      if (!c) sinColor++; else cols.push(c);
      const off = (bv.byteOffset || 0) + (ac.byteOffset || 0);
      for (let i = 0; i < ac.count; i++) {
        const p = qrot(q, [0, 1, 2].map(k => bin.readFloatLE(off + i * 12 + k * 4) * s[k]));
        for (let k = 0; k < 3; k++) { const v = p[k] + t[k]; if (!Number.isFinite(v)) nan++; mn[k] = Math.min(mn[k], v); mx[k] = Math.max(mx[k], v); }
      }
    }
  }
  return { tris, mn, mx, sinColor, sinNormal, nan, cols };
}

for (const kit of KITS) {
  const dir = path.join(ROOT, 'models', kit), jp = path.join(dir, 'kit.json');
  describe(`kit de piezas · ${kit}`, () => {
    if (!fs.existsSync(jp)) { it.todo(`${kit}/kit.json aún no existe`); return; }
    const J = JSON.parse(fs.readFileSync(jp, 'utf8'));
    const nombres = Object.keys(J.pieces);
    it('tiene piezas y cada una trae su GLB', () => {
      expect(nombres.length).toBeGreaterThan(10);
      for (const n of nombres) expect(fs.existsSync(path.join(dir, n + '.glb')), n).toBe(true);
    });
    it('ningún GLB sobra sin entrada en kit.json', () => {
      const glb = fs.readdirSync(dir).filter(f => f.endsWith('.glb')).map(f => f.slice(0, -4));
      expect(glb.filter(n => !J.pieces[n])).toEqual([]);
    });
    it('declara el color brillante exacto (glow) y alguna pieza lo usa', () => {
      expect(J.glow && J.glow.lin && J.glow.lin.length === 3).toBe(true);
      const usa = nombres.some(n => medir(path.join(dir, n + '.glb')).cols.some(c => [0, 1, 2].every(k => Math.abs(c[k] - J.glow.lin[k]) < 2e-3)));
      expect(usa).toBe(true);
    });
    for (const n of nombres) {
      it(`${n}: triángulos, medidas, base y cajas`, () => {
        const e = J.pieces[n], g = medir(path.join(dir, n + '.glb'));
        expect(g.nan).toBe(0);
        expect(g.tris).toBe(e.tris);
        expect(g.tris).toBeGreaterThanOrEqual(12);
        expect(g.tris).toBeLessThanOrEqual(TRIS_MAX);
        for (let k = 0; k < 3; k++) expect(Math.abs((g.mx[k] - g.mn[k]) - e.size[k])).toBeLessThan(0.02);
        if (!e.hang) expect(Math.abs(g.mn[1])).toBeLessThan(EPS);
        else expect(g.mn[1]).toBeGreaterThan(EPS);
        expect(g.sinColor).toBe(0);
        expect(g.sinNormal).toBe(0);
        expect(e.boxes).toBeInstanceOf(Array);
        for (const c of e.boxes) {
          const b = c.b;
          expect(b.length).toBe(6);
          for (let k = 0; k < 3; k++) {
            expect(b[k]).toBeLessThan(b[k + 3]);
            expect(b[k]).toBeGreaterThanOrEqual(g.mn[k] - EPS);
            expect(b[k + 3]).toBeLessThanOrEqual(g.mx[k] + EPS);
          }
        }
        for (const h of e.hooks || []) {
          expect(h.length).toBe(3);
          for (let k = 0; k < 3; k++) { expect(h[k]).toBeGreaterThanOrEqual(g.mn[k] - EPS); expect(h[k]).toBeLessThanOrEqual(g.mx[k] + EPS); }
        }
      });
    }
  });
}
