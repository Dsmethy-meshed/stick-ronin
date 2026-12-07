---
type: handoff
title: Stick Rōnin 3D — Estado Vivo y Relevo Multi-Agente
description: Punto único de verdad para continuar el trabajo entre sesiones y entre distintos agentes (Gemini/Antigravity, Claude Code, Codex, etc.) sin perder contexto ni duplicar trabajo.
tags: [handoff, multi-agent, roadmap, status, context]
timestamp: 2026-12-08T00:24:00+01:00
---

# Stick Rōnin 3D — Estado Vivo y Relevo Multi-Agente

> **Si eres un agente nuevo o acabas de renovar sesión, LEE ESTE ARCHIVO PRIMERO.**
> Fuente visual interactiva para Daniel: `roadmap.html` (alimentada por `roadmap-data.js`).

---

## 1. Foto actual (8 dic 2026 · 00:24)

- **Dirección aprobada:** **v2.0 — Modo Historia** (brawler acrobático vertical estilo Sekiro en un mapa único semiabierto por distritos conectados, 100 % un jugador, Three.js 0.172.0 Web).
- **Modo Arena / Arcade:** **v1.7** (Survivor, Kago, 12 armas, Forja, Árbol, Cacería PvP y Asedio coop) **congelada e intacta** en `index.html`.
- **Fase completada:** **Fase 0 · Base Modular y Congelación de Arena** ✅ *(100 % hecha y verificada)*.
- **Fase activa ahora:** **Hito A · «Callejón de Duelo»** *(primer prototipo jugable ya funcionando a 60 FPS en móvil simulado; falta pulido de Game Feel/modelos/editor y la prueba real de Daniel en Android)*.

---

## 2. Qué SÍ está construido y verificado vs Qué NO

### ✅ Construido y verificado
- **Sincronización v1.7 (`f0-1`):** Merge limpio de `origin/dev` (`e5bd3f3`, v1.7), `npm ci` y suite base de Vitest pasando (25/25).
- **Métricas bloqueadas (`f0-4`):** [../stack/level-design.md](../stack/level-design.md), `src/story/metrics.js` y `tools/blender/stickronin_mapas.py` sincronizados (`gravity=24`, `runSpeed=6.8`, `jumpVy=10.5`, `stepUp=0.62`, `parryWindow=0.24s`, `attackCancelWindow=0.14s`, `minRoofWidth=2.6m`, `minAlleyWidth=4.0m`).
- **Núcleo modular del Modo Historia (`f0-3`):** `src/story/{metrics,posture,hook,camera,sectors,controls,index}.js` compilado con `npm run build:engine` en `engine/story-core.js` (`9.8 KB`), cubierto por 8 tests unitarios nuevos (`tests/unit/story-core.test.js`, total **33/33 verdes**).
- **Selector de modo limpio (`f0-2`):** Botón **⚔ MODO HISTORIA · CALLEJÓN (v2.0)** en la portada de `index.html` apuntando a `historia.html` aislada (sin contaminar variables ni código de la Arena v1.7), más enlace a `roadmap.html` en entorno `dev`.
- **Prototipo jugable del Hito A («Callejón de Duelo»):** `historia.html` + `src/story/alley-runtime.js` → `engine/story-alley.js` (`33.0 KB`):
  - Escenario Sumi-e de 2 alturas (`3.8 m` y `7.4 m`) con Torii bermellón guía, escalones `≤ 0.62 m` y 8 anclajes de gancho con manteo limpio en bordes de tejado.
  - 3 rivales reales: **Soldado Ashigaru** (callejón), **Vigía de Tejado** (`y=3.8 m`, gancho ofensivo / asesinato aéreo) y **Maestro Samurái** (patio Torii, **2 sellos rojos / 2 fases**, ataques parreables + estocada `危` + barrido `危`).
  - Game Feel Sumi-e: estela de pincelada en la katana (tinta / bermellón), remate aéreo en picado (*plunge slam*) con onda de choque, chispas direccionales, flash negativo Sumi-e, sellos *hanko*, aviso doble en `危` y *audio ducking* real conectado a `SRSFX`.
  - Controles táctiles 2 pulgares (4 botones derechos + joystick + `影 Sigilo` sobre el joystick + contextual `⛓ Gancho / 斬 Ejecutar` + `◎ Fijar` + `手 Shuriken` + menú único `☰`) y controles PC completos.
  - Verificado en Chrome real (`node tests/e2e/verify-story.mjs` y `npm run test:e2e`): **0 errores**, **60 FPS** en móvil `412×915` con `CPUThrottlingRate: 4`, y regresión completa de Arena v1.7 + editores en verde.
- **Documentación viva y Web:** [stick-ronin-gdd.md](stick-ronin-gdd.md), [roadmap.md](roadmap.md), `roadmap.html`, `roadmap-data.js`, `CLAUDE.md`, `GEMINI.md`, `AGENTS.md`.

### ⬜ NO construido / pendiente todavía
- **Cierre técnico de Hito A (`ha-5`):** Integración de modelos 3D reales (`ZMP`/`ZM` o piezas arquitectónicas refinadas en Blender vía MCP) en `historia.html`, y exposición de las nuevas animaciones de parry/Mikiri/ejecución en `editor.html`.
- **Puerta Go/No-Go (`ha-6`):** Prueba real de Daniel en su Android (desde `dev`) para validar sensaciones de parry, peso y gancho antes de iniciar el Hito B.
- **Hito B (Distrito Piloto: Azoteas → Entrada del Bosque):** Sin iniciar (bloqueado por Gate de Hito A).
- **Hito C (Puente de cuenta + expansión multi-distrito):** Sin iniciar.

---

## 3. Siguiente paso exacto al retomar

1. **Recoger el feedback real de Daniel en Android** sobre `historia.html` (desde `dev`): tacto de los 4 botones, lectura de `危`/destello blanco, peso del parry/ejecución y fluidez del gancho/picado.
2. **Cerrar el pulido visual/animación de Hito A:**
   - Integrar modelos 3D (`models/zmodel.js`) o arquitectura Sumi-e exportada desde Blender MCP en `historia.html` manteniendo `≥45–60 fps` en Android.
   - Exponer las animaciones clave de duelo/parry/ejecución en `editor.html` (regla obligatoria del proyecto).
3. **Solo cuando Daniel apruebe el Gate de Hito A**, iniciar el blockout del **Hito B (Distrito Piloto: Azoteas → Entrada del Bosque)** en Blender (`tools/blender/stickronin_mapas.py`).

---

## 4. Protocolo obligatorio para todos los agentes

1. **Al entrar a una sesión:** leer `02-DOCS/wiki/gdd/handoff.md` → `roadmap-data.js` → `02-DOCS/wiki/gdd/stick-ronin-gdd.md` → `02-DOCS/wiki/gdd/roadmap.md` → `CLAUDE.md`.
2. **Respetar `Not Now`:** sin multijugador en Historia, sin Kago/Forja RNG en Historia, sin diálogos largos, sin abrir otros distritos antes de validar Hito A y Hito B, sin migrar a Godot.
3. **Comandos útiles en este repo:**
   - Compilar módulos: `npm run build:engine`
   - Tests unitarios: `npm test`
   - Verificación E2E Modo Historia + Roadmap: `node tests/e2e/verify-story.mjs`
   - Regresión E2E Arena + editores: `npm run test:e2e`
   *(Nota entorno Windows: el sandbox de terminal no monta `F:`, ejecutar comandos sobre `f:\STICKRONIN` fuera del sandbox si falla `InitializeDefaultDrives`.)*
4. **Al cerrar cada bloque (obligatorio):** actualizar `roadmap-data.js` + `02-DOCS/wiki/gdd/handoff.md` con honestidad (no marcar `done` lo que no esté verificado).

---

## 5. Registro de relevos (más reciente arriba)

### 2026-12-08 00:24 · Antigravity (Gemini)
- **Fase:** F0 (completada) → Hito A (en curso, prototipo jugable subido a `dev`)
- **Construido:** Merge limpio con `origin/dev` (v1.7), bloqueo de métricas físicas (`src/story/metrics.js`, `level-design.md`, `stickronin_mapas.py`), núcleo modular `engine/story-core.js` con 8 tests nuevos (33/33 verdes), selector de modo en `index.html`, prototipo jugable completo del Callejón de Duelo (`historia.html` + `engine/story-alley.js`) con estela Sumi-e, remate en picado con onda, manteo en tejados, *audio ducking* real en `SRSFX` y verificación en Playwright (0 errores, 60 FPS en 412×915 CPU ×4 + regresión completa de Arena y editores en verde). Subido a rama `dev`.
- **No construido / pendiente:** Integrar modelos 3D (`ZMP`/`ZM` o piezas Blender MCP) en `historia.html`, exponer clips de parry/ejecución en `editor.html` y pasar la validación en el Android real de Daniel (`ha-6`).
- **Archivos tocados:** `src/story/*`, `engine/story-core.js`, `engine/story-alley.js`, `historia.html`, `index.html`, `scripts/build-engine.mjs`, `tools/blender/stickronin_mapas.py`, `02-DOCS/wiki/stack/level-design.md`, `tests/unit/story-core.test.js`, `tests/e2e/verify-story.mjs`, `roadmap-data.js`, `02-DOCS/wiki/gdd/handoff.md`, `CLAUDE.md`, `GEMINI.md`, `02-DOCS/wiki/index.md`.

### 2026-12-07 23:55 · Antigravity (Gemini)
- **Fase:** PRE (Diseño y Dirección v2.0)
- **Construido:** GDD v2.0, Roadmap por objetivos, Web interactiva del roadmap (`roadmap.html` + `roadmap-data.js`), este `handoff.md` y sincronización de `CLAUDE.md`, `GEMINI.md`, `AGENTS.md` e `index.md`.
- **No construido / pendiente:** Cero cambios de código del juego.
- **Archivos tocados:** `02-DOCS/wiki/gdd/stick-ronin-gdd.md`, `02-DOCS/wiki/gdd/roadmap.md`, `02-DOCS/wiki/gdd/handoff.md`, `roadmap.html`, `roadmap-data.js`, `CLAUDE.md`, `GEMINI.md`, `AGENTS.md`, `02-DOCS/wiki/index.md`.
