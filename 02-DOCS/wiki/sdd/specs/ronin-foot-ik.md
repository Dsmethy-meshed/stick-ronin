---
type: spec
title: Rōnin — Foot IK, compensación de pelvis, parkour con manos clavadas y aterrizaje reactivo
status: approved
timestamp: 2026-12-10
slug: ronin-foot-ik
---

# Especificación: el rōnin pisa el terreno de verdad

Escrita el 10 dic 2026 a partir del encargo de Daniel (mensaje con «/plan»). Tiene todo lo que él pidió. Lo que no dijo va en «Supuestos» y se puede corregir.

## Por qué
La Ciudad de la montaña 山の町 (mapa 0) tiene escalinatas, rocas, carros, muros y terrazas con desniveles. Ahora la pose del protagonista `P` va siempre con los pies a la altura de `P.y`. En escalones y bordillos un pie flota o se mete en el suelo. Al saltar un muro, la mano va a una altura aproximada en espacio local y no al borde real. El aterrizaje solo baja la pelvis una cantidad fija. Daniel quiere un nivel parecido a la locomoción moderna (pies que buscan el suelo, pelvis que se adapta, manos que se agarran al borde) sin botones nuevos y a 60 fps en Android.

## Qué tiene que pasar (criterios de aceptación)
- **A1 Pies sobre el suelo real.** Con `P.onGround`, cada frame se mide `groundAt` bajo la posición en el mundo de `fL` y `fR`. Ningún pie apoyado queda a más de 3 cm por encima ni por debajo del suelo que tiene debajo, en escalinatas, bordillos, rocas y bordes de terraza de la ciudad.
- **A2 Pelvis compensada.** La pelvis baja hacia el pie más bajo (`min(dyL, dyR)`, nunca sube por encima de la pose animada). Lo hace con un muelle amortiguado, sin saltos de más de 4 cm entre dos frames al subir o bajar escalones andando o corriendo. La bajada tiene un tope, para no agacharse sin límite en un borde.
- **A3 Rodillas con sentido.** Las rodillas se recalculan con `SRLoco.solveTwoBoneIK`, siempre hacia delante (polo local +z, con la dirección del pie). Los huesos miden siempre 0,47 + 0,47: el IK nunca estira la pierna. Sin hiperextensión ni rodilla al revés en ningún frame de las pruebas.
- **A4 Sin patinar.** Un pie apoyado queda clavado en el mundo mientras la animación lo tiene en el suelo. Al arrancar, girar en el sitio o frenar, el pie apoyado no se desliza más de 2 cm. Cuando la animación lo levanta, o se aleja demasiado de donde la animación lo quiere, se suelta y da el paso.
- **A5 El combate manda.** Durante un ataque, el Foot IK solo actúa en la medida en que la capa del ataque deja las piernas a la locomoción (`layerOf(a).legs`). Las animaciones `BUILTIN` y las del editor se ven igual en suelo plano. `editor.html` no cambia.
- **A6 Manos en el borde.** En `vault`, `over` y `climb`, `tryVault` guarda el punto real del borde superior del obstáculo: `box.y1` y la cara de la caja por la que se entra, a la altura del jugador en el lateral. Durante la fase de apoyo, la mano (en `climb`, las dos manos, separadas a lo ancho de los hombros) queda clavada en ese punto del mundo. Los codos salen con `SRLoco.solveTwoBoneIK`: atrás, abajo y algo afuera, sin estirar el brazo (0,3 + 0,3). Si el borde queda fuera del alcance, la mano se queda en el límite del brazo y no se separa del cuerpo.
- **A7 Entradas y salidas suaves.** Al empezar y al acabar `step`, `vault`, `over` y `climb`, la pose pasa de la locomoción al parkour y de vuelta sin saltos de más de 6 cm en ninguna articulación entre dos frames. Subir una escalinata seguida (varios `step`) se ve continuo, sin parones. *(Ajuste al implementar, 10 dic 2026: las manos entran al borde a 15 cm por frame, porque el salto dura 0,4 s y a 6 cm no llegaban nunca; los pies siguen a 6 cm. Con la curva de altura actual de `updateVault`, la mano apoya 1-2 frames en vault y ~9 en climb y luego se suelta con el muelle.)*
- **A8 Aterrizaje reactivo.** Al tocar suelo tras una caída, los dos pies se clavan en el suelo real (con A1) y la pelvis absorbe el golpe con un muelle cuya bajada crece con la velocidad de caída: caer de 1 m se nota poco y caer de 4 m o más llega al tope. Se recupera en menos de 0,4 s. Sustituye a la bajada fija de `P.land` en la pelvis y conserva el resto de efectos de `P.land` (polvo, sonido, temblor).
- **A9 Nada se rompe.** El gancho, `wallRun`, el agarre a la pared, el picado, el dash, los ataques KF, la ofuda en el aire y la muerte con ragdoll se ven como antes. Fuera del suelo, el Foot IK se apaga suavemente.
- **A10 Coste.** Como mucho 4 `groundAt` más por frame (solo para `P`). La simulación de móvil (CPU ×4, 412×915) no baja más de 1 fps de media respecto a antes en la ciudad.
- **A11 Pruebas.** La lógica pura (pies, pelvis, manos, aterrizaje) tiene pruebas de Vitest que comprueban A1-A4, A6 y A8 con suelos de prueba (escalón, rampa de escalones, borde de terraza). También se comprueba en Chrome (Playwright) en escalinatas y muros reales de la ciudad, con capturas.

## Fuera de alcance
- Enemigos y bots: ya tienen su locomoción procedural (`SRLoco.stepEnemy`).
- Animaciones nuevas en el editor o cambios en sus clips.
- Física nueva de colisión del jugador: `moveBody`, la altura de paso y `tryVault` deciden igual que ahora qué se sube y qué no. Solo cambian la pose y la suavidad.
- Botones táctiles nuevos.
- Publicar en `main`.

## Supuestos (Daniel los puede corregir)
- **S1** Tope de bajada de la pelvis: 0,32 m. Desnivel máximo bajo un pie que se intenta alcanzar: 0,45 m. Si es mayor, ese pie se queda en la pose animada (es un borde de terraza o el aire).
- **S2** En la fase de ataque con piernas propias (`legs` alto, p. ej. golpes con zancada) los pies siguen pisando el suelo real en altura, aunque no se claven en el mundo.
- **S3** El aterrizaje reactivo también actúa tras el picado y el teletransporte de la ofuda. Su temblor y su golpe de cámara siguen como están.
- **S4** La versión del juego no sube (es `dev`).
