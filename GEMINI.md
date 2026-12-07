---
description: Reglas del proyecto Stick Rōnin 3D, arquitectura del motor, flujo de ramas Git y protocolos de prueba.
---

# Stick Rōnin 3D — Reglas de trabajo para Antigravity

> **DIRECCIÓN ACTUAL (v2.0) Y RELEVO MULTI-AGENTE — LEER PRIMERO AL ENTRAR:**
> 1. `02-DOCS/wiki/gdd/handoff.md` (estado vivo real: qué SÍ está construido, qué NO, avisos críticos y siguiente paso exacto).
> 2. `roadmap-data.js` (fuente única del roadmap y bitácora de agentes que alimenta `roadmap.html`).
> 3. `02-DOCS/wiki/gdd/stick-ronin-gdd.md` y `02-DOCS/wiki/gdd/roadmap.md` (GDD v2.0, metas medibles, puertas Go/No-Go y `Not Now`).
>
> **Eje v2.0:** Modo Historia (brawler acrobático vertical estilo Sekiro en mapa semiabierto por distritos, 100 % un jugador, Three.js 0.172.0 Web). **v1.7 congelada como Modo Arena / Arcade.**
> **REGLA INQUEBRANTABLE:** El Modo Historia se construye **SIEMPRE DENTRO de `index.html`** reutilizando al 100 % el protagonista `ZMP`, las animaciones de Daniel (`BUILTIN`/`editor.html`), el parkour (`wallRun`/`stabWall`/`vault`), el gancho real, `ZM`/`ZMO`, `SUMIE`, `SRSFX` y mapas `MAPJ`. **PROHIBIDO** crear juegos/HTML aparte con muñecos de cajas.
> **Obligatorio antes de cerrar cada bloque:** actualizar `roadmap-data.js` (`meta`, `handoff`, estados de tareas y nueva entrada arriba de `agentLog`) y `02-DOCS/wiki/gdd/handoff.md`.

Survivor/action 3D de stickmans con armas japonesas, pensado sobre todo para **móvil (Android)** y PC.
El desarrollador es **Daniel** (habla español y juega en Android y PC).

> Este archivo condensa las reglas obligatorias y la arquitectura viva desde `CLAUDE.md` dentro del límite de 24 KB de Antigravity (sin borrar ni modificar `CLAUDE.md`). Para el historial detallado de armas, Kago, fusiones, yokai y forja, consulta `CLAUDE.md`.

---

## 1. Reglas obligatorias de trabajo

1. **Idioma:** Responder **siempre en español**.
2. **Dos ramas en GitHub (`Dsmethy-meshed/stick-ronin`):**
   - **`dev`:** rama de pruebas. Cada cambio se sube nombrando explícitamente la rama (`git push origin HEAD:dev` o `git push origin dev`).
   - **`main`:** rama publicada en GitHub Pages (`https://dsmethy-meshed.github.io/stick-ronin/`). **NUNCA** subir ni fusionar en `main` sin permiso explícito de Daniel.
   - **NUNCA** hacer push forzado (`--force` / `-f`).
   - **Enlace de pruebas `dev`:** `https://raw.githack.com/Dsmethy-meshed/stick-ronin/dev/index.html` (añadir `?v=...` para saltar caché; tarda 1–2 min en refrescar).
3. **Datos, cuentas y créditos:**
   - No crear cuentas ni escribir contraseñas, tokens o códigos por Daniel.
   - No gastar créditos de servicios de pago (**Tripo**, etc.) sin aprobación explícita de Daniel con el precio delante.
   - No borrar datos de la hoja de Google de ranking (las 19 filas «T» siguen pendientes de permiso explícito).
   - No hacer commit de configuraciones MCP que contengan tokens o secretos.
4. **Coherencia en cambios:**
   - Cuando cambies algo del juego, aplícalo a todo lo relacionado: guías, textos de ayuda, menú `ℹ Info`, descripciones de armas, bendiciones y notas de versión.
   - **Todas las animaciones de ataque deben poder editarse en `editor.html`.**
   - Los clips editados por Daniel viven en `localStorage` (`animeditor_v1`) y los exportados en `animaciones/anim-*.json` (validados por `anim-sync.js`). Al publicar en `main`, pasar los de `animaciones/` a `BUILTIN` y sus huellas a `B_OLD`.
   - **Versión de caché (`?v=`):** al cambiar `models/*.js` o cualquier `.glb` / `_rig.json`, sube `AV` en `models/zmodel.js` y el `?v=` de las etiquetas `<script>` en `index.html`, `editor.html`, `modelo.html` y `shaders.html`.
   - **Ojo al editar líneas largas en `index.html`:** un `//` en mitad de línea se traga lo que sigue; usa comentarios `/* ... */`.
5. **Publicación en `main` (solo con permiso):**
   - Subir `GAME_VER`, `GAME_DATE` y `GAME_NOTES` en `index.html` y actualizar `version.json` igual (próxima versión: `1.7`).
6. **Vídeos:** nada de grabar ni enviar vídeos de gameplay salvo que Daniel lo pida expresamente.
7. **Estilo visual y UX:**
   - **Sumi-e / tinta japonesa:** blanco papel washi, negro tinta y rojo bermellón (`02-DOCS/wiki/arte/estilo-visual.md`).
   - Muy arcade, visual antes que texto (iconos, brillos, animaciones) y pensado para pantalla táctil.
   - **No modificar archivos fuera del worktree/espacio de trabajo activo** ni mover/borrar las skills originales de Claude Code.

---

## 2. Arquitectura actual (`dev`)

- **Runtime 3D:** **Three.js `0.172.0`** + `GLTFLoader` empaquetado en local en `engine/three-runtime.js` (generado desde `src/engine/three-runtime.js` con `npm run build:engine`). *(Nota: `main` v1.6 aún estaba en r128; en `dev` ya usamos Three.js 0.172.0, por lo que las APIs modernas de las skills de Three.js aplican directamente en `dev`, comprobando siempre compatibilidad con `SRThree` y `zmodel.js`.)*
- **Físicas (`engine/physics.js` · `SRPhysics`):** rejilla espacial versionada, `moveBody` con subpasos CCD anti-túnel, `losClear`/`losIgn` rayo-AABB exacto, `collidePt` y `bounceDebrisXZ`.
- **Presupuesto dinámico de gore y rigidbodies (`engine/gore-budget.js` · `SRGore` / `window.GORE_B`):** adapta `ragdoll` → `kinematic` → `fast_ash` (disolución en el aire antes de tocar el suelo) → `instant_ash` (cero rigidbodies en hordas extremas de 150–300 zombis) según terminal, zombis vivos y FPS reales.
- **Audio real CC0 (`engine/sfx.js` · `SRSFX` + `audio/sfx/*.mp3`):** librería de 37 samples reales CC0 (espadas, choques de acero, cortes húmedos, golpes de maza, pisadas y desenvaine, ~175 KB total) precargados antes del primer toque, con piscinas multi-toma sin repetición, reverberación de patio de piedra y limitador maestro en `index.html` y `editor.html`.
- **Postprocesado Sumi-e (`engine/sumie-post.js` · `SUMIE`):** `WebGLRenderTarget` + `DepthTexture`, contornos por profundidad, papel washi, conservación del rojo bermellón, modo automático para Bosque de Sakura (`getMap() === 1`), 4 presets y panel en vivo `墨` (`?sumie=0/1`).
- **Modelos 3D (`models/zmodel.js` + `models/tools/slice_parts.py`):**
  - Protagonista (`ZMP`, `models/player.glb`): estabilización de giro por pole-vector + Dual Quaternion Skinning (`ZM_DQS`) sincronizado con el contorno `BackSide` y estiramiento limitado (`0.86–1.15`).
  - Enemigos (`ZM` zombis y `ZMO` onis, LOD0/1/2): pre-cortados y tapados en 11 piezas rígidas independientes (`rigid: true`, shader rápido `ZM_RIGID` de 1 matriz por vértice) + cabezas 3D decapitables reales.
- **Hordas GPU BAT (`engine/gpu-crowd.js` · `SRCrowd`):** pre-hornea 2 variantes × 32 fotogramas en `DataTexture` RGBA float (`44×64`, ~45 KB VRAM) para dibujar hasta 320 zombis lejanos/horda en LOD2 (396 vértices) en **1 sola llamada de dibujo** sin coste de esqueleto en CPU.

---

## 3. Pruebas y verificación

- **Compilar módulos del motor:** `npm run build:engine`
- **Tests unitarios (Vitest):** `npm test` (`physics`, `sumie-post`, `gore-budget`, `sfx`, `gpu-crowd`)
- **Tests E2E con Chrome real (Playwright):** `npm run test:e2e` (verifica `index.html`, `editor.html`, `modelo.html`, `shaders.html` con 0 errores y genera capturas en `tests/e2e/shots/`)
- **Servidor local manual:** `python -m http.server 8000` → `http://localhost:8000/index.html` (o `?bc=1` para multijugador local en dos pestañas)
- **Simulación móvil:** viewport `412×915` y `Emulation.setCPUThrottlingRate(4)`.
- **Regla de verificación visual:** inspeccionar siempre las capturas generadas antes de dar por bueno un cambio visual, de modelos, de partículas o de shaders.

---

## 4. Skills del proyecto

Las skills migradas desde Claude Code están en `.agents/skills/` (y su atribución/licencias en `.agents/skills-terceros.md`). Algunas nombran herramientas de Claude Code (`Agent`, `Edit`, `Bash`, `Read`, `Grep`): úsalas mapeadas a las herramientas nativas equivalentes de Antigravity sin reescribir las skills.
