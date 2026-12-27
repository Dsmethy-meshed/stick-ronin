---
type: ftd
title: Islas de los cerezos (mapa 1)
description: Sustituye al bosque de sakura por cuatro islas flotantes según la lámina de Daniel, con vacío de verdad entre ellas.
tags: [mapa, islas, vacio, sculta, blender]
author: Slendymax
branch: claude/peaceful-kare-b5e91f
status: en dev, pendiente de que Daniel lo valore
timestamp: 2026-12-27
---

# Islas de los cerezos

## Intención
Rehacer el mapa de sakura a partir de la lámina de Daniel: islas de roca sobre un mar de nubes, cascadas, pagoda, huertos, aldea y un sakura colosal con balcones.

## Alcance aprobado (27 dic 2026, «Vacío de verdad»)
- 78 × 78 m, cuatro islas (aldea, pagoda, huertos, árbol casa), cinco puentes y el barco volador.
- Caer quita un 10 % de la vida, nunca mata y te devuelve al borde. Los enemigos que caen mueren y cuentan como baja; los jefes vuelven a tierra.
- Siempre de día, aunque la noche de niebla esté encendida. Desde el 27 dic 2026, con ella hay una niebla clara que no oscurece (Daniel): [noche-de-niebla](noche-de-niebla.md).
- Se conservan la dificultad (`FORH`), los pétalos, los voladores y el desbloqueo en la oleada 20 de la ciudad.
- sculta: puentes, muelles, barco, molinos, puestos, torii, vallas, faroles. Blender: terreno, casas, pagoda, árboles.
- Rendimiento: no peor que el bosque anterior.

## Lista
- [x] Trazado (`src/engine/cerezos.js`) y modelos (`models/cerezos/cerezos.glb`, 3,1 MB).
- [x] Dibujo en el juego (bloque «ISLAS DE LOS CEREZOS» de `index.html`).
- [x] Vacío: `cerHold`, `cerEdge`, `cerFall`, `cerKill`, `cerStep`.
- [x] Apariciones en tierra (`cerSpot`), suelo de los arroyos sin agujeros.
- [x] Los zombis cruzan los cinco puentes, suben a los dos balcones y las oleadas acaban en las cuatro islas.
- [x] Los tres jefes que salen aquí te alcanzan de una isla a otra, también el ciempiés.
- [x] **Árboles rehechos** (Daniel: «parece un cilindro feísimo», «las hojas se ven planas y cutres»).
- [x] Textos del juego, dojo, armería, Info y Mesa AR.
- [x] Prueba unitaria (`tests/unit/cerezos.test.js`) y de navegador (`tests/e2e/verify-cerezos.mjs`).
- [ ] Que Daniel lo juegue en su Android y diga qué árbol, isla o puente retocar.

## Cómo están hechos los árboles
- **Tronco (`arbol`, `hebra`, `fundir` en `blender_kit.py`):** de 3 a 8 hebras (según el tamaño) que nacen como raíces, se retuercen juntas y se abren en ramas. Se funden en una malla y encima van surcos de corteza, nudos y musgo.
- **Las hebras adelgazan con el tronco.** Si no, en la cintura se tapan los surcos y vuelve a parecer un tubo.
- **Copa, dos capas (`cerCopa`, `cerHojas`):** una bola oscura por dentro y miles de ramilletes pintados que miran a la cámara y se mecen. Clara arriba, rosa fuerte abajo.
- **Filtro de tinta:** la copa marca su alfa (`SUMIE_LEAF` 0,984). El filtro la perfila en rosa oscuro y no en negro, y le respeta el color.
- **Lo que tapa al rōnin se aparta:** los ramilletes encogen. En los cerezos pequeños el hueco es menor, o se quedaban pelados.

## Lo que costó encontrar
- El trazado guardaba alturas en `Float32`. El redondeo dejaba el cauce de los arroyos sin suelo.
- Andar no debe tirar a nadie. Una excepción para «en el aire» (`leapT`) seguía activa corriendo por el suelo, y los zombis se caían entre huertos y árbol casa.
- Con el jugador en un balcón, el zombi que lo veía desde abajo se quedaba debajo. Ahora sigue el camino andando si estás más de 1,6 m por encima y no hay paso recto.

## En la Mesa AR
- La mesa sujeta el suelo de las islas (10 m) y no el fondo del vacío: `hooks.base` en `src/engine/xr-table.js`.
- El agua se recorta en el borde como el resto (`clipping:true` y los trozos `clipping_planes_*`). Un material propio sin eso flota por la habitación.
- El mar de nubes y el cielo se esconden: el vacío es tu habitación.

## Evidencia
- `node tests/e2e/verify-cerezos.mjs` por partes: carga, vacío, camino, balcones, apariciones, jefes y oleadas, bien.
- `npx vitest run tests/unit/cerezos.test.js`: 10 de 10.
- fps en móvil simulado (CPU ×4, 412×915, 60 zombis), siempre comparando con la ciudad en la misma tanda, porque el número depende de la carga del equipo: con el equipo ocupado, aldea 28, árbol casa 33 y ciudad 17; con el equipo libre y el código final, aldea 66, árbol casa 57 y ciudad 31. El bosque anterior daba 24-26 en la primera tanda.
- Fallos que solo salían a veces, encontrados al repetir las pruebas y arreglados:
  - Zombis que bajaban corriendo de una terraza y caían al vacío (`moveBody`, campo `own`).
  - Zombis que se subían de canto a la barandilla de la escalera y caían. Al balcón bajo no llegaba ninguna tanda entera; ahora suben en 9-18 s.
  - Un bordillo de 5,3 cm al final de un puente dejaba parado a quien cruzaba por el lado (el motor salva 5). Ahora cada punta tiene un peldaño invisible.
  - Pasos de 50-70 cm entre piezas donde el ciempiés se atascaba. Se movieron 13 piezas unos centímetros y el ciempiés trepa si lleva 1,5 s bloqueado.
  - El ciempiés parado para siempre en el borde de un puente: ahora resbala por él (`slideBounds` en `crawlHead`) y, si un empujón lo saca, vuelve. 18 de 18 cruces.
- Lo vigilan `tests/unit/cerezos.test.js`, `tests/unit/worm-boss.test.js` y las partes `camino`, `balcon` y `jefes` de `verify-cerezos.mjs`.
- 38 pruebas de navegador más: puerto, niebla y efectos en gafas se adaptaron al mapa nuevo (el bosque ya no existe y en las islas no hay noche).
- Quest 3 simuladas: `verify-xr.mjs` entera (75 comprobaciones); en `verify-xr-efectos.mjs`, las islas salen de día y con el suelo apoyado en la mesa. La medida del «destello» en la ciudad pasa muy justa y falla algunas veces.
- Capturas a calidad 2: 62-82 llamadas de dibujo y 180.000-306.000 triángulos.

## Sin probar
Android, iPhone y gafas de verdad.

## Siguiente paso
Que Daniel lo juegue (dojo → «Ir a las islas») y diga qué retocar.
