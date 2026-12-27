---
type: ftd
title: Lógica más ligera — el mismo juego con menos trabajo por paso
description: Cada paso de la lógica del juego cuesta un 45 % menos en la ciudad y entre un 33 y un 40 % en el bosque, sin cambiar nada de cómo se juega. Qué frenaba, qué se cambió y qué se descartó.
tags: [ftd, rendimiento, movil, fisicas, zombis]
author: Slendymax
branch: claude/funny-cray-3b7ff3
status: in-progress
timestamp: 2026-12-27T19:31:00+01:00
---
# Lógica más ligera

## Intención (Daniel, 27 dic 2026)
«sí, aligera la lógica y deja la niebla abajo». En un móvil medio simulado cada paso costaba 8-13 ms y se dan hasta 3 por imagen. Lo de la niebla está en [noche-de-niebla](noche-de-niebla.md).

## Alcance
- **Entra:** lo que se calcula en cada paso (`step()`): zombis, choques, caminos y muñecos que caen.
- **No entra:** cómo se juega (daño, vida, ritmo, movimiento), el dibujo, las sombras, los botones y `main`.

## Lista
- [x] Medir con perfilador qué pesa, sin suponer.
- [x] Zombis con todos sus campos desde que nacen (`Z0`).
- [x] Caminos: casillas vecinas guardadas la primera vez (`navNb`, `navDr`).
- [x] Muñecos: fuera las cajas que no pueden tocar el punto (`collidePt`).
- [x] Comprobar que la partida sale idéntica.
- [ ] Daniel lo prueba en su Android (r4-1).

## Qué frenaba
- **Zombis con formas distintas.** El navegador lee rápido los objetos que tienen los mismos campos en el mismo orden. Nacían con 6 formas y a los 4 segundos había entre 28 y 44, porque se les añadían campos sobre la marcha. Ahora hay una.
- **Caminos.** Cada búsqueda volvía a calcular las vecinas de miles de casillas. Dependen solo del mapa: se guardan. Quita casi todos los picos.
- **Muñecos.** Cada punto hacía todas las cuentas con cada caja cercana, aunque quedara lejos.

## Reglas para quien siga
- **Un campo nuevo de zombi se apunta en `Z0`** (`index.html`), vacío. Lo vigila `tests/unit/zombi-campos.test.js`.
- El descarte de cajas lleva un margen de 1e-6 a propósito: un punto apoyado queda justo en el límite, y sin margen pierde el roce con el suelo. Lo vigila `tests/unit/physics.test.js`.

## Probado y descartado (no superaba el ruido)
- Buscar una sola vez por paso las parejas de zombis que se tocan.
- Dar una sola forma a las cajas de los mapas.
- Cambiar `Math.hypot` por una raíz: es 10 veces más lento, pero solo suma el 1-2 % del paso.

## Evidencia (27 dic 2026)
Misma partida con la misma semilla, versión de antes y nueva por turnos, 60 zombis, 412×915, CPU ×4. Dos tandas; la tabla es la segunda, ya con lo último de `dev`:

| Mapa | Antes | Ahora | Diferencia (1.ª · 2.ª tanda) | Los pasos más lentos (p95) |
|---|---|---|---|---|
| Ciudad | 5,23 ms | 2,93 ms | −45 % · −44 % | 11,2 → 6,4 |
| Bosque | 4,01 ms | 2,71 ms | −40 % · −33 % | 8,0 → 5,2 |
| Puerto | 3,60 ms | 2,33 ms | −25 % · −35 % | 6,9 → 5,1 |
| Fragua | 3,54 ms | 1,88 ms | −24 % · −47 % | 7,1 → 3,5 |
| Eclipse | 3,12 ms | 2,35 ms | −11 % · −25 % | 7,7 → 5,3 |

- **Partidas idénticas: 60 de 60** (posición de todos los zombis cada 50 pasos).
- Fps peleando sin parar (gráfica integrada, calidad 1, CPU ×4): ciudad de unos 22 a unos 29; bosque de unos 24 a unos 26, dentro del ruido. Los peores momentos, de unos 12 a unos 19 en la ciudad y de 13 a 17 en el bosque.
- `npx vitest run`: 648 de 648, con dos pruebas nuevas de campos de zombi y una del descarte de cajas (falla si se quita el margen).
- Navegador, ya unido con la silueta de las armas del suelo: 29 pruebas de 29 (`verify-ciudad`, `niebla`, `puerto`, `fragua`, `eclipse`, `c2`, `all`, `dojo-c2`, `marinos`, `armas`, `paredes`, `ronin`, `ronin-golpe`, `vault`, `destellos`, `laminas`, `despertar`, `tinta`, `monturas`, `talismanes`, `bandada`, `estela`, `katana`, `arco`, `dedos`, `contratos`, `chest`, `cargados` y `xr`). La de la Mesa AR falló una vez con otras tres en marcha; a solas pasa entera.
- **No ejecutado:** Android, iPhone y Quest de verdad; revisor independiente (repaso hecho por el mismo agente).

## Siguiente
Lo que más pesa ahora es dibujar: preparar los cuerpos y las sombras (unos 3 ms). Las sombras ya se rehacen una imagen sí y otra no: [sombras-alternas](sombras-alternas.md).
