/**
 * Stick Rōnin 3D · Motor de Audio con Librería Real CC0 (Web Audio API · SRSFX)
 *
 * Reproduce samples reales grabados (Foley CC0 en audio/sfx/*.mp3). Al empezar se baja lo
 * común (~430 KB); la voz de cada bicho se baja la primera vez que aparece (voice / need).
 * con precarga anticipada (prefetch antes del primer toque), piscinas multi-toma sin
 * repetición consecutiva, variación sutil de tono/volumen, reverberación de patio de
 * piedra y limitador dinámico en el bus maestro.
 *
 * Si se abre sin servidor (file://) o antes de terminar la descarga, usa un respaldo
 * procedural limpio para no quedarse nunca en silencio.
 */

export const SFX_VER = '20261229a';

const F = (n, k) => Array.from({ length: k }, (_, i) => `audio/sfx/${n}_${i + 1}.mp3`);
/* vol: nivela todo contra los cortes de espada (lo mide tools/audio/exportar.py). Receta en tools/audio/receta.txt */
export const SFX_MANIFEST = {
  swish: { files: F('swish', 3), vol: 0.72, wet: 0.16, pitch: 0.06 },
  spin: { files: F('spin', 2), vol: 0.82, wet: 0.22, pitch: 0.05 },
  slice: { files: F('slice', 3), vol: 0.92, wet: 0.14, pitch: 0.065 },
  unsheathe: { files: F('unsheathe', 2), vol: 0.88, wet: 0.36, pitch: 0.04 },
  sheath: { files: F('sheath', 1), vol: 0.72, wet: 0.22, pitch: 0.04 },
  iai: { files: F('iai', 1), vol: 0.95, wet: 0.36, pitch: 0.04 },
  /* 28 dic 2026: todo lo que sigue sale de grabaciones casi sin tocar; los de arriba son los cortes de siempre */
  whoosh: { files: F('whoosh', 2), vol: 1.7, wet: 0.18, pitch: 0.06 },
  splat: { files: F('splat', 3), vol: 1.5, wet: 0.12, pitch: 0.07 },
  blunt: { files: F('blunt', 4), vol: 1.3, wet: 0.16, pitch: 0.055 },
  boom: { files: F('boom', 2), vol: 1.2, wet: 0.34, pitch: 0.05 },
  parry: { files: F('parry', 3), vol: 1.25, wet: 0.3, pitch: 0.03 },
  block: { files: F('block', 2), vol: 1.1, wet: 0.2, pitch: 0.05 },
  ready: { files: F('ready', 1), vol: 1.6, wet: 0.3, pitch: 0.01 },
  charge: { files: F('charge', 1), vol: 1.8, wet: 0.2, pitch: 0.03 },
  hurt: { files: F('hurt', 2), vol: 1.4, wet: 0.12, pitch: 0.05 },
  dash: { files: F('dash', 2), vol: 1.7, wet: 0.14, pitch: 0.06 },
  jump: { files: F('jump', 3), vol: 1.15, wet: 0.1, pitch: 0.08 },
  land: { files: F('land', 2), vol: 1.4, wet: 0.12, pitch: 0.07 },
  kick: { files: F('kick', 2), vol: 1.35, wet: 0.14, pitch: 0.06 },
  skid: { files: F('skid', 1), vol: 1.9, wet: 0.1, pitch: 0.07 },
  hook: { files: F('hook', 1), vol: 1.8, wet: 0.24, pitch: 0.05 },
  zip: { files: F('zip', 1), vol: 1.9, wet: 0.2, pitch: 0.05 },
  morph: { files: F('morph', 1), vol: 1.4, wet: 0.3, pitch: 0.03 },
  /* un sonido por significado */
  peril: { files: F('peril', 2), vol: 1.3, wet: 0.2, pitch: 0.02 },  // un enemigo te va a pegar
  omen: { files: F('omen', 1), vol: 1.3, wet: 0.3, pitch: 0.02 },    // llega algo: jefe, incursión, marea, clima
  prize: { files: F('prize', 2), vol: 1.5, wet: 0.2, pitch: 0.01 },  // has ganado algo
  tap: { files: F('tap', 1), vol: 1.5, wet: 0.06, pitch: 0.03 },     // menús, vender
  ally: { files: F('ally', 1), vol: 1.6, wet: 0.2, pitch: 0.01 },    // compañeros y salas
  spell: { files: F('spell', 2), vol: 1.5, wet: 0.3, pitch: 0.03 },  // poder de un dios
  /* pisadas: según el suelo que pisas (sueloDe en index.html) */
  paso_piedra: { files: F('paso_piedra', 10), vol: 0.68, wet: 0.08, pitch: 0.1 },
  paso_madera: { files: F('paso_madera', 10), vol: 0.63, wet: 0.08, pitch: 0.1 },
  paso_crujido: { files: F('paso_crujido', 2), vol: 0.95, wet: 0.08, pitch: 0.12 },
  paso_tierra: { files: F('paso_tierra', 5), vol: 0.85, wet: 0.03, pitch: 0.1 },
  hojas: { files: F('hojas', 4), vol: 1.15, wet: 0.06, pitch: 0.1, quiet: 1, lazy: 1 },  // plantas de los huertos al romperse (solo en las islas: se baja al sonar)
  paso_agua: { files: F('paso_agua', 4), vol: 1, wet: 0.08, pitch: 0.1 },
  paso_arroyo: { files: F('paso_arroyo', 8), vol: 0.9, wet: 0.08, pitch: 0.1 }, // arroyos de las islas de los cerezos
  paso_pesado: { files: F('paso_pesado', 3), vol: 1.4, wet: 0.2, pitch: 0.08 },
};

/* Voces de los bichos: cuántas tomas tiene de «ve» (te ha visto, gruñe), «at» (ataca) y «mu» (muere), volumen y si es jefe */
const BICHOS = {
  zombi: [6, 4, 4, 1.4], arana: [0, 2, 2, 1.7], oni: [2, 3, 2, 1.35], kappa: [2, 2, 1, 1.6], kasa: [1, 2, 1, 1.6], rokuro: [1, 2, 1, 1.5],
  cuervo: [2, 3, 2, 1.6], tela: [1, 1, 1, 1.8], sierpe: [1, 2, 1, 1.7], medusa: [1, 1, 1, 1.7], duende: [2, 1, 1, 1.7], lobo: [2, 3, 2, 1.45], cangrejo: [1, 2, 1, 1.4],
  jefe: [1, 2, 1, 1.25, 1], shuten: [1, 0, 0, 1.25, 1], karura: [1, 2, 1, 1.25, 1], ciempies: [1, 2, 1, 1.25, 1], marino: [1, 1, 1, 1.25, 1], hidra: [1, 2, 1, 1.25, 1],
};
/* de qué bicho del juego (kind) es cada voz. Un enemigo nuevo necesita su fila; lo vigila tests/unit/sfx.test.js */
export const VOZ = {
  zombi: 'zombi', arana: 'arana', oni: 'oni', kappa: 'kappa', kasa: 'kasa', rokuro: 'rokuro', tengu: 'cuervo', karasu: 'cuervo', ittan: 'tela', nureonna: 'sierpe', kurage: 'medusa',
  amanojaku: 'duende', okami: 'lobo', heikegani: 'cangrejo', ooni: 'jefe', shuten: 'shuten', karura: 'karura', omukade: 'ciempies', umibozu: 'marino', umite: 'marino', orochi: 'hidra', orohead: 'hidra',
};
const VOICE_CUES = {};
for (const b in BICHOS) {
  const [ve, at, mu, vol, boss] = BICHOS[b];
  for (const [q, n] of [['ve', ve], ['at', at], ['mu', mu]]) {
    if (!n) continue;
    SFX_MANIFEST[`${b}_${q}`] = { files: F(`${b}_${q}`, n), vol, wet: boss ? 0.36 : 0.22, pitch: boss ? 0.03 : 0.08, quiet: 1, lazy: b === 'zombi' ? 0 : 1 };
    VOICE_CUES[`${b}_${q}`] = boss ? { pri: 2, fam: 'jefe', gap: 0.6, duck: q === 'at' ? null : [0.7, 0.7] } : { pri: 1, fam: 'voz', gap: q === 've' ? 0.4 : 0.16 };
  }
}
const PASOS = Object.keys(SFX_MANIFEST).filter((c) => c.startsWith('paso_'));
for (const c of PASOS) SFX_MANIFEST[c].quiet = 1;  // sin archivo, mejor callado que un ruido de repuesto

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
  hojas: { pri: 0, fam: 'hoja', gap: 0.05 },
  hurt: { pri: 3, fam: 'alert', duck: [0.6, 0.2] }, omen: { pri: 3, fam: 'alert', duck: [0.7, 0.3] }, peril: { pri: 3, fam: 'alert', gap: 0.09, duck: [0.65, 0.22] },
  ...Object.fromEntries(PASOS.map((c) => [c, { pri: 0, fam: 'paso', gap: 0.07 }])), ...VOICE_CUES,
};
export const FAM_MAX = { air: 3, move: 3, hit: 6, big: 4, steel: 4, mine: 4, alert: 4, voz: 4, jefe: 2, paso: 3, hoja: 3 };
export const VOICES = { phone: 16, pc: 24 };
const FADE = 0.02;
const isPhone = () => {
  try { return typeof matchMedia === 'function' && matchMedia('(pointer:coarse)').matches; } catch (_) { return false; }
};

export const SFX_CUES = Object.keys(SFX_MANIFEST);

export const SFX_CATEGORIES = {
  combat: [
    'swish', 'spin', 'whoosh', 'slice', 'splat', 'blunt', 'boom',
    'parry', 'block', 'unsheathe', 'sheath', 'iai', 'hurt', 'kick', ...Object.keys(VOICE_CUES),
  ],
  move: [
    'dash', 'jump', 'land', 'skid', 'hook', 'zip', 'morph', 'ready', 'charge',
    'peril', 'omen', 'prize', 'tap', 'ally', 'spell', 'hojas', ...PASOS,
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

  const coreUrls = [];      // lo que se baja al empezar
  const allUrls = [];       // un archivo puede servir a varios sonidos y se baja una sola vez
  const cuesOf = {};
  for (const cue of SFX_CUES) {
    bufPools[cue] = [];
    for (const f of SFX_MANIFEST[cue].files) {
      const url = baseUrl + f;
      if (!cuesOf[url]) { cuesOf[url] = []; allUrls.push(url); if (!SFX_MANIFEST[cue].lazy) coreUrls.push(url); }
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
    if (!AC || decodedCache[url] || typeof AC.decodeAudioData !== 'function') return Promise.resolve();
    return fetchRaw(url).then((ab) => {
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
          return res.then((decoded) => keep(url, decoded)).catch(() => {});
        }
      } catch (_) {}
    });
  }

  /* La voz de un bicho se baja la primera vez que hace falta y se queda. También un sonido suelto con lazy, por su nombre (need('hojas') al entrar en las islas). */
  const needed = {};
  const wanted = () => coreUrls.concat(...Object.keys(needed).map((b) => needed[b].urls));
  function need(kind) {
    const solo = SFX_MANIFEST[kind] && SFX_MANIFEST[kind].lazy && !VOICE_CUES[kind], b = solo ? kind : VOZ[kind];
    if (!b) return Promise.resolve(false);
    if (needed[b] && (needed[b].ok || !AC)) return needed[b].ok || Promise.resolve(false);
    const urls = allUrls.filter((u) => cuesOf[u].some((c) => (solo ? c === b : c.startsWith(b + '_') && VOICE_CUES[c])));
    needed[b] = { urls, ok: AC ? Promise.all(urls.map(decode)).then(() => true) : null };
    if (!AC) urls.forEach(fetchRaw);
    return needed[b].ok || Promise.resolve(false);
  }

  /* what: 've' (te ha visto), 'at' (ataca), 'mu' (muere). Shuten y los que no tengan una usan la del jefe. */
  function voice(kind, what, o) {
    const b = VOZ[kind];
    if (!b) return false;
    let cue = `${b}_${what}`;
    if (!SFX_MANIFEST[cue]) { if (!BICHOS[b][4]) return false; need('ooni'); cue = `jefe_${what}`; }
    if (bufPools[cue].length) return play(cue, o);
    const p = need(kind);
    /* todavía se está bajando: el aviso de llegada espera; un ataque tarde confundiría */
    if (what === 've' && AC) { const t = AC.currentTime; p.then(() => { if (AC && bufPools[cue].length && AC.currentTime - t < 2.5) play(cue, o); }); }
    return false;
  }

  function prefetch() {
    if (typeof fetch !== 'function') return;
    if (typeof location !== 'undefined' && location.protocol === 'file:') return;
    for (const url of coreUrls) fetchRaw(url);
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
      for (const url of wanted()) decode(url);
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

      for (const url of wanted()) decode(url);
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
    /* no repite ninguna de las últimas (la mitad de las que hay): con 10 pasos, tardan 5 en volver */
    const last = lastTake[name] || (lastTake[name] = []);
    const free = [];
    for (let i = 0; i < len; i++) if (!last.includes(i)) free.push(i);
    const idx = free[Math.floor(Math.random() * free.length)];
    last.push(idx);
    if (last.length > Math.max(1, len >> 1)) last.shift();
    return idx;
  }

  function playSample(name, spec, pool, mix, o) {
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
      src.playbackRate.value = Math.max(0.5, (o.rate || 1) * (1 + (Math.random() * 2 - 1) * pVar));
    }

    const g = AC.createGain();
    g.gain.value = Math.max(0.005, (spec.vol || 0.8) * (o.vol ?? 1) * catG * (1 + (Math.random() * 2 - 1) * vVar));

    let out = g;
    if (o.pan && AC.createStereoPanner) { out = AC.createStereoPanner(); out.pan.value = o.pan; g.connect(out); }
    src.connect(g);
    route(out, spec.wet || 0.16, mix.pri);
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

  /* o: { vol, rate, pan } para lo que suena lejos, más agudo o a un lado */
  function play(name, o = {}) {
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
      if (pool && pool.length > 0) return playSample(name, spec, pool, mix, o);
      return spec.quiet ? false : playFallback(name, spec);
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
    voice,
    need,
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
