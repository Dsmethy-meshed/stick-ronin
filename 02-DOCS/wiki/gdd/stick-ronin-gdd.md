---
type: design
title: Stick Rōnin 3D — GDD (Dirección v2.0)
description: Game Design Document vivo del giro hacia brawler acrobático vertical estilo Sekiro en mapa semiabierto Sumi-e, conservando la v1.7 como Modo Arena.
tags: [gdd, game-design, game-feel, combat, mobile, sekiro, sumi-e]
timestamp: 2026-12-07T23:50:00+01:00
status: agreed-v1
---

# Stick Rōnin 3D — Game Design Document (GDD)

> **Documento vivo** nacido de la sesión Grill-Me con Daniel (7 dic 2026). Define la nueva dirección principal del juego a partir de la base **v1.7**.
> Ver el plan de ejecución por hitos en [roadmap.md](roadmap.md).

---

## 1. Resumen ejecutivo y giro estratégico

**Stick Rōnin 3D** parte de una base sólida en **v1.7** (survivor/action 3D en Three.js 0.172.0 para Android táctil y PC, estética Sumi-e, 12 armas japonesas con estilos Ryū y martillos Tsuchi, Kago, Forja sencilla, Árbol del Rōnin, 2 mapas, yokai, 2 jefes, multijugador WebRTC Cacería/Asedio, 37 SFX CC0, editor propio de animaciones y editor de mapas en Blender).

### Decisión de rumbo (el pivote)
- **Nuevo juego principal — Modo Historia:** Un **brawler acrobático vertical con combate estilo Sekiro**, ambientado en un **mapa único semiabierto por distritos conectados**, 100 % para un jugador.
- **Modo Arena / Arcade (v1.7 congelada):** El *Survivor* actual (oleadas, roguelite Kago completo, Forja por rarezas, 12 armas completas y multijugador Cacería/Asedio) **se congela tal como está en v1.7** y pasa a ser un **modo arcade / minijuego** dentro del mismo título, conectado solo por progreso cosmético, estilos y logros de cuenta.

### Gancho en una frase
*Salta con el gancho por tejados en tinta sumi-e, cae desde las alturas, choca acero leyendo la postura rival y remata con sello bermellón desde la pantalla táctil del móvil.*

---

## 2. Identidad, estética MDA y pilares de diseño

### Estética objetivo (MDA)
- **Challenge (Desafío):** Leer la intención enemiga, encadenar desvíos (parry), responder a ataques imparables (`危`) y administrar el riesgo entre Altares.
- **Sensation (Sensación visceral):** Cada choque de acero, tajo limpio, suspensión aérea y ejecución mortal debe sentirse físico, seco y ruidoso.
- **Discovery (Exploración):** Rutas verticales por tejados y ramas, atajos que conectan sectores, santuarios secretos con sellos discretos y misiones puramente visuales.

### Pilares de diseño (filtros para aprobar o cortar cualquier idea)
1. **Acrobacia vertical y gancho fluido:** Tejado, rama, salto y gancho ofensivo como lenguaje natural de movimiento y combate.
2. **Choque de acero y postura:** Combate táctico basado en guardia, desvío con timing, ruptura de postura y ejecuciones letales.
3. **Sigilo y lectura táctica:** Patrullas que vigilan, asesinatos aéreos desde tejados y amenazas claramente telegrafiadas antes de golpear.
4. **Sumi-e visceral en dos pulgares:** Estética 60 % papel / 30 % tinta / 10 % rojo bermellón con controles cómodos y generosos en pantalla táctil Android.

### Reglas creativas heredadas y obligatorias
- **Muy arcade y visual antes que texto:** Cero paredes de diálogos ni tutoriales largos; objetivos, peligro y recompensas se comunican con sellos, siluetas, luces y sonido.
- **Móvil primero (Android táctil):** Todo verbo nuevo debe ser cómodo y fiable con dos pulgares en un teléfono de 6".
- **Disciplina Sumi-e:** Papel claro, tinta negra cálida para personajes/entorno y bermellón reservado para jugador, sangre, señales `危` e hitos de interfaz (brillos aditivos solo como acentos breves).

---

## 3. Estructura de bucles (Loops)

```text
Moment-to-moment (segundos)
  Leer intención (destello / 危) → Parry / Mikiri / Salto / Gancho → Romper postura → Ejecución mortal
        │ alimenta tensión y dominio
Session loop (5–15 minutos en móvil)
  Altar → Ruta vertical por distrito → Sigilo / Duelos / Emboscada → Misión / Atajo → Altar o Jefe (2 fases)
        │ alimenta desbloqueos y maestría
Meta loop (varias sesiones)
  Técnicas Ryū + Herramientas Shinobi + Sellos discretos + Cazas repetibles ↔ Desbloqueos compartidos con Modo Arena
```

---

## 4. Combate, Game Feel y ergonomía móvil

### 4.1 Controles en móvil (máx. 4 botones principales + Lock-on inteligente)
| Zona | Control | Acción principal | Comportamiento táctil clave |
|---|---|---|---|
| **Pulgar izq.** | Joystick virtual | Movimiento + sigilo/agacharse contextual | Respuesta inmediata; transición fluida entre correr, caminar y sigilo en tejados |
| **Pulgar der. 1** | `Ataque` | Tajo / combo terrestre y aéreo / Ejecución mortal | Cambia contextualmente a ejecución cuando el rival está con postura rota o bajo sigilo |
| **Pulgar der. 2** | `Guardia / Parry` | Toque = Desvío (Parry) · Mantener = Guardia | **Cancelación de arranque de ataque** para no quedar vendido tras un tap rápido |
| **Pulgar der. 3** | `Esquiva / Mikiri` | Esquiva direccional · Pisotón **Mikiri** ante estocada `危` | Prioriza lectura clara frente a estocadas rojas |
| **Pulgar der. 4** | `Salto / Acrobacia` | Salto, impulso en pared/tejado, saltar barridos `危` | Incluye *coyote time* e *input buffering* |
| **Contextual** | `Gancho` / `Asesinato aéreo` | Se dispara al apuntar/saltar hacia anclaje o enemigo marcado | Cero botón extra saturando el pulgar derecho |
| **Secundario** | `Herramienta Shinobi` + `Lock-on` | Activa herramienta equipada; Lock-on inteligente en duelo | Cámara centrada automáticamente en duelo con cambio sencillo de objetivo |

### 4.2 Calibración «Duro pero generoso en móvil» (valores iniciales a validar en Hito A)
- **Ventana de desvío (Parry):** objetivo inicial de **~220–250 ms** (ligeramente más amplia que un Sekiro de consola para absorber latencia táctil y variaciones de framerate móvil).
- **Cancelación temprana:** los primeros frames de anticipación de un ataque normal pueden cancelarse con `Guardia/Parry` o `Esquiva`.
- **Señales de lectura obligatorias:**
  - *Ataque parreable:* pose de anticipación exagerada + destello blanco/dorado en el arma + silbido de inicio.
  - *Ataque imparable:* **kanji/sello rojo `危`** sobre el atacante + timbre grave distinto (estocada → `Mikiri`; barrido bajo → `Salto`; agarre → `Esquiva`).

### 4.3 Gancho híbrido y Brawler aéreo
- **Uso de exploración (estilo tejados):** anclajes fijos en tejados, faroles, torres y ramas para escapar, flanquear, abrir atajos o caer en **asesinato aéreo**.
- **Uso ofensivo en combate:** engancharse directo hacia enemigos lejanos o voladores para cerrar hueco al instante o rematar en el aire.
- **Sensación aérea:** micro-suspensión de gravedad al conectar golpes en el aire (permitiendo combos aéreos breves y nítidos) y opción de remate estrellando al enemigo contra el suelo/tejado.

### 4.4 Capas de contundencia ("que los golpes duelan")
Valores iniciales de diseño (a ajustar en Hito A; nunca mueven colisiones ni frenan el decay de cámara durante el *hit-stop*):

| Evento | Hit-stop | Trauma / Cámara | Visual Sumi-e | Audio por capas |
|---|---|---|---|---|
| **Bloqueo normal** | Ninguno o mínimo | 0.10–0.20 | Chispas secas blancas/grises + leve retroceso | Choque metálico apagado |
| **Parry perfecto / Mikiri** | 40–60 ms | 0.35–0.50 | Chispas doradas/naranja intenso + onda en la hoja | Timbre agudo resonante + subida de postura |
| **Tajo limpio / Aéreo** | 30–50 ms | 0.25–0.40 | Impulso físico del atacante, cuerpo doblado/empujado, salpicadura tinta/rojo | Silbido de filo + corte de carne |
| **Ruptura / Ejecución mortal** | 100–150 ms | 0.75–1.00 | **Flash negativo Sumi-e** (1–2 frames tinta↔papel con rojo intacto), **sello hanko bermellón**, breve ángulo cinematográfico | *Ducking* 0.5 s de fondo + remate visceral |

- **Accesibilidad obligatoria:** opciones para ajustar intensidad de *shake* (0–100 %), reducir/desactivar flashes negativos y reducir movimiento de cámara.

---

## 5. Mundo semiabierto, Distrito Piloto, Enemigos y Jefes

### 5.1 Estrategia de mundo y construcción por capas
- El objetivo final es un **mapa único semiabierto por distritos conectados**.
- **Regla de construcción:** antes de expandir al mapa completo, se construye y valida **1 solo gran Distrito Piloto** (**Azoteas conectadas con la entrada del Bosque de Sakura**).
- **Pipeline espacial:** *métricas del jugador bloqueadas → blockout/greybox en Blender (`stickronin_mapas.py`) → playtest de saltos/gancho/sigilo → pase de arte Sumi-e*.

### 5.2 Reglas de Altares (Checkpoints) — Puro Sekiro estricto
- Ritmo de colocación: un Altar cada **2–4 minutos** de recorrido para encajar con partidas móviles cortas.
- Al descansar o morir en un Altar:
  - Se recupera vida y cargas de herramientas.
  - **Reaparecen las patrullas y enemigos normales** del distrito.
  - **Permanecen** los jefes principales/minijefes derrotados, misiones completadas y atajos abiertos.
  - **Penalización por muerte:** se pierde una fracción de la `Esencia/Monedas` sin gastar acumulada en ese tramo.

### 5.3 Población híbrida de enemigos
| Familia | Dónde aparece | Mecánica principal |
|---|---|---|
| **Humanos armados** (soldados, samuráis, shinobis) | Azoteas, calles, puestos de guardia y castillo | Tienen guardia, barra de postura, patrullas con alerta de sigilo, ataques parreables y ataques `危` (estocadas/barridos) |
| **Zombis corruptos y Yokai** (kappa, kasa, rokuro, tengu, onis) | Transición y zonas malditas del Bosque | Emboscadas, presión de área/comportamientos especiales adaptados a lectura clara (`危` y desvío/salto) |

### 5.4 Diseño del Distrito Piloto: 3 Misiones + Opcionales + Cazas
Todas las misiones son **100 % jugables y visuales** (marcadores ambientales, sellos, humo/hogueras, sin bloques de texto):
1. **Misión 1 · Infiltración vertical en Azoteas:** Escalar y cruzar por tejados con el gancho hasta eliminar al Capitán (por sigilo aéreo o duelo).
2. **Misión 2 · Purificar el límite del Bosque:** Superar la emboscada híbrida (patrulla + yokai/zombis) en la frontera Azoteas–Bosque.
3. **Misión 3 · Abrir el Santuario del Jefe:** Vencer al minijefe guardián y desbloquear el atajo hacia la arena del Jefe.
- **Capas extra:** objetivos opcionales en misión (no ser detectado, abrir atajos, hallar herramienta secreta) + **encargos de caza repetibles** desde el Altar (variantes yokai y campeones).

### 5.5 Jefes (2 fases / 2 sellos de ejecución)
- **Jefe del Distrito Piloto:** **Nuevo Maestro Samurái / Rōnin rival**. Duelo puro de espadas, lectura de ritmo, parry, Mikiri y cambio de patrón en la 2.ª barra de postura/vida.
- **Jefes futuros (siguientes distritos):** **Ō-oni** y **Karura** conservan su identidad (agarre/aplastar y vuelo/monta con gancho), re-diseñados para integrarse en el sistema de postura, telegraphs `危` y ejecuciones de 2+ fases.

---

## 6. Progresión, Arsenal, Economía y Retención

### 6.1 Arsenal en Modo Historia (sin multiplicar costes ×12)
- **Arma principal de duelo:** **Katana** calibrada al detalle para parry, combos aéreos y ejecuciones (con expansión posterior curada a 3–4 armas cuerpo a cuerpo estrella —como Nitō, Ōdachi o Naginata— una vez validada la Katana).
- **Herramientas Shinobi:** las armas tácticas/proyectiles existentes (*Shuriken, Yumi, Tanegashima, Ofuda, Kusarigama...*) se reorientan como **Herramientas Shinobi** intercambiables con usos limitados recargables en Altar.
- El arsenal completo de **12 armas** permanece disponible tal cual en el **Modo Arena / Survivor**.

### 6.2 Mejora de armas y Bendiciones sutiles (sin RNG)
- **Fuera del Modo Historia:** sin rarezas aleatorias, sin piedras de afilar RNG y sin lluvia de tarjetas roguelite Kago en mitad del combate.
- **Mejora del arma principal:** centrada en desbloquear **técnicas y estilos Ryū** (nuevos golpes de combo, desvío aéreo, contraataques, remates) y en **evolucionar Herramientas Shinobi**.
- **Bendiciones muy sutiles:** únicamente **sellos pasivos discretos** descubiertos en santuarios ocultos o encargos (ej. chispa breve tras parry perfecto, sigilo mejorado), sin tapar el duelo ni desequilibrar números.

### 6.3 Economía de 2 recursos
| Recurso | Cómo se obtiene (Faucets) | En qué se gasta (Sinks) | Regla al morir |
|---|---|---|---|
| **Esencia / Monedas** *(blando)* | Patrullas, encargos de caza, exploración | Consumibles tácticos, recargas y técnicas menores | **Se pierde parte** de lo no gastado |
| **Acero / Memorias** *(duro)* | Misiones, minijefes, jefes y secretos | Estilos/técnicas Ryū clave y evolución de Herramientas Shinobi | **Permanente** (con tope por progreso para no romper jefes) |

### 6.4 Retención y puente de cuenta con el Modo Arena
- **Puente entre modos:** el Modo Historia y el Modo Arena/Survivor comparten **desbloqueos cosméticos, estilos visuales y progreso de cuenta**.
- **Motivos para volver tras vencer al Jefe:** objetivos opcionales de sigilo perfecto, encargos/cazas desde el Altar y mejoras de estilo/cosmética entre ambos modos.

---

## 7. Arquitectura técnica y qué queda fuera (Not Now)

### 7.1 Base tecnológica acordada
- Se mantiene **Three.js 0.172.0 Web** para el juego completo (también para los futuros distritos conectados), conservando el pipeline **Sumi-e**, el **editor de animaciones propio (AutoPose / AutoPhysics)** y el addon **Blender (`stickronin_mapas.py`)**.
- **Evolución técnica obligatoria:** salir de un monolito único hacia **código modularizado** y **carga/culling/LOD por sectores** para que el mapa semiabierto corra fluido en navegador móvil Android.

### 7.2 Explícitamente FUERA por ahora (*Not Now*)
1. **Multijugador en el Modo Historia:** Historia es 100 % para un jugador; Cacería PvP y Asedio coop viven únicamente dentro del Modo Arena (v1.7).
2. **Construir otros distritos antes de validar Hito A y Hito B:** Prohibido abrir Bosque profundo, Templo o Castillo antes de que el Callejón de Duelo y el Distrito Piloto funcionen en Android.
3. **Narrativa pesada:** Nada de diálogos extensos, cinemáticas largas ni árboles de conversación.
4. **Las 12 armas como principales de duelo:** Primero Katana perfecta; después, como mucho, un núcleo curado de cuerpo a cuerpo.
5. **Kago de tarjetas/fusiones y Forja RNG dentro de la Historia:** Quedan exclusivos del Modo Arena.
6. **Migración a Godot:** Descartada; la apuesta actual es Three.js Web optimizado por sectores.
