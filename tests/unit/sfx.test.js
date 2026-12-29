import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { createAudioEngine, SFX_CUES, SFX_MANIFEST, SFX_CATEGORIES, SFX_MIX, FAM_MAX, VOZ } from '../../src/engine/sfx.js';

function makeMockAudioContext() {
  const oscTypes = [];
  const playedBuffers = [];
  const connectTarget = { connect() { return this; } };
  const makeParam = () => ({
    value: 0,
    setValueAtTime() {},
    linearRampToValueAtTime() {},
    exponentialRampToValueAtTime() {},
    cancelScheduledValues() {},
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
    expect(SFX_CUES.length).toBeGreaterThan(80);
    const seen = new Set();
    for (const cue of SFX_CUES) {
      const files = SFX_MANIFEST[cue].files;
      expect(files.length).toBeGreaterThanOrEqual(1);
      for (const rel of files) {
        const full = path.join(root, rel);
        expect(fs.existsSync(full), `Missing audio file: ${rel}`).toBe(true);
        expect(fs.statSync(full).size).toBeGreaterThan(500);
        seen.add(rel);
      }
    }
    // ni falta ninguno ni sobra ninguno en la carpeta
    expect(seen.size).toBe(fs.readdirSync(path.join(root, 'audio/sfx')).filter((f) => f.endsWith('.mp3')).length);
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
      const core = new Set(SFX_CUES.filter((c) => !SFX_MANIFEST[c].lazy).flatMap((c) => SFX_MANIFEST[c].files));
      expect(st.decoded).toBe(core.size);
      for (const k in VOZ) await eng.need(k);
      expect(eng.play('hojas')).toBe(false); // un sonido suelto con lazy no suena hasta pedirlo
      await eng.need('hojas');
      await new Promise((r) => setTimeout(r, 20));
      expect(eng.stats().decoded).toBe(st.totalFiles);

      // Play every cue via real decoded sample buffers
      for (const cue of SFX_CUES) {
        advance(1);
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

  const withEngine = async (voices, fn) => {
    const { MockCtx, advance } = makeMockAudioContext(), prevCtx = globalThis.AudioContext, prevFetch = globalThis.fetch;
    globalThis.AudioContext = MockCtx;
    globalThis.fetch = async () => ({ ok: true, arrayBuffer: async () => new Uint8Array([1]).buffer });
    try {
      const eng = createAudioEngine({ voices });
      eng.init();
      await new Promise((r) => setTimeout(r, 15));
      await fn(eng, advance);
    } finally { globalThis.AudioContext = prevCtx; globalThis.fetch = prevFetch; }
  };

  it('every cue has a priority and a family with a limit', () => {
    expect(Object.keys(SFX_MIX).sort()).toEqual([...SFX_CUES].sort());
    for (const c of SFX_CUES) { expect(FAM_MAX[SFX_MIX[c].fam]).toBeGreaterThan(0); expect([0, 1, 2, 3]).toContain(SFX_MIX[c].pri); }
  });

  it('a horde never goes over the voice limit and danger is always heard', () => withEngine(8, (eng, advance) => {
    const noisy = ['slice', 'swish', 'blunt', 'splat', 'parry', 'boom', 'jump', 'land', 'whoosh', 'kick'];
    let top = 0;
    for (let i = 0; i < 100; i++) {
      eng.play(noisy[i % noisy.length]);
      if (i % 20 === 19) { expect(eng.play('peril')).toBe(true); expect(eng.stats().live).toContain('peril'); }
      const live = eng.stats().live;
      top = Math.max(top, live.length);
      for (const f in FAM_MAX) expect(live.filter((n) => SFX_MIX[n].fam === f).length).toBeLessThanOrEqual(FAM_MAX[f]);
      advance(0.01);
    }
    expect(top).toBe(8);
  }));

  it('air never silences something more important', () => withEngine(3, (eng, advance) => {
    for (const c of ['peril', 'hurt', 'omen']) { eng.play(c); advance(0.001); }
    expect(eng.play('swish')).toBe(false);
    expect(eng.stats().live).toEqual(['peril', 'hurt', 'omen']);
    advance(1);
    expect(eng.play('swish')).toBe(true);
  }));

  it('the game never warns of an enemy with one of your own sounds', () => {
    const html = fs.readFileSync(path.join(process.cwd(), 'index.html'), 'utf8');
    const used = new Set([...html.matchAll(/sfx\('([a-z]+)'/g)].map((m) => m[1]));
    for (const c of used) expect(SFX_CUES, c).toContain(c);
    for (const l of html.split('\n')) if (/sfx\('(ready|charge)'\);(tell|peril)\(|(tell|peril)\([^;]*\);sfx\('(ready|charge)'\)/.test(l)) expect(l.slice(0, 120)).toBe('');
  });

  it('chest notes share the game mixer and respect mute', () => withEngine(0, (eng) => {
    expect(eng.bus().ac).toBeTruthy();
    eng.setMuted(true);
    expect(eng.bus()).toBe(null);
  }));
});

describe('voces de los bichos y pisadas (28 dic 2026)', () => {
  const html = fs.readFileSync('index.html', 'utf8');
  const size = (cues) => [...new Set(cues.flatMap((c) => SFX_MANIFEST[c].files))].reduce((n, f) => n + fs.statSync(f).size, 0);
  it('todos los enemigos del juego tienen voz', () => {
    const kinds = [...html.match(/const D=\{nureonna:[^\n]*/)[0].matchAll(/([a-z]+):\{s:/g)].map((m) => m[1]);
    expect(kinds.length).toBeGreaterThan(14);
    for (const k of kinds) expect(VOZ[k], `sin voz: ${k}`).toBeTruthy();
    for (const k in VOZ) if (k !== 'shuten') for (const q of ['at', 'mu']) expect(SFX_MANIFEST[`${VOZ[k]}_${q}`], `${k} ${q}`).toBeTruthy();
  });
  it('al empezar se baja poco: los bichos, cuando aparecen', () => {
    expect(size(SFX_CUES.filter((c) => !SFX_MANIFEST[c].lazy))).toBeLessThan(520 * 1024);
    expect(size(SFX_CUES)).toBeLessThan(1600 * 1024);
  });
  it('la primera vez espera a bajarse, y después suena al momento', async () => {
    const { MockCtx, advance, playedBuffers } = makeMockAudioContext(), prev = [globalThis.AudioContext, globalThis.fetch], asked = [];
    globalThis.AudioContext = MockCtx; globalThis.fetch = async (u) => { asked.push(u); return { ok: true, arrayBuffer: async () => new Uint8Array([1]).buffer }; };
    try {
      const eng = createAudioEngine({ autoPrefetch: false }); eng.init({}); await new Promise((r) => setTimeout(r, 10));
      expect(asked.some((u) => /lobo/.test(u))).toBe(false);
      const n = playedBuffers.length; expect(eng.voice('okami', 've')).toBe(false); await new Promise((r) => setTimeout(r, 10));
      expect(asked.some((u) => /lobo/.test(u))).toBe(true); expect(playedBuffers.length).toBe(n + 1);
      advance(1); expect(eng.voice('okami', 'at', { vol: 0.5, rate: 1.2, pan: 0.3 })).toBe(true); expect(eng.voice('ecl', 'at')).toBe(false);
      eng.voice('shuten', 'at'); await new Promise((r) => setTimeout(r, 10)); advance(1); expect(eng.voice('shuten', 'at')).toBe(true);
    } finally { [globalThis.AudioContext, globalThis.fetch] = prev; }
  });
});
