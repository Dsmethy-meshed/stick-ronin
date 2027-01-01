---
type: ftd
title: Los 10 errores de Sentry, arreglados
description: Causa y arreglo de cada error abierto en Sentry. El juego ya no arranca con archivos de versiones distintas, la Mesa AR no se congela al escanear y sin gráficos 3D sale un aviso.
tags: [ftd, sentry, errores, githack, mesa-ar, versiones]
timestamp: 2027-01-02T00:30:00+01:00
author: Slendymax
branch: main (v1.15)
status: in_progress
---
# Los 10 errores de Sentry, arreglados

## Intención
Daniel, 1 ene 2027: «investiga en sentry todo lo mal que hay, y arréglalo».

## Qué había y por qué (10 errores abiertos)
| Error | Dónde | Causa |
|---|---|---|
| Q, N, M, K, H: `DEF[id]`, `SRMIST.isDay`, `SRINK.OPA`, `SRKF.leftBlade`, `PHYS.navTo` no existen | `dev`, móviles | **Archivos de versiones distintas.** githack renueva cada archivo por su cuenta y no hace caso al `?v=`: llega un `index.html` nuevo con un motor de horas antes |
| J: `Cannot read '0'` al colocar los huesos | `dev`, móvil | Lo mismo con los datos de un modelo: huesos nuevos (32) con código viejo (22). Deducido del historial |
| E, F: `InvalidStateError … detectedPlanes` | Mesa AR, Quest 3, también en la web oficial | Salir o escanear se pide desde un botón, dentro del fotograma. El navegador lo da por cerrado, three aún lo lee, y el error corta el bucle: **al escanear, la mesa se queda congelada** |
| G: `undefined` | Mesa AR | Un mando que no llega a vibrar rechaza su promesa sin valor, y nadie la atendía |
| P: `Error creating WebGL context` | web oficial | Robots de Facebook que miran el enlace, sin gráficos 3D. Un jugador así veía la pantalla negra |

Además, Sentry recibía casi siempre la versión `dev`, porque la versión se ponía después de arrancarlo.

## Alcance
- **Entra:** sello de los archivos (`scripts/sellar.mjs`, `src/engine/sello.js`) en las seis páginas, carga de modelos (`models/zmodel.js`), salir, escanear, vibrar y entrar en la Mesa AR (`src/engine/xr-table.js`), aviso sin gráficos 3D y versión en Sentry (`index.html`).
- **No entra:** nada del juego en sí (armas, daño, enemigos, mandos, botones). En Sentry, solo marcar los 10 como resueltos, con el sí de Daniel.

## Cómo funciona
- **Sello:** cada archivo lleva en su primera línea la huella de su contenido, y las páginas piden esa misma huella en su `?v=`. Las escribe `npm run sellar`, que `npm run build:engine` pasa solo. Ya no se sube ningún `?v=` a mano (se había olvidado 11 veces desde el 9 de diciembre).
- **Al arrancar** se comparan. Si alguno no es el que toca, el juego no arranca y sale «Actualizando el juego…»:
  - en githack salta al mismo juego por su número de confirmación (`…/stick-ronin/<confirmación>/`), donde todos los archivos son del mismo momento. Es el mismo dominio: se conservan partidas y ajustes. Al recargar vuelve a pasar por `dev`;
  - en la web oficial, o si GitHub no contesta, los pide otra vez y recarga, 5 veces como mucho. Después arranca con lo que haya y Sentry recibe la etiqueta `mezcla` con los nombres.
- **Modelos:** si los huesos y la malla no casan, se piden otra vez (1,5, 5 y 15 s). Mientras, y si nunca casan, se ve el muñeco de palos, sin errores.
- **Mesa AR:** salir y escanear se piden fuera del fotograma (`afterFrame`), leer un fotograma cerrado ya no lanza (`guardFrame`) y lo que puede fallar más tarde se atiende (`quiet`). Si la sesión no arranca, se dice y se puede volver a entrar.
- **Sin gráficos 3D:** se prueba una segunda vez con lo mínimo; si tampoco, un aviso dice qué hacer. No se manda a Sentry.

## Lista
- [x] Los cuatro casos fallan con el código de antes y dan el mismo texto que en Sentry: `verify-versiones` y `verify-xr-cierre`.
- [x] Con el arreglo pasan: `verify-versiones`, `verify-xr-cierre` y `tests/unit/sello.test.js`.
- [x] Unitarias: 757 de 757.
- [x] Batería en navegador, 56 pruebas con el equipo muy cargado: 50 a la primera. Cinco (`salas`, `asedio`, `asedio-partida`, `cerezos`, `companero`) pasaron al repetirlas de dos en dos. Tras el último cambio en la carga de modelos se repitieron 11 de las que los cargan, todas bien.
- [x] `verify-xr` fallaba a ratos, también con el código de antes (repitiendo solo ese tramo, 1 de 3 con el de antes y 2 de 3 con el nuevo): el rōnin avanza al atacar o muere a mitad de la prueba. La prueba ya lo tiene en cuenta: dos pasadas seguidas, 75 de 75.
- **Sin ejecutar:** gafas de verdad, un móvil y la revisión por otro agente.
- [x] Subido a `dev` (`a7c55d4`) y comprobado en githack de verdad: por su confirmación, el juego y el editor arrancan sin errores; con una mezcla provocada, `dev` salta solo a la confirmación y arranca en unos 3 s, y al recargar lo repite sin quedarse atascado.
- githack enseña ahora un aviso suyo, «One more step», la primera vez: se toca «Open the page» y lo recuerda 24 horas para todo el juego. No es un fallo ni corta el salto.
- [x] Publicado en `main` como v1.15 (`88762f6`), con el sí de Daniel. La web oficial abierta de verdad en móvil, en PC y en el editor: ningún archivo mezclado y ningún error.
- [x] Los 10 errores, resueltos en Sentry. No queda ninguno abierto; si alguno vuelve, Sentry lo reabre solo.
- [x] `verify-versiones` dio un fallo falso antes de publicar: aceleraba también los 8 s que tiene GitHub para contestar. Reproducido retrasando esa respuesta medio segundo; corregida la prueba.
- [ ] Daniel prueba en las gafas: pausa → «Volver a escanear la habitación».

## Volver atrás
`git revert` de este cambio y `npm run build:engine`. No toca partidas guardadas.

## Siguiente
Que Daniel pruebe en las gafas, con la web oficial: Mesa AR, pausa y «Volver a escanear la habitación». Quien tenga la v1.14 abierta aún puede mandar un error viejo: mirar la versión que pone Sentry antes de darlo por reabierto.
