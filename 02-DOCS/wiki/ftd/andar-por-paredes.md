---
type: ftd
title: Andar por las paredes y subir solo a los tejados
description: El rōnin corre por las paredes con los pies en el muro, sube solo a los bordes y ya no clava la espada; se mejora en el árbol.
tags: [movimiento, ciudad, arbol, camara]
timestamp: 2026-12-24T18:40:00Z
topic: ftd
---

# Andar por las paredes

## Qué pidió Daniel (24 dic 2026, con vídeo)
> «no es capaz de subir, arregla eso, al estar a cierta altura o ser una cosa como ese tejado debería subir automáticamente, y quítame el sistema de clavar la espada, haz que ande por las paredes y que sea una cosa mejorable en general con skills o con el árbol»

## Causas (medidas en el juego)
- **No sube:** el tejado del puente cubierto es una losa a 2,75-3,4 m del suelo, sin pared debajo. El salto llega a 2,1 m. Tocaba el canto con la cabeza, clavaba la espada en el aire y volvía a caer: 15 de 18 intentos se quedaban abajo.
- **Fallo visual:** el alero dibujado sale hasta 0,7 m más que su caja de choque. Tapaba al rōnin sin que se abriera la ventana. Y el aro rojo se pintaba sobre cada objeto, así que salía a trozos.

## Alcance
- Dentro: pared, bordes, aleros, ventana, dos mejoras del árbol, sandalias, ayudas.
- Fuera: botones nuevos, colisiones del mapa, gancho, animaciones de Daniel.

## Cómo funciona
- Empujar contra un muro (o saltar hacia él) = correr por él: arriba, de lado o en diagonal según el joystick.
- Aguante `WALL.t`: se gasta en la pared y vuelve al pisar suelo o tejado. El aro de los pies se encoge con él. Al acabarse, resbala y cae.
- Cerca de un borde sube solo (`ledgeClimb`), también rodeando aleros y repisas estrechas. En el aire basta con tocar el canto.
- SALTAR en la pared = salto hacia fuera, como antes. Atacar en la pared sigue igual.
- Mejoras: árbol, rama Vida, **Pies de gato** (aguante) y **Paso de sombra** (velocidad); el objeto Sandalias suma aguante.

## Comprobaciones
Prueba: `node tests/e2e/verify-paredes.mjs`. Antes del arreglo daba 18 fallos.
- [x] Tejados de los tres puentes, con un salto: 36 de 36 (antes 3 de 36).
- [x] Sube solo, empujando: torre 8/8, castillo 6/6, casa 44/44, casa baja 32/32, almacén 46/46, pagoda 8/8, terrazas de 4 y 8 m 28/28.
- [x] En un muro sin fin sube entre 7 y 11 m, se cansa y cae. Nunca se queda colgado.
- [x] Corre de lado más de 7 m.
- [x] Pies en la pared, huesos de largo fijo, rodillas hacia delante, sin saltos de postura.
- [x] 31 dic 2026: va agachado, con la cadera 17 cm más baja y el tronco inclinado (`WALL.low`, `WALL.lean`), a petición de Daniel.
- [x] Al trepar, el tronco no se dobla cabeza abajo y el codo gira sin saltar.
- [x] Las mejoras alargan la carrera; el borde invisible del mapa no se escala.
- [x] La ventana se abre bajo el alero y su aro sale entero.
- [ ] Probado en un Android.

## Fallos encontrados por el camino
- Al acabar de trepar, el rōnin seguía agarrado a un borde que ya tenía a los pies y se doblaba cabeza abajo. Ahora se suelta (`SRPIK.hands`).
- Tras trepar, la carrera volvía con la velocidad de antes de la subida (`SRANIM.step`).
- Atacar en plena voltereta desenrollaba el cuerpo en un fotograma. Ahora tarda 0,16 s.

## Verificación (24 dic 2026)
- 432 unitarias, las 24 `verify-*.mjs` y el robot (2 partidas, 0 errores): en verde.
- La prueba de la ciudad sujetaba al rōnin en la pared con el sistema viejo (`P.hangT`); ahora usa `P.wst`. Comprueba lo mismo.
- Seguridad: no aplica, no toca red ni datos. Android y fps: sin probar.
- Volver atrás: `git revert` de este commit; no cambia partidas guardadas.

## Visto y no tocado
- Al acabar de saltar una valla y parar, la mano derecha se mueve 0,55 m en un fotograma. Ya pasaba antes, con el mismo número.

## Siguiente paso
Que Daniel lo pruebe en el móvil y diga si el aguante base (`WALL.t`, 1,5 s) le parece bien.
