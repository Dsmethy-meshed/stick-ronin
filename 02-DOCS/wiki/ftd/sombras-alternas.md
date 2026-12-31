---
type: ftd
title: Sombras una imagen sí y otra no
description: Las sombras del sol se rehacen la mitad de veces y se ven igual. Cuánto ahorra en cada mapa, cuándo se rehacen al momento y por qué la luz se mueve a saltos de un punto.
tags: [ftd, rendimiento, movil, sombras]
author: Slendymax
branch: claude/funny-cray-3b7ff3
status: in-progress
timestamp: 2026-12-27T23:59:00+01:00
---
# Sombras una imagen sí y otra no

## Intención (Daniel, 27 dic 2026)
«sí, prueba las sombras una imagen sí y otra no». Era lo siguiente que más pesaba al dibujar, según [logica-mas-ligera](logica-mas-ligera.md).

## Alcance
- **Entra:** cada cuánto se rehace la imagen de sombras del sol, en las calidades 1 y 2 y en los cinco mapas.
- **No entra:** tamaño y aspecto de las sombras, la sombra redonda del rōnin y los zombis, la calidad 0 (no tiene sombras), daño, ritmo y `main`.

## Lista
- [x] Ver quién hace sombra y cuánto cuesta.
- [x] Rehacerlas una de cada dos (`shadowStep`, números en `SOMB`, en `index.html`).
- [x] Al momento cuando hace falta: al cambiar de mapa o de calidad y si la cámara salta más de 1 m.
- [x] Que los bordes no bailen al correr.
- [x] Prueba automática en los cinco mapas.
- [ ] Daniel lo prueba en su Android.

## Por qué no se nota
- Casi todo lo que hace sombra es escenario quieto. La imagen que se salta usa la anterior con su sitio: casas y árboles no se mueven.
- Solo el arma, la bufanda y algún jefe van una imagen por detrás. Los zombis llevan una sombra redonda, que no cambia. Corrección del 31 dic 2026: el cuerpo del rōnin no llevaba ninguna; ahora hace sombra entera y va como el arma ([salto-fluido-y-sombra](salto-fluido-y-sombra.md)).
- **Los bordes bailaban en el Eclipse** (1,4 % de la imagen). No era el retraso: la luz seguía a la cámara y cada borde caía en un punto distinto. Ahora la luz avanza de punto en punto y el cambio es 0,00 %.

## Evidencia (27 dic 2026)
Móvil simulado (412×915, calidad 1, CPU ×4, gráfica integrada, 60 zombis, escena quieta). Lo que añade la pasada de sombras a cada imagen, medido por parejas (34 rondas intercaladas):

| Mapa | Siempre | Una sí y otra no | Ahorro |
|---|---|---|---|
| Ciudad | 3,6 ms | 1,2 ms | 2,3 ms |
| Islas de los cerezos | 2,0 ms | 0,6 ms | 1,4 ms (con mucho ruido) |
| Puerto | 2,9 ms | 1,2 ms | 1,7 ms |
| Fragua | 2,7 ms | 2,0 ms | 0,7 ms (con mucho ruido) |
| Eclipse | 2,9 ms | 1,1 ms | 1,8 ms |

- `node tests/e2e/verify-sombras.mjs`: en los cinco mapas se rehacen 10 de cada 20; las saltadas cambian un 0,00 % de la imagen frente a rehacerlas; saltos, calidad y mapa, al momento. Antes del cambio fallaba (20 de 20).
- `npx vitest run`: 683 de 683. `npm audit --omit=dev`: sin avisos.
- Navegador, unido con las Islas de los cerezos y los sonidos nuevos: las 39 pruebas de pantalla y las 2 de la Mesa AR (`verify-xr`, 75 comprobaciones, y `verify-xr-efectos`). En la pasada de tres en tres, `niebla` y `ciudad` no llegaron a cargar la página y `bandada` falló un tiro; repetidas, pasan.
- `verify-bandada` falla a veces en «a un enemigo parado le da cualquiera» con la ofuda común. No viene de aquí: sin estos cambios falló 1 de 11 veces.
- **No ejecutado:** Android, iPhone y Quest de verdad; revisor independiente (repaso hecho por el mismo agente).

## Reglas para quien siga
- `renderer.shadowMap.autoUpdate` está apagado. Si algo nuevo necesita sombras al instante, pon `renderer.shadowMap.needsUpdate=true`.
- Para volver a lo de antes: `SOMB.every=1`.

## Siguiente
Que Daniel juegue en su Android y diga si va más fluido y si nota algo raro en las sombras.
