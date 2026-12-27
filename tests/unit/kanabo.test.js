import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import fs from 'node:fs';
import { LEN, CLUB, parts, kanabo } from '../../src/engine/kanabo.js';
const box = (L) => [0, 1, 2].map((j) => [Math.min(...L.map((p) => p[j])), Math.max(...L.map((p) => p[j]))]);
describe('kanabō del rōnin', () => {
  const P = parts();
  it('es una porra larga que se ensancha hacia la punta, no un cubo en un palo', () => {
    const b = box(P.iron), club = CLUB.filter(([y, r]) => r > 0.045 && y > 0.33); expect(b[1][1]).toBeCloseTo(LEN); const from = club[0][0], wide = 2 * Math.max(...club.map((c) => c[1]));
    expect((LEN - from) / wide).toBeGreaterThan(3); const body = club.filter(([y]) => y < 1.1); for (let i = 1; i < body.length; i++) expect(body[i][1]).toBeGreaterThan(body[i - 1][1]);
  });
  it('mide lo mismo que el anterior: la punta sigue en 1,19', () => { expect(LEN).toBe(1.19); });
  it('todas las caras miran hacia fuera, sin triángulos vacíos ni números rotos', () => { for (const k of ['iron', 'studs', 'grip', 'hull']) { const L = P[k]; expect(L.length % 3).toBe(0); let bad = 0; for (let i = 0; i < L.length; i += 3) { const [a, b, c] = [L[i], L[i + 1], L[i + 2]].map((p) => new THREE.Vector3(...p)), n = b.clone().sub(a).cross(c.clone().sub(a)); expect(n.length()).toBeGreaterThan(1e-8); const m = a.add(b).add(c).divideScalar(3); if (m.y > -0.2 && Math.hypot(m.x, m.z) > 0.02 && Math.abs(n.normalize().y) < 0.6 && n.x * m.x + n.z * m.z < 0) bad++; } expect(bad, k).toBe(0); } });
  it('es ligero: menos de 1200 triángulos y seis llamadas de dibujo', () => { const g = kanabo(THREE); let n = 0; g.traverse((o) => { if (o.isMesh) n += o.geometry.attributes.position.count / 3; }); expect(n).toBeLessThan(1200); expect(g.children.length).toBeLessThanOrEqual(6); for (const k of ['hull', 'blood', 'glow']) expect(g.userData[k]).toBeTruthy(); });
  it('el juego y el editor usan el mismo', () => { for (const f of ['index.html', 'editor.html']) { const s = fs.readFileSync(f, 'utf8'); expect([f, s.includes('SRKANABO.kanabo(THREE'), s.includes('engine/kanabo.js?v=')]).toEqual([f, true, true]); } });
});
