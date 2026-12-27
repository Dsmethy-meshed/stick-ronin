---
type: spec
title: Mapas editables en Blender
description: Addon para abrir, recorrer, editar y probar mapas del juego; fase 1.
tags: [sdd, mapas, blender]
timestamp: 2026-12-01T00:00:00Z
---
# Mapas editables en Blender

> **Retirado el 27 dic 2026** con el bosque de sakura: el juego ya no lee `?mapa=`.

## Qué pide Daniel (1 dic 2026)
Tocar la escena en Blender y moverse rápido por ella con el personaje. «Dale con plan del addon»: aprobado el plan por fases; no se rehace el juego en un motor.

## Fase 1 (esta)
1. El bosque sale a `mapas/bosque.json` con cada pieza separada. `mapDump()` en la consola (antes de entrar al bosque) lo vuelve a generar.
2. `tools/blender/stickronin_mapas.py` lo abre, deja recorrerlo, editar piezas y colisiones, comprobar, guardar y probar.
3. El juego monta un mapa de archivo (`MAPJ`) con `?mapa=nombre`, solo en el propio ordenador. Sin él, el bosque sigue saliendo del código: los jugadores no notan nada.

## Formato (v 1)
`{v:1,name,bound,ini:[x,y,z],pieces:[…]}`, en metros y ejes del juego (y arriba). Cada pieza:
- `n` nombre, `k` tipo, `o` origen, `nofade` no transparentarse.
- `m` malla: base64 de `p` (float32, relativo a `o`), `nr` normales (int8/127), `c` color sRGB (uint8), `i` índices (uint32).
- `b` cajas `[x0,x1,z0,z1,y0,y1,marcas]`; marcas: 1 camino (`st`), 2 sin gancho (`nh`). `fx`: caja para transparentar.
- `col` columnas de trepar `[x,z,r,alto,caja,H]`; `tp` copa pisable `[x,y,z,r]`.
- `tf` flores `[x,y,z,escala]`; `lg` farol de suelo `[x,y,z,escala]`; `lh` colgado `[x,y,z,cuelga]`.

`mapBad` rechaza lo mal formado y los topes (600 piezas, 8000 cajas, 400.000 triángulos).

## Supuestos y decisiones
- El addon va en `tools/blender/`, aparte de `models/` (otra sesión).
- «Probar» levanta un servidor solo en 127.0.0.1. Sirve la versión de dev de internet o la carpeta del juego que se elija; nada fuera de ella ni archivos ocultos.
- Los números del paseo copian los del juego (velocidad 6,8; salto 10,5; gravedad 24; `moveBody`, `hookPoints`, `findHook`). Si cambian en el juego, cambiarlos en el addon.

## Evidencia
Ver `../verifications/mapas-blender-2026-12-01.md`.

## Siguientes fases (sin hacer)
- 2: que los jugadores puedan elegir mapas de archivo; suelo, cielo y tamaño editables; aviso de saltos imposibles.
- 3: mapas nuevos desde cero con piezas de muestra.
