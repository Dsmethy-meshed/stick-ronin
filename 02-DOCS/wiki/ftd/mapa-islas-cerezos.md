---
type: ftd
title: Islas de los cerezos (mapa 1)
description: Sustituye al bosque de sakura por cuatro islas flotantes según la lámina de Daniel, con vacío de verdad entre ellas.
tags: [mapa, islas, vacio, sculta, blender]
author: Slendymax
branch: claude/peaceful-kare-b5e91f
status: en dev, pendiente de que Daniel lo valore
timestamp: 2026-12-29
---

# Islas de los cerezos

## Intención
Rehacer el mapa de sakura a partir de la lámina de Daniel: islas de roca sobre un mar de nubes, cascadas, pagoda, huertos, aldea y un sakura colosal con balcones.

## Alcance aprobado (27 dic 2026, «Vacío de verdad»)
- 78 × 78 m, cuatro islas (aldea, pagoda, huertos, árbol casa), cinco puentes y el barco volador.
- Caer quita un 10 % de la vida, nunca mata y te devuelve al borde. Los enemigos que caen mueren y cuentan como baja; los jefes vuelven a tierra.
- Nunca es de noche, aunque la noche de niebla esté encendida; desde el 29 dic 2026 siempre está atardeciendo. Desde el 27 dic 2026, con ella hay una niebla clara que no oscurece (Daniel): [noche-de-niebla](noche-de-niebla.md).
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
- [x] **Molinos en el agua** (29 dic, Daniel: «no dan al agua, están al lado y giran, no tienen sentido»).
- [x] **Huertos nuevos que se rompen**, con hojas y un cofre de oro al acabar con todos (29 dic, Daniel).
- [x] **Atardecer** (29 dic, Daniel: «haz que la luz de las islas esté en un atardecer»).
- [ ] Que Daniel lo juegue en su Android y diga qué árbol, isla o puente retocar.

## Cómo están hechos los árboles
- **Tronco (`arbol`, `hebra`, `fundir` en `blender_kit.py`):** de 3 a 8 hebras (según el tamaño) que nacen como raíces, se retuercen juntas y se abren en ramas. Se funden en una malla y encima van surcos de corteza, nudos y musgo.
- **Las hebras adelgazan con el tronco.** Si no, en la cintura se tapan los surcos y vuelve a parecer un tubo.
- **Copa, dos capas (`cerCopa`, `cerHojas`):** una bola oscura por dentro y miles de ramilletes pintados que miran a la cámara y se mecen. Clara arriba, rosa fuerte abajo.
- **Filtro de tinta:** la copa marca su alfa (`SUMIE_LEAF` 0,984). El filtro la perfila en rosa oscuro y no en negro, y le respeta el color.
- **Lo que tapa al rōnin se aparta:** los ramilletes encogen. En los cerezos pequeños el hueco es menor, o se quedaban pelados.

## Molinos, huertos y atardecer (29 dic 2026)
**Molinos.** Dos, uno por salto del arroyo. La rueda va dentro del cauce, justo bajo la cascada: el agua le cae en las palas de arriba y las de abajo se hunden 22 cm. Gira hacia donde corre el agua. El eje entra en la casa del molino, con su muela y sus sacos, y al otro lado descansa en un caballete. Hay espuma y salpicaduras. Las ruedas sueltas de antes ya no están.

**Huertos.** Ocho bancales con 135 plantas: coles, calabazas, maíz, arroz y nabos. Se mecen con el viento y se apartan a tu paso.
- **Se rompen** al pisarlas, con el dash y con cualquier golpe tuyo: filo, golpe al suelo, estallidos, disparos. Los enemigos no las rompen.
- Saltan hojas de tinta y trozos (calabaza, maíz, nabo) y queda la planta rota en la tierra.
- Al vaciar un bancal sale `🌱 3/8`. Cuando quedan 8 plantas o menos, brillan para encontrarlas.
- **Todas rotas = un cofre de oro** junto a ti, una vez por partida. No vuelven a crecer en esa partida, y se guarda.
- En el Asedio entre amigos se rompen para todos y cada uno recibe su cofre. En la Cacería solo se rompen, sin premio.
- Dojo: «🌱 Replantar los huertos». Los cofres del dojo ahora se abren (antes el de la campana se quedaba en el suelo).

**Atardecer.** Sol a 30° y de lado, sombras largas y lilas, luz dorada, cielo añil y melocotón, nubes, agua y niebla a juego.

**Dónde está el código**
| Qué | Dónde |
|---|---|
| Sitio de ruedas, bancales y plantas | `CROPS`, `L.crops`, `L.wheels` en `src/engine/cerezos.js` |
| Romper, hojas, cofre, guardar y red | bloque «HUERTOS» de `index.html`: `HU`, `huAt`, `huSeg`, `huBreak`, `huStep`, `huNet`; en la partida, `RUN.hu` |
| Modelos | `molino`, `bancal`, `arrozal` y plantas (`*_r` = rota) en `blender_kit.py`; `rueda`, `apoyo` y `espantapajaros` en `kit_gen.py` |
| Luz | `CER.sol`, `CER.lo`, `CER.hi`, `CER.ink`, `CER.raw`; niebla, `LOOKS[1]` en `src/engine/mist.js` |

**Un golpe nuevo** que no pase por los de siempre tiene que llamar a `huAt` (redondo) o `huSeg` (a lo largo).

## Lo que costó encontrar
- **El estilo tinta no hace caso al color de la luz**, solo a su fuerza. Por eso el naranja del sol no llegaba al suelo. Ahora cada mapa puede dar un color a la luz y otro a la sombra (`INKS.u.hi`, `INKS.u.lo`; neutros en los demás mapas).
- **Zombis que se caían solos (29 dic 2026):** al bajar por su pie un escalón pegado al borde, resbalaban por la pared o pasaban a muñeco y rodaban fuera (1 de cada 280 al cruzar). Ahora el centro del cuerpo no sale de tierra, junto al vacío bajan derechos (`cerRim`) y, si aun así resbalan, vuelven al último sitio firme (`ltX/ltY/ltZ`). Quien sale despedido por un golpe sigue cayendo. Prueba: `ONLY=escalon`.
- **Con el sol bajo, los tejados salían rayados** por su propia sombra. Se arregla con `CER.nb`, solo en este mapa.
- **Lo que está en `mistFx` o en los `fx` de `SUMIE` brilla con la niebla.** Las hojas parecían luciérnagas, así que se dibujan aparte (`pMatL`, partículas con `nl:1`).
- El trazado guardaba alturas en `Float32`. El redondeo dejaba el cauce de los arroyos sin suelo.
- Andar no debe tirar a nadie. Una excepción para «en el aire» (`leapT`) seguía activa corriendo por el suelo, y los zombis se caían entre huertos y árbol casa.
- Con el jugador en un balcón, el zombi que lo veía desde abajo se quedaba debajo. Ahora sigue el camino andando si estás más de 1,6 m por encima y no hay paso recto.

## En la Mesa AR
- La mesa sujeta el suelo de las islas (10 m) y no el fondo del vacío: `hooks.base` en `src/engine/xr-table.js`.
- El agua se recorta en el borde como el resto (`clipping:true` y los trozos `clipping_planes_*`). Un material propio sin eso flota por la habitación.
- El mar de nubes y el cielo se esconden: el vacío es tu habitación.

## Evidencia
- `node tests/e2e/verify-cerezos.mjs` por partes: carga, vacío, camino, balcones, apariciones, jefes y oleadas, bien.
- Partes nuevas `cultivos` (15 comprobaciones) y `luz` (2), bien.
- `npx vitest run tests/unit/cerezos.test.js`: 12 de 12 (nuevas: ruedas dentro del agua y plantas en su bancal).
- 29 dic: bien también tinta, sombras, niebla, dojo, voces, gafas (simulador) y Asedio entre amigos en las islas (`MAP=1`). En gafas, la comprobación «destello» falló una vez y pasó al repetirla.
- Fluidez el 29 dic, móvil simulado y misma tanda: ciudad 45 fps, aldea 61, árbol 50, huertos 52.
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
Que Daniel lo juegue (dojo → «Ir a las islas», isla de los huertos) y diga si le gusta el atardecer y si los huertos se rompen a gusto.
