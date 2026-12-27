import { describe, it, expect } from 'vitest';
import '../../models/ronin-clips.js';
import * as R from '../../src/engine/ronin-rig.js';

const rig = R.makeRig(globalThis.RONIN);
const d3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const q = (G, b) => [G[b * 4], G[b * 4 + 1], G[b * 4 + 2], G[b * 4 + 3]], qd = (a, b) => 2 * Math.acos(Math.min(1, Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3])));
const bonesOK = (S) => { for (let b = 1; b < R.NB; b++) expect(Math.abs(d3(S.pos[b], S.pos[rig.par[b]]) - Math.hypot(...rig.off[b]))).toBeLessThan(1e-4); };
const bend = (a, m, b) => { const d = sub(b, a), k = dot(sub(m, a), d) / dot(d, d); return sub(m, a.map((v, i) => v + d[i] * k)); };
/* poses del juego (local, x al revés) → espacio modelo */
const M = (J) => J.map((p) => [-p[0], p[1], p[2]]);
const GUARD = M([[0, 1.6, 0.06], [0, 1.45, 0.04], [0, 1.21, 0.02], [0, 0.9, 0], [-0.17, 1.2, 0.04], [-0.1, 1.03, 0.28], [0.18, 1.2, 0.04], [0.15, 1, 0.26], [-0.08, 0.46, 0.17], [-0.16, 0, 0.16], [0.08, 0.43, 0.05], [0.16, 0, -0.12]]);

describe('SRRIG: esqueleto de 22 huesos del protagonista', () => {
  it('cada animación se reproduce exacta: mismos puntos y mismos giros, sin estirar ningún hueso', () => {
    let worst = 0, wq = 0, who = '', wb = '';
    for (const n in rig.clips) for (let i = 0; i <= 12; i++) {
      const p = R.sample(rig, n, i / 12, R.newPose()), J = R.joints(rig, p), P = R.fk(rig, p), S = R.solve(rig, J, { ref: p }); bonesOK(S);
      for (let b = 0; b < R.NB; b++) { const e = d3(S.pos[b], P[b]); if (e > worst) { worst = e; who = n + ' ' + i + ' ' + rig.bones[b]; } /* brazos y piernas: su torsión la fija la bisagra de codo y rodilla, no la animación */ if (![7, 8, 11, 12, 14, 15, 18, 19].includes(b)) { const e = qd(q(S.G, b), q(p.G, b)); if (e > wq) { wq = e; wb = n + ' ' + i + ' ' + rig.bones[b]; } } }
    }
    console.log('peor hueso', worst.toFixed(3), who, 'giro', wq.toFixed(2), wb); expect(worst, who).toBeLessThan(0.06); expect(wq).toBeLessThan(0.3);
  });
  it('los ciclos cierran sin salto y los pies tocan el suelo sin hundirse', () => {
    for (const n of ['guardia', 'andar', 'correr', 'sprint', 'ninja', 'atras', 'izq', 'der']) {
      const c = rig.clips[n]; let low = 9, high = -9;
      for (let i = 0; i < 60; i++) { const a = R.joints(rig, R.sample(rig, n, i / 60, R.newPose())), b = R.joints(rig, R.sample(rig, n, (i + 1) / 60, R.newPose())); for (let j = 0; j < 12; j++) expect(d3(a[j], b[j]), n).toBeLessThan(0.16); const y = Math.min(a[9][1], a[11][1]); low = Math.min(low, y); high = Math.max(high, y); }
      expect(low, n).toBeGreaterThan(-0.06); expect(low, n).toBeLessThan(0.06); expect(c.loop).toBe(true);
    }
  });
  it('sin animación (editor, ataques): manos en su sitio, codos atrás o abajo, rodillas delante, planta en el suelo', () => {
    const S = R.solve(rig, GUARD, {}); bonesOK(S);
    for (const m of S.miss) expect(m).toBeLessThan(0.02);
    for (let s = 0; s < 2; s++) {
      const [, u, f, h] = R.ARM_B[s], [t, c, fo] = R.LEG_B[s], e = bend(S.pos[u], S.pos[f], S.pos[h]), k = bend(S.pos[t], S.pos[c], S.pos[fo]);
      expect(e[2] < 0 || e[1] < 0).toBe(true); expect(k[2]).toBeGreaterThan(0); expect(S.pos[fo][1]).toBeCloseTo(rig.ankle[s], 2);
    }
  });
  it('el pecho gira hacia las manos sin arrastrar la cadera', () => {
    const J = GUARD.map((p) => p.slice()); J[5] = [0.5, 1.3, 0.2]; J[7] = [0.45, 1.25, 0.25]; const S = R.solve(rig, J, {}), yaw = (b) => { const v = R.qrot(q(S.G, b), [0, 0, 1]); return Math.atan2(v[0], v[2]); };
    expect(yaw(3)).toBeGreaterThan(0.35); expect(Math.abs(yaw(0))).toBeLessThan(yaw(3) * 0.5);
  });
  it('el pecho y la cabeza se adelantan al giro (lead): la cadera no, y los huesos no cambian de largo', () => {
    const yaw = (S, b) => { const v = R.qrot(q(S.G, b), [0, 0, 1]); return Math.atan2(v[0], v[2]); };
    for (const s of [1, -1]) for (const u of [0, 0.25, 0.5, 0.75]) {
      const ref = R.sample(rig, 'correr', u, R.newPose()), J = R.joints(rig, ref), n = J[1], c = Math.cos(0.5 * s), k = Math.sin(0.5 * s);
      for (const i of [4, 5, 6, 7]) { const x = J[i][0] - n[0], z = J[i][2] - n[2]; J[i] = [n[0] + x * c + z * k, J[i][1], n[2] - x * k + z * c]; }
      const A = R.solve(rig, R.joints(rig, ref), { ref }), S = R.solve(rig, J, { ref, lead: { chest: 0.5 * s, head: 0.7 * s } }); bonesOK(S);
      expect(yaw(S, 3) - yaw(A, 3)).toBeCloseTo(0.5 * s, 1); expect(yaw(S, 5) - yaw(A, 5)).toBeCloseTo(0.7 * s, 0); expect(yaw(S, 0) - yaw(A, 0)).toBeCloseTo(0, 1);
      for (const m of S.miss) expect(m).toBeLessThan(0.03);
      for (let a = 0; a < 2; a++) { const [, b, f] = R.ARM_B[a]; const T = (Q) => !!R.torsoDepth(Q.pos[f], Q.pos[0], Q.pos[4], q(Q.G, 3)); if (!T(A)) expect(T(S), `codo ${a} ${u}`).toBe(false); }
    }
  });
  it('el espejo cambia izquierda por derecha sin tocar nada más, y dos veces devuelve la misma pose', () => {
    const TW = [0, 1, 2, 3, 6, 7, 4, 5, 10, 11, 8, 9];
    for (const u of [0, 0.3, 0.6, 1]) {
      const a = R.sample(rig, 'valla', u, R.newPose()), J = R.joints(rig, a), b = R.mirror(R.copyPose(R.newPose(), a)), M = R.joints(rig, b);
      for (let j = 0; j < 12; j++) { expect(M[j][0]).toBeCloseTo(-J[TW[j]][0], 1); expect(M[j][1]).toBeCloseTo(J[TW[j]][1], 1); expect(M[j][2]).toBeCloseTo(J[TW[j]][2], 1); }
      const c = R.mirror(b); for (let k = 0; k < a.G.length; k++) expect(c.G[k]).toBeCloseTo(a.G[k], 6);
    }
  });
  it('un cuerpo suelto boca abajo no da puntos inválidos', () => {
    const J = GUARD.map((p) => [p[0], 1.6 - p[1], p[2]]), S = R.solve(rig, J, { live: false }); bonesOK(S); for (const p of S.pos) for (const v of p) expect(Number.isFinite(v)).toBe(true);
  });
  it('al levantarse de muy abajo, mezclando con el paso, ninguna rodilla se dobla al revés', () => {
    /* postura de salida de un picado con la ōdachi (25 dic 2026): cadera a medio metro y pies muy abiertos; el giro de cadera del paso doblaba la de atrás al revés un instante */
    const J = M([[0, 1.1, 0.5], [0, 0.98, 0.42], [0, 0.76, 0.26], [0, 0.53, 0.1], [-0.3, 0.8, 0.5], [-0.1, 0.7, 0.7], [0.3, 0.8, 0.5], [0.1, 0.7, 0.7], [-0.16, 0.11, -0.04], [-0.19, 0, -0.5], [0.24, 0.46, 0.5], [0.19, 0, 0.4]]);
    const cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; let low = 9, who = '', far = 0;
    for (const n of ['correr', 'sprint', 'andar', 'guardia']) for (let i = 0; i < 12; i++) for (const w of [0.2, 0.5, 0.8]) for (const wL of [0.1, 0.4, 0.8]) {
      const S = R.solve(rig, J, { ref: R.sample(rig, n, i / 12, R.newPose()), wT: w, wL, wA: [0, 0] }), H = sub(S.pos[14], S.pos[18]); bonesOK(S);
      for (const [t, c, f] of R.LEG_B) { const u = sub(S.pos[c], S.pos[t]), v = sub(S.pos[f], S.pos[c]), k = dot(cr(u, v), H) / (Math.hypot(...u) * Math.hypot(...v) * Math.hypot(...H)); if (k < low) { low = k; who = [n, i, w, wL, c].join(' '); } }
      far = Math.max(far, S.miss[2], S.miss[3]); }
    expect(low, who).toBeGreaterThan(0); expect(far).toBeLessThan(0.05);
  });
});
