---
type: ftd
title: Monturas de papel según el dios del especial
description: El especial de la ofuda monta un animal de papel plegado. Lo decide el dios de la bendición del especial; sin dios, una grulla. El rōnin va sentado. Solo dibujo.
tags: [ftd, vfx, ofuda, montura, estilo]
timestamp: 2026-12-27T01:40:00+01:00
---
# Monturas de papel

## Intención (Daniel, 27 dic 2026)
«Ponte con las monturas primero». Antes mandó una lámina hecha con Gemini con seis monturas (dragón, corcel, león, ciervo, conejo y zorro) y pidió cambiar la grulla. Antes eran 12 triángulos y el rōnin iba de pie en el aire.

## Alcance
- **Entra:** los nueve animales, cómo se mueven, el rōnin sentado, el aura, la explosión de su color, los demás jugadores de una sala y la Mesa AR.
- **No entra:** velocidad, altura, duración, daño ni botones. Sin láminas de vistas: el jabalí y la carpa no salían en la lámina; Daniel los aprobó el 27 dic 2026.

## Reglas
| Dios del especial | Montura | Aura |
|---|---|---|
| Ninguno | Grulla | — |
| Raijin | Dragón de oro | Rayos |
| Fūjin | Corcel con alas | Remolinos |
| Kagutsuchi | León de fuego | Llamas |
| Yuki-onna | Ciervo de hielo | Cristales |
| Hachiman | Jabalí de guerra | Tajos |
| Tsukuyomi | Conejo de luna | Lunas |
| Benzaiten | Carpa | Pétalos |
| Inari | Zorro de nueve colas | Llamas |

- Manda la bendición del **especial**, no la de ataque. Con fusión, el primer dios da el animal y la fusión tiñe el color.
- El botón dice «MONTURA» y al montar sale el nombre del animal.
- Al último básico (3, 4, 5 o 6 según la rareza) te bajas y la montura sale lanzada; también al acabar el tiempo. Detalle en [joystick-y-grulla](joystick-y-grulla.md).
- Al disparar a los lados o atrás giran el tronco y los brazos; las piernas siguen a la montura.
- La silueta roja del rōnin no se pinta sobre su montura.

## Cómo está hecho
- `src/engine/mounts.js` → `engine/mounts.js` (`SRMOUNT`): `MOUNTS` (cada animal con `make`, su malla de caras planas, y `pose`, su movimiento), `PAL` (colores), `BY_GOD`, `build`, `pose`, `skin`, `look` y `mounts()` (dos llamadas de dibujo: montura y contorno de tinta). El origen es el lomo.
- Herramientas para hacer otro: `tube` (cuerpo por anillos), `leg`, `horn`, `spike`, `sheet`, `feather`.
- En `index.html`: `MNT`, `RIDE`, `mntLook`, `ridePose`, `rideAim`, `mntStep`, `craneDraw`, `mntNet`, `mntPeer`. El vuelo sigue en `craneStep` y la explosión en `birdBoom`.

## Comprobado
- [x] Ocho dioses, ocho animales, y la grulla sin dios. `tests/unit/mounts.test.js`
- [x] Patas de largo fijo, codo atrás, rodilla trasera adelante y corvejón atrás en todo el paso.
- [x] Nada de la montura atraviesa el tronco ni la cara del rōnin, y el lomo queda bajo su cadera.
- [x] Mismo vuelo, duración y daño con el dibujo y sin él, y no gasta el azar. `tests/e2e/verify-monturas.mjs`
- [x] Tres calidades, sala (simulada), ventana de la Mesa AR, partida nueva y cambio de arma.
- [x] Capturas de las nueve en partida.
- [x] Fluidez en móvil simulado (CPU ×4, 60 zombis, montado sin parar): 52 fps frente a 53 de la versión anterior, dentro del ruido de la medida.
- [ ] Android, fps en móvil, gafas de verdad y una sala con otra persona.

## Siguiente
Que Daniel las vea en el móvil y diga cuáles retocar.
