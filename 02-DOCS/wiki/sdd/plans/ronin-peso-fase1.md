---
type: plan
title: Plan — el rōnin con peso, fase 1
description: Tareas de la fase 1 de ronin-peso-y-transiciones (giro con muelle y cuerpo que acompaña).
status: hecho (falta que Daniel lo pruebe)
tags: [plan, animacion, protagonista]
timestamp: 2026-12-27
---

# Fase 1 · Peso: plan de tareas

**Spec:** `02-DOCS/wiki/sdd/specs/ronin-peso-y-transiciones.md`. Lo ejecuta Claude en la misma sesión (Daniel: «dale, empieza la fase 1»).

**Meta:** el giro coge y suelta velocidad con un muelle, y tronco y cabeza se adelantan. Sin cambiar cuánto se tarda en correr, parar o atacar.

**Límites:** sin botones nuevos; velocidad, dash, salto y ataques iguales; huesos de largo fijo; `?peso=0` deja lo de hoy, idéntico.

## Lo que más puede fallar
- Chocar con un muro cambia el rumbo desde fuera: el muelle no debe guardar el giro de antes.
- Empezar desde parado: el primer paso tiene que salir hacia el joystick, no en curva larga.
- Atacar en plena curva: la mano sigue en el mango y la capa se apaga en 0,08 s.
- Una imagen larga (30 fps) da el mismo giro que una corta.
- Arco apuntando: el pecho mira al enemigo, no al joystick.

## Tareas
- [x] **1. `src/engine/ronin-motor.js` (`SRMOTOR`)** con `tests/unit/ronin-motor.test.js`
  - `createMotor()`, `spring(s, target, w, dt, z = 1)`, `turn(M, heading, want, { dt, k, grip })` → rumbo nuevo, `halt(M)`, `body(M, { dt, turn, speed, angV, acc, on })` → `{ w, chest, head, roll, pitch }`, `applyBody(pose, B)` sobre `{ p, ext, blade }`.
  - Pruebas: tiempos de la tabla ±0,03 s; igual a 30, 60 y 120 Hz; topes; se apaga en 0,08 s; choque; manos a la misma distancia del cuello.
- [x] **2. `SRRIG.solve` acepta `o.lead = { chest, head }`** (radianes, + = hacia la izquierda del rōnin)
  - Pruebas en `ronin-rig.test.js`: el pecho gira lo pedido, la cadera no, huesos iguales, codos fuera del tronco.
- [x] **3. Enganche en `index.html`**: `PESO_ON`, `updateLocomotion`, `targetPose`, `roninOpt`; `build-engine.mjs` y `?v=`.
  - Prueba: `tests/e2e/verify-peso.mjs` en el juego real, con y sin peso.
- [x] **4. Cierre**: todas las `verify-*` del rōnin, coste, `CLAUDE.md`, `handoff.md`, `roadmap-data.js`, ficha y subida a `dev`.

## Resultado
Todo pasa (665 unitarias y 16 pruebas en el juego). La Mesa AR no se ha probado: falta el paquete `iwer` en este PC. Registro: `02-DOCS/raw/worklog/2026-12-27-peso-al-moverse.md`.
