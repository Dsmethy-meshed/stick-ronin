---
type: ftd
title: Katana exagerada (r2-6)
description: Los tres tajos de la katana más exagerados, fluidos y dinámicos, sin cambiar ritmo, distancia ni a quién dan.
tags: [animacion, katana, r2]
timestamp: 2026-12-25T13:30:00+01:00
author: Daniel
branch: propuesta-katana
status: done
---

# Katana exagerada

**Lo pidió Daniel (25 dic 2026):** «Más exagerada y más fluida y dinámica, pero añádela directamente para probarla», al ver la propuesta en imágenes.

## Intent

Que cada tajo se lea de lejos en el móvil: el cuerpo se lanza, acaba abajo y abierto, y no se queda congelado.

## Scope

- **Dentro:** `k1`, `k2` y `k3` de la katana (juego, editor y `animaciones/`); el final de la animación, que ahora sigue después del golpe si no haces nada.
- **Fuera:** daño, alcance, ritmo, distancia, resto de armas, botones, `main`.

## Checklist

- [x] Prueba que falla antes del arreglo (`verify-katana.mjs`)
- [x] Tajos nuevos en el juego, el editor y la carpeta de animaciones
- [x] La postura final sigue viva y se corta al moverte o atacar
- [x] Mismo ritmo, distancia y enemigos que antes
- [x] Codos, rodillas, huesos y pies correctos
- [x] Capturas miradas
- [x] Resto de pruebas y revisión

## Evidence

- **Antes del arreglo:** 13 fallos (cuerpo a 11-12° tras el golpe, cabeza a 1,5 m, la animación acaba 5-7 pasos después).
- **Exagerada:** cuerpo a 58-60°, cabeza a 0,81-0,86 m, pies separados 1,25-1,4 m. El giro salta.
- **Fluida:** ningún paso congelado tras el golpe. Quieto, la animación dura 0,55 / 0,6 / 0,83 s; al moverte se corta donde acababa antes.
- **Igual que antes:** mismos instantes y distancia en ocho ritmos (quieto y corriendo) y mismos enemigos (26, 30 y 72).
- **Cuerpo:** huesos sin estirar, codos y rodillas del derecho, ningún tirón ni giro mayor que con los tajos de antes.
- **Revisión independiente:** tres fallos y un detalle, arreglados. La postura final tapaba el dash, el lanzamiento y los disparos; un golpe colocado tarde en el editor no salía; el encuadre del editor no se refrescaba. Las comprobaciones nuevas fallan sin el arreglo y pasan con él.
- **Controles:** `npm test` 432 de 432. En navegador pasan katana, estela, ronin, ronin-golpe, vault, paredes, las cinco del editor, c2, c2-equilibrio, dojo-c2, despertar y procedural. `npm run build:engine` sin errores.
- **No ejecutado:** Android, fps, Mesa AR, multijugador y análisis de seguridad (el cambio no añade entradas de datos).

## Vuelta atrás

Revertir el commit. Los tajos anteriores siguen en `animaciones/anim-20261206-234800.json`.

## Next

Aprobada por Daniel el 25 dic 2026: «Me parece perfecta la verdad, ha mejorado muchísimo». Sigue en [armas-exageradas](armas-exageradas.md).
