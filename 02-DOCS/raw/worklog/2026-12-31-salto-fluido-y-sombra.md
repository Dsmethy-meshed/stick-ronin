---
type: worklog
title: Saltar sin frenar, pared agachado, sombra entera y tinta de noche
description: Registro del 31 dic 2026.
timestamp: 2026-12-31T05:00:00+01:00
---
# 31 dic 2026 · Salto, pared, sombra y tinta de noche

- **Qué:** el rōnin pasa los obstáculos sin perder velocidad, corre agachado por la pared, su cuerpo hace sombra y la tinta se ve de noche.
- **Por qué:** Daniel probó la 1.13 en el móvil y echó en falta esas cuatro cosas.
- **Archivos:** `index.html`, `src/engine/mist.js`, `src/engine/player-ik.js`, `models/zmodel.js`, `verify-vault.mjs`, `verify-paredes.mjs`, `verify-sombras.mjs`.
- **Fallo encontrado por el camino:** saliendo parado, el final del salto cabía en un fotograma y la cabeza daba un latigazo. Lo cazó `verify-kudaki`; ahora también lo mira `verify-vault`.
- **Ficha:** [salto-fluido-y-sombra](../../wiki/ftd/salto-fluido-y-sombra.md).
