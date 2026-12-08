import { describe, it, expect } from 'vitest';
import '../../models/okami-pose.js';
import { readFileSync } from 'node:fs';
const OK = globalThis.OKAMI;
const rig = JSON.parse(readFileSync(new URL('../../models/okami_rig.json', import.meta.url), 'utf8'));

const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const ang = (a, m, b) => {
  const u = [a[0] - m[0], a[1] - m[1], a[2] - m[2]], v = [b[0] - m[0], b[1] - m[1], b[2] - m[2]];
  return Math.acos((u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / (Math.hypot(...u) * Math.hypot(...v))) * 180 / Math.PI;
};
// distancia (con signo, en z) del punto medio respecto a la recta raíz→bajo, a su altura: >0 = delante
const zSide = (r, m, b) => { const t = (m[1] - r[1]) / ((b[1] - r[1]) || 1e-9); return m[2] - (r[2] + (b[2] - r[2]) * t); };

function run(speed, secs, cb) {
  const st = OK.state(); const dt = 1 / 60;
  for (let i = 0; i < secs * 60; i++) { OK.step(st, dt, speed); cb && cb(st, i * dt); }
  return st;
}

describe('okami: pose procedural del lobo', () => {
  it('los puntos de reposo son los del modelo (okami_rig.json)', () => {
    expect(rig.RJ.length).toBe(OK.RJ.length);
    rig.RJ.forEach((p, i) => p.forEach((c, k) => expect(c).toBeCloseTo(OK.RJ[i][k], 4)));
    rig.segs.forEach(([a, b], i) => expect(rig.names[i]).toBe(OK.NAMES[a] + '>' + OK.NAMES[b]));
  });

  for (const speed of [0, 1.2, 3.5, 7]) {
    it(`huesos de largo fijo, codos atrás, rodillas delante y topes a ${speed} m/s`, () => {
      run(speed, 4, (st) => {
        const J = st.J;
        for (const L of OK.LEGS) {
          const [r, m, b, f] = L.i;
          expect(Math.abs(d(J[r], J[m]) - L.La)).toBeLessThan(1e-6);
          expect(Math.abs(d(J[m], J[b]) - L.Lb)).toBeLessThan(1e-6);
          expect(Math.abs(d(J[b], J[f]) - Math.hypot(...L.off))).toBeLessThan(1e-6);
          const a = ang(J[r], J[m], J[b]);
          expect(a).toBeGreaterThanOrEqual(OK.LIM.min - 1e-6);
          expect(a).toBeLessThanOrEqual(OK.LIM.max + 1e-6);
          const front = L.pole[2] < 0;
          if (front) expect(zSide(J[r], J[m], J[b])).toBeLessThan(0);   // codo detrás de la línea hombro→muñeca
          else {
            expect(zSide(J[r], J[m], J[b])).toBeGreaterThan(0);          // rodilla delante de cadera→corvejón
            expect(zSide(J[m], J[b], J[f])).toBeLessThan(0);             // corvejón detrás de rodilla→pie
          }
          expect(J[f][1]).toBeGreaterThanOrEqual(0);                      // nunca bajo el suelo
        }
        const tl = [[21, 22], [22, 23]];
        for (const [a, b] of tl) expect(Math.abs(d(J[a], J[b]) - d(OK.RJ[a], OK.RJ[b]))).toBeLessThan(1e-6);
      });
    });
  }

  it('los pies que apoyan no patinan (quietos en el mundo)', () => {
    const speed = 3; let worst = 0; const prev = OK.LEGS.map(() => null); let x = 0;
    run(speed, 4, (st, t) => {
      x += speed / 60;  // avance del cuerpo en el mundo
      st.feet.forEach((F, k) => {
        const f = st.J[OK.LEGS[k].i[3]], wz = f[2] + x;
        if (F.plant && prev[k] && prev[k].plant && t > 1) worst = Math.max(worst, Math.abs(wz - prev[k].wz));
        prev[k] = { plant: F.plant, wz };
      });
    });
    expect(worst).toBeLessThan(0.004); // < 4 mm por fotograma (lo que tarda la velocidad en asentarse)
  });

  it('trote en diagonal: delantera izq. y trasera der. van juntas', () => {
    let same = 0, n = 0;
    run(3, 3, (st) => { n++; if (st.feet[0].plant === st.feet[3].plant) same++; });
    expect(same / n).toBeGreaterThan(0.99);
  });

  it('quieto: vuelve a la pose de reposo', () => {
    const st = run(0, 2);
    for (const L of OK.LEGS) expect(d(st.J[L.i[3]], OK.RJ[L.i[3]])).toBeLessThan(0.01);
  });
});
