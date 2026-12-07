---
type: design
title: Stick Rōnin 3D — Roadmap por Objetivos (Goals)
description: Plan por hitos medibles para evolucionar desde la v1.7 congelada (Modo Arena) hasta el Callejón de Duelo y el Distrito Piloto estilo Sekiro en Three.js móvil.
tags: [roadmap, milestones, goals, mobile, game-feel, vertical-slice]
timestamp: 2026-12-07T23:50:00+01:00
status: agreed-v1
---

# Stick Rōnin 3D — Roadmap por Objetivos (Goals)

> Plan de ejecución derivado del [GDD v2.0](stick-ronin-gdd.md).
> Principio rector: **probar primero los 30 segundos de combate en el móvil antes de construir el mapa grande.**

---

## Resumen de hitos y puertas de decisión

```text
[Fase 0: Base Modular + Modo Arena v1.7]
        │
        ▼
[Hito A: «Callejón de Duelo» (Vertical Slice de Combate y Feel)] ──(Gate Android 45-60 fps + "duele al golpear")
        │
        ▼
[Hito B: «Distrito Piloto: Azoteas → Entrada del Bosque»] ────────(Gate 10-15 min jugables + 3 misiones + Jefe Samurái)
        │
        ▼
[Hito C: Puente de Cuenta + Expansión Multi-Distrito]
```

---

## Fase 0 · Base Modular y Congelación de Arena (v1.7)

**Propósito:** Proteger lo ya construido en v1.7 dejándolo estable como **Modo Arena / Arcade** y preparar el terreno técnico para que el nuevo Modo Historia no rompa ni cargue el código antiguo.

### Objetivos (Goals)
- **Producto:** Selector limpio en el menú principal entre **Modo Historia** (en desarrollo / acceso de pruebas) y **Modo Arena (v1.7)** con todas sus mecánicas intactas (Kago, 12 armas, Forja, Cacería, Asedio).
- **Arquitectura:** Separar en módulos claros los sistemas nuevos (control táctil Sekiro, cámara/lock-on, estado de postura, gancho híbrido y cargador de sectores del mapa) sin degradar el arranque del Modo Arena.
- **Métricas bloqueadas (`level-design`):** Definir y documentar en Blender (`stickronin_mapas.py`) y en código las métricas fijas del Rōnin antes de modelar: altura/distancia de salto, alcance mínimo/máximo de gancho, ancho mínimo de tejado/callejón y altura de escalón.
- **Criterio de salida (Done):**
  - El Modo Arena v1.7 sigue pasando sus regresiones y arranque normal en móvil.
  - Existe un módulo base limpio para montar el escenario del Hito A sin tocar la lógica del Survivor.

---

## Hito A · «Callejón de Duelo» *(Vertical Slice de Combate y Game Feel)*

**Propósito:** Validar en una arena vertical compacta (1 callejón + 2 tejados + anclajes de gancho + 3–4 enemigos de prueba) que **el combate estilo Sekiro + acrobacia aérea funciona y es adictivo en pantalla táctil Android**, antes de modelar el distrito grande.

### Goals medibles de Gameplay y Controles Móviles
- **Ergonomía de 2 pulgares:** 4 botones principales a la derecha (`Ataque`, `Guardia/Parry`, `Esquiva/Mikiri`, `Salto`) + joystick izquierdo + Lock-on inteligente + Gancho/Asesinato aéreo contextuales + acceso limpio a 1 Herramienta Shinobi de prueba (ej. Shuriken).
- **Latencia y perdón táctil:**
  - Ventana inicial de Parry calibrada en **~220–250 ms**.
  - **Cancelación de arranque de golpe** hacia Parry/Esquiva operativa y verificable.
  - *Coyote time* e *input buffering* activos en salto y gancho.
- **Lectura de combate:**
  - Enemigo humano armado con guardia, barra de postura, combo parreable (destello blanco + pose clara) y al menos 2 ataques imparables **`危`** (estocada → Mikiri; barrido → salto).
  - En pruebas sin guía previa en móvil, **>80 % de los ataques `危` y parreables se distinguen a la primera** por señal visual/sonora.

### Goals medibles de Game Feel ("que los golpes duelan")
- **4 niveles de feedback implementados:** bloqueo, parry perfecto/Mikiri, tajo/aéreo limpio y ejecución mortal (*Deathblow*).
- **Choque físico y visual:** chispas direccionales, retroceso/desequilibrio físico, *hit-stop* escalado (sin congelar decaimiento de cámara), **flash negativo Sumi-e + sello bermellón** en ruptura/ejecución y suspensión breve en combo aéreo de ≥2–3 golpes.
- **Audio por capas:** silbido, choque metálico vs carne distinto, timbre grave de `危` y *ducking* breve de fondo en ejecución.
- **Accesibilidad:** interruptores funcionales para intensidad de *shake* y reducir flashes.

### Goals medibles de Contenido y Rendimiento Móvil
- **Contenido mínimo:** 1 Callejón de pruebas en blockout/Sumi-e con 2 alturas de tejado, 4+ anclajes de gancho, 1 soldado básico, 1 samurái duelista y 1 enemigo volador/elevado para probar el gancho ofensivo.
- **Rendimiento Android:** **≥45–60 fps constantes** en Android gama media (y en emulación CPU ×4) con 4–5 entidades activas en combate, cero pérdidas de contexto WebGL y sin atascamientos de colisión/gancho.

### Puerta Go / No-Go (A → B)
> **No se empieza a modelar el Distrito Piloto** hasta que Daniel juegue el «Callejón de Duelo» en su propio Android y confirme 3 cosas: (1) los golpes y el parry se sienten contundentes, (2) los controles táctiles responden cómodos en combate intenso y (3) el gancho por tejados y hacia enemigos fluye sin frustración.

---

## Hito B · «Distrito Piloto: Azoteas → Entrada del Bosque» *(Vertical Slice de Mundo)*

**Propósito:** Demostrar la estructura completa del Modo Historia en **1 gran distrito semiabierto**: exploración vertical, sigilo, Altares estrictos, población híbrida, 3 misiones visuales, progresión de Katana/Herramientas y un Jefe Memorable.

### Goals medibles de Diseño de Niveles y Pacing
- **Pipeline Blender:** Layout completo validado en *blockout/greybox* con `stickronin_mapas.py` antes del acabado final de tinta Sumi-e.
- **Pacing de sesión móvil:**
  - **2–4 minutos** de desplazamiento normal entre Altares.
  - **10–15 minutos** de duración objetivo para recorrer el distrito completo en una sesión cómoda (con atajos desbloqueables para volver rápido al Jefe).
  - **Navegación sin texto:** rutas y objetivos legibles mediante contraste lumínico Sumi-e, hitos visuales altos (torii/torre/árboles) y señales rojas puntuales.
- **Altares estrictos:** descansar/morir cura, regenera patrullas normales y aplica pérdida parcial de `Esencia` sin gastar; misiones, atajos, minijefes y jefe derrotados persisten.

### Goals medibles de Contenido y Encuentros
- **Población híbrida:** patrullas humanas armadas en las Azoteas (con cono de visión, estado de sospecha/alerta y asesinato aéreo desde tejados) + transición a zona maldita del Bosque con zombis corruptos y yokai (mínimo 2 tipos de yokai adaptados con lectura clara).
- **Misiones del Distrito Piloto:**
  1. Infiltración vertical en Azoteas hasta el Capitán.
  2. Purificar emboscada híbrida en el límite del Bosque.
  3. Derrotar al minijefe guardián y abrir el santuario del Jefe.
  - Más **≥2 objetivos opcionales** (sigilo limpio / atajo / secreto) y **≥2 encargos de caza repetibles** desde el Altar.
- **Jefe del Distrito Piloto:** **Maestro Samurái / Rōnin rival** con **2 fases / 2 sellos rojos de ejecución**, ataques parreables, al menos 2 variantes de peligro `危` y cambio de ritmo en la 2.ª fase.

### Goals medibles de Progresión y Economía
- **Arsenal e historial de mejoras:**
  - Katana principal con **≥2 técnicas/estilos Ryū desbloqueables** que añadan acciones reales (no solo +X % daño).
  - **≥2 Herramientas Shinobi** activas y evolutivas adaptadas desde el arsenal existente (p. ej. *Shuriken* y *Kusarigama/Ofuda/Tanegashima*).
  - **≥2 sellos pasivos muy discretos** ocultos en santuarios/secretos del distrito.
- **Balance de 2 recursos:** `Esencia/Monedas` (blando, con riesgo) y `Acero/Memorias` (permanente, acotado) balanceados para que el Jefe siga requiriendo dominar el parry/postura y no pueda ser anulado a base de farmeo infinito.

### Goals medibles de Rendimiento Móvil (Hito B)
- **Culling / LOD por sectores activo:** las piezas y enemigos fuera del sector cercano reducen o pausan coste de dibujo y física.
- **Framerate objetivo:** **≥45–60 fps** sostenidos en Android gama media durante el cruce Azoteas ↔ Bosque, con transiciones sin tirones perceptibles y **0 errores no capturados** en Sentry durante sesiones completas de prueba.

---

## Hito C · «Puente de Cuenta y Expansión Multi-Distrito»

**Propósito:** Escalar el juego hacia la campaña completa solo cuando el Distrito Piloto haya demostrado retención y solidez técnica en Android.

### Goals medibles
- **Puente Historia ↔ Modo Arena:** sistema compartido de perfil que desbloquea cosméticos, estilos visuales y prestigio entre ambos modos sin mezclar sus economías ni romper el balance.
- **Expansión de Jefes heredados:** adaptar a **Ō-oni** (físico/agarre) y **Karura** (aéreo/monta con gancho) al sistema de postura, señales `危` y 2+ fases para los nuevos distritos.
- **Nuevos distritos conectados:** expandir hacia **Bosque de Sakura profundo** y **Templo / Fortaleza** mediante streaming/gestión por sectores sin superar el presupuesto de memoria WebGL establecido en el Hito B.
- **Expansión curada de armas principales:** evaluar la entrada progresiva de 2–3 armas cuerpo a cuerpo estrella (ej. *Nitō*, *Ōdachi*, *Naginata*) con sus animaciones de parry y ejecución validadas en el editor.

---

## Disciplina transversal y verificación continua

1. **Test silencioso en Android tras cada hito:** Observar a alguien jugando (o jugar en móvil real sin justificarse) anotando: dónde duda qué hacer, cuándo cree que hizo parry y falló, y si el pulgar tapa o falla botones.
2. **El editor acompaña al combate:** Toda nueva animación de ataque, desvío o ejecución del Modo Historia sigue la regla del proyecto de quedar editable/ajustable en el editor de animaciones (`editor.html`).
3. **Respeto estricto al `Not Now`:** Cualquier petición de añadir cooperativo en Historia, cartas Kago en Historia o nuevos distritos antes de superar los Gates A y B se aparca explícitamente en este roadmap.
