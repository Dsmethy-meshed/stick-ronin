import { describe, it, expect } from 'vitest';
import {
  SUMIE_LS_KEY,
  SUMIE_DEFAULTS,
  SUMIE_PRESETS,
  normalizeConfig,
  SUMIE,
} from '../../src/engine/sumie-post.js';

describe('sumie-post configuration and runtime', () => {
  it('exposes valid defaults and all 4 presets', () => {
    expect(SUMIE_LS_KEY).toBe('sumie_cfg_v2');
    expect(SUMIE_DEFAULTS.on).toBe(1);
    expect(SUMIE_DEFAULTS.groundBrush).toBe(0);

    const presetIds = Object.keys(SUMIE_PRESETS);
    expect(presetIds).toEqual(['clasico', 'puro', 'estampa', 'sutil']);

    for (const id of presetIds) {
      const cfg = normalizeConfig({ ...SUMIE_PRESETS[id], preset: id });
      expect(cfg.preset).toBe(id);
      expect(cfg.ink).toMatch(/^#[0-9a-f]{6}$/i);
      expect(cfg.paper).toMatch(/^#[0-9a-f]{6}$/i);
      expect(cfg.red).toMatch(/^#[0-9a-f]{6}$/i);
      expect(cfg.contrast).toBeGreaterThanOrEqual(0.6);
      expect(cfg.contrast).toBeLessThanOrEqual(2.5);
      expect(cfg.bands).toBeGreaterThanOrEqual(2);
      expect(cfg.bands).toBeLessThanOrEqual(8);
      expect(cfg.washMix).toBeGreaterThanOrEqual(0);
      expect(cfg.washMix).toBeLessThanOrEqual(1);
      expect(cfg.colorKeep).toBeGreaterThanOrEqual(0);
      expect(cfg.colorKeep).toBeLessThanOrEqual(1);
    }
  });

  it('clamps out-of-range numbers and sanitizes invalid colors', () => {
    const cfg = normalizeConfig({
      contrast: 99,
      bands: 1,
      edge: -5,
      washMix: 2,
      ink: 'not-a-color',
      paper: '#123',
      red: '#ff0000',
      on: 0,
      groundBrush: 1,
    });

    expect(cfg.contrast).toBe(2.5);
    expect(cfg.bands).toBe(2);
    expect(cfg.edge).toBe(0);
    expect(cfg.washMix).toBe(1);
    expect(cfg.ink).toBe(SUMIE_DEFAULTS.ink);
    expect(cfg.paper).toBe(SUMIE_DEFAULTS.paper);
    expect(cfg.red).toBe('#ff0000');
    expect(cfg.on).toBe(0);
    expect(cfg.groundBrush).toBe(1);
  });

  it('supports applyPreset, setEnabled, and tintSlash without DOM/WebGL', () => {
    SUMIE.applyPreset('puro');
    expect(SUMIE.on).toBe(true);
    expect(SUMIE.cfg().preset).toBe('puro');
    expect(SUMIE.cfg().colorKeep).toBe(0);

    const colors = [];
    const matA = { color: { set: (v) => colors.push(['a', v]) } };
    const matB = { color: { set: (v) => colors.push(['b', v]) } };

    SUMIE.tintSlash([matA, matB], 0.5);
    expect(colors).toEqual([
      ['a', SUMIE_PRESETS.puro.ink],
      ['b', '#4a443e'],
    ]);

    colors.length = 0;
    SUMIE.tintSlash([matA, matB], 0.95);
    expect(colors).toEqual([['a', SUMIE_PRESETS.puro.ink]]);

    SUMIE.setEnabled(false);
    expect(SUMIE.on).toBe(false);
    expect(SUMIE.cfg().on).toBe(0);

    colors.length = 0;
    SUMIE.tintSlash([matA, matB], 0.5);
    expect(colors).toEqual([]);

    SUMIE.applyPreset('clasico');
    expect(SUMIE.on).toBe(true);
  });

  it('supports setParam, reset, metadata lists, and floating button visibility toggle', () => {
    expect(SUMIE.presets).toBe(SUMIE_PRESETS);
    expect(SUMIE.sliders.length).toBe(12);
    expect(SUMIE.colors.length).toBe(3);

    SUMIE.setParam('edge', 2.2);
    expect(SUMIE.cfg().edge).toBeCloseTo(2.2, 5);
    expect(SUMIE.cfg().preset).toBe('custom');

    SUMIE.setParam('groundBrush', true);
    expect(SUMIE.cfg().groundBrush).toBe(1);

    expect(SUMIE.isFloatingVisible()).toBe(false);
    SUMIE.setFloatingVisible(true);
    expect(SUMIE.isFloatingVisible()).toBe(true);
    SUMIE.setFloatingVisible(false);
    expect(SUMIE.isFloatingVisible()).toBe(false);

    SUMIE.reset();
    expect(SUMIE.on).toBe(true);
    expect(SUMIE.cfg().preset).toBe('clasico');
    expect(SUMIE.cfg().groundBrush).toBe(0);
  });
});
