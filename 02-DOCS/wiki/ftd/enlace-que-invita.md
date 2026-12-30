---
type: ftd
title: El enlace del juego invita a entrar
description: Al compartir el enlace sale una imagen, un título y una frase; la pestaña lleva icono y los buscadores tienen descripción. Antes no había nada.
tags: [ftd, web, promocion, compartir]
author: Slendymax
branch: dev
status: in-progress
timestamp: 2026-12-31T02:00:00+01:00
---
# El enlace del juego invita a entrar

## Intención (Daniel, 30 dic 2026)
«intentar mejorar las interacciones con la web». La gente llega desde Instagram o porque un amigo le pasa el enlace. Ese enlace salía pelado: sin imagen, sin descripción y sin icono.

## Alcance
- **Entra:** etiquetas de la cabecera de `index.html`, una imagen de 1200 × 630 y dos iconos en `assets/web/`.
- **No entra:** el juego, los menús, contar visitas, cuentas en otras webs ni `main`.

## Lista
- [x] Descripción para buscadores e imagen al compartir.
- [x] Icono en la pestaña y al guardarlo en la pantalla del móvil.
- [x] Prueba: cada archivo existe, mide lo que dice y pesa poco.
- [ ] Pasarlo a `main` con el permiso de Daniel. Hasta entonces no se nota, porque la gente comparte la web oficial.

## Evidencia (31 dic 2026)
- `npx vitest run tests/unit/enlace.test.js`: 3 de 3. Sin la imagen falla 1: la prueba sabe fallar.
- `compartir.jpg` 1200 × 630 y 78 KB; iconos de 96 y 180 px, 15 y 40 KB. Salen del propio juego y de la foto de perfil de Instagram.
- **No ejecutado:** ver la tarjeta en WhatsApp o Instagram. Solo leen la web oficial, así que hay que esperar a `main`.
- **No ejecutado:** revisión por otro agente.

## Siguiente
Que Daniel dé permiso para pasarlo a `main`. Después, mandarse el enlace por WhatsApp y mirar la tarjeta. Si sale la vieja, es que la aplicación guarda copia: probar añadiendo `?v=2`.
