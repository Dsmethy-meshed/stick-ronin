---
type: ftd
title: Mesa AR 卓 para Meta Quest 3 (realidad mixta con passthrough)
timestamp: 2026-12-10T22:30:00+01:00
---

# Mesa AR 卓 (Meta Quest 3)

**Intención (Daniel, 10 dic 2026):** jugar en las Quest 3 en realidad mixta, no en VR. Ves tu habitación, marcas una mesa y el mapa aparece encima en miniatura, como un diorama. La acción pasa delante de ti y mueves al rōnin con el mando. Todo dentro de `index.html`, sin botones táctiles nuevos y sin cambiar la versión de Android y PC.

## Cómo está hecho

- **Módulo:** `src/engine/xr-table.js` → `engine/xr-table.js` (`window.SRXR`, `npm run build:engine`). Tiene dos partes:
  - **Lógica pura con tests:** matrices del tablero, mando XR → mando virtual, cabeza → `camYaw`, agarre con una y dos manos, seguimiento del rōnin y planos de recorte.
  - **`createTable`:** sesión WebXR, hit-test, anclas, retícula, peana, recorte, HUD y panel de menús (`CanvasTexture`), etiquetas 3D y vibración.
- **El mundo no se escala.** La física, la IA y las colisiones siguen en metros de juego. Lo que se escala es la cámara: cuelga de un grupo `XR_RIG` cuya matriz es la **inversa del tablero** (`rigMatrix`). Three.js multiplica la pose de los ojos por la matriz del padre de la cámara, así que el mundo se ve a `ARM.scale` sobre la mesa.
  - Es equivalente al `AR_ROOT` que pedía la tarea, pero sin sacar de la escena los cientos de objetos que el juego añade con `scene.add`.
  - Lo que cuelga del rig (retícula, HUD, panel) vive en metros reales.
- **Constantes en `ARM`** (`index.html`, por defecto en `SRXR.ARM_DEFAULTS`):

  | Constante | Valor | Qué hace |
  |---|---|---|
  | `scale` | 1/45 | Escala del mapa; el lado del tablero es `size` 1,2 m, o sea, 54 m de juego |
  | `minScale` / `maxScale` | 1/70 / 1/12 | Topes del zoom; `zoomRange` los ajusta a la zona dibujada |
  | `baseDepth` | 3,2 | Grosor de la peana, en metros de juego |
  | `follow` | `'auto'` | Seguir al rōnin cuando el mapa no cabe |
  | `charK` | 1,5 | El rōnin se dibuja más grande |
  | `labelK` | 1,7 | Tamaño de las etiquetas |
  | `fb` | 0,9 | `framebufferScaleFactor` |
  | `hudH` | 0,02 m | Altura del marcador; va por fuera del borde, del lado en el que estás |
  | `turn` | 2,1 rad/s | Giro continuo del mapa con el stick a tope (la zona no gira) |
  | `liftStep` / `liftSpeed` | 5 cm / 0,35 m/s | Altura del mapa: cada toque y con el stick |
  | `shakeK` | 0,35 | Cuánto mueve el temblor el tablero |

  Se pueden cambiar en la URL con `?arscale=60`, `?arfb=0.8` y `?ardepth=1`.
- **Entrar:**
  - Botón **🥽 Mesa AR 卓 · Meta Quest** en el menú principal, y tarjeta en Ajustes → Gráficos. No hay nada en el HUD de combate.
  - Solo aparece si `navigator.xr.isSessionSupported('immersive-ar')` dice que sí, o con `?ar=1`.
  - Se maneja en `click`, porque `requestSession` necesita un gesto del usuario. Por eso la pantalla completa automática del primer toque (`FS.tap`) no se lanza al pulsar 🥽: gastaría ese gesto. Fue el primer fallo que encontró la prueba.
  - Sesión `immersive-ar`:
    - obligatorias: `local-floor` y `hit-test`;
    - opcionales: `plane-detection`, `anchors` y `hand-tracking`;
    - `depth-sensing` solo con `?ardepth=1`, porque three.js dibujaría la oclusión de profundidad y la propia mesa taparía el borde de la peana.
- **Bucle:**
  - En AR, `renderer.setAnimationLoop(frame)` sustituye a `requestAnimationFrame`. `frame(now,xf)` no hace nada si lo llama la ventana durante la sesión.
  - El paso fijo `step()` (DT 1/60) no cambia.
  - El reloj de los fotogramas XR se cambia por `performance.now()`, y `rdt` nunca es negativo. El emulador da otro origen de tiempo; sin esto, el juego se paraba y arrastraba tiempo negativo al salir.
- **Al entrar** (`arEnter`) se quita lo que estorba:
  - `scene.background = null` (la habitación es el fondo) y niebla a 10 km, sin recompilar materiales;
  - sin sol de disco ni sombras;
  - se ocultan el cielo, el mar de nubes, las cascadas y los pétalos (sombreadores propios que no se recortan);
  - se pone `quality = 0`, que ya da gore barato (`GORE_B`) y tope de 70 vivos (`ALIVE_CAP`);
  - sin `SUMIE` y sin ajuste automático de calidad;
  - `renderer.xr.setFoveation(1)`.
- **Al salir** (`arExit`), todo vuelve: fondo `BGC`, niebla, piezas ocultas, `quality` y `applyQuality()`, `mapLook()` y otra vez `requestAnimationFrame`.
  - `scene.background.setHex` pasó a ser `BGC.setHex` para que `mapLook` e `inkApply` no fallen con el fondo a `null`.
- **Colocar:**
  - Retícula roja (dorada si `plane-detection` dice `table` o `desk`) con hit-test desde el mando derecho. Solo cuenta una superficie horizontal (normal Y > 0,9).
  - **Gatillo** = fijar. Se crea un `XRAnchor` si se puede. El gatillo que coloca no ataca ni pulsa el menú (`needRelease`).
  - Sin superficie todavía, el tablero va 0,8 m delante de ti y 0,55 m por debajo de la cabeza.
- **Tablero:**
  - **Sin agarre lateral** (11 dic 2026, Daniel: «demasiado incómodo»). Recolocar y seguir al rōnin también están en la pausa (`#bArPlace`, `#bArFol`).
  - **Stick derecho** ↔ = girar por pasos; ↕ = zoom.
  - **Clic del stick izquierdo** = recolocar. **Clic del derecho** = seguir al rōnin o tablero fijo (también en Ajustes).
  - Recorte con 5 `clippingPlanes`: 4 paredes alrededor de la ventana y un suelo bajo la peana. La peana es oscura con borde rojo.
  - El seguimiento mueve la ventana sin enseñar fuera del mapa.
- **Controles del juego** (`xrToPad`): los mandos del Quest no salen en `navigator.getGamepads()`. Se convierten en un **mando «standard» virtual** (`xr-quest`) que entra por el mismo `pollPad` con el mapeo por defecto. No pisa el perfil guardado del mando Bluetooth, y manda el último mando que se toque.

  | Mando | Botón | Acción |
  |---|---|---|
  | Derecho | Gatillo | Atacar |
  | Derecho | A | Salto |
  | Derecho | B | LANZAR (especial o dash) |
  | Izquierdo | Gatillo | Gancho |
  | Izquierdo | X | Cambiar arma |
  | Izquierdo | Y | Pausa |
  | Izquierdo | Stick | Mover |

  «Adelante» es hacia donde miras sobre la mesa: `realDirToCamYaw` → `camYaw` en `readInput`.
- **Menús en AR:** el DOM no se ve dentro de `immersive-ar`, así que no hace falta salir de AR para elegir.
  - Lo que esté abierto (título, armería, cartas, forja, cofres, árbol, pausa, ajustes) se copia en un **panel en la mesa**. Se usa la misma navegación con mando que ya había (`menuRoot`, `navItems`, `menuPad`).
  - Arreglado de paso, también para el mando Bluetooth: **las cartas `.kcard` no se podían elegir con mando**, y al pulsarlas con mando se abría el detalle por «pulsación larga» (`navPress` ahora suelta el dedo).
- **HUD en la mesa** (`arPanels` → `XRS.drawHud`): vida, oleada, bajas, cargas de dash y especial (`#dpips`), combo, barra del jefe (`#bossBar`), avisos `banner` y destello rojo de daño. Va en el borde del tablero más cercano a ti y siempre mira a la cabeza.
- **Etiquetas 3D:** 危, 忍殺, 箱, campeones, 祠 y números de daño. `kgLabels` dibuja sprites en vez de etiquetas DOM.
- **Tamaño en el espacio de la cámara.** Three.js suma el tamaño de los sprites y de los puntos con atenuación en el espacio de la cámara, que en AR son metros reales. Sin corregirlo saldrían 45 veces más grandes. Por eso:
  - se encogen al dibujar (`arSpr`);
  - las partículas usan `arPointScale`;
  - la silueta del rōnin adelanta su profundidad con un uniform (`ZM.xrayZ`, que antes era 0,5 m fijos, `zmodel.js` AV `20261210y`).
- **Legibilidad:** el rōnin se dibuja ×1,5 (`arBigJ`), con contorno de tinta y silueta a través de los muros siempre activos y el pin rojo encima siempre visible.
- **Comodidad:** la cabeza es la cámara. No hay seguimiento de cámara, ventana 窓 ni `fadeOccluders`, y no se aplica temblor ni `fovKick` a la cabeza. El temblor mueve un poco el tablero.
- **Vibración:** `kgVib` hace vibrar los mandos (`hapticActuators`).

## El dossier «Actividades de construcción de entornos interactivos»

Daniel pasó el PDF el 10 dic 2026. Es el dossier del bloque 2 de UNIVERSAE «Desarrollo de entornos y juegos interactivos»: 11 actividades pensadas para **Unity**, con scripts en Visual Studio y entregas como «paquete del proyecto». No es una guía de diseño de realidad mixta. Abajo, cómo encaja cada actividad con Stick Rōnin (Three.js en la web) y con la Mesa AR.

| Actividad | Qué pide | En Stick Rōnin / Mesa AR |
|---|---|---|
| 1. Interfaz y configuración | Proyecto en Unity, 2D/3D y dispositivo de destino | No encaja: el juego es web (Three.js 0.172). Destino: Android, PC y ahora Quest 3 |
| 2. Lienzo (Canvas) | Logo fijo, marcador de vidas, mapa de situación y marcador de niveles | En parte. Vidas → barra de vida (también en el HUD de la mesa); niveles → oleada. **No hay logo fijo ni minimapa** en el HUD normal ni en el de la mesa. En la Mesa AR, el propio tablero hace de mapa de situación |
| 3. Modelos, texturas, materiales | Personaje humanoide, escenario y props | Sí: protagonista, zombis, onis y jefes en GLB, Ciudad de la montaña y bosque, armas y props |
| 4. Iluminación y postproducción | Luz principal, sombras, AO/Bloom, HDRI/skybox | Sí en la versión normal (sol, sombras, SUMIE). **En la Mesa AR se quitan a propósito** el cielo, las sombras y el postprocesado: el fondo es la habitación real y hay que ir a 72 fps |
| 5. Animación | Clips por fotogramas y máquina de estados | Sí: `editor.html` (fotogramas clave) y poses procedurales con IK. No hay Animator de Unity |
| 6. Física | Colisión, rigidbody, joint, ragdoll | Sí: `SRPhysics`, ragdolls verlet, desmembrado (`GORE_B`) |
| 7. Partículas | Fuego y un sistema importado | Sí: brasas, ceniza y los efectos de tinta (`SRINK`), también en la Mesa AR |
| 8. Script | Funciones del jugador y de objetos | Sí (JS en lugar de C#) |
| **9. AR** | **Modelo visto con la cámara del móvil y una imagen de referencia como origen (marcador)** | **En parte.** La Mesa AR pone el mundo en la realidad, pero en el **Quest 3** y anclado con **hit-test sobre una superficie**, no con un marcador impreso ni en el móvil. El seguimiento de imágenes de WebXR (`image-tracking`) solo existe tras una bandera experimental de Chrome para Android |
| 10. VR (Oculus Rift + Cardboard) | Dos proyectos VR | No: la Mesa AR es realidad mixta (passthrough), no VR completa |
| 11. Optimización y exportación | WebGL, móvil y subida a la nube | Sí: web en GitHub Pages; calidad automática, LOD, `SRCrowd` y en AR foveación y calidad 0 |

**Ojo:** si esto es para entregar en el curso, el formato exige un proyecto de Unity. Stick Rōnin vale como portfolio, no como «paquete del proyecto».

## Pautas de realidad mixta de Meta

Usadas mientras faltaba el PDF; siguen valiendo como guía de comodidad en el Quest.

| Pauta | ¿Seguida? | Cómo |
|---|---|---|
| Colocar el contenido sobre superficies reales detectadas (scene understanding) | Sí | Hit-test + `plane-detection` (retícula dorada sobre `table`/`desk`) + `XRAnchor` |
| Escala y distancia cómodas: contenido a la distancia del brazo, ajustable | Sí | 1,2 m de mesa, zoom 1/110-1/12 con el stick; menú a 46 cm, al alcance de la mano |
| No mover la cámara por el usuario (mareo) | Sí | Cabeza = cámara; temblor y `fovKick` fuera de la cabeza |
| Interfaz diegética o anclada al mundo, no pegada a la cara | Sí | HUD en el borde de la mesa y menú sobre el tablero, mirando a la cabeza con suavizado |
| Legibilidad: texto grande, alto contraste, pocos elementos | Sí | Paneles de 512-640 px con tinta sobre papel; el rōnin ×1,5 y etiquetas ×1,7 |
| Respetar el espacio real: no tapar la habitación ni salirse de la mesa | Sí | Recorte del diorama, peana y nada de cielo ni niebla |
| Oclusión con el mundo real (`depth-sensing`) | Opcional (`?ardepth=1`) | La mesa tapaba el borde de la peana; falta probarlo en las gafas |
| Interacción directa con las manos (hand-tracking, pinch) | Sí, en los menús | Tocar con la yema del índice (o la punta del mando) y pellizcar = gatillo. En combate, mando |
| Láser para seleccionar en la distancia | Sí | Rayo `targetRaySpace` con punto rojo, resalta lo que apuntas, gatillo pulsa y vibra |
| Rendimiento: 72 Hz estables, foveated rendering | En parte | Foveación 1, `framebufferScaleFactor` 0,9, calidad 0 y sin postprocesado. **Sin medir en el Quest** |
| Anclas persistentes entre sesiones | No | Se recoloca en cada sesión. Dentro de una sesión el tablero se recuerda al salir y entrar (`placedOnce`) |

## Checklist

- [x] Botón 🥽 solo si se puede (o `?ar=1`), entrar en `immersive-ar` con passthrough — Playwright + IWER
- [x] Retícula, hit-test, gatillo para colocar y ancla — Playwright + IWER (sala `living_room`)
- [x] Tablero escalado, recortado, con peana; mover, girar, zoom y seguir al rōnin — Vitest (`grabSolve`, `followCenter`, `clipPlanes`, `zoomScale`, `smoothTurn`)
- [x] Mandos del Quest → mismas entradas que el mando; Bluetooth sigue igual — Vitest (`xrToPad`) + Playwright (menú → armería → carta → jugar)
- [x] Adelante relativo a la cabeza — Vitest + Playwright (anda 1,9 m con 0° de desvío)
- [x] HUD y menús en la mesa — Playwright (panel visible, capturas `xr-0*.png`)
- [x] Sin temblor ni `fovKick` en la cabeza; sin `SUMIE` en AR
- [x] Al salir se restaura todo y el bucle normal sigue — Playwright
- [x] La versión normal no cambia — `verify-all.mjs`: 4 apps, 0 errores
- [ ] **72 fps en la oleada 10 de la ciudad en el Quest 3**: sin medir; hay que medirlo en las gafas
- [ ] Probar en las gafas de verdad: tamaño cómodo del rōnin, HUD, `depth-sensing`

## Evidencia (10 dic 2026)

- Vitest `tests/unit/xr-table.test.js`: 20/20. La suite entera: 101/101.
- `npm run test:xr` (`tests/e2e/verify-xr.mjs`; necesita `iwer` y `@iwer/sem`, en `node_modules` o en la carpeta `IWER_DIR`): Chrome + IWER 2.9 (runtime de la extensión Immersive Web Emulator) + `@iwer/sem` (sala sintética). Pasa todo:
  - botón;
  - sesión `immersive-ar` con fondo transparente;
  - hit-test sobre la sala;
  - tablero con 5 planos de recorte;
  - panel del menú;
  - armería y carta con el mando;
  - el rōnin anda hacia donde miras;
  - restauración al salir;
  - 0 errores.

  Fallos que encontró y que se arreglaron: el gesto gastado por la pantalla completa, el reloj XR con otro origen, las cartas no seleccionables con mando y los paneles orientados con `lookAt` en coordenadas de juego.
- `tests/e2e/verify-all.mjs`: todo OK y 0 errores (versión normal sin regresiones).

## Menú 3D y popping (11 dic 2026)

Daniel lo probó en el Quest y pidió: menú con los mandos (apuntar con láser o tocar), estilo Stick Rōnin, sin agarre lateral, quitar el popping al girar la cabeza y que el stick baje un hueco.

- **Menú 3D** (`T.drawMenu` en `src/engine/xr-table.js`; puro y con tests: `menuLayout`, `rayPanel`, `pickRect`, `gridNav`, `pokeStep`, `menuPose`):
  - panel de papel washi con marco de pincel, sello rojo y título serif, a 46 cm delante y 20 cm por debajo de los ojos (85 cm en la colocación); se recoloca solo si te mueves más de 45 cm;
  - las bendiciones son cartas con el color de su kami (`--kc`), icono, kanji grande de fondo y sello 印 al pulsar; los botones, papel o rojo (principal);
  - **láser** desde cada mando o mano (`targetRaySpace`): resalta, vibra, y gatillo o pellizco (`selectstart`) pulsa;
  - **toque**: la yema del índice (`index-finger-tip`) o la punta del mando cruza el plano (histéresis en `pokeStep`);
  - **stick + A** como respaldo: `gridNav` sigue el dibujo del panel, un hueco por toque (antes seguía el DOM y parecía invertido);
  - el gatillo que pulsa un menú no ataca al cerrarlo (`T.menuHold`).
  - En AR se quitan del menú los enlaces que sacan de la página (editor, roadmap), «Mesa AR» y «XR» (`arKeep`).
- **Interfaz sin recortar:** los paneles usan `ShaderMaterial` (`uiMat`, `colMat`), que no aplica los `clippingPlanes` globales del diorama. Con `MeshBasicMaterial` el recorte se comía el menú entero.
- **Lienzo que cambia de alto:** la textura de la GPU tiene tamaño fijo; si cambia el lienzo se hace `dispose()` (si no, se veía el menú anterior).
- **Popping:** three r172 calcula la cámara unión de los dos ojos con la escala del rig mezclada; el plano cercano quedaba a ~1,3 m y lo cercano desaparecía al girar la cabeza. Ahora `cameraAutoUpdate=false` y `T.preRender` rehace la unión antes de dibujar. Además `arWarm` precompila los sombreadores al colocar (`compileAsync`).

Evidencia:

- Vitest: `tests/unit/xr-menu.test.js` 11/11; la suite entera 118/118.
- `verify-xr.mjs`: menú visible, stick abajo baja un hueco (0 → 2), el láser resalta y pulsa, cartas elegidas tocándolas, se llega a jugar, recorte de cámara correcto (lo de 25 cm se ve, lo de detrás no), 0 errores. Capturas `xr-02-tablero-menu.png`, `xr-02a-armeria.png` y `xr-02b-cartas.png`.
- `verify-all.mjs`: 4 apps, 0 errores.
- Sin probar en las gafas: manos reales (`hand-tracking`), vibración y comodidad de la distancia del panel.

## Cartas a tu alrededor y puñetazo (13 dic 2026)

Daniel: las bendiciones como 3 paneles a tu alrededor que se eligen de un puñetazo, sin quitar el láser.

- **Arco** (`arcMenu`, `arcLayout`, `cardPose`, `ARC_DEF`): todo menú con 1-5 cartas (bendiciones, martillos, pactos) las pone a 52 cm, separadas 36° y a la altura del hombro. El título va en una tira de papel encima y los botones en una bandeja debajo (`TRAY_DEF`). Con más de 5 cartas, el panel plano.
- **Puño** (`punchStep`, `PUNCH_DEF`): posición del agarre del mando (`gripSpace`) o los nudillos. Elige si cruza la carta desde delante a 0,9 m/s o más (velocidad medida en ~50 ms, para que el temblor no cuente). Despacio, la carta cede; a los 9 cm también elige. Hay que retirar la mano para la siguiente.
- **Láser**: en las cartas elige al **soltar** el gatillo y con la mano quieta; al cerrar el puño se aprieta el gatillo y elegía otra carta.
- **Efecto** (`burst`): la carta sale despedida con el sello 印, mancha de tinta roja y jirones del color del kami; vibración según la fuerza; sonido `blunt`.
- Evidencia: Vitest `tests/unit/xr-punch.test.js`; `verify-xr.mjs` (arco, láser, roce que no elige, puñetazo con el gatillo apretado que elige la golpeada). Capturas `xr-02b-cartas.png` y `xr-02c-golpe.png`.
- Sin probar en las gafas: alcance (52 cm), fuerza mínima y manos sin mando.

## Zona dibujada, sin popping y borde que se deshace (13 dic 2026)

> Sustituye a lo anterior en: retícula y colocación, peana, límites del zoom y cámara unión (`arWarm` ya no existe).

Daniel: escanear la habitación, dibujar un cuadrado sobre lo que sea, ver más o menos mapa según su tamaño, jugar desde cualquier lado, zoom jugable, sin popping y un borde que no sea un cuadrado recortado.

- **Pasos (`T.stage`):** `room` → `aim` → `confirm` → `play`.
  - `room`: espera ~3 s a que el Quest entregue la sala. Si no hay ninguna, llama una vez a `initiateRoomCapture()`. En la pausa hay «🏠 Volver a escanear la habitación».
  - `aim`: gatillo apretado y arrastrar, de esquina a esquina. Un toque no vale. La zona es libre: no se encaja a la mesa detectada.
  - `confirm`: «Jugar aquí», «Usar toda la mesa» (solo sobre una mesa detectada) o «Elegir otra vez». Muestra los cm y el % de mapa.
- **Tamaño (`ZONE_DEF`):** 0,35-2 m por lado. La escala de salida es 1/45, así que una zona más grande enseña más mapa.
- **Desde cualquier lado:** `headDir` da el «adelante» de la cabeza también asomado en vertical. El marcador se pone en tu borde.
- **Zoom (`zoomRange`):** nunca más lejos de 1/70 ni fuera del mapa; de cerca, al menos 16 m de mapa.
- **Popping:** lo que se dibuja depende de la ventana de la mesa, nunca de la cabeza. `T.preRender` da a la cámara común una caja ortográfica de ±50 m; `XRS.sees` y `arTown` eligen las piezas que tocan la ventana. Era el mismo fallo que borraba el escenario al alejarse.
- **Borde (`installEdge`, `EDGE_GLSL`):** en `THREE.ShaderChunk`, solo con más de 4 planos de recorte; fuera de AR no cambia ningún sombreador.
  - Escenario (`SR_SHARD`): los triángulos se encogen, giran y se separan. Suelo (`SR_TILE`): losetas que se encogen. Personajes: grano de tinta.
  - Humo de tinta alrededor (`XR_SMOKE`, 4 capas). Al empezar, el mapa crece desde el centro en 1,6 s. Con «movimiento reducido», los pedazos solo se encogen y el mapa sale de golpe.
- **Horizonte y halos:** en AR se ocultan las siluetas lejanas (`arHide`, unas 95 mallas) y se encogen los halos de las farolas, también si cambias de mapa dentro.
- **Medir en las gafas:** `?ardebug=1` añade al marcador los fps, el peor fotograma, las llamadas y los triángulos.

Evidencia (emulador IWER, no las gafas):

- Vitest 139/139. `verify-all.mjs`: 4 apps, 0 errores.
- `verify-xr.mjs` sin fallos: escaneo simulado, dibujar, toda la mesa, jugar desde 4 lados, barrido de cabeza en 7 posturas, 3 zooms y 2 mapas con las mismas mallas del escenario.
- Llamadas de dibujo, dos ojos: 182 de lejos (antes ~658) y ~152 en zoom medio. Bosque (retirado el 27 dic 2026): hasta 238 llamadas y 655k triángulos, lo más pesado. Las islas que lo sustituyen apoyan en la mesa el suelo de las islas, no el vacío (`hooks.base`).
- Capturas en `tests/e2e/shots/`: `xr-01b-zona`, `xr-05-zoom-*`, `xr-06-borde`, `xr-07-bosque`.
- **Sin probar en las gafas:** escaneo real, fps, popping con la cabeza de verdad y rendimiento del humo.

## Forja en la mano y arma del suelo (13 dic 2026)

Daniel: «implementa también el sistema de mejora en la partida […] buena y simple e interactiva igual que las demás».

**Antes:** la forja salía como una lista de botones, sin ver el arma ni el resultado. La tarjeta del arma del suelo (`#fjPick`) no se veía en AR y no se podía usar.

- [x] **Banco de forja** (`benchLayout`, `BENCH_DEF`, `benchStep`, `drawBench`): el arma grande, 4 piedras en 3D con su cantidad, el martillo (acero), juntar piedras, tus 2 armas y «Seguir». El banco mide siempre lo mismo.
- [x] **Piedra:** se coge con el gatillo (o pellizco) y se frota 32 cm contra la hoja (`rubStep`): chispas, vibración que crece y barra dorada. Gasta una; para otra hay que apartarla. También vale soltarla encima, arrastrarla con el láser, o elegirla con un toque corto y tocar la hoja (así va el stick con A).
- [x] **Martillo:** cada golpe en el arma gasta 1 acero (`hammerStep`). Apoyarlo despacio no cuenta.
- [x] **Resultado:** el kanji del filo cae sobre el arma como un sello, con chispas de su color; si falla, sello gris y vibración floja.
- [x] **Rozar** piedras u hoja con la mano no gasta nada (`pokable`). La primera vez, una piedra fantasma enseña el gesto (`stickronin_fjxr`); el cartel `FJT` de la pantalla no sale en AR.
- [x] **Arma del suelo** (`arPick`, `pickLayout`, menú `live`): tarjeta a tu derecha con ▲/▼ de daño y Coger · 魂 · ⛓ · ✖. Se toca con el mando o el dedo; la partida no para, sin láser y el gatillo sigue atacando.
- Las reglas son las del juego: `arForge` llama a `fjDo` y `KGH.fjT`. Aquí no hay números nuevos de equilibrio.
- Evidencia: `tests/unit/xr-forge.test.js` (9) y `verify-xr.mjs` (coger, frotar una sola vez, martillo ×2, láser, toque corto, juntar, cambiar de arma, seguir, arma del suelo). Capturas `xr-08*.png`.
- **Falta en el Quest:** si el banco queda a buena altura y si 32 cm de roce es cómodo (`RUB_DEF.len`).

## Tienda, cofres, límite, marcador y árbol (13 dic 2026)

Daniel: «en VR hay que evitar leer lo máximo posible», «el árbol tiene que ser como el árbol» y nada de símbolos en otro idioma.

- [x] **Tienda** (`arShop`, `shopLayout`): coges el objeto y lo echas al hatillo; con el láser basta un toque.
- [x] **Cofre** (`arChest`, `chestLayout`): levantas la tapa.
- [x] **Límite del mapa:** el borde se deshace solo en la parte inaccesible; al llegar al límite jugable se ve limpio.
- [x] **Vida y gancho:** marcador más alto y legible; gancho más pequeño y de frente.
- [x] **Menús** (`arMenu`, `ARI`, `tileLayout`): casillas con dibujo, casi sin texto.
- [x] **Árbol entero** (`arTree`, `treeLayout`, `treeAt`, `drawTree`): 1,46 × 0,98 m, a 1 m. Siete ramas con sus 62 habilidades. Gris con candado = cerrada; aro dorado = te llega; puntos = nivel; flores = tuya. Apuntar enseña qué es; se sube con el botón rojo. Los logros siguen en casillas.
- [x] **Pulsaciones solas:** un panel nuevo que se abre encima de la mano no se pulsa hasta apartarla más de 3 cm (`pokeStep`, `MN.shownAt`).
- Evidencia: Vitest 156/156, `verify-xr.mjs` tres veces seguidas sin fallos y `verify-all.mjs`. La prueba de los kanji falla si se cuela uno sin dibujo (comprobado). No ejecutado: gafas reales, Android real, linter (el proyecto no tiene). Volver atrás: revertir el commit. Capturas `xr-09*` a `xr-14*`.
- **Falta en el Quest:** tamaño de los dibujos del árbol y si el panel queda cómodo a 1 m.

## Altura, ver al rōnin y giro continuo (13 dic 2026)

Daniel: «ahora mismo no puedo jugar desde una silla enfrente de la cama», «un efecto igual que el de las periferias que permite ver a mi personaje a través de las cosas» y «haz que el giro sea continuo».

- [x] **Altura** (`setSurf`, `T.liftBy`, `liftRange`): al confirmar la zona, «Subir» y «Bajar» (5 cm por toque, mantener repite) o stick derecho arriba/abajo. La zona flota con cuatro patas, como una mesa, y el panel dice a cuántos cm del suelo queda. De casi el suelo a 1,5 m. Igual en la pausa, con el mapa a la vista. Se recuerda para una superficie de la misma altura (±15 cm).
- [x] **Ver al rōnin** (`arSee`, `SEE_DEF`, planos 7-9 de `clipPlanes`, `srEdge`): el escenario entre cada ojo y él se deshace con el efecto del borde. El suelo que pisa y los personajes no. Siempre hay un hueco pequeño (copas y aleros no tienen caja de colisión) que crece cuando algo lo tapa. Usa el interruptor y el tamaño de «Ver al rōnin cuando algo lo tapa».
- [x] **Giro continuo** (`smoothTurn`, `turn` 2,1 rad/s): sigue al dedo, con zona muerta. Manda el eje que más se mueve, así el zoom no tuerce el mapa. La zona no se mueve: gira el mapa dentro (`T.rot`, `turnedHalf`, `keepIn`).
- Evidencia: Vitest 162/162, `verify-xr.mjs` y `verify-all.mjs` sin fallos. Capturas `xr-01c`, `xr-14-girado`, `xr-15-*`. No ejecutado: gafas reales, Android real, linter (el proyecto no tiene). Volver atrás: revertir el commit.
- **Límite conocido:** si el rōnin está más alto que tus ojos (castillo con mucho zoom), ves las terrazas desde abajo y les falta la tapa. Pasaba antes; se arregla bajando el mapa o alejando el zoom.
- **Falta en el Quest:** velocidad del giro (`turn`), tamaño del hueco y fps.

## Solo gafas (13 dic 2026)

- [x] En móviles y tabletas no sale el botón (`isPhone`): Chrome en Android también ofrece AR, pero sin los mandos no se puede jugar. `?ar=1` lo fuerza para pruebas. Jugar en AR con el móvil sería otra función, con controles táctiles.

## Efectos y noche de niebla en la mesa (27 dic 2026)

- [x] Los efectos de tinta se ven en las gafas (salían 45 veces más grandes y se recortaban enteros).
- [x] Noche de niebla y ojos rojos dentro de la mesa, con los mismos ajustes que en la pantalla. Ficha: [noche-de-niebla](noche-de-niebla.md).
- [x] Efectos más ligeros: menos llamadas de dibujo y menos datos por imagen.
- [x] `verify-xr-efectos.mjs` (con `xr-page.mjs`): mira los píxeles de verdad. `verify-xr.mjs` pasaba aunque no se viera nada. Con la prueba nueva, la versión de antes falla en 12 puntos. 653 rápidas, 37 de la batería, `verify-xr`, ciudad y editor, en verde. Volver atrás: revertir el commit.
- [ ] Medirlo en las Quest 3: el MCP de Meta (`metavr`) no encontró las gafas. Hace falta el modo desarrollador y el cable USB.

## Salir y escanear sin que se congele (1 ene 2027)
- Sentry: `InvalidStateError … detectedPlanes` y `undefined`, en unas Quest 3. Causa y arreglo en [errores-sentry](errores-sentry.md).
- **Regla:** lo que cierre la sesión o saque al jugador de ella (salir, escanear) se pide fuera del fotograma, con `afterFrame`. Lo que devuelva una promesa y pueda fallar va dentro de `quiet`.
- [x] `verify-xr-cierre.mjs`: imita el cierre del fotograma del Quest. Con el código de antes, 9 fallos; ahora, ninguno.
- [ ] En las gafas de verdad: pausa → «Volver a escanear la habitación».

## Siguiente paso

Daniel lo prueba en las Quest 3 con el enlace de `dev`: comodidad del tamaño, si el rōnin se ve bien, fps en la oleada 10 y si quiere `depth-sensing`.

## Probar sin githack

Los días de fútbol el operador bloquea Cloudflare y el enlace de `dev` no abre. Con el PC y el Quest en la misma red: `python tools/servidor-quest.py` y abrir en el Quest la dirección que escribe (`https://IP-del-PC:8443/?ardebug=1`). WebXR exige HTTPS, así que usa un certificado propio (guardado en `~/.stickronin-quest`) y el navegador avisa la primera vez.
