/**
 * Stick Rōnin 3D · Presupuesto dinámico de desmembrado, rigidbodies y rendimiento móvil (SRGore)
 *
 * Objetivo: rendimiento primero en Android y PC, sin sacrificar el desmembrado «a placer»
 * cuando hay pocos enemigos:
 *  - Pocos zombis: ragdolls Verlet completos + re-corte libre de ragdolls y trozos caídos.
 *  - Horda media: transición progresiva a trozos cinemáticos ligeros, menos iteraciones del solver
 *    y menor presupuesto de partículas.
 *  - Horda grande: modo `fast_ash` — los trozos se disuelven en ceniza EN EL AIRE antes de tocar
 *    el suelo (sin raycasts de suelo, sin rebotes contra paredes, sin ocupar slots de armature 3D).
 *  - Horda extrema (p. ej. 150–300 zombis o FPS bajos en móvil modesto): modo `instant_ash` —
 *    cero rigidbodies y cero cadáveres; ráfaga instantánea de ceniza + charco de sangre barato.
 *
 * Se adapta automáticamente al hardware del terminal (RAM, núcleos, móvil vs escritorio)
 * y al tiempo real por fotograma (EMA de `rdt`).
 */

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a, b, t) => a + (b - a) * t;

export const TIER_PROFILES = {
  0: {
    name: 'low',
    hordeStart: 8,
    hordeFull: 65,
    maxRagsBase: 6,
    maxCorpsesBase: 14,
    ragBornBase: 1,
  },
  1: {
    name: 'mid',
    hordeStart: 14,
    hordeFull: 100,
    maxRagsBase: 10,
    maxCorpsesBase: 24,
    ragBornBase: 2,
  },
  2: {
    name: 'high',
    hordeStart: 22,
    hordeFull: 160,
    maxRagsBase: 16,
    maxCorpsesBase: 36,
    ragBornBase: 3,
  },
};

export function detectTier(info = {}) {
  const isMobile = !!info.isMobile;
  const mem = Number(info.deviceMemory);
  const cores = Number(info.hardwareConcurrency);
  const lowMem = Number.isFinite(mem) && mem > 0 && mem <= 4;
  const lowCores = Number.isFinite(cores) && cores > 0 && cores <= 4;

  if (isMobile) {
    if (lowMem || lowCores) return 0;
    return 1;
  }
  if (lowMem && lowCores) return 0;
  if (lowMem || lowCores) return 1;
  return 2;
}

export function createBudget(opts = {}) {
  const baseTier = opts.tier != null ? clamp(opts.tier | 0, 0, 2) : detectTier(opts);
  let emaMs = 16.6;

  // Objeto reutilizable en sitio (0 asignaciones por fotograma)
  const current = {
    tier: baseTier,
    effTier: baseTier,
    tierName: TIER_PROFILES[baseTier].name,
    emaMs,
    liveCount: 0,
    pressure: 0,
    hordeP: 0,
    fpsP: 0,
    mode: 'ragdoll', // 'ragdoll' | 'kinematic' | 'fast_ash' | 'instant_ash'
    maxRags: TIER_PROFILES[baseTier].maxRagsBase,
    ragBornPerTick: TIER_PROFILES[baseTier].ragBornBase,
    ragSolverIters: 3,
    ragCollideGroundOnly: false,
    maxCorpses: TIER_PROFILES[baseTier].maxCorpsesBase,
    maxChunksPerCorpse: 6,
    maxCutsPerHit: 6,
    allowRecut: true,
    skipGroundBounce: false,
    ashStart: 4.5,
    ashEnd: 5.8,
    convertAshStart: 0.75,
    convertAshEnd: 1.3,
    corpseUseModel: true,
    bloodParticlesScale: 1,
    ragBleedEnabled: true,
    lodScale: 1,
  };

  function recordFrame(rdt) {
    if (!Number.isFinite(rdt) || rdt <= 0) return emaMs;
    const ms = clamp(rdt * 1000, 4, 80);
    emaMs = emaMs * 0.92 + ms * 0.08;
    current.emaMs = emaMs;
    return emaMs;
  }

  function update(liveCount = 0, quality = 2, _ragCount = 0, _corpseCount = 0, zmUsed = 0) {
    const q = clamp(quality == null ? 2 : quality | 0, 0, 2);
    const effTier = q === 0 ? 0 : Math.min(baseTier, q);
    const prof = TIER_PROFILES[effTier];
    const alive = Math.max(0, liveCount | 0);
    const zmN = Math.max(0, zmUsed | 0);

    const hordeP = clamp((alive - prof.hordeStart) / Math.max(1, prof.hordeFull - prof.hordeStart), 0, 1);
    const fpsP = clamp((emaMs - 18) / 14, 0, 1);
    const zmP = zmN > 92 ? clamp((zmN - 92) / 24, 0, 1) : 0;
    const qFloor = q === 0 ? 0.45 : 0;
    const pressure = clamp(Math.max(hordeP, fpsP * 0.9, zmP * 0.85, qFloor), 0, 1);

    let mode = 'ragdoll';
    if (pressure >= 0.92 || alive >= Math.round(prof.hordeFull * 1.15)) {
      mode = 'instant_ash';
    } else if (pressure >= 0.62) {
      mode = 'fast_ash';
    } else if (pressure >= 0.28) {
      mode = 'kinematic';
    }

    const maxRags =
      mode === 'instant_ash' || mode === 'fast_ash'
        ? 0
        : Math.max(1, Math.round(prof.maxRagsBase * (1 - pressure * 0.85)));

    const ragBornPerTick =
      maxRags === 0 ? 0 : Math.max(1, Math.round(prof.ragBornBase * (1 - pressure * 0.7)));

    const ragSolverIters = pressure >= 0.55 ? 1 : pressure >= 0.28 ? 2 : 3;
    const ragCollideGroundOnly = pressure >= 0.52;

    const maxCorpses =
      mode === 'instant_ash'
        ? 0
        : Math.max(3, Math.round(prof.maxCorpsesBase * (1 - pressure * 0.8)));

    const maxChunksPerCorpse =
      mode === 'instant_ash' ? 0 : pressure >= 0.62 ? 2 : pressure >= 0.3 ? 3 : 6;

    const maxCutsPerHit = pressure >= 0.62 ? 1 : pressure >= 0.3 ? 3 : 6;
    const allowRecut = pressure < 0.55 && mode !== 'instant_ash';
    const skipGroundBounce = mode === 'fast_ash' || mode === 'instant_ash';

    let ashStart = 0;
    let ashEnd = 0;
    let convertAshStart = 0;
    let convertAshEnd = 0;

    if (mode === 'ragdoll') {
      const t = clamp(pressure / 0.28, 0, 1);
      ashStart = lerp(4.5, 2.2, t);
      ashEnd = lerp(5.8, 3.2, t);
      convertAshStart = 0.75;
      convertAshEnd = 1.3;
    } else if (mode === 'kinematic') {
      const t = clamp((pressure - 0.28) / 0.34, 0, 1);
      ashStart = lerp(1.6, 0.55, t);
      ashEnd = lerp(2.4, 1.05, t);
      convertAshStart = lerp(0.75, 0.45, t);
      convertAshEnd = lerp(1.3, 0.9, t);
    } else if (mode === 'fast_ash') {
      // Desaparecen en el aire ANTES de tocar el suelo (ahorra colisiones, rebotes y charcos)
      const t = clamp((pressure - 0.62) / 0.3, 0, 1);
      ashStart = lerp(0.24, 0.1, t);
      ashEnd = lerp(0.5, 0.26, t);
      convertAshStart = ashStart;
      convertAshEnd = ashEnd;
    }

    const corpseUseModel = pressure < 0.58 && zmN < 95 && mode !== 'instant_ash';
    const bloodParticlesScale = mode === 'instant_ash' ? 0 : clamp(1 - pressure * 1.15, 0, 1);
    const ragBleedEnabled = pressure < 0.35;
    const lodScale = clamp((q === 0 ? 0.55 : 1) * (1 - pressure * 0.52), 0.35, 1);

    current.tier = baseTier;
    current.effTier = effTier;
    current.tierName = prof.name;
    current.emaMs = emaMs;
    current.liveCount = alive;
    current.pressure = pressure;
    current.hordeP = hordeP;
    current.fpsP = fpsP;
    current.mode = mode;
    current.maxRags = maxRags;
    current.ragBornPerTick = ragBornPerTick;
    current.ragSolverIters = ragSolverIters;
    current.ragCollideGroundOnly = ragCollideGroundOnly;
    current.maxCorpses = maxCorpses;
    current.maxChunksPerCorpse = maxChunksPerCorpse;
    current.maxCutsPerHit = maxCutsPerHit;
    current.allowRecut = allowRecut;
    current.skipGroundBounce = skipGroundBounce;
    current.ashStart = ashStart;
    current.ashEnd = ashEnd;
    current.convertAshStart = convertAshStart;
    current.convertAshEnd = convertAshEnd;
    current.corpseUseModel = corpseUseModel;
    current.bloodParticlesScale = bloodParticlesScale;
    current.ragBleedEnabled = ragBleedEnabled;
    current.lodScale = lodScale;

    return current;
  }

  function resetFps(ms = 16.6) {
    emaMs = clamp(Number(ms) || 16.6, 4, 80);
    current.emaMs = emaMs;
  }

  return {
    get tier() {
      return baseTier;
    },
    get emaMs() {
      return emaMs;
    },
    current,
    recordFrame,
    resetFps,
    update,
  };
}

export const SRGore = {
  TIER_PROFILES,
  detectTier,
  createBudget,
};

globalThis.SRGore = SRGore;
