---
type: handoff
title: Stick Rōnin 3D — Estado Vivo y Relevo Multi-Agente
description: Punto único de verdad para continuar el trabajo entre sesiones y entre distintos agentes (Gemini/Antigravity, Claude Code, Codex, etc.) sin perder contexto ni duplicar trabajo.
tags: [handoff, multi-agent, roadmap, status, context]
timestamp: 2026-12-08T00:46:00+01:00
---

# Stick Rōnin 3D — Estado Vivo y Relevo Multi-Agente

> **Si eres un agente nuevo o acabas de renovar sesión, LEE ESTE ARCHIVO PRIMERO.**
> Fuente visual interactiva para Daniel: `roadmap.html` (alimentada por `roadmap-data.js`).

---

## ⚠️ REGLA INQUEBRANTABLE (LEER ANTES DE TOCAR NADA)

**PROHIBIDO crear una página o motor paralelo aparte (como un `historia.html` con muñecos de cajas o física rehecha).**
Daniel rechazó rotundamente ese enfoque el 8 dic 2026: **el Modo Historia DEBE construirse DENTRO del motor real de `index.html`** (como un modo más, igual que `TRAIN` / `SIEGE` / `NET`), reutilizando al **100 %** todo lo que ya funciona en el juego:
- Protagonista 3D real (`ZMP`, `models/player.glb`, Dual Quaternion Skinning `ZM_DQS`, 12 articulaciones `J`).
- **Animaciones reales de Daniel** (`BUILTIN` y clips de `editor.html` de la katana y demás armas).
- **Parkour real** (`wallRun`, `attachWall`, `stabWall`, `vault`, `mantle`, saltos sobre cabezas, `dash`, `airDash`).
- **Gancho real** (`hookPoints`, `findHook`, `startHook`, `updateHook`, `hookVault`, cuerda física `sag`/`sagV`, gancho a voladores).
- **Modelos 3D enemigos** (`ZM`, `ZMO`, `models/zombie.glb`, `models/oni.glb`, `models/inkstyle.js`), **estela Sumi-e (`trMat`)**, **postprocesado `SUMIE`**, **gore `SRGore`**, **audio `SRSFX`** y **mapas `MAPJ` de Blender**.

Los módulos en `src/story/` (`engine/story-core.js`) son **solo lógica pura enchufable** (postura, parry, Mikiri, sectores, cámara/trauma) para integrarla **dentro de `index.html`**, nunca para sustituir el motor real.

---

## 1. Foto actual (8 dic 2026 · 00:46)

- **Dirección aprobada:** **v2.0 — Modo Historia** (brawler acrobático vertical estilo Sekiro en mapa semiabierto por distritos, 100 % un jugador, dentro del motor real Three.js 0.172.0 de `index.html`).
- **Modo Arena / Arcade:** **v1.7** (Survivor, Kago, 12 armas, Forja, Árbol, Cacería PvP y Asedio coop) congelada e intacta en `index.html`.
- **Fase activa ahora:** **Fase 0** *(en curso: `f0-1` y `f0-4` hechas; `f0-2` y `f0-3` pendientes de integrar DENTRO de `index.html`)*.
- **Hito A («Callejón de Duelo»):** **`pending`** (0 % implementado aún sobre el motor real de `index.html`).

---

## 2. Qué SÍ está construido y verificado vs Qué NO

### ✅ Construido y verificado
- **GDD, Roadmap y continuidad multi-agente:** [stick-ronin-gdd.md](stick-ronin-gdd.md), [roadmap.md](roadmap.md), `roadmap.html`, `roadmap-data.js`, `CLAUDE.md`, `GEMINI.md`, `AGENTS.md`.
- **Sincronización v1.7 (`f0-1`):** Merge limpio con `origin/dev` (`e5bd3f3`, v1.7), `npm ci`, suite Vitest en verde (**33/33**).
- **Métricas bloqueadas (`f0-4`):** [../stack/level-design.md](../stack/level-design.md), `src/story/metrics.js` y `tools/blender/stickronin_mapas.py` sincronizados con las físicas reales de `index.html` (`gravity=24`, `runSpeed=6.8`, `jumpVy=10.5`, `stepUp=0.62`, `parryWindow=0.24s`, `attackCancelWindow=0.14s`).
- **Librería pura de lógica (`src/story/*` → `engine/story-core.js`, `9.8 KB`):** postura, parry/Mikiri, selector híbrido, trauma de cámara, sectores con histéresis e input buffer, con 8 tests en `tests/unit/story-core.test.js` — **pendiente de conectar a `index.html`**.

### ⬜ NO construido todavía
- **`f0-2` y `f0-3`:** Integrar `<script src="engine/story-core.js">` y un estado/bandera `STORY` dentro de `index.html` (como `TRAIN` / `SIEGE`) que lance el Modo Historia reutilizando al 100 % el protagonista `ZMP`, parkour, gancho, animaciones `BUILTIN` de katana y `SUMIE` reales, sin oleadas ni Kago.
- **Hito A («Callejón de Duelo»):** entero pendiente sobre `index.html` + mapa `MAPJ` real de Blender.
- **Hito B (Distrito Piloto: Azoteas → Entrada del Bosque):** sin iniciar.
- **Hito C (Puente de cuenta + expansión multi-distrito):** sin iniciar.

---

## 3. Siguiente paso exacto al retomar

1. **Leer cómo funcionan `startDojo()` / `TRAIN` y `siegeStart()` / `SIEGE` en `index.html`** para diseñar un modo `STORY` igual de limpio dentro del propio `index.html`.
2. **Cargar `engine/story-core.js` en `index.html`** y crear el botón real de **Modo Historia (Callejón)** en `showTitle()` que llame a `startStory()` dentro de `index.html`:
   - Mismo protagonista `ZMP` con la Katana equipada y **las animaciones reales de Daniel (`BUILTIN` / `editor.html`)**.
   - Mismo parkour (`wallRun`, `stabWall`, `vault`, saltos) y mismo gancho (`findHook`, `updateHook`, `hookVault`) con `SUMIE` y `SRSFX`.
   - Sin oleadas Survivor, sin Kago, sin ranking, cargando primero la escena real (Azoteas o mapa `MAPJ` del Callejón de Duelo) y enchufando encima **Guardia/Parry + Postura + señales `危`/Mikiri + Lock-on** de `SRStory`.
3. Verificar con `npm test` y `npm run test:e2e` (y capturas reales de `index.html` en modo `STORY`) antes de dar por cerrada la Fase 0 o avanzar tareas del Hito A.

---

## 4. Registro de relevos (más reciente arriba)

### 2026-12-08 00:46 · Antigravity (Gemini)
- **Fase:** F0 (corrección de rumbo y limpieza)
- **Construido / corregido:** Se eliminaron `historia.html`, `src/story/alley-runtime.js`, `engine/story-alley.js` y `tests/e2e/verify-story.mjs` tras el rechazo justificado de Daniel (era un prototipo aparte que no reutilizaba el motor real de `index.html`). Se restauró la portada de `index.html` (manteniendo solo el acceso dev a `roadmap.html`), se devolvió Hito A a `pending` y `f0-2` a `pending`, y se dejó grabada la regla obligatoria de construir `STORY` **dentro de `index.html`**.
- **No construido / pendiente:** Integración de `STORY` y `engine/story-core.js` dentro de `index.html` + todo el Hito A.
- **Archivos tocados:** `index.html`, `scripts/build-engine.mjs`, `roadmap-data.js`, `02-DOCS/wiki/gdd/handoff.md`, `AGENTS.md`, `GEMINI.md`, `CLAUDE.md` (y borrados `historia.html`, `src/story/alley-runtime.js`, `engine/story-alley.js`, `tests/e2e/verify-story.mjs`).

### 2026-12-07 23:55 · Antigravity (Gemini)
- **Fase:** PRE (Diseño y Dirección v2.0)
- **Construido:** GDD v2.0, Roadmap por objetivos, web `roadmap.html` + `roadmap-data.js`, protocolo multi-agente y sincronización v1.7 (`f0-1`) + métricas (`f0-4`) + librería pura `engine/story-core.js`.
