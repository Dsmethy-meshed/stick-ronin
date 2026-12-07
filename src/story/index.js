/**
 * Stick Rōnin 3D (v2.0 · Modo Historia) — Punto de entrada del núcleo modular (`window.SRStory`).
 */
import { STORY_METRICS } from './metrics.js';
import {
  createCombatant,
  pressGuard,
  releaseGuard,
  pressDodge,
  isParryActive,
  isMikiriActive,
  canCancelAttack,
  isDeathblowReady,
  addPosture,
  stepCombatant,
  resolveIncomingAttack,
  executeDeathblow,
} from './posture.js';
import { findHybridTarget } from './hook.js';
import { selectLockTarget, shouldBreakLock, createCameraJuice } from './camera.js';
import { createSectorManager } from './sectors.js';
import { STORY_TOUCH_LAYOUT, createInputBuffer } from './controls.js';

export const SRStory = Object.freeze({
  METRICS: STORY_METRICS,
  TOUCH_LAYOUT: STORY_TOUCH_LAYOUT,
  createCombatant,
  pressGuard,
  releaseGuard,
  pressDodge,
  isParryActive,
  isMikiriActive,
  canCancelAttack,
  isDeathblowReady,
  addPosture,
  stepCombatant,
  resolveIncomingAttack,
  executeDeathblow,
  findHybridTarget,
  selectLockTarget,
  shouldBreakLock,
  createCameraJuice,
  createSectorManager,
  createInputBuffer,
});

if (typeof window !== 'undefined') {
  window.SRStory = SRStory;
}

export default SRStory;
