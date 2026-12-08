---
type: handoff
title: Stick Rōnin 3D — Estado Vivo y Relevo Multi-Agente
description: Punto único de verdad para continuar el trabajo entre sesiones y entre distintos agentes (Gemini/Antigravity, Claude Code, Codex, etc.) sin perder contexto ni duplicar trabajo.
tags: [handoff, multi-agent, roadmap, status, context]
timestamp: 2026-12-08T21:00:00+01:00
---

# Stick Rōnin 3D — Estado Vivo y Relevo Multi-Agente

> **Si eres un agente nuevo o acabas de renovar sesión, LEE ESTE ARCHIVO PRIMERO.**
> Fuente visual interactiva para Daniel: `roadmap.html` (alimentada por `roadmap-data.js`).

---

## ⚠️ DIRECCIÓN ACTUAL (8 dic 2026)

**Stick Rōnin es un survivor hack-and-slash de oleadas.**
- Daniel descartó el Modo Historia (brawler estilo Sekiro): no le gustó, y se quitó de `index.html`. **No vuelvas a crearlo.**
- De Historia solo se reciclan ideas para la Arena: avisos 危, postura y ejecución 忍殺 en jefes, y game feel por niveles.
- **Menos botones:** no añadas botones táctiles nuevos sin hablarlo con Daniel.
- Todo se construye dentro de `index.html`, reutilizando lo que ya existe.

---

## 1. Foto actual (8 dic 2026 · 21:00)

- **Publicado en `main`:** v1.7.
- **En `dev`:** dash con cargas y Modo Historia retirado (commit 4245302).
- **Fase activa:** F1 · Combate más claro. Ver [roadmap.md](roadmap.md).

---

## 2. Qué SÍ está construido y verificado vs Qué NO

### ✅ Construido y verificado (dev)
- **Especial + dash en el mismo botón (LANZAR):**
  - si el especial está listo, sale el especial;
  - si no, el botón gasta una de las **2 cargas de dash**, que vuelven de una en una (`DASHC`: 1,25 s; más rápido con la velocidad de recarga y la bendición de dash).
  - Antes el dash era ilimitado, con 0,45 s de espera entre uno y otro.
  - Código: `DASHC`, `dashRC`, `dashRecharge`, `dashEmpty`, `pipsHUD`, `#dpips`.
- **Estado del botón:** 3 puntos encima de LANZAR (`#dpips`): el rojo es el especial y se llena mientras recarga; los blancos son las cargas. Sin cargas, el botón se sacude (`.dce`) y se atenúa.
- **Esquiva perfecta 避** (`kgPerfect`): ahora también devuelve una carga y da un destello negativo breve (`negFlash`, `#negFx`, con el interruptor Destellos).
- **Bendiciones de dash:**
  - Inari (doble paso): el segundo dash no gasta carga.
  - `KS.dcd` reduce la recarga de las cargas.
- **Modo Historia retirado:** fuera `STORY`, el Callejón (mapa 2), los botones 守/◎, las teclas L/F y el botón 物 Historia.
  - En el editor, fuera el clip `katana:guard` (`GEN_V` g14 lo limpia de la biblioteca del móvil).
  - `engine/story-core.js`, `src/story/` y sus tests siguen en el repo, sin cargarse en el juego, para reciclar la postura.
- **Textos:** menú ℹ (sección «Especial y dash»), cartel de bendiciones y controles de teclado.
- **Pruebas:**
  - Playwright 915×412: 2 dashes y el tercero vacío, recarga a 1,4 s y 2,7 s, el especial va primero sin gastar carga, la esquiva perfecta devuelve carga, y la portada ya no tiene Historia.
  - `npm test` 33/33 y `npm run test:e2e` en verde.

### ⬜ NO construido todavía
- Prueba del dash con cargas en el Android de Daniel.
- Hoja de equilibrio: falta añadir las cargas del dash.
- F1-3 a F1-6: HUD con menos botones, avisos 危, postura y ejecución en jefes, game feel por niveles.
- Fases F2 (contenido y progresión) y F3 (rendimiento móvil).

---

## 3. Siguiente paso exacto al retomar

1. Daniel prueba en Android: https://raw.githack.com/Dsmethy-meshed/stick-ronin/dev/index.html
   - ¿Van bien 2 cargas y 1,25 s de recarga?
   - ¿Se ven los 3 puntos?
   - ¿La esquiva perfecta se siente mejor?
2. Ajustar `DASHC` y `KG.pdWin`/`pdCd` con sus notas.
3. **F1-4:** avisos 危 en los ataques fuertes de onis y jefes (aviso rojo de ~0,55 s; se esquivan con dash).
4. **F1-5:** postura y ejecución 忍殺 en jefes, reutilizando `engine/story-core.js` (volver a cargarlo con `<script>`).

---

## 4. Registro de relevos (más reciente arriba)

### 2026-12-08 21:00 · Claude Code
- **Fase:** giro a survivor (F0) → F1
- **Construido:**
  - dash con 2 cargas tras el especial y 3 puntos de estado;
  - la esquiva perfecta devuelve una carga;
  - Modo Historia quitado del juego y del editor;
  - roadmap, GDD y handoff rehechos como survivor hack-and-slash.
- **Probado:** Playwright, `npm test` 33/33 y `npm run test:e2e` en verde.
- **No tocado:** Kago, forja, enemigos, mapas 0 y 1, multijugador.
- **Archivos:** `index.html`, `editor.html`, `roadmap-data.js`, docs del GDD, `CLAUDE.md`, `AGENTS.md`, `GEMINI.md`.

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
