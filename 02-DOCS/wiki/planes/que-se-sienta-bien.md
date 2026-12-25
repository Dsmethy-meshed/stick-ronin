---
type: plan
title: Que se sienta bien — plan de ejecución de la hoja de ruta v4
description: Diagnóstico medido (22 dic 2026) y tareas con sitio exacto, solución y prueba para arreglar la ciudad, el editor, las animaciones y la dificultad.
tags: [roadmap, editor, animaciones, dificultad, fisicas, worktree]
timestamp: 2026-12-22T18:40:00+01:00
status: agreed-order
---

# Que se sienta bien · plan de ejecución

Daniel, 22 dic 2026: el juego le parece **muy fácil** y **soso**, sobre todo en las animaciones, y **el editor no funciona bien**.
Aceptó este orden: ciudad → editor → animaciones → dificultad. **No se añaden mapas, jefes ni armas hasta cerrar R3.**

- Estado de las tareas: `roadmap-data.js` (se ve en `roadmap.html`). Este documento explica el cómo.
- Medido sobre `dev` en `ea8bc5f`, con móvil simulado y robots. **Falta comprobarlo en un Android real.**
- Los números de línea son de ese commit. Si no cuadran, busca por el nombre de la función.
- Las cifras marcadas con **(propuesta)** no las ha decidido Daniel: enséñale el resultado antes de darlas por buenas.

## Cómo trabajar: un worktree por fase

`index.html` lo tocan casi todas las fases, así que van **de una en una**, no en paralelo.

```bash
git fetch origin dev
git worktree add ../stick-ronin-r0 -b r0-ciudad origin/dev
cd ../stick-ronin-r0 && npm install && npm test
```

| Fase | Rama | Archivos principales |
|---|---|---|
| R0 | `r0-ciudad` | `src/engine/physics.js`, `index.html`, `tests/` |
| R1 | `r1-editor` | `editor.html`, `src/engine/`, `index.html` |
| R2 | `r2-animaciones` | `index.html`, `models/zmodel.js`, `editor.html` |
| R3 | `r3-dificultad` | `index.html`, `tests/` |
| R4 | `r4-rendimiento` | `index.html`, `src/engine/` |

En cada tarea:
1. Escribe primero la prueba que falla y después el arreglo.
2. `engine/*.js` se genera: edita `src/engine/*.js` y ejecuta `npm run build:engine`. Sube el `?v=` de los archivos que cambien.
3. Pasa `npm test` y `npm run test:e2e`.
4. Aplica el cambio a todo lo relacionado: guías, ayudas, menú de información, textos y hoja de equilibrio.
5. Actualiza `roadmap-data.js` y `02-DOCS/wiki/gdd/handoff.md`.
6. Integra en `dev` cuando funcione. `main` solo con permiso explícito de Daniel.

Siguen en pie las reglas de `CLAUDE.md`: sin botones táctiles nuevos, sin parry ni guardia, sin vídeos de gameplay, sin kanji a la vista, codos y rodillas con sentido, y todo ataque editable en el editor.

---

## R0 · La ciudad no te atasca

### r0-1 · El jugador acaba bajo el suelo
- **Qué pasa:** en una partida dejó la oleada 10 sin final: jugador en `(-39, -1,8, 0)` y los enemigos sin poder llegar. Corriendo al azar salió 1 vez en 164 recorridos de 25 s, con un dash cerca de `(31,5, 0,2, -12,7)`.
- **Causa (confirmada con el motor aislado):** `moveBody` en `src/engine/physics.js`. Si tras las dos pasadas horizontales el cuerpo sigue dentro de un muro alto, la parte vertical elige la salida más corta (`pu <= pd`). En un muro de 8 m eso es hacia abajo: exactamente la altura del jugador, 1,8 m, atravesando el suelo. Después lo expulsa hasta el borde del mapa.
- **Prueba que lo reproduce:** cuerpo `r=0,28 h=1,8` en `(0,0,0)`, entre dos muros de 8 m con caras en `x=-0,2` y `x=0,2`. Hoy da `y=-1,8` en el primer paso y `x=-39` en el segundo.
- **Arreglo:** no empujar nunca hacia abajo si el resultado queda por debajo del suelo. Si no hay salida, volver a la última posición válida. Como red de seguridad en `index.html`, usar `P.safe` también cuando `P.y < -0,6`, no solo con `P.y < -6`; revisa antes que ningún mapa tenga suelo por debajo de 0.
- **Hecho cuando:** la prueba anterior está en `tests/unit/physics.test.js` y pasa, y 300 recorridos al azar en la ciudad dan 0 casos.

### r0-2 · Enemigos atascados tras la escalera del castillo
- **Qué pasa:** en 2 de 17 partidas de robot, varios enemigos quedaron encajados en la esquina entre la escalera norte y el muro: `x` de -28,6 a -31,9 y `z` cerca de -8,2. La oleada no acaba hasta que vas a por ellos.
- **Causa:** van en línea recta hacia el jugador. La escalera ocupa `x -31,2..-28,8`, `z -13,2..-8` y sus lados no se pueden trepar. El rescate (`wStuck`) no salta si estás a menos de 3,6 m (`STK.far`), aunque haya un muro en medio.
- **Arreglo:** rodear el obstáculo por el lado más corto cuando no avanzan. Y en `wStuck`, contar como atascado al que está cerca pero sin línea de visión.
- **Hecho cuando:** un enemigo en `(-31,4, 0, -8,2)` alcanza a un jugador quieto en `(-28,5, 0, -9,3)` en menos de 10 s. Hazlo en una oleada real: en el dojo el rescate no funciona.

### r0-3 · Robot de pruebas para cualquier máquina
- `tests/e2e/playtest-bot.mjs` solo busca Chrome en una ruta de Windows. Acepta la ruta por variable de entorno y usa el Chromium de Playwright si no hay otra.
- Añade: aviso y corte si una oleada pasa de 150 s sin enemigos por salir (posición del jugador y de los enemigos), modo «correr en círculos» y opción de no dibujar.
- **Hecho cuando:** funciona en Windows y en Linux y repite las cifras base de R3.

### r0-4 · Pruebas que fallan a veces
- `verify-fragua` y `verify-contratos` fallaron 1 de cada 4 veces. Busca la causa; no las saltes ni las repitas hasta que pasen.

### r0-5 · Daniel prueba la Campaña 2 y sale la v1.9
- Puerto, Fragua, Eclipse y despertar, en su Android, con R0 ya en `dev`. Publicar en `main` solo si dice que sí, con los pasos de versión de `CLAUDE.md`.

---

## R1 · El editor enseña lo que hace el juego

Va antes que las animaciones: si no, cada animación nueva saldría distinta en el juego.

### r1-1 · Un solo reproductor para los dos
- **Qué pasa:** `editor.html` dibuja con curvas (`cr3`, `cr3Mono`), gira la hoja en arco (`slerp3`), clava los pies (`applyFootPin`) y evita que los brazos crucen el cuerpo (`avoidBodyCollisions`). `kfSample` en `index.html` interpola en línea recta y no hace nada de eso.

| Animación | Punta del arma | Pie que más se va |
|---|---|---|
| Katana · desenvaine | 34 cm | 84 cm |
| Maza · golpe rápido | 25 cm | 37 cm |
| Katana · en el aire | 19 cm | 2 cm |
| Katana · tajo giratorio | 4 cm | 50 cm |

- **Arreglo:** sacar ese cálculo a un módulo puro (`src/engine/anim-sample.js`) y que lo usen el editor y el juego.
- **Cuidado con:**
  - Los golpes usan el mismo muestreo (`kfHits`): el alcance real cambia un poco. Mídelo antes y después.
  - El avance del cuerpo (`root`) también cambia, y con él la distancia de cada ataque.
  - Los pies clavados solo valen con las piernas al 100 %; corriendo mandan las piernas de la carrera.
  - Los interruptores de curvas y pies del editor deben guardarse en la animación o quitarse. Si solo cambian la vista, vuelve el problema.
  - Rendimiento: calcula cada animación al cargarla, no en cada fotograma.
- **Hecho cuando:** una prueba recorre todas las animaciones a 60 pasos por segundo y la diferencia entre editor y juego es menor de 1 cm.

### r1-2 · Tocar no mueve
- **Qué pasa:** tocar la mano con 3 píxeles de temblor eligió la cadera, movió la pose 13 cm y creó una clave (20 cm en horizontal). En `pointermove`, el primer movimiento ya llama a `ensureKey()`, y el punto salta hasta el dedo.
- **Arreglo:** no mover ni crear clave hasta arrastrar 8 px **(propuesta)**, y conservar la distancia entre el dedo y el punto.
- **Hecho cuando:** un toque con 5 px de temblor selecciona y no cambia nada.

### r1-3 · Elegir entre puntos amontonados
- **Qué pasa:** de media hay 3,7 parejas de puntos a menos de 24 px en vertical y 7 en horizontal. Siempre gana el más cercano.
- **Arreglo:** al volver a tocar el mismo sitio, pasar al siguiente punto. Mostrar en grande cuál está elegido.
- **Hecho cuando:** en el tajo frontal (0,108 s) se pueden elegir la cadera y la mano derecha, que están a 5,7 px.

### r1-4 · No perder cambios
- Un segundo dedo durante el arrastre pone `drag=null` sin llamar a `commit()`: el cambio se ve, pero no se guarda ni se puede deshacer. Guárdalo en ese momento.
- Los puntos fijados viven en un `WeakMap` por objeto y se pierden al deshacer, rehacer o recargar. Guárdalos en la clave.
- Comprueba también que la línea de tiempo se redibuja al deshacer (`restore()` no llama a `drawTL()`).
- **Hecho cuando:** hay pruebas de los tres casos.

### r1-5 · Más muñeco y menos botones
- **Qué pasa:** el muñeco ocupa el 35 % de la pantalla en vertical y el 31 % en horizontal. En horizontal se cortan 7 de los 13 botones laterales.
- **Arreglo:** la especificación `sdd/specs/editor-navegacion.md` ya lo resuelve (mover y rotar a la vista, deshacer siempre a mano, pestañas comunes y un solo desplegable), y Daniel aprobó el boceto el 23 dic 2026. **Hecho en `dev`.**
- **Hecho cuando:** el muñeco tiene al menos el 55 % de la pantalla **(propuesta)** y no hay botones cortados a 412×915 ni a 915×412.

### r1-6 · Ver el ataque quieto y corriendo
- **Qué pasa:** corriendo, casi solo se ven los brazos del ataque (`LAYER_DEF`: piernas 0,1 y cadera 0,35), y el editor enseña el cuerpo entero.
- **Arreglo:** un interruptor «Quieto / Corriendo» siempre visible, y el control de mezcla junto a él.

### r1-7 · Poder animar lo que falta
- Hoy solo hay huecos para reposo, correr y ataques (`SLOTS` en el editor, `KF_SLOTS` en el juego).
- Añade: dash, salto, aterrizaje, frenazo, golpe recibido leve y fuerte, muerte y ejecución. Si un hueco está vacío, el juego usa la postura de siempre.
- **Hecho cuando:** una animación creada en cada hueco se ve en el juego.

### r1-8 · Fluidez y prueba de Daniel
- Cada cambio copia la biblioteca entera (hasta 60 copias). Mide un arrastre con CPU ×4 y optimiza solo si da tirones.
- **Puerta:** Daniel crea o retoca un ataque en su Android y en el juego se ve igual.

---

## R2 · Animaciones con vida

En vertical el rōnin mide entre 58 y 80 px de alto en una pantalla de 915, visto con 56° de inclinación. A ese tamaño, 25 cm de movimiento son entre 10 y 17 px. **Lo que se lee es la silueta entera:** inclinarse, agacharse, girar y dar un paso. El detalle fino no se ve.

### r2-1 · Recibir un golpe se nota
- **Qué pasa:** `hurtPlayer` te lanza al aire y usa la postura del salto: 5 cm de diferencia media entre ambas.
- **Arreglo:** postura propia según la dirección del golpe, leve y fuerte, con recuperación corta. No alargues el tiempo sin control sin medirlo.
- **Hecho (24 dic 2026):** ficha [animaciones-con-vida](../ftd/animaciones-con-vida.md).

### r2-2 · Dash con salida y frenada
- **Qué pasa:** es una sola postura que se congela a mitad (12 fotogramas).
- **Arreglo:** estirarse al salir y clavar los pies al llegar. El dash debe seguir saliendo al instante: nada de esperas añadidas.

### r2-3 · Salto, aterrizaje y frenazo
- Cada uno es una postura fija. Añade impulso, subida, caída y flexión al aterrizar.

### r2-4 · El tronco se retuerce
- **Qué pasa:** el esqueleto tiene un solo punto para los dos hombros y otro para las dos piernas, así que el pecho no gira respecto a la cadera (`models/zmodel.js`). Por eso los golpes salen rígidos.
- **Arreglo:** añadir un giro de pecho independiente a las poses, al modelo y al editor, con valor 0 en las animaciones existentes.
- **Hecho cuando:** las animaciones viejas se ven igual que antes y un tajo nuevo puede girar el pecho antes que la cadera.

### r2-5 · Estela de espada curva
- **Qué pasa:** las animaciones hechas a mano dejan una estela de 7 a 14 puntos y se ven esquinas. Las automáticas de un solo arco reparten un punto cada 4° y salen lisas.
- **Arreglo:** hacer el mismo reparto por ángulo en `updateKF` y `kfHits`. No cambies las zonas de daño.
- **Hecho (24 dic 2026):** misma ficha.

### r2-6 · Ataques exagerados, arma por arma
- **Qué pasa:** el primer tajo de katana dura 0,2 s y la mayoría de ataques automáticos comparten la misma colocación de pies.
- **Arreglo:** empezar por katana y seguir con maza y nitō. Más inclinación, un paso real y sostener la postura final. Esa parte final se puede cancelar, para no bajar el ritmo ni el daño por segundo.
- **Puerta:** Daniel aprueba la katana antes de seguir con las demás.
- **Katana (25 dic 2026):** en `dev`. A Daniel le parece perfecta. Ficha: `02-DOCS/wiki/ftd/katana-exagerada.md`.
- **Resto (25 dic 2026):** Daniel pidió rehacerlas con Lost Ark como referencia. Las siete cuerpo a cuerpo, en `dev`. Falta que las pruebe. Ficha: `02-DOCS/wiki/ftd/armas-exageradas.md`.
- **Yumi (25 dic 2026):** Daniel pidió que dispare como la arquera de Lost Ark. En `dev`: de perfil, tres ráfagas distintas, cargado con retroceso y tiro en el aire. Mismas flechas y mismo ritmo. Misma ficha.
- **Cargados y en el aire (25 dic 2026):** a petición de Daniel, las ocho cuerpo a cuerpo. En `dev`. Misma ficha.
- **Cuerpo:** malla, pesos, manos y muñecas nuevas. Ficha: `02-DOCS/wiki/ftd/ronin-deformaciones.md`.

### r2-7 · Cámara más cerca
- Hoy está a 14,5 m en vertical y 12,5 en horizontal (`placeCamera`). Prepara 2 o 3 distancias en `dev` para que **Daniel elija**, y comprueba que se siguen viendo las hordas, los jefes y los avisos rojos.

### r2-8 · Golpes con niveles
- Pausa, temblor, destello y sonido según el golpe: normal, crítico, esquiva perfecta y ejecución. Con los interruptores de Ajustes.

### r2-9 · Reposo y carrera
- Más balanceo de brazos y cuerpo, con variantes para armas ligeras y pesadas.

---

## R3 · Que cueste ganar

### Cifras base (robot torpe: esquiva 1 de cada 5 golpes)

| Cuenta | Partidas | Resultado |
|---|---|---|
| Nueva | 3 | muere en las oleadas 6, 6 y 9 |
| Árbol al máximo | 3 | llega vivo a la 10 en las tres, casi siempre con la vida llena |

| 20 enemigos, sin atacar ni esquivar | Golpes por minuto |
|---|---|
| Quieto | 54–74 |
| Corriendo sin rumbo | 14–35 |
| Corriendo en círculos | 0–14 |

Son pocas partidas: repítelas con al menos 5 por caso antes de tocar números.

**Repetidas el 23 dic 2026 con R0 hecho** (robot torpe; 40 partidas con cuenta nueva, 32 con el árbol al máximo, 12 por caso de golpes):

| Caso | Resultado |
|---|---|
| Cuenta nueva | muere casi siempre entre las oleadas 5 y 11 (37 de 40), valor central 7; una llegó viva a la 20 |
| Árbol al máximo | llega vivo siempre: a la 10 en 12 partidas (casi siempre con más del 85 % de la vida) y a la 16 en otras 20, con la vida llena |
| Quieto, 20 enemigos | 55–107 golpes por minuto, valor central 82 |
| Corriendo sin rumbo | 2–30, valor central 7 |
| Corriendo en círculos | 0–23, valor central 9 |

El valor cambia mucho según el sitio: usa el valor central de 12 partidas, no una sola. Orden: `node tests/e2e/playtest-bot.mjs --test golpes --move circulos --enemies 20 --seconds 60 --runs 12 --jobs 4 --draw 0`.

**No subas la dificultad a las cuentas nuevas:** ya mueren pronto. El problema está en el poder permanente y en que correr basta.

### r3-1 · Enemigos que alcanzan a quien corre
- **Qué pasa:** al preparar el golpe se paran (`if(e.atkWind>0)want=0` en `updateZombies`). El golpe tarda 0,35 s y a 6,8 m/s ya estás a 2,4 m, con un alcance de 1,15.
- **Arreglo:** un paso corto hacia donde vas a estar mientras preparan el golpe, y que algunos te corten el paso en vez de seguirte. El aviso debe verse igual de claro y la esquiva perfecta tiene que seguir funcionando.
- **Hecho cuando:** correr en círculos recibe entre 20 y 35 golpes por minuto **(propuesta)** y esquivar bien sigue evitando casi todos.

### r3-2 · Tope al poder del árbol
- **Qué pasa:** con el árbol al máximo empiezas con daño ×2,4 y no hay ningún tope (`mtCalc`, `kgCalc`). Ya se propuso en `segunda-campana.md` §6.4 y no se hizo.
- **Arreglo:** limitar el daño inicial a ×1,6 **(propuesta)** y devolver el resto poco a poco entre las oleadas 1 y 10. El árbol debe explicarlo, y nadie pierde lo comprado.
- **Decide Daniel** el tope y si se avisa a los jugadores.

### r3-3 · Menos vida gratis
- Se recuperan 15 puntos por oleada, más el árbol, los objetos y la curación por segundo. Ajusta solo lo que se acumula con el árbol alto.
- **Hecho cuando:** el robot torpe con el árbol al máximo acaba al menos la mitad de las oleadas 5–10 por debajo del 70 % de vida **(propuesta)** y la cuenta nueva muere, de media, en la misma oleada que antes.

### r3-4 · Postura en onis grandes
- Lo que ya tienen los jefes, en versión corta. Quedó pendiente en la fase anterior.

### r3-5 · Esquiva perfecta y cargas del dash
- Ajustar la ventana (0,35 s), la recarga (1,5 s) y la señal de golpe con las cifras nuevas y la prueba de Daniel.

### r3-6 · Hoja de equilibrio al día
- Cargas del dash, dificultad tardía, cofres, postura, Campaña 2 y el tope nuevo. No borres datos de la hoja de Daniel sin su permiso.

**Puerta de R3:** Daniel juega con su cuenta y dice que ya no es fácil, pero que las muertes son justas.

---

## R4 · Rendimiento móvil

Referencia de la auditoría del 14 dic (CPU ×4 emulada): ciudad 19,6 fps y bosque 9,1. Falta la medida real.
1. **r4-1** Medir en el Android de Daniel: oleadas 6 y 15, bosque y Fragua.
2. **r4-2** Simplificar los enemigos lejanos y limitar los visibles.
3. **r4-3** Sangre y partículas según presupuesto.
4. **r4-4** Valorar dividir `index.html`, solo si carga más rápido.

Si R2 o R3 bajan los fps, se arregla en esa fase y no se deja para aquí.

## R5 · Después

Solo cuando R3 esté cerrada: revisar los botones táctiles, objetivos semanales y costes del árbol, Mesa AR en las gafas, flecos de la Campaña 2 (modelo de Orochi, monjes de la Fragua) y contenido nuevo.
