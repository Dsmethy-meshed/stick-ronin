---
type: ftd
title: Noche de niebla — niebla con volumen, efectos que brillan y ojos rojos
description: Ambientación nocturna opcional. Niebla con volumen, luz propia en los efectos y ojos rojos en todos los enemigos. Se enciende y se apaga en Ajustes sin tocar el estilo de papel.
tags: [ftd, ambiente, niebla, brillo, ojos, estilo]
author: Slendymax
branch: claude/funny-cray-3b7ff3
status: in-progress
timestamp: 2026-12-27T18:00:00+01:00
---
# Noche de niebla

## Intención (Daniel, 27 dic 2026)
«Me podrias añadir fog volumetrica y emision a os vfx y los ojos rojos a todos los zombies y bichos que hay en el juego? Para probar otra ambientacion y otro estilo».

Es una prueba de ambiente: tiene que poder encenderse y apagarse, y el estilo de papel de ahora no se pierde.

## Alcance
- **Entra:** niebla con volumen en los cinco mapas; brillo en estelas, golpes, chispas, brasas, poderes, faroles y lava; ojos rojos en zombis, onis, monstruos y jefes; interruptores y deslizadores en Ajustes → Gráficos; ayuda del juego.
- **No entra:** daño, vida, ritmo, animaciones, botones táctiles, `main` y el editor. La Mesa AR quedó fuera al principio; entró el 27 dic a petición de Daniel (apartado de abajo).

## Lista
- [x] Capturas de «antes» con la misma escena.
- [x] Módulo `src/engine/mist.js` (`SRMIST`): niebla, brillo y noche en pantalla.
- [x] Los efectos dejan su huella de luz (alfa) también en este modo.
- [x] Ojos rojos en los modelos (zombi, oni, kappa, tengu, lobo, cangrejo, Karura, Ō-oni, Umibōzu, Shuten-dōji).
- [x] Ojos rojos en lo que se dibuja con piezas (arañas, kasa, rokuro, nure-onna, kurage, Amanojaku, ittan-momen, karasu, ciempiés, hidra, minis) y en la horda lejana.
- [x] Interruptores y deslizadores; apagado deja todo como estaba.
- [x] Pruebas: unitarias, `verify-niebla.mjs`, las que ya había.
- [x] Fps antes y después (412×915, CPU ×4).
- [x] Ayuda del juego, guía de estilo, CLAUDE.md, roadmap y relevo.
- [x] La niebla se queda abajo al subir a un tejado (Daniel, 27 dic 2026).
- [x] Niebla de día en las Islas de los cerezos (Daniel, 27 dic 2026).
- [ ] Daniel la prueba en su Android y decide.

## Cómo funciona
- Mientras está encendida, la noche sustituye a la pasada de papel (`renderView` en `index.html`). No cambia luces ni materiales: por eso al apagarla la imagen vuelve igual.
- **Brillo:** lo que es efecto deja una marca de luz; el resto de la escena se oscurece. Cuatro pasadas pequeñas reparten ese brillo, y la más ancha alumbra el suelo y la niebla.
- **Niebla:** se calcula en pequeño, a trozos por la profundidad, y se abre alrededor del rōnin.
- **Altura (`mistBase` en `index.html`):** la capa se apoya en el terreno: calle, terraza, colina o cubierta (`tH` en la ciudad, cajas `walk` en Puerto, Fragua y Eclipse, el suelo de cada isla en los cerezos). Nunca en un tejado, una caja o una copa: al subir, se queda abajo. Arriba queda un velo fino (`veilAt`).
- **Ojos:** una sola llamada de dibujo para todos. Se apagan si la cara mira hacia otro lado, brillan más cuando va a atacar y se apagan al morir.
- **Calidad:** 0 sin brillo y con niebla mínima; 1 y 2 completas (`LEVELS`).
- Si la tarjeta gráfica no puede con ella, vuelve sola al papel.

## Evidencia (27 dic 2026)
- `tests/unit/mist.test.js`: 20 de 20. Todas las de módulos, ya unidas con los modelos nuevos de armas: 642 de 642.
- `node tests/e2e/verify-niebla.mjs`: 85 de 85, con la niebla que se queda abajo en los cinco mapas. Cinco mapas sin errores; cada bicho, con la cámara delante, enseña ojos rojos de noche y con el papel; apagada, imagen idéntica (diferencia máxima 2 de 255); fallo simulado, vuelve al papel; en la Mesa AR va por otro camino (`verify-xr-efectos.mjs`).
- Las que ya había, todas en verde: all, tinta, monturas, talismanes, destellos, ciudad, puerto, fragua, eclipse, c2, dojo-c2, marinos, laminas, despertar, estela, katana y la Mesa AR (`verify-xr`).
- **Coste en un móvil medio simulado** (412×915, calidad 1, CPU ×4, gráfica integrada Intel UHD, 60 zombis, misma escena congelada). Dibujar una imagen, papel → noche, en dos pasadas: ciudad 22,9 → 29,7 y 23,7 → 30,2 ms; bosque 30,2 → 33,9 y 24,7 → 32,3; Fragua 12,4 → 17,4 y 24,0 → 27,3; Puerto 15,6 → 21,2 y 33,0 → 29,2 (no concluyente); Eclipse 21,7 → 22,9 (una pasada). **La noche cuesta unos 3-8 ms por imagen.** En calidad 0, entre 0 y 3 ms.
- La medida anterior (0,1-0,6 ms) era solo con una RTX 3060 de portátil: no vale para un móvil.
- **En qué se va el tiempo** (ciudad, mismo equipo): cada paso de juego 7,9 ms (bosque 12,8) y se dan hasta 3 por imagen; preparar el dibujo 6,6 (9,7 con ojos); la escena 14,7, de los que unos 3 son las sombras; el papel 6,3 y la noche 7,9. Peleando sin parar salen unos 20 fps en la ciudad y 12 en el bosque, con noche o sin ella.
- **Luces:** una ambiental y un sol con sombras, nada horneado. Las sombras se rehacen en cada imagen: unos 3 ms y 36-71 llamadas de dibujo.
- **No ejecutado:** Android, iPhone y Quest de verdad; revisor independiente (repaso hecho por el mismo agente).

## En la Mesa AR (27 dic 2026)
- **Daniel:** «en VR no se ven los VFX nuevos ni la niebla».
- **Por qué va aparte:** en las gafas no se puede copiar la imagen, oscurecerla y volver a pintarla. Cada material del mundo se pinta ya de noche y con su niebla (`arNight`, `AR_FRAG` en `mist.js`; `arMist()` en `index.html`).
- **Cómo:** una sola cuenta por punto, sin pasadas ni pasos. Es más densa abajo, se mueve a manchas y se abre alrededor del rōnin. Alumbran el rōnin, el último golpe y los dos faroles más cercanos.
- Los efectos no se oscurecen: por eso resaltan. El humo del borde toma el color de la noche.
- Los ojos rojos también salen (`createGlows` ya cuenta con la escala de la mesa).
- Los mismos ajustes que en la pantalla. Números propios en `AR_NIGHT`: `amb` (luz) y `fog` (cuánta).
- **Coste en este PC, gafas simuladas:** 4,3 → 4,4 ms por imagen. **En unas Quest de verdad, sin medir.**

## De día en las Islas de los cerezos (27 dic 2026)
- **Desde el 29 dic 2026 es un atardecer:** la niebla es melocotón y los faroles se notan más (`glow` en `LOOKS[1]`). Sigue sin oscurecer.
- **Daniel:** «añade la fog al nuevo mapa de sakura». Antes había aprobado que ese mapa fuera siempre de día. Se cumplen las dos cosas: hay niebla y no oscurece.
- **Cómo:** `LOOKS[1]` lleva `day:1` (`isDay`). La escena se queda tal cual y solo se pone encima una niebla clara. El brillo de los efectos baja al 40 % (`DAY_GLOW`) y no hay bordes oscuros. `nightOn()` dice si está oscuro; `mistOn()`, si hay niebla.
- **El vacío se ve:** la niebla rebosa por los bordes y se deshace hacia abajo (`fall`). Llenándolo todo, el mar de nubes desaparecía y no se distinguía dónde se cae. Con `fall` 1 queda visible bajo el puente entre el 33 y el 39 % del dibujo (media de ocho momentos); con 0,3 quedaba el 20-27 %, y con 0, entre el 2 y el 18 %.
- **Papel en calidad alta:** primero se pinta con el filtro de papel y la niebla va encima (`paint`, `SUMIE.render(destino)`). El filtro conserva la marca de los efectos; si no, los tajos salían lavados.
- **Altura:** la de cada isla y terraza, nunca los balcones. Saltando sobre el vacío se queda en la última isla.
- **Mesa AR:** la misma niebla clara, sin oscurecer la mesa y algo más densa (`AR_NIGHT.day`), porque clara sobre suelo claro se nota menos.
- **Coste en móvil simulado** (calidad 1): 14,0 → 18,2 ms por imagen, unos 4 ms más. Se quita en Ajustes → Gráficos.
- **Prueba:** `PART=islas node tests/e2e/verify-niebla.mjs` (17 s). La prueba entera: 94 de 94. Falla si la niebla llena el vacío o si se pierde la marca de los efectos.

## De serie en la web oficial (29 dic 2026)
- **Daniel:** «enciende el protagonista 3D y la niebla en la web oficial». Ficha: [publicar-v1-11](publicar-v1-11.md).
- Los ojos rojos son otro ajuste. Vienen encendidos allí desde la v1.12, también a petición de Daniel: [publicar-v1-12](publicar-v1-12.md).

## Siguiente
Que Daniel la pruebe en el móvil y diga si va fluida.
