---
type: verification
title: Verificación — mesa-ar-inmersion — 2026-12-13
description: Pruebas en el emulador en verde; falta el Quest 3 real.
tags: [sdd, verification, webxr]
timestamp: 2026-12-13T16:30:00+01:00
topic: sdd
slug: mesa-ar-inmersion
source_state: 7fe2b51 (dirty; este commit)
---

# Verificación — mesa-ar-inmersion — 2026-12-13

## Pruebas
- Vitest: 139/139.
- `verify-xr.mjs` (emulador IWER): sin fallos.
- `verify-all.mjs`: 4 apps, 0 errores.

## Criterios del plan
- [x] Escaneo: con sala pasa directo; sin sala lanza el escaneo una vez (simulado).
- [x] Zona: se dibuja arrastrando; un toque no vale; el mapa ocupa lo dibujado.
- [x] Jugar desde los 4 lados: «adelante» es hacia donde miras.
- [x] Zoom: hay escenario en los dos topes.
- [x] Popping: mismas piezas del escenario en 7 posturas × 3 zooms × 2 mapas. Los zombis no entran en el recuento; usan `XRS.sees`.
- [x] Borde: visto en capturas de la ciudad y del bosque.
- [ ] Rendimiento: 72 fps en la oleada 10 del Quest 3. **No ejecutado.**

## Capas no ejecutadas
- **HERRAMIENTA-AUSENTE** — Quest 3 real: fps, escaneo del sistema, popping y comodidad.
- **HERRAMIENTA-AUSENTE** — movimiento reducido: programado, sin prueba automática.

## Vuelta atrás
- `git revert` de este commit en `dev`. No hay datos que migrar.

## Veredicto: FAIL (incompleto) — falta medir en el Quest. Apto para `dev`, no para `main`.
