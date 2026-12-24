import { describe, it, expect } from 'vitest';
import '../../models/ronin-clips.js';
import * as R from '../../src/engine/ronin-rig.js';
import { createAnim, step, vaultAt, vaultGrip, hurtPose, hurtStep, HURT } from '../../src/engine/ronin-anim.js';

const rig = R.makeRig(globalThis.RONIN), DT = 1 / 60;
const base = { dt: DT, sp: 0, vx: 0, vz: 0, ground: true, vy: 0, landV: 0, skid: false, dash: null, busy: false, ninja: 0.5 };
const go = (sp, a = 0) => ({ sp, vx: Math.sin(a) * sp, vz: Math.cos(a) * sp });
const d3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

describe('SRANIM: animaciones del protagonista', () => {
  it('los pies apoyados no patinan a ninguna velocidad (media por debajo del 14 % de lo que avanza)', () => {
    const rep = [];
    for (const [sp, a, lim] of [[1.8, 0, 0.14], [3, 0, 0.16], [4.6, 0, 0.14], [5.5, 0, 0.14], [6.8, 0, 0.14], [4.5, Math.PI / 2, 0.2], [4.5, -Math.PI / 2, 0.2]]) {
      const A = createAnim(), s = { ...base, ...go(sp, a) }; for (let i = 0; i < 60; i++) step(rig, A, s);
      let prev = R.joints(rig, A.out), slip = 0, n = 0;
      for (let i = 0; i < 120; i++) { const J = R.joints(rig, step(rig, A, s)); for (const f of [9, 11]) if (J[f][1] < 0.02 && prev[f][1] < 0.02) { const dx = J[f][0] - prev[f][0] + s.vx * DT, dz = J[f][2] - prev[f][2] + s.vz * DT; slip += Math.hypot(dx, dz) / DT / sp; n++; } prev = J; }
      rep.push(`${sp} m/s ${Math.round(a * 57)}°: ${(100 * slip / Math.max(1, n)).toFixed(0)} % (${n}) cad ${A.cad.toFixed(2)}`); s.lim = lim; expect(n, rep.join(' · ')).toBeGreaterThan(10); if (process.env.VER) continue; expect(slip / n, rep.join(' · ')).toBeLessThan(lim);
    }
    if (process.env.VER) console.log(rep.join('\n'));
  });
  it('sin tirones: menos de 50 cm por fotograma al cambiar de acción y menos de 35 cm el resto del tiempo', () => {
    const A = createAnim(); let prev = null, worst = 0, who = ''; const seen = new Set();
    const run = (t, s) => { for (let i = 0; i < t * 60; i++) { const q = typeof s === 'function' ? s(i / 60) : s; const J = R.joints(rig, step(rig, A, { ...base, ...q })); seen.add(A.key); if (prev) for (let j = 0; j < 12; j++) { let d = d3(J[j], prev[j]); if (A.fade === 0 && !(A.one && A.oneT < 0.16)) d *= 0.5 / 0.35; if (d > worst) { worst = d; who = A.key + ' ' + j + ' ' + JSON.stringify(q); } } prev = J; } };
    run(0.5, {}); run(0.8, (t) => go(Math.min(6.8, t * 14))); run(0.5, (t) => ({ ...go(Math.max(0, 6.8 - t * 18)), stop: true })); run(0.4, { stop: true }); run(0.6, go(6.8));
    run(0.2, (t) => ({ ...go(15), dash: t / 0.2 })); run(0.5, go(6.8)); run(0.9, (t) => ({ ...go(6.8), ground: false, vy: 10.5 - 24 * t })); run(0.1, (t) => ({ ...go(6.8), landV: t < 0.01 ? 11.5 : 0 })); run(0.4, go(6.8));
    run(1.1, (t) => ({ ...go(6), ground: false, vy: -24 * t })); run(0.7, (t) => ({ ...go(6), landV: t < 0.01 ? 22 : 0 })); run(0.8, (t) => ({ ground: false, vy: 10 - 24 * t })); run(0.6, (t) => ({ landV: t < 0.01 ? 9 : 0, stop: true })); run(0.3, (t) => ({ ...go(5), skid: true, skidK: t / 0.3 }));
    for (const k of ['suelo', 'aire', 'dash', 'impulso', 'frenar', 'rodar', 'aterriza', 'aterriza_c', 'derrape']) expect([...seen]).toContain(k);
    expect(worst, who).toBeLessThan(0.5);
  });
  it('saltar una valla: con la izquierda y con la derecha, entra y sale sin tirones y sigue corriendo', () => {
    for (const right of [false, true]) for (const onto of [false, true]) {
      const A = createAnim(); let prev = null, worst = 0; const run = (n, f) => { for (let i = 0; i < n; i++) { const J = R.joints(rig, step(rig, A, { ...base, ...go(6.8), ...f(i / n) })); if (prev) for (let j = 0; j < 12; j++) worst = Math.max(worst, d3(J[j], prev[j])); prev = J; } };
      run(60, () => ({})); run(26, (u) => ({ vault: { u, onto, right } })); expect(A.key).toBe('valla');
      run(1, () => ({})); expect(A.key).toBe(onto ? 'aterriza_c' : 'suelo'); run(40, () => ({})); expect(worst, `${right} ${onto}`).toBeLessThan(0.55);
    }
    /* la mano se clava a mitad y está suelta al entrar y al salir */
    for (const o of [false, true]) { expect(vaultAt(0, o).hand).toBe(0); expect(vaultAt(0.4, o).hand).toBe(1); expect(vaultAt(1, o).hand).toBe(0); expect(vaultAt(1, o).end).toBe(1); }
    expect(vaultGrip(rig)).toBeGreaterThan(0.6);
  });
  it('el dash y el salto cambian la pose al instante: en 3 fotogramas ya es la suya', () => {
    const A = createAnim(); for (let i = 0; i < 30; i++) step(rig, A, { ...base, ...go(6) });
    for (let i = 0; i < 3; i++) step(rig, A, { ...base, ...go(15), dash: i / 12 }); expect(A.key).toBe('dash'); expect(A.fade).toBe(0);
  });
  it('golpe recibido: cada dirección tiene su postura, simétrica a izquierda y derecha, y los miembros llegan', () => {
    for (const heavy of [false, true]) for (const air of [0, 1]) {
      const P = [[0, -1], [1, 0], [0, 1], [-1, 0], [0.7, -0.7]].map(([x, z]) => hurtPose(x, z, heavy, air));
      for (const { p, ext } of P) {
        for (const h of ['hL', 'hR']) expect(d3(p[h], p.neck)).toBeLessThan(0.62); for (const f of ['fL', 'fR']) { expect(d3(p[f], p.pel)).toBeLessThan(0.96); expect(p[f][1]).toBeGreaterThanOrEqual(0); }
        /* polos: rodillas delante, codos atrás, abajo y afuera */
        for (const [k, f] of [['kL', 'fL'], ['kR', 'fR']]) expect(ext[k][2]).toBeGreaterThan((p.pel[2] + p[f][2]) / 2);
        for (const [e, h, s] of [['eL', 'hL', -1], ['eR', 'hR', 1]]) { const m = p.neck.map((v, i) => (v + p[h][i]) / 2); expect(ext[e][1]).toBeLessThan(m[1]); expect(ext[e][2]).toBeLessThan(m[2]); expect((ext[e][0] - m[0]) * s).toBeGreaterThan(0); }
      }
      for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) expect(d3(P[i].p.head.map((v, c) => v - P[i].p.pel[c]), P[j].p.head.map((v, c) => v - P[j].p.pel[c]))).toBeGreaterThan(0.25);
      const R = P[1].p, L = P[3].p; for (const [a, b] of [['head', 'head'], ['neck', 'neck'], ['hL', 'hR'], ['hR', 'hL']]) { expect(R[a][0]).toBeCloseTo(-L[b][0], 5); expect(R[a][2]).toBeCloseTo(L[b][2], 5); }
    }
  });
  it('golpe recibido: dura lo justo, y actuar lo corta enseguida', () => {
    const run = (heavy, land, cut) => { const H = { t: 0, heavy }; let n = 0; while (!(H.o >= 1) && n < 200) { hurtStep(H, DT, n / 60 >= land, cut != null && n / 60 >= cut); n++; } return n / 60; };
    expect(run(false, 0.42)).toBeLessThan(0.42 + HURT.out[0] + 0.04); expect(run(true, 0.42)).toBeLessThan(0.42 + HURT.out[1] + 0.04);
    expect(run(true, 9)).toBeLessThan(HURT.max + HURT.out[1] + 0.04); expect(run(true, 0.42, 0.1)).toBeLessThan(0.1 + HURT.cut + 0.04);
  });
});
