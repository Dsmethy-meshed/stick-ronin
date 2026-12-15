import { describe, it, expect } from 'vitest';
import '../../models/shuten-pose.js';
import { readFileSync } from 'node:fs';
const K = globalThis.SHUTEN, I = K.I, DT = 1 / 60, S = 2;
const rig = JSON.parse(readFileSync(new URL('../../models/shuten_rig.json', import.meta.url), 'utf8'));
// el esqueleto humano es el del juego: se usan su ik3 y su finishPose de verdad, sacados de index.html
const src = readFileSync(new URL('../../index.html', import.meta.url), 'utf8').replace(/\r/g, '');
const grab = n => { const a = src.indexOf('function ' + n + '('); return src.slice(a, src.indexOf('\n}\n', a) + 2); };
const finishPose = new Function('const lerp3=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);' + grab('ik3') + grab('finishPose') + ';return finishPose')();
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], d = (a, b) => Math.hypot(...sub(a, b));
const bend = (r, m, e) => { const u = sub(e, r), t = dot(sub(m, r), u) / dot(u, u); return [m[0] - r[0] - u[0] * t, m[1] - r[1] - u[1] * t, m[2] - r[2] - u[2] * t]; };
const BASE = { pel: [0, .9, 0], neck: [0, 1.36, .16], head: [0, 1.49, .24], hL: [-.44, .92, .12], hR: [.42, 1.05, .10], fL: [-.27, 0, .10], fR: [.27, 0, -.04], club: [.15, .5, -.85] };
const toW = (yaw, o) => l => { const c = Math.cos(yaw), s = Math.sin(yaw), x = l[0] * S, z = l[2] * S; return [o[0] - c * x + s * z, o[1] + l[1] * S, o[2] + s * x + c * z]; };
const si = (c, v, m) => { if (!c) throw new Error(`${v} no cumple ${m}`); };
const EXT = K.SEGS.map((s, i) => i).filter(i => i > 10), LEN = K.SEGS.map(([a, b]) => d(K.RJ[a], K.RJ[b]) * S);
const run = (secs, o, g, cb, st, yaw = 0, pos = () => [0, 0, 0]) => {
  st = st || K.state();
  for (let i = 0; i < Math.round(secs * 60); i++) {
    const t = i * DT, w = K.pose(st, DT, BASE, typeof o === 'function' ? o(t) : o), J = finishPose(w.head, w.neck, w.pel, w.hL, w.hR, w.fL, w.fR).map(toW(yaw, pos(t)));
    const W = K.rig(st, DT, J, yaw, S, { club: w.club, gourd: typeof g === 'function' ? g(t) : g || 0 }); cb && cb(st, t, W, J, w);
  }
  return st;
};
function check(st, t, W, J) {
  for (const p of [...W, st.mouth.p, st.mouth.d, st.spout.p, st.gourdMid]) for (const c of p) si(Number.isFinite(c), c, 'finito');
  for (const i of EXT) { const [a, b] = K.SEGS[i]; si(Math.abs(d(W[a], W[b]) - LEN[i]) < 1e-6, d(W[a], W[b]), `largo fijo de ${K.NAMES[a]}>${K.NAMES[b]}`); }
  // brazos y piernas del juego: largos fijos, codos atrás o abajo y nunca delante; rodillas delante
  for (const [r, m, e, l] of [[1, 4, 5, .3], [1, 6, 7, .3], [3, 8, 9, .47], [3, 10, 11, .47]]) { si(Math.abs(d(J[r], J[m]) - l * S) < 1e-3, d(J[r], J[m]), 'largo'); si(Math.abs(d(J[m], J[e]) - l * S) < 1e-3, d(J[m], J[e]), 'largo'); }
}

describe('shuten-dōji: adornos con muelle y poses nuevas', () => {
  it('el reposo del módulo es el del modelo, y rig() lo reproduce', () => {
    rig.RJ.forEach((p, i) => p.forEach((c, k) => expect(c).toBeCloseTo(K.RJ[i][k], 4)));
    expect(rig.segs.map(s => s.slice(0, 2))).toEqual(K.SEGS.map(s => s.slice(0, 2)));
    expect(rig.tris).toBeLessThanOrEqual(3200);
    const W = K.rig(K.state(), 1e-6, K.RJ.slice(0, 12), 0, 1, { club: [0, 0, 1] });
    for (const n of ['cara', 'barriga', 'maza', 'calabaza0', 'calabaza1', 'quijada0', 'quijada1', 'faja0']) expect(d(W[I[n]], K.RJ[I[n]]), n).toBeLessThan(.01);
  });
  const P = { quieto: {}, beber: t => ({ drink: t / 2 }), fuego: t => ({ fire: t / 2 }), 'las dos a la vez': t => ({ drink: t / 2, fire: t / 2 }) };
  for (const [n, o] of Object.entries(P)) for (const g of [0, 1]) it(`largos fijos y sin NaN: ${n}, calabaza ${g}`, () => { for (const yaw of [0, 2.2]) run(2.2, o, g, check, null, yaw, t => [Math.sin(t * 3) * 2, 0, t]); });

  it('codos y rodillas con sentido en las poses nuevas', () => {
    for (const o of [t => ({ drink: t / 2 }), t => ({ fire: t / 2 })]) run(2, o, 1, (st, t, W, J) => {
      for (const [r, m, e] of [[3, 8, 9], [3, 10, 11]]) si(bend(J[r], J[m], J[e])[2] > 0, t, 'rodilla delante');
      for (const [r, m, e, x] of [[1, 4, 5, 1], [1, 6, 7, -1]]) { const b = bend(J[r], J[m], J[e]); si(x * b[0] * .7 - b[1] * .3 - b[2] * .6 > 0, t, 'codo afuera, abajo y atrás'); }
    });
  });

  it('beber: la boca de la calabaza llega a la suya y mira hacia arriba', () => {
    let n = 0; run(2, t => ({ drink: t / 2 }), 1, (st, t) => { if (t > .7 && t < 1.5) { n++; expect(d(st.spout.p, st.mouth.p)).toBeLessThan(.2); expect(st.mouth.d[1]).toBeGreaterThan(.4); expect(st.spout.d[1]).toBeLessThan(0); } }); expect(n).toBeGreaterThan(40);
  });
  it('fuego: primero echa la cabeza atrás, luego escupe hacia delante con la boca abierta', () => {
    run(2, t => ({ fire: t / 2 }), 1, (st, t) => { const q = t / 2; if (q > .28 && q < .33) expect(st.mouth.p[2]).toBeLessThan(.6); if (q > .52 && q < .84) { expect(st.mouth.d[2]).toBeGreaterThan(.7); expect(st.mouth.p[2]).toBeGreaterThan(.9); expect(st.jaw).toBeGreaterThan(.9); } });
  });
  it('con las fases a 0 devuelve la pose base tal cual', () => { const w = K.pose(K.state(), DT, BASE, {}); for (const k in BASE) expect(w[k]).toEqual(BASE[k]); });

  it('la melena no se mete en la espalda y las cintas quedan por delante', () => {
    run(3, t => ({ drink: t / 3 }), 1, (st, t, W) => { if (t < .3) return; expect(W[I.melena2][2] - W[I.pelvis][2]).toBeLessThan(-.1); expect(W[I.faja2][2] - W[I.pelvis][2]).toBeGreaterThan(.2); });
  });

  it('sin saltos: cortar una pose a medias o cambiar la calabaza de sitio no da tirones', () => {
    const st = run(.5, {}, 0); let prev = st.W.map(p => p.slice()), w = 0, who = '';
    const cb = s => { s.W.forEach((p, k) => { const q = d(p, prev[k]); if (q > w) { w = q; who = K.NAMES[k]; } }); prev = s.W.map(p => p.slice()); };
    for (const [o, g] of [[{ drink: .5 }, 0], [{}, 0], [{ fire: .6 }, 1], [{ drink: .5 }, 1], [{}, 1], [{}, 0], [{ fire: .3 }, 0], [{}, 1]]) run(.7, o, g, cb, st);
    expect(w, who).toBeLessThan(.9); // la punta de una maza de 2,5 m
  });
  it('al teletransportarse, los adornos no se estiran por el mapa', () => {
    const st = run(1, {}, 0); run(.1, {}, 0, (s, t, W) => { for (const p of W) expect(d(p, W[3])).toBeLessThan(4); }, st, 1, () => [30, 4, -20]);
  });
});
