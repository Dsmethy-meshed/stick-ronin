---
type: ftd
title: Talismanes de papel según el dios y la rareza
description: Los disparos de la ofuda son figuras de papel plegado. La forma la da el dios de la bendición de ataque, el borde la rareza y la estela el color de la bendición. Solo dibujo.
tags: [ftd, vfx, ofuda, estilo]
timestamp: 2026-12-27T00:30:00+01:00
---
# Talismanes de papel

## Intención (Daniel, 26 dic 2026)
«Quiero pedirle a Gemini que retoque los vfx que has hecho y que los trabaje más para que tengas una mejor referencia de lo que busco». Mandó tres láminas de talismanes: por rareza, seis dioses y los dos que faltaban (Hachiman y Benzaiten). Antes, un talismán eran dos barritas de 26 cm.

## Alcance
- **Entra:** la figura que vuela, su estela, el golpe, los talismanes pegados del estilo Abe-ryū, el de aparecer en el suelo desde el aire y los de otros jugadores de la sala. Mesa AR incluida.
- **No entra:** daño, alcance, ritmo, número de talismanes, la grulla del especial (irá con las monturas) y los dioses de otra lámina que el juego no tiene.

## Reglas
| Qué se ve | Qué lo decide |
|---|---|
| Forma | Dios de la bendición de ataque: golondrina (Raijin), grulla de viento (Fūjin), ave de fuego (Kagutsuchi), grulla de hielo (Yuki-onna), pez con dientes (Hachiman), murciélago de luna (Tsukuyomi), mariposa (Benzaiten), zorro volador (Inari). |
| Forma sin dios | Rareza: avión, grulla, grulla y fénix. |
| Legendaria Divina | Fénix de oro con brillo, con cualquier dios. |
| Legendaria Terrorífica | Cuervo negro y morado, con ojos en la estela. |
| Borde | Rareza: tinta, azul, morado y oro. |
| Estela | Color de la bendición; con fusión, el de la fusión. |

- La estela es la mitad de gruesa que en las láminas y se ve a través.
- Los que salen a la vez se dibujan separados, porque van al mismo enemigo. El golpe no cambia de sitio.
- De lejos (móvil) el borde se afina solo; si no, tapaba la figura.

## Cómo está hecho
- `src/engine/paper.js` → `engine/paper.js` (`SRPAPER`): `SHAPES` (caras de cada figura), `GODS` (forma, colores, aleteo), `EDGE`, `PAPER_FX` (tamaño, estela, separación), `look()` y `papers()` (figuras en una llamada de dibujo y estelas en otra).
- En `index.html`: `PAP`, `OFG`, `ofuLook`, `ofuStep`, `ofuDraw`, `ofuHit`, `ofuScrap`. Los dos materiales están en `fx` de `SUMIE.init`.
- Una figura nueva se hace añadiendo sus caras a `SHAPES`: solo el lado derecho, el izquierdo se refleja.

## Comprobado
- [x] Ocho dioses, ocho figuras; rarezas, Divina y Terrorífica. `tests/unit/paper.test.js`
- [x] Mismo daño con el dibujo y sin él, y no gasta el azar de la partida. `tests/e2e/verify-talismanes.mjs`
- [x] Color vivo con el filtro de papel; cuatro ráfagas de la mejor arma tapan menos del 5 % de la pantalla.
- [x] Otros jugadores (simulado), aparecer en el suelo y ventana de la Mesa AR.
- [x] Fluidez: 45-49 fps con las figuras y 30-45 sin ellas (ordenador con el procesador frenado ×4; la diferencia es ruido).
- [ ] Móvil Android, gafas de verdad y una sala con otra persona.

## Siguiente
Las monturas del especial, una por dios, empezando por el dragón de Raijin.
