---
type: ftd
title: Publicar la v1.10
description: Llevar a main todo lo que había en dev desde la v1.9, con el sí explícito de Daniel.
tags: [ftd, publicar, version]
timestamp: 2026-12-29T15:03:00+01:00
author: Slendymax
branch: dev
status: done
---
# Publicar la v1.10

## Intención
Que la web oficial pase de la v1.9 a la v1.10. Daniel, 29 dic 2026: «sube a main todo lo que falta por subir».

## Alcance
- **Entra:** los 57 cambios de `dev` desde el 23 dic, y número, fecha y notas de versión.
- **Arreglado al probar:** en las islas, algún zombi que bajaba un escalón junto al borde se caía solo al vacío (28 de 36 en la prueba nueva con el código de antes; ahora 0).
- **No entra:** más cambios de juego. En la web oficial siguen apagados de serie el protagonista 3D y los números de daño (decisión de Daniel), y la noche de niebla con los ojos rojos.

## Lista
- [x] `main` no tiene nada que falte en `dev`. **Prueba:** `git rev-list --count origin/dev..origin/main` da 0.
- [x] Animaciones de `animaciones/` dentro del juego. **Prueba:** 59 idénticas en `BUILTIN`; las otras 2 son de referencia y no se juegan.
- [x] Versión igual en `index.html`, `version.json`, `package.json` y `package-lock.json`.
- [x] Ningún archivo cambiado conserva su `?v=` antiguo.
- [x] Pruebas unitarias. **Prueba:** `npm test`.
- [x] Pruebas del juego en Chrome. **Prueba:** todas las `tests/e2e/verify-*.mjs`.
- [x] Web oficial simulada. **Prueba:** `node tests/e2e/verify-publicar.mjs`.
- [x] `main` avanza sin conflictos ni push forzado.

## Evidencia
- **Unitarias:** 718 de 718.
- **Juego en Chrome:** 50 de 50. En la última tanda pasaron 48 a la primera; las otras dos (salas y compañero) tenían esperas cortas para un equipo cargado y pasan con más margen. Las bajas del compañero se repitieron 96 veces, todas vistas; de la única que faltó no se sabe si llegó tarde o se perdió, y ahora la prueba lo dice.
- **Web oficial simulada** (dominio `github.io`, 412×860, solo archivos del repositorio, internet cortado): 500 pasos de partida en cada mapa, 0 errores y 0 archivos que falten. Sale el aviso «Actualizado a v1.10» y no tapa el botón de jugar.
- **No ejecutado:** prueba en un Android real, en unas gafas reales y entre dos móviles.

## Siguiente
Que Daniel la juegue en su Android. Si algo va mal, la vuelta atrás es deshacer con un commit nuevo hasta `648765f` (v1.9).
