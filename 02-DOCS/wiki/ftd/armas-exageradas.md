---
type: ftd
title: Armas cuerpo a cuerpo exageradas (r2-6)
description: Golpes de combo nuevos para las siete armas cuerpo a cuerpo, con la forma de moverse de Lost Ark como referencia.
tags: [animacion, armas, r2]
timestamp: 2026-12-25T21:00:00+01:00
author: Daniel
branch: r1-editor
status: in-progress
---

# Armas cuerpo a cuerpo exageradas

**Lo pidió Daniel (25 dic 2026):** le gustó la katana y pidió rehacer las demás «basándote en las animaciones del Lost Ark».

## Intent

Que cada arma se mueva con su propio carácter y sus golpes se lean de lejos.

## Scope

- **Dentro:** los golpes del combo de maza, nitō, ōdachi, naginata, tekkō, kusarigama y kama.
- **Fuera:** la katana, los cargados, los del aire, los picados, los de pared, las armas de disparo, el daño, los botones y `main`.
- De Lost Ark solo se toma la forma de moverse. No se copia ningún archivo.

## Carácter de cada arma

| Arma | Referencia | Idea |
|---|---|---|
| Maza | Destroyer | El peso tira del cuerpo |
| Nitō | Deathblade | Dos hojas, siempre buscando el siguiente paso |
| Ōdachi | Slayer, Berserker | Arcos enormes con todo el cuerpo |
| Naginata | Glaivier | Asta larga, cadera baja |
| Tekkō | Wardancer, Scrapper | Puños cortos y secos |
| Kusarigama | Sin equivalente | Látigo |
| Kama | Reaper | Agachada y rápida |

Fuentes: [Destroyer](https://www.icy-veins.com/lost-ark/rage-hammer-destroyer-skills), [Deathblade](https://lostark.wiki.fextralife.com/Deathblade), [Glaivier](https://lostark.wiki.fextralife.com/Glaivier+Skills), [Slayer](https://www.icy-veins.com/lost-ark/slayer-guide), [clases](https://maxroll.gg/lost-ark/resources/class-overview).

## Qué cambia en las animaciones

- En la postura final (`P.rec`), el impulso que queda del golpe no es correr: las piernas siguen la animación.
- `b2` en una clave: hacia dónde va el arma izquierda. Sin ella, es el espejo de la derecha.
- Un golpe de hoja con `joint:'hL'` lo da el arma izquierda. En el editor: «Qué arma pega».
- `tr` = largo de la estela; `reach` = alcance del golpe. `hs`, `sh`, `cut` y `push` = pausa, temblor, corte y empuje.

## Checklist

- [x] Prueba que falla antes (`tests/e2e/verify-armas.mjs`)
- [x] Maza (`m1`, `m2`, `m3`)
- [x] Nitō (`d1`-`d4`)
- [x] Ōdachi (`o1`-`o3`), naginata (`n1`-`n3`) y tekkō (`p1`-`p4`)
- [x] Kusarigama (`ku1`-`ku3`) y kama (`c1`-`c4` y `ck`, lanzar la hoz)
- [x] La rodilla no salta al pasar a la postura final
- [ ] Daniel las prueba en el móvil

## Evidence

- **Igual que antes:** mismo ritmo, misma distancia y casi los mismos enemigos (de 120 posiciones, como mucho 3 menos u 11 más; la que más gana es el segundo golpe de naginata, de 79 a 89).
- **Final marcado:** el cuerpo queda a 40-60° en casi todos (antes 0-32°). Los dos golpes hacia arriba, `p4` y `c2`, acaban abiertos hacia atrás.
- **Cuerpo:** codos y rodillas del derecho, huesos sin estirar, pies sin hundirse.
- **Controles (25 dic 2026):** `npm test` 439 de 439; en navegador pasan las 27 pruebas `verify-*.mjs`, con la Mesa AR en gafas simuladas y el robot de partida. `npm run build:engine` sin errores. `npm audit` sin avisos y sin secretos en el cambio.
- **Estilos y ritmos:** ninguna rodilla se dobla al revés con los siete estilos ni pulsando rápido o despacio (medición suelta, no es una prueba del proyecto).
- **Pruebas inestables, ya antes de este cambio:** `verify-eclipse.mjs` y `verify-xr.mjs` fallan a veces por azar. Con el mismo azar, la versión anterior (`4571e61`) falla igual: rayo y pétalos, 6 de 600 en las dos; mordisco de Orochi, 17 de 120 antes y 18 ahora. «Coger el arma» en gafas falló 2 de 8 veces en la anterior. Repetidas, las dos pasan.
- **No ejecutado:** Android, fps y multijugador.

## Vuelta atrás

Revertir el commit. Las animaciones anteriores, incluidas las de Daniel, siguen en `animaciones/anim-20261206-234800.json`.

## Next

Que Daniel las pruebe. Los cargados, los golpes en el aire y las armas de disparo siguen con sus animaciones de antes.
