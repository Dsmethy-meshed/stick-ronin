import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { createAudioEngine, SFX_CUES, SFX_MANIFEST, SFX_CATEGORIES } from '../../src/engine/sfx.js';

function makeMockAudioContext() {
  const oscTypes = [];
  const playedBuffers = [];
  const connectTarget = { connect() { return this; } };
  const makeParam = () => ({
    value: 0,
    setValueAtTime() {},
    linearRampToValueAtTime() {},
    exponentialRampToValueAtTime() {},
  });
  let time = 1.0;
  return {
    oscTypes,
    playedBuffers,
    advance: (dt) => { time += dt; },
    MockCtx: class {
      constructor() {
        this.sampleRate = 44100;
        this.state = 'running';
        this.destination = connectTarget;
      }
      get currentTime() { return time; }
      resume() { return Promise.resolve(); }
      createBuffer(ch, len) {
        const channels = Array.from({ length: ch }, () => new Float32Array(len));
        return { duration: len / this.sampleRate, getChannelData: (i) => channels[i] };
      }
      decodeAudioData(ab, ok) {
        const tag = new Uint8Array(ab)[0];
        const decoded = { duration: 0.25, _tag: tag };
        if (ok) ok(decoded);
        return Promise.resolve(decoded);
      }
      createGain() { return { gain: makeParam(), connect() { return connectTarget; } }; }
      createDynamicsCompressor() {
        return { threshold: makeParam(), knee: makeParam(), ratio: makeParam(), attack: makeParam(), release: makeParam(), connect() { return connectTarget; } };
      }
      createConvolver() { return { buffer: null, connect() { return connectTarget; } }; }
      createBiquadFilter() { return { type: 'lowpass', frequency: makeParam(), Q: makeParam(), connect() { return connectTarget; } }; }
      createBufferSource() {
        const src = {
          buffer: null,
          playbackRate: { value: 1 },
          connect() { return connectTarget; },
          start() { playedBuffers.push(src.buffer); },
          stop() {},
        };
        return src;
      }
      createOscillator() {
        const o = {
          _type: 'sine',
          set type(v) { this._type = v; oscTypes.push(v); },
          get type() { return this._type; },
          frequency: makeParam(),
          connect() { return connectTarget; },
          start() {},
          stop() {},
        };
        return o;
      }
    },
  };
}

describe('SRSFX real CC0 Foley audio library engine', () => {
  it('ships every MP3 sample referenced in SFX_MANIFEST on disk and non-empty', () => {
    const root = path.resolve(process.cwd());
    expect(SFX_CUES.length).toBe(23);
    let totalFiles = 0;
    for (const cue of SFX_CUES) {
      const files = SFX_MANIFEST[cue].files;
      expect(files.length).toBeGreaterThanOrEqual(1);
      for (const rel of files) {
        const full = path.join(root, rel);
        expect(fs.existsSync(full), `Missing audio file: ${rel}`).toBe(true);
        expect(fs.statSync(full).size).toBeGreaterThan(500);
        totalFiles++;
      }
    }
    expect(totalFiles).toBe(37);
  });

  it('decodes sample pools, plays real samples without consecutive take repeats, and keeps zero square/sawtooth waves', async () => {
    const { MockCtx, oscTypes, playedBuffers, advance } = makeMockAudioContext();
    const prevCtx = globalThis.AudioContext;
    const prevFetch = globalThis.fetch;

    let seq = 1;
    globalThis.AudioContext = MockCtx;
    globalThis.fetch = async () => ({
      ok: true,
      arrayBuffer: async () => new Uint8Array([seq++]).buffer,
    });

    try {
      const eng = createAudioEngine({ autoPrefetch: false });
      expect(eng.init({ pitchVar: true })).toBe(true);
      await new Promise((r) => setTimeout(r, 20));

      const st = eng.stats();
      expect(st.mode).toBe('samples');
      expect(st.decoded).toBe(37);

      // Play all 23 cues via real decoded sample buffers
      for (const cue of SFX_CUES) {
        expect(eng.play(cue)).toBe(true);
        expect(eng.stats().lastSource).toBe('sample');
      }
      expect(eng.play('unknown_cue')).toBe(false);

      // Verify consecutive calls on multi-take cue ('slice', 3 takes) never repeat the same take
      playedBuffers.length = 0;
      for (let i = 0; i < 10; i++) {
        advance(0.1);
        expect(eng.play('slice')).toBe(true);
      }
      expect(playedBuffers.length).toBe(10);
      for (let i = 1; i < playedBuffers.length; i++) {
        expect(playedBuffers[i]._tag).not.toBe(playedBuffers[i - 1]._tag);
      }

      expect(oscTypes).not.toContain('square');
      expect(oscTypes).not.toContain('sawtooth');
    } finally {
      globalThis.AudioContext = prevCtx;
      globalThis.fetch = prevFetch;
    }
  });

  it('supports applyConfig, getConfig, setMuted, setCategoryVolume, and setReverb', async () => {
    const { MockCtx, advance } = makeMockAudioContext();
    const prevCtx = globalThis.AudioContext;
    const prevFetch = globalThis.fetch;
    globalThis.AudioContext = MockCtx;
    globalThis.fetch = async () => ({ ok: true, arrayBuffer: async () => new Uint8Array([1]).buffer });

    try {
      const covered = new Set([...SFX_CATEGORIES.combat, ...SFX_CATEGORIES.move]);
      for (const c of SFX_CUES) expect(covered.has(c)).toBe(true);

      const eng = createAudioEngine({ autoPrefetch: false });
      eng.applyConfig({ volume: 0.7, combat: 0.8, move: 0.5, reverb: 0.25, pitchVar: false, muted: false });
      expect(eng.getConfig()).toEqual({ muted: false, volume: 0.7, combat: 0.8, move: 0.5, reverb: 0.25, pitchVar: false });

      expect(eng.init()).toBe(true);
      await new Promise((r) => setTimeout(r, 15));
      expect(eng.play('slice')).toBe(true);

      eng.setMuted(true);
      advance(0.1);
      expect(eng.play('slice')).toBe(false);

      eng.setMuted(false);
      eng.setCategoryVolume('move', 0);
      advance(0.1);
      expect(eng.play('jump')).toBe(false);
      expect(eng.play('slice')).toBe(true);

      eng.setReverb(0.8);
      expect(eng.getConfig().reverb).toBeCloseTo(0.8, 5);
    } finally {
      globalThis.AudioContext = prevCtx;
      globalThis.fetch = prevFetch;
    }
  });
});
