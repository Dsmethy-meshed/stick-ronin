---
type: ftd
title: Salas online — datos móviles, modos, mapas y Asedio a medida
description: Cómo se conectan las salas con datos móviles, qué se puede elegir en cada modo y qué falta para el Asedio entre amigos.
tags: [ftd, online, salas, asedio, red]
timestamp: 2026-12-28T13:30:00+01:00
topic: ftd
---

# Salas online

## Intención
Daniel (28 dic 2026): «arregles el online», Asedio con dificultad y de 1 a 4 jugadores, 1 contra 1 y todos contra todos eligiendo mapa. Tiene que funcionar entre dos móviles con datos.

## Cómo va
- **Conexión** (`src/engine/net-link.js`, `SRNET`): dos caminos a la vez. Directo (WebRTC, el más rápido, con la misma wifi o la zona wifi de un móvil) y relevo por servidores MQTT públicos, que sale con cualquier red que abra páginas. Lo que pasa por el relevo (posiciones y nombre) va cifrado con una clave sacada del código de la sala.
- **Reglas** (`src/engine/sala.js`, `SRSALA`): modos, dificultades, cuánta carga lleva el Asedio y dónde aparece cada uno. Puro, sin dibujo.
- **Sala** (`mpLobby`): el anfitrión elige modo y mapa y los demás lo ven. Cada nombre enseña ⚡ directo o 📡 relevo y los milisegundos de ida y vuelta (`mpMs`, mensajes `pi`/`po` cada 2 s).
- **1 contra 1:** a 5 bajas o 4 minutos; tras cada baja, los dos a su sitio. **Todos contra todos:** a 10 bajas o 5 minutos. Los cinco mapas, abiertos para todos.
- **Asedio** (`mpSolo`): mapa (los que tengas abiertos), 4 dificultades y de 1 a 4 jugadores. Los compañeros son la máquina.

## Tareas
- [x] T1 Conectar con datos móviles. Prueba: `REAL=1 node tests/e2e/verify-salas.mjs`, 30 de 30 mensajes por el relevo público, ida y vuelta mediana 178 ms y peor 760, medido desde el PC.
- [x] T2 Volver solo tras un corte de cobertura. Prueba: `verify-salas.mjs`.
- [x] T3 1 contra 1 y todos contra todos en los cinco mapas. Prueba: `verify-salas.mjs`.
- [x] T4 Ver al rival: `hbDraw` llamaba a `kgVfxArcs`, que ya no existe, y el dibujo fallaba en cada fotograma. Prueba: `verify-salas.mjs` sin errores.
- [x] T5 Asedio con mapa, dificultad y 1-4 jugadores. Prueba: `node tests/e2e/verify-asedio.mjs`.
- [x] T6 Milisegundos y camino en la sala. Prueba: `verify-salas.mjs`.
- [ ] T7 Asedio entre amigos. Diseño: manda el anfitrión; los demás reciben los enemigos unas 10 veces por segundo y mandan sus golpes.
- [ ] T8 Probar con dos móviles de verdad (datos y zona wifi).

## Siguiente
T7. Al acabar, añadir `'siege'` a `MODES_ON` en `index.html`.
