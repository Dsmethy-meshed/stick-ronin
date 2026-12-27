---
type: ftd
title: Sonidos y efectos visuales más agradables
status: propuesta (falta el sí de Daniel)
timestamp: 2026-12-27T23:00:00+01:00
---

# Sonidos y efectos visuales más agradables

**Pedido (Daniel, 27 dic 2026):** regenerar los sonidos y los VFX para que suenen y se vean mejor y más agradables, investigando skills y herramientas.

**Alcance:** rehacer lo que ya existe. No añade contenido, botones ni ataques. Adelanta r2-5 (estela curva) y r2-8 (golpes con niveles) de [Que se sienta bien](../planes/que-se-sienta-bien.md).
**Fuera:** música, voces, equilibrio y zonas de daño.

## Qué falla hoy (medido el 27 dic 2026)

### Sonido: 37 archivos, 23 sonidos distintos
| Fallo | Dato |
|---|---|
| Metal saturado | `parry_1/2` pasan de 0 dB (+6,5 y +4,6 dBTP) con 305 y 145 muestras recortadas. `slice_1/2/3` e `iai_1` también pasan de 0 |
| Volúmenes desiguales | de -10 LUFS (`slice_2`, `parry_1`) a -29 (`jump_1`), casi 19 de diferencia |
| Cortes chillones | `slice_1/2/3` llevan el 90-97 % de su energía por encima de 2,5 kHz, y es de lo que más suena |
| Golpes que llegan tarde | el pico de `blunt` tarda 190 ms, `boom` 236, `slice_1` 179 y `land` 155 |
| Un sonido para todo | `ready` sale en 46 sitios (carga lista, cofre, santuario, compañero que vuelve) y `charge` en 43 (tu carga y los avisos de enemigos) |
| Sin control de hordas | solo hay una espera de 28-40 ms por sonido. No hay tope de voces ni prioridades |
| Fuera de la mezcla | `chNote` y `chTaiko` (cofre) usan otro `AudioContext`, sin limitador |

### Efectos: capturas del juego real, cada uno aislado
| Efecto | Qué se ve |
|---|---|
| `hi` (esquiva perfecta) y `taikan` (postura rota) | mancha negra plana, cortada en recto por el suelo |
| Estela del tajo | esquinas marcadas (coincide con r2-5) |
| `kgArc` (rayo) | barras negras rígidas; se pidió azul claro |
| Chispas y polvo | las chispas apenas se ven y el polvo nada, sobre suelo claro |
| `zan`, `shinobi`, `boss`, `chest` | nada o casi nada a los 5 y 14 pasos. **Por confirmar:** el reloj de la captura era manual |
| `rai`, `tp`, `henge`, `kgWave` | se leen bien; solo pulir |

## Herramientas
| Herramienta | Decisión | Motivo |
|---|---|---|
| [`sound-effects`](https://github.com/owoevan-dev/sfx-skill) (skill, commit `d03796a`) | **Usar** | MIT, sin cuenta ni IA. Diseña por capas, iguala volúmenes, mide y crea una página para escuchar y opinar. Dice no enviar datos |
| Grabaciones CC0 de FSD50K (las baja esa skill) | **Usar, con permiso** | dan realismo a metal, tela y madera. 2,9 GB de descarga y unos 7,2 GB en total; irían en `F:` |
| `audio-design`, `game-feel`, `juice-apply`, `particle-system`, `shader-glsl` | **Usar** | ya instaladas |
| Effekseer 1.80.8 y los shaders del juego | **Seguir** | ya integrados. Otra librería (three.quarks, wawa-vfx) solo añade peso |
| Stable Audio 3 Small SFX (IA local) | Plan B | pide cuenta y aceptar condiciones, y eso lo haría Daniel. Sin probar en su RTX 3060 de 6 GB |
| ElevenLabs | No | prohíbe ofrecer los sonidos como archivos sueltos y este repositorio es público |
| Paquetes GDC de Sonniss | No | misma razón: no deja redistribuir los sonidos |
| `audiogen`, `add-audio` | No | la primera depende de ElevenLabs; la segunda es síntesis de estilo retro |

## Decisión principal
**Primero una prueba de 6 sonidos y Daniel elige; después, el resto.** El agente mide volumen y brillo, pero no oye. Que suene agradable lo decide Daniel.

## Tareas
Cifras marcadas con (p) = propuesta.

- [ ] **T1 · Mezcla.** En `src/engine/sfx.js`: tope de voces (p: 16 en móvil, 24 en PC) y por familia, prioridad (peligro y daño propio > esquiva y ejecución > golpes > aire), bajada breve del resto en los momentos grandes, categoría `ui` y el cofre dentro del mismo motor. *Hecho cuando:* una prueba lanza 100 golpes en un segundo, no se pasa del tope y el aviso de peligro suena siempre.
- [ ] **T2 · Un sonido por significado.** Repartir los 89 usos de `ready` y `charge` en: carga, carga lista, peligro, premio, menú y vuelta de un compañero. *Hecho cuando:* ningún aviso de enemigo comparte sonido con algo tuyo.
- [ ] **T3 · Prueba de escucha.** Tajo, golpe, esquiva perfecta, salto, peligro y premio en 3 estilos: **A** seco y natural, **B** tinta y madera (suave, con taiko), **C** arcade con pegada. Una página con el sonido actual al lado.
- [ ] **PUERTA 1 · Daniel elige estilo.**
- [ ] **T4 · Todos los sonidos.** Lo que más se repite, con 4-6 tomas. *Hecho cuando:* pico ≤ -1 dBTP; cada familia dentro de ±2 LUFS; golpes con el pico antes de 30 ms (p); cortes con menos del 60 % por encima de 2,5 kHz (p); menos de 700 KB en total (p); procedencia en `audio/sfx/LICENSES.md`.
- [ ] **T5 · Los efectos rotos.** `hi`, `taikan`, estela curva (`updateKF`, `kfHits`, sin tocar daño), rayo con grosor y color, chispas y polvo visibles. Confirmar `zan`, `shinobi`, `boss` y `chest` con el bucle normal.
- [ ] **PUERTA 2 · Daniel ve la hoja de antes y después.**
- [ ] **T6 · El resto y los niveles de golpe.** Normal, crítico, esquiva perfecta y ejecución: cada uno con su pausa, destello, temblor y sonido, respetando los interruptores de Ajustes.
- [ ] **T7 · Todo lo relacionado.** Editor (mismo sonido y misma estela), Ajustes, textos de ayuda, `CLAUDE.md`, `roadmap-data.js`, `handoff.md` y `?v=` de los archivos.
- [ ] **T8 · Comprobación final** y subida a `dev`. A `main`, solo con el sí de Daniel.

T1-T2 y T5 no dependen entre sí. T4 espera a la puerta 1 y T6 a la puerta 2.

## Cómo se prueba
- **Unitarias:** `tests/unit/sfx.test.js` (tope, prioridad, categorías, que no falte ningún archivo) y `vfx-effekseer.test.js`.
- **Medidor de sonidos** en `tools/audio/`: volumen, pico, brillo y retraso de cada archivo.
- **Navegador:** `tests/e2e/verify-vfx.mjs`, nueva: hoja con cada efecto y fallo si alguno no pinta nada.
- **Las `verify-*.mjs` de siempre** y fps con CPU ×4, antes y después.
- **Daniel, en el Android:** 5 minutos con altavoz y 5 con auriculares. Es la única prueba de «agradable».

## Riesgos
1. **No gusta el resultado.** Por eso la puerta 1 va antes de rehacerlo todo. Los sonidos viejos siguen en git.
2. **Los sonidos sintéticos suenan a plástico.** Se mezclan con grabaciones CC0; si no basta, plan B.
3. **Más efectos tapan los avisos de peligro.** Se mantienen los topes y la vida máxima de [hero-vfx-effekseer](hero-vfx-effekseer.md), y se mira cada efecto junto a un aviso.
4. **El móvil va peor.** Se mide antes y después; si baja, se recorta el efecto.
5. **Choque con el editor de Effekseer:** pesa 96 MB, no está en el repo y hace falta para compilar. Si no está en el equipo, hay que volver a bajarlo con permiso.

## Evidencia
Medido con ffmpeg y numpy sobre `audio/sfx/*.mp3`. Efectos capturados con Playwright a 480×480. Sin errores de página. Nada del juego se ha modificado.
