import { describe, it, expect } from 'vitest';
import {
  solveTwoBoneIK,
  createState,
  applyHitImpulse,
  stepEnemy,
} from '../../src/engine/procedural-locomotion.js';
import {
  DEFAULT_GAIT_COUNT,
  sampleProceduralGaitTargets,
  buildCrowdAtlas,
} from '../../src/engine/gpu-crowd.js';

describe('SRLoco Procedural Enemy Locomotion (Foot-IK + Springs)', () => {
  it('solves 3D 2-bone analytical IK with exact bone lengths and pole direction', () => {
    const root = [0, 0.9, 0];
    const target = [0, 0, 0.1];
    const l1 = 0.48;
    const l2 = 0.48;
    const knee = solveTwoBoneIK(root, target, l1, l2, [0, 0, 1]);

    const d1 = Math.hypot(knee[0] - root[0], knee[1] - root[1], knee[2] - root[2]);
    const d2 = Math.hypot(target[0] - knee[0], target[1] - knee[1], target[2] - knee[2]);
    expect(d1).toBeCloseTo(l1, 4);
    expect(d2).toBeCloseTo(l2, 4);
    // Knee must bend forward (+Z pole)
    expect(knee[2]).toBeGreaterThan(0.1);
  });

  it('handles unreachable and zero-distance targets cleanly without NaN', () => {
    const farKnee = solveTwoBoneIK([0, 0.9, 0], [0, -5, 0], 0.46, 0.46, [0, 0, 1]);
    const zeroKnee = solveTwoBoneIK([0, 0.9, 0], [0, 0.9, 0], 0.46, 0.46, [0, 0, 1]);
    for (const v of [...farKnee, ...zeroKnee]) {
      expect(Number.isFinite(v)).toBe(true);
    }
  });

  it('locks planted feet in world space and triggers alternating parabolic steps as the enemy chases', () => {
    const e = {
      zid: 1,
      alive: true,
      grounded: true,
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vz: 2.8,
      s: 1,
      yaw: 0,
      walkT: 0,
      seed: 1.2,
      lean: 0.1,
    };
    const groundAt = () => 0;

    // Initial step
    const p0 = stepEnemy(e, 1 / 60, 0.016, groundAt, [0, 0, 10]);
    expect(p0).not.toBeNull();
    const plantedStartZ = e._loco.fl.wz;

    // Advance 4 frames (enemy moves ~0.18m < stepDist): planted foot must stay locked in world space!
    for (let i = 1; i <= 4; i++) {
      e.z += e.vz * (1 / 60);
      e.walkT += 0.1;
      stepEnemy(e, 1 / 60, 0.016 * (i + 1), groundAt, [0, 0, 10]);
    }
    expect(e._loco.fl.stepping || e._loco.fr.stepping).toBe(true);
    // The non-stepping foot stays locked in world space (zero sliding)
    const lockedFoot = e._loco.fl.stepping ? e._loco.fr : e._loco.fl;
    expect(Math.abs(lockedFoot.wz - (lockedFoot === e._loco.fl ? plantedStartZ : -0.06))).toBeLessThan(0.01);

    // Advance 40 frames: both feet must advance along with the enemy and stay finite
    let maxStepY = 0;
    for (let i = 5; i <= 45; i++) {
      e.z += e.vz * (1 / 60);
      e.walkT += 0.1;
      const pose = stepEnemy(e, 1 / 60, 0.016 * (i + 1), groundAt, [0, 0, 10]);
      maxStepY = Math.max(maxStepY, pose.fL[1], pose.fR[1]);
    }
    expect(maxStepY).toBeGreaterThan(0.06); // Parabolic arc lift occurred
    expect(e._loco.fl.wz).toBeGreaterThan(1.2);
    expect(e._loco.fr.wz).toBeGreaterThan(1.2);
  });

  it('applies additive hit-react torso spring impulse and decays back toward zero', () => {
    const e = {
      zid: 2,
      alive: true,
      grounded: true,
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vz: 0,
      s: 1,
      yaw: 0,
      walkT: 0,
      seed: 0,
    };
    e._loco = createState(e, () => 0);
    applyHitImpulse(e, 0, -5, 1);

    stepEnemy(e, 1 / 60, 0.016, () => 0, [0, 0, 5]);
    stepEnemy(e, 1 / 60, 0.032, () => 0, [0, 0, 5]);
    const peakHitZ = Math.abs(e._loco.hitZ);
    expect(peakHitZ).toBeGreaterThan(0.05);

    // Let spring settle over 1.2s
    for (let i = 3; i <= 80; i++) {
      stepEnemy(e, 1 / 60, 0.016 * i, () => 0, [0, 0, 5]);
    }
    expect(Math.abs(e._loco.hitZ)).toBeLessThan(peakHitZ * 0.25);
  });

  it('generates 6 distinct procedural crowd gaits in SRCrowd', () => {
    expect(DEFAULT_GAIT_COUNT).toBe(6);
    const poses = [];
    for (let v = 0; v < DEFAULT_GAIT_COUNT; v++) {
      const t = sampleProceduralGaitTargets(Math.PI * 0.4, v);
      expect(t.head.length).toBe(3);
      expect(t.fL.length).toBe(3);
      poses.push(t);
    }
    // Runner (1) leans further forward than heavy (4)
    expect(poses[1].head[2]).toBeGreaterThan(poses[4].head[2]);
    // Limp L (2) and Limp R (3) tilt opposite ways
    expect(poses[2].head[0]).toBeGreaterThan(0);
    expect(poses[3].head[0]).toBeLessThan(0);
  });
});
