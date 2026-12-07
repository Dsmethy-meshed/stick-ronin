/**
 * Stick Rōnin 3D (v2.0 · Modo Historia) — Selector contextual del Gancho Híbrido y Asesinato Aéreo.
 *
 * Unifica en un solo objetivo contextual (cero botón extra en Android):
 *  1) Asesinato aéreo desde tejados/altura (`air_assassinate`)
 *  2) Gancho ofensivo hacia enemigos lejanos o voladores (`combat_hook`)
 *  3) Gancho de exploración a anclajes de tejados/ramas (`anchor`)
 */
import { STORY_METRICS } from './metrics.js';

const H = STORY_METRICS.hook;

export function findHybridTarget(player, anchors = [], enemies = [], losClear = null) {
  const fx = Math.sin(player.yaw || 0);
  const fz = Math.cos(player.yaw || 0);
  const eye = [player.x, player.y + STORY_METRICS.player.eyeHeight, player.z];
  const canSee = (a, b) => (typeof losClear === 'function' ? losClear(a, b) : true);

  // 1. Prioridad máxima: Asesinato aéreo sobre enemigo debajo del jugador
  let bestAir = null;
  for (const e of enemies) {
    if (!e || !e.alive) continue;
    const dy = player.y - e.y;
    if (dy < H.airAssassinateMinDy) continue;
    const dx = e.x - player.x;
    const dz = e.z - player.z;
    const dh = Math.hypot(dx, dz);
    if (dh > H.airAssassinateMaxHoriz) continue;
    if (e.alerted && !e.deathblowReady) continue;
    if (!canSee(eye, [e.x, e.y + 1.2, e.z])) continue;
    const score = dh;
    if (!bestAir || score < bestAir.score) {
      bestAir = {
        type: 'air_assassinate',
        target: e,
        pos: [e.x, e.y + 1.4, e.z],
        score,
      };
    }
  }
  if (bestAir) return bestAir;

  // 2. Candidatos de anclaje de escenario y gancho ofensivo
  let best = null;

  for (const a of anchors) {
    const dy = a.y - player.y;
    if (dy < H.minDy || dy > H.maxDy) continue;
    const dx = a.x - player.x;
    const dz = a.z - player.z;
    const d = Math.hypot(dx, dz);
    if (d < H.minDist || d > H.maxDist) continue;
    const dot = (dx * fx + dz * fz) / d;
    if (dot < H.minForwardDot) continue;
    const aimPt = [a.ax ?? a.x, (a.ay ?? a.y) + 0.8, a.az ?? a.z];
    if (!canSee(eye, aimPt)) continue;
    const score = d * 0.45 + (1 - dot) * 7 + Math.abs(dy - 4.5) * 0.2;
    if (!best || score < best.score) {
      best = {
        type: 'anchor',
        target: a,
        pos: [a.x, a.y, a.z],
        score,
      };
    }
  }

  for (const e of enemies) {
    if (!e || !e.alive) continue;
    const dx = e.x - player.x;
    const dz = e.z - player.z;
    const dy = e.y - player.y;
    const d = Math.hypot(dx, dz);
    if (d < H.combatMinDist || d > H.combatMaxDist) continue;
    if (dy < -4 || dy > 12) continue;
    const dot = (dx * fx + dz * fz) / d;
    if (dot < (e.flying ? -0.1 : 0.35)) continue;
    if (!canSee(eye, [e.x, e.y + 1.1, e.z])) continue;
    // Ligera prioridad a enemigos voladores o con postura rota
    const bonus = (e.flying ? -2.5 : 0) + (e.deathblowReady ? -3.0 : 0);
    const score = d * 0.42 + (1 - dot) * 6.5 + bonus;
    if (!best || score < best.score) {
      best = {
        type: 'combat_hook',
        target: e,
        pos: [e.x, e.y + 1.1, e.z],
        score,
      };
    }
  }

  return best;
}
