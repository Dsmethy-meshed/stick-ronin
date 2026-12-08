---
type: handoff
title: Stick Rōnin 3D — Estado Vivo y Relevo Multi-Agente
description: Punto único de verdad para continuar el trabajo entre sesiones y entre distintos agentes (Gemini/Antigravity, Claude Code, Codex, etc.) sin perder contexto ni duplicar trabajo.
tags: [handoff, multi-agent, roadmap, status, context]
timestamp: 2026-12-08T20:15:00+01:00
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

## 1. Foto actual (8 dic 2026 · 20:15)

- **Dirección aprobada:** **v2.0 — Modo Historia** (brawler acrobático vertical estilo Sekiro en mapa semiabierto por distritos, 100 % un jugador, dentro del motor real Three.js 0.172.0 de `index.html`).
- **Modo Arena / Arcade:** **v1.7** congelada e intacta en `index.html` (comprobado: Kago, Arena, dojo, azoteas y bosque igual que antes).
- **Fase 0:** **cerrada**.
- **Hito A («Callejón de Duelo»):** **código completo** (`ha-1` a `ha-4` hechas). Quedan dos cosas:
  - `ha-5` a medias: el Callejón está hecho en código y falta pasarlo a Blender/MAPJ;
  - `ha-6`: la prueba de Daniel en su Android, que es la puerta Go/No-Go.

---

## 2. Qué SÍ está construido y verificado vs Qué NO

### ✅ Construido y verificado (todo dentro de `index.html`, bloque «MODO HISTORIA»)
- **Modo `STORY`:**
  - Botón **物 Historia** en la portada (solo fuera de `github.io`).
  - Funciona con `TRAIN.story`: sin oleadas, Kago, guardado ni ranking.
  - Usa los mismos `ZMP`, katana `BUILTIN`, parkour, gancho, `SUMIE` y `SRSFX`.
- **Jugador:**
  - Guardia 守: botón `#bGuard`, tecla L, LB del mando.
  - Parry de 240 ms, bloqueo con postura, guardia rota 崩, Mikiri al esquivar y cancelación al principio del ataque.
  - **Pose de guardia** (8 dic 2026): si existe un clip en la ranura `katana:guard`, se usa ese; si no, una pose de serie (hoja cruzada delante, rodillas flexionadas, 0,12 s de transición).
- **Editor:**
  - Clip «Katana · guardia 守 (Historia)» con `slot:'katana:guard'`; `GEN_V` subido a `g13` para que `mergeGen` lo añada a la biblioteca del móvil.
  - Sale apagado. Al editarlo, el editor lo activa solo y el juego pasa a usarlo.
- **Enemigos:** cada uno tiene su combatiente `SRStory` (`e.sr`) y una barra de postura ▰▱ encima.
  - Golpearles y hacerles parry les sube la postura. Al romperla (崩), el siguiente golpe es una **ejecución 忍殺** con sello hanko.
  - El duelista desvía de frente el 60 % de los golpes.
  - Ataques 危 del duelista, con 0,55 s de aviso:
    - **estocada**: solo se libra con Mikiri, porque la guardia no la para;
    - **barrido**: hay que saltar.
- **Lock-on ◎** (`#bLock`, tecla F, R3 del mando): la cámara y la puntería siguen al objetivo. Pulsar otra vez cambia de objetivo.
- **Gancho ofensivo:** con ◎ fijado, GANCHO lanza al jugador contra el enemigo (`storyZipStep`, de 2,2 a 14 m). Al llegar, patada 蹴 que quita postura y aturde 0,45 s.
- **Game feel por niveles** (`storyFeel`), de block a hit, parry y deathblow:
  - hit-stop, temblor, destello negativo `#negFx`, bajada breve del sonido y sello `#hankoFx`;
  - respeta Temblor y Destellos de Ajustes y `prefers-reduced-motion`;
  - en el aire, cada golpe da una micro-suspensión para encadenar.
- **Escenario Callejón de Duelo 決闘の路地** (`setMap(2)`, `alleyBuild`, `ALLEY_B`):
  - calle de 4 m entre casas de 4 y 7 m, una tabla que cruza por arriba, cajas y una plaza con torii rojo;
  - 2 zombis y el duelista, que espera bajo el torii hasta que llegas;
  - los puntos de gancho salen solos de los bordes.
- **Pruebas (8 dic 2026):**
  - Playwright 915×412:
    - parry, bloqueo, rotura, ejecución, desvío y los dos 危;
    - lock-on, gancho a 4, 7 y 12 m, niveles de game feel y pose de guardia (de serie y con clip);
    - el editor crea el clip con `g13`.
  - `npm test` 33/33 y `npm run test:e2e` en verde.

### ⬜ NO construido todavía
- **Prueba en el Android de Daniel (`ha-6`).**
- **Callejón en Blender/MAPJ:** hoy `MAPJ` solo admite el bosque. El Callejón vive en código (`ALLEY_B`). Para pasarlo, hay que ampliar el formato y el addon a mapas que no sean el bosque.
- **Modelos propios de duelista:** ahora es un zombi `ZM` más grande y granate.
- **Sectores, cámara de `SRStory` (`createCameraJuice`) e Hitos B y C.**

---

## 3. Siguiente paso exacto al retomar

1. **`ha-6`:** Daniel abre https://raw.githack.com/Dsmethy-meshed/stick-ronin/dev/index.html en su Android y pulsa «物 Historia». Tiene que contestar:
   - ¿El parry entra justo?
   - ¿Se leen los 危 sin texto?
   - ¿Va a 45-60 fps?
   - ¿El gancho al enemigo se siente bien?
2. Ajustar con sus notas:
   - tiempos y daño en `SRStory.METRICS` (`src/story/metrics.js`, luego `npm run build:engine`);
   - `storyPeril` (危);
   - `storyZipStep` (gancho);
   - `storyFeel` (niveles).
3. Con su visto bueno: pasar el Callejón a Blender/MAPJ y cerrar el Hito A. **No empezar el Hito B sin su validación.**

---

## 4. Registro de relevos (más reciente arriba)

### 2026-12-08 20:15 · Claude Code
- **Fase:** Hito A
- **Construido:**
  - postura y ejecución 忍殺 de los enemigos;
  - duelista con 危 estocada y barrido;
  - lock-on ◎;
  - Callejón de Duelo (mapa 2 en código);
  - game feel por niveles;
  - gancho ofensivo con patada 蹴 y combo aéreo;
  - pose de guardia con el clip editable `katana:guard` en `editor.html`.
  - Commits en `dev`: 26ca363, 6cbdbbb, 1252813, 8b9751b y d6d8e5c.
- **Probado:** los casos de Playwright de §2, `npm test` 33/33 y `npm run test:e2e` en verde.
- **No construido / pendiente:** prueba en Android, Callejón en MAPJ y modelo de duelista.
- **No tocado:** Modo Arena, Kago, forja, modelos y addon de Blender.
- **Archivos tocados:** `index.html`, `editor.html`, `roadmap-data.js`, `02-DOCS/wiki/gdd/handoff.md`, `CLAUDE.md`, worklog y decisiones.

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
