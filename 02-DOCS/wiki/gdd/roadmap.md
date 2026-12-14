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
1. Medir en Android real (referencia emulada `CPU ×4` en `412×915`: Ciudad `19,6 FPS` vs Bosque `9,1 FPS`).
2. Simplificar enemigos lejanos y limitar los visibles.
3. Gore y partículas según presupuesto.
4. Valorar dividir `index.html`.

## C2 · 2.ª Campaña por venir (Planificación cerrada · 14 dic 2026)
> Plan maestro detallado en [`02-DOCS/wiki/planes/segunda-campana.md`](../planes/segunda-campana.md) y evidencia empírica de 5 h en `02-DOCS/raw/worklog/2026-12-14-playtest-5h-campana2.md`.
**Puerta:** Daniel valida el plan de contenido, rebalanceo y mejoras visuales post-v1.8 (sin botones táctiles nuevos y manteniendo la dirección survivor hack-and-slash).
1. **Parche de integridad post-v1.8 (`c2-1`):** corrección de los 20 bugs/hallazgos `B-01..B-20` (paridad completa de Ōmukade, bloqueo `done='1'` en `kgPickOni`, softlock de Onis en copas del Bosque `B-14`, auto-salto de valla `B-13`, veneno no letal y anti-atascos).
2. **Rebalanceo empírico de progresión (`c2-2`, `c2-3`):** rescate de `Nitō`/`Tekkō`, acotado de `Ofuda`, corrección de 5 estilos `Ryū` regresivos, desbloqueo híbrido `WPU` (`×3` peso + planos en Armería), *Pity* Kintsugi en `Piedra de los dioses`, curva híbrida de cofres + tope de `2 Henge` activos, convergencia de las 5 monedas del Árbol v2, 2 santuarios `Hokora` en suelo y `🎲 Dados` que rotan Kami.
3. **Sistema de mejoras visuales Sumi-e y Despertar `真打 Shin'uchi` (`c2-4`, `c2-5`):** evolución visual de estelas `trMat` y armas 3D por rareza/afilado, insignias 3D de `Henge` sobre el Rōnin, chips `−1 golpe por zombi` en cartas `#kgo` y 12 evoluciones supremas de arma en oleadas 12–16.
4. **3 nuevos biomas + objetivos vivos en arena (`c2-6`..`c2-9`):** Campanas Malditas `鐘`, Círculos de Purificación `祓` y Mensajeros en tejados; **Puerto Fantasma de Dan-no-ura** (Marea Carmesí + **Umibōzu**), **Fragua Volcánica del Monte Hiei** (escoria + **Shuten-dōji**) y **Eclipse del Santuario Roto** (clima de Kami + **Yamata-no-Orochi** en oleada 25).
5. **Contratos de Calamidad `災 (1–10)`, Altar Kintsugi y Ranking separado (`c2-10`):** dificultad modular con sellos por arma, sumidero infinito para excedentes post-Árbol (`+72 印`, `🪙/角/霊/桜`) y separación de Camino Puro (Ol. 1) vs Salidas `道`.

## Not Now
Modo Historia, botones nuevos, publicar en tienda, migrar de motor y Asedio online.
