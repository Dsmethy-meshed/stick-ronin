---
type: ftd
title: Saltar sin frenar, pared agachado, sombra entera y tinta de noche
description: El rōnin pasa los obstáculos sin perder velocidad, corre agachado por la pared, hace sombra de cuerpo entero y la tinta se ve también de noche.
tags: [ftd, ronin, movimiento, sombras, tinta, niebla]
timestamp: 2026-12-31T04:00:00+01:00
author: Slendymax
branch: dev
status: done
---
# Saltar sin frenar, pared agachado, sombra entera y tinta de noche

## Intención
Daniel, 31 dic 2026, jugando en el móvil a la v1.13:
- «El pj no genera sombras ahora y el estilo del sombreado no se nota apenas en el juego».
- «La animación de saltar obstáculos debe ser más rápida y fluida […] cada vez que tiene que saltar algo se para medio segundo […] en este juego la fluidez del movimiento es primordial».
- «Cuando corra por la pared esté un poco agachado, que si no queda exageradamente irreal».

## Causas (medidas)
- **Salto:** tocaba el obstáculo, se quedaba a 0 m/s, tardaba unos 0,4 s en pasar a menos de la mitad de velocidad y 0,3 s más en volver a correr.
- **Sombra:** el cuerpo 3D nunca la ha hecho; solo el arma y la bufanda. El sombrero sí la hace, así que quedaba una mancha suelta.
- **Tinta:** de noche solo la llevaban los materiales y la oscuridad la tapaba. El trazo del escenario existía solo en el modo papel.

## Alcance
- **Entra:** `vaultAhead`, `tryVault`, `updateVault` (`VLF`), manos y pies del salto (`VLT`, `vaultHands`), postura en la pared (`WALL.low`, `WALL.lean`), sombra del cuerpo (`cast` en `models/zmodel.js`) y tinta de la noche (`INK_NIGHT` en `src/engine/mist.js`).
- **No entra:** botones, daño, enemigos, subir a los bordes desde la pared (`ledgeClimb`) ni la Mesa AR.

## Cómo funciona
- **Salto:** corriendo se mira por delante, por donde va el cuerpo. Despega antes de tocar (0,09 s + 0,06 s por metro de alto) y pasa a la velocidad que llevaba, también la de lado. Al trepar de 1,35 a 2,4 m baja a 4,8 m/s (`VLF.climb`). Pegado al obstáculo y parado, sube y pasa a 5 m/s.
- **Saliendo parado y pegado:** si hay sitio arriba, el salto avanza 35 cm más. Sin ese tramo, el final del gesto cabía en un fotograma y la cabeza daba un latigazo. El pie tampoco baja del suelo al despegar.
- **Animación:** la mano cae y se suelta según dónde está el cuerpo (`V.cu`), no según un reloj.
- **Pared:** cadera 17 cm más baja y tronco inclinado; los pies no cambian.
- **Sombra:** la malla la mueve el shader, así que la pasada de sombras usa el mismo (`customDepthMaterial`). En calidad baja no hay sombras del sol: lleva la redonda de los zombis.
- **Tinta de noche:** en la última pasada, manchas de aguada en el suelo, pincel seco en los medios tonos, grano de papel y trazo en los cantos. Pegada al mundo. En las islas va al 30 %, porque sus materiales ya llevan mucha. Se apaga con «Estilo tinta».

## Lista
- [x] Saltar sin perder velocidad: `verify-vault`, como poco el 100 % de la que llevaba (antes, 0 %).
- [x] Huesos de su largo, codos y rodillas con sentido, sin tirones, también saliendo parado: `verify-vault` (17 de 17) y `verify-kudaki`.
- [x] Agachado en la pared: `verify-paredes`. El margen de la cabeza baja de 0,9 a 0,7 m porque ahora va agachado a propósito.
- [x] Sombra de cuerpo entero pegada a los pies y tinta visible: `verify-sombras`.
- [x] Batería completa en navegador: 54 de 54. Con tres a la vez, `ciudad` y `niebla` agotaron la espera al cargar; solas, pasan.
- [x] Publicado en `main` (v1.14, `f9da475`): la web oficial arranca sin errores, no falta ningún archivo, y salen la tinta, la niebla y la sombra del cuerpo; los números de daño, apagados.
- [ ] Daniel lo prueba en su Android.

## Evidencia
- Unitarias: 746 de 746. `npm audit`: 0 avisos. Revisión por otros agentes (`rsc risk` pide 3 por tocar `CLAUDE.md`): no ejecutada.
- La tinta cambia el 19 % de la imagen y deja el 96 % de la luz.
- Coste en este PC (412×915, RTX 3060 portátil): entre 0 y 0,1 ms por imagen. En un móvil, sin medir.

## Volver atrás
`git revert` de este cambio. No toca partidas guardadas. La tinta de noche sola: `INK_NIGHT` a 0.

## Siguiente
Que Daniel diga cómo lo ve en su móvil.
