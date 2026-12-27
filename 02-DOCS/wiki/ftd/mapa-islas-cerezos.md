---
type: ftd
title: Islas de los cerezos (mapa 1)
description: Sustituye al bosque de sakura por cuatro islas flotantes según la lámina de Daniel, con vacío de verdad entre ellas.
tags: [mapa, islas, vacio, sculta, blender]
author: Slendymax
branch: claude/peaceful-kare-b5e91f
status: en curso
timestamp: 2026-12-27
---

# Islas de los cerezos

## Intención
Rehacer el mapa de sakura a partir de la lámina de Daniel: islas de roca sobre un mar de nubes, cascadas, pagoda, huertos, aldea y un sakura colosal con balcones.

## Alcance aprobado (27 dic 2026, «Vacío de verdad»)
- 78 × 78 m, cuatro islas (aldea, pagoda, huertos, árbol casa), cinco puentes y el barco volador.
- Caer quita un 10 % de la vida, nunca mata y te devuelve al borde. Los enemigos que caen mueren y cuentan como baja; los jefes vuelven a tierra.
- Siempre de día, aunque la noche de niebla esté encendida.
- Se conservan la dificultad (`FORH`), los pétalos, los voladores y el desbloqueo en la oleada 20 de la ciudad.
- sculta: puentes, muelles, barco, molinos, puestos, torii, vallas, faroles. Blender: terreno, casas, pagoda, árboles.
- Rendimiento: no peor que el bosque anterior.

## Lista
- [x] Trazado (`src/engine/cerezos.js`) y modelos (`models/cerezos/cerezos.glb`).
- [x] Dibujo en el juego (bloque «ISLAS DE LOS CEREZOS» de `index.html`).
- [x] Vacío: `cerHold`, `cerEdge`, `cerFall`, `cerKill`, `cerStep`.
- [x] Apariciones en tierra (`cerSpot`), suelo de los arroyos sin agujeros.
- [ ] De huertos a árbol casa los zombis no llegan (mueren por el camino).
- [ ] Las oleadas no acaban: quedan 1-2 enemigos sin alcanzarte.
- [ ] Balcones: suben, pero se caen y vuelven a empezar.
- [ ] El Ōmukade se atasca al entrar en el puente (7.2, 10.5, 9.2). Margen de `inBoundsFn`.
- [ ] `hierba` y `arbusto` están en el trazado y no en el archivo de modelos.
- [ ] Separar los dos salones de la pagoda (tejados solapados).
- [ ] Textos del juego, dojo, armería, Info y Mesa AR.
- [ ] `tests/unit/cerezos.test.js`, resto de pruebas y fps frente a la ciudad.
- [ ] Roadmap, handoff, CLAUDE.md, diario; marcar `mapa-bosque-sakura.md` como sustituido.
- [ ] Borrar los apoyos de `scripts/_*` y subir a `dev`.

## Evidencia
- `node scripts/_hole.mjs`: 13.177 casillas de tierra, 0 sin suelo.
- `ONLY=apariciones node tests/e2e/verify-cerezos.mjs`: todo bien.
- `ONLY=carga,vacio`: caída, bajas por caída y jefe que vuelve, bien; falta `hierba`/`arbusto`.
- `ONLY=camino`: 3 de 4 tramos. `ONLY=oleadas`: falla en las cuatro islas.
- Sin medir: fps. Sin repetir: `balcon` y `jefes` tras arreglar los arroyos, y las pruebas generales.

## Siguiente paso
`ONLY=camino,oleadas`: seguir a los zombis que mueren entre huertos y árbol casa y a los que quedan vivos al final (apoyo: `node scripts/_dbg.mjs archivo.js`).
