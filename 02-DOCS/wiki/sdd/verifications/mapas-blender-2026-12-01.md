---
type: verification
title: Verificación — mapas-blender — 2026-12-01
description: Fase 1 del addon de mapas.
tags: [sdd, verification]
topic: sdd
slug: mapas-blender
source_state: 7fe0cfd + cambios de este commit (dirty)
---
# Verificación — mapas-blender — 2026-12-01
- El bosque del archivo es el del código: 10/10 (1296 cajas, 31 columnas, 10 copas, adornos y triángulos). Igual tras abrirlo y sacarlo en Blender: 10/10.
- Addon sin ventana: 33/33 en Blender 5.2 y 4.2 (ida y vuelta, mover, escalar, girar cajas, duplicar, borrar, pieza nueva, colisión desde malla, servidor).
- Addon con ventana (Blender 5.2, teclas simuladas): anda, salta 2,89 m (el juego: 2,89), cae y sale con Esc.
- Gancho del paseo: 56 de 56 acaban de pie arriba.
- Mapa editado en el juego: 12/12 (caja nueva, rampa andando, archivos malos con aviso).
- Regresiones: forest 40, hard 39, auto 44, wp 37, meta 45, freeze 15, sty2 68.
## Capas no ejecutadas
- **HERRAMIENTA-AUSENTE** — manejo con ratón y teclado por una persona: no probado; la cámara con el ratón no se ha simulado.
- **HERRAMIENTA-AUSENTE** — rendimiento de un mapa editado en móvil.
## Vuelta atrás
`git revert` del commit; los jugadores no usan nada de esto.
## Veredicto: vale para dev; falta que Daniel lo maneje.
