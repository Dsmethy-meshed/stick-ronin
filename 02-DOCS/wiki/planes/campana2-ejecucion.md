---
type: plan
title: 2.ª Campaña · plan de ejecución en paralelo
description: Cómo se reparte la Campaña 2 (c2-1 a c2-10) entre varios agentes sin que se pisen, en qué orden se une y qué falta.
tags: [plan, c2, paralelo]
timestamp: 2026-12-14T20:30:00+01:00
topic: planes
---

# 2.ª Campaña · plan de ejecución

El **qué** está en `segunda-campana.md`. Esto es el **cómo**. Todo va a `dev`; a `main` solo cuando Daniel lo apruebe.

## Decisiones de Daniel que mandan sobre el plan
- El protagonista 3D sigue apagado en la web oficial (14 dic). De B-20 solo queda hacer más grandes los deslizadores.
- Sin botones táctiles nuevos. Sin kanji a la vista: un kanji es el código de un dibujo. Textos en español y cortos.
- Codos y rodillas con sentido en toda animación nueva. Blanco, negro y rojo.

## Reparto

| Segmento | Tareas | Dónde escribe | Tanda |
|---|---|---|---|
| **Núcleo** (sesión principal) | c2-1 fallos, integración | `index.html`: oleadas, aparición y movimiento de enemigos, jefes, veneno, `kgPickOni`, `mtSkip`, `fjNear`, `setMap` | 1 |
| **Equilibrio** | c2-2, c2-3 | `index.html`: tablas de números (`WBASE`, `OFU`, `FJ`, `CH`, `DOGU`, `WPU`, `RYU*`, `KAMI`, `FUS`, `CURSE`) y sus funciones `sty*`, `kgHit*`, `fusHit`, santuarios y dados | 1 |
| **Visual** | c2-4 | `index.html`: `trMat`, dibujo del arma, `kgDrawPlayer`, `kgCardInfo/Hints/HTML` y su CSS | 1 |
| **Piezas** | modelos de c2-7 y c2-8 | `models/src/puerto`, `models/puerto`, `models/src/fragua`, `models/fragua` | 1 |
| **Criaturas** | modelos y poses de c2-7 y c2-8 | `models/src/<criatura>`, `models/rigs`, `models/*.glb`, `models/*-pose.js`, sus pruebas | 1 |
| **Puerto** | c2-7 en el juego | `src/engine/puerto.js` y ganchos en `setMap` | 2 |
| **Objetivos** | c2-6 | bloque nuevo en `index.html` | 2 |
| **Despertar** | c2-5 | bloque nuevo en `index.html` | 2 |
| **Contratos** | c2-10 | árbol, armería, ranking | 2 |
| **Fragua y Eclipse** | c2-8, c2-9 en el juego | igual que Puerto | 3 |

La tanda 2 empieza al unir la 1: necesita los fallos arreglados y los modelos hechos.

## Reglas para no pisarse
1. Cada agente trabaja en su worktree (`.worktrees/c2-<segmento>`) y su rama `feat/c2-<segmento>`. Nadie sube a `dev` ni a `main`: une la sesión principal.
2. Commits pequeños y subidos a su rama a menudo (el cupo puede acabarse a mitad).
3. No se tocan: `roadmap-data.js`, `handoff.md`, `CLAUDE.md`, `version.json`, `GAME_VER`, la fuente `sr-dibujos.ttf` ni `tools/iconos`. Los textos para esos archivos van en el informe final. Si hace falta un dibujo nuevo, se usa uno que exista y se apunta.
4. En `index.html`, líneas nuevas en vez de alargar las que ya hay, y nada de reformatear.
5. Números en tablas con nombre, no sueltos.

## Contrato de los mapas nuevos
- Medidas en metros del juego: x derecha, y arriba, z delante; origen en el centro de la base. Cada pieza, un GLB con colores por vértice, como `models/ciudad`.
- `models/<mapa>/kit.json`: por pieza, `size` [ancho, alto, fondo], `tris` y `boxes` (cajas de colisión `[x0,y0,z0,x1,y1,z1]`, con `st:1` si se sube andando y `hook:1` si es punto de gancho).
- Presupuesto: menos de 180k triángulos a la vista en todo el mapa.

## Puerta de cada segmento
`npx vitest run` y `npm run test:e2e` en verde, y una prueba propia que falle sin el cambio.
