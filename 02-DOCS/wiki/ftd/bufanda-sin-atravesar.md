---
type: ftd
title: La bufanda no atraviesa al rōnin
description: La cinta roja choca con el cuerpo de verdad (cápsulas pegadas a los huesos) y nace de un pañuelo al cuello, en vez de brotar de la piel. Cómo se mide y qué tocar si cambia el modelo.
tags: [ftd, protagonista, fisica, visual]
author: Slendymax
branch: dev
status: in-progress
timestamp: 2026-12-31T00:30:00+01:00
---
# La bufanda no atraviesa al rōnin

## Intención (Daniel, 31 dic 2026)
«ten en cuenta que la bufanda atraviesa a nuestro muñeco y se ve fatal, arregla eso antes de hacer otro vídeo».

## Por qué pasaba
- La bufanda eran 8 puntos con gravedad y **ninguna colisión** con el cuerpo.
- Colgaba de un punto a 5 cm del centro del cuello, dentro de la carne: salía de la piel de la espalda, se hundía en el costado y asomaba por el vientre.
- Medido sobre la malla ya doblada, en 11 movimientos: entre el 9 % y el 24 % de la cinta estaba dentro del cuerpo, hasta 9,5 cm.

## Alcance
- **Entra:** la bufanda del protagonista 3D, en el juego y en la Mesa AR (sigue el tamaño del cuerpo).
- **No entra:** la del muñeco de palos, los adornos de las transformaciones, daño, ritmo ni `main`.

## Lista
- [x] El cuerpo empuja la cinta: tronco, hombros, cuello, cabeza, melena, brazos y piernas.
- [x] La cinta nace de un pañuelo ceñido al cuello. Se añadió porque, sin él, la cinta seguiría brotando de la piel.
- [x] Prueba unitaria (10) y prueba en el juego real que mide la malla (14 comprobaciones).
- [x] El coste por imagen no se nota.
- [ ] Daniel lo ve en su Android.

## Cómo funciona
- Todo está en `src/engine/scarf.js` (`SRSCARF`). En `index.html`, `drawRibbon` lo llama justo después de colocar el cuerpo.
- El cuerpo son 24 cápsulas. Cada punta va pegada a un hueso con la misma matriz que dobla la malla. Por eso sirve igual en la pared, en una voltereta, montado, de oni gigante o en la Mesa AR.
- Los 8 puntos de la cinta caen en el paso fijo, como antes. Al dibujar, el cuerpo los empuja fuera y ahí se quedan (`drape`). Luego se comprueban también los bordes (`ribbon`).
- Si un punto queda muy hondo sale por la espalda, no por el pecho (`CFG.back`).
- Un brazo muy rápido no parte la cinta: ningún tramo pasa de 1,2 veces su largo (`CFG.stretch`).
- **Si cambia la malla del rōnin**, hay que repasar las medidas de `TRUNK`, `CAPS` y `NECK`; la prueba avisa.

## Evidencia (31 dic 2026)
| Movimiento | Dentro del cuerpo, antes | Ahora |
|---|---|---|
| Quieto | 14,7 % | 0 % |
| Correr | 13,4 % | 0 % |
| Salto | 23,8 % | 0 % |
| Dash | 16,5 % | 0 % |
| Combo de katana | 12,6 % | 0 % |
| Combo de ōdachi | 8,8 % | 0,1 % |
| Oni gigante, montura y pared | sin medir | 0,2 %, 0 % y 0 % |

- Coste: 0,24 ms por imagen con el procesador cuatro veces más lento (la primera versión, 2,2).
- `node tests/e2e/verify-bufanda.mjs`: todo bien. Con `SIN=1` (sin choque) da 14 fallos: la prueba sabe fallar. `npx vitest run`: 48 archivos, todo bien.
- `verify-ronin`, `verify-peso`, `verify-paredes`, `verify-monturas`: todo bien.
- **No ejecutado:** la revisión por otro agente, un móvil de verdad y las pruebas de la Mesa AR (`verify-xr*.mjs`): en este PC falta la librería `@iwer/sem`. El cambio de tamaño, que es lo que añade la mesa, sí está probado con el oni gigante.

## Siguiente
Que Daniel la vea en su Android, en `dev`. Si le gusta, pedirle permiso para pasarla a `main`.
