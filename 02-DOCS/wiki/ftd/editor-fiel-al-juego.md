---
type: ftd
title: El editor enseña lo que hace el juego (R1)
description: Reproductor único de animaciones, toques, física, ataque corriendo y huecos nuevos del editor.
tags: [editor, animacion, fisica, r1]
timestamp: 2026-12-23T23:30:00+01:00
---

# El editor enseña lo que hace el juego

**Lo pidió Daniel (23 dic 2026):** «Dale con la r1». Y durante el trabajo: codos activados de serie, y arreglar la física estilo Cascadeur.

## Qué cambia
- **Un reproductor para los dos** (`src/engine/anim-sample.js`, `window.SRKF`): curvas, pies clavados, codos, física y mezcla al correr. El editor y el juego llaman a la misma función.
- **Toques:** menos de 8 píxeles elige y no mueve. Volver a tocar pasa al siguiente punto amontonado.
- **Codos y rodillas:** puntos a la vista de serie, con su botón «Codos».
- **Física:** las claves mandan; entre ellas se añade el peso del cuerpo y del arma. En pausa, el muñeco de color enseña el resultado. «Arcos» y «Pies» van siempre puestos y ya no tienen botón. «Aplicar física a claves» se quitó: ya no hace falta.
- **Quieto / Corriendo** (`#moBar`): el ataque sobre la carrera de verdad de esa arma. El mando «Brazos … Cuerpo» (`SRKF.layerAt`) decide cuánto cuerpo pone el ataque.
- **Huecos nuevos** (`KF_ACT`, `actClip`, `deadAct` en `index.html`; `ACTS`, `newAct` en `editor.html`): `dash`, `jump`, `land`, `stop`, `hitl`, `hith`, `death`, `exec`. Están en «General», valen para todas las armas y nacen con una postura de partida. Vacío = lo de siempre.
- **Pantalla nueva (r1-5).** Boceto `02-DOCS/raw/bocetos/2026-12-23-editor.png`; Daniel: «Sí, constrúyelo».
  - Arriba, una fila: el arma (tocarla enseña las demás) y sus ataques con nombre corto.
  - Sobre el muñeco: Mover/Rotar, Codos, Física, «Más» y Jugar. En «Más», los otros doce.
  - Las pestañas suben su panel y otro toque lo cierra. Tumbado, van en columna a la derecha.
  - El centro de los ejes vuelve a la vista libre.
  - La cámara se aleja lo justo para que se vea el cuerpo entero (`FIT`, en `resize`).

## Reglas de los huecos
- El movimiento lo manda el juego; de la animación solo cuenta la altura.
- El dash se estira a lo que dura el dash. El salto acaba al tocar suelo. El aterrizaje pide 0,25 s en el aire.
- Golpe fuerte: quita al menos el 12 % de la vida máxima.
- La muerte se juega entera y se queda en la última postura. En el asedio y la Cacería sigue cayendo el muñeco suelto.
- La ejecución se juega como un ataque, con sus golpes y efectos.

## Comprobado
- [x] `verify-editor-juego`: 79 animaciones y 45 ataques jugados, 0 cm.
- [x] `verify-editor-toques`.
- [x] `verify-editor-corriendo`: 33 ataques; tronco y brazos 0,3 cm como mucho. Las piernas pueden ir hasta 12,6 cm a destiempo un instante, al clavar o soltar un pie.
- [x] `verify-editor-huecos`: cada hueco se crea con el dedo y se ve en el juego.
- [x] Arrastre con la CPU ×4: guardar cuesta unos 15 ms. Con física se rehace cada 150 ms (`SRKF.HOLD`).
- [x] `verify-editor-pantalla`: seis tamaños. El muñeco ocupa el 78 % en vertical y el 69 % tumbado (54 % y 40 % con un panel abierto). Nada cortado, montado ni encima del cuerpo.
- [x] Prueba de Daniel (24 dic 2026): «Se ve igual».

## Efecto en el combate
El alcance cambia un poco porque ahora los arcos son iguales en los dos sitios. El área barrida queda entre ×0,93 y ×1,21 según el golpe. Las que más cambian: Tekkō combo 3 (×1,21), Ōdachi cargado 2 (×1,12) y Kama combo 2 (×1,11). En el aire llegan más lejos la Kama (1,35 → 1,52 m) y el Tekkō (1,52 → 1,75 m).

## No enseñado por el editor
Al golpear el suelo corriendo (Tekkō cargado, Kanabō mazazo), el juego hunde la cadera hasta 18 cm por el impacto. El editor no lo dibuja y la prueba corta ahí.

## Pendiente
Lo que la especificación `sdd/specs/editor-navegacion.md` pedía y no estaba en el boceto: pestañas comunes con shaders y modelo (A4), aviso de cambios sin guardar en modelo (A5) y acceso desde el juego (A6).
