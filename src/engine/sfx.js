/**
 * Stick Rōnin 3D · Motor de Audio Procedural Samurai (Web Audio API · SRSFX)
 *
 * Sin pitidos de onda cuadrada/diente de sierra ni clics de envolvente:
 *  - Buffers precalculados de ruido blanco, rosa (1/f Paul Kellet), marrón (subgrave) y crujido orgánico.
 *  - Resonador modal de acero (parciales inarmónicos 1 : 2.76 : 4.18 : 5.84) para katanas, parries y desenvaine.
 *  - Cadena master con saturador cálido (tanh), compresor dinámico y pequeña reverberación de patio de piedra.
 *  - Anti-spam por cue y variación orgánica de tono y volumen.
 */

export const SFX_CUES = [
  'swish',
  'spin',
  'charge',
  'ready',
  'whoosh',
  'slice',
  'splat',
  'blunt',
  'boom',
  'hurt',
  'dash',
  'iai',
  'jump',
  'land',
  'kick',
  'skid',
  'parry',
  'block',
  'hook',
  'zip',
  'sheath',
  'unsheathe',
  'morph',
];

function makeNoiseBuffers(AC) {
  const sr = AC.sampleRate;
  const len = Math.floor(sr * 1.1);

  const white = AC.createBuffer(1, len, sr);
  const pink = AC.createBuffer(1, len, sr);
  const brown = AC.createBuffer(1, len, sr);
  const crack = AC.createBuffer(1, len, sr);

  const dw = white.getChannelData(0);
  const dp = pink.getChannelData(0);
  const db = brown.getChannelData(0);
  const dc = crack.getChannelData(0);

  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  let lastB = 0;

  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1;
    dw[i] = w;

    // Paul Kellet pink noise (warm air/blade whoosh)
    b0 = 0.99886 * b0 + w * 0.0555179;
    b1 = 0.99332 * b1 + w * 0.0750759;
    b2 = 0.969 * b2 + w * 0.153852;
    b3 = 0.8665 * b3 + w * 0.3104856;
    b4 = 0.55 * b4 + w * 0.5329522;
    b5 = -0.7616 * b5 - w * 0.016898;
    dp[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
    b6 = w * 0.115926;

    // Brown noise (deep impacts, rumble, stone landings)
    lastB = (lastB + 0.028 * w) / 1.028;
    db[i] = Math.max(-1, Math.min(1, lastB * 3.6));

    // Organic transient crackle (flesh/bone/gravel micro-impulses)
    const r = Math.random();
    dc[i] = r < 0.045 ? (Math.random() * 2 - 1) * (0.55 + Math.random() * 0.45) : w * 0.06;
  }

  return { white, pink, brown, crack };
}

function makeRoomIR(AC) {
  const sr = AC.sampleRate;
  const len = Math.floor(sr * 0.28);
  const buf = AC.createBuffer(2, len, sr);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const t = i / len;
      const env = Math.pow(1 - t, 2.8);
      const raw = (Math.random() * 2 - 1) * env;
      // Dark stone courtyard absorption (gentle lowpass)
      lp = lp * 0.58 + raw * 0.42;
      d[i] = lp * (i < sr * 0.018 ? 0.85 : 0.45);
    }
  }
  return buf;
}

function makeWarmCurve() {
  const n = 512;
  const curve = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1;
    curve[i] = Math.tanh(x * 1.65);
  }
  return curve;
}

export function createAudioEngine() {
  let AC = null;
  let BUFS = null;
  let DRY = null;
  let WET = null;
  let PV = 1;
  let VV = 1;
  let opts = { pitchVar: true, PITCH_VAR: 0.06, VOL_VAR: 0.1, master: true, MASTER_GAIN: 0.85 };
  const lastS = {};

  function init(juiceCfg) {
    if (juiceCfg) opts = Object.assign({}, opts, juiceCfg);
    if (AC) {
      if (AC.state === 'suspended') AC.resume().catch(() => {});
      return true;
    }
    const Ctx = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Ctx) return false;
    try {
      AC = new Ctx();
      BUFS = makeNoiseBuffers(AC);

      const master = AC.createGain();
      master.gain.value = opts.MASTER_GAIN != null ? opts.MASTER_GAIN : 0.85;

      const shaper = AC.createWaveShaper();
      shaper.curve = makeWarmCurve();
      shaper.oversample = '2x';

      const comp = AC.createDynamicsCompressor();
      comp.threshold.value = -12;
      comp.knee.value = 10;
      comp.ratio.value = 4.5;
      comp.attack.value = 0.002;
      comp.release.value = 0.11;

      DRY = AC.createGain();
      DRY.gain.value = 1.0;
      DRY.connect(shaper);

      try {
        const conv = AC.createConvolver();
        conv.buffer = makeRoomIR(AC);
        WET = AC.createGain();
        WET.gain.value = 0.18;
        WET.connect(conv).connect(shaper);
      } catch (_) {
        WET = null;
      }

      shaper.connect(comp).connect(master).connect(AC.destination);
      return true;
    } catch (_) {
      AC = null;
      return false;
    }
  }

  function route(node, wetAmt = 0.25) {
    node.connect(DRY);
    if (WET && wetAmt > 0.01) {
      const wg = AC.createGain();
      wg.gain.value = wetAmt;
      node.connect(wg).connect(WET);
    }
  }

  // Noise burst with smooth attack/release (zero clicks) and optional arch sweep
  function noise(kind, dur, filterType, f0, f1, vol, q = 1, atk = 0.006, delay = 0, wet = 0.22, fMid = null) {
    const t = AC.currentTime + delay;
    const s = AC.createBufferSource();
    s.buffer = BUFS[kind] || BUFS.pink;
    const maxOff = Math.max(0.01, s.buffer.duration - dur - 0.05);
    const offset = Math.random() * maxOff;

    const fl = AC.createBiquadFilter();
    fl.type = filterType;
    fl.Q.value = q;
    const fa = Math.max(25, f0 * PV);
    const fb = Math.max(25, f1 * PV);
    fl.frequency.setValueAtTime(fa, t);
    if (fMid != null) {
      const fm = Math.max(25, fMid * PV);
      fl.frequency.exponentialRampToValueAtTime(fm, t + dur * 0.35);
      fl.frequency.exponentialRampToValueAtTime(fb, t + dur);
    } else {
      fl.frequency.exponentialRampToValueAtTime(fb, t + dur);
    }

    const g = AC.createGain();
    const peak = Math.max(0.001, vol * VV);
    const a = Math.min(atk, dur * 0.45);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0005, t + dur);

    s.connect(fl).connect(g);
    route(g, wet);
    s.start(t, offset, dur + 0.03);
  }

  // Pure smooth sine/triangle body thump or pitch drop (zero clicks)
  function body(dur, type, f0, f1, vol, atk = 0.004, delay = 0, wet = 0.14) {
    const t = AC.currentTime + delay;
    const o = AC.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(Math.max(20, f0 * PV), t);
    o.frequency.exponentialRampToValueAtTime(Math.max(18, f1 * PV), t + dur);

    const g = AC.createGain();
    const peak = Math.max(0.001, vol * VV);
    const a = Math.min(atk, dur * 0.4);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0005, t + dur);

    o.connect(g);
    route(g, wet);
    o.start(t);
    o.stop(t + dur + 0.03);
  }

  // Modal steel blade resonator (real inharmonic katana overtones — zero square-wave beeps!)
  function steel(baseHz, dur, vol, ratios = [1, 2.76, 4.18, 5.84], detuneDrop = 0.96, delay = 0, wet = 0.45) {
    const t = AC.currentTime + delay;
    const amps = [0.46, 0.34, 0.22, 0.14];
    for (let i = 0; i < ratios.length; i++) {
      const freq = baseHz * ratios[i] * PV;
      if (freq > 15500) continue;
      const o = AC.createOscillator();
      o.type = 'sine';
      const d = dur * (1 - i * 0.17);
      o.frequency.setValueAtTime(freq, t);
      if (detuneDrop !== 1) {
        o.frequency.exponentialRampToValueAtTime(Math.max(60, freq * detuneDrop), t + d);
      }

      const g = AC.createGain();
      const pk = Math.max(0.001, vol * VV * (amps[i] || 0.1));
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(pk, t + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0004, t + d);

      o.connect(g);
      route(g, wet);
      o.start(t);
      o.stop(t + d + 0.03);
    }
  }

  function play(name) {
    if (!AC) return false;
    if (AC.state === 'suspended') AC.resume().catch(() => {});
    const now = AC.currentTime;
    const minGap = name === 'slice' || name === 'splat' ? 0.028 : 0.04;
    if (lastS[name] && now - lastS[name] < minGap) return false;
    lastS[name] = now;

    if (opts.pitchVar) {
      PV = 1 + (Math.random() * 2 - 1) * (opts.PITCH_VAR || 0.06);
      VV = 1 + (Math.random() * 2 - 1) * (opts.VOL_VAR || 0.1);
    } else {
      PV = 1;
      VV = 1;
    }

    try {
      switch (name) {
        case 'swish':
          // Crisp katana air-cut arch
          noise('pink', 0.15, 'bandpass', 700, 1200, 0.36, 1.5, 0.018, 0, 0.2, 3400);
          noise('white', 0.09, 'highpass', 3800, 7500, 0.11, 0.8, 0.012, 0.01, 0.15);
          break;

        case 'spin':
          // Wide spinning slash whoosh + subtle steel shimmer
          noise('pink', 0.3, 'bandpass', 520, 950, 0.42, 1.4, 0.03, 0, 0.28, 3100);
          noise('brown', 0.24, 'bandpass', 240, 140, 0.26, 1.0, 0.02, 0, 0.2, 520);
          steel(1650, 0.18, 0.09, [1, 2.76], 0.92, 0.02, 0.35);
          break;

        case 'whoosh':
          // Heavy weapon displacement (kanabō / ōdachi)
          noise('brown', 0.26, 'lowpass', 580, 120, 0.48, 0.9, 0.025, 0, 0.24, 900);
          noise('pink', 0.22, 'bandpass', 340, 180, 0.38, 1.1, 0.02, 0, 0.22, 1150);
          body(0.18, 'sine', 150, 58, 0.18, 0.015, 0, 0.1);
          break;

        case 'slice':
          // Visceral katana cut: sub-thump + organic tear + bright steel zing
          body(0.085, 'sine', 175, 48, 0.34, 0.003, 0, 0.12);
          noise('crack', 0.095, 'bandpass', 1800, 580, 0.34, 1.2, 0.003, 0, 0.18);
          noise('white', 0.065, 'highpass', 4200, 9200, 0.18, 0.7, 0.002, 0, 0.25);
          steel(2100, 0.14, 0.15, [1, 2.76, 4.18], 0.93, 0, 0.38);
          break;

        case 'splat':
          // Wet dismemberment sever (organic crunch + fluid pop, no harsh static)
          body(0.11, 'sine', 240, 62, 0.26, 0.004, 0, 0.12);
          noise('crack', 0.16, 'bandpass', 1100, 260, 0.36, 1.4, 0.005, 0, 0.16);
          noise('pink', 0.19, 'lowpass', 950, 180, 0.3, 1.2, 0.008, 0.01, 0.14);
          break;

        case 'blunt':
          // Heavy kanabō impact: sub punch + bone crack + stone thud
          body(0.22, 'sine', 140, 32, 0.68, 0.003, 0, 0.2);
          body(0.09, 'triangle', 260, 75, 0.24, 0.002, 0, 0.12);
          noise('crack', 0.12, 'bandpass', 950, 280, 0.42, 1.3, 0.002, 0, 0.22);
          noise('brown', 0.2, 'lowpass', 480, 90, 0.45, 0.8, 0.004, 0, 0.25);
          break;

        case 'boom':
          // Taiko seismic slam + stone debris + courtyard echo
          body(0.62, 'sine', 96, 23, 0.86, 0.004, 0, 0.35);
          body(0.24, 'triangle', 165, 42, 0.32, 0.003, 0, 0.22);
          noise('brown', 0.52, 'lowpass', 420, 48, 0.64, 0.8, 0.006, 0, 0.35);
          noise('crack', 0.28, 'bandpass', 1400, 320, 0.3, 1.0, 0.015, 0.02, 0.3);
          break;

        case 'parry':
          // Sekiro-style singing steel CLANG!
          steel(1420, 0.38, 0.44, [1, 2.04, 3.19, 4.86], 0.992, 0, 0.55);
          noise('white', 0.055, 'highpass', 4800, 10500, 0.24, 0.7, 0.002, 0, 0.3);
          body(0.06, 'sine', 340, 110, 0.22, 0.002, 0, 0.15);
          break;

        case 'block':
          // Dull heavy guard impact
          steel(680, 0.16, 0.26, [1, 2.38, 3.72], 0.97, 0, 0.32);
          body(0.08, 'sine', 190, 68, 0.28, 0.003, 0, 0.15);
          noise('crack', 0.07, 'bandpass', 1600, 700, 0.22, 1.4, 0.002, 0, 0.2);
          break;

        case 'sheath':
          // Wooden saya click + quick metallic lock
          noise('crack', 0.045, 'bandpass', 2400, 1200, 0.24, 2.2, 0.002, 0, 0.22);
          steel(1850, 0.085, 0.16, [1, 2.65], 0.96, 0.012, 0.3);
          break;

        case 'unsheathe':
          // Iconic Iaidō draw: shimmering steel blade + razor wind + taiko pulse
          body(0.42, 'sine', 92, 32, 0.54, 0.006, 0, 0.3);
          steel(1620, 0.48, 0.36, [1, 2.12, 3.45, 5.15], 0.88, 0, 0.58);
          noise('pink', 0.38, 'bandpass', 1600, 6800, 0.34, 1.3, 0.015, 0, 0.35);
          noise('white', 0.22, 'highpass', 4500, 9800, 0.16, 0.8, 0.01, 0.02, 0.3);
          break;

        case 'iai':
          // Flash cut steel shimmer
          steel(1950, 0.36, 0.3, [1, 2.34, 3.92], 0.9, 0, 0.52);
          noise('pink', 0.28, 'highpass', 2400, 8200, 0.26, 0.9, 0.008, 0, 0.32);
          body(0.14, 'sine', 130, 46, 0.26, 0.004, 0, 0.18);
          break;

        case 'ready':
          // Japanese temple Rin-bell chime (warm, clean, zero harshness)
          steel(880, 0.46, 0.26, [1, 2.756, 5.404], 0.998, 0, 0.55);
          break;

        case 'charge':
          // Rising tension wind + subtle harmonic swell
          noise('pink', 0.52, 'bandpass', 180, 720, 0.2, 2.0, 0.08, 0, 0.25);
          body(0.48, 'sine', 146, 220, 0.08, 0.1, 0, 0.3);
          break;

        case 'hurt':
          // Visceral hit thump + muffled breath impact (no ugly square beep!)
          body(0.17, 'sine', 155, 42, 0.52, 0.003, 0, 0.18);
          noise('brown', 0.15, 'lowpass', 620, 140, 0.38, 1.1, 0.004, 0, 0.16);
          noise('crack', 0.08, 'bandpass', 900, 340, 0.2, 1.2, 0.002, 0, 0.14);
          break;

        case 'dash':
          // Fast cloth/wind step snap
          noise('pink', 0.16, 'bandpass', 480, 2100, 0.28, 1.1, 0.01, 0, 0.22);
          body(0.07, 'sine', 160, 72, 0.16, 0.004, 0, 0.1);
          break;

        case 'jump':
          // Light airy push-off (no cartoon chirp!)
          noise('pink', 0.11, 'bandpass', 380, 1150, 0.18, 1.0, 0.01, 0, 0.16);
          body(0.08, 'sine', 120, 210, 0.11, 0.008, 0, 0.1);
          break;

        case 'land':
          // Solid stone-tile landing thud + faint gravel
          body(0.1, 'sine', 110, 38, 0.3, 0.003, 0, 0.18);
          noise('brown', 0.13, 'lowpass', 360, 75, 0.32, 0.9, 0.004, 0, 0.18);
          noise('crack', 0.06, 'bandpass', 1500, 600, 0.1, 1.5, 0.005, 0.01, 0.14);
          break;

        case 'kick':
          // Snappy martial-arts strike
          body(0.12, 'sine', 195, 52, 0.48, 0.003, 0, 0.15);
          noise('pink', 0.09, 'bandpass', 900, 240, 0.32, 1.1, 0.003, 0, 0.16);
          break;

        case 'skid':
          // Gritty stone slide
          noise('pink', 0.26, 'bandpass', 820, 320, 0.24, 1.8, 0.02, 0, 0.2);
          noise('crack', 0.22, 'bandpass', 1700, 680, 0.14, 1.4, 0.015, 0, 0.16);
          break;

        case 'hook':
          // Iron grapple claw clink + rope release
          steel(1520, 0.14, 0.2, [1, 2.52, 4.1], 0.97, 0, 0.32);
          noise('pink', 0.12, 'highpass', 2200, 5200, 0.18, 1.0, 0.004, 0, 0.22);
          break;

        case 'zip':
          // Taut rope zipping through air
          noise('pink', 0.28, 'bandpass', 680, 2500, 0.26, 2.6, 0.015, 0, 0.26);
          body(0.24, 'triangle', 220, 440, 0.06, 0.02, 0, 0.2);
          break;

        case 'morph':
          // Eerie ash-to-yokai ignition swell (no buzzy sawtooth)
          noise('brown', 0.36, 'bandpass', 220, 760, 0.32, 1.4, 0.04, 0, 0.35);
          noise('pink', 0.28, 'bandpass', 900, 2400, 0.16, 1.8, 0.05, 0.04, 0.32);
          body(0.32, 'sine', 85, 165, 0.16, 0.04, 0, 0.3);
          break;

        default:
          return false;
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  return {
    init,
    play,
    cues: SFX_CUES,
    get ready() {
      return !!AC;
    },
  };
}

export const SRSFX = createAudioEngine();
globalThis.SRSFX = SRSFX;
