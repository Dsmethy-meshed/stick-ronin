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

export const SFX_VER = '20261227a';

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
  /* Un sonido por significado (27 dic 2026): antes todo esto era 'ready' o 'charge' */
  peril: { files: ['audio/sfx/charge_1.mp3'], vol: 0.58, wet: 0.28, pitch: 0.03 },  // un enemigo te va a pegar
  omen: { files: ['audio/sfx/charge_1.mp3'], vol: 0.58, wet: 0.28, pitch: 0.03 },   // llega algo: jefe, incursión, marea, clima
  prize: { files: ['audio/sfx/ready_1.mp3'], vol: 0.7, wet: 0.38, pitch: 0.02 },    // has ganado algo
  tap: { files: ['audio/sfx/ready_1.mp3'], vol: 0.7, wet: 0.38, pitch: 0.02 },      // menús, vender
  ally: { files: ['audio/sfx/ready_1.mp3'], vol: 0.7, wet: 0.38, pitch: 0.02 },     // compañeros y salas
  spell: { files: ['audio/sfx/ready_1.mp3'], vol: 0.7, wet: 0.38, pitch: 0.02 },    // poder de un dios
};

/* Mezcla en las hordas. pri: 3 = siempre se oye (peligro y daño propio), 2 = momentos tuyos, 1 = golpes, 0 = aire.
   fam: sonidos que se tapan entre sí; de cada familia suenan como mucho FAM_MAX a la vez.
   duck: cuánto bajan los demás (0-1) y durante cuántos segundos. gap: espera mínima entre dos iguales. */
export const SFX_MIX = {
  swish: { pri: 0, fam: 'air' }, spin: { pri: 0, fam: 'air' }, whoosh: { pri: 0, fam: 'air' }, skid: { pri: 0, fam: 'air' },
  dash: { pri: 1, fam: 'move' }, jump: { pri: 0, fam: 'move' }, land: { pri: 0, fam: 'move' }, zip: { pri: 1, fam: 'move' }, hook: { pri: 1, fam: 'move' },
  slice: { pri: 1, fam: 'hit', gap: 0.028 }, splat: { pri: 1, fam: 'hit', gap: 0.028 }, blunt: { pri: 1, fam: 'hit' }, kick: { pri: 1, fam: 'hit' },
  boom: { pri: 2, fam: 'big', duck: [0.7, 0.18] }, morph: { pri: 1, fam: 'big' }, spell: { pri: 1, fam: 'big' },
  parry: { pri: 2, fam: 'steel', duck: [0.6, 0.16] }, iai: { pri: 2, fam: 'steel', duck: [0.7, 0.14] }, block: { pri: 1, fam: 'steel' },
  unsheathe: { pri: 1, fam: 'steel' }, sheath: { pri: 1, fam: 'steel' },
  ready: { pri: 2, fam: 'mine' }, charge: { pri: 2, fam: 'mine' }, prize: { pri: 2, fam: 'mine', gap: 0.08 }, tap: { pri: 2, fam: 'mine' }, ally: { pri: 2, fam: 'mine' },
  hurt: { pri: 3, fam: 'alert', duck: [0.6, 0.2] }, omen: { pri: 3, fam: 'alert', duck: [0.7, 0.3] }, peril: { pri: 3, fam: 'alert', gap: 0.09, duck: [0.65, 0.22] },
};
export const FAM_MAX = { air: 3, move: 3, hit: 6, big: 4, steel: 4, mine: 4, alert: 4 };
export const VOICES = { phone: 16, pc: 24 };
const FADE = 0.02;
const isPhone = () => {
  try { return typeof matchMedia === 'function' && matchMedia('(pointer:coarse)').matches; } catch (_) { return false; }
};

export const SFX_CUES = Object.keys(SFX_MANIFEST);

export const SFX_CATEGORIES = {
  combat: [
    'swish', 'spin', 'whoosh', 'slice', 'splat', 'blunt', 'boom',
    'parry', 'block', 'unsheathe', 'sheath', 'iai', 'hurt', 'kick',
  ],
  move: [
    'dash', 'jump', 'land', 'skid', 'hook', 'zip', 'morph', 'ready', 'charge',
    'peril', 'omen', 'prize', 'tap', 'ally', 'spell',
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

export function createAudioEngine({ baseUrl = '', autoPrefetch = false, voices = 0 } = {}) {
  let AC = null;
  let MASTER = null;
  let DRY = null;
  let WET = null;
  let REST = null;          // golpes, aire…: lo que baja cuando pasa algo importante
  let LIVE = [];            // voces sonando: { name, fam, pri, t0, end, src, g }
  const maxVoices = voices || (isPhone() ? VOICES.phone : VOICES.pc);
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

  const allUrls = [];       // un archivo puede servir a varios sonidos y se baja una sola vez
  const cuesOf = {};
  for (const cue of SFX_CUES) {
    bufPools[cue] = [];
    for (const f of SFX_MANIFEST[cue].files) {
      const url = baseUrl + f;
      if (!cuesOf[url]) { cuesOf[url] = []; allUrls.push(url); }
      cuesOf[url].push(cue);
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

  function keep(url, decoded) {
    if (!decoded || decodedCache[url]) return;
    decodedCache[url] = decoded;
    for (const cue of cuesOf[url]) bufPools[cue].push(decoded);
  }

  function decode(url) {
    if (!AC || decodedCache[url] || typeof AC.decodeAudioData !== 'function') return;
    fetchRaw(url).then((ab) => {
      if (!ab || !AC || decodedCache[url]) return;
      // slice(0) avoids detached ArrayBuffer errors across contexts
      const copy = ab.slice ? ab.slice(0) : ab;
      try {
        const res = AC.decodeAudioData(
          copy,
          (decoded) => keep(url, decoded),
          () => {}
        );
        if (res && typeof res.then === 'function') {
          res.then((decoded) => keep(url, decoded)).catch(() => {});
        }
      } catch (_) {}
    });
  }

  function prefetch() {
    if (typeof fetch !== 'function') return;
    if (typeof location !== 'undefined' && location.protocol === 'file:') return;
    for (const url of allUrls) fetchRaw(url);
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
      for (const url of allUrls) decode(url);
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
      REST = AC.createGain();
      REST.gain.value = 1.0;
      REST.connect(DRY);
      LIVE = [];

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

      for (const url of allUrls) decode(url);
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

  function route(node, wetAmt, pri = 3) {
    node.connect(pri >= 2 ? DRY : REST);
    if (WET && wetAmt > 0.01) {
      const wg = AC.createGain();
      wg.gain.value = wetAmt;
      node.connect(wg).connect(WET);
    }
  }

  /* Hueco para una voz nueva. Si no cabe, calla la menos importante (y, entre iguales, la más vieja). */
  function makeRoom(mix, now) {
    LIVE = LIVE.filter((v) => v.end > now);
    const worst = (list) => list.reduce((a, b) => (!a || b.pri < a.pri || (b.pri === a.pri && b.t0 < a.t0) ? b : a), null);
    const fam = LIVE.filter((v) => v.fam === mix.fam);
    let out = null;
    if (fam.length >= FAM_MAX[mix.fam]) out = worst(fam);
    else if (LIVE.length >= maxVoices) out = worst(LIVE);
    if (!out) return true;
    if (out.pri > mix.pri) return false;
    LIVE.splice(LIVE.indexOf(out), 1);
    try {
      const p = out.g.gain;
      if (p.cancelScheduledValues) p.cancelScheduledValues(now);
      p.setValueAtTime(p.value, now);
      p.linearRampToValueAtTime(0, now + FADE);
      out.src.stop(now + FADE + 0.005);
    } catch (_) {}
    return true;
  }

  /* Baja un momento los golpes y el aire para que se oiga lo importante. */
  function duck(d, now) {
    if (!d || !REST) return;
    const p = REST.gain;
    if (p.cancelScheduledValues) p.cancelScheduledValues(now);
    p.setValueAtTime(p.value, now);
    p.linearRampToValueAtTime(d[0], now + 0.015);
    p.setValueAtTime(d[0], now + 0.015 + d[1]);
    p.linearRampToValueAtTime(1, now + 0.015 + d[1] + 0.25);
  }

  function pickTakeIndex(name, len) {
    if (len <= 1) return 0;
    const prev = lastTake[name];
    let idx = Math.floor(Math.random() * len);
    if (idx === prev) idx = (idx + 1 + Math.floor(Math.random() * (len - 1))) % len;
    lastTake[name] = idx;
    return idx;
  }

  function playSample(name, spec, pool, mix) {
    const catG = cueCategoryGain(name);
    if (audioCfg.muted || catG <= 0.001) return false;
    const t = AC.currentTime;
    if (!makeRoom(mix, t)) return false;
    const buf = pool[pickTakeIndex(name, pool.length)];

    const src = AC.createBufferSource();
    src.buffer = buf;

    const pVar = opts.pitchVar ? (spec.pitch != null ? spec.pitch : opts.PITCH_VAR) : 0;
    const vVar = opts.pitchVar ? (opts.VOL_VAR || 0.09) : 0;
    if (src.playbackRate) {
      src.playbackRate.value = Math.max(0.5, 1 + (Math.random() * 2 - 1) * pVar);
    }

    const g = AC.createGain();
    g.gain.value = Math.max(0.005, (spec.vol || 0.8) * catG * (1 + (Math.random() * 2 - 1) * vVar));

    src.connect(g);
    route(g, spec.wet || 0.16, mix.pri);
    src.start(t);
    const rate = (src.playbackRate && src.playbackRate.value) || 1;
    LIVE.push({ name, fam: mix.fam, pri: mix.pri, t0: t, end: t + (buf.duration || 0.5) / rate, src, g });
    duck(mix.duck, t);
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
    const mix = SFX_MIX[name];
    const minGap = mix.gap || 0.04;
    if (lastS[name] && now - lastS[name] < minGap) return false;
    lastS[name] = now;

    try {
      const pool = bufPools[name];
      if (pool && pool.length > 0) return playSample(name, spec, pool, mix);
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
      live: AC ? LIVE.filter((v) => v.end > AC.currentTime).map((v) => v.name) : [],
      maxVoices,
    };
  }

  /* Para sonidos hechos al vuelo (cofre): mismo volumen, mismo limitador y un solo AudioContext. */
  function bus() {
    if (!AC && !init()) return null;
    if (AC.state === 'suspended') AC.resume().catch(() => {});
    return audioCfg.muted ? null : { ac: AC, out: DRY };
  }

  if (autoPrefetch && typeof window !== 'undefined') prefetch();

  return {
    init,
    prefetch,
    play,
    bus,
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
