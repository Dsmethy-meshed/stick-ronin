# AGENTS.md — Protocolo Multi-Agente de Stick Rōnin 3D

Este proyecto lo desarrolla **Daniel** en español (prioridad: **Android táctil** y PC) trabajando con **múltiples agentes** (Claude Code, Antigravity/Gemini, Codex, etc.) y sesiones renovadas. **Responde siempre en español.**

## Orden obligatorio de lectura al entrar
1. `02-DOCS/wiki/gdd/handoff.md` — Estado real vivo (qué SÍ está construido, qué NO, avisos críticos y siguiente paso exacto).
2. `roadmap-data.js` — Estado estructurado del roadmap y bitácora de agentes (fuente de `roadmap.html`).
3. `02-DOCS/wiki/gdd/stick-ronin-gdd.md` y `02-DOCS/wiki/gdd/roadmap.md` — GDD v3 (survivor hack-and-slash) y fases con puertas Go-No-Go.
4. `CLAUDE.md` — Reglas de ramas (`dev`/`main`), ranking, Sentry, editor de animaciones y arquitectura heredada.

## Qué no debes romper ni asumir
- **DIRECCIÓN (8 dic 2026, Daniel):** Stick Rōnin es un **survivor hack-and-slash de oleadas**. El Modo Historia se descartó y se quitó de `index.html`: no lo vuelvas a crear. Solo se reciclan sus ideas (avisos 危, postura y ejecución 忍殺 en jefes, game feel por niveles). Todo se construye dentro de `index.html`, sin páginas ni juegos aparte.
- **Menos botones:** no añadas botones táctiles nuevos sin hablarlo con Daniel. No hay parry ni guardia: la defensa es dash con cargas y esquiva perfecta.
- **No asumas que algo del GDD ya existe en código:** comprueba siempre `handoff.md` y el código real en disco.
- **Fases:** R0 ciudad → R1 editor → R2 animaciones → R3 dificultad → R4 rendimiento → R5 después (hoja de ruta v4, 22 dic 2026). Cómo hacer cada tarea: `02-DOCS/wiki/planes/que-se-sienta-bien.md`. Sin contenido nuevo hasta cerrar R3. Cada fase se cierra cuando Daniel la valida en su Android.
- **Ramas Git:** `dev` para pruebas; **nunca** `main` ni push forzado sin permiso explícito de Daniel. No borrar datos del ranking de Google Sheets ni grabar vídeos salvo petición expresa.
- **Fuera de alcance (`Not Now`):** Modo Historia, botones táctiles nuevos, publicar en tienda, migrar de motor y Asedio online.

## Checklist obligatorio antes de terminar cualquier sesión o bloque
1. Actualiza **`roadmap-data.js`**:
   - `meta.updatedAt`, `meta.updatedBy`, `meta.activePhaseId`, `meta.summary`.
   - `handoff.whereWeLeftOff`, `handoff.nextExactStep`, `handoff.builtNow`, `handoff.notBuiltYet`, `handoff.warnings`.
   - `status` real de cada tarea tocada (`done` | `in_progress` | `pending` | `blocked`).
   - Nueva entrada arriba de `agentLog` con fecha, nombre del agente, qué se construyó, qué NO se tocó y lista de archivos.
2. Actualiza **`02-DOCS/wiki/gdd/handoff.md`** en sincronía con `roadmap-data.js`.
3. Si cambian decisiones de diseño o criterios de éxito, actualiza `02-DOCS/wiki/gdd/stick-ronin-gdd.md` y `02-DOCS/wiki/gdd/roadmap.md`.
