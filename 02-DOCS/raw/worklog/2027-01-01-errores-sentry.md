---
type: worklog
title: Los 10 errores de Sentry
description: Registro del 1 ene 2027.
timestamp: 2027-01-01T22:45:00+01:00
---
# 1 ene 2027 · Errores de Sentry

- **Qué:** causa y arreglo de los 10 errores abiertos en Sentry.
- **Por qué:** lo pidió Daniel. Seis rompían el juego en el enlace de pruebas y uno congelaba la Mesa AR al escanear la sala.
- **Archivos:** `src/engine/sello.js`, `scripts/sellar.mjs`, `scripts/build-engine.mjs`, `src/engine/xr-table.js`, `models/zmodel.js`, las seis páginas y la primera línea de cada archivo de `engine/` y `models/`.
- **Pruebas:** `tests/unit/sello.test.js`, `tests/e2e/verify-versiones.mjs` y `tests/e2e/verify-xr-cierre.mjs`.
- **Ficha:** [errores-sentry](../../wiki/ftd/errores-sentry.md).
