---
type: ftd
title: El rōnin con esqueleto y animaciones de Mixamo
description: Esqueleto de 22 huesos para el protagonista y 19 animaciones de Mixamo para moverse y saltar obstáculos; los ataques de Daniel no cambian.
tags: [ftd, animacion, protagonista, mixamo]
timestamp: 2026-12-23T20:15:00+01:00
---
# El rōnin con esqueleto y animaciones de Mixamo

## Intención (Daniel, 23 dic 2026)
Un esqueleto «más decente, como el de Mixamo», y usar las animaciones de Mixamo de su otro proyecto.

## Qué cambia
- **Antes:** el modelo se pegaba a 11 palos que se estiraban. El tronco era una pieza y correr era una fórmula.
- **Ahora:** 22 huesos de largo fijo. Pecho, cadera, hombros, muñecas y tobillos giran por separado.
- **19 animaciones** de moverse: guardia, andar, correr (tres maneras), hacia atrás, a los lados, frenar, saltar, caer, aterrizar, rodar, salir del dash y saltar una valla.
- **No cambian:** los ataques, las cargas, los especiales, trepar muros altos y el gancho. Usan las posturas de siempre con el cuerpo nuevo.
- Ninguna animación retrasa un botón.

## Cómo funciona
1. `src/engine/ronin-anim.js` (`SRANIM`) elige y mezcla animaciones según velocidad, salto, caída y dash. El paso avanza con los metros recorridos: los pies no patinan.
2. `roninClip` (`index.html`) saca los 12 puntos `P.J` de siempre y pone las manos según el arma (tabla `RCAR`: agarre quieto y corriendo, y `n`, cuánto se agacha).
3. Encima siguen igual los ataques (`layerOf`), el IK de pies (`SRPIK`), las cargas y el apuntado.
4. `src/engine/ronin-rig.js` (`SRRIG.solve`) coloca los 22 huesos desde esos 12 puntos, con la animación como referencia (`roninOpt`: `P.rig` dice cuánto manda en brazos, pecho y piernas).
5. `models/zmodel.js` dibuja (`rig.skel` → `addSkel`).

Reglas de cuerpo: codos atrás, abajo y algo afuera; rodillas delante; topes de giro (`LIM`); si algo no llega se mueve el hombro o la cadera, nunca se estira el hueso.

`RON_ON=false` vuelve a las posturas de antes, para comparar en pruebas. Si hay un clip propio «General» (reposo o correr) activo en el editor, manda el de Daniel.

## Saltar obstáculos pequeños (0,5 a 1,35 m)
**Daniel, 23 dic 2026:** la animación de saltar obstáculos pequeños está mal; poner la de su otro proyecto, con dos variantes: mano derecha y mano izquierda.

- **Qué fallaba:** siempre apoyaba la izquierda, las piernas iban a un lado al azar, la mano resbalaba y el cuerpo daba un tirón al acabar.
- **Ahora:** clip `valla` (el mismo de su otro proyecto). Apoya la izquierda y las piernas pasan por la derecha; `SRRIG.mirror` da la otra variante.
- **Qué mano:** en diagonal, la más cercana al muro. De frente, la contraria al pie que va delante. Si el obstáculo se acaba por ese lado, la otra (`P.vault.hand`).
- **Mano clavada** en `P.vault.plant`; se suelta antes de que el brazo se estire. Los pies rodean el borde (`VLT`).
- **El arma** va a la espalda y gira con el cuerpo (`backRot`); con las dobles, las dos cruzadas. Los puños de hierro siguen en las manos.
- **No cambia** cuánto dura el salto, ni a dónde llega, ni cuándo salta.

## Rehacer los datos
Los FBX originales de Mixamo **no** se suben al repositorio (es público).
1. `blender -b --factory-startup --python models/tools/mixamo_ronin.py -- referencia.fbx salida/ a.fbx b.fbx…`
2. `blender -b --factory-startup --python models/tools/prep_ronin.py -- …` → `models/ronin.glb` y `ronin_rig.json`
   Desde el 25 dic 2026, después va `malla_ronin.py` (malla, pesos y manos): [ronin-deformaciones](ronin-deformaciones.md).
3. Elegir en `models/tools/ronin_clips.json` y `python models/tools/ronin_pack.py salida/ models/ronin_rig.json models/tools/ronin_clips.json models/ronin-clips.js`
4. `npm run sellar` (pone la versión de los archivos en todas las páginas).

## Hecho y probado (PC)
- [x] Cada animación se reproduce con 5 cm de error como mucho. **Prueba:** `tests/unit/ronin-rig.test.js`.
- [x] Pies, tirones y rapidez del dash. **Prueba:** `tests/unit/ronin-anim.test.js`.
- [x] En el juego, con las 12 armas. **Prueba:** `node tests/e2e/verify-ronin.mjs`: huesos sin estirar, manos a menos de 5 cm del mango, pie apoyado a 0,7 m/s como mucho (antes 4,7), cambio más brusco al moverse 55 cm por fotograma (antes 71 contando golpes).
- [x] Saltar obstáculos, 50 saltos: 6 alturas, encima o al otro lado, en diagonal, en el borde y con 7 armas. **Prueba:** `node tests/e2e/verify-vault.mjs`: la mano no se mueve más de 3 cm, ninguna pierna atraviesa el muro, codos y rodillas en su sitio. Con la animación de antes, 8 de sus comprobaciones fallaban.
- [x] Las 12 armas miradas en capturas del salto.
- [x] Coste: 0,04 ms por fotograma en este PC.
- [x] Editor, taller de modelos (22 huesos) y banco de tinta con el cuerpo nuevo.
- [ ] **Sin probar en un Android ni en las gafas de verdad.**

## Sin hacer
- Recibir golpes (r2-1) y ataques exagerados (r2-6): la katana la aprueba Daniel primero.
- `models/player.glb` y `player_rig.json` ya no los carga nadie; se quedan hasta que Daniel dé el visto bueno.
