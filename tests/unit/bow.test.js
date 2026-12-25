import { describe, it, expect } from 'vitest';
import '../../models/ronin-clips.js';
import * as R from '../../src/engine/ronin-rig.js';
import { createAnim, step } from '../../src/engine/ronin-anim.js';
import { CFG, hips, toAim, fromAim, blend, twist, string } from '../../src/engine/bow.js';

const len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const H = { p: { head: [0, 1.47, 0], neck: [0, 1.32, 0], pel: [0, 0.78, 0], hL: [-0.6, 1.4, 0.1], hR: [0.05, 1.4, 0], fL: [-0.4, 0, 0], fR: [0.4, 0, 0] }, ext: { chest: [0, 1.1, 0], eL: [-0.4, 1.1, 0], eR: [0.5, 1.4, 0], kL: [-0.3, 0.4, 0.3], kR: [0.3, 0.4, 0.3] }, blade: [0, 1, 0] };

describe('SRBOW: cuerpo de arquero', () => {
  it('quieto manda la animación; en marcha la cadera busca la carrera sin pasar de lo que da la espalda', () => {
    expect(hips(-80, 0, 0)).toBe(-80);
    for (let a = -180; a <= 180; a += 5) for (const was of [null, ...CFG.hips]) { const h = hips(-80, a, 1, was); expect(h).toBeGreaterThanOrEqual(CFG.hips[0]); expect(h).toBeLessThanOrEqual(CFG.hips[1]); }
    expect(hips(-80, -90, 1)).toBe(-90); expect(hips(-80, 0, 1)).toBe(CFG.hips[1]); expect(hips(-80, 180, 1)).toBe(CFG.hips[0]);
  });
  it('corriendo justo entre los dos lados no duda: se queda en el que estaba', () => {
    const mid = (CFG.hips[0] + CFG.hips[1]) / 2 + 180;
    for (const d of [-8, 0, 8]) { expect(hips(-80, mid + d, 1, CFG.hips[0])).toBe(CFG.hips[0]); expect(hips(-80, mid + d, 1, CFG.hips[1])).toBe(CFG.hips[1]); }
  });
  it('ir a «mirando al tiro» y volver deja la postura igual', () => {
    const b = fromAim(toAim(H, -80), -80, 0); for (const j in H.p) expect(len(b.p[j], H.p[j])).toBeLessThan(1e-9); for (const j in H.ext) expect(len(b.ext[j], H.ext[j])).toBeLessThan(1e-9);
  });
  it('girar la cadera no mueve las manos respecto al tiro', () => {
    const A = toAim(H, -80), W = (h) => toAim(fromAim(A, h, 0), h); for (const h of [-125, -60, -30]) for (const j of ['hL', 'hR', 'head']) expect(len(W(h).p[j], A.p[j])).toBeLessThan(1e-9);
  });
  it('apuntar arriba sube el arco, no mueve los pies y no estira los brazos', () => {
    const A = toAim(H, -80), a = fromAim(A, -80, 0), b = fromAim(A, -80, 40), c = fromAim(A, -80, 200), d = fromAim(A, -80, CFG.pitch);
    expect(b.p.hL[1]).toBeGreaterThan(a.p.hL[1] + 0.2); expect(b.p.fL).toEqual(a.p.fL); expect(Math.abs(len(b.p.hL, b.p.neck) - len(a.p.hL, a.p.neck))).toBeLessThan(1e-9); expect(len(c.p.hL, d.p.hL)).toBeLessThan(1e-9);
  });
  it('bajar la cadera por la carrera arrastra todo el tronco, no solo la cadera', () => {
    const A = toAim(H, -80), pel = [0.05, 0.68, 0], a = fromAim(A, -80, 0), b = fromAim(A, -80, 0, pel); for (const j of ['neck', 'hL', 'hR', 'head']) expect(len(b.p[j], pel)).toBeCloseTo(len(a.p[j], a.p.pel), 9); expect(b.p.fL).toEqual(a.p.fL);
  });
  it('mezclar dos gestos va de uno a otro', () => {
    const A = toAim(H, -80), B = toAim(H, -40); expect(len(blend(A, B, 0).p.hL, A.p.hL)).toBeLessThan(1e-9); expect(len(blend(A, B, 1).p.hL, B.p.hL)).toBeLessThan(1e-9);
  });
  it('la espalda gira con tope y la cabeza sigue mirando al tiro', () => {
    expect(twist(-80, -80, 1).chest).toBeCloseTo(0, 9); expect(Math.abs(twist(-80, 60, 1).chest)).toBeLessThanOrEqual(62.01 * Math.PI / 180); expect(twist(-80, -80, 1).head).toBeCloseTo(80 * Math.PI / 180, 9);
  });
  it('la cuerda va a la mano solo si está tirando de ella', () => {
    const f = (h) => string([0, 1.4, 0.6], [0, 1, 0], [0, 0, 1], h);
    expect(f([0, 1.4, -0.05]).held).toBe(true); expect(f([0, 1.4, -0.05]).pts[1]).toEqual([0, 1.4, -0.05]);
    for (const h of [[0.3, 1.4, -0.05], [0, 1.4, 0.55], [0, 1.4, 0.9], [0, 1.4, -0.6]]) { const s = f(h); expect(s.held).toBe(false); expect(s.pts[1][2]).toBeCloseTo(0.6 - CFG.tip[1], 9); }
  });
});

describe('correr de lado o frenarse en seco (el arco lo usa todo el rato)', () => {
  it('un cambio de rumbo de 60° en un paso se funde: los pies no saltan', () => {
    const rig = R.makeRig(globalThis.RONIN), A = createAnim(), dt = 1 / 60, go = (a, sp) => ({ dt, sp, vx: Math.sin(a) * sp, vz: Math.cos(a) * sp, ground: true, vy: 0, landV: 0, skid: false, dash: null, busy: true, ninja: 0.5 });
    let was = null, mx = 0; for (let i = 0; i < 240; i++) { const a = [1.7, 2.7, 1.7, 0.5][((i / 40) | 0) % 4] /* correr de lado y que el retroceso te empuje hacia atrás, y girar hacia delante */, J = R.joints(rig, step(rig, A, go(a, 6))); if (was && i > 20) for (const j of [9, 11]) mx = Math.max(mx, len(J[j], was[j])); was = J.map((q) => q.slice()); }
    expect(mx).toBeLessThan(0.3);
  });
});
