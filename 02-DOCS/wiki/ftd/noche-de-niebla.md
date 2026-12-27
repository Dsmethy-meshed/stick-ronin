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
- **No entra:** daño, vida, ritmo, animaciones, botones táctiles, `main`, el editor y la Mesa AR (allí se ve la habitación de verdad).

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
- [ ] Daniel la prueba en su Android y decide.

## Cómo funciona
- Mientras está encendida, la noche sustituye a la pasada de papel (`renderView` en `index.html`). No cambia luces ni materiales: por eso al apagarla la imagen vuelve igual.
- **Brillo:** lo que es efecto deja una marca de luz; el resto de la escena se oscurece. Cuatro pasadas pequeñas reparten ese brillo, y la más ancha alumbra el suelo y la niebla.
- **Niebla:** se calcula en pequeño, a trozos por la profundidad, y se abre alrededor del rōnin.
- **Ojos:** una sola llamada de dibujo para todos. Se apagan si la cara mira hacia otro lado, brillan más cuando va a atacar y se apagan al morir.
- **Calidad:** 0 sin brillo y con niebla mínima; 1 y 2 completas (`LEVELS`).
- Si la tarjeta gráfica no puede con ella, vuelve sola al papel.

## Evidencia (27 dic 2026)
- `tests/unit/mist.test.js`: 20 de 20. Todas las de módulos: 580 de 580.
- `node tests/e2e/verify-niebla.mjs`: 76 de 76. Cinco mapas sin errores; cada bicho, con la cámara delante, enseña ojos rojos de noche y con el papel; apagada, imagen idéntica (diferencia máxima 2 de 255); fallo simulado, vuelve al papel; en la Mesa AR no se usa.
- Las que ya había, todas en verde: all, tinta, monturas, talismanes, destellos, ciudad, puerto, fragua, eclipse, c2, dojo-c2, marinos, laminas y despertar.
- Fps en móvil simulado (412×915, CPU ×4, 90 zombis, calidad 1), alternando papel y noche tres veces: ciudad 36/63/52 con papel y 44/53/50 con noche; bosque 37/50/48 y 43/43/46. La primera medida de cada mapa es de arranque.
- Coste gráfico a 2,7 millones de píxeles (RTX 3060 portátil): entre 0,1 y 0,6 ms más que el papel según la calidad.
- **No ejecutado:** Android, iPhone y Quest de verdad; `verify-xr`; revisor independiente (repaso hecho por el mismo agente).

## Siguiente
Que Daniel la pruebe en el móvil y diga si la quiere fija, solo en algunos mapas o fuera.
