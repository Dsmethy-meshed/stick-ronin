---
type: ftd
title: Sonidos más agradables
description: Mezcla para hordas, un sonido por significado y sonidos nuevos en el estilo que elija Daniel. Los efectos visuales ya estaban rehechos en dev.
status: en marcha (aprobado por Daniel el 27 dic 2026)
timestamp: 2026-12-27T23:00:00+01:00
---

# Sonidos más agradables

**Pedido (Daniel, 27 dic 2026):** regenerar los sonidos y los VFX para que suenen y se vean mejor y más agradables, investigando skills y herramientas.

**Alcance:** los sonidos que ya existen. No añade contenido, botones ni ataques.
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

### Efectos: ya estaban hechos
La primera revisión miró `main` (v1.9) por error. En `dev`, los efectos se rehicieron en tinta el 25-27 dic ([vfx-tinta](vfx-tinta.md)). Capturados otra vez en `dev`: tajo curvo, esquiva, postura rota, rayo, polvo, chispas y los nueve momentos grandes se ven bien. **No se tocan.** Solo falta que cada uno tenga un sonido a su altura.

## Herramientas
| Herramienta | Decisión | Motivo |
|---|---|---|
| [`sound-effects`](https://github.com/owoevan-dev/sfx-skill) (skill, commit `d03796a`) | **Usar** | MIT, sin cuenta ni IA. Diseña por capas, iguala volúmenes, mide y crea una página para escuchar y opinar. Dice no enviar datos |
| Grabaciones CC0 de FSD50K (las baja esa skill) | **Usar, con permiso** | dan realismo a metal, tela y madera. 2,9 GB de descarga y unos 7,2 GB en total; irían en `F:` |
| `audio-design`, `game-feel` | **Usar** | ya instaladas |
| Stable Audio 3 Small SFX (IA local) | Plan B | pide cuenta y aceptar condiciones, y eso lo haría Daniel. Sin probar en su RTX 3060 de 6 GB |
| ElevenLabs | No | prohíbe ofrecer los sonidos como archivos sueltos y este repositorio es público |
| Paquetes GDC de Sonniss | No | misma razón: no deja redistribuir los sonidos |
| `audiogen`, `add-audio` | No | la primera depende de ElevenLabs; la segunda es síntesis de estilo retro |

## Decisión principal
**Primero una prueba de 6 sonidos y Daniel elige; después, el resto.** El agente mide volumen y brillo, pero no oye. Que suene agradable lo decide Daniel.

## Tareas
Cifras marcadas con (p) = propuesta.

- [x] **T1 · Mezcla.** En `src/engine/sfx.js`: tope de voces (p: 16 en móvil, 24 en PC) y por familia, prioridad (peligro y daño propio > esquiva y ejecución > golpes > aire), bajada breve del resto en los momentos grandes, y el cofre dentro del mismo motor. Los avisos siguen en el deslizador «Movimiento y avisos»: no hace falta otro. *Hecho cuando:* una prueba lanza 100 golpes en un segundo, no se pasa del tope y el aviso de peligro suena siempre.
- [x] **T2 · Un sonido por significado.** Los 89 usos de `ready` y `charge`, repartidos: `charge` y `ready` (tu carga), `peril` (te van a pegar), `omen` (llega algo), `prize` (premio), `tap` (menú), `ally` (compañero) y `spell` (poder). De momento comparten grabación; la propia llega en T4. *Hecho cuando:* ningún aviso de enemigo comparte sonido con algo tuyo.
- [x] **T3 · Prueba de escucha.** Tajo, golpe, esquiva perfecta, salto, peligro y premio en 3 estilos: **A** seco y natural, **B** tinta y madera (suave, con taiko), **C** arcade con pegada. Una página con el sonido actual al lado.
- [x] **PUERTA 1 · Cambiada por Daniel (28 dic).** No quiere otra prueba: quiere sonidos nuevos dentro del juego, voces de los bichos y pisadas según el suelo. De lo de antes solo le gustan algunos tajos.
- [x] **T4 · Todos los sonidos.** (Solo se conservan los cortes de espada. El límite de 700 KB queda para lo que se baja al empezar.) Lo que más se repite, con 4-6 tomas. *Hecho cuando:* pico ≤ -1 dBTP; cada familia dentro de ±2 LUFS; golpes con el pico antes de 30 ms (p); cortes con menos del 60 % por encima de 2,5 kHz (p); menos de 700 KB en total (p); procedencia en `audio/sfx/LICENSES.md`.
- [x] **T5 · Voces de los 18 monstruos, zombis y arañas**: al aparecer, atacar y morir.
- [x] **T6 · Pisadas**: adoquín, madera, tierra y agua; pasos pesados de onis y jefes; los tablones crujen a veces.
- [x] **T7 · Todo lo relacionado.** Editor (mismos sonidos), Ajustes, textos de ayuda, `CLAUDE.md`, `roadmap-data.js`, `handoff.md` y `?v=` de los archivos.
- [x] **T8 · Comprobación final** y subida a `dev`. A `main`, solo con el sí de Daniel.



## Cómo se prueba
- **Unitarias:** `tests/unit/sfx.test.js` (tope, prioridad, categorías, que no falte ningún archivo).
- **Medidor de sonidos** en `tools/audio/`: volumen, pico, brillo y retraso de cada archivo.
- **Página de escucha:** `tools/audio/` (ver su `LEEME.md`).
- **Las `verify-*.mjs` de siempre** y fps con CPU ×4, antes y después.
- **Daniel, en el Android:** 5 minutos con altavoz y 5 con auriculares. Es la única prueba de «agradable».

## Riesgos
1. **No gusta el resultado.** Por eso la puerta 1 va antes de rehacerlo todo. Los sonidos viejos siguen en git.
2. **Los sonidos sintéticos suenan a plástico.** Se mezclan con grabaciones CC0; si no basta, plan B.
3. **El móvil va peor.** Se mide antes y después; si baja, se quitan tomas.

## Evidencia
- Volumen, pico y brillo de `audio/sfx/*.mp3` con ffmpeg y numpy.
- T1-T2: `npm test` 670 de 670, `verify-all.mjs` y `verify-c2.mjs` bien. Horda real de 47 enemigos: 14 voces a la vez como mucho (tope 24 en PC, 16 en móvil), 12 avisos de peligro sonados y sin errores.
- T3: 18 sonidos (54 tomas) medidos con la skill. La primera versión de tajo y mazazo perdía unos 20 dB en el altavoz de un móvil por ser casi todo grave; rehecha, pierde 0-8 dB. Página probada en móvil y PC, sin errores. **Nadie los ha oído aún.**

## Segunda vuelta (28 dic 2026)
**Daniel:** «no hay sonidos nuevos», «los VFX son malísimos los que hay ahora».

- **Error del agente:** entregar otra prueba en vez de meter los sonidos en el juego, y dar por buenos los efectos mirándolos sueltos y sin el filtro de papel. Los efectos se juzgan en pelea.
- **Sonidos:** 157 nuevos, con 92 grabaciones CC0 (`tools/audio/juego.py`). En `audio/sfx/` hay 169 archivos y 1,3 MB; al empezar se bajan unos 430 KB y la voz de cada bicho, la primera vez que aparece.
- **Efectos:** las «hojas rojas» eran un fallo: `addDecal` leía la hoja de dibujos como si tuviera 8 filas y tiene 12. Además, el filtro de papel ponía borde negro a los efectos y los volvía todos del mismo rojo. Detalle en [vfx-tinta](vfx-tinta.md).
- **Comprobado:** pruebas unitarias, 16 `verify-*.mjs` y `verify-voces.mjs`, nueva. Con 90 enemigos, el paso de voces y pisadas cuesta 0,002 ms.
- **Gafas simuladas (IWER):** `verify-xr.mjs` y `verify-xr-efectos.mjs` bien.
- **Sin probar:** Android, iPhone, gafas de verdad y los fps. Nadie los ha oído: el agente solo mide.

## Tercera vuelta (28 dic 2026)
**Daniel:** «los SFX son malísimos», «instala una herramienta que te permita escuchar los sonidos», «solo los tajos, lo demás cámbialo». Los efectos visuales se quedan como están.

- **Por qué sonaban mal:** grabaciones elegidas por su etiqueta, bajadas hasta 21 semitonos, con los agudos cortados a 4-5 kHz y tonos de síntesis encima. Un choque de espadas sonaba a kalimba y un rugido, a vaca.
- **Herramienta instalada** (con permiso, fuera del repo, `F:\sfx-biblioteca\oido`): [earshot](https://github.com/Leonxlnx/earshot) (MIT, commit `613c867`, dice a qué se parece un sonido y si parece grabado) y [Audiobox Aesthetics](https://github.com/facebookresearch/audiobox-aesthetics) de Meta (CC-BY 4.0, nota de gusto y de calidad). Funcionan en el PC. No son un oído humano.
- **Cómo se ha hecho:** 2 061 grabaciones de FSD50K y 580 sonidos de siete paquetes CC0 de rubberduck, buscados por cómo suenan. Unas 700 pruebas escuchadas y la mejor de cada grupo, casi sin tocar. Receta en `tools/audio/receta.txt`.

| Los 157 sonidos cambiados | Antes | Ahora |
|---|---|---|
| Se parece a lo que debe ser (3 = claramente) | 2,6 | 3,8 |
| No se parecen (menos de 2) | 53 | 10 |
| Suenan artificiales | 39 | 0 |
| Gusto (1-10) | 3,4 | 3,8 |
| Calidad (1-10) | 6,5 | 6,7 |
| Peso de todos | 1,3 MB | 974 KB |

- **Ojo con esas notas:** los mismos modelos han servido para elegir y para examinar. Valen para comparar, no para decir que gustan.
- **Los más flojos ahora:** pinza y muerte del cangrejo, carga, aviso de compañero y transformación.
- **Comprobado:** 701 pruebas unitarias; `verify-voces`, `verify-all`, `verify-c2` y `verify-salas`, bien. `verify-asedio` falla en `dev` también sin estos sonidos.
- **Sin probar:** Android, iPhone, gafas y que le gusten a Daniel.

## Salto, pisadas y agua (28 dic 2026)
**Daniel:** «el de saltar no me gusta», «los adoquines y la madera están bien pero demasiado fuertes y poco variados», «alguno para caminar en el agua en las islas».

- [x] **Salto nuevo:** tela que se mueve y empuje suave del pie, 3 tomas en vez de 2, más bajo. Antes era un soplido.
- [x] **Pisadas a la mitad de volumen** (−6 dB en piedra y madera; −5 en tierra, crujido y agua, para que ninguna destaque). Las de los onis y jefes no cambian.
- [x] **Más variadas:** 10 tomas de piedra y 10 de madera (eran 6 y 6, de una sola grabación cada una; ahora de 5 calzados parecidos). Cada pie tiene su tono y cada paso su fuerza. Una toma tarda al menos 5 pasos en repetirse, y eso vale para todos los sonidos con muchas tomas.
- [x] **Plantas de los huertos (29 dic 2026):** `hojas`, 4 tomas de lechuga cortada y hojarasca (CC0). Se bajan al entrar en las islas, no al empezar.
- [x] **Agua en las islas:** `paso_arroyo`, 8 tomas de pies en un charco. Suena en los arroyos (`sueloDe`, `CER.L.brooks`), que antes sonaban a tierra; en la orilla y en los puentes, no.
- [x] Comprobado: `verify-voces` (arroyos incluidos), `verify-all`, `verify-cerezos` (camino) y las unitarias.
- [ ] Que Daniel lo oiga.
