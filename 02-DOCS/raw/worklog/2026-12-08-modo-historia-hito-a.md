# 8 dic 2026 · Modo Historia, Hito A (Claude Code)

## Qué se hizo
Todo dentro de `index.html`, bloque «MODO HISTORIA», y subido a `dev`:
- e97f43a: modo STORY con guardia, parry y postura (`engine/story-core.js`).
- 26ca363: postura enemiga, ejecución 忍殺, duelista con 危 y lock-on ◎.
- 6cbdbbb: escenario Callejón de Duelo 決闘の路地 (mapa 2).
- 1252813: game feel por niveles (hit-stop, temblor, destello negativo, bajada de sonido, sello hanko).
- 8b9751b: gancho ofensivo al enemigo fijado (patada 蹴) y combo aéreo.
- d6d8e5c: pose de guardia con el clip editable `katana:guard` en `editor.html` (`GEN_V` g13).

## Pruebas
- Playwright en 915×412.
- `npm test` 33/33.
- `npm run test:e2e` en verde.
- Arena, dojo, azoteas y bosque sin cambios.

## Problemas encontrados
- Los zombis de Historia se convertían en minis al morir. Se arregló con `!e.story`.
- El gancho ofensivo se quedaba 2,6 m corto, porque el retroceso se frena ×0,97 por fotograma. Se arregló reapuntando cada fotograma a velocidad fija.
- `MAPJ` solo admite el bosque, así que el Callejón se hizo en código.

## Pendiente
- Prueba de Daniel en Android (`ha-6`).
- Callejón en Blender/MAPJ.
- Modelo propio de duelista.
