---
type: design
title: Convenciones y Métricas de Diseño de Niveles (v2.0)
description: Métricas físicas bloqueadas del Rōnin, reglas de blockout en Blender, lenguaje visual Sumi-e de guía y presupuestos por sector para móvil.
tags: [level-design, metrics, blender, mobile, sumi-e]
timestamp: 2026-12-08T00:10:00+01:00
---

# Convenciones y Métricas de Diseño de Niveles (v2.0)

> **Fuente única en código:** `src/story/metrics.js` (`STORY_METRICS`).
> **Addon Blender sincronizado:** `tools/blender/stickronin_mapas.py`.
> Regla del pipeline: **Métricas bloqueadas → Blockout/Greybox → Playtest en Android → Arte Sumi-e.**

---

## 1. Bloque de métricas físicas del Rōnin

| Parámetro | Valor bloqueado | Motivo en diseño espacial |
|---|---|---|
| Radio / Altura / Ojos | `0.28 m` / `1.80 m` / `1.60 m` | Escala real de puertas, pasillos y línea de visión (`losClear`) |
| Paso fijo / Gravedad | `1/60 s` / `24.0 m/s²` | Paridad exacta entre juego (`SRPhysics`) y recorrido en Blender |
| Velocidad correr / sigilo | `6.8 m/s` / `3.0 m/s` | 2 min entre Altares ≈ 300–500 m de ruta efectiva con combate |
| Escalón automático (`sr_camino`) | `≤ 0.62 m` | Cualquier escalera o borde pisable sin saltar debe medir `≤ 0.62 m` |
| Salto (`jumpVy = 10.5 m/s`) | Altura efectiva `~2.6 m` | Muros de `≤ 2.2 m` se suben con salto directo; `> 2.6 m` piden pared o gancho |
| Coyote time / Buffer salto | `0.12 s` / `0.13 s` | Perdón táctil al saltar desde bordes de tejado |
| Gancho a tejados (anclaje) | `dy: 1.3–13.0 m`, `dist: 1.2–14.0 m`, borde `y ≥ 2.0 m` | Separación recomendada entre tejados enganchables: `6–11 m` |
| Gancho ofensivo (combate) | `dist: 2.4–16.0 m`, `vel: 28 m/s` | Permite saltar a arqueros en tejados y enemigos voladores |
| Asesinato aéreo (desde altura) | `dy ≥ 2.2 m`, radio horizontal `≤ 5.5 m` | Todo tejado pensado para sigilo debe elevarse al menos `3.5–4.0 m` |

---

## 2. Dimensiones mínimas de arquitectura (Blockout en Blender)

- **Anchura mínima de tejado de combate:** `2.6 m` (permite duelos 1v1 sin caerse por un paso atrás).
- **Anchura mínima de callejón:** `4.0 m` (evita que la cámara 3D en móvil choque contra paredes).
- **Altura de 1.ª planta:** `3.8 m` (alcanzable con escalada corta o gancho).
- **Altura de 2.ª planta / torre:** `7.4 m` (ventaja clara de sigilo, visión del hito y asesinato aéreo).
- **Presupuesto móvil por sector:**
  - Sector activo (IA + colisión + detalle): radio `42 m` alrededor del jugador.
  - Sector en LOD lejano (siluetas/hitos): radio `42–72 m`.
  - Histéresis de frontera: `5 m` (evita activar/desactivar en bucle al cruzar Azoteas ↔ Bosque).

---

## 3. Lenguaje visual Sumi-e de guía (sin flechas flotantes ni texto)

- **60 % papel / 30 % tinta / 10 % bermellón:**
  - **Camino crítico:** más contrastado e iluminado; cada distrito tiene un **hito lejano dominante** (torre, torii rojo, sakura gigante) visible desde las azoteas.
  - **Color de acento reservado (bermellón `#c8102e`):** solo para el jugador, peligro (`危`), sangre, Altares y objetivos/sellos de misión. **Nunca** usarlo en decoración aleatoria.
  - **Anclajes de gancho:** indicador claro blanco/bermellón solo en cornisas y ramas realmente alcanzables (`sr_gancho = True`).

---

## 4. Ritmo e intensidad (Sawtooth)

- **Altar cada 2–4 minutos** de recorrido estándar (sesiones móviles de 5–15 min).
- Alternar picos (emboscada / duelo / minijefe) con valles breves (tejado tranquilo de observación, atajo desbloqueable, Altar).
- Patrón de enseñanza de mecánicas: **Introducir seguro → Desarrollar → Girar → Combinar** (p. ej. primer soldado aislado en callejón antes de patrulla + arquero en tejado).
