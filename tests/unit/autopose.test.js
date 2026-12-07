import { describe, it, expect } from 'vitest';
import {
  L_HEAD,
  L_TORSO,
  COMBAT_POSES,
  computeCoM,
  solveAutoPose,
  balanceStance,
} from '../../src/engine/autopose.js';

function dist3(a, b) {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

const BASE_KEY = {
  p: {
    head: [0, 1.6, 0.06],
    neck: [0, 1.45, 0.04],
    pel: [0, 0.9, 0],
    hL: [-0.15, 1.05, 0.25],
    hR: [0.15, 1.05, 0.25],
    fL: [-0.16, 0, 0.16],
    fR: [0.16, 0, -0.12],
  },
  blade: [0.12, -0.38, 0.92],
  root: [0, 0, 0],
  ry: 0,
};

describe('SRAutoPose Biomechanical Solver', () => {
  it('couples spine lean, pelvis drop, 2-handed pommel grip, and anatomical poles when dragging hR', () => {
    const dragged = {
      ...BASE_KEY,
      p: { ...BASE_KEY.p, hR: [-0.12, 1.02, 0.58] },
      blade: [-0.3, 0.05, 0.95],
    };
    const res = solveAutoPose(dragged, 'hR', { weapon: 'katana', twoHanded: true });

    // Spine should lean forward and pelvis should drop into an athletic stance
    expect(res.p.pel[1]).toBeLessThan(0.9);
    expect(res.p.neck[2]).toBeGreaterThan(BASE_KEY.p.neck[2]);
    // Exact anatomical torso & head lengths preserved
    expect(dist3(res.p.pel, res.p.neck)).toBeCloseTo(L_TORSO, 1);
    expect(dist3(res.p.neck, res.p.head)).toBeCloseTo(L_HEAD, 1);
    // Two-handed katana grip keeps left hand near right hand pommel
    expect(dist3(res.p.hL, res.p.hR)).toBeLessThan(0.32);
    // Anatomical pole overrides populated
    expect(res.p.eL).toHaveLength(3);
    expect(res.p.eR).toHaveLength(3);
    expect(res.p.kL).toHaveLength(3);
    expect(res.p.kR).toHaveLength(3);
  });

  it('uses opposite counter-balance for 1-handed weapons (kama/nito)', () => {
    const dragged = {
      ...BASE_KEY,
      p: { ...BASE_KEY.p, hR: [0.35, 1.15, 0.52] },
    };
    const res = solveAutoPose(dragged, 'hR', { weapon: 'kama', twoHanded: false });
    expect(res.p.hL[0]).toBeLessThan(-0.15);
    expect(res.p.hL[2]).toBeLessThan(0.2);
  });

  it('computes CoM and rebalances an off-balance stance cleanly onto the ground', () => {
    const offBalance = {
      ...BASE_KEY,
      p: {
        ...BASE_KEY.p,
        pel: [0.42, 0.85, 0.45],
        neck: [0.45, 1.38, 0.55],
        head: [0.46, 1.52, 0.60],
        fL: [-0.16, 0, 0.10],
        fR: [0.16, 0, -0.10],
      },
    };
    const before = computeCoM(offBalance.p);
    expect(before.balanced).toBe(false);

    const fixed = balanceStance(offBalance);
    expect(fixed.p.fL[1]).toBe(0);
    expect(fixed.p.fR[1]).toBe(0);
    expect(fixed.com.balanced).toBe(true);
    expect(fixed.com.distToSupport).toBeLessThanOrEqual(0.16);
  });

  it('provides 8 valid martial-arts combat pose presets with finite coordinates', () => {
    const keys = Object.keys(COMBAT_POSES);
    expect(keys.length).toBe(8);
    for (const k of keys) {
      const preset = COMBAT_POSES[k];
      expect(preset.label).toBeTruthy();
      expect(preset.blade).toHaveLength(3);
      for (const j of ['head', 'neck', 'chest', 'pel', 'hL', 'hR', 'fL', 'fR']) {
        expect(preset.p[j]).toHaveLength(3);
        expect(preset.p[j].every(Number.isFinite)).toBe(true);
      }
    }
  });
});
