---
type: ftd
title: Publicar la v1.12
description: Ojos rojos de los enemigos encendidos de serie en la web oficial, con el sí explícito de Daniel.
tags: [ftd, publicar, version, niebla, ojos]
timestamp: 2026-12-29T18:38:00+01:00
author: Slendymax
branch: dev
status: done
---
# Publicar la v1.12

## Intención
Que en la web oficial se vea a los enemigos también de noche. Daniel, 29 dic 2026: «sí, enciende también los ojos rojos y publícalo».

## Alcance
- **Entra:** `eyes` encendido de serie en todas partes. A quien ya tenía ajustes guardados en la web oficial se le enciende una vez.
- **Escalón nuevo (`defV` 2):** quien abrió la v1.11 y tocó un ajuste tenía guardado «ojos apagados» con `defV` 1. A esos solo se les encienden los ojos; el 3D y la niebla se quedan como los dejaron.
- **No entra:** los números de daño siguen apagados allí. Daño, ritmo y dificultad, igual.

## Lista
- [x] Prueba primero: `verify-publicar.mjs` daba 8 fallos con el juego de antes, todos por los ojos.
- [x] Ajuste de serie y encendido único. **Prueba:** ajustes viejos, los de la v1.11 y apagados a propósito.
- [x] Aviso de versión nueva corto, sin tapar el botón de jugar.
- [x] Versión igual en `index.html`, `version.json`, `package.json` y `package-lock.json`.
- [x] Publicada en `main` (`6557b2d`) y comprobada en la web a las 18:46.

## Evidencia
- **Coste por imagen** (móvil simulado: 412×915, CPU ×4, gráfica Intel UHD, calidad media, unos 60 enemigos y más de 70 ojos, la misma escena con y sin ellos por turnos): entre −0,1 y 0,3 ms de diferencia en los cinco mapas, en dos pasadas. Es menos de lo que baila la medida.
- **Web oficial simulada:** 25 de 25, tres veces seguidas. En los cinco mapas, tres zombis de cara a la cámara encienden los ojos. Capturas miradas en Ciudad y Puerto: se distinguen bien entre la niebla.
- **Noche de niebla** (`verify-niebla.mjs`): 94 de 94. **Unitarias:** 718 de 718. **Gafas simuladas** (`verify-xr-efectos.mjs`): todo bien.
- **Controles de la tarea:** pruebas, pasan · compilar, no aplica (no se tocó `src/engine/`) · seguridad, el cambio solo lee y guarda ajustes en el propio dispositivo, sin red ni claves · trazabilidad, todo sale del encargo de Daniel.
- **No ejecutado:** Android, gafas y dos móviles de verdad. Las 50 pruebas del juego no se repitieron enteras: fuera de la web oficial los ojos ya venían encendidos, así que ya pasaron con ellos en la v1.11.

## Siguiente
Que Daniel la abra en su Android. Los ojos se quitan en Ajustes → Gráficos; para todos, con un commit nuevo que deshaga este.
