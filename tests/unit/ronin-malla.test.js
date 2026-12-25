/* La malla del protagonista se dobla bien: se deforma aquí con las mismas cuentas que el shader (cuaterniones duales, 4 huesos por vértice) y se mide.
 * MALLA=carpeta prueba otra malla (ronin.glb y ronin_rig.json); con la de antes del 25 dic 2026 fallan rodilla, hombro y fajín. */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import '../../models/ronin-clips.js';
import * as R from '../../src/engine/ronin-rig.js';

const DIR = process.env.MALLA || new URL('../../models', import.meta.url).pathname.replace(/^\/(\w:)/, '$1');
const RIG = JSON.parse(readFileSync(DIR + '/ronin_rig.json', 'utf8')), glb = readFileSync(DIR + '/ronin.glb');
const jl = glb.readUInt32LE(12), js = JSON.parse(glb.subarray(20, 20 + jl).toString()), bin = glb.subarray(28 + jl), pr = js.meshes[0].primitives[0];
const acc = (i) => { const a = js.accessors[i], v = js.bufferViews[a.bufferView], n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type], [sz, rd, k] = { 5126: [4, 'readFloatLE', 1], 5123: [2, 'readUInt16LE', 65535], 5125: [4, 'readUInt32LE', 1], 5121: [1, 'readUInt8', 255] }[a.componentType], st = v.byteStride || sz * n, o = (v.byteOffset || 0) + (a.byteOffset || 0);
  return Array.from({ length: a.count }, (_, j) => Array.from({ length: n }, (_, c) => bin[rd](o + j * st + c * sz) / (a.normalized ? k : 1))); };
const POS = acc(pr.attributes.POSITION), NOR = acc(pr.attributes.NORMAL), IDX = acc(pr.indices).map((v) => v[0]), C0 = acc(pr.attributes.COLOR_0), four = RIG.nw === 4, W1 = four && acc(pr.attributes.TEXCOORD_1), W2 = four && acc(pr.attributes.TEXCOORD_2);
const SEG = POS.map((_, i) => { const c = C0[i], b = (x) => Math.round(x * RIG.enc); return four ? [[b(c[0]), 1 - W1[i][0] - W1[i][1] - W2[i][0]], [b(c[1]), W1[i][0]], [b(c[2]), W1[i][1]], [b(c[3]), W2[i][0]]] : [[b(c[0]), c[2]], [b(c[1]), 1 - c[2]]]; });
const rig = R.makeRig({ ...globalThis.RONIN, skel: RIG.skel }), { qmul, qrot } = R;
const len = (a) => Math.hypot(...a), sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
/* puntos de la malla en una pose (J = 12 puntos en el espacio del modelo) */
function skin(J, o) {
  const S = R.solve(rig, J, o || {}), B = Array.from({ length: R.NB }, (_, b) => ({ q: qmul([...S.G.slice(b * 4, b * 4 + 4)], rig.A[b]), p: S.pos[b], h: rig.meshHead[b] }));
  if (rig.help) R.helpers(rig, S).forEach((x, i) => B.push({ q: qmul(x.q, rig.help[i].A), p: x.p, h: rig.help[i].head }));
  for (const b of B) { const t = sub(b.p, qrot(b.q, b.h.map((v) => v * rig.K))); b.d = qmul([...t, 0], b.q).map((v) => v * 0.5); }
  const P = POS.map((v, i) => { let q = [0, 0, 0, 0], d = [0, 0, 0, 0]; const q0 = B[SEG[i][0][0]].q; for (const [b, w] of SEG[i]) if (w > 0.002) { const s = dot(B[b].q, q0) < 0 ? -w : w; q = q.map((x, k) => x + B[b].q[k] * s); d = d.map((x, k) => x + B[b].d[k] * s); }
    const l = len(q); q = q.map((x) => x / l); d = d.map((x) => x / l); const r = qrot(q, v.map((x) => x * rig.K)), t = qmul(d, [-q[0], -q[1], -q[2], q[3]]); return r.map((x, k) => x + 2 * t[k]); });
  return { P, S, B };
}
const M = (J) => J.map((p) => [-p[0], p[1], p[2]]);
const STAND = [[0, 1.6, 0.06], [0, 1.45, 0.04], [0, 1.21, 0.02], [0, 0.9, 0], [-0.25, 1.2, 0.0], [-0.27, 0.93, 0.08], [0.25, 1.2, 0.0], [0.27, 0.93, 0.08], [-0.1, 0.46, 0.05], [-0.12, 0, 0.0], [0.1, 0.46, 0.05], [0.12, 0, 0.0]];
const POSES = {
  parado: M(STAND),
  zancada: M(STAND.map((p, i) => ({ 0: [0, 1.35, 0.2], 1: [0, 1.2, 0.17], 2: [0, 0.98, 0.08], 3: [0, 0.66, 0], 4: [-0.24, 1.05, 0.35], 5: [-0.05, 1.0, 0.55], 6: [0.24, 1.05, 0.35], 7: [0.05, 0.95, 0.5], 8: [-0.14, 0.6, 0.46], 9: [-0.15, 0.13, 0.46], 10: [0.14, 0.4, -0.38], 11: [0.16, 0.1, -0.72] })[i] || p)),
  brazos_arriba: M(STAND.map((p, i) => ({ 4: [-0.24, 1.7, 0.08], 5: [-0.06, 1.93, 0.12], 6: [0.24, 1.7, 0.08], 7: [0.06, 1.9, 0.14] })[i] || p)),
  cruzado: M(STAND.map((p, i) => ({ 4: [-0.08, 1.25, 0.24], 5: [0.2, 1.22, 0.32], 6: [0.12, 1.2, 0.24], 7: [-0.16, 1.18, 0.34] })[i] || p)),
};
/* postura real del segundo golpe de las dos espadas: el codo derecho atravesaba el pecho y salía por la espalda, y el brazo izquierdo daba más de media vuelta y se rasgaba */
const D2 = [[[0.241, 0.527, 0.379], [0.212, 0.395, 0.311], [0.124, 0.231, 0.182], [0, 0, 0], [0.428, 0.25, 0.161], [0.458, 0.314, -0.131], [0.149, 0.221, 0.075], [0.321, 0.372, 0.27], [0.318, -0.285, -0.196], [0.587, -0.554, -0.473], [-0.19, -0.151, 0.403], [-0.364, -0.554, 0.234]], { blade: [[0.69, 0.38, -0.61], [0.8, 0.21, -0.56]] }];
const RUN = [0, 0.25, 0.5, 0.75].map((u) => { const p = R.sample(rig, 'correr', u, R.newPose()); return [R.joints(rig, p), { ref: p }]; });
const ALL = [...Object.entries(POSES).map(([n, J]) => [n, skin(J)]), ...RUN.map(([J, o], i) => ['correr' + i, skin(J, o)]), ['dos espadas 2', skin(...D2)]];
const EDGE = [...new Set(IDX.flatMap((_, i) => { const t = i - i % 3, a = IDX[i], b = IDX[t + (i + 1) % 3]; return a < b ? [a + ',' + b] : [b + ',' + a]; }))].map((e) => e.split(',').map(Number)).map((e) => [...e, len(sub(POS[e[0]], POS[e[1]])) * rig.K]).filter((e) => e[2] > 0.004);
const H = rig.meshHead, KNEE = H[15][1], isLeg = (i, s) => (s > 0 ? POS[i][0] > 0.012 : POS[i][0] < -0.008);
const seg = (p, a, b) => { const d = sub(b, a), t = Math.max(0, Math.min(1, dot(sub(p, a), d) / dot(d, d))); return len(sub(p, a.map((v, k) => v + d[k] * t))); };

describe('malla del rōnin', () => {
  it('cada vértice reparte el 100 % entre 4 huesos como mucho, y los puntos soldados llevan los mismos pesos', () => {
    const by = new Map(); expect(four).toBe(true);
    SEG.forEach((s, i) => { let t = 0; for (const [b, w] of s) { t += w; expect(w).toBeGreaterThan(-1e-3); expect(b).toBeLessThan(R.NB + rig.help.length); } expect(t).toBeCloseTo(1, 3);
      const m = Array(40).fill(0); s.forEach(([b, w]) => { m[b] += w; }); const k = POS[i].map((v) => v.toFixed(5)).join(); if (by.has(k)) expect(Math.max(...sub(by.get(k), m).map(Math.abs)), k).toBeLessThan(0.02); else by.set(k, m); });
  });
  it('el pantalón se dobla con la rodilla: por debajo de ella la tela acompaña a la espinilla, no sigue recta con el muslo', () => {
    const out = [];
    for (const [n, { P, S }] of ALL) for (const s of [1, -1]) { const [t, c, f] = s > 0 ? [14, 15, 16] : [18, 19, 20]; let far = 0;
      POS.forEach((v, i) => { if (!isLeg(i, s) || v[1] > KNEE - 0.03 || v[1] < 0.08) return; const r0 = seg(v, H[c], H[f]) * rig.K; far = Math.max(far, seg(P[i], S.pos[c], S.pos[f]) - r0); }); out.push([n + s, +far.toFixed(3)]); void t; }
    const w = out.sort((a, b) => b[1] - a[1])[0]; console.log('tela lejos de la espinilla', w); expect(w[1], w[0]).toBeLessThan(0.13);
  });
  it('la malla no se estira ni se aplasta: aristas y grosor de brazos y rodillas', () => {
    const out = [], thin = [];
    for (const [n, { P }] of ALL) { const r = EDGE.map(([a, b, l]) => len(sub(P[a], P[b])) / l).sort((a, b) => a - b); out.push([n, +r[Math.floor(r.length * 0.99)].toFixed(2), +r[Math.floor(r.length * 0.01)].toFixed(2)]);
      for (const [name, a, b] of [['hombro', 7, 8], ['hombro d', 11, 12], ['codo', 8, 9], ['codo d', 12, 13]]) { /* anillo de vértices en la articulación: volumen por delante y detrás de ella */
        const ax = sub(H[b], H[a]), L = len(ax), u = ax.map((x) => x / L), ring = POS.map((v, i) => i).filter((i) => { const d = sub(POS[i], H[a]), t = dot(d, u); return Math.abs(t) < 0.02 && len(sub(d, u.map((x) => x * t))) < 0.055; });
        const vol = (Q) => { const c = [0, 1, 2].map((k) => ring.reduce((s, i) => s + Q[i][k], 0) / ring.length); return ring.reduce((s, i) => s + len(sub(Q[i], c)), 0) / ring.length; }; thin.push([n + ' ' + name, +(vol(P) / vol(POS) / rig.K).toFixed(2)]); } }
    const e = out.sort((a, b) => b[1] - a[1])[0], t = thin.sort((a, b) => a[1] - b[1])[0]; console.log('aristas (1 %, 99 %)', e, 'articulación más fina', t);
    expect(e[1], e[0]).toBeLessThan(2.4); /* la zancada de prueba es más abierta que ninguna del juego; con la malla de antes, 2,98 */ expect(t[1], t[0]).toBeGreaterThan(0.8);
  });
  it('ningún codo se mete en el tronco y la piel del brazo no se rasga por mucho que gire', () => {
    const arm = EDGE.filter(([a, b]) => [a, b].every((i) => Math.abs(POS[i][0]) > 0.11 && POS[i][1] > 0.4)), out = [];
    for (const [n, { P, S }] of ALL) { const g = [...S.G.slice(12, 16)]; for (const s of [0, 1]) { const d = R.torsoDepth(S.pos[R.ARM_B[s][2]], S.pos[0], S.pos[R.NECK], g); expect(d ? d.d : 0, n + ' codo ' + s).toBeLessThan(0.05); }
      out.push([n, +Math.max(...arm.map(([a, b, l]) => (len(sub(P[a], P[b])) - l))).toFixed(3)]); }
    const w = out.sort((a, b) => b[1] - a[1])[0]; console.log('mayor estirón en un brazo (m)', w); expect(w[1], w[0]).toBeLessThan(0.05);
  });
  it('la muñeca no se dobla en gancho al empuñar, venga la hoja de donde venga, y la mano sigue en el mango', () => {
    const out = [], J = POSES.parado.map((p) => p.slice()); J[5] = [0.05, 1.05, 0.38]; J[7] = [-0.03, 1.0, 0.34]; expect(RIG.skel.grip).toEqual(globalThis.RONIN.skel.grip);
    for (let a = -90; a <= 90; a += 15) for (let e = -60; e <= 75; e += 15) { const c = Math.cos(e / 57.3), b = [Math.sin(a / 57.3) * c, Math.sin(e / 57.3), Math.cos(a / 57.3) * c], S = R.solve(rig, J, { blade: [b, b] });
      for (const s of [0, 1]) { const h = R.ARM_B[s][3], q = [...S.G.slice(h * 4, h * 4 + 4)], d = sub(S.pos[h], S.pos[h - 1]).map((v) => v / len(sub(S.pos[h], S.pos[h - 1]))); out.push([a + '/' + e + '/' + s, +Math.abs(Math.asin(dot(d, qrot(q, [0, 1, 0])))).toFixed(2)]); expect(S.miss[s]).toBeLessThan(0.02); } }
    const w = out.sort((x, y) => y[1] - x[1])[0]; console.log('muñeca hacia la palma o el dorso (rad)', w); expect(w[1], w[0]).toBeLessThan(0.5); /* antes, 0,93 */
  });
  it('entre un hueso y su ayuda nunca hay más giro del que la piel aguanta (menos de media vuelta)', () => {
    const { S } = skin(POSES.parado), G = S.G, g = [...G.slice(28, 32)], u = qrot(g, rig.off[8].map((v) => v / len(rig.off[8])));
    for (let t = -3; t <= 3; t += 0.25) { const q = qmul([...u.map((v) => v * Math.sin(t / 2)), Math.cos(t / 2)], g); G.set(q, 28); const h = R.helpers(rig, S)[0].q, a = 2 * Math.acos(Math.min(1, Math.abs(dot(h, q)))); expect(a, 'giro ' + t).toBeLessThan(1.75); }
  });
  it('las normales siguen siendo válidas y ningún punto se va lejos del cuerpo', () => {
    for (const v of NOR) expect(len(v)).toBeCloseTo(1, 1);
    for (const [n, { P, S }] of ALL) for (const p of P) expect(Math.min(...S.pos.map((q) => len(sub(p, q)))), n).toBeLessThan(0.42);
  });
});
