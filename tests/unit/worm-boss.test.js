import { describe, it, expect } from 'vitest';
import {
  createWorm,
  stepWorm,
  crawlHead,
  hitTestWorm,
  severTail,
  wormExtras,
} from '../../src/engine/worm-boss.js';

/* Mundo mínimo: suelo en y=0 y cajas AABB como las de la ciudad. */
function world(boxes) {
  const groundAt = (x, y, z) => {
    let best = 0;
    for (const b of boxes) {
      if (x > b.x0 - 0.1 && x < b.x1 + 0.1 && z > b.z0 - 0.1 && z < b.z1 + 0.1 && b.y1 <= y + 0.55 && b.y1 > best) best = b.y1;
    }
    return best;
  };
  return { groundAt, near: () => boxes };
}

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const len = (a) => Math.hypot(a[0], a[1], a[2]);

/** Mueve la cabeza con crawlHead hacia (tx,tz) y avanza la cadena. */
function drive(worm, h, W, frames, tx, tz, wantClimb = true, t0 = 0) {
  const dt = 1 / 60;
  for (let f = 0; f < frames; f++) {
    const yaw = Math.atan2(tx - h.x, tz - h.z);
    h.vx = Math.sin(yaw) * 5.5;
    h.vz = Math.cos(yaw) * 5.5;
    crawlHead(h, dt, { nearBoxesFn: W.near, groundAtFn: W.groundAt, bound: 39, wantClimb, gravity: 24 });
    stepWorm(worm, [h.x, h.y, h.z], yaw, dt, t0 + f * dt, {
      groundAtFn: W.groundAt,
      nearBoxesFn: W.near,
      bound: 39,
      climbN: h.clN,
    });
  }
}

describe('SRWorm — Ōmukade 大百足 Procedural Boss', () => {
  it('maintains Verlet distance constraints and finite segment transforms while slithering', () => {
    const worm = createWorm({ x: 0, y: 0, z: -10, yaw: 0, segCount: 18, segDist: 0.72 });
    expect(worm.aliveCount).toBe(18);
    let hx = 0;
    let hz = -10;
    for (let i = 1; i <= 60; i++) {
      const t = i / 60;
      const yaw = Math.sin(t * 2.5) * 0.8;
      hx += Math.sin(yaw) * 6 * (1 / 60);
      hz += Math.cos(yaw) * 6 * (1 / 60);
      stepWorm(worm, [hx, 0, hz], yaw, 1 / 60, t, { groundAtFn: () => 0, bound: 19.5 });
    }
    for (let i = 1; i < worm.aliveCount; i++) {
      const prev = worm.segs[i - 1];
      const cur = worm.segs[i];
      expect(Number.isFinite(cur.x) && Number.isFinite(cur.y) && Number.isFinite(cur.z)).toBe(true);
      const dist = Math.hypot(cur.x - prev.x, cur.y - prev.y, cur.z - prev.z);
      expect(dist).toBeGreaterThan(0.6);
      expect(dist).toBeLessThan(0.85);
      // En terreno llano el cuerpo apoya en el suelo, ni hundido ni flotando
      expect(cur.y).toBeGreaterThan(cur.r * 0.6);
      expect(cur.y).toBeLessThan(cur.r * 0.72 + 0.2);
    }
    const mid = worm.segs[6];
    expect(mid.legL.knee.every(Number.isFinite)).toBe(true);
    expect(mid.legR.knee.every(Number.isFinite)).toBe(true);
  });

  it('crawlHead slides along a wall when it must not climb, and never enters the box', () => {
    const pillar = { x0: -1.5, x1: 1.5, z0: -1.5, z1: 1.5, y0: 0, y1: 6 };
    const W = world([pillar]);
    const h = { x: 0, y: 0, z: -4, vx: 0, vz: 0, vy: 0 };
    for (let f = 0; f < 90; f++) {
      h.vx = 0.8;
      h.vz = 5;
      const r = crawlHead(h, 1 / 60, { nearBoxesFn: W.near, groundAtFn: W.groundAt, wantClimb: false });
      const inside = h.x > pillar.x0 - 0.69 && h.x < pillar.x1 + 0.69 && h.z > pillar.z0 - 0.69 && h.z < pillar.z1 + 0.69;
      expect(inside).toBe(false);
      expect(r.climbing).toBe(false);
    }
    expect(h.y).toBe(0);
  });

  it('crawlHead refuses map-edge boxes and climbs normal terraces onto the top', () => {
    const edge = { x0: -10, x1: 10, z0: 3, z1: 3.6, y0: -0.5, y1: 9, edge: 1 };
    const We = world([edge]);
    const h1 = { x: 0, y: 0, z: 0, vx: 0, vz: 0, vy: 0 };
    for (let f = 0; f < 120; f++) {
      h1.vx = 0;
      h1.vz = 5;
      crawlHead(h1, 1 / 60, { nearBoxesFn: We.near, groundAtFn: We.groundAt, wantClimb: true });
    }
    expect(h1.y).toBe(0);

    const terrace = { x0: -10, x1: 10, z0: 3, z1: 14, y0: -1, y1: 4 };
    const W = world([terrace]);
    const h = { x: 0, y: 0, z: 0, vx: 0, vz: 0, vy: 0 };
    let climbed = false;
    for (let f = 0; f < 180; f++) {
      h.vx = 0;
      h.vz = 5;
      const r = crawlHead(h, 1 / 60, { nearBoxesFn: W.near, groundAtFn: W.groundAt, wantClimb: true });
      if (r.climbing) climbed = true;
      // Mientras trepa no se mete en la roca
      if (h.y < terrace.y1 - 0.65) expect(h.z).toBeLessThanOrEqual(terrace.z0 - 0.69);
    }
    expect(climbed).toBe(true);
    expect(h.y).toBeCloseTo(4, 3);
    expect(h.z).toBeGreaterThan(terrace.z0);
  });

  it('the body follows the head up a 4 m terrace without any segment going through the rock', () => {
    const terrace = { x0: -12, x1: 12, z0: 2, z1: 20, y0: -1, y1: 4 };
    const W = world([terrace]);
    const worm = createWorm({ x: 0, y: 0, z: -2, yaw: 0, segCount: 18, segDist: 0.72 });
    const h = { x: 0, y: 0, z: -2, vx: 0, vz: 0, vy: 0 };
    let sawCling = false;
    const dt = 1 / 60;
    for (let f = 0; f < 300; f++) {
      h.vx = 0;
      h.vz = 4.5;
      crawlHead(h, dt, { nearBoxesFn: W.near, groundAtFn: W.groundAt, wantClimb: true, gravity: 24 });
      stepWorm(worm, [h.x, h.y, h.z], 0, dt, f * dt, { groundAtFn: W.groundAt, nearBoxesFn: W.near, bound: 39, climbN: h.clN });
      for (let i = 0; i < worm.aliveCount; i++) {
        const s = worm.segs[i];
        const deep = 0.25; // tolerancia: la esfera achatada puede rozar la arista
        const inRock = s.x > terrace.x0 + deep && s.x < terrace.x1 - deep && s.z > terrace.z0 + deep && s.z < terrace.z1 - deep && s.y < terrace.y1 - deep;
        expect(inRock).toBe(false);
        if (s.cling && !s.grounded && s.y > 1 && s.y < 3.5) sawCling = true;
      }
    }
    expect(sawCling).toBe(true); // hubo segmentos pegados a la pared, no flotando
    // Al final todo el cuerpo está arriba, apoyado en la terraza
    for (let i = 0; i < worm.aliveCount; i++) {
      const s = worm.segs[i];
      expect(s.z).toBeGreaterThan(terrace.z0 - 0.8);
      if (s.z > terrace.z0 + 1) expect(s.y).toBeGreaterThan(4);
    }
  });

  it('legs keep fixed bone lengths and knees always bend toward the back (codos y rodillas con sentido)', () => {
    const terrace = { x0: -12, x1: 12, z0: 4, z1: 20, y0: -1, y1: 3 };
    const W = world([terrace]);
    const worm = createWorm({ x: 0, y: 0, z: -3, yaw: 0, segCount: 18, segDist: 0.72 });
    const h = { x: 0, y: 0, z: -3, vx: 0, vz: 0, vy: 0 };
    const l1 = 0.6;
    const l2 = 0.62;
    let checked = 0;
    let bent = 0;
    const dt = 1 / 60;
    for (let f = 0; f < 240; f++) {
      const tx = Math.sin(f * 0.03) * 4;
      drive(worm, h, W, 1, tx, 12, true, f * dt);
      if (f < 20) continue;
      for (let i = 1; i < worm.aliveCount - 1; i++) {
        const s = worm.segs[i];
        for (const [leg, side] of [[s.legL, -1], [s.legR, 1]]) {
          const a = len(sub(leg.knee, leg.hip));
          const b = len(sub(leg.ankle, leg.knee));
          expect(Math.abs(a - l1)).toBeLessThan(1e-3);
          expect(Math.abs(b - l2)).toBeLessThan(1e-3);
          // Si la pata está doblada (rodilla a más de 2 cm de la recta cadera→tobillo),
          // se dobla hacia su polo (dorso y hacia fuera), nunca al revés
          const ax = sub(leg.ankle, leg.hip);
          const al = len(ax);
          const kh = sub(leg.knee, leg.hip);
          const along = dot(kh, ax) / al;
          const perp = [0, 1, 2].map((k) => kh[k] - (ax[k] / al) * along);
          const pole = [0, 1, 2].map((k) => s.U[k] * 0.92 + s.Rt[k] * side * 0.55);
          if (len(perp) > 0.02) {
            expect(dot(perp, pole)).toBeGreaterThan(0);
            bent++;
          }
          checked++;
        }
      }
    }
    expect(checked).toBeGreaterThan(1000);
    expect(bent).toBeGreaterThan(checked * 0.5); // casi todas las patas van dobladas, no rectas
  });

  it('planted feet do not slide while the body walks (foot locking)', () => {
    const W = world([]);
    const worm = createWorm({ x: 0, y: 0, z: 0, yaw: 0, segCount: 18, segDist: 0.72 });
    const h = { x: 0, y: 0, z: 0, vx: 0, vz: 0, vy: 0 };
    drive(worm, h, W, 30, 0, 30);
    const leg = worm.segs[8].legL;
    let slide = 0;
    for (let f = 0; f < 60; f++) {
      const was = leg.stepping || leg.air;
      const p = [leg.wx, leg.wy, leg.wz];
      drive(worm, h, W, 1, 0, 30, true, 1 + f / 60);
      if (!was && !leg.stepping && !leg.air) slide = Math.max(slide, len(sub([leg.wx, leg.wy, leg.wz], p)));
    }
    expect(slide).toBeLessThan(1e-6);
  });

  it('exposes antennae, opening fangs and tail legs as finite bones', () => {
    const worm = createWorm({ x: 0, y: 0, z: 0, yaw: 0.4 });
    stepWorm(worm, [0, 0, 0], 0.4, 1 / 60, 0, { groundAtFn: () => 0, jawTarget: 0 });
    const shut = wormExtras(worm, 0);
    expect(shut.filter((e) => e[3] === 'ant').length).toBe(12);
    expect(shut.filter((e) => e[3] === 'fang').length).toBe(2);
    for (const e of shut) expect([...e[0], ...e[1], e[2]].every(Number.isFinite)).toBe(true);
    const tipGap = (ex) => {
      const t = ex.filter((e) => e[3] === 'claw').slice(0, 2).map((e) => e[1]);
      return len(sub(t[0], t[1]));
    };
    for (let i = 0; i < 40; i++) stepWorm(worm, [0, 0, 0], 0.4, 1 / 60, i / 60, { groundAtFn: () => 0, jawTarget: 1 });
    expect(tipGap(wormExtras(worm, 1))).toBeGreaterThan(tipGap(shut) + 0.3);
  });

  it('supports multi-segment hit testing and tail severing on 忍殺 executions', () => {
    const worm = createWorm({ x: 0, y: 0, z: 0, yaw: 0, segCount: 16, segDist: 0.7 });
    const headHit = hitTestWorm(worm, 0, 0.5, 0.1, 0.8);
    expect(headHit).not.toBeNull();
    expect(headHit.isHead).toBe(true);
    expect(headHit.mult).toBe(1.25);
    const mid = worm.segs[7];
    const bodyHit = hitTestWorm(worm, mid.x, mid.y, mid.z, 0.6);
    expect(bodyHit).not.toBeNull();
    expect(bodyHit.segIdx).toBe(7);
    const severed = severTail(worm, 3);
    expect(severed.length).toBe(3);
    expect(worm.aliveCount).toBe(13);
    expect(worm.severedCount).toBe(3);
    severTail(worm, 20);
    expect(worm.aliveCount).toBe(8);
  });
});
