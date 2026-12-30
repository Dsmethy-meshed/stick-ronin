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
- Mantener (`kudaki:mc`): puñetazo que rompe el suelo en línea; 3 estallidos con la carga completa, 2 sin ella.
- En el aire (`kudaki:plunge`): caída en picado con el puño por delante.
- Especial (`kudaki:gr`): el agarre, con el puño cargándose en rojo y un estallido al lanzar.
- Efectos en tinta: destello blanco, estallido del color de la bendición (rojo sin ella), piedra negra y suelo agrietado. Cada golpe, mayor que el anterior.
- Todo editable en `editor.html`. Sin botones nuevos.

**Fuera**
- Copiar archivos o dibujos de Lost Ark: las posturas y los efectos se hacen a mano, mirando vídeos públicos.
- Fogonazos que tapen la pantalla.
- Estilo Ryū propio y publicar en `main`.

## Checklist
- [x] Clips iguales en juego, editor y `animaciones/` — `verify-kudaki.mjs`
- [x] Combo de 5 en orden, cargado con 3 estallidos en línea, picado y agarre — `verify-kudaki.mjs`
- [x] Cuerpo creíble: huesos, codos, rodillas, pies — `verify-kudaki.mjs`
- [x] Efectos a más, en juego y editor — `verify-kudaki.mjs` y capturas
- [x] Alta en armería, dojo, forja, martillos, despertar, siluetas y editor — pruebas unitarias y e2e de armas
- [x] Daño por segundo parecido al Tekkō — `tools/equilibrio/basicos.mjs`
- [x] El Tekkō de siempre, intacto — `verify-armas.mjs`
- [x] Textos, relevo, hoja de ruta y hoja de equilibrio

## Evidence
- `verify-kudaki.mjs`: 22 de 22. Ningún hueso se estira, ninguna rodilla ni codo al revés, manos y pies a 1,1 cm de su sitio como mucho. El Tekkō conserva su combo de 4 y su agarre.
- `basicos.mjs`, daño por segundo sin bendiciones, Kudaki frente a Tekkō: contra uno 40 y 39; contra ocho 113 y 43 (katana 327). Legendaria Letal: 96 y 93; 267 y 87. Pega más a grupos porque el 5.º golpe es de área.
- Capturas del combo, el cargado, la caída y el agarre miradas a mano. Se corrigió: estallido lejos del puño, color rosado, estela de espada y tope al estallido cayendo desde muy alto.
- Otras 29 pruebas en navegador en verde (armas, animaciones, efectos, editor, dojo, despertar, salas, islas, publicar y gafas simuladas). Tres se quedaron sin tiempo al correr a la vez y pasaron al repetirlas. `editor-corriendo` encontró las piernas 20,2 cm a destiempo al cargar: zancada más corta y en verde.
- Pruebas unitarias: 727 de 728 a la vez; la que falta (`ronin-malla`, sin relación) agota sus 5 s con el equipo cargado y pasa sola (7 de 7).
- Hoja de equilibrio: fila 15 de «Armas».
- No ejecutado: Android, gafas y dos móviles de verdad; revisión por otro agente.

## Next
Que Daniel lo pruebe en el dojo y diga qué golpe cambiaría.
