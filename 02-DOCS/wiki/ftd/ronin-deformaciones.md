---
type: ftd
title: El cuerpo del rōnin se deforma bien (malla, pesos, manos y muñecas)
description: Malla y pesos nuevos del protagonista, puños modelados de verdad y muñeca natural al empuñar.
tags: [animacion, modelo, ronin, r2]
timestamp: 2026-12-25T18:00:00+01:00
author: Daniel
branch: r1-editor
status: in-progress
---

# El cuerpo del rōnin se deforma bien

**Lo pidió Daniel (25 dic 2026):** «Arregla las deformaciones del personaje […], si hace falta regenera la topología». Y, al ver las manos: «Esas manos están fatal».

## Intent

Que codos, hombros, cintura, rodillas y manos se doblen como los de una persona, también en las posturas exageradas.

## Scope

- **Dentro:** malla y pesos de `models/ronin.glb`, manos nuevas, muñeca y codo en `ronin-rig.js`, `zmodel.js` y el taller `modelo.html`.
- **Fuera:** los 22 huesos, las animaciones de Mixamo, zombis, jefes, botones y `main`.

## Cómo es ahora

- **Malla:** la hace `models/tools/malla_ronin.py` a partir de la de Tripo. Anillos completos en cada articulación y pesos por geometría, hasta 4 huesos por vértice (antes 2).
- **Huesos de ayuda (10):** reparten el giro a lo largo del brazo y del muslo y mueven pantalón, melena y fajín (`SRRIG.helpers`, `HANG`).
- **Manos:** `models/tools/puno.py` modela un puño con palma, cuatro dedos y pulgar alrededor de un mango en diagonal. Se cose al anillo de la muñeca. El centro del agarre está a 8 cm de la muñeca (antes 10).
- **Muñeca:** `gripTurn` reparte el giro como una persona: primero el antebrazo, luego la inclinación de lado y casi nada hacia la palma o el dorso (`LIM.uln`, `rad`, `flex`). `AGARRE` es la diagonal del mango, la misma en `puno.py`.
- **Codo:** `clearTorso` busca un giro del brazo que no meta el codo en el pecho. La mano no se mueve.

## Rehacer la malla

1. `prep_ronin.py`, como dice [ronin-esqueleto-mixamo](ronin-esqueleto-mixamo.md). Deja el `ronin_rig.json` de partida.
2. `blender -b --factory-startup --python models/tools/malla_ronin.py -- models/src/player_ronin.glb rig_de_partida.json models/ronin.glb models/ronin_rig.json`
3. Copiar `skel.grip` del JSON nuevo a `models/ronin-clips.js` (una prueba avisa si no coinciden).
4. `npm run sellar` (pone la versión de los archivos en todas las páginas).

## Checklist

- [x] Prueba que falla con la malla de antes (`tests/unit/ronin-malla.test.js`)
- [x] Malla y pesos nuevos en el juego
- [x] Codo fuera del pecho
- [x] Taller `modelo.html` con 4 huesos por vértice (`verify-taller.mjs`)
- [x] Puños nuevos y muñeca sin gancho
- [x] Capturas miradas, también al morir
- [ ] Daniel lo ve en el móvil

## Evidence

- **Arista que más se estira en una zancada:** ×2,18 (antes ×2,98).
- **Muñeca hacia la palma o el dorso**, con la hoja en 260 direcciones: 0,46 rad como mucho (antes 0,93).
- **Codo dentro del pecho:** sin el arreglo, 6,6 cm; con él, por debajo del límite de la prueba.
- **Coste:** 0,05 ms por cuerpo en este PC. La malla pasa de 3.200 a unos 10.000 triángulos, y el archivo de 240 a 572 KB.
- **Controles (25 dic 2026):** `npm test` 439 de 439; en navegador pasan las 27 pruebas `verify-*.mjs`, con la Mesa AR en gafas simuladas y el robot de partida. `npm run build:engine` sin errores. `npm audit` sin avisos y sin secretos en el cambio.
- **No ejecutado:** Android, fps en móvil y gafas.

## Vuelta atrás

Revertir el commit: la malla anterior está en el historial.

## Next

Que Daniel mire manos y cuerpo en el móvil. Si va justo de fps, bajar los triángulos de las manos (`TRI_MANO`).
