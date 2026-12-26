---
type: ftd
title: Joystick que se queda empujando y grulla sin fin
description: En iPhone el joystick táctil se quedaba bloqueado hasta recargar, y la grulla de la ofuda podía no acabar nunca si se abría el menú a medio vuelo. Causas, arreglo y pruebas.
tags: [ftd, bug, tactil, ios, ofuda]
timestamp: 2026-12-27T00:26:00+01:00
---
# Joystick bloqueado y grulla sin fin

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

## No tocado
Duraciones de la grulla: 2 s, 3 Rara, 4,5 Épica y **sin límite Legendaria** (decidido el 30 nov 2026). Botones, daño y `main`.

## Comprobado
- [x] `node tests/e2e/verify-dedos.mjs`: 17 comprobaciones. Con el código de antes fallan 12. Imita el aviso perdido tirando `pointerup`, `pointercancel` y también `touchend`.
- [x] 530 unitarias y `verify-` all, talismanes, dojo-c2, cargados, paredes, contratos, c2, ciudad, chest y despertar.
- [ ] `verify-xr`: no se pudo pasar, faltan `iwer` y `@iwer/sem` en el equipo.
- [ ] Un iPhone de verdad.

## Siguiente
Que quien lo sufrió lo pruebe en el enlace de `dev`. Daniel decide si la Legendaria lleva tope.
