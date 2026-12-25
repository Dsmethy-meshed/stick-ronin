---
type: ftd
title: Armas exageradas (r2-6)
description: Golpes de combo nuevos para las siete armas cuerpo a cuerpo y cuerpo de arquero para el yumi, con la forma de moverse de Lost Ark como referencia.
tags: [animacion, armas, r2]
timestamp: 2026-12-25T23:30:00+01:00
author: Daniel
branch: r1-editor
status: in-progress
---

# Armas exageradas

**Lo pidió Daniel (25 dic 2026):** le gustó la katana y pidió rehacer las demás «basándote en las animaciones del Lost Ark». Después: «El arco puedes hacerlo igual que el ranger de Lost Ark».

## Intent

Que cada arma se mueva con su propio carácter y sus golpes se lean de lejos.

## Scope

- **Dentro:** los golpes del combo de maza, nitō, ōdachi, naginata, tekkō, kusarigama y kama; y el yumi entero (ráfagas, tensar, tiro cargado y ráfaga en el aire).
- **Fuera:** la katana, los cargados, los del aire, los picados y los de pared de las demás, el resto de armas de disparo, el daño, los botones y `main`. Del arco, tampoco cambian las flechas ni su ritmo.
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
| Yumi | Sharpshooter | De perfil, ráfagas cortas sin dejar de moverse y un cargado con mucho retroceso |

Fuentes: [Destroyer](https://www.icy-veins.com/lost-ark/rage-hammer-destroyer-skills), [Deathblade](https://lostark.wiki.fextralife.com/Deathblade), [Glaivier](https://lostark.wiki.fextralife.com/Glaivier+Skills), [Slayer](https://www.icy-veins.com/lost-ark/slayer-guide), [clases](https://maxroll.gg/lost-ark/resources/class-overview), Sharpshooter ([1](https://lostark.wiki.fextralife.com/Sharpshooter), [2](https://www.icy-veins.com/lost-ark/sharpshooter-guide), [3](https://mobalytics.gg/lost-ark/classes/sharpshooter)). El halcón de esa clase queda fuera.

## Qué cambia en las animaciones

- En la postura final (`P.rec`), el impulso que queda del golpe no es correr: las piernas siguen la animación.
- `b2` en una clave: hacia dónde va el arma izquierda. Sin ella, es el espejo de la derecha.
- Un golpe de hoja con `joint:'hL'` lo da el arma izquierda. En el editor: «Qué arma pega».
- `tr` = largo de la estela; `reach` = alcance del golpe. `hs`, `sh`, `cut` y `push` = pausa, temblor, corte y empuje.

## El arco

- Seis animaciones que se editan: `yumi:r1`, `r2`, `r3` (las tres ráfagas, por turnos), `ca` (tensar), `su` (tiro cargado) y `ai` (en el aire). No llevan golpes: las flechas las sigue poniendo el juego en los mismos instantes.
- Lógica en `src/engine/bow.js` (`SRBOW`), la misma en juego y editor. En `index.html`: `bowStep` (qué gesto toca), `bowPose` (lo mezcla con la carrera) y `bowDraw` (cuerda tirada y flecha puesta). `BOW_ON=false` vuelve a lo de antes, solo para comparar.
- Las animaciones se dibujan quieto y de perfil. Al correr, la cadera sigue la carrera entre 30° y 125° respecto al tiro, y el tronco, los brazos y la cabeza siguen apuntando.
- Corriendo de lado, la rodilla se abre pero siempre conserva algo de «hacia delante» (`SRRIG.solve`, opción `aim`).
- Un cambio brusco de rumbo se funde en 0,14 s (`SRANIM`, `A.turned`). Vale para todas las armas.
- La malla del arco tenía las palas curvadas al revés y la cuerda suelta. Corregida.

## Checklist

- [x] Prueba que falla antes (`tests/e2e/verify-armas.mjs`)
- [x] Maza (`m1`, `m2`, `m3`)
- [x] Nitō (`d1`-`d4`)
- [x] Ōdachi (`o1`-`o3`), naginata (`n1`-`n3`) y tekkō (`p1`-`p4`)
- [x] Kusarigama (`ku1`-`ku3`) y kama (`c1`-`c4` y `ck`, lanzar la hoz)
- [x] La rodilla no salta al pasar a la postura final
- [x] Yumi: prueba que falla antes (`tests/e2e/verify-arco.mjs`), seis animaciones, juego y editor iguales
- [ ] Daniel las prueba en el móvil

## Evidence

- **Igual que antes:** mismo ritmo, misma distancia y casi los mismos enemigos (de 120 posiciones, como mucho 3 menos u 11 más; la que más gana es el segundo golpe de naginata, de 79 a 89).
- **Final marcado:** el cuerpo queda a 40-60° en casi todos (antes 0-32°). Los dos golpes hacia arriba, `p4` y `c2`, acaban abiertos hacia atrás.
- **Cuerpo:** codos y rodillas del derecho, huesos sin estirar, pies sin hundirse.
- **Controles (25 dic 2026):** `npm test` 439 de 439; en navegador pasan las 27 pruebas `verify-*.mjs`, con la Mesa AR en gafas simuladas y el robot de partida. `npm run build:engine` sin errores. `npm audit` sin avisos y sin secretos en el cambio.
- **Estilos y ritmos:** ninguna rodilla se dobla al revés con los siete estilos ni pulsando rápido o despacio (medición suelta, no es una prueba del proyecto).
- **Pruebas inestables, ya antes de este cambio:** `verify-eclipse.mjs` y `verify-xr.mjs` fallan a veces por azar. Con el mismo azar, la versión anterior (`4571e61`) falla igual: rayo y pétalos, 6 de 600 en las dos; mordisco de Orochi, 17 de 120 antes y 18 ahora. «Coger el arma» en gafas falló 2 de 8 veces en la anterior. Repetidas, las dos pasan.
- **Arco (25 dic 2026):** en 10 situaciones salen las mismas flechas, en el mismo paso, desde el mismo sitio y con el mismo rumbo que antes, y el rōnin hace el mismo recorrido. La 2.ª y la 3.ª flecha salen con el hombro a 74-77° (antes de -10 a 24°) y la cuerda tirada 69 cm. Entre juego y editor, 0,2 cm de diferencia en cuerpo y brazos.
- **Arco, cuerpo:** en 17 situaciones, huesos sin estirar, codos y rodillas del derecho, pies sin hundirse y sin saltos.
- **Arco, controles:** `npm test` 449 de 449; pasan las 28 pruebas `verify-*.mjs`. `verify-editor-pantalla.mjs` falló una vez con cuatro pruebas a la vez (un toque tardó más de 2 s) y repetida pasa dos veces.
- **Arco, dependencias:** `npm audit --omit=dev` sin avisos. Con las herramientas de desarrollo salen 4 (vitest, tinypool y esbuild), publicados después del control anterior y sin relación con este cambio: no llegan al juego. Arreglarlos pide saltar a vitest 5 y esbuild 0.28; queda pendiente aparte.
- **No ejecutado:** Android, fps en móvil, gafas de verdad y multijugador.

## Vuelta atrás

Revertir el commit. Las animaciones anteriores, incluidas las de Daniel, siguen en `animaciones/anim-20261206-234800.json`.

## Next

Que Daniel las pruebe. Los cargados y los golpes en el aire de las armas cuerpo a cuerpo, y las demás armas de disparo (tanegashima, shuriken y ofuda), siguen con sus animaciones de antes.
