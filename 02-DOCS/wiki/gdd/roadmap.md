---
type: design
title: Stick Rōnin 3D — Roadmap (survivor hack-and-slash)
description: Plan por fases desde el giro del 8 dic 2026. Primero combate más claro, luego contenido y progresión, y rendimiento móvil.
tags: [roadmap, survivor, hack-and-slash, mobile, game-feel]
timestamp: 2026-12-09T11:10:00+01:00
status: agreed-v3
---

# Stick Rōnin 3D — Roadmap

> El estado vivo y las tareas están en `roadmap-data.js`, que se ve en `roadmap.html`.
> Este documento fija las fases y sus puertas. Es el orden que eligió Daniel el 8 dic 2026.

## F0 · Giro a survivor ✅
- Retirar el Modo Historia de `index.html`.
- Dash con 2 cargas tras el especial (mismo botón).
- Roadmap y GDD nuevos.

## F1 · Combate más claro (en curso)
**Puerta:** Daniel juega en Android y dice que el combate se entiende y se siente mejor que en la v1.7.
1. Dash con cargas ajustado en Android.
2. Esquiva perfecta 避 pulida: ventana, recarga y señal de golpe entrante.
3. HUD táctil con menos botones y más claros.
4. Avisos 危 en ataques fuertes de onis y jefes. ✅
5. Postura y ejecución 忍殺 en jefes. ✅ (onis grandes, pendiente)
6. Game feel por niveles.
7. Validación en Android.

## F2 · Contenido y progresión
**Puerta:** Daniel quiere seguir jugando después de la oleada 20.
1. Revisión arma por arma.
2. Tercer mapa con Blender/MAPJ.
3. Jefe nuevo: **Ōmukade 大百足** ✅ (ciempiés/gusano yokai procedural con cadena Verlet, 36 patas IK, avisos 危, postura 忍殺 con corte de cola; oleada 15 y Dojo). v2 (9 dic): silueta de ciempiés yokai y trepa las terrazas de la ciudad.
4. Metas largas: árbol (rama 宝 Tesoro ✅), prestigio y desafíos.
5. Cofres 箱 con objetos pasivos 道具 y transformaciones por parejas ✅ (petición de Daniel, 8 dic 2026).
6. Más dificultad desde la oleada 10 ✅ (`KG.late`).
7. **Locomoción procedural de enemigos y horda (`f2-7`) ✅:** 6 marchas procedurales variadas en `SRCrowd` (GPU, 0 CPU extra) + Foot-IK analítico de 2 huesos, *Foot Locking* y muelles de torso (*lean/bank/bob/hit-react*) en enemigos cercanos (`SRLoco`).

## F3 · Rendimiento móvil
**Puerta:** 45–60 fps en el Android de Daniel en la oleada 15 del bosque.
1. Medir en Android real.
2. Simplificar enemigos lejanos y limitar los visibles.
3. Gore y partículas según presupuesto.
4. Valorar dividir `index.html`.

## Not Now
Modo Historia, botones nuevos, publicar en tienda, migrar de motor y Asedio online.
