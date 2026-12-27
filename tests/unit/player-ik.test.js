import { describe, it, expect } from 'vitest';
import { createState, feet, land, edgeOf, hands, LEG, ARM } from '../../src/engine/player-ik.js';

const DT = 1 / 60;
const d3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

// cuerpo P con posición y giro: local (x derecha, y arriba, z delante) <-> mundo, como toW/toL del juego
function body(x, y, z, yaw) { return { x, y, z, yaw }; }
const toW = (P) => (l) => { const c = Math.cos(P.yaw), s = Math.sin(P.yaw); return [P.x - c * l[0] + s * l[2], P.y + l[1], P.z + s * l[0] + c * l[2]]; };
const toL = (P) => (w) => { const c = Math.cos(P.yaw), s = Math.sin(P.yaw), dx = w[0] - P.x, dy = w[1] - P.y, dz = w[2] - P.z; return [-c * dx + s * dz, dy, s * dx + c * dz]; };

// escalera hacia +z: cada 0,3 m sube 0,2 m (desde z=0); antes, suelo a 0
const stairs = (x, top, z) => { const h = z <= 0 ? 0 : Math.ceil(z / 0.3) * 0.2; return h <= top ? h : 0; };
// borde de terraza: plataforma a 4 m para z<0, suelo a 0 para z>=0
const ledge = (x, top, z) => (z < 0 && top >= 4 ? 4 : 0);
const flat = () => 0;

function pose(fL = [-0.15, 0, 0.12], fR = [0.15, 0, -0.12]) {
  return { head: [0, 1.6, 0.06], neck: [0, 1.45, 0.04], pel: [0, 0.9, 0], hL: [-0.1, 1.03, 0.28], hR: [0.15, 1, 0.26], fL, fR };
}
function ctx(P, ground, o = {}) {
  return { onGround: true, dt: DT, legW: 1, speed: 0, baseY: P.y, toWorld: toW(P), toLocal: toL(P), ground, ...o };
}

describe('SRPIK.feet: pies sobre el suelo real y pelvis compensada', () => {
  it('en suelo plano no cambia la pose', () => {
    const st = createState(), P = body(0, 0, -2, 0);
    let r; for (let i = 0; i < 30; i++) r = feet(st, pose(), ctx(P, flat));
    expect(r.fL[1]).toBeCloseTo(0, 4); expect(r.fR[1]).toBeCloseTo(0, 4); expect(r.pelY).toBeCloseTo(0.9, 4);
  });

  it('subiendo y bajando una escalera: pies apoyados a ±3 cm del suelo, pelvis sin saltos ni tope roto', () => {
    const st = createState(), P = body(0, 0, -1, 0);
    let prevPel = null, maxJump = 0;
    for (let i = 0; i < 360; i++) {
      // P avanza a 1,5 m/s, pies alternando zancadas; P.y = suelo bajo el centro
      P.z = -1 + (i < 180 ? i : 360 - i) * DT * 1.5; P.y = stairs(P.x, P.y + 0.6, P.z);
      const ph = i * DT * 6, fL = [-0.15, Math.max(0, Math.sin(ph)) * 0.1, Math.cos(ph) * 0.25], fR = [0.15, Math.max(0, -Math.sin(ph)) * 0.1, -Math.cos(ph) * 0.25];
      const r = feet(st, pose(fL, fR), ctx(P, stairs, { speed: 1.5 }));
      for (const [an, f, sn] of [[fL, r.fL, r.snapL], [fR, r.fR, r.snapR]]) {
        if (an[1] < 0.001 && sn) { const w = toW(P)(f), g = stairs(w[0], P.y + 0.5, w[2]); if (Math.abs(g - P.y) <= 0.45) expect(Math.abs(w[1] - g)).toBeLessThan(0.03); }
      }
      // la pelvis nunca baja más del tope; solo sube por encima de la pose como transición tras bajar un escalón
      expect(st.pelTgt).toBeLessThanOrEqual(0); expect(st.pelTgt).toBeGreaterThanOrEqual(-0.32 - 1e-9); expect(Math.abs(st.pelOff)).toBeLessThanOrEqual(0.5 + 1e-9);
      const wp = P.y + r.pelY; // pelvis en el mundo: sin saltos aunque P.y suba o baje un escalón de golpe
      if (prevPel != null) maxJump = Math.max(maxJump, Math.abs(wp - prevPel)); prevPel = wp;
    }
    expect(maxJump).toBeLessThanOrEqual(0.04 + 1e-9);
  });

  it('en un borde de terraza de 4 m el pie colgando no baja y la pelvis no se hunde', () => {
    const st = createState(), P = body(0, 4, -0.05, Math.PI); // de espaldas al borde: el pie trasero (z local −) queda fuera
    let r; for (let i = 0; i < 60; i++) r = feet(st, pose([-0.15, 0, 0.15], [0.15, 0, -0.2]), ctx(P, ledge));
    expect(r.fR[1]).toBeCloseTo(0, 3); expect(r.pelY).toBeGreaterThan(0.89);
  });

  it('rodillas: huesos de 0,47, siempre delante del plano cadera-pie', () => {
    const st = createState(), P = body(0, 0, -1, 0.7);
    for (let i = 0; i < 240; i++) {
      P.z = -1 + i * DT; P.y = stairs(0, P.y + 0.6, P.z);
      const ph = i * DT * 7, fL = [-0.15, Math.max(0, Math.sin(ph)) * 0.2, Math.cos(ph) * 0.4], fR = [0.15, Math.max(0, -Math.sin(ph)) * 0.2, -Math.cos(ph) * 0.4];
      const r = feet(st, pose(fL, fR), ctx(P, stairs, { speed: 1 }));
      const pel = [0, r.pelY, 0];
      for (const [k, f] of [[r.kL, r.fL], [r.kR, r.fR]]) {
        const reach = Math.min(d3(pel, f), 2 * LEG - 0.005);
        expect(d3(pel, k)).toBeCloseTo(LEG, 3);
        if (d3(pel, f) <= 2 * LEG - 0.005) expect(d3(k, f)).toBeCloseTo(LEG, 3);
        const mid = [(pel[0] + f[0]) / 2, (pel[1] + f[1]) / 2, (pel[2] + f[2]) / 2];
        if (reach < 2 * LEG - 0.02) expect(dot(sub(k, mid), [0, 0, 1])).toBeGreaterThan(0);
      }
    }
  });

  it('pie clavado: girando en el sitio y arrancando, el pie apoyado no patina más de 2 cm', () => {
    const st = createState(), P = body(1, 0, 1, 0);
    let plantW = null, maxSlide = 0;
    for (let i = 0; i < 120; i++) {
      P.yaw = i < 60 ? i * 0.012 : 0.72; if (i >= 60) P.z = 1 + (i - 60) * DT * 0.8;
      const r = feet(st, pose(), ctx(P, flat, { speed: i >= 60 ? 0.8 : 0 }));
      const w = toW(P)(r.fL);
      if (r.snapL) { if (!plantW) plantW = w; maxSlide = Math.max(maxSlide, Math.hypot(w[0] - plantW[0], w[2] - plantW[2])); } else plantW = null;
    }
    expect(maxSlide).toBeLessThanOrEqual(0.02 + 1e-9);
  });

  it('en curva corriendo, el pie apoyado se agarra donde pisó; el agarre dura toda la pisada', () => {
    const slip = (grip) => { const P = { x: 0, y: 0, z: 0, yaw: 0 }, st = createState(); let p = null, sum = 0, top = 0; for (let i = 0; i < 24; i++) { const on = i > 9; if (on) P.yaw += 0.1; const f = [0.12, 0, 0.25], r = feet(st, pose([-0.15, 0.3, 0], f), ctx(P, () => 0, { speed: 6, stance: [false, i > 7], grip: i > 13 ? 0 : grip })); const w = toW(P)(r.fR); if (p && i > 9 && i < 17) { const d = Math.hypot(w[0] - p[0], w[2] - p[2]); sum += d; top = Math.max(top, d); } p = w; } return [sum, top]; };
    const [a] = slip(0), [b, t] = slip(0.85); expect(b).toBeLessThan(a * 0.55); expect(t).toBeLessThan(0.03);
  });
  it('el combate manda: con legW = 0 los pies no se clavan; en el aire el IK se apaga', () => {
    const st = createState(), P = body(0, 0, 0, 0);
    const r = feet(st, pose(), ctx(P, flat, { legW: 0 }));
    expect(r.snapL).toBe(false); expect(r.snapR).toBe(false);
    for (let i = 0; i < 30; i++) feet(st, pose(), ctx(P, stairs, { onGround: false }));
    expect(st.w).toBeLessThan(0.01);
  });
});

describe('SRPIK.land: aterrizaje con muelle proporcional a la caída', () => {
  const peak = (vy) => { const st = createState(); let m = land(st, DT, vy), t90 = 0; for (let i = 1; i < 60; i++) { const d = land(st, DT); m = Math.max(m, d); if (d > 0.01) t90 = i * DT; } return { m, t90 }; };
  it('1 m se nota poco, 4 m llega al tope, y se recupera antes de 0,4 s', () => {
    const a = peak(Math.sqrt(2 * 24 * 1)), b = peak(Math.sqrt(2 * 24 * 4));
    expect(a.m).toBeLessThan(0.08); expect(a.m).toBeGreaterThan(0.01);
    expect(b.m).toBeCloseTo(0.3, 2);
    expect(a.t90).toBeLessThan(0.4); expect(b.t90).toBeLessThan(0.4);
  });
  it('sin caída no baja', () => { const st = createState(); expect(land(st, DT, 2)).toBe(0); });
});

describe('SRPIK.hands: manos clavadas en el borde', () => {
  const box = { x0: -1, x1: 1, y1: 1.1, z0: 0.5, z1: 1.1 };
  it('edgeOf da la cara de entrada a la altura del borde', () => {
    expect(edgeOf(box, [0, 1], 0.3, -0.2)).toEqual([0.3, 1.1, 0.5]);
    expect(edgeOf(box, [0, -1], 5, 2)).toEqual([0.95, 1.1, 1.1]);
  });
  it('vault: la mano izquierda queda en el borde (±1 cm), brazo 0,3+0,3 y codo atrás y abajo', () => {
    const P = body(0, 0, 0, 0), V = { kind: 'vault', t: 0, dur: 0.41, edge: edgeOf(box, [0, 1], 0, 0), side: 1 };
    let pinned = 0, cur = [-0.1, 1.03, 0.28], prevOff = null;
    const st = createState();
    for (let i = 0; i < 25; i++) {
      V.t = i * DT; P.z = i * DT * 1.2; P.y = Math.min(0.35, i * DT * 1.2);
      const p = pose([-0.15, 0.5, 0.2], [0.15, 0.4, 0]); p.neck = [0, 1.36, 0.22];
      const r = hands(V, p, { toLocal: toL(P), curL: cur }, st);
      if (!r || !r.hL) continue;
      cur = r.hL;
      const sh = r.lean ? [p.neck[0] + r.lean[0], p.neck[1] + r.lean[1], p.neck[2] + r.lean[2]] : p.neck; // hombro con la inclinación del tronco
      // la mano se acerca al borde sin teletransporte: su desfase respecto al punto clavado se reduce como mucho 15 cm por frame
      const el0 = toL(P)(V.edge), off = d3(r.hL, [el0[0] - 0.18, el0[1] + 0.02, el0[2]]);
      if (prevOff != null && d3(sh, [el0[0] - 0.18, el0[1] + 0.02, el0[2]]) < 2 * ARM - 0.03) expect(prevOff - off).toBeLessThanOrEqual(0.15 + 1e-6);
      prevOff = off;
      expect(d3(sh, r.eL)).toBeCloseTo(ARM, 3);
      expect(d3(r.eL, r.hL)).toBeLessThanOrEqual(ARM + 1e-3);
      expect(dot(sub(r.eL, [(sh[0] + r.hL[0]) / 2, (sh[1] + r.hL[1]) / 2, (sh[2] + r.hL[2]) / 2]), [-0.7, -0.3, -0.6])).toBeGreaterThan(-1e-6);
      const el = toL(P)(V.edge), tgtL = [el[0] - 0.18, el[1] + 0.02, el[2]], tgtW = toW(P)(tgtL);
      if (r.pinL && d3(sh, tgtL) < 2 * ARM - 0.03) { expect(d3(toW(P)(r.hL), tgtW)).toBeLessThan(0.01); pinned++; }
    }
    expect(pinned).toBeGreaterThan(3);
  });
  it('climb: las dos manos van al borde y nunca se separan más de un brazo del hombro', () => {
    const P = body(0, 0, -0.1, 0), hi = { x0: -2, x1: 2, y1: 1.75, z0: 0.3, z1: 2 }, V = { kind: 'climb', t: 0.05, dur: 0.5, edge: edgeOf(hi, [0, 1], 0, -0.1), side: -1 };
    const p = pose(); p.neck = [0, 1.4, 0.25];
    const st = createState(); let r; for (let i = 0; i < 12; i++) r = hands(V, p, { toLocal: toL(P) }, st); // el tronco se inclina unos frames hasta que el brazo llega
    expect(r.hL && r.hR).toBeTruthy();
    const sh = r.lean ? [p.neck[0] + r.lean[0], p.neck[1] + r.lean[1], p.neck[2] + r.lean[2]] : p.neck;
    expect(d3(sh, r.hL)).toBeLessThanOrEqual(2 * ARM - 0.02 + 1e-6);
    expect(r.hL[0]).toBeLessThan(r.hR[0]);
  });
  it('climb: cuando el borde ya queda a los pies, suelta las manos y el tronco vuelve a estar derecho', () => {
    const hi = { x0: -2, x1: 2, y1: 1.75, z0: 0.3, z1: 2 }, V = { kind: 'climb', t: 0.2, dur: 0.5, edge: edgeOf(hi, [0, 1], 0, 0), side: -1 }, st = createState(), p = pose(); p.neck = [0, 1.4, 0.2];
    for (let i = 0; i < 12; i++) hands(V, p, { toLocal: toL(body(0, 0.4, 0, 0)) }, st);
    let r; for (let i = 0; i < 12; i++) r = hands(V, p, { toLocal: toL(body(0, 1.7, 0.1, 0)) }, st);
    expect(!r || !r.lean || Math.hypot(...r.lean) < 0.05).toBe(true);
    expect(!r || (!r.hL && !r.hR)).toBe(true);
  });
  it('fuera de la fase de apoyo no toca las manos', () => {
    const V = { kind: 'vault', t: 0.4, dur: 0.41, edge: [0, 1, 0.5], side: 1 };
    const r = hands(V, pose(), { toLocal: toL(body(0, 0, 0, 0)) });
    expect(!r || (!r.hL && !r.hR)).toBe(true);
  });
});
