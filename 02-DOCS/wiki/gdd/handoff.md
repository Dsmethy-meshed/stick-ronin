---
type: handoff
title: Stick Rōnin 3D — Estado Vivo y Relevo Multi-Agente
description: Punto único de verdad para continuar el trabajo entre sesiones y entre distintos agentes (Gemini/Antigravity, Claude Code, Codex, etc.) sin perder contexto ni duplicar trabajo.
tags: [handoff, multi-agent, roadmap, status, context]
timestamp: 2026-12-08T18:30:00+01:00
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

## 1. Foto actual (8 dic 2026 · 18:30)

- **Dirección aprobada:** **v2.0 — Modo Historia** (brawler acrobático vertical estilo Sekiro en mapa semiabierto por distritos, 100 % un jugador, dentro del motor real Three.js 0.172.0 de `index.html`).
- **Modo Arena / Arcade:** **v1.7** congelada e intacta en `index.html` (comprobado: Kago, Arena y dojo igual que antes).
- **Fase 0:** **cerrada** (`f0-1` a `f0-4` hechas).
- **Hito A («Callejón de Duelo»):** **en curso**. Hecha la parte del jugador de `ha-2` (guardia, parry, postura).

---

## 2. Qué SÍ está construido y verificado vs Qué NO

### ✅ Construido y verificado
- **GDD, Roadmap y continuidad multi-agente:** [stick-ronin-gdd.md](stick-ronin-gdd.md), [roadmap.md](roadmap.md), `roadmap.html`, `roadmap-data.js`, `CLAUDE.md`, `GEMINI.md`, `AGENTS.md`.
- **Sincronización v1.7 (`f0-1`)** y **métricas bloqueadas (`f0-4`)**.
- **Modo `STORY` dentro de `index.html` (`f0-2`, 8 dic 2026):**
  - Bloque «MODO HISTORIA» junto a `startDojo` (`STORY`, `startStory`, `storyStep`, `storyHurt`, `storyDie`, `storyFoes`, `storyLabel`).
  - Botón **物 Historia** en la portada (solo fuera de `github.io` mientras esté en pruebas).
  - Arranca como el dojo o el asedio: `startGame()` y luego `TRAIN={story:true}`. Así no hay oleadas, guardado ni ranking. `kgOn()` devuelve `false` con `TRAIN.story`, así que no hay Kago.
  - Mismo protagonista `ZMP`, katana con las animaciones `BUILTIN` de Daniel, parkour, gancho, `SUMIE` y `SRSFX` reales. Escenario provisional: las azoteas.
  - Hay 3 zombis de práctica (`z.story`, 3 golpes cada uno). Cuando caen todos, a los 2,5 s sale otra ronda. Si mueres (`storyDie`), vuelves al inicio con la vida llena.
  - `startGame` y `goMenu` apagan `STORY.on`.
- **`engine/story-core.js` conectado (`f0-3`):**
  - Se carga con `<script>` en `index.html`.
  - `hurtPlayer` llama a `storyHurt`, que usa `SRStory.resolveIncomingAttack`. Resultados posibles:
    - **parry** en los primeros 240 ms: 弾, chispas blancas, cámara lenta breve y aturde al atacante;
    - **bloqueo**: llena la postura;
    - **guardia rota** 崩: `P.guardBreak` 0,9 s;
    - **Mikiri** al esquivar con dash.
  - La vida la sigue llevando `hurtPlayer`.
  - `storyStep` gestiona la guardia: pulsar abre el parry. Si estás al principio de un ataque, lo cancela (`canCancelAttack`); si no, la guardia queda en cola hasta que acaba el ataque. Atacar suelta la guardia. También copia la postura a `P.post`, la barra que ya existía bajo la vida.
- **Control nuevo «guard»:** botón táctil `#bGuard` 守 (solo en Historia, a la izquierda de SALTO), tecla **L**, **LB** del mando (4) y fila en Ajustes.
- **Pruebas (8 dic 2026):**
  - Playwright en 915×412: parry sin daño, bloqueo con postura, rotura tras 3 bloqueos, golpe sin guardia, muerte y vuelta, zombis reales atacando con y sin guardia, nueva ronda, y salida al menú.
  - Arena con Kago encendido y dojo sin cambios.
  - `npm test` 33/33 y `npm run test:e2e` en verde.

### ⬜ NO construido todavía
- **Postura y ejecución de los enemigos:** ahora solo el jugador tiene combatiente `SRStory`.
- **Ataques 危** (estocada → Mikiri, barrido → salto) y **enemigo duelista**.
- **Lock-on**, gancho híbrido ofensivo, `createCameraJuice` y sectores.
- **Animación de guardia:** al cubrirse el personaje no cambia de pose. Debe ser un clip editable en `editor.html` (regla 5 de CLAUDE.md).
- **Escenario «Callejón de Duelo» en `MAPJ`:** por ahora se usan las azoteas de Arena.
- **Prueba en el Android de Daniel.**
- **Hitos B y C.**

---

## 3. Siguiente paso exacto al retomar

1. **`ha-5`:** hacer el «Callejón de Duelo» como mapa `MAPJ` con el addon de Blender (`tools/blender/stickronin_mapas.py`, métricas de `src/story/metrics.js`) y cargarlo en `startStory()` en vez de `setMap(0)`.
2. **`ha-2` (parte enemiga):** dar a cada enemigo de Historia su combatiente con `SRStory.createCombatant`.
   - Sus golpes recibidos y los parrys del jugador le suben la postura (`addPosture`).
   - Al romperla, el siguiente ⚔ es una ejecución 忍殺 (`executeDeathblow`) con sello bermellón.
   - Añadir un duelista con ataques 危 (`storyKind:'thrust'|'sweep'` en el `from` que llega a `hurtPlayer`) y su aviso de 0,55 s.
3. **`ha-1`:** lock-on con `SRStory.selectLockTarget` y animación de guardia editable en `editor.html`.
4. Verificar con `npm test`, `npm run test:e2e` y capturas de `index.html` en modo `STORY` (Playwright, 915×412), y pedir a Daniel que lo pruebe en `dev` en su Android.

---

## 4. Registro de relevos (más reciente arriba)

### 2026-12-08 18:30 · Claude Code
- **Fase:** F0 → Hito A
- **Construido:**
  - Modo `STORY` dentro de `index.html`, con botón 物 Historia, sin oleadas ni Kago.
  - `engine/story-core.js` conectado: guardia 守, parry de 240 ms, bloqueo con postura, guardia rota y Mikiri.
  - Control «guard»: botón táctil, tecla L y LB del mando.
- **Probado:** Playwright (escenarios en §2), `npm test` 33/33 y `npm run test:e2e` en verde.
- **No construido / pendiente:** postura y ejecución de enemigos, 危, duelista, lock-on, animación de guardia, Callejón en `MAPJ` y prueba en Android.
- **No tocado:** mecánicas del Modo Arena, editor, modelos, Blender.
- **Archivos tocados:** `index.html`, `roadmap-data.js`, `02-DOCS/wiki/gdd/handoff.md`, `CLAUDE.md`.

### 2026-12-08 00:46 · Antigravity (Gemini)
- **Fase:** F0 (corrección de rumbo y limpieza)
- **Construido / corregido:** Se eliminaron `historia.html`, `src/story/alley-runtime.js`, `engine/story-alley.js` y `tests/e2e/verify-story.mjs` tras el rechazo justificado de Daniel (era un prototipo aparte que no reutilizaba el motor real de `index.html`). Se restauró la portada de `index.html` (manteniendo solo el acceso dev a `roadmap.html`), se devolvió Hito A a `pending` y `f0-2` a `pending`, y se dejó grabada la regla obligatoria de construir `STORY` **dentro de `index.html`**.
- **No construido / pendiente:** Integración de `STORY` y `engine/story-core.js` dentro de `index.html` + todo el Hito A.
- **Archivos tocados:** `index.html`, `scripts/build-engine.mjs`, `roadmap-data.js`, `02-DOCS/wiki/gdd/handoff.md`, `AGENTS.md`, `GEMINI.md`, `CLAUDE.md` (y borrados `historia.html`, `src/story/alley-runtime.js`, `engine/story-alley.js`, `tests/e2e/verify-story.mjs`).

### 2026-12-07 23:55 · Antigravity (Gemini)
- **Fase:** PRE (Diseño y Dirección v2.0)
- **Construido:** GDD v2.0, Roadmap por objetivos, web `roadmap.html` + `roadmap-data.js`, protocolo multi-agente y sincronización v1.7 (`f0-1`) + métricas (`f0-4`) + librería pura `engine/story-core.js`.
