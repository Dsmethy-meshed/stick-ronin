---
type: ftd
title: Armas bloqueadas y cartel de la forja
description: 4 armas de inicio, las demás con 200 bajas; tutorial visual la primera vez que se abre la forja.
tags: [ftd, armas, forja]
timestamp: 2026-12-01T00:00:00Z
---
# Armas bloqueadas y cartel de la forja

## Intención (Daniel, 1 dic 2026)
- La primera vez en el menú de afilado, un cartel pequeño que explique qué se puede hacer, casi sin texto y con animaciones.
- En el modo historia (partida normal) se empieza con yumi, katana, nitō y tanegashima. Las demás se desbloquean matando 200 enemigos con ellas al cambiarlas en partida.

## Supuestos
- «La katana y otras 4» frente a la lista de 4 nombres: manda la lista (4 en total).
- Las 200 bajas se suman entre partidas.
- Todos empiezan de cero, también quien ya jugaba.
- Dojo, Asedio, Cacería y horda no bloquean ni cuentan.
- Una partida guardada conserva las armas que llevaba.

## Hecho y probado (PC)
- [x] Bloqueo, conteo, guardado, aviso al desbloquear, armería, tarjeta del suelo y barrita. **Prueba:** `wp.js` 35 de 35 (incluye 199 → 200).
- [x] Cartel de 4 pasos, solo la primera vez, sin tapar lo que señala; los toques no pasan al menú. **Prueba:** `wp.js` en 412×915, 360×560, 915×412 y 667×320.
- [x] Regresiones: ffit 36, fdrag 12, fgo 16, auto 44, hard 39, meta 45, forest 35, freeze 15, sty 48, sty2 68.
- [ ] Sin probar en el móvil.

## Siguiente
- Ver en partida si 200 bajas se hacen largas y si en auto-venta conviene que las bloqueadas pregunten.
