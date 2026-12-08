---
type: ftd
title: Estilo tinta (sumi-e) sobre el juego actual
description: Pasada de estilo de tinta china hecha por código (papel, aguada, contornos de pincel, rojo de acento) con panel de ajustes en vivo. Rama estilo-sumie.
tags: [ftd, arte, render, shaders]
timestamp: 2026-12-05T00:00:00Z
---
# Estilo tinta (sumi-e) sobre el juego actual

## Intención (Daniel, 5 dic 2026)
- Que el juego tenga un aspecto mucho más trabajado, en estilo de tinta japonesa tradicional (papel, negro y rojo).
- Todo lo que se ve debe estar hecho por código. Las imágenes generadas (Google / Antigravity) solo sirven como referencia artística.
- Poder retocar el estilo él mismo, porque es artista 3D.
- Decidido: aplicarlo primero al juego actual, en una rama aparte, antes de valorar si rehacerlo de cero.

## Supuestos
- Se trabaja en la rama `estilo-sumie` (salida de `dev`), en el worktree `.worktrees/estilo-sumie`. `dev` y `main` no se tocan.
- La imagen de referencia que pasó Daniel es de otro juego: se toma el género (sumi-e) como inspiración, no su aspecto concreto.
- Activado por defecto en esta rama. `?sumie=0` en la URL lo apaga; el panel 墨 también.
- Se queda en Three.js r128 (no hace falta subir de versión para esto).

## Qué hace
- `sumie.js` (archivo nuevo, primer módulo fuera de `index.html`):
  - Pasada final: la escena se dibuja en una textura y un shader la convierte en tinta (tonos de aguada con textura de pincel), saca contornos temblorosos a partir de la profundidad (segunda derivada, para no rayar el suelo inclinado), conserva el rojo como acento y lo pone sobre papel con fibras, manchas y viñeta.
  - Escena: cielo y niebla color papel, suelo con pinceladas dibujadas en un canvas, estela de katana como pincel seco, anillos y destellos en tinta, rejilla del suelo oculta, jugador en aguada gris para distinguirlo de los zombis negros.
  - Panel 墨 (botón a la derecha): tinta, tonos, suavidad, contorno, sensibilidad, temblor, pincel, papel, rojo, viñeta, niebla y colores (tinta, papel, rojo, jugador). Se guarda en el dispositivo (`sumie_cfg_v1`).
  - Si falla, se apaga solo y el juego sigue con su render normal.
  - En calidad 0 se quitan los contornos (lo más caro).
- `index.html`: carga `sumie.js`, le pasa lo que necesita (`SUMIE.init`), desvía `renderer.render` a `SUMIE.render()` y tiñe las ráfagas del desenvaine.

## Hecho y probado (PC)
- [x] Arranca sin errores; partida jugada con zombis, golpes y sangre. **Prueba:** capturas en el panel del navegador, `__errs.n = 0`, consola limpia.
- [x] Apagar y encender desde el panel devuelve los colores originales sin errores.
- [x] Panel usable en 375×812.
- [x] Sintaxis: `node --check` de `sumie.js` y del script principal.
- [ ] Sin medir en Android (en PC va al tope de pantalla con y sin estilo; no dice nada del móvil).
- [ ] La interfaz (HUD, menús, forja) sigue con su estilo actual.

## Siguiente
- Daniel lo prueba en su móvil y ajusta con el panel; con sus valores se fijan los de por defecto.
- Si convence: interfaz en estilo tinta (marcos de papel, sellos rojos), bloques con aguada degradada, salpicaduras de tinta además de la sangre, montañas lejanas por capas.
- Aplicar a guías, menú ℹ Info y notas de versión cuando se decida llevarlo a `dev`.
