---
type: verification
title: Verificación — estilos-ryu — 2026-11-30
description: Los otros 10 estilos de arma, probados en PC.
tags: [sdd, verification]
topic: sdd
slug: estilos-ryu
source_state: 28f69cd + cambios de este commit (dirty)
---
# Verificación — estilos-ryu — 2026-11-30
## Pruebas (Chrome, una pasada tras la última edición)
sty2 68/68 · sty 48/48 · extra 2/2 · hard 39/39 · meta 45/45 · auto 44/44 · forest 35/35 · freeze 15/15 · ed_test 34/34. Sin errores registrados en el juego. La primera versión de la prueba de muros fallaba por un muro más fino que el paso de la flecha; con uno grueso distingue nv 1 de nv 5.
## Criterios
- [x] Combo y mecánica de los 10, niveles 2-5, textos, dojo y armería.
- [x] `maza:m3` editable. El combo aéreo del Te no lo es (pose propia).
- [x] Kihon intacto.
## Vuelta atrás
`git revert` del commit; no hay datos guardados que migrar.
## Capas no ejecutadas
- **HERRAMIENTA-AUSENTE** — móvil real: ninguna prueba.
- **HERRAMIENTA-AUSENTE** — partida real completa con cada estilo: no se ha jugado.
## Veredicto: FAIL — falta jugarlo en el móvil. Vale para `dev` (rama de pruebas), no para `main`.
