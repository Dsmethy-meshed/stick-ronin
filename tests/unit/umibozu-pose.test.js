import { describe, it, expect } from 'vitest';
import '../../models/umibozu-pose.js';
import { readFileSync } from 'node:fs';
const U = globalThis.UMIBOZU, I = U.I, DT = 1 / 60;
const rig = JSON.parse(readFileSync(new URL('../../models/umibozu_rig.json', import.meta.url), 'utf8'));
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const d = (a, b) => Math.hypot(...sub(a, b));
const ang = (a, m, b) => { const u = sub(a, m), v = sub(b, m); return Math.acos(Math.max(-1, Math.min(1, dot(u, v) / (d(a, m) * d(b, m))))) * 180 / Math.PI; };
const bend = (r, m, e) => { const u = sub(e, r), t = dot(sub(m, r), u) / dot(u, u); return [m[0] - r[0] - u[0] * t, m[1] - r[1] - u[1] * t, m[2] - r[2] - u[2] * t]; };
const C0 = { x: 0, y: 0, z: 0, yaw: 0, s: 1 };
const run = (secs, o, cb, st, ctx) => { st = st || U.state(); for (let i = 0; i < Math.round(secs * 60); i++) { const t = i * DT; U.step(st, DT, typeof ctx === 'function' ? ctx(t) : ctx || C0, typeof o === 'function' ? o(t) : o); cb && cb(st, t); } return st; };
const LEN = U.SEGS.map(([a, b]) => d(U.RJ[a], U.RJ[b]));
const TG = { i: [-2.4, 1.2, 6.2], d: [2.6, 1.2, 6] };
// comprobación ligera: el expect de vitest, por cada punto y fotograma, es lentísimo (NaN también falla)
const si = (c, v, m) => { if (!c) throw new Error(`${v} no cumple ${m}`); };
const num = v => ({ toBe: m => si(v === m, v, '= ' + m), toBeLessThan: m => si(v < m, v, '< ' + m), toBeGreaterThan: m => si(v > m, v, '> ' + m), toBeLessThanOrEqual: m => si(v <= m, v, '<= ' + m), toBeGreaterThanOrEqual: m => si(v >= m, v, '>= ' + m) });
function check(st) {
  const J = st.J;
  for (const p of [...J, ...st.W, ...st.hits.map(h => h.p)]) for (const c of p) num(Number.isFinite(c)).toBe(true);
  U.SEGS.forEach(([a, b], i) => num(Math.abs(d(J[a], J[b]) - LEN[i])).toBeLessThan(1e-6));
  const sh = sub(J[I.hombro_d], J[I.hombro_i]).map(x => x / 5); // eje de los hombros
  for (const s of ['i', 'd']) {
    const j = n => J[I[n + '_' + s]], x = U.SX[s], b = bend(j('hombro'), j('codo'), j('muneca')), a = ang(j('hombro'), j('codo'), j('muneca'));
    num(a).toBeGreaterThanOrEqual(U.LIM.min - 1e-6); num(a).toBeLessThanOrEqual(U.LIM.max + 1e-6);
    const n = Math.hypot(...b);
    num((b[1] * U.POLE[1] + x * dot(b, [sh[0], 0, sh[2]]) - b[2] * .35) / n).toBeGreaterThan(0.05); // codo afuera, arriba y atrás, nunca hacia el pecho ni colgando hacia dentro
    num(x * dot(b, [sh[0], 0, sh[2]])).toBeGreaterThan(-.35);
    // mano: marco ortogonal; los dedos solo se doblan hacia la palma
    const dr = sub(j('dorso'), j('muneca')), dd = sub(j('palma'), j('muneca')).map(q => q / 1.5);
    num(Math.abs(dot(dr, dd))).toBeLessThan(1e-6); num(Math.abs(Math.hypot(...dr) - 1)).toBeLessThan(1e-6);
    const f1 = sub(j('medio'), j('palma')), f2 = sub(j('punta'), j('medio'));
    num(dot(f1, dr)).toBeLessThanOrEqual(1e-9); num(dot(f2, dr)).toBeLessThanOrEqual(dot(f1, dr) + 1e-9); num(dot(f2, dd)).toBeGreaterThan(0);
  }
}

describe('umibozu: pose procedural del coloso', () => {
  it('los puntos de reposo y los tramos son los del modelo', () => {
    expect(rig.RJ.length).toBe(U.RJ.length);
    rig.RJ.forEach((p, i) => p.forEach((c, k) => expect(c).toBeCloseTo(U.RJ[i][k], 4)));
    expect(rig.segs).toEqual(U.SEGS);
    expect(rig.tris).toBeLessThanOrEqual(3500);
  });

  const CASES = {
    quieto: {}, emerge: t => ({ rise: t / 2 }), 'se hunde': t => ({ sink: t / 2 }), rota: { broken: 1 }, 'rota a medias': { broken: .5 },
    'barrido i': t => ({ i: { sweep: t / 2 } }), 'barrido d lejos y alto': t => ({ d: { sweep: t / 2, r: 8, y: 2.5 } }), 'barrido d corto': t => ({ d: { sweep: t / 2, r: 4, a0: 1.7, a1: -1 } }),
    'golpe i': t => ({ i: { slam: t / 1.5, target: TG.i, pinned: t > 1 } }), 'golpe d fuera de alcance': t => ({ d: { slam: t / 1.5, target: [9, 1, 12] } }), 'golpe pegado al cuerpo': t => ({ d: { slam: t / 1.5, target: [.5, 1, 2.5] } }),
    'clavada y rota': { broken: 1, d: { target: TG.d, pinned: true } }, 'clavada y barriendo con la otra': t => ({ i: { target: TG.i, pinned: true }, d: { sweep: t / 2 } }), 'clavada al hundirse': t => ({ sink: t, i: { target: TG.i, pinned: true } }),
  };
  for (const [n, o] of Object.entries(CASES)) it(`largos fijos, codos afuera, topes y dedos hacia la palma: ${n}`, () => { run(2.2, o, check); });

  it('la mano clavada no se mueve del punto del mundo aunque el cuerpo se mueva, se balancee o se rompa la postura', () => {
    for (const s of ['i', 'd']) for (const [ctx0, T] of [[C0, TG[s]], [{ x: 10, y: -1, z: -4, yaw: 2, s: 1.3 }, null]]) {
      const c = Math.cos(ctx0.yaw), n = Math.sin(ctx0.yaw), l = TG[s], target = T || [ctx0.x + (l[0] * c + l[2] * n) * ctx0.s, ctx0.y + l[1] * ctx0.s, ctx0.z + (l[2] * c - l[0] * n) * ctx0.s];
      let hand = null, worst = 0, off = 0, nailed = 0, tot = 0;
      const ctx = t => ({ ...ctx0, x: ctx0.x + .5 * Math.sin(t * 1.5), z: ctx0.z + .3 * Math.sin(t) });
      run(5, t => ({ broken: t > 3 ? 1 : 0, [s]: { slam: Math.min(1, t / 1), target, pinned: t > .9 } }), (st, t) => {
        if (t < 1) return; tot++; if (st.arms[s].nailed) nailed++;
        const h = st.hits.find(q => q.n === 'mano_' + s).p; if (hand) worst = Math.max(worst, d(h, hand)); hand = h.slice(); off = Math.max(off, d(h, target));
      }, null, ctx);
      expect(nailed / tot).toBe(1); expect(off).toBeLessThan(.02); expect(worst).toBeLessThan(.02);
    }
  });

  it('sin saltos: cambiar de estado de golpe no mueve nada más rápido de lo que pide el golpe', () => {
    const st = run(1, {}); let prev = st.J.map(p => p.slice());
    const S = [[{}, .35], [{ i: { sweep: .5 } }, 1], [{}, .7], [{ broken: 1 }, .7], [{ d: { target: TG.d, pinned: true } }, 1.3], [{ broken: 1 }, .7], [{}, .7], [{ sink: 1 }, .8], [{ i: { slam: .4, target: TG.i } }, .9], [{}, .7]];
    for (const [o, max] of S) { let w = 0; run(1, o, s => { s.J.forEach((p, k) => { w = Math.max(w, d(p, prev[k])); }); prev = s.J.map(p => p.slice()); }, st); expect(w, JSON.stringify(o)).toBeLessThan(max); }
  });

  it('cada estado hace lo que dice', () => {
    const id = run(2, {}), br = run(3, { broken: 1 }), sk = run(3, { sink: 1 }), head = st => st.hits[0].p;
    expect(id.J[I.craneo][1]).toBeGreaterThan(8.5); expect(id.J[I.craneo][1]).toBeLessThan(10);
    expect(head(br)[1]).toBeLessThan(U.DECK + 2); expect(head(br)[1]).toBeGreaterThan(U.DECK + 1); expect(head(br)[2]).toBeGreaterThan(4); // a mano, sobre la cubierta
    const lo = run(3, { broken: 1, deck: 3 }); expect(head(lo)[1] - head(br)[1]).toBeCloseTo(1.8, 1);
    for (const p of sk.J) expect(p[1]).toBeLessThan(1.1); // hundido del todo
    expect(run(1, { rise: 0 }).J[I.craneo][1]).toBeLessThan(0);
    // barrido: va de su lado al contrario, bajo
    for (const s of ['i', 'd']) { let a = null, b = null, hi = 0; run(1.6, t => ({ [s]: { sweep: t / 1.6 } }), (st, t) => { const h = st.hits[s === 'i' ? 2 : 3].p, q = t / 1.6; if (q > .36 && !a) a = h.slice(); if (q > .4 && q < .75) hi = Math.max(hi, h[1]); if (q < .78) b = h.slice(); });
      expect(a[0] * U.SX[s]).toBeGreaterThan(3.5); expect(b[0] * U.SX[s]).toBeLessThan(0); expect(hi).toBeLessThan(U.DECK + 2.2); }
    // golpe: primero sube por encima de la cabeza o casi
    let top = 0; run(1, t => ({ d: { slam: t, target: TG.d } }), (st, t) => { top = Math.max(top, st.hits[3].p[1]); }); expect(top).toBeGreaterThan(6.5);
  });

  it('la cabeza sigue al jugador con topes', () => {
    const st = run(3, { look: [20, 1, 2] }), f = sub(st.J[I.cara], st.J[I.nuca]); expect(f[0]).toBeGreaterThan(.8); expect(Math.atan2(f[0], f[2])).toBeLessThan(.95);
  });
});
