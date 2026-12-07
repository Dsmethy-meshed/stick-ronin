# AGENTS.md — Protocolo Multi-Agente de Stick Rōnin 3D

Este proyecto lo desarrolla **Daniel** en español (prioridad: **Android táctil** y PC) trabajando con **múltiples agentes** (Claude Code, Antigravity/Gemini, Codex, etc.) y sesiones renovadas. **Responde siempre en español.**

## Orden obligatorio de lectura al entrar
1. `02-DOCS/wiki/gdd/handoff.md` — Estado real vivo (qué SÍ está construido, qué NO, avisos críticos y siguiente paso exacto).
2. `roadmap-data.js` — Estado estructurado del roadmap y bitácora de agentes (fuente de `roadmap.html`).
3. `02-DOCS/wiki/gdd/stick-ronin-gdd.md` y `02-DOCS/wiki/gdd/roadmap.md` — GDD v2.0 y metas medibles / puertas Go-No-Go.
4. `CLAUDE.md` — Reglas de ramas (`dev`/`main`), ranking, Sentry, editor de animaciones y arquitectura heredada.

## Qué no debes romper ni asumir
- **REGLA INQUEBRANTABLE — SIEMPRE SOBRE EL MOTOR REAL DE `index.html`:** PROHIBIDO crear una página o juego aparte (como un `historia.html` paralelo con muñecos de cajas). El Modo Historia se construye **DENTRO de `index.html`** (como un modo más tipo `TRAIN`/`SIEGE`) reutilizando al 100 % el protagonista `ZMP`, las animaciones de katana de Daniel (`BUILTIN`/`editor.html`), el parkour (`wallRun`/`stabWall`/`vault`), el gancho real (`findHook`/`updateHook`/`hookVault`), `ZM`/`ZMO`, `SUMIE`, `SRSFX`, `SRGore` y mapas `MAPJ`.
- **No asumas que algo del GDD ya existe en código:** comprueba siempre `handoff.md` y el código real en disco.
- **v1.7 congelada como Modo Arena:** no modifiques ni amplíes mecánicas del Survivor/Kago/Cacería/Asedio salvo lo estrictamente necesario en Fase 0 para aislarlo como modo seleccionable.
- **Puertas Go/No-Go:** no empieces el Hito B (Distrito Piloto) antes de que Daniel valide el Hito A («Callejón de Duelo») en su Android a 45–60 fps.
- **Ramas Git:** `dev` para pruebas; **nunca** `main` ni push forzado sin permiso explícito de Daniel. No borrar datos del ranking de Google Sheets ni grabar vídeos salvo petición expresa.
- **Fuera de alcance (`Not Now`):** sin multijugador en Modo Historia, sin Kago/Forja RNG en Historia, sin diálogos largos, sin migración a Godot, sin las 12 armas como principales de duelo desde el inicio.

## Checklist obligatorio antes de terminar cualquier sesión o bloque
1. Actualiza **`roadmap-data.js`**:
   - `meta.updatedAt`, `meta.updatedBy`, `meta.activePhaseId`, `meta.summary`.
   - `handoff.whereWeLeftOff`, `handoff.nextExactStep`, `handoff.builtNow`, `handoff.notBuiltYet`, `handoff.warnings`.
   - `status` real de cada tarea tocada (`done` | `in_progress` | `pending` | `blocked`).
   - Nueva entrada arriba de `agentLog` con fecha, nombre del agente, qué se construyó, qué NO se tocó y lista de archivos.
2. Actualiza **`02-DOCS/wiki/gdd/handoff.md`** en sincronía con `roadmap-data.js`.
3. Si cambian decisiones de diseño o criterios de éxito, actualiza `02-DOCS/wiki/gdd/stick-ronin-gdd.md` y `02-DOCS/wiki/gdd/roadmap.md`.
