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

## Reglas
- Lo tuyo, en el color de su bendición (`inkHue`); lo de los enemigos, en rojo (`ringE`).
- Un material nuevo de efectos se añade a la lista `fx` de `SUMIE.init`; si no, el filtro lo pone gris.
- Un efecto nuevo se hace con `INKV`; no se crean mallas ni conos nuevos.
- Los avisos de peligro van con `pri:1`: entran aunque el tope esté lleno. Su borde exacto lo siguen pintando las líneas del juego, y la tinta lo rellena.
- Un estado es un dibujo. No se apilan varios para decir lo mismo.
- Topes: 170 dibujos en móvil y 260 en PC. Con calidad baja, solo lo principal. Con Destellos apagado o movimiento reducido, los momentos grandes son más sencillos.
- En la Mesa AR se dibujan solo dentro de la ventana.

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
- [ ] Android de Daniel y gafas de verdad.

## Siguiente paso
Que Daniel vea en el móvil los destellos y las dos legendarias especiales, y diga si quiere más o menos.
