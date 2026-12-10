---
type: ftd
title: Lobo 狼 (okami) como enemigo
timestamp: 2026-12-10
---

# Lobo 狼 (okami) como enemigo

## Intención
Daniel pidió bestias que te persigan, con extremidades procedurales y física creíble.
El lobo facetado de papel (`models/okami.glb`, hecho con sculta) entra en el juego como yokai `okami` que caza en manada.

## Alcance
- **Sí:**
  - IA de manada: persigue, rodea al jugador repartido en círculo y ataca de uno en uno;
  - ataque: se agazapa con aviso 危 en línea y salta con un mordisco;
  - pose procedural con las mismas reglas de codos y rodillas;
  - modelo con instancia propia `ZMW` (y palos si los modelos están apagados);
  - muerte: cae de lado y arde en ceniza;
  - aparición en oleadas (manadas de 2, y de 3 desde la oleada 10), botón en el dojo y textos de ayuda.
- **No:**
  - LOD del lobo;
  - galope;
  - nodo del bestiario en el árbol;
  - lobos en el Asedio.

## Lista
- [x] `okami-pose.js`: posturas agazapado, salto y mordisco con IK y polos; pruebas nuevas en verde.
- [x] `YK.okami` en `index.html` (update, pose y draw) y `ZMW` en `zmodel.js`.
- [x] Oleadas, dojo, ayuda ℹ y `STY_SM`.
- [x] Prueba en el navegador: manada en el dojo, aviso 危, mordisco, muerte, sin errores.
- [x] Documentos: handoff, roadmap-data, CLAUDE.md.

## Evidencia
- `npx vitest run --dir tests`: 87/87; `okami-pose.test.js` 14/14 (largos fijos, polos y topes también agazapado, en el salto y mordiendo).
- Playwright (915×412, dojo, 3 lobos): `ZMW` cargado, estados walk 79 · crouch 15 · air 13 · rec 13 muestras, 3 mordiscos, aviso 危 visible; tras matarlos, 3 cadáveres que desaparecen a los 1,4 s; `window.__errs` vacío.
- Oleada 8 forzada: `ykWaveSpawn` saca 2 lobos.
- Números: `OKM` (velocidad 6,3, anillo 3,6 m, alcance del salto 5,4 m, agazapado 0,55 s, mordisco 7, espera 1,6-2,8 s, vida base 1,4).

## Siguiente paso
Que Daniel lo pruebe en Android y diga si le gustan la velocidad y el daño.
