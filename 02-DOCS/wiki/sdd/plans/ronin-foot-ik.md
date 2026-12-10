---
type: plan
title: Plan — Rōnin con Foot IK, pelvis compensada, manos en el borde y aterrizaje reactivo
description: Plano técnico del Foot IK del protagonista. Cubre un módulo puro nuevo (SRPIK), cómo se engancha a targetPose, poseStep y tryVault, y cómo se prueba.
tags: [sdd, plan, animacion, ik, parkour]
timestamp: 2026-12-10T08:00:00+01:00
topic: sdd
slug: ronin-foot-ik
status: approved
---

# Plan — Rōnin con Foot IK, pelvis compensada, manos en el borde y aterrizaje reactivo

> Spec: [../specs/ronin-foot-ik.md](../specs/ronin-foot-ik.md) · Constitución: [../constitution.md](../constitution.md) (borrador; mandan las reglas de `CLAUDE.md`) · Estado: borrador, pendiente de que Daniel apruebe la spec
> Última actualización: 2026-12-10

## 0. Restricciones globales (las cumple cada tarea)

- **Rama:** se sube solo a `dev` (`git push origin feat/mapa-grande:dev`). Nunca a `main` ni con push forzado.
- **Botones:** cero botones táctiles nuevos.
- **Articulaciones:**
  - Rodillas hacia delante (polo local +z, siguiendo la dirección del pie).
  - Codos hacia atrás, abajo y algo afuera (polo local izquierdo `[-.7,-.3,-.6]`, derecho `[.7,-.3,-.6]`, los de `finishPose`).
  - Huesos de largo fijo: pierna 0,47 + 0,47, brazo 0,3 + 0,3. El IK nunca estira un miembro.
  - Pies clavados sin patinar. Inercia con muelle y amortiguación.
  - Cada cambio de pose lleva su prueba automática.
- **Números de la spec:**

  | Qué | Valor |
  |---|---|
  | Pie apoyado frente al suelo | ±3 cm |
  | Salto máximo de la pelvis entre dos frames | 4 cm |
  | Tope de bajada de la pelvis | 0,32 m |
  | Desnivel máximo que se busca bajo un pie | 0,45 m |
  | Deslizamiento máximo de un pie clavado | 2 cm |
  | Salto máximo de una articulación al entrar o salir del parkour | 6 cm |
  | Recuperación del aterrizaje | < 0,4 s |
  | `groundAt` extra por frame | como mucho 4 |
  | Coste en móvil simulado | ≤ 1 fps menos |

- **Motor:**
  - El código fuente va en `src/engine/*.js` (módulo ES) y se compila a `engine/*.js` con `npm run build:engine` (IIFE con `window.<Global>`).
  - `index.html` lo carga con `?v=` y hay que subir ese `?v=` cada vez que cambie.
  - Three.js 0.172 no hace falta: el módulo es JS puro con arrays `[x,y,z]`.
- **Edición de `index.html`:**
  - En las líneas largas, nada de `//` a mitad de línea (usar `/* */`).
  - Comprobar la sintaxis con `node --check` sobre el `<script>` más largo.
- **Commits:** gitmoji, en español, sin líneas de atribución. Solo los archivos tocados. Nunca `__town.mjs` ni `__kitview.mjs`.
- **Documentación al terminar:** `roadmap-data.js`, `02-DOCS/wiki/gdd/handoff.md` y `CLAUDE.md` (sección Personajes).

## 1. Contexto y restricciones

- **Criterios de la spec que dan forma al diseño:**
  - A1, A2 y A4: el IK actúa sobre los objetivos de pose y los pies clavados se saltan el muelle.
  - A5: hay que respetar los pesos de `layerOf`.
  - A6: hay que guardar el borde del obstáculo en `tryVault`.
  - A8: la bajada de `P.land` en la pelvis se sustituye por un muelle.
- **Código que ya existe y se reutiliza:**
  - `groundAt(x,y,z)`: altura del suelo bajo un punto, empezando a buscar desde `y`.
  - `toW` y `toL`: pasan del espacio local de `P` al mundo y al revés.
  - `finishPose(..., ext)`: si recibe `ext.kL` y demás, los usa como polo y vuelve a resolver con `ik3`, con los largos fijos. Así garantiza los largos aunque la entrada esté algo fuera de alcance.
  - `SRLoco.solveTwoBoneIK(root,target,l1,l2,pole)`: devuelve la articulación del medio.
  - `layerOf(a)`: pesos por capa (`legs`, `pel`, `arms`).
  - `P.land`: valor de 0 a 1 que pone el aterrizaje.
  - `tryVault`, `updateVault` y `vaultPose`.
- **Fuera de alcance que no se debe tocar:** enemigos (`SRLoco.stepEnemy`), clips del editor, `moveBody` y la altura de paso, y las reglas de qué se salta y qué no.

## 2. Arquitectura

```text
 updatePlayer() ──(P.onGround, caída, vault)──▶ estado P (P.ik = {...})
        │                                             ▲
        ▼                                             │ guarda/lee
 targetPose()  → pose local animada {head,neck,pel,hL,hR,fL,fR,ext}
        │
        ▼  (al final, antes de devolver)
 [SRPIK.feet]   pide 2 alturas ──▶ groundAt (index.html, adaptador sampleGround)
        │       devuelve pies ajustados, pelvis compensada, knees, plant flags
 [SRPIK.hands]  (solo en vault/over/climb) borde en mundo → manos y codos
 [SRPIK.land]   muelle de aterrizaje → bajada de pelvis
        │
        ▼
 poseStep()  muelles de siempre, salvo pies clavados y manos en el borde, que van directos
        │
        ▼
 finishPose(..., ext{kL,kR,eL,eR})  → 12 puntos de largo fijo → ZMP / drawChar
```

- **`src/engine/player-ik.js` → `engine/player-ik.js`, global `SRPIK`** (interno, nuevo).
  - Hace toda la lógica pura: pisadas, pelvis, clavado de pies, manos en el borde y muelle de aterrizaje.
  - Recibe el muestreo del suelo como función y no lee ninguna variable global del juego, así que se puede probar con Vitest.
  - Importa `solveTwoBoneIK` de `procedural-locomotion.js`, el mismo que usan los enemigos, para que no haya dos IK distintos.
- **Adaptador en `index.html`** (interno; unas pocas líneas al final de `targetPose`, en `poseStep`, `tryVault` y la detección de aterrizaje):
  - Traduce entre el espacio local de `P` y el mundo (`toW`/`toL`).
  - Le pasa a `SRPIK` el `groundAt` y los pesos de capa.
  - Aplica lo que devuelve.
- **`finishPose`** no cambia. Recibe las rodillas y los codos por `ext`, que ya admite.
- **`groundAt` / `PHYS`** (ya existen): solo se consultan.

**Decisión principal:** el IK actúa sobre la pose objetivo (al final de `targetPose`) y no después de los muelles de `poseStep`. Los pies clavados y las manos en el borde se saltan el muelle, igual que hoy `snapHands`.

- **Por qué:**
  - `P.J` es a la vez el estado de los muelles y lo que se dibuja.
  - Si se corrigiera la pose después del muelle, la corrección volvería al muelle en el siguiente frame y tiraría hacia atrás: temblaría (rompería A2).
  - Si se corrige el objetivo, el muelle de siempre suaviza el resto, y los pies clavados (A4) y las manos (A6) no se retrasan porque no pasan por él.
- **Alternativa descartada:** una capa aditiva después del muelle, con su propio estado. Suaviza igual, pero duplica cada articulación y obliga a tocar `finishPose`, que comparten el editor y los ataques. Va contra A5 y A9.

**Segunda decisión: módulo puro aparte en vez de código dentro de `index.html`.**

- **Por qué:** la spec pide pruebas de Vitest de la lógica (A11), y `index.html` no se puede importar.
- **Precedente:** es el mismo patrón que `worm-boss.js` y `procedural-locomotion.js`.

## 3. Interfaces y contratos

Todo en espacio **local** de `P` (x a la derecha, y arriba con 0 = `P.y`, z adelante), salvo donde dice «mundo».

```text
SRPIK.createState() -> IKState
  { pelOff, pelVel,              // muelle de pelvis (m, m/s), pelOff <= 0
    plantL, plantR: null|[wx,wy,wz],  // pie clavado en el mundo
    landOff, landVel,            // muelle de aterrizaje
    wGround }                    // 0..1 peso del IK (sube en el suelo, baja en el aire)

SRPIK.feet(st, pose, ctx) -> { fL, fR, pelY, kL, kR, snapL, snapR }
  ctx = { onGround, dt, legW (0..1, peso de locomoción en las piernas),
          toWorld(local)->mundo, toLocal(mundo)->local,
          ground(wx, wyTop, wz) -> altura,   // adaptador de groundAt
          maxReach=.45, pelCap=.32 }
  - por pie: g = ground(mundo(f)) - P.y. Si |g| > maxReach, ese pie no se toca.
    f.y = animado.y + g·w.
  - pelvis: objetivo = clamp(min(gL,gR,0), -pelCap, 0)·w → muelle crítico → pelY = pose.pel.y + pelOff
  - clavado: si animado.y < .04 y legW > .5, se queda la posición en el mundo del primer frame
    de apoyo; se suelta si animado.y > .06 o |local(plant) − animado| > .22
  - knees = solveTwoBoneIK(cadera, pie, .47, .47, polo +z girado con el pie)
  - invariantes: |cadera→rodilla| = |rodilla→pie| = .47 (±1 mm); rodilla delante del plano cadera-pie;
    pelOff ∈ [-pelCap, 0]; |Δ pelY| por frame ≤ .04
  - si onGround = false: w baja a 0 en ~.12 s y los clavados se sueltan

SRPIK.edgeOf(box, dir[dx,dz], px, pz) -> [wx, wy, wz]       // mundo; lo llama tryVault
  - wy = box.y1; el eje de avance va a la cara de entrada (x0/x1 o z0/z1) según el signo de dir;
    el eje lateral es la posición del jugador, recortada al ancho de la caja menos 5 cm

SRPIK.hands(V, pose, ctx) -> { hL, hR, eL, eR, snapL, snapR } | null
  V = P.vault con V.edge (mundo), V.kind, u = t/dur
  - fases de apoyo: vault/over u < .65 (una mano, la del lado contrario a V.side);
    climb u < .9 (las dos, ±.2 m a lo largo del borde)
  - mano = toLocal(edge ± lateral); si |hombro→mano| > .58, se recorta a .58 en esa dirección
  - codo = solveTwoBoneIK(hombro, mano, .3, .3, polo de finishPose)
  - entrada y salida: mezcla de 0,08 s con la mano animada (smoothstep) → A7

SRPIK.land(st, dt, impactVy?) -> drop (m, ≥ 0)
  - impactVy (velocidad de caída al tocar, m/s, > 0) → landVel −= k·clamp(impactVy/18, 0, 1)
  - muelle subamortiguado (ζ≈.6): pico ≈ .06 m con 1 m de caída, tope .3 m con 4 m o más;
    menos de 1 cm en .4 s
```

## 4. Datos y flujo

**Estado nuevo:**
- `P.ik`: `IKState`. Se crea en `resetGame` y se reinicia al morir, al reaparecer y al usar el teletransporte de la ofuda.
- `P.vault.edge`: punto del borde en el mundo. Lo rellena `tryVault`.
- Nada se guarda en localStorage ni viaja por la red. El multijugador manda `P.J` igual que ahora, así que los demás ven las piernas con el IK ya aplicado y no hay que cambiar el protocolo.

**Flujo principal (subir la escalinata de la terraza corriendo):**
1. `updatePlayer` sube a `P` con `moveBody` (altura de paso) o con `tryVault` `step`. `P.onGround` vale `true`.
2. `targetPose` genera la pose de carrera (KF `run`) y, si hay ataque, la mezcla por capas.
3. Al final, el adaptador llama a `SRPIK.feet`:
   - el pie delantero cae sobre el escalón de arriba (g > 0) y el trasero sobre el de abajo (g ≈ 0);
   - la pelvis apunta a `min(g, 0) = 0`, así que no baja;
   - bajando la escalinata, el pie de delante encuentra g < 0 y la pelvis baja con el muelle.
4. El pie que la animación tiene en el suelo se clava en el mundo. `poseStep` lo coloca sin muelle (`snapL`/`snapR`). El otro pie y la pelvis van con el muelle de siempre.
5. `finishPose` recibe `ext.kL`/`ext.kR`, vuelve a resolver con largos fijos y entrega los 12 puntos a `ZMP`.

**Flujo de parkour (muro de 1 m):**
1. `tryVault` calcula `edge = SRPIK.edgeOf(box, dir, P.x, P.z)` y lo guarda en `P.vault`.
2. `vaultPose` da el cuerpo como ahora. `SRPIK.hands` sustituye la mano de apoyo por el borde en el mundo (en local cada frame, porque `P` se mueve) y su codo.
3. Al salir (u = 1), las manos vuelven a la pose de locomoción con la mezcla de 0,08 s y la pelvis sigue en su muelle, sin escalón (A7).

**Flujo de aterrizaje:** en la rama de aterrizaje de `updatePlayer` (`!prevG` con `P.onGround`), se llama a `SRPIK.land(P.ik, DT, -lastVy)`. `targetPose` resta `drop` a pelvis, cuello y cabeza en vez de `P.land·0,28`. `P.land` se queda para el polvo, el sonido y el temblor.

## 5. Estrategia de pruebas

| Criterio | Nivel | Qué comprueba | Con qué suelo falso |
|---|---|---|---|
| A1 | unidad (Vitest) | en 300 pasos andando sobre una escalera de 0,2 m, cada pie apoyado queda a ±3 cm de `ground()` | `ground` de función escalonada; `toWorld`/`toLocal` de traslación y giro |
| A2 | unidad | `pelOff ≤ 0`, `≥ −0,32`, `|ΔpelY| ≤ 0,04` por paso; sin escalón al cruzar cada borde | escalera de subida y bajada; borde de terraza de 4 m (`maxReach`) |
| A3 | unidad | largos 0,47 ± 1 mm; producto (rodilla − media cadera-pie)·adelante > 0 en todos los frames | los mismos, más pies muy cerca y muy lejos de la cadera |
| A4 | unidad | con `P` girando en el sitio y arrancando, el pie clavado varía ≤ 2 cm en el mundo hasta soltarse | `toWorld` con giro que cambia cada paso |
| A5 | unidad + e2e | `legW = 0` deja los pies como en la animación; en suelo plano, la pose de un ataque KF con IK es igual que sin él (±1 mm) | pose de ataque guardada |
| A6 | unidad | la mano queda en `edge` (±1 cm) mientras se alcanza; brazo de 0,3 + 0,3; codo atrás y abajo (producto con el polo > 0) | caja de prueba; `P` recorriendo el `vault` |
| A7 | e2e (Playwright) | en la ciudad, al entrar y salir de un `vault` y en 8 escalones seguidos, ninguna articulación de `P.J` salta más de 6 cm entre frames | escena real (escalinata de la yagura, muro o carro) |
| A8 | unidad | pico de bajada con 1 m < 0,08 m, con 4 m = tope; `|drop| < 0,01` antes de 0,4 s | velocidades de caída 4,4 / 8,9 m/s |
| A9 | e2e | gancho, `wallRun`, picado, dash y ataque en el aire sin errores (`__errs` = 0) y con la pose de siempre (IK con peso 0 fuera del suelo) | escena real |
| A10 | e2e | fps medios en la ciudad con CPU ×4, antes y después, ±1 fps; `groundAt` contado por frame ≤ 4 extra | contador temporal envolviendo `groundAt` |
| A11 | todo lo anterior + capturas | capturas de pies en la escalinata, de la mano en el muro y del aterrizaje | — |

La prueba existente `tests/unit/okami-pose.test.js` sirve de modelo de forma. Se reutilizan las ayudas de prueba de `worm-boss.test.js` si encajan.

## 6. Orden y dependencias

1. **Módulo y pruebas de pies y pelvis** (A1-A4): `src/engine/player-ik.js` con `createState` y `feet`, y `tests/unit/player-ik.test.js` (primero en rojo, después en verde). Entrada en `scripts/build-engine.mjs` y `engine/player-ik.js` compilado. No depende de nada.
2. **Aterrizaje** (A8): `land` y sus pruebas. Depende de 1 (comparte el estado).
3. **Manos** (A6): `edgeOf` y `hands` con sus pruebas. Depende de 1.
4. **Enganche en `index.html`** (A1-A5, A8, A9):
   - `<script src="engine/player-ik.js?v=…">`;
   - `P.ik` en `resetGame` y al reaparecer;
   - llamada al final de `targetPose`, con `legW` desde `layerOf` (1 sin ataque);
   - `snapL`/`snapR` en `poseStep`;
   - `land` en la rama de aterrizaje y la bajada de pelvis de `P.land` sustituida.
   Depende de 1 y 2.
5. **Enganche del parkour** (A6, A7): `edge` en `tryVault`, `hands` en la rama de `vaultPose` y mezcla de salida. `step` usa solo el Foot IK. Depende de 3 y 4.
6. **Prueba en Chrome** (A7, A9, A10, A11): script de Playwright en la ciudad, con saltos entre frames, fps con CPU ×4 y capturas. Depende de 4 y 5.
7. **Documentación y subida a `dev`:** `CLAUDE.md` (Personajes), `handoff.md`, `roadmap-data.js` y el texto del ℹ si habla del parkour.

Las tareas 2 y 3 son independientes entre sí. Todo va en un mismo archivo nuevo, así que no merece la pena repartirlas en sesiones distintas.

## 7. Riesgos y decisiones abiertas

1. **El clavado de pies pelea con el ciclo de carrera KF** (alto).
   - **Cuándo pasa:** el clip `run` mueve el pie de apoyo en local más rápido o más lento que el avance real, y el pie salta al soltarse.
   - **Mitigación:** soltar con el umbral de 0,22 m y clavar solo por debajo de 0,04 m de altura animada. A más de 4 m/s, el clavado solo fija la altura y no la posición horizontal (el ciclo ya cuadra con `runPh`). Se comprueba en la tarea 6 midiendo el deslizamiento a 0, 2 y 6 m/s.
2. **Bordes de terraza y salientes** (medio).
   - **Cuándo pasa:** un pie medio fuera del borde mide un suelo 4 m más abajo.
   - **Mitigación:** con `maxReach` 0,45 m el pie no se toca. Hace falta además una segunda muestra a 8 cm hacia el talón, que se queda la altura mayor (cabe en el presupuesto de 4 muestras).
3. **Ataques con zancada y `atkFade`** (medio).
   - **Cuándo pasa:** con `legW` intermedio el pie se mezcla a medias y se ve flotar.
   - **Mitigación:** el ajuste de altura vale siempre (S2) y solo el clavado depende de `legW > .5`. Se comprueba con katana, kanabō y kusarigama en la tarea 6.
4. **Manos fuera de alcance en el `climb` de 2 m** (medio).
   - **Cuándo pasa:** al principio del `climb`, el borde está a unos 2,3 m sobre los pies y el hombro a 1,45 m.
   - **Mitigación:** recortar a 0,58 m (A6) y, en la fase u < 0,2, subir el cuerpo de `vaultPose` hacia el borde (ya lo hace con `top`). Si sigue sin llegar, se adelanta la fase de apoyo a u ≥ 0,15.
5. **Coste en móvil** (bajo).
   - **Cuándo pasa:** se usan 4 `groundAt` y 4 IK analíticos por frame.
   - **Mitigación:** se mide en la tarea 6. Si hiciera falta, muestrear cada 2 frames con el pie quieto.
6. **Decisión abierta:** si `finishPose` debe pasar a usar `SRLoco.solveTwoBoneIK` en vez de `ik3`.
   - **Recomendación:** no. Son la misma solución analítica, y `finishPose` la comparten los ataques y los ragdolls. Usar `ext` cubre la spec sin tocar nada compartido.

**Vuelta atrás:** el módulo nuevo y unas pocas líneas de enganche. Si algo falla, basta con no llamar a `SRPIK` (una constante `PIK_ON` en `index.html` también deja apagarlo para comparar en las pruebas) o hacer `git revert` del commit.
