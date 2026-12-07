/**
 * Stick Rōnin 3D (v2.0 · Modo Historia) — Métricas físicas y de combate bloqueadas.
 *
 * Única fuente de verdad compartida entre:
 *  - Motor del Modo Historia (`src/story/*`)
 *  - Físicas 3D (`src/engine/physics.js`)
 *  - Addon de mapas en Blender (`tools/blender/stickronin_mapas.py`)
 *  - Guía de diseño de niveles (`02-DOCS/wiki/stack/level-design.md`)
 *
 * Si cambias cualquier métrica física aquí, actualiza también `stickronin_mapas.py`
 * y `02-DOCS/wiki/stack/level-design.md`.
 */

export const STORY_METRICS = Object.freeze({
  version: '2.0-f0',

  // Simulación base (alineada con SRPhysics e index.html)
  sim: Object.freeze({
    dt: 1 / 60,
    gravity: 24.0,
    maxFallSpeed: 30.0,
  }),

  // Cuerpo y locomoción del Rōnin
  player: Object.freeze({
    radius: 0.28,
    height: 1.80,
    eyeHeight: 1.60,
    stepUpHeight: 0.62,       // Igual a SRPhysics STEP_UP_MARKED
    runSpeed: 6.8,            // Igual a VEL en stickronin_mapas.py
    stealthSpeed: 3.0,        // Velocidad agachado/sigilo en tejados
    dashSpeed: 13.0,          // Esquiva / paso Mikiri
    dashDuration: 0.20,
    dashCooldown: 0.45,
    jumpVy: 10.5,             // Igual a SALTO en stickronin_mapas.py
    jumpFloatDuration: 0.95,
    jumpFloatGravScale: 0.16,
    coyoteTime: 0.12,         // Generoso en táctil Android
    jumpBuffer: 0.13,
    inputBuffer: 0.14,
  }),

  // Gancho híbrido (exploración por tejados + gancho ofensivo en combate)
  hook: Object.freeze({
    // Anclajes de escenario (tejados, ramas, faroles)
    minLedgeHeight: 2.0,
    minDy: 1.3,
    maxDy: 13.0,
    minDist: 1.2,
    maxDist: 14.0,
    minForwardDot: 0.15,
    pullSpeed: 26.0,
    throwDuration: 0.14,
    // Gancho ofensivo a enemigos lejanos o voladores
    combatMinDist: 2.4,
    combatMaxDist: 16.0,
    combatPullSpeed: 28.0,
    // Asesinato aéreo desde tejados
    airAssassinateMinDy: 2.2,
    airAssassinateMaxHoriz: 5.5,
  }),

  // Métricas espaciales para blockout en Blender (level-design)
  level: Object.freeze({
    minRoofWidth: 2.6,        // Espacio mínimo de duelo en tejado
    minAlleyWidth: 4.0,       // Anchura mínima de callejón para cámara 3D móvil
    storyHeight1F: 3.8,       // 1 planta (salto + pared o gancho)
    storyHeight2F: 7.4,       // 2 plantas (ideal para gancho y asesinato aéreo)
    altarSpacingMinSec: 120,  // 2 min entre altares
    altarSpacingMaxSec: 240,  // 4 min entre altares
    sectorActiveRadius: 42.0, // Radio de sector activo (render + IA completa)
    sectorLodRadius: 72.0,    // Radio de sector en LOD visual ligero
    sectorHysteresis: 5.0,    // Margen anti-parpadeo al cruzar frontera
  }),

  // Combate estilo Sekiro calibrado para móvil táctil ("duro pero generoso")
  combat: Object.freeze({
    parryWindow: 0.24,        // 240 ms (rango objetivo GDD: 220–250 ms)
    attackCancelWindow: 0.14, // Primeros 140 ms del ataque cancelables a Parry/Esquiva
    mikiriWindow: 0.28,       // Ventana generosa para Mikiri ante estocada 危
    perilousTelegraph: 0.55,  // Aviso claro kanji rojo 危 antes del impacto
    lockOnRange: 18.0,
    lockOnBreakRange: 24.0,
    playerMaxHp: 100,
    playerMaxPosture: 100,
    postureRegenDelay: 1.8,
    postureRegenIdle: 14.0,
    postureRegenGuard: 28.0,  // Cubrirse acelera recuperación de postura (como Sekiro)
    deathblowWindow: 2.6,     // Tiempo para pulsar Ejecución tras romper postura
    airComboHangVy: 1.4,      // Micro-suspensión al conectar golpe aéreo
  }),

  // 4 niveles de Game Feel ("que los golpes duelan")
  feel: Object.freeze({
    block: Object.freeze({
      hitStop: 0.015,
      trauma: 0.16,
      negativeFlash: 0,
      audioDuck: 0,
    }),
    parry: Object.freeze({
      hitStop: 0.050,
      trauma: 0.42,
      negativeFlash: 0.02,
      audioDuck: 0.12,
    }),
    hit: Object.freeze({
      hitStop: 0.038,
      trauma: 0.32,
      negativeFlash: 0,
      audioDuck: 0,
    }),
    deathblow: Object.freeze({
      hitStop: 0.130,
      trauma: 0.90,
      negativeFlash: 0.045,
      audioDuck: 0.45,
    }),
    cameraTraumaDecay: 1.8,
    cameraMaxOffset: 0.28,
    cameraMaxRoll: 0.045,
  }),
});
