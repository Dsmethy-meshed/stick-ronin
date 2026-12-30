/* Posturas de carga (SRGES): qué momento de la animación toca y cómo se mezcla con la carrera. Diseño: 02-DOCS/wiki/ftd/armas-exageradas.md */
import { describe, it, expect } from 'vitest';
import { CFG, SLOTS, time, still, mix } from '../../src/engine/gestures.js';
const len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const body = (y, z) => ({ p: { head: [0, y + 0.68, z], neck: [0, y + 0.545, z], pel: [0, y, 0], hL: [-0.3, y + 0.2, 0.2], hR: [0.3, y + 0.2, 0.2], fL: [-0.2, 0, 0.3], fR: [0.2, 0, -0.3] }, ext: { chest: [0, y + 0.3, z / 2], eL: [-0.3, y + 0.4, 0], eR: [0.3, y + 0.4, 0], kL: [-0.2, 0.4, 0.4], kR: [0.2, 0.4, 0.2] }, blade: [0, 0, 1] });
describe('SRGES: posturas de carga', () => {
  it('cada arma cuerpo a cuerpo tiene la suya, con nombre en español y sin símbolos', () => {
    for (const w of ['katana', 'ryusui', 'maza', 'nito', 'odachi', 'naginata', 'tekko', 'kudaki', 'kusarigama', 'kama']) { expect(CFG[w], w).toBeTruthy(); expect(SLOTS[`${w}:cg`], w).toMatch(/^[^\u3000-\u9fff]+$/); }
  });
  it('cargar: avanza con la carga y, al llegar al tope, va y vuelve sin saltos', () => {
    const c = { h: 1, mode: 'hold' }; expect(time(c, 0.4, 1.2)).toBeCloseTo(0.4); expect(time(c, 1.1, 1.2)).toBeCloseTo(1.1); expect(time(c, 1.3, 1.2)).toBeCloseTo(1.1);
    let q = time(c, 0, 1.2); for (let t = 0; t < 6; t += 1 / 60) { const n = time(c, t, 1.2); expect(Math.abs(n - q)).toBeLessThan(0.018); expect(n).toBeLessThanOrEqual(1.2); q = n; }
  });
  it('ráfaga: al acabar vuelve al principio de la vuelta; giro: sigue la vuelta del juego', () => {
    expect(time({ h: 0.2, mode: 'cycle' }, 0.65, 0.6)).toBeCloseTo(0.25); expect(time({ mode: 'turn' }, 2.25, 0.4)).toBeCloseTo(0.1); expect(time({ mode: 'turn' }, -0.25, 0.4)).toBeCloseTo(0.3);
  });
  it('una animación acortada en el editor no se sale', () => { for (const mode of ['hold', 'cycle', 'turn', 'once']) for (let t = 0; t < 4; t += 0.13) { const q = time({ h: 1, mode }, t, 0.5); expect(q).toBeGreaterThanOrEqual(0); expect(q).toBeLessThanOrEqual(0.5); } });
  it('quieto manda entera; andando, las piernas son las de andar y el tronco no se estira ni se encoge', () => {
    const run = body(0.9, 0.05), g = { ...body(0.5, 0), ry: 40 }, L = { arms: 1, head: 0.95, chest: 0.95, pel: 0.5, legs: 0 };
    const a = mix(run, g, L, 1, 0); expect(a.p.pel).toEqual(g.p.pel); expect(a.p.fL).toEqual(g.p.fL); expect(a.ry).toBeCloseTo(40);
    const b = mix(run, g, L, 1, 1); expect(b.p.fL).toEqual(run.p.fL); expect(b.legs).toBeCloseTo(0); expect(b.ry).toBeCloseTo(0); expect(b.p.pel[1]).toBeCloseTo(0.7); expect(Math.abs(len(b.p.neck, b.p.pel) - 0.545)).toBeLessThan(0.02); expect(Math.abs(len(b.p.neck, b.p.hR) - len(g.p.neck, g.p.hR))).toBeLessThan(0.02);
    expect(still(0)).toBe(0); expect(still(3)).toBe(1);
  });
});
