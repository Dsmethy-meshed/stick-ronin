---
author: Daniel
branch: claude/funny-kowalevski-707b7a
status: in-progress
---
# Tekkō Kudaki: puños que rompen, inspirados en las luchadoras de Lost Ark (30 dic 2026)

## Intent
Daniel pidió basar el luchador en las luchadoras de Lost Ark, también en los efectos, y probarlo «con el tekko». Se hace como arma aparte (`kudaki`, «romper»), igual que la Ryūsui: el Tekkō de siempre no cambia y se pueden comparar.

## Scope
**Dentro**
- Toque: 5 golpes que van a más (`kudaki:q1`…`q5`): directo, directo, gancho, uppercut y puñetazo al suelo desde el aire.
- Mantener, **puño de piedra** (`kudaki:cg` y `kudaki:mc`; Daniel, 30 dic 2026: «Cámbiame también el cargado. Haz algo más espectacular, por favor»). Mientras cargas, las rocas del suelo suben y forman un puño enorme alrededor del tuyo; a media carga y a tope tiembla el suelo. Al soltar sale volando, crece hasta unos 2 m, se lleva a los que pilla (hasta 10) y revienta: a los 9 m con la carga completa, a los 5 sin ella, o antes contra una pared, un escalón o un jefe. Los que aguantan salen por los aires. Toma el color de la bendición. Sustituye al suelo que se rompía en línea.
- En el aire (`kudaki:plunge`): caída en picado con el puño por delante.
- Especial **arrastre** (`kudaki:gr` y `kudaki:gs`; Daniel, 30 dic 2026: «Modifica el agarre y haz algo mas interesante porfavor»). Estampa a un zombi, corre 0,8 s a 11 m/s llevándolo cogido por la nuca y empuja a los que cruza (montón de hasta 8). Después salta, da una vuelta con él y cae de cabeza sobre todos. El joystick guía la carrera; sin tocarlo, va hacia donde hay más enemigos. El especial otra vez adelanta el salto. Contra una pared salta solo. Si no hay a quién coger, o es un monstruo o un jefe, solo el salto y la caída. Números en `KUD`.
- Martillo `ganseki` («Tierra partida»): el puño llega 3,5 m más lejos y el suelo revienta a su paso.
- Martillo `nagewaza`: en el Kudaki es «Segundo temblor», un anillo de 6 rocas al caer. En el Tekkō sigue igual.
- Efectos en tinta: destello blanco, estallido del color de la bendición (rojo sin ella), piedra negra y suelo agrietado. Cada golpe, mayor que el anterior.
- Todo editable en `editor.html`. Sin botones nuevos.

**Fuera**
- Copiar archivos o dibujos de Lost Ark: las posturas y los efectos se hacen a mano, mirando vídeos públicos.
- Fogonazos que tapen la pantalla.
- Estilo Ryū propio y publicar en `main`.

## Checklist
- [x] Clips iguales en juego, editor y `animaciones/` — `verify-kudaki.mjs`
- [x] Combo de 5 en orden y picado — `verify-kudaki.mjs`
- [x] Puño de piedra: crece, vuela, se lleva a los que pilla y revienta; pared, jefe, carga cortada, cambio de arma, vacío de las islas, color de la bendición y martillo — `verify-kudaki.mjs`
- [x] El compañero ve crecer y volar el puño — `verify-companero.mjs`
- [x] El cargado pega parecido al de antes — medida de una carga, abajo
- [x] Arrastre: lleva cogido al zombi, empuja a los que cruza, cae y daña a todos; joystick, salto adelantado, pared, sin nadie, monstruo, cambio de arma y borde de las islas — `verify-kudaki.mjs`
- [x] Cuerpo creíble: huesos, codos, rodillas, pies — `verify-kudaki.mjs`
- [x] Efectos a más, en juego y editor — `verify-kudaki.mjs` y capturas
- [x] Alta en armería, dojo, forja, martillos, despertar, siluetas y editor — pruebas unitarias y e2e de armas
- [x] Daño por segundo parecido al Tekkō — `tools/equilibrio/basicos.mjs`
- [x] El Tekkō de siempre, intacto — `verify-armas.mjs`
- [x] Textos, relevo, hoja de ruta y hoja de equilibrio

## Evidence
- `verify-kudaki.mjs`: 31 de 31, también con el cuerpo creíble en la carrera y el salto. Antes del arrastre, 22 de 22. Ningún hueso se estira, ninguna rodilla ni codo al revés, manos y pies a 1,1 cm de su sitio como mucho. El Tekkō conserva su combo de 4 y su agarre.
- `basicos.mjs`, daño por segundo sin bendiciones, Kudaki frente a Tekkō: contra uno 40 y 39; contra ocho 113 y 43 (katana 327). Legendaria Letal: 96 y 93; 267 y 87. Pega más a grupos porque el 5.º golpe es de área.
- Capturas del combo, el cargado, la caída y el agarre miradas a mano. Se corrigió: estallido lejos del puño, color rosado, estela de espada y tope al estallido cayendo desde muy alto.
- Otras 29 pruebas en navegador en verde (armas, animaciones, efectos, editor, dojo, despertar, salas, islas, publicar y gafas simuladas). Tres se quedaron sin tiempo al correr a la vez y pasaron al repetirlas. `editor-corriendo` encontró las piernas 20,2 cm a destiempo al cargar: zancada más corta y en verde.
- Pruebas unitarias: 727 de 728 a la vez; la que falta (`ronin-malla`, sin relación) agota sus 5 s con el equipo cargado y pasa sola (7 de 7).
- **Arrastre:** las pruebas cazaron ocho fallos, ya corregidos: caía de pie sobre las cabezas del montón; el primer golpe de la caída anulaba el fuerte; el zombi cogido cambiaba de postura y se separaba de la mano; podía saltar encima de un puesto; en las islas podía quedarse sobre el vacío; si había un obstáculo delante, el salto se cruzaba con el de saltarlo y se quedaba en el aire; las manos no llegaban a su sitio al girar; y el zombi podía acabar dentro de un muro.
- **Arrastre, el resto de pruebas:** 26 pruebas más en navegador en verde sobre la versión final (armas, animaciones, efectos, editor, dojo, salas, islas, publicar y gafas simuladas). Unitarias: 728 de 728. Construcción repetible y `npm audit` sin avisos.
- **Puño de piedra:** `verify-kudaki.mjs`, 38 de 38. Se estropeó el código a propósito de tres maneras (sin pared, sin llevarse a nadie, sin contar como cargado) y la prueba falló las tres; no demuestra que cace cualquier otro fallo.
- **Puño de piedra, daño de una carga completa sin bendiciones** (antes → ahora): a uno, 52 → 60; a uno a 5 m, 64 → 56; a ocho apretados, 452 → 464; a ocho en fila, 372 → 456; a ocho repartidos, 256 → 224. Con «Tierra partida»: a uno, 52 → 75; a ocho apretados, 484 → 584; en fila, 612 → 552; repartidos, 384 → 275.
- **Puño de piedra, el resto de pruebas:** otras 27 pruebas en navegador en verde (armas, cargados, animaciones, efectos, editor, dojo, salas con mala red, islas, publicar, niebla y gafas simuladas). Unitarias: 728 de 729 a la vez; la que falta (`ronin-malla`, sin relación) agota sus 5 s con el equipo cargado y pasa sola. Construcción repetible y `npm audit` sin avisos.
- Hoja de equilibrio: fila 15 de «Armas».
- No ejecutado: Android, gafas y dos móviles de verdad; revisión por otro agente. El daño por segundo del arrastre no se ha medido: `basicos.mjs` solo mide los golpes normales.

## Next
Que Daniel pruebe el puño de piedra y el arrastre en el dojo, y diga si el puño llega lo bastante lejos y si la carrera se queda corta o larga.
