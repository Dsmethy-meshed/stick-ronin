---
type: ftd
title: Publicar la v1.11
description: Protagonista 3D y noche de niebla encendidos de serie en la web oficial, con el sí explícito de Daniel.
tags: [ftd, publicar, version, niebla, protagonista]
timestamp: 2026-12-29T16:06:00+01:00
author: Slendymax
branch: dev
status: done
---
# Publicar la v1.11

## Intención
Que los jugadores de la web oficial vean el protagonista 3D y la niebla sin tocar nada. Daniel, 29 dic 2026: «enciende el protagonista 3D y la niebla en la web oficial y también todo el tema del online de otra sesion también añadelo».

## Alcance
- **Entra:** `pmodel` y `mist` encendidos de serie en todas partes. A quien ya tenía ajustes guardados en la web oficial se le encienden una vez (`defV` en `KGFX`); si los apaga, se respeta.
- **El online:** no hizo falta traer nada. Los commits de esa sesión, hasta `d5ff72f` («Jugar cerca»), ya estaban en la v1.10. En su copia solo quedaba una sincronización automática de documentos.
- **No entra:** ojos rojos y números de daño, que siguen apagados allí. Daño, ritmo y dificultad, igual.

## Lista
- [x] Ajustes de serie y paso único para quien ya jugaba. **Prueba:** `verify-publicar.mjs` los comprueba con ajustes viejos y con ajustes apagados a propósito.
- [x] La guía ya no dice que en la niebla todos llevan los ojos rojos: es un ajuste aparte.
- [x] Fluidez antes y después.
- [x] Versión igual en `index.html`, `version.json`, `package.json` y `package-lock.json`.
- [x] Pruebas unitarias, del juego y web oficial simulada.

## Evidencia
- **Coste por imagen** (móvil simulado: 412×915, CPU ×4, gráfica Intel UHD, calidad media, 60 enemigos, misma escena):

| Mapa | Antes (ms) | Ahora (ms) |
|---|---|---|
| Ciudad | 16,8 | 20,2 |
| Islas | 17,4 | 22,2 |
| Puerto | 13,1 | 17,0 |
| Fragua | 12,7 | 15,7 |
| Eclipse | 12,2 | 15,0 |

- En las islas otra pasada dio 14,5 y 13,5: la medida baila unos 3 ms. No incluye la lógica del juego (4-7 ms por paso). Si no llega a 42 imágenes por segundo, el juego baja solo la calidad, y con ella la niebla.
- **Unitarias:** 718 de 718.
- **Juego en Chrome:** 50 de 50. En la tanda pasaron 47 a la primera. Las otras tres fallaban a ratos por defectos de la propia prueba, no del juego; ya están corregidas y repetidas:
  - `verify-asedio`: tiraba al jugador justo cuando Karura lo llevaba volando, y ahí nadie puede dañarlo. Ahora espera a que lo suelte (5 de 5).
  - `verify-peso`: dejaba un salto pulsado y la siguiente arma empezaba saltando. Ahora da siempre el mismo valor (8 de 8).
  - `verify-cerezos`: un orbe que quedaba en el suelo abría las cartas y paraba el juego; y contaba como segundo premio el cofre sin abrir, que se guarda con la partida (8 de 8 en los huertos y 2 de 2 entera).
- **Web oficial simulada:** el rōnin 3D y la niebla salen en los cinco mapas, 500 pasos en cada uno, 0 errores y 0 archivos que falten.
- **No ejecutado:** Android, gafas y dos móviles de verdad.

## Siguiente
Que Daniel la abra en su Android. Si va a tirones, se apaga en Ajustes → Gráficos; para todos, se deshace con un commit nuevo hasta `310ba02` (v1.10).
