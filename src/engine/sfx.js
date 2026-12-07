/**
 * Stick Rōnin 3D · Motor de Audio con Librería Real CC0 (Web Audio API · SRSFX)
 *
 * Reproduce samples reales grabados (Foley CC0 en audio/sfx/*.mp3, ~175 KB en total)
 * con precarga anticipada (prefetch antes del primer toque), piscinas multi-toma sin
 * repetición consecutiva, variación sutil de tono/volumen, reverberación de patio de
 * piedra y limitador dinámico en el bus maestro.
 *
 * Si se abre sin servidor (file://) o antes de terminar la descarga, usa un respaldo
 * procedural limpio para no quedarse nunca en silencio.
 */

export const SFX_VER = '20261207a';

export const SFX_MANIFEST = {
  swish: { files: ['audio/sfx/swish_1.mp3', 'audio/sfx/swish_2.mp3', 'audio/sfx/swish_3.mp3'], vol: 0.72, wet: 0.16, pitch: 0.06 },
  spin: { files: ['audio/sfx/spin_1.mp3', 'audio/sfx/spin_2.mp3'], vol: 0.82, wet: 0.22, pitch: 0.05 },
  whoosh: { files: ['audio/sfx/whoosh_1.mp3', 'audio/sfx/whoosh_2.mp3'], vol: 0.84, wet: 0.18, pitch: 0.05 },
  slice: { files: ['audio/sfx/slice_1.mp3', 'audio/sfx/slice_2.mp3', 'audio/sfx/slice_3.mp3'], vol: 0.92, wet: 0.14, pitch: 0.065 },
  splat: { files: ['audio/sfx/splat_1.mp3', 'audio/sfx/splat_2.mp3'], vol: 0.86, wet: 0.12, pitch: 0.07 },
  blunt: { files: ['audio/sfx/blunt_1.mp3', 'audio/sfx/blunt_2.mp3'], vol: 0.96, wet: 0.2, pitch: 0.055 },
  boom: { files: ['audio/sfx/boom_1.mp3'], vol: 1.0, wet: 0.34, pitch: 0.04 },
  parry: { files: ['audio/sfx/parry_1.mp3', 'audio/sfx/parry_2.mp3'], vol: 0.98, wet: 0.38, pitch: 0.045 },
  block: { files: ['audio/sfx/block_1.mp3', 'audio/sfx/block_2.mp3'], vol: 0.85, wet: 0.24, pitch: 0.05 },
  unsheathe: { files: ['audio/sfx/unsheathe_1.mp3', 'audio/sfx/unsheathe_2.mp3'], vol: 0.88, wet: 0.36, pitch: 0.04 },
  sheath: { files: ['audio/sfx/sheath_1.mp3'], vol: 0.72, wet: 0.22, pitch: 0.04 },
  iai: { files: ['audio/sfx/iai_1.mp3'], vol: 0.95, wet: 0.36, pitch: 0.04 },
  ready: { files: ['audio/sfx/ready_1.mp3'], vol: 0.7, wet: 0.38, pitch: 0.02 },
  charge: { files: ['audio/sfx/charge_1.mp3'], vol: 0.58, wet: 0.28, pitch: 0.03 },
  hurt: { files: ['audio/sfx/hurt_1.mp3', 'audio/sfx/hurt_2.mp3'], vol: 0.92, wet: 0.14, pitch: 0.06 },
  dash: { files: ['audio/sfx/dash_1.mp3', 'audio/sfx/dash_2.mp3'], vol: 0.68, wet: 0.14, pitch: 0.06 },
  jump: { files: ['audio/sfx/jump_1.mp3'], vol: 0.54, wet: 0.12, pitch: 0.06 },
  land: { files: ['audio/sfx/land_1.mp3', 'audio/sfx/land_2.mp3'], vol: 0.68, wet: 0.16, pitch: 0.06 },
  kick: { files: ['audio/sfx/kick_1.mp3'], vol: 0.86, wet: 0.16, pitch: 0.05 },
  skid: { files: ['audio/sfx/skid_1.mp3'], vol: 0.6, wet: 0.15, pitch: 0.05 },
  hook: { files: ['audio/sfx/hook_1.mp3'], vol: 0.8, wet: 0.24, pitch: 0.05 },
  zip: { files: ['audio/sfx/zip_1.mp3'], vol: 0.72, wet: 0.2, pitch: 0.05 },
  morph: { files: ['audio/sfx/morph_1.mp3'], vol: 0.74, wet: 0.3, pitch: 0.05 },
};

export const SFX_CUES = Object.keys(SFX_MANIFEST);

export const SFX_CATEGORIES = {
  combat: [
    'swish', 'spin', 'whoosh', 'slice', 'splat', 'blunt', 'boom',
    'parry', 'block', 'unsheathe', 'sheath', 'iai', 'hurt', 'kick',
  ],
  move: [
    'dash', 'jump', 'land', 'skid', 'hook', 'zip', 'morph', 'ready', 'charge',
  ],
};

const MOVE_SET = new Set(SFX_CATEGORIES.move);
const clamp01 = (v) => Math.max(0, Math.min(1, Number.isFinite(Number(v)) ? Number(v) : 0));

function makeRoomIR(AC) {
  const sr = AC.sampleRate;
  const len = Math.floor(sr * 0.26);
  const buf = AC.createBuffer(2, len, sr);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const t = i / len;
      const env = Math.pow(1 - t, 3.0);
      const raw = (Math.random() * 2 - 1) * env;
      lp = lp * 0.62 + raw * 0.38;
      d[i] = lp * (i < sr * 0.015 ? 0.8 : 0.4);
    }
  }
  return buf;
}

function makeFallbackNoise(AC) {
  const sr = AC.sampleRate;
  const len = Math.floor(sr * 0.5);
  const buf = AC.createBuffer(1, len, sr);
  const d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    last = last * 0.65 + (Math.random() * 2 - 1) * 0.35;
    d[i] = last;
  }
  return buf;
}

export function createAudioEngine({ baseUrl = '', autoPrefetch = false } = {}) {
  let AC = null;
  let MASTER = null;
  let DRY = null;
  let WET = null;
  let FALLBACK_BUF = null;
  let lastSource = null;
  let opts = { pitchVar: true, PITCH_VAR: 0.055, VOL_VAR: 0.09, MASTER_GAIN: 0.92 };
  const audioCfg = { muted: false, volume: 0.92, combat: 1.0, move: 1.0, reverb: 0.5, pitchVar: true };

  const effectiveMasterGain = () => (audioCfg.muted ? 0 : Math.pow(clamp01(audioCfg.volume), 2));
  const effectiveWetGain = () => clamp01(audioCfg.reverb) * 0.32;
  const cueCategoryGain = (name) => {
    const v = MOVE_SET.has(name) ? audioCfg.move : audioCfg.combat;
    return Math.pow(clamp01(v), 2);
  };

  const lastS = {};
  const lastTake = {};
  const rawCache = {};      // url -> ArrayBuffer
  const pendingFetch = {};  // url -> Promise<ArrayBuffer|null>
  const decodedCache = {};  // url -> AudioBuffer
  const bufPools = {};      // cue -> AudioBuffer[]

  const allUrls = [];
  for (const cue of SFX_CUES) {
    bufPools[cue] = [];
    for (const f of SFX_MANIFEST[cue].files) {
      allUrls.push({ cue, url: baseUrl + f });
    }
  }

  function fetchRaw(url) {
    if (rawCache[url]) return Promise.resolve(rawCache[url]);
    if (pendingFetch[url]) return pendingFetch[url];
    if (typeof fetch !== 'function') return Promise.resolve(null);
    const full = url + '?v=' + SFX_VER;
    pendingFetch[url] = fetch(full)
      .then((r) => (r && r.ok ? r.arrayBuffer() : null))
      .then((ab) => {
        if (ab) rawCache[url] = ab;
        return ab;
      })
      .catch(() => null);
    return pendingFetch[url];
  }

  function decodeForCue(cue, url) {
    if (!AC || decodedCache[url] || typeof AC.decodeAudioData !== 'function') return;
    fetchRaw(url).then((ab) => {
      if (!ab || !AC || decodedCache[url]) return;
      // slice(0) avoids detached ArrayBuffer errors across contexts
      const copy = ab.slice ? ab.slice(0) : ab;
      try {
        const res = AC.decodeAudioData(
          copy,
          (decoded) => {
            if (decoded && !decodedCache[url]) {
              decodedCache[url] = decoded;
              bufPools[cue].push(decoded);
            }
          },
          () => {}
        );
        if (res && typeof res.then === 'function') {
          res.then((decoded) => {
            if (decoded && !decodedCache[url]) {
              decodedCache[url] = decoded;
              bufPools[cue].push(decoded);
            }
          }).catch(() => {});
        }
      } catch (_) {}
    });
  }

  function prefetch() {
    if (typeof fetch !== 'function') return;
    if (typeof location !== 'undefined' && location.protocol === 'file:') return;
    for (const item of allUrls) fetchRaw(item.url);
  }

  function init(juiceCfg) {
    if (juiceCfg) {
      opts = Object.assign({}, opts, juiceCfg);
      if (juiceCfg.pitchVar !== undefined) audioCfg.pitchVar = !!juiceCfg.pitchVar;
    }
    opts.pitchVar = audioCfg.pitchVar;
    if (AC) {
      if (AC.state === 'suspended') AC.resume().catch(() => {});
      if (MASTER) MASTER.gain.value = effectiveMasterGain();
      if (WET) WET.gain.value = effectiveWetGain();
      for (const item of allUrls) decodeForCue(item.cue, item.url);
      return true;
    }
    const Ctx = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Ctx) return false;
    try {
      AC = new Ctx();
      FALLBACK_BUF = makeFallbackNoise(AC);

      MASTER = AC.createGain();
      MASTER.gain.value = effectiveMasterGain();

      const comp = AC.createDynamicsCompressor();
      comp.threshold.value = -8;
      comp.knee.value = 8;
      comp.ratio.value = 6;
      comp.attack.value = 0.002;
      comp.release.value = 0.09;

      DRY = AC.createGain();
      DRY.gain.value = 1.0;
      DRY.connect(comp);

      try {
        const conv = AC.createConvolver();
        conv.buffer = makeRoomIR(AC);
        WET = AC.createGain();
        WET.gain.value = effectiveWetGain();
        WET.connect(conv).connect(comp);
      } catch (_) {
        WET = null;
      }

      comp.connect(MASTER).connect(AC.destination);

      for (const item of allUrls) decodeForCue(item.cue, item.url);
      return true;
    } catch (_) {
      AC = null;
      return false;
    }
  }

  function setVolume(slider01) {
    audioCfg.volume = clamp01(slider01);
    const gain = effectiveMasterGain();
    opts.MASTER_GAIN = gain;
    if (MASTER) MASTER.gain.value = gain;
  }

  function setMuted(muted) {
    audioCfg.muted = !!muted;
    const gain = effectiveMasterGain();
    opts.MASTER_GAIN = gain;
    if (MASTER) MASTER.gain.value = gain;
  }

  function setReverb(reverb01) {
    audioCfg.reverb = clamp01(reverb01);
    if (WET) WET.gain.value = effectiveWetGain();
  }

  function setCategoryVolume(cat, slider01) {
    if (cat === 'combat' || cat === 'move') {
      audioCfg[cat] = clamp01(slider01);
    }
  }

  function applyConfig(cfg) {
    if (!cfg || typeof cfg !== 'object') return getConfig();
    if (cfg.muted !== undefined) audioCfg.muted = !!cfg.muted;
    if (cfg.volume !== undefined) audioCfg.volume = clamp01(cfg.volume);
    if (cfg.combat !== undefined) audioCfg.combat = clamp01(cfg.combat);
    if (cfg.move !== undefined) audioCfg.move = clamp01(cfg.move);
    if (cfg.reverb !== undefined) audioCfg.reverb = clamp01(cfg.reverb);
    if (cfg.pitchVar !== undefined) {
      audioCfg.pitchVar = !!cfg.pitchVar;
      opts.pitchVar = audioCfg.pitchVar;
    }
    const mg = effectiveMasterGain();
    opts.MASTER_GAIN = mg;
    if (MASTER) MASTER.gain.value = mg;
    if (WET) WET.gain.value = effectiveWetGain();
    return getConfig();
  }

  function getConfig() {
    return { ...audioCfg };
  }

  function route(node, wetAmt) {
    node.connect(DRY);
    if (WET && wetAmt > 0.01) {
      const wg = AC.createGain();
      wg.gain.value = wetAmt;
      node.connect(wg).connect(WET);
    }
  }

  function pickTakeIndex(name, len) {
    if (len <= 1) return 0;
    const prev = lastTake[name];
    let idx = Math.floor(Math.random() * len);
    if (idx === prev) idx = (idx + 1 + Math.floor(Math.random() * (len - 1))) % len;
    lastTake[name] = idx;
    return idx;
  }

  function playSample(name, spec, pool) {
    const idx = pickTakeIndex(name, pool.length);
    const buf = pool[idx];
    const t = AC.currentTime;

    const src = AC.createBufferSource();
    src.buffer = buf;

    const pVar = opts.pitchVar ? (spec.pitch != null ? spec.pitch : opts.PITCH_VAR) : 0;
    const vVar = opts.pitchVar ? (opts.VOL_VAR || 0.09) : 0;
    if (src.playbackRate) {
      src.playbackRate.value = Math.max(0.5, 1 + (Math.random() * 2 - 1) * pVar);
    }

    const catG = cueCategoryGain(name);
    if (audioCfg.muted || catG <= 0.001) return false;

    const g = AC.createGain();
    g.gain.value = Math.max(0.005, (spec.vol || 0.8) * catG * (1 + (Math.random() * 2 - 1) * vVar));

    src.connect(g);
    route(g, spec.wet || 0.16);
    src.start(t);
    lastSource = 'sample';
    return true;
  }

  function playFallback(name, spec) {
    if (!FALLBACK_BUF) return false;
    const t = AC.currentTime;
    const isHeavy = name === 'boom' || name === 'blunt' || name === 'hurt' || name === 'land' || name === 'kick';
    const isMetal = name === 'parry' || name === 'block' || name === 'unsheathe' || name === 'iai' || name === 'ready' || name === 'hook';

    const src = AC.createBufferSource();
    src.buffer = FALLBACK_BUF;
    const fl = AC.createBiquadFilter();
    fl.type = isHeavy ? 'lowpass' : 'bandpass';
    fl.frequency.setValueAtTime(isHeavy ? 420 : isMetal ? 2600 : 1200, t);
    fl.frequency.exponentialRampToValueAtTime(isHeavy ? 90 : isMetal ? 1800 : 520, t + 0.14);

    const catG = cueCategoryGain(name);
    if (audioCfg.muted || catG <= 0.001) return false;

    const g = AC.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime((spec.vol || 0.7) * 0.35 * catG, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0008, t + (isHeavy ? 0.22 : 0.15));

    src.connect(fl).connect(g);
    route(g, spec.wet || 0.15);
    src.start(t, 0, 0.25);

    if (isHeavy || isMetal) {
      const o = AC.createOscillator();
      o.type = 'sine';
      o.frequency.setValueAtTime(isMetal ? 1680 : 145, t);
      o.frequency.exponentialRampToValueAtTime(isMetal ? 1560 : 42, t + (isHeavy ? 0.18 : 0.2));
      const og = AC.createGain();
      og.gain.setValueAtTime(0.001, t);
      og.gain.linearRampToValueAtTime((spec.vol || 0.7) * 0.28, t + 0.004);
      og.gain.exponentialRampToValueAtTime(0.0008, t + 0.21);
      o.connect(og);
      route(og, spec.wet || 0.2);
      o.start(t);
      o.stop(t + 0.24);
    }

    lastSource = 'fallback';
    return true;
  }

  function play(name) {
    const spec = SFX_MANIFEST[name];
    if (!spec || !AC) return false;
    if (AC.state === 'suspended') AC.resume().catch(() => {});
    const now = AC.currentTime;
    const minGap = name === 'slice' || name === 'splat' ? 0.028 : 0.04;
    if (lastS[name] && now - lastS[name] < minGap) return false;
    lastS[name] = now;

    try {
      const pool = bufPools[name];
      if (pool && pool.length > 0) return playSample(name, spec, pool);
      return playFallback(name, spec);
    } catch (_) {
      return false;
    }
  }

  function stats() {
    let decoded = 0;
    for (const k in decodedCache) decoded++;
    let prefetched = 0;
    for (const k in rawCache) prefetched++;
    return {
      ready: !!AC,
      totalFiles: allUrls.length,
      prefetched,
      decoded,
      mode: decoded > 0 ? 'samples' : 'fallback',
      lastSource,
    };
  }

  if (autoPrefetch && typeof window !== 'undefined') prefetch();

  return {
    init,
    prefetch,
    play,
    setVolume,
    setMuted,
    setReverb,
    setCategoryVolume,
    applyConfig,
    getConfig,
    stats,
    cues: SFX_CUES,
    categories: SFX_CATEGORIES,
    manifest: SFX_MANIFEST,
    get ready() {
      return !!AC;
    },
  };
}

export const SRSFX = createAudioEngine({ autoPrefetch: true });
globalThis.SRSFX = SRSFX;
