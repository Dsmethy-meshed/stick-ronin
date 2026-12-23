---
type: worklog
title: Esqueleto y animaciones de Mixamo para el rōnin
description: Decisiones, errores y medidas del cambio de esqueleto del protagonista.
tags: [worklog, animacion, protagonista]
timestamp: 2026-12-23T12:00:00+01:00
---

# 23 dic 2026 · Esqueleto de Mixamo

**Por qué:** lo pidió Daniel. Adelanta r2-2, r2-3, r2-4 y r2-9 sin empezar R1. Ficha: [El rōnin con esqueleto y animaciones de Mixamo](../../wiki/ftd/ronin-esqueleto-mixamo.md).

- Se convirtieron 103 animaciones y se eligieron 18. Esqueleto y animaciones ocupan 71 KB.
- Los 12 puntos del juego se conservan: así siguen valiendo ataques, bufanda, muerte, multijugador y Mesa AR.
- Las muñecas fallaban 20 cm con la hoja hacia atrás: se separó el giro del antebrazo del doblez de la muñeca y el codo se recoloca al final.
- El pie patinaba un fotograma al apoyar y al soltar: el desfase se medía contra el fotograma equivocado.
- Los clips corren y saltan mirando al suelo: la cabeza se corrige hacia el frente (`gaze`).
- Una prueba de la Mesa AR se cayó una vez con el equipo cargado: un golpe cerraba la tarjeta mientras la prueba la miraba. Ahora la prueba lo tolera y deja otra arma, como en r0-4.

## Tarde: saltar obstáculos con las dos manos

- Lo pidió Daniel. Un clip más (fotogramas 8-30 de `Jumping`) y su espejo; los datos pasan de 71 a 75 KB.
- El cuerpo se coloca por la altura de la mano: la misma animación vale para cualquier muro bajo.
- Si llega con el pie cambiado, la pierna cruzaba el muro de golpe (89 cm en un fotograma). Ahora primero sube y luego avanza, con tope de 25 cm por fotograma.
- De frente se alternaban las manos; se cambió a «la contraria al pie que va delante» porque casa con el paso.
- Las capturas enseñaron lo que la prueba no veía: la katana flotaba en vertical junto al cuerpo tumbado.
