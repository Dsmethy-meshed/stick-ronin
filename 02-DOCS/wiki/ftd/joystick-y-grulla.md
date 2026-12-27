---
type: ftd
title: Joystick que se queda empujando y límite de la grulla
description: En iPhone el joystick táctil se quedaba bloqueado hasta recargar, y la grulla de la ofuda podía no acabar nunca. Causas, arreglo, límite nuevo (8 s y de 3 a 6 básicos) y pruebas.
tags: [ftd, bug, tactil, ios, ofuda]
timestamp: 2026-12-27T12:15:00+01:00
---
# Joystick bloqueado y límite de la grulla

## Lo que contaron (Daniel, 27 dic 2026)
- iPhone 13 Pro Max: tras un rato, el joystick se queda empujando solo. Ni el menú ni salir del navegador lo arreglan.
- Ofuda: alguien montó la grulla, abrió el menú a medio vuelo y la grulla ya no se acababa.

## Causas
| Fallo | Causa |
|---|---|
| Joystick | `joy` solo se borraba con `pointerup` o `pointercancel` de ese dedo. Si el aviso no llega, se queda para siempre: un toque nuevo no puede cogerlo (`!joy`), y ni la pausa ni salir de la página lo tocaban. |
| Por qué no llega | En iOS 27, Safari deja de mandar avisos de un dedo que pasa a ser gesto del sistema, sin `pointerup` ni `pointercancel` ([arreglo de Flutter del mismo fallo](https://flutter.googlesource.com/mirrors/flutter/+/b4f79899379349bd12b9bc3ca0c70ed9bea18e65)). Encaja con lo contado, pero no se ha visto en un iPhone. |
| Grulla | `craneStep` miraba la rareza del arma en cada paso. Al subirla a Legendaria a medio vuelo (menú del dojo), los 2 s pasaban a «sin límite». |
| Grulla en una sala | Con el menú abierto la partida sigue, pero el tiempo de la grulla se paraba. |

## Arreglo (`index.html`)
- [x] `FING`, `fGrab`, `fDrop`, `fSync`: cada dedo que agarra joystick, cámara o botón se apunta y se suelta en cuanto no está en `e.touches`.
- [x] `fAll`: la pausa, salir de la página y perder la ventana lo sueltan todo, también las teclas en PC.
- [x] Mismo fallo con mando: la cruceta soltada dentro de un menú se quedaba pulsada.
- [x] La grulla guarda al montar lo que dura (`P.crane.T`). Cambiar el arma puede acortarla, nunca alargarla. En una sala el tiempo cuenta con el menú abierto.

## Límite de la montura (Daniel, 27 dic 2026)
«Y limita la grulla». «Podemos hacer que después de mandar 3 básicos te bajes obligado y lances la grulla».

Se acaba con lo primero que pase (`CRN`):
- [x] **Básicos** (`n`): 3, 4 Rara, 5 Épica y 6 Legendaria; al soltar el último saltas y la montura sale contra el enemigo más cercano. Vale también para Abe-ryū. Empezó siendo 3 para todas; ese mismo día Daniel pidió que la rareza diera más (ficha [ofuda-equilibrio](ofuda-equilibrio.md)).
- [x] **Tiempo** (`t`): 2 s, 3 Rara, 4,5 Épica y 8 Legendaria, que antes no tenía límite. El 8 lo propuso Claude.
- [x] **Descanso** (`rest`): 3 s por cada 8 volados. La recarga empieza al montar (5,8 s en Legendaria), así que sin esto se podría volver a montar en cuanto bajas. Común, Rara y Épica conservan su recarga, salvo con mucha velocidad de recarga.
- [x] Fuera `nofx`: quitaba los efectos de las bendiciones desde el cuarto básico, y la montura acaba como mucho en el sexto.
- [x] Ayuda del arma y hoja de equilibrio («Progreso», filas 50 y 51).

## No tocado
Botones, daño, velocidad, altura y `main` (Daniel, 27 dic 2026: solo `dev`). En la Cacería los especiales no tienen recarga: allí se puede volver a montar enseguida.

## Comprobado
- [x] `node tests/e2e/verify-dedos.mjs`. Joystick y menú: con el código de antes fallan 12. Límite de la montura: con el de antes fallan 6. Imita el aviso perdido tirando `pointerup`, `pointercancel` y también `touchend`.
- [x] Arreglo del joystick: 530 unitarias y `verify-` all, talismanes, dojo-c2, cargados, paredes, contratos, c2, ciudad, chest y despertar.
- [x] Límite: 538 unitarias y `verify-` monturas, talismanes, cargados, dojo-c2, c2, despertar, all y ciudad.
- [ ] `verify-xr`: no se pudo pasar, faltan `iwer` y `@iwer/sem` en el equipo.
- [ ] Un iPhone de verdad.

## Siguiente
Que quien sufrió lo del joystick lo pruebe en el enlace de `dev`, y que Daniel pruebe la montura: si 8 s y de 3 a 6 básicos se sienten bien.
