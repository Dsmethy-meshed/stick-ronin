import { describe, it, expect } from 'vitest';
import { CFG, createMotor, spring, turn, halt, body, applyBody } from '../../src/engine/ronin-motor.js';

const DEG = Math.PI / 180, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const t90 = (deg, dt = 1 / 60, k = 1) => { const M = createMotor(); let h = 0, t = 0; while (h < deg * DEG * 0.9 && t < 3) { h = turn(M, h, deg * DEG, { dt, k, grip: 1 }); t += dt; } return t; };

describe('SRMOTOR: peso al moverse', () => {
  it('corriendo, cada giro tarda lo que dice la tabla (hasta el 90 %)', () => {
    for (const [d, s] of [[30, 0.28], [60, 0.28], [90, 0.28], [120, 0.33]]) expect(Math.abs(t90(d) - s), `${d}°: ${t90(d).toFixed(2)}`).toBeLessThanOrEqual(0.03);
  });
  it('casi parado gira antes: el primer paso sale hacia el joystick', () => { expect(t90(90, 1 / 60, 0)).toBeLessThanOrEqual(0.2); });
  it('coge y suelta velocidad: ningún fotograma cambia el giro de golpe, no se pasa y respeta el tope', () => {
    for (const d of [30, 90, 170, -120]) { const M = createMotor(); let h = 0, was = 0; for (let i = 0; i < 90; i++) { const n = turn(M, h, d * DEG, { dt: 1 / 60, k: 1, grip: 1 }), v = (n - h) * 60; expect(Math.abs(v)).toBeLessThanOrEqual(CFG.maxFast + 1e-6); if (Math.abs(v) > Math.abs(was)) expect(Math.abs(v - was), `${d}°`).toBeLessThan(112 * DEG); was = v; h = n; expect(Math.abs(h)).toBeLessThan(Math.abs(d * DEG) + 0.01); } expect(h).toBeCloseTo(d * DEG, 2); }
  });
  it('da lo mismo a 30, 60 y 120 imágenes por segundo, y por el lado corto al cruzar 180°', () => {
    const at = (dt) => { const M = createMotor(); let h = 3; for (let i = 0; i < Math.round(0.2 / dt); i++) h = turn(M, h, -3, { dt, k: 1, grip: 1 }); return h; };
    expect(wrap(at(1 / 30) - at(1 / 60))).toBeCloseTo(0, 6); expect(wrap(at(1 / 120) - at(1 / 60))).toBeCloseTo(0, 6); expect(at(1 / 60)).toBeGreaterThan(3);
  });
  it('si algo de fuera cambia el rumbo (muro, golpe, dash), no arrastra el giro de antes', () => {
    const M = createMotor(); let h = 0; for (let i = 0; i < 8; i++) h = turn(M, h, 2, { dt: 1 / 60, k: 1, grip: 1 }); expect(M.om).toBeGreaterThan(2);
    const n = turn(M, -1, -1, { dt: 1 / 60, k: 1, grip: 1 }); expect(n).toBeCloseTo(-1, 6); halt(M); expect(M.om).toBe(0);
  });
  it('resbalar (hielo) gira más despacio', () => { const g = (grip) => { const M = createMotor(); let h = 0; for (let i = 0; i < 12; i++) h = turn(M, h, 1.5, { dt: 1 / 60, k: 1, grip }); return h; }; expect(g(0.5)).toBeLessThan(g(1) * 0.7); });
  it('el muelle con rebote se pasa un poco y vuelve; sin rebote, no', () => {
    const top = (z) => { const s = { x: 0, v: 0 }; let m = 0; for (let i = 0; i < 120; i++) { spring(s, 1, 14, 1 / 60, z); m = Math.max(m, s.x); } expect(s.x).toBeCloseTo(1, 2); return m; }; expect(top(1)).toBeLessThan(1.001); expect(top(0.6)).toBeGreaterThan(1.04); expect(top(0.6)).toBeLessThan(1.15);
  });
  it('el cuerpo: la cabeza se adelanta más que el pecho, con topes, y se tumba hacia dentro', () => {
    const M = createMotor(); let B; for (let i = 0; i < 60; i++) B = body(M, { dt: 1 / 60, turn: 3, speed: 9, angV: 7, acc: 80, on: true });
    expect(B.chest).toBeGreaterThan(20 * DEG); expect(B.head).toBeGreaterThan(B.chest); expect(B.chest).toBeLessThanOrEqual(34.1 * DEG); expect(B.head).toBeLessThanOrEqual(46.1 * DEG); expect(B.roll).toBeLessThan(0); expect(B.roll).toBeGreaterThanOrEqual(-15.1 * DEG); expect(B.pitch).toBeGreaterThan(0); expect(B.pitch).toBeLessThanOrEqual(12.1 * DEG);
  });
  it('al atacar se apaga en 0,08 s', () => { const M = createMotor(), s = { dt: 1 / 60, turn: 1, speed: 7, angV: 3, acc: 0, on: true }; for (let i = 0; i < 30; i++) body(M, s); let B; for (let i = 0; i < 5; i++) B = body(M, { ...s, on: false }); for (const k of ['w', 'chest', 'head', 'roll', 'pitch']) expect(Math.abs(B[k])).toBe(0); });
  it('mover el cuerpo no separa manos, codos ni hoja del pecho, ni toca los pies', () => {
    const P = () => ({ p: { head: [0, 1.6, 0.1], neck: [0, 1.45, 0.05], pel: [0, 0.9, 0], hL: [-0.2, 1, 0.3], hR: [0.25, 1.1, 0.2], fL: [-0.1, 0, 0.2], fR: [0.1, 0, -0.2] }, ext: { chest: [0, 1.2, 0], eL: [-0.3, 1.2, 0], eR: [0.3, 1.2, 0], kL: [-0.1, 0.5, 0.3], kR: [0.1, 0.5, 0.3] }, blade: [0, 0, 1] });
    const a = P(), b = applyBody(P(), { w: 1, chest: 0.5, head: 0.7, roll: -0.2, pitch: 0.1 }), d = (u, v) => Math.hypot(u[0] - v[0], u[1] - v[1], u[2] - v[2]);
    for (const h of ['hL', 'hR']) expect(d(b.p[h], b.p.neck)).toBeCloseTo(d(a.p[h], a.p.neck), 6); expect(d(b.p.hL, b.ext.eL)).toBeCloseTo(d(a.p.hL, a.ext.eL), 6); expect(d(b.p.neck, b.p.pel)).toBeCloseTo(d(a.p.neck, a.p.pel), 3);
    expect(b.p.fL).toEqual(a.p.fL); expect(b.ext.kR).toEqual(a.ext.kR); expect(b.blade[0]).toBeCloseTo(-Math.sin(0.5), 6); expect(b.p.neck[0]).toBeLessThan(0); expect(b.p.neck[2]).toBeGreaterThan(0.05);
  });
});
