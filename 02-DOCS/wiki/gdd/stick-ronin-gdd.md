---
type: design
title: Stick Rōnin 3D — GDD (Dirección v3 · survivor hack-and-slash)
description: Game Design Document vivo. Desde el 8 dic 2026 el juego es un survivor hack-and-slash de oleadas; el Modo Historia estilo Sekiro se descartó.
tags: [gdd, game-design, survivor, hack-and-slash, mobile, sumi-e]
timestamp: 2026-12-08T21:00:00+01:00
status: agreed-v3
---

# Stick Rōnin 3D — Game Design Document (GDD)

> **Cambio de dirección (8 dic 2026, Daniel):**
> - El Modo Historia (brawler vertical estilo Sekiro, v2.0) no le gustó y se **descartó**. Se quitó de `index.html`.
> - Stick Rōnin vuelve a centrarse en lo que ya funciona: **survivor hack-and-slash de oleadas**.
> - El GDD v2.0 anterior está en el historial de git (commit 7d96e11).

## 1. Qué es
Survivor 3D de stickmans con armas japonesas, en tinta sumi-e (blanco, negro y rojo). Juegas en oleadas crecientes de zombis, yokai, onis y jefes. Está pensado para Android táctil (dos pulgares) y también para PC.

## 2. Pilares
| Kanji | Pilar | Qué significa |
|---|---|---|
| 斬 | Hack-and-slash con peso | Combos, cargados y especiales que se notan; cada golpe se lee. |
| 群 | Hordas y supervivencia | Oleadas crecientes, yokai, onis y jefes: aguantar, moverse, limpiar. |
| 鍛 | Progresión que engancha | Kago, forja, cofres 箱 con objetos 道具, armas desbloqueables, estilos Ryū, árbol y prestigio. |
| 墨 | Tinta clara en 2 pulgares | Visual antes que texto, pocos botones y 60 fps en Android. |

## 3. Bucle de juego
1. **Partida:** eliges 2 armas en la armería y juegas oleadas. Entre oleadas hay cartas Kago, forja y tienda. Cada 5 oleadas sale un jefe. Las bajas llenan la barra 箱: cada vez que se llena aparece un cofre con un objeto pasivo 道具; dos objetos de la misma pareja a nivel 3 te transforman (Henge). Desde la oleada 10 la dificultad sube más rápido (`KG.late`).
2. **Meta:** al morir, el oro va al árbol del rōnin. Superar la oleada 20 abre las islas de los cerezos y el prestigio.

## 4. Combate (decisiones vigentes)
- **Un solo botón para especial y dash (8 dic 2026):**
  - LANZAR hace el especial si está listo.
  - Si el especial está recargando, LANZAR gasta una de las **2 cargas de dash**. Las cargas vuelven de una en una, cada ~1,25 s.
  - Encima del botón hay 3 puntos: el rojo es el especial y los blancos son el dash.
- **Esquiva perfecta 避:** haz dash justo antes del golpe. Da cámara lenta, el siguiente golpe hace ×2, aturde al atacante y **devuelve una carga de dash**.
- **Sin parry ni guardia:** no hay botón de guardia. La defensa es moverse, hacer dash y la esquiva perfecta.
- **Menos botones:** no se añaden botones nuevos al HUD táctil sin hablarlo con Daniel.

## 5. Ideas recicladas del Modo Historia (para la Arena)
- **Avisos 危 (hecho):** 危 encima y zona roja en el suelo que se llena hasta el golpe, en onis y jefes. Se esquivan con dash.
- **Postura y ejecución 忍殺 (hecho en jefes):** barra amarilla bajo la vida de Ō-oni y Karura. Los golpes (más por la espalda) y las esquivas perfectas la llenan; rota, el jefe queda aturdido y el siguiente golpe le quita el 18 % de la vida. Código propio (`BPO`); no usa `engine/story-core.js`.
- **Game feel por niveles:** hit-stop, temblor, destello y bajada breve del sonido, escalados según el tipo de golpe.

## 6. Fuera de alcance (Not Now)
- Modo Historia o brawler estilo Sekiro.
- Botones nuevos en el HUD táctil.
- Publicar en tienda antes de cerrar combate, contenido y rendimiento.
- Migrar a otro motor.
- Asedio con amigos reales por red.

## 7. Dónde está el detalle
- Sistemas actuales (Kago, forja, armas, enemigos, mapas): `CLAUDE.md` y `02-DOCS/wiki/ftd/`.
- Estilo visual: `02-DOCS/wiki/arte/estilo-visual.md`.
- Plan por fases: [roadmap.md](roadmap.md). Estado vivo: [handoff.md](handoff.md).
