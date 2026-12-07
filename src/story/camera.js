/**
 * Stick Rōnin 3D (v2.0 · Modo Historia) — Lock-on inteligente y Camera Juice Sumi-e.
 *
 * Implementa las reglas de `game-feel` y `juice-principles`:
 *  - Trauma cuadrático (`trauma² * strength`) con senos desfasados (sin zumbido aleatorio)
 *  - Decaimiento en tiempo real (`realDt`) para no congelar la cámara descentrada en hit-stop
 *  - Hit-stop solapado seguro (nunca restaura antes del impacto más reciente)
 *  - Opciones de accesibilidad: shakeStrength (0..1), reduceFlash, reduceMotion
 */
import { STORY_METRICS } from './metrics.js';

const C = STORY_METRICS.combat;
const F = STORY_METRICS.feel;

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function selectLockTarget(player, enemies = [], currentId = null, switchDir = 0) {
  const fx = Math.sin(player.yaw || 0);
  const fz = Math.cos(player.yaw || 0);
  const rx = fz;
  const rz = -fx;

  const valid = [];
  for (const e of enemies) {
    if (!e || !e.alive) continue;
    const dx = e.x - player.x;
    const dz = e.z - player.z;
    const d = Math.hypot(dx, dz);
    if (d > C.lockOnRange || d < 0.01) continue;
    const dot = (dx * fx + dz * fz) / d;
    const side = (dx * rx + dz * rz) / d;
    valid.push({ e, d, dot, side });
  }
  if (!valid.length) return null;

  if (currentId && switchDir !== 0) {
    const others = valid.filter((v) => v.e.id !== currentId && (switchDir > 0 ? v.side >= -0.05 : v.side <= 0.05));
    if (others.length) {
      others.sort((a, b) => a.d - b.d);
      return others[0].e;
    }
  }

  valid.sort((a, b) => (a.d * 0.55 - a.dot * 4.5) - (b.d * 0.55 - b.dot * 4.5));
  return valid[0].e;
}

export function shouldBreakLock(player, target) {
  if (!target || !target.alive) return true;
  const d = Math.hypot(target.x - player.x, target.z - player.z);
  return d > C.lockOnBreakRange;
}

export function createCameraJuice(opts = {}) {
  const s = {
    trauma: 0,
    hitStop: 0,
    negativeFlash: 0,
    audioDuck: 0,
    t: 0,
    shakeStrength: opts.shakeStrength ?? 1.0,
    reduceFlash: Boolean(opts.reduceFlash),
    reduceMotion: Boolean(opts.reduceMotion),
    offsetX: 0,
    offsetY: 0,
    roll: 0,
  };

  function trigger(tierName) {
    const cfg = F[tierName];
    if (!cfg) return;
    s.trauma = clamp(s.trauma + cfg.trauma, 0, 1);
    if (cfg.hitStop > s.hitStop) s.hitStop = cfg.hitStop;
    if (!s.reduceFlash && cfg.negativeFlash > s.negativeFlash) {
      s.negativeFlash = cfg.negativeFlash;
    }
    if (cfg.audioDuck > s.audioDuck) s.audioDuck = cfg.audioDuck;
  }

  function setAccessibility({ shakeStrength, reduceFlash, reduceMotion } = {}) {
    if (typeof shakeStrength === 'number') s.shakeStrength = clamp(shakeStrength, 0, 1);
    if (typeof reduceFlash === 'boolean') {
      s.reduceFlash = reduceFlash;
      if (reduceFlash) s.negativeFlash = 0;
    }
    if (typeof reduceMotion === 'boolean') s.reduceMotion = reduceMotion;
  }

  function step(realDt) {
    const dt = Math.max(0, Math.min(0.05, realDt));
    const frozen = s.hitStop > 0;
    if (s.hitStop > 0) s.hitStop = Math.max(0, s.hitStop - dt);
    if (s.negativeFlash > 0) s.negativeFlash = Math.max(0, s.negativeFlash - dt);
    if (s.audioDuck > 0) s.audioDuck = Math.max(0, s.audioDuck - dt);

    if (s.trauma > 0) {
      s.trauma = Math.max(0, s.trauma - F.cameraTraumaDecay * dt);
      s.t += dt * 32;
      const mult = s.reduceMotion ? 0.25 : 1.0;
      const mag = s.trauma * s.trauma * s.shakeStrength * mult;
      if (mag > 0) {
        s.offsetX = F.cameraMaxOffset * mag * Math.sin(s.t * 1.7);
        s.offsetY = F.cameraMaxOffset * 0.7 * mag * Math.sin(s.t * 2.3);
        s.roll = F.cameraMaxRoll * mag * Math.sin(s.t * 1.1);
      } else {
        s.offsetX = 0;
        s.offsetY = 0;
        s.roll = 0;
      }
    } else {
      s.offsetX = 0;
      s.offsetY = 0;
      s.roll = 0;
    }

    return {
      simDt: frozen ? 0 : dt,
      frozen,
      offsetX: s.offsetX,
      offsetY: s.offsetY,
      roll: s.roll,
      negativeFlash: s.negativeFlash > 0,
      audioDuckGain: s.audioDuck > 0 ? 0.28 : 1.0,
    };
  }

  return { state: s, trigger, step, setAccessibility };
}
