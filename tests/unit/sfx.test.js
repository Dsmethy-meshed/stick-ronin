import { describe, it, expect } from 'vitest';
import { createAudioEngine, SFX_CUES } from '../../src/engine/sfx.js';

function makeMockAudioContext() {
  const oscTypes = [];
  const connectTarget = { connect() { return this; } };
  const makeParam = () => ({
    value: 0,
    setValueAtTime() {},
    linearRampToValueAtTime() {},
    exponentialRampToValueAtTime() {},
  });
  return {
    oscTypes,
    MockCtx: class {
      constructor() {
        this.sampleRate = 44100;
        this.currentTime = 1.0;
        this.state = 'running';
        this.destination = connectTarget;
      }
      resume() { return Promise.resolve(); }
      createBuffer(ch, len) {
        const channels = Array.from({ length: ch }, () => new Float32Array(len));
        return { duration: len / this.sampleRate, getChannelData: (i) => channels[i] };
      }
      createGain() { return { gain: makeParam(), connect() { return connectTarget; } }; }
      createWaveShaper() { return { curve: null, oversample: 'none', connect() { return connectTarget; } }; }
      createDynamicsCompressor() {
        return { threshold: makeParam(), knee: makeParam(), ratio: makeParam(), attack: makeParam(), release: makeParam(), connect() { return connectTarget; } };
      }
      createConvolver() { return { buffer: null, connect() { return connectTarget; } }; }
      createBiquadFilter() { return { type: 'lowpass', frequency: makeParam(), Q: makeParam(), connect() { return connectTarget; } }; }
      createBufferSource() { return { buffer: null, connect() { return connectTarget; }, start() {}, stop() {} }; }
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

describe('SRSFX procedural samurai audio engine', () => {
  it('plays all 23 cues cleanly without harsh square or sawtooth waves', () => {
    const { MockCtx, oscTypes } = makeMockAudioContext();
    const prev = globalThis.AudioContext;
    globalThis.AudioContext = MockCtx;
    try {
      const eng = createAudioEngine();
      expect(eng.init({ pitchVar: true })).toBe(true);
      expect(eng.ready).toBe(true);
      expect(SFX_CUES.length).toBe(23);

      for (const cue of SFX_CUES) {
        expect(eng.play(cue)).toBe(true);
      }
      expect(eng.play('unknown_cue')).toBe(false);
      // Zero harsh square or sawtooth beeps anywhere!
      expect(oscTypes).not.toContain('square');
      expect(oscTypes).not.toContain('sawtooth');
      expect(oscTypes.length).toBeGreaterThan(20);
    } finally {
      globalThis.AudioContext = prev;
    }
  });
});
