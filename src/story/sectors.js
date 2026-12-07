/**
 * Stick Rōnin 3D (v2.0 · Modo Historia) — Gestor de Sectores, Culling y LOD para mapa semiabierto.
 *
 * Mantiene el presupuesto móvil (≥45–60 fps en Android) activando solo los sectores
 * cercanos al jugador, pasando los intermedios a LOD visual y ocultando los lejanos,
 * con histéresis para evitar parpadeos al cruzar fronteras (p. ej. Azoteas ↔ Bosque).
 */
import { STORY_METRICS } from './metrics.js';

const L = STORY_METRICS.level;

function distToBoundsXZ(px, pz, b) {
  const dx = px < b.x0 ? b.x0 - px : px > b.x1 ? px - b.x1 : 0;
  const dz = pz < b.z0 ? b.z0 - pz : pz > b.z1 ? pz - b.z1 : 0;
  return Math.hypot(dx, dz);
}

export function createSectorManager(sectors = [], opts = {}) {
  const activeR = opts.activeRadius ?? L.sectorActiveRadius;
  const lodR = opts.lodRadius ?? L.sectorLodRadius;
  const hyst = opts.hysteresis ?? L.sectorHysteresis;

  const states = new Map();
  for (const sec of sectors) {
    states.set(sec.id, 'culled');
  }

  function update(px, pz) {
    const active = [];
    const lod = [];
    const culled = [];
    const changed = [];

    for (const sec of sectors) {
      const prev = states.get(sec.id) || 'culled';
      const d = distToBoundsXZ(px, pz, sec.bounds);
      let next = prev;

      if (prev === 'active') {
        if (d > lodR + hyst) next = 'culled';
        else if (d > activeR + hyst) next = 'lod';
      } else if (prev === 'lod') {
        if (d <= activeR) next = 'active';
        else if (d > lodR + hyst) next = 'culled';
      } else {
        if (d <= activeR) next = 'active';
        else if (d <= lodR) next = 'lod';
      }

      if (next !== prev) {
        states.set(sec.id, next);
        changed.push({ id: sec.id, from: prev, to: next });
      }
      if (next === 'active') active.push(sec.id);
      else if (next === 'lod') lod.push(sec.id);
      else culled.push(sec.id);
    }

    return { active, lod, culled, changed };
  }

  function getState(id) {
    return states.get(id) || 'culled';
  }

  return { update, getState, sectors };
}
