---
type: ftd
title: El rōnin con esqueleto y animaciones de Mixamo
description: Esqueleto de 22 huesos para el protagonista y 18 animaciones de Mixamo para moverse; los ataques de Daniel no cambian.
tags: [ftd, animacion, protagonista, mixamo]
timestamp: 2026-12-23T12:00:00+01:00
---
# El rōnin con esqueleto y animaciones de Mixamo

## Intención (Daniel, 23 dic 2026)
Un esqueleto «más decente, como el de Mixamo», y usar las animaciones de Mixamo de su otro proyecto.

## Qué cambia
- **Antes:** el modelo se pegaba a 11 palos que se estiraban. El tronco era una pieza y correr era una fórmula.
- **Ahora:** 22 huesos de largo fijo. Pecho, cadera, hombros, muñecas y tobillos giran por separado.
- **18 animaciones** de moverse: guardia, andar, correr (tres maneras), hacia atrás, a los lados, frenar, saltar, caer, aterrizar, rodar, salir del dash.
- **No cambian:** los ataques, las cargas, los especiales, trepar, saltar muros y el gancho. Usan las posturas de siempre con el cuerpo nuevo.
- Ninguna animación retrasa un botón.

## Cómo funciona
1. `src/engine/ronin-anim.js` (`SRANIM`) elige y mezcla animaciones según velocidad, salto, caída y dash. El paso avanza con los metros recorridos: los pies no patinan.
2. `roninClip` (`index.html`) saca los 12 puntos `P.J` de siempre y pone las manos según el arma (tabla `RCAR`: agarre quieto y corriendo, y `n`, cuánto se agacha).
3. Encima siguen igual los ataques (`layerOf`), el IK de pies (`SRPIK`), las cargas y el apuntado.
4. `src/engine/ronin-rig.js` (`SRRIG.solve`) coloca los 22 huesos desde esos 12 puntos, con la animación como referencia (`roninOpt`: `P.rig` dice cuánto manda en brazos, pecho y piernas).
5. `models/zmodel.js` dibuja (`rig.skel` → `addSkel`).

Reglas de cuerpo: codos atrás, abajo y algo afuera; rodillas delante; topes de giro (`LIM`); si algo no llega se mueve el hombro o la cadera, nunca se estira el hueso.

`RON_ON=false` vuelve a las posturas de antes, para comparar en pruebas. Si hay un clip propio «General» (reposo o correr) activo en el editor, manda el de Daniel.

## Rehacer los datos
Los FBX originales de Mixamo **no** se suben al repositorio (es público).
1. `blender -b --factory-startup --python models/tools/mixamo_ronin.py -- referencia.fbx salida/ a.fbx b.fbx…`
2. `blender -b --factory-startup --python models/tools/prep_ronin.py -- …` → `models/ronin.glb` y `ronin_rig.json`
3. Elegir en `models/tools/ronin_clips.json` y `python models/tools/ronin_pack.py salida/ models/ronin_rig.json models/tools/ronin_clips.json models/ronin-clips.js`
4. Subir `AV` en `zmodel.js` y los `?v=` de las cuatro páginas.

## Hecho y probado (PC)
- [x] Cada animación se reproduce con 5 cm de error como mucho. **Prueba:** `tests/unit/ronin-rig.test.js`.
- [x] Pies, tirones y rapidez del dash. **Prueba:** `tests/unit/ronin-anim.test.js`.
- [x] En el juego, con las 12 armas. **Prueba:** `node tests/e2e/verify-ronin.mjs`: huesos sin estirar, manos a menos de 5 cm del mango, pie apoyado a 0,7 m/s como mucho (antes 4,7), cambio más brusco al moverse 55 cm por fotograma (antes 71 contando golpes).
- [x] Coste: 0,04 ms por fotograma en este PC.
- [x] Editor, taller de modelos (22 huesos) y banco de tinta con el cuerpo nuevo.
- [ ] **Sin probar en un Android ni en las gafas de verdad.**

## Sin hacer
- Recibir golpes (r2-1) y ataques exagerados (r2-6): la katana la aprueba Daniel primero.
- `models/player.glb` y `player_rig.json` ya no los carga nadie; se quedan hasta que Daniel dé el visto bueno.
