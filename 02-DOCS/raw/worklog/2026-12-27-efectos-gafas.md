---
type: worklog
title: Efectos y niebla en las gafas
timestamp: 2026-12-27T21:00:00+01:00
---
# 27 dic 2026 · Efectos y niebla en las gafas

- En la Mesa AR la cámara cuelga de un grupo con la escala de la mesa: sus ejes miden 45, no 1. Todo dibujo que los copie sale 45 veces más grande. En la pantalla no se nota porque allí miden 1.
- El fallo no daba error: el recorte de la mesa tiraba el dibujo entero. `verify-xr` pasaba porque miraba el estado del juego, no los píxeles.
- Para dar un número a todos los materiales de three a la vez sirve añadirlo a `ShaderLib.lambert.uniforms` como objeto suelto `{x,y,z,w}`: three copia sus vectores en cada material, pero los objetos sueltos los comparte.
- Los planos de recorte de la mesa sirven de interruptor: `NUM_CLIPPING_PLANES > 6` solo existe allí, así que la pantalla no paga nada.
- El MCP de Meta (`metavr`) solo ve las gafas con el modo desarrollador y el cable USB puestos.
