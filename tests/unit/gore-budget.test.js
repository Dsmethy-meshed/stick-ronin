import { describe, it, expect } from 'vitest';
import { detectTier, TIER_PROFILES, createBudget, SRGore } from '../../src/engine/gore-budget.js';

describe('SRGore dynamic mobile-adaptive budget', () => {
  it('detects low-end mobile, mid mobile, and high-end desktop hardware tiers', () => {
    expect(detectTier({ isMobile: true, deviceMemory: 3, hardwareConcurrency: 4 })).toBe(0);
    expect(detectTier({ isMobile: true, deviceMemory: 4, hardwareConcurrency: 8 })).toBe(0);
    expect(detectTier({ isMobile: true, deviceMemory: 8, hardwareConcurrency: 8 })).toBe(1);
    expect(detectTier({ isMobile: false, deviceMemory: 4, hardwareConcurrency: 4 })).toBe(0);
    expect(detectTier({ isMobile: false, deviceMemory: 8, hardwareConcurrency: 4 })).toBe(1);
    expect(detectTier({ isMobile: false, deviceMemory: 16, hardwareConcurrency: 12 })).toBe(2);
    expect(SRGore.TIER_PROFILES).toBe(TIER_PROFILES);
  });

  it('scales monotonically from free dismemberment to mid-air dissolve to instant ash on 300 zombies', () => {
    const budget = createBudget({ isMobile: true, deviceMemory: 8, hardwareConcurrency: 8 });
    expect(budget.tier).toBe(1);

    // Few zombies: full ragdolls + free re-cutting + long corpse duration
    const low = { ...budget.update(6, 2, 0, 0, 6) };
    expect(low.mode).toBe('ragdoll');
    expect(low.allowRecut).toBe(true);
    expect(low.skipGroundBounce).toBe(false);
    expect(low.corpseUseModel).toBe(true);
    expect(low.ragSolverIters).toBe(3);
    expect(low.ashEnd).toBeGreaterThanOrEqual(4.0);
    expect(low.maxRags).toBeGreaterThanOrEqual(8);

    // Medium horde: kinematic chunks, still re-cuttable, lower solver load
    const mid = { ...budget.update(45, 1, 2, 4, 45) };
    expect(mid.mode).toBe('kinematic');
    expect(mid.pressure).toBeGreaterThan(low.pressure);
    expect(mid.ragSolverIters).toBeLessThanOrEqual(2);
    expect(mid.maxRags).toBeLessThan(low.maxRags);
    expect(mid.ashEnd).toBeLessThan(low.ashEnd);

    // Heavy horde: fast_ash — dissolves in mid-air BEFORE touching the ground
    const heavy = { ...budget.update(78, 1, 0, 8, 78) };
    expect(heavy.mode).toBe('fast_ash');
    expect(heavy.skipGroundBounce).toBe(true);
    expect(heavy.maxRags).toBe(0);
    expect(heavy.allowRecut).toBe(false);
    expect(heavy.corpseUseModel).toBe(false);
    expect(heavy.ashEnd).toBeLessThanOrEqual(0.5);
    expect(heavy.lodScale).toBeLessThan(mid.lodScale);

    // Extreme horde (300 zombies): instant_ash — zero rigidbodies, zero corpses
    const extreme = { ...budget.update(300, 1, 0, 0, 120) };
    expect(extreme.mode).toBe('instant_ash');
    expect(extreme.maxRags).toBe(0);
    expect(extreme.maxCorpses).toBe(0);
    expect(extreme.ashEnd).toBe(0);
    expect(extreme.bloodParticlesScale).toBe(0);
    expect(extreme.allowRecut).toBe(false);
    expect(extreme.corpseUseModel).toBe(false);
  });

  it('reacts to real-time mobile FPS drops even when zombie count is modest', () => {
    const budget = createBudget({ isMobile: false, deviceMemory: 16, hardwareConcurrency: 12 });
    const smooth = { ...budget.update(12, 2, 0, 0, 12) };
    expect(smooth.mode).toBe('ragdoll');

    // Feed 35 frames at ~28 FPS (36 ms/frame)
    for (let i = 0; i < 35; i++) budget.recordFrame(0.036);
    const stressed = { ...budget.update(12, 2, 0, 0, 12) };
    expect(stressed.fpsP).toBeGreaterThan(0.7);
    expect(stressed.pressure).toBeGreaterThan(0.65);
    expect(stressed.mode).toBe('fast_ash');
    expect(stressed.skipGroundBounce).toBe(true);
    expect(stressed.maxRags).toBe(0);
    expect(stressed.ragSolverIters).toBe(1);
    expect(stressed.ragCollideGroundOnly).toBe(true);

    // Recovering FPS restores full dismemberment budget
    budget.resetFps(15);
    const recovered = { ...budget.update(12, 2, 0, 0, 12) };
    expect(recovered.mode).toBe('ragdoll');
    expect(recovered.allowRecut).toBe(true);
  });

  it('protects ZM 120-instance 3D armature cap when live instances are near capacity', () => {
    const budget = createBudget({ tier: 2 });
    const nearCap = { ...budget.update(20, 2, 0, 0, 112) };
    expect(nearCap.corpseUseModel).toBe(false);
    expect(nearCap.pressure).toBeGreaterThanOrEqual(0.7);
  });
});
