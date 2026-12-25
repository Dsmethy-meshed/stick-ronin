---
type: ftd
title: Katana exagerada (r2-6)
description: Los tres tajos de la katana más exagerados, fluidos y dinámicos, sin cambiar ritmo, distancia ni a quién dan.
tags: [animacion, katana, r2]
timestamp: 2026-12-25T13:30:00+01:00
author: Daniel
branch: propuesta-katana
status: in-progress
---

# Katana exagerada

**Lo pidió Daniel (25 dic 2026):** «Más exagerada y más fluida y dinámica, pero añádela directamente para probarla», al ver la propuesta en imágenes.

## Intent

Que cada tajo se lea de lejos en el móvil: el cuerpo se lanza, acaba abajo y abierto, y no se queda congelado.

## Scope

- **Dentro:** `k1`, `k2` y `k3` de la katana (juego, editor y `animaciones/`); el final de la animación, que ahora sigue después del golpe si no haces nada.
- **Fuera:** daño, alcance, ritmo, distancia, resto de armas, botones, `main`.

## Checklist

- [ ] Prueba que falla antes del arreglo (`verify-katana.mjs`)
- [ ] Tajos nuevos en el juego, el editor y la carpeta de animaciones
- [ ] La postura final sigue viva y se corta al moverte o atacar
- [ ] Mismo ritmo, distancia y enemigos que antes
- [ ] Codos, rodillas, huesos y pies correctos
- [ ] Capturas miradas
- [ ] Resto de pruebas y revisión

## Evidence

- Prueba antes del arreglo: 13 fallos (cuerpo a 11-12° tras el golpe; cabeza a 1,5 m; la animación acaba 5-7 pasos después).

## Next

Meter los tajos nuevos.
