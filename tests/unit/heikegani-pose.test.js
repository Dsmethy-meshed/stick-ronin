import { describe, it, expect } from 'vitest';
import '../../models/heikegani-pose.js';
import { readFileSync } from 'node:fs';
const K = globalThis.HEIKEGANI, I = K.I;
const rig = JSON.parse(readFileSync(new URL('../../models/heikegani_rig.json', import.meta.url), 'utf8'));
const DT = 1 / 60;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const d = (a, b) => Math.hypot(...sub(a, b));
const ang = (a, m, b) => { const u = sub(a, m), v = sub(b, m); return Math.acos(Math.max(-1, Math.min(1, dot(u, v) / (d(a, m) * d(b, m))))) * 180 / Math.PI; };
// cuánto se separa el medio de la recta raíz→final, y hacia dónde
const bend = (r, m, e) => { const u = sub(e, r), t = dot(sub(m, r), u) / dot(u, u); return [m[0] - r[0] - u[0] * t, m[1] - r[1] - u[1] * t, m[2] - r[2] - u[2] * t]; };
const run = (secs, vel, o, cb, st) => {
  st = st || K.state();
  for (let i = 0; i < secs * 60; i++) { const t = i * DT; K.step(st, DT, typeof vel === 'function' ? vel(t) : vel, typeof o === 'function' ? o(t) : o); cb && cb(st, t); }
  return st;
};
const LEN = K.SEGS.map(([a, b]) => d(K.RJ[a], K.RJ[b]));
// comprobación ligera: el expect de vitest, por cada punto y fotograma, es lentísimo (NaN también falla)
const si = (c, v, m) => { if (!c) throw new Error(`${v} no cumple ${m}`); };
const num = v => ({ toBe: m => si(v === m, v, '= ' + m), toBeLessThan: m => si(v < m, v, '< ' + m), toBeGreaterThan: m => si(v > m, v, '> ' + m), toBeLessThanOrEqual: m => si(v <= m, v, '<= ' + m), toBeGreaterThanOrEqual: m => si(v >= m, v, '>= ' + m) });
function check(st) {
  const J = st.J;
  for (const p of J) for (const c of p) num(Number.isFinite(c)).toBe(true);
  K.SEGS.forEach(([a, b], i) => num(Math.abs(d(J[a], J[b]) - LEN[i])).toBeLessThan(1e-6));
  num(Math.abs(d(J[0], J[2]) - .5)).toBeLessThan(1e-6);
  const up = sub(J[I.lomo], J[I.vientre]), fr = sub(J[I.frente], J[I.vientre]).map(x => x / .5), n = up.map(x => x / .42);
  num(Math.abs(dot(up, fr))).toBeLessThan(1e-6);
  const rt = [n[1] * fr[2] - n[2] * fr[1], n[2] * fr[0] - n[0] * fr[2], n[0] * fr[1] - n[1] * fr[0]]; // derecha del caparazón
  for (const L of K.LEGS) {
    const [r, m, e] = L.i.map(i => J[i]), b = bend(r, m, e), a = ang(r, m, e);
    num(a).toBeGreaterThanOrEqual(K.LIM.min - 1e-6); num(a).toBeLessThanOrEqual(K.LIM.max + 1e-6);
    num(dot(b, n) + L.sx * dot(b, rt)).toBeGreaterThan(0.02); // rodilla arriba y afuera respecto al caparazón, nunca hacia dentro
    num(e[1]).toBeGreaterThan(st.p.d.x > .02 && st.p.d.x < .98 ? -.03 : -1e-6); // al volcar, 2 cm como mucho durante el giro
  }
  for (const [s, sx] of [['i', -1], ['d', 1]]) {
    const r = J[I['hombro_' + s]], m = J[I['codo_' + s]], e = J[I['muneca_' + s]], b = bend(r, m, e), a = ang(r, m, e);
    num(a).toBeGreaterThanOrEqual(K.LIM.min - 1e-6); num(a).toBeLessThanOrEqual(K.LIM.max + 1e-6);
    num(sx * dot(b, rt) + .5 * dot(b, n)).toBeGreaterThan(0.01); // codo afuera
  }
}

describe('heikegani: pose procedural del cangrejo', () => {
  it('los puntos de reposo y los tramos son los del modelo', () => {
    expect(rig.RJ.length).toBe(K.RJ.length);
    rig.RJ.forEach((p, i) => p.forEach((c, k) => expect(c).toBeCloseTo(K.RJ[i][k], 4)));
    expect(rig.segs).toEqual(K.SEGS);
    expect(rig.tris).toBeLessThanOrEqual(1800);
  });

  const V = { quieto: {}, 'de lado 2': { vx: 2 }, 'de lado -4': { vx: -4 }, 'adelante 1,5': { vz: 1.5 }, 'lado y giro': { vx: 2.5, vz: -.6, w: 2 }, girando: { w: -3 } };
  for (const [n, v] of Object.entries(V)) it(`largos fijos, rodillas arriba y afuera, codos afuera y topes: ${n}`, () => { run(4, v, {}, check); });
  const O = ['guard', 'open', 'stagger', 'dead'];
  for (const k of O) for (const a of [.3, .7, 1]) it(`igual con ${k} = ${a}, quieto y andando`, () => { run(1.2, {}, { [k]: a }, check); run(1.2, { vx: 3 }, { [k]: a }, check); });
  it('igual en todas las mezclas de estados y fases del golpe', () => {
    for (let m = 0; m < 16; m++) run(1.4, { vx: m % 3 - 1, w: m % 2 }, t => ({ guard: m & 1, open: (m >> 1) & 1, stagger: (m >> 2) & 1, dead: (m >> 3) & 1, strike: (t / .9) % 1 }), check);
  });

  it('los pies que apoyan no patinan en el mundo (recto, girando, acelerando)', () => {
    for (const vel of [() => ({ vx: 3 }), () => ({ vx: 2, vz: 1, w: 1.5 }), t => ({ vx: 3 * Math.sin(t * 2), vz: Math.cos(t * 3), w: Math.sin(t) })]) {
      let x = 0, z = 0, yaw = 0, worst = 0, moved = 0; const prev = [];
      run(5, t => { const v = vel(t); const w = v.w || 0, c = Math.cos(yaw), s = Math.sin(yaw); x += (v.vx * c + (v.vz || 0) * s) * DT; z += ((v.vz || 0) * c - v.vx * s) * DT; yaw += w * DT; return v; }, {}, st => {
        const W = K.world(st, x, 0, z, yaw, 1);
        K.LEGS.forEach((L, k) => { const p = W[L.i[2]].slice(), pl = st.feet[k].plant && st.J[L.i[2]][1] < 1e-6; if (pl && prev[k]) { worst = Math.max(worst, d(p, prev[k])); moved++; } prev[k] = pl ? p : null; });
      });
      expect(moved).toBeGreaterThan(500);
      expect(worst).toBeLessThan(1e-6);
    }
  });

  it('trípode: siempre hay tres pies o más en el suelo, y se alternan', () => {
    const seen = new Set();
    run(3, { vx: 3 }, {}, st => { const on = st.feet.map(F => F.plant); expect(on.filter(Boolean).length).toBeGreaterThanOrEqual(3); seen.add(on.map(Number).join('')); });
    expect(seen.has('101010') && seen.has('010101')).toBe(true);
  });

  it('al pararse, los pies vuelven a su sitio y se quedan quietos', () => {
    const st = run(2, { vx: 3 }, {}); run(2, {}, {}, null, st);
    K.LEGS.forEach((L, k) => { expect(Math.hypot(st.feet[k].x - L.home[0], st.feet[k].z - L.home[2])).toBeLessThan(.06); expect(st.feet[k].plant).toBe(true); });
  });

  it('sin saltos: ningún punto se mueve más de 0,30 m por fotograma al cambiar de estado de golpe', () => {
    const st = K.state(); let prev = st.J.map(p => p.slice()), worst = 0;
    const S = [{}, { guard: 1 }, { open: 1 }, { guard: 1, strike: .3 }, { strike: .5 }, {}, { stagger: 1 }, { strike: .5 }, { dead: 1 }, {}, { dead: 1 }];
    S.forEach((o, i) => run(i % 2 ? .6 : .25, { vx: i % 3 * 2 - 2 }, o, s => { s.J.forEach((p, k) => { worst = Math.max(worst, d(p, prev[k])); }); prev = s.J.map(p => p.slice()); }, st));
    expect(worst).toBeLessThan(.30);
  });

  it('cada postura hace lo que dice', () => {
    const g = run(1, {}, { guard: 1 }), o = run(1, {}, { open: 1 }), x = run(2, {}, { dead: 1 });
    // en guardia la garra cruza por delante tapando el centro; abierta, apunta hacia fuera y deja el frente libre
    expect(g.J[I.muneca_i][0]).toBeLessThan(-.4); expect(g.J[I.garra_i][0]).toBeGreaterThan(.4); expect(g.J[I.garra_i][2]).toBeGreaterThan(.6);
    expect(o.J[I.garra_i][0]).toBeLessThan(-1);
    // muerto: lomo abajo, patas encogidas hacia el centro y por encima del vientre
    expect(x.J[I.lomo][1]).toBeLessThan(x.J[I.vientre][1] - .35);
    for (const L of K.LEGS) { expect(x.J[L.i[2]][1]).toBeGreaterThan(x.J[I.vientre][1] + .2); expect(Math.abs(x.J[L.i[2]][0])).toBeLessThan(.5); }
    // golpe: carga arriba, luego llega por delante del escudo
    let hi = 0, fw = 0; run(1, {}, t => ({ strike: t }), (st, t) => { if (t < .42) hi = Math.max(hi, st.J[I.garra_d][1]); if (t > .5 && t < .75) fw = Math.max(fw, st.J[I.garra_d][2]); });
    expect(hi).toBeGreaterThan(1.3); expect(fw).toBeGreaterThan(1.5);
  });

  it('world() gira como zmodel: adelante (z local) va a (sen yaw, cos yaw)', () => {
    const st = K.state(), W = K.world(st, 5, 1, 7, Math.PI / 2, 2);
    expect(W[I.frente][0]).toBeCloseTo(6, 5); expect(W[I.frente][1]).toBeCloseTo(2, 5); expect(W[I.frente][2]).toBeCloseTo(7, 5);
  });
});
