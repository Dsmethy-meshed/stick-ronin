---
type: ftd
title: Efectos de tinta con el estilo de la lámina de Daniel
description: Todos los efectos del juego y del editor salen de una sola hoja de dibujos de tinta (SRINK). Sustituye a los conos, esferas y anillos de antes y a los nueve efectos de Effekseer.
tags: [ftd, vfx, tinta, estilo]
timestamp: 2026-12-26T15:00:00+01:00
---
# Efectos de tinta

## Intención (Daniel, 25 dic 2026)
«Re hazme todos los vfx de nuevo también» y «¿no puedes hacer vfx más trabajados? Como así», con una lámina de seis estelas: tajo, tajo pesado, corte ascendente, torbellino, estocada e impacto. Paleta: negro sumi, carmesí, bermellón, gris de aguada y papel.

## Alcance
- **Entra:** estelas, golpes, sangre, chispas, polvo, humo, ondas, dash, poderes, estados de los enemigos, zonas, veneno, avisos de peligro, señales y los nueve momentos grandes. El editor enseña lo mismo.
- **No entra:** daño, alcance, ritmo, botones, animaciones y mapas. Tampoco la ceniza ni los pétalos del decorado, que solo cambian de dibujo.

## Cómo está hecho
- **Dibujos:** `python tools/vfx/tinta.py` los genera por código (sin imágenes de otros) en `assets/vfx/tinta/`: `trazo.webp` (la pincelada) y `manchas.webp` (32 dibujos, 4 × 8). Con `--ver X.png` los pinta en papel para mirarlos. Rojo = tinta que queda; verde = negro; azul = tono, de carmesí a bermellón. Al secarse se borra primero donde hay poca tinta.
- **Módulo:** `src/engine/ink-vfx.js` → `engine/ink-vfx.js` (`SRINK`), el mismo en el juego y en el editor.
  - `ribbon`: la estela. Punta afilada, cola en hebras, vetas negras. La rareza y el afilado del arma se siguen reconociendo.
  - `stamps`: dibujos sueltos en una sola llamada. `add` los deja vivir; `put` dura un fotograma.
  - `points`: las partículas, cada una con su dibujo.
  - `recipes`: `stroke` (el dibujo de cada golpe), `slam`, `ring`, `bolt`, `zone`, `state`, `peril`, `hero`…
  - `hitKind` y `hitAt`: deciden qué dibujo toca mirando cómo se mueve la hoja, así que un golpe nuevo del editor ya tiene el suyo sin tocar nada.
- **En `index.html`:** `INKV` (todo) e `INKG` (charcos, por debajo). `hvfx` llama a `INKV.hero`.

## Transparencia y color (26 dic 2026)
**Daniel:** «Yo los haría algo transparentes, los efectos tapan demasiado en pantalla qué está pasando, y no sé si le has metido variación de color según el estilo de bendición que eliges».

- **Transparencia:** los números están en `OPA` (`src/engine/ink-vfx.js`): estela y dibujos 0,5, partículas 0,65, suelo 0,8. Con más de 16 dibujos a la vez se aclaran solos (`crowd`). `full:1` = no se aclara: avisos de peligro, señales de estado y columnas de luz de cofres y botín.
- **Medido con una horda encima:** detrás de un efecto se veía un 19-38 %; ahora, alrededor del 50 %. Lo tapado del todo baja del 5-8 % de la pantalla al 1-3 %.
- **Color:** `inkSrc()` dice qué acción pinta e `inkHue(ranura)` da su color. Ataque, cargado, especial, dash y esquiva perfecta usan cada uno el de su bendición. Cargado y especial sin bendición toman el del ataque; dash y esquiva, el rojo de siempre. Con fusión, el de la fusión. Arma despierta, oro.
- **El filtro de papel se comía el color:** `sumie-post.js` volvía gris casi todo y convertía el naranja del fuego en rojo. Ahora los efectos dejan su huella en el canal alfa (`fxMask`, materiales de `SR.fx`) y el filtro les devuelve su color (`SUMIE_FX_KEEP` 1,5). El estilo «Puro B/N/R» los sigue dejando sin color, como dice su nombre.
- **Los enemigos, siempre en rojo:** sus ondas usan `ringE`, nunca el color de tu bendición.

## Destellos del arma (26 dic 2026)
**Daniel:** «si el arma es común nada, si es rara algunos destellos azules muy pocos, si es épica morados y si es legendaria que la estela se mezcle con un poco del color de la bendición y deje como destellos divinos; también si el afilado deja más destellos o no, e invéntate algo interesante para una legendaria divina y una legendaria terrorífica».

| Rareza | Destellos |
|---|---|
| Común | Ninguno |
| Rara | Azules, unos 5 por combo |
| Épica | Morados, unos 13 por combo |
| Legendaria | Dorados y del color de la bendición, unos 18 por combo. El filo mezcla luz dorada con ese color |

- **Afilado:** cuanto mejor, más destellos (Mala ×0,5 … Letal ×1,8, Divina ×2,2).
- **Legendaria Divina, «Amanecer»:** una luz corre por la estela, que es más transparente que las demás, y deja un hilo de oro. Los destellos suben al cielo. El golpe final abre una corona de rayos de sol.
- **Legendaria Terrorífica, «Hambre»:** se abren ojos en la estela. El arma se traga los destellos, morados y negros. El golpe final deja un zarpazo de tres garras.
- **Remate:** sale en el último golpe del combo, un cargado o un picado, una vez por golpe.
- **Armas a distancia:** los suelta el disparo.
- **Números:** `GLINT` en `src/engine/ink-vfx.js`. Tope de 22 vivos en PC y 14 en móvil. Con Destellos apagado o movimiento reducido, ninguno.
- **Solo es dibujo:** no cambia daño, alcance ni ritmo, y no gasta el azar de la partida.
- **Cuánto tapan:** con una horda, lo nuevo suma menos de 1 punto. La Divina ya tapaba más que la común (3,2 % frente a 1,8 %), porque pega más lejos.
- **Editor:** usa la misma estela, pero sin rareza, así que no enseña destellos.

## Las láminas de cada arma (27 dic 2026)
**Daniel:** mandó la lámina del kanabō en seis versiones y dijo «prosigue con el resto de armas» y «haz de nuevo el modelado del kanabō». La de la katana la había mandado antes.

- **La idea común:** arco abierto en vez de anillo cerrado, filo casi blanco que quema, el color pegado a él y pinceladas secas hacia dentro. El centro queda limpio.
- **Mazazo:** media luna abierta por tu espalda, grietas con luz y piedras que saltan. Los anillos cerrados son solo de los enemigos.

| Versión | Qué añade |
|---|---|
| Común | Nada más |
| Rara | Chispas azules de cuatro puntas |
| Épica | Borde de energía violeta con púas |
| Legendaria | Segundo filo de oro |
| Divina, «Amanecer» | Todo oro, columnas de luz y un sol en el golpe |
| Terrorífica, «Hambre» | Tinta negra y violeta con ojos, y tres garras hacia delante |

| Arma | Cómo se reconoce |
|---|---|
| Katana | Estela fina y arco afilado |
| Kanabō | Estela gruesa y rota, y grieta en cada golpe |
| Nitō | Dos cortes en cruz |
| Ōdachi | Estela larga y polvo |
| Naginata | Solo pinta la punta, con un arco pequeño |
| Tekkō | Estallido corto en el puño |
| Kusarigama | Látigo fino y espiral |
| Kama | Estela en tres tiras y tres zarpazos |
| Yumi | Flecha con estela recta y anillos de aire |
| Tanegashima | Fogonazo y bala con estela |
| Shuriken | Estela corta que gira |
| Ofuda | Sus talismanes, sin cambios |

- **Números:** `FORM` (forma de cada arma) y `look(rareza, afilado, color)` en `src/engine/ink-vfx.js`. El juego lo da en `INKV.look`. La hoja tiene 52 dibujos: del 32 al 43 son de luz (el canal verde es lo que quema), del 44 al 47, piedras, y del 48 al 51, tres hojas y una brizna (plantas de los huertos). En las partículas, el decimal del dibujo lo aplasta: así una hoja gira al caer. Lo que no deba brillar con la niebla lleva `nl:1`.
- **Modelos del resto de armas** (Daniel: «sigue con todo el resto de armas basándote en lo que ya hemos hecho»): `src/engine/armas.js`. Mismo estilo que el kanabō: pocas caras, hierro oscuro, filo claro, hueso, cordón rojo y contorno de tinta. El nitō estrena espadas propias (mango negro y guarda cuadrada); antes era la katana repetida. Estrellas, kunai, flechas y hoces lanzadas tienen su forma; antes eran dos palitos cruzados. Iconos de forja y armería a juego. Mismo largo, agarre y golpes.
- **Armas del suelo** (Daniel: «deje clara solo la silueta del arma… tintadas del color de su rareza y punto»): cada una es su silueta plana, de un solo color, siempre de cara a la cámara y con un vaivén suave; las dobles, cruzadas. La común va en gris tinta de día, porque su beis se pierde en el suelo. Un haz de luz fino marca el sitio. Hojas anchas, cuerda del arco y talismanes separados están exagerados para que se reconozcan de lejos. Se cogen igual que siempre.
- **Modelo del kanabō:** `src/engine/kanabo.js`: ocho caras, remaches claros, aros, mango rojo trenzado y anilla. Mismo largo y mismo agarre.
- **Kanabō del Ō-oni** (Daniel: «sí, rehaz también el del Ō-oni»): `models/src/kanabo/kanabo_gen.py`, se genera con `python models/tools/criaturas.py kanabo`. Mismo estilo, más gordo, con seis filas de pinchos y una púa en la punta. Mide los 2,7 m de siempre: sus golpes no cambian.
- **Fallo antiguo, arreglado:** con dos armas (nitō y kama) la estela salía a trozos, porque los puntos de las dos manos llegan mezclados.
- **Solo es dibujo:** no cambia daño, alcance, ritmo ni animaciones.
- **Editor:** misma forma por arma, sin rareza.

## Reglas
- Lo tuyo, en el color de su bendición (`inkHue`); lo de los enemigos, en rojo (`ringE`).
- Un material nuevo de efectos se añade a la lista `fx` de `SUMIE.init`; si no, el filtro lo pone gris.
- Un efecto nuevo se hace con `INKV`; no se crean mallas ni conos nuevos.
- Los avisos de peligro van con `pri:1`: entran aunque el tope esté lleno. Su borde exacto lo siguen pintando las líneas del juego, y la tinta lo rellena.
- Un estado es un dibujo. No se apilan varios para decir lo mismo.
- Topes: 170 dibujos en móvil y 260 en PC. Con calidad baja, solo lo principal. Con Destellos apagado o movimiento reducido, los momentos grandes son más sencillos.
- En la Mesa AR se dibujan solo dentro de la ventana. **La cámara de las gafas lleva la escala de la mesa (×45):** un dibujo que use `camera.matrixWorld` para saber su tamaño tiene que quitarla (`draw` de `stamps` lo hace).
- En la mesa van un 20 % más grandes y tapan más (`INKAR` en `index.html`): el rōnin mide 3-4 cm.
- A la tarjeta gráfica solo se manda lo que se ve (`SRINK.send`), nunca la lista entera.

## Effekseer
El juego ya no lo carga: sus nueve efectos no casaban con la lámina y costaban 1,5 MB de descarga. Borrado del todo el 25 dic 2026, con el sí de Daniel: el motor, sus nueve efectos, su conversor, su prueba y el enganche `afterScene` de `sumie-post.js`. Si hiciera falta, está en el historial de git (hasta `2f7002b`).

## De paso: dos fallos de la ciudad
Los encontró la batería al cambiar el azar de los recorridos. Ya estaban en la versión anterior.
- **El motor de choques te lanzaba a través de un muro** (hasta 8,8 m en un paso) si estabas a ras del borde de una terraza y subiendo. Ahora un choque nunca aparta más de 30 cm de lo andado (`PUSH_MAX`, `nearlyFree` en `src/engine/physics.js`).
- **Aparecer donde la espada** (especial de la katana) podía dejarte en un muro o fuera del mapa. Sin sitio libre, te quedas donde estabas.

## Comprobación
- [x] `verify-ciudad.mjs`: choques y apariciones por toda la ciudad. La versión anterior falla en las dos.
- [x] `tests/unit/ink-vfx.test.js`: cada golpe reconoce su dibujo, topes, sin números rotos.
- [x] `tests/e2e/verify-tinta.mjs`: los dibujos salen en el juego y en el editor, desaparecen y los avisos entran siempre.
- [x] Capturas de los cinco mapas, de una horda con todos los estados y del editor.
- [x] Fluidez en este PC (móvil simulado, procesador ×4, oleada 6, 60 zombis): 39-44 fps ahora y 38-39 antes.
- [x] 26 dic: `verify-tinta.mjs` mide con una horda cuánto se ve a través, el color de las cinco acciones, el de las ocho bendiciones con el filtro puesto y las ondas de jefe rojas. La versión anterior falla.
- [x] 26 dic: 509 pruebas rápidas y 33 pasadas del navegador, sin fallos. Fluidez en este PC (móvil simulado): 37 fps ahora y 32 antes, en la misma sesión.
- [x] 26 dic: `verify-destellos.mjs`: cuántos, de qué color, afilado, las dos especiales, ajustes, azar y cuánto tapan. La versión anterior falla.
- [x] 26 dic: 516 pruebas rápidas y 34 pasadas del navegador, sin fallos. Fluidez en este PC (móvil simulado): 39 fps ahora y 40 antes, dentro de lo que varía la medida.
- [x] 27 dic: `verify-laminas.mjs`: las seis versiones del kanabō, la firma de cada arma, los disparos y la estela a dos manos. La versión anterior falla en 23 puntos. 555 pruebas rápidas y 39 pasadas del navegador, sin fallos. Fluidez en este PC (móvil simulado, legendaria Divina): kama 29 fps ahora y 25 antes; kanabō 34 ahora y 36 antes (media de 5 medidas que van de 27 a 40, así que no se distingue de la variación).
- [x] 27 dic: `tests/unit/kanabo-ooni.test.js`: tres colores, mismo largo, mango en la mano y pinchos que salen. El modelo de antes falla en cuatro de cinco. Capturas del jefe andando y golpeando. 560 pruebas rápidas y 39 pasadas del navegador, sin fallos.
- [x] 27 dic: `tests/unit/armas.test.js`: cada arma mide lo de siempre, piezas cerradas, filo claro delante, cuerda y boca del cañón en su sitio. Capturas de las doce en la mano, en acción, en el editor y de los iconos. 622 pruebas rápidas y 39 pasadas del navegador, sin fallos. Fluidez en este PC (móvil simulado, media de 2 medidas): kunai 43 fps ahora y 45 antes; nitō 39 ahora y 34 antes: igual, dentro de lo que varía.
- [x] 27 dic: armas del suelo: `armas.test.js` (silueta plana, ligera, de cara a la cámara, las doce distintas y al día con los modelos) y `verify-laminas.mjs` (salen las doce, se van al cogerlas y la rareza se distingue con el filtro de tinta y en la noche de niebla). Capturas de día, de noche y en calidad baja. 644 pruebas rápidas y 40 pasadas del navegador, sin fallos (la de la malla y la Mesa AR fallaron una vez con el equipo cargado; a solas pasan). Coste de seis armas en el suelo: 507 triángulos y 7 dibujados, frente a 9.408 y 14 con el modelo entero. Fps con siete, por turnos en la misma partida (móvil simulado, CPU ×4): de día 18,9 con ellas y 20,0 sin ellas, y 18,5 y 17,3 en la segunda medida; de noche 17,6 y 19,8, y 17,7 y 19,3.
- [x] 27 dic, Mesa AR: los que miran a la cámara (estallidos, sangre, destellos, impactos) salían 45 veces más grandes, fuera de la ventana, y no se veían. `verify-xr-efectos.mjs` mira los píxeles en las gafas simuladas; la versión de antes falla. Aligerados: seis armas en el suelo, 4 llamadas de dibujo en vez de 14 (los dos ojos), y sin partículas no se envía nada (antes, unos 95 KB por imagen).
- [ ] Android de Daniel y gafas de verdad.

## Siguiente paso
Que Daniel vea en el móvil cada arma y diga cuál retocar.

## Vuelta del 28 dic 2026
**Daniel:** «los VFX son malísimos».

- **Tajo:** pincelada negra, filo blanco y el color de la bendición solo junto al filo. Dura 0,22 s (antes 0,3). El giro ya no repite arcos encima de la estela.
- **Impacto:** `INKV.hit`, un fogonazo blanco y la raya del corte durante 0,12-0,16 s. Como mucho 4 por paso.
- **Sangre:** menos gotas, más pequeñas y oscuras; manchas con borde suave y tope de 420 (antes 1200).
- **Arreglado:** las manchas enseñaban trozos de otros dibujos. Las filas de la hoja salen de `SRINK.ROWS`, nunca de un número fijo.
- **Filtro de papel:** donde hay un efecto manda su propio color y no se dibuja contorno negro (`cover` en `sumie-post.js`).
- **No cambia:** daño, alcance, ritmo, avisos de peligro ni lo que añaden la rareza y el afilado.
