---
type: ftd
title: Publicar la v1.9
description: Preparar la v1.9 en dev (r0-5) y publicarla en main solo con el sí explícito de Daniel.
tags: [ftd, publicar, version, r0-5]
timestamp: 2026-12-23T09:00:00+01:00
author: Slendymax
branch: dev
status: done
---
# Publicar la v1.9 (`r0-5`)

## Intención
Que la web oficial pase de la v1.8.1 a la v1.9: Campaña 2, ciudad sin atascos y movimiento nuevo del rōnin.
Daniel, 23 dic 2026, tras la lista de qué probar: «Creo que va bien todo».

## Alcance
- **Entra:** número, fecha y notas de versión, y pasar todas las pruebas sobre `dev`.
- **No entra:** cambios de juego ni de equilibrio. En la web oficial, el protagonista 3D y los números de daño siguen apagados por defecto (decisión de Daniel).
- **`main` solo con un sí explícito a publicar.** «Va bien» no se ha tomado como permiso.

## Lista
- [x] Pruebas unitarias. **Prueba:** `npm test`.
- [x] Pruebas del juego en Chrome. **Prueba:** las 15 `tests/e2e/verify-*.mjs`.
- [x] Animaciones de Daniel dentro del juego: la web oficial no lee `animaciones/`. **Prueba:** comparar esa carpeta con `BUILTIN`.
- [x] Versión igual en `index.html`, `version.json`, `package.json` y `package-lock.json`.
- [x] Sí de Daniel a publicar. **Prueba:** 23 dic 2026, «Publicalo todo en main también».
- [x] Unir `dev` en `main` y actualizar «Versión publicada» en `CLAUDE.md`. **Prueba:** `main` avanza sin conflictos ni push forzado.

## Evidencia
- **Unitarias:** 418 de 418.
- **Juego en Chrome:** 15 de 15. `verify-xr` necesita `iwer` y `@iwer/sem`, que no están en `package.json`: se pasó con `IWER_DIR`.
- **Animaciones:** las 9 que se juegan son idénticas en `BUILTIN`; las otras 2 del archivo son de referencia y no se juegan.
- **Web oficial simulada** (dominio `github.io`, 412×860, solo archivos del repositorio, internet bloqueado): unos 500 pasos de partida en cada mapa, 0 errores y 0 archivos que falten. Sale el aviso «Actualizado a v1.9».
- **Repetido antes de publicar**, con el salto de obstáculos nuevo: 420 unitarias, las 16 `verify-*.mjs` y la web simulada (cinco mapas, 0 errores, 0 archivos que falten). El salto usa las dos manos también con los palos.
- **Notas acortadas:** las primeras tapaban el botón de jugar en el móvil.
- **No ejecutado:** prueba en un Android real y medida de fps.

## Siguiente
R1 (editor), cuando Daniel lo diga. Si algo va mal, la vuelta atrás es deshacer con un commit nuevo hasta `2a7be4e` (v1.8.1).
