import { describe, it, expect } from 'vitest';
import {
  createWorm,
  stepWorm,
  hitTestWorm,
  severTail,
} from '../../src/engine/worm-boss.js';

describe('SRWorm — Ōmukade 大百足 Procedural Boss', () => {
  it('maintains Verlet distance constraints and finite segment transforms while slithering', () => {
    const worm = createWorm({ x: 0, y: 0, z: -10, yaw: 0, segCount: 18, segDist: 0.72 });
    expect(worm.aliveCount).toBe(18);

    // Move head along a curved path for 60 frames
    let hx = 0;
    let hz = -10;
    for (let i = 1; i <= 60; i++) {
      const t = i / 60;
      const yaw = Math.sin(t * 2.5) * 0.8;
      hx += Math.sin(yaw) * 6 * (1 / 60);
      hz += Math.cos(yaw) * 6 * (1 / 60);
      stepWorm(worm, [hx, 0, hz], yaw, 1 / 60, t, {
        groundAtFn: () => 0,
        bound: 19.5,
      });
    }

    // Verify all segments are finite and maintain approximate segDist spacing
    for (let i = 1; i < worm.aliveCount; i++) {
      const prev = worm.segs[i - 1];
      const cur = worm.segs[i];
      expect(Number.isFinite(cur.x)).toBe(true);
      expect(Number.isFinite(cur.y)).toBe(true);
      expect(Number.isFinite(cur.z)).toBe(true);
      const dist = Math.hypot(cur.x - prev.x, cur.z - prev.z);
      expect(dist).toBeGreaterThan(0.45);
      expect(dist).toBeLessThan(1.05);
    }

    // Procedural IK legs must advance with the body and have finite knee joints
    const mid = worm.segs[6];
    expect(mid.legL.knee.every(Number.isFinite)).toBe(true);
    expect(mid.legR.knee.every(Number.isFinite)).toBe(true);
    expect(mid.legL.knee[1]).toBeGreaterThan(0.05); // arches upward
  });

  it('slides smoothly around AABB obstacles without clipping inside them', () => {
    const pillar = { x0: -1.5, x1: 1.5, z0: -1.5, z1: 1.5, y0: 0, y1: 6 };
    const worm = createWorm({ x: 0, y: 0, z: -3, yaw: 0, segCount: 14, segDist: 0.7 });

    // Drive head right against the pillar
    for (let i = 1; i <= 30; i++) {
      stepWorm(worm, [0.4, 0, -0.4], 0, 1 / 60, i / 60, {
        groundAtFn: () => 0,
        nearBoxesFn: () => [pillar],
        bound: 19.5,
      });
    }

    // Head must be pushed outside pillar AABB
    const h = worm.segs[0];
    const inside = h.x > pillar.x0 && h.x < pillar.x1 && h.z > pillar.z0 && h.z < pillar.z1;
    expect(inside).toBe(false);
  });

  it('supports multi-segment hit testing and tail severing on 忍殺 executions', () => {
    const worm = createWorm({ x: 0, y: 0, z: 0, yaw: 0, segCount: 16, segDist: 0.7 });

    // Hit head -> 1.25x multiplier
    const headHit = hitTestWorm(worm, 0, 0.5, 0.1, 0.8);
    expect(headHit).not.toBeNull();
    expect(headHit.isHead).toBe(true);
    expect(headHit.mult).toBe(1.25);

    // Hit mid-body segment
    const mid = worm.segs[7];
    const bodyHit = hitTestWorm(worm, mid.x, mid.y, mid.z, 0.6);
    expect(bodyHit).not.toBeNull();
    expect(bodyHit.segIdx).toBe(7);

    // Sever tail on 忍殺
    const severed = severTail(worm, 3);
    expect(severed.length).toBe(3);
    expect(worm.aliveCount).toBe(13);
    expect(worm.severedCount).toBe(3);

    // Never severs below 8 alive segments
    severTail(worm, 20);
    expect(worm.aliveCount).toBe(8);
  });
});
