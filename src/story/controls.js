/**
 * Stick Rōnin 3D (v2.0 · Modo Historia) — Controles táctiles de 2 pulgares e Input Buffer.
 *
 * Define la ergonomía oficial acordada en el GDD v2.0:
 *  - Izquierda: Joystick virtual + sigilo contextual
 *  - Derecha: máx. 4 botones principales (Ataque, Guardia/Parry, Esquiva/Mikiri, Salto)
 *  - Contextual: Gancho / Asesinato aéreo (aparece al apuntar a anclaje o enemigo válido)
 *  - Secundarios ligeros: Herramienta Shinobi + Lock-on inteligente
 */
import { STORY_METRICS } from './metrics.js';

export const STORY_TOUCH_LAYOUT = Object.freeze({
  primaryButtons: Object.freeze([
    Object.freeze({ id: 'attack', label: '⚔', name: 'Ataque / Ejecución', role: 'primary' }),
    Object.freeze({ id: 'guard', label: '🛡', name: 'Guardia / Parry', role: 'primary' }),
    Object.freeze({ id: 'dodge', label: '避', name: 'Esquiva / Mikiri', role: 'primary' }),
    Object.freeze({ id: 'jump', label: '跳', name: 'Salto / Acrobacia', role: 'primary' }),
  ]),
  contextualActions: Object.freeze(['hook', 'air_assassinate', 'deathblow']),
  secondaryButtons: Object.freeze([
    Object.freeze({ id: 'tool', label: '手', name: 'Herramienta Shinobi', role: 'secondary' }),
    Object.freeze({ id: 'lockOn', label: '◎', name: 'Fijar objetivo', role: 'secondary' }),
  ]),
});

export function createInputBuffer(defaultWindow = STORY_METRICS.player.inputBuffer) {
  const map = new Map();

  function push(action, now, windowSec = defaultWindow) {
    map.set(action, now + windowSec);
  }

  function has(action, now) {
    const exp = map.get(action);
    return exp !== undefined && now <= exp;
  }

  function consume(action, now) {
    if (!has(action, now)) return false;
    map.delete(action);
    return true;
  }

  function clear() {
    map.clear();
  }

  return { push, has, consume, clear };
}
