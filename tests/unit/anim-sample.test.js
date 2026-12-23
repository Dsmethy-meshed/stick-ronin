import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import * as K from '../../src/engine/anim-sample.js';

/* las 62 animaciones que trae el editor (de serie y generadas), copiadas de su biblioteca el 23 dic 2026 */
const ANIMS = JSON.parse(fs.readFileSync(new URL('../fixtures/animaciones-editor.json', import.meta.url), 'utf8'));
const D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), clone = (o) => JSON.parse(JSON.stringify(o));
const world = (f) => { const J = K.finishPose(f.p).map((l) => K.toW(f, l)); J.push(K.dirToW(f, f.blade).map((v, i) => v + J[7][i])); return J; };
/* salto de verdad: al mirar 60 veces más fino alrededor de un paso grande, sigue habiendo un paso de más de 1 cm */
function jump(f, dur) {
  let pr = world(f(0)), n = 0;
  for (let i = 1; i <= dur * 600; i++) {
    const t = i / 600, q = world(f(t)); let j = -1; for (let k = 0; k < 13; k++) if (D(q[k], pr[k]) > 0.05) { j = k; break; }
    if (j >= 0) { let p = pr; for (let s = 1; s <= 100; s++) { const r = world(f(t - 1 / 600 + s / 60000)); if (D(r[j], p[j]) > 0.02) return { t, j, d: D(r[j], p[j]) }; p = r; } n++; }
    pr = q;
  }
  return null;
}

describe('SRKF: un solo reproductor de animaciones', () => {
  it('en cada clave, la postura es exactamente la dibujada (salvo el pie clavado)', () => {
    for (const a of ANIMS) for (const k of a.keys) { const f = K.sampleRaw(a, k.t); for (const j of K.JN) expect(D(f.p[j], k.p[j])).toBeLessThan(1e-6); }
  });
  it('codos, manos, pies y hoja se mueven sin saltos en todas', () => { for (const a of ANIMS) { K.prep(a); expect(jump((t) => K.sample(a, t), a.dur), a.name).toBeNull(); } }, 30000);
  it('preparada (juego) y sin preparar (editor) dan lo mismo', () => {
    for (const a of ANIMS.slice(0, 20)) { const b = clone(a); for (let t = 0; t <= a.dur; t += 0.031) world(K.sample(a, t)).forEach((q, j) => expect(D(q, world(K.sample(b, t))[j])).toBeLessThan(1e-9)); }
  });
  it('un pie clavado no patina, también con el cuerpo girado; corriendo no se clava', () => {
    const P = { head: [0, 1.6, 0.06], neck: [0, 1.45, 0.04], pel: [0, 0.8, 0], hL: [-0.1, 1.03, 0.28], hR: [0.15, 1, 0.26], fL: [-0.16, 0, 0.16], fR: [0.16, 0, -0.12] };
    const k = (t, z, ry) => ({ t, ease: 'inout', p: clone(P), blade: [0, 0, 1], root: [0, 0, z], ry }), a = { dur: 0.4, keys: [k(0, 0, 0), k(0.4, 0.25, 40)] };
    const w0 = K.toW(K.sample(a, 0), P.fL); for (let t = 0; t <= 0.4; t += 0.02) expect(D(K.finishPose(K.sample(a, t).p).map((l) => K.toW(K.sample(a, t), l))[9], w0)).toBeLessThan(0.012);
    expect(K.toW(K.sample(a, 0.4, true), K.sample(a, 0.4, true).p.fL)[2]).toBeGreaterThan(0.2);
  });
});

describe('Física estilo Cascadeur', () => {
  const ph = (a, pre) => ({ ...clone(a), phys: { ...K.PHYS_DEF, ...K.PHYS_PRE[pre] } });
  const scan = (a, b, f) => { for (let t = 0; t <= a.dur; t += 1 / 60) f(t, K.sampleBase(a, t), K.sample(b, t)); };
  it('empieza y acaba en la postura dibujada y no toca el avance del cuerpo', () => {
    for (const a0 of ANIMS) { if (a0.loop) continue; const b = ph(a0, 'heavy'); K.prep(b); for (const t of [0, a0.dur]) world(K.sampleBase(a0, t)).forEach((q, j) => expect(D(q, world(K.sample(b, t))[j]), a0.name + ' ' + j).toBeLessThan(0.03)); scan(a0, b, (t, x, y) => expect(D(x.root, y.root)).toBeLessThan(0.012)); }
  });
  it('se nota, tiene tope y lo pesado se nota más', () => {
    let L = 0, H = 0; for (const a of ANIMS) { const l = ph(a, 'light'), h = ph(a, 'heavy'); K.prep(l); K.prep(h); let ml = 0, mh = 0; const ry = a.keys.some((k) => k.rx || k.rz);
      scan(a, l, (t, x, y) => { const X = world(x), Y = world(y); for (let j = 0; j < 12; j++) ml = Math.max(ml, D(X[j], Y[j])); }); scan(a, h, (t, x, y) => { const X = world(x), Y = world(y); for (const j of [0, 1, 3, 7]) mh = Math.max(mh, D(X[j], Y[j])); }); L += ml; H += mh; if (!ry) expect(mh, a.name).toBeLessThan(0.45); }
    expect(L / ANIMS.length).toBeGreaterThan(0.03); expect(H / ANIMS.length).toBeGreaterThan(0.05);
  });
  it('sin saltos, sin hundirse, sin patinar y con los huesos de su largo', () => {
    for (const a of ANIMS) { const b = ph(a, 'heavy'); K.prep(b); expect(jump((t) => K.sample(b, t), a.dur), a.name).toBeNull();
      let pr = null; scan(a, b, (t, x, y) => { const X = world(x), Y = world(y); expect(Math.abs(D(X[1], X[3]) - D(Y[1], Y[3])), a.name + ' tronco').toBeLessThan(0.01); expect(Math.abs(D(X[0], X[1]) - D(Y[0], Y[1])), a.name + ' cuello').toBeLessThan(0.01); for (const q of Y) expect(q[1]).toBeGreaterThan(-0.35);
        if (pr) for (const j of [9, 11]) if (X[j][1] < 0.02 && pr[0][j][1] < 0.02) expect(D(Y[j], pr[1][j]) - D(X[j], pr[0][j]), a.name + ' pie ' + t.toFixed(2)).toBeLessThan(0.015); pr = [X, Y]; }); }
  }, 30000);
  it('un ciclo no tiene costura', () => { for (const a of ANIMS.filter((x) => x.loop)) { const b = ph(a, 'heavy'); world(K.sample(b, 0)).forEach((q, j) => expect(D(q, world(K.sample(b, b.dur))[j]), a.name + ' ' + j).toBeLessThan(0.03)); } });
  it('en un salto, el centro de masas cae con la gravedad elegida', () => {
    const P = { head: [0, 1.6, 0.06], neck: [0, 1.45, 0.04], pel: [0, 0.9, 0], hL: [-0.2, 1.03, 0.2], hR: [0.2, 1, 0.2], fL: [-0.1, 0, 0], fR: [0.1, 0, 0] }, k = (t, y) => ({ t, ease: 'lin', p: clone(P), blade: [0, 0, 1], root: [0, y, 0], ry: 0 });
    const a = { dur: 0.8, keys: [k(0, 0), k(0.1, 0), k(0.4, 0.5), k(0.7, 0), k(0.8, 0)], phys: { ...K.PHYS_DEF, gravity: 9.8 } }, { com: C, ts } = K.getPhys(a), dt = ts[1], m = ts.findIndex((t) => t > 0.36), q = 12;
    expect((C[m + q][1] - 2 * C[m][1] + C[m - q][1]) / (q * dt) ** 2).toBeCloseTo(-9.8, -0.3);
  });
});
