# Plan · Mesa AR: escaneo, zona de juego, zoom, popping y borde del mapa

**Estado:** aprobado y construido el 13 dic 2026 en `dev`; falta probarlo en el Quest 3. Cambios sobre el plan: la zona siempre se dibuja (Daniel), lado mínimo 0,35 m y todo en una sola entrega. Resultado en el FTD.
**Partida:** `../../ftd/mesa-ar-quest.md`. No hay especificación aparte: la petición de Daniel está en «Qué se pide» y las dudas, en §7.

## Qué se pide (criterios de aceptación)

1. **Escaneo:** al entrar en la Mesa AR, lo primero es tener la habitación escaneada.
2. **Zona:** después eliges sobre la mesa la zona donde se juega.
3. **Zoom:** solo entre límites jugables; el escenario nunca desaparece.
4. **Popping:** girar la cabeza no hace aparecer ni desaparecer nada.
5. **Borde:** el mapa no acaba en un cuadrado recortado. Se deshace con humo, o en piezas que se encogen y se desplazan. También aparece así al empezar.

## 0. Restricciones globales

- Todo en `index.html` + `src/engine/xr-table.js`; el motor se regenera con `npm run build:engine`. Three.js 0.172.0.
- Solo `dev`. La versión normal (móvil y PC) no cambia: ni un sombreador distinto fuera de AR.
- Blanco, negro y rojo `#c8102e`. Visual antes que texto. Sin botones táctiles nuevos. Sin gatillos laterales.
- Objetivo en el Quest 3: 72 fps en la oleada 10. Hoy está **sin medir**.
- `initiateRoomCapture()` solo se puede llamar **una vez por sesión** y conviene esperar 2-3 s antes de dar por hecho que no hay sala ([Meta](https://developers.meta.com/horizon/documentation/web/webxr-mixed-reality/), [W3C](https://immersive-web.github.io/plane-detection/)).

## 1. Lo que se ha medido

El fallo de three r172: al unir los dos ojos mezcla metros reales y de juego, y el plano cercano se aleja al alejar el zoom. Medido en el emulador (13 dic), cabeza a ~1 m de la mesa:

| Zoom | Plano cercano (m reales) | Piezas del escenario a la vista | Se borrarían |
|---|---|---|---|
| 1/12 | 0,24 | 161 | 0 |
| 1/45 (normal) | 0,83 | 267 | 28 |
| 1/70 | 1,27 | 289 | 164 |
| 1/110 (mínimo actual) | 1,98 | 306 | **299** |

- El rōnin tiene `frustumCulled=false`: por eso se queda solo. **Popping y «el escenario desaparece» son el mismo fallo.**
- `T.preRender` (11 dic) ya corrige el descarte de three: 0 piezas mal descartadas en 12 posturas. Pero:
  - el juego descarta los **zombis** con su propio cono (`FRUS`, `draw()`), que sigue usando la cámara sin corregir y la del fotograma anterior: **esto sigue roto**;
  - si la proyección del Quest no es la esperada, `preRender` sale sin corregir y no avisa;
  - no se sabe si Daniel probó la versión con el arreglo (githack tarda en actualizar).
- ~584 llamadas de dibujo por fotograma a 1/45 (los dos ojos). Es mucho para el Quest. Si va por debajo de 72 fps, al girar la cabeza el borde de la vista llega tarde, y eso **también parece popping**. Solo se puede comprobar en las gafas.

## 2. Arquitectura

```text
 botón 🥽 → [Sala] → [Zona] → [Aparición] → juego
              │         │          │
   planos del Quest   rectángulo   Borde (uniformes compartidos: centro, medias, progreso)
   (externo)          en la mesa        │
                         └──→ Ventana ──┼─→ qué se dibuja (sin mirar la cabeza)
                              (hx, hz)  └─→ límites de zoom
```

- **Sala:** decide si hay habitación escaneada y lanza el escaneo del sistema.
- **Zona:** convierte la mesa elegida en un rectángulo con posición, giro y medidas.
- **Ventana:** única fuente de verdad de qué trozo del mapa está en la mesa. Sustituye al cuadrado fijo de 1,2 m.
- **Borde:** deshace las mallas al acercarse al límite de la ventana; con `progreso` 0→1 hace la aparición.

**Decisión principal: en AR el descarte depende de la ventana, nunca de la cabeza.** Sobre una mesa se ve casi todo a la vez, así que descartar por mirada ahorra poco (a 1/45, 40 de 299 piezas mirando de frente) y es la causa del popping. Se compensa con menos llamadas: en AR, una instancia por tipo de pieza en vez de una por cada celda de 27 m.

Descartado: seguir afinando el cono de visión. Es frágil y depende de cómo lo dé cada casco.

## 3. Contratos

```text
roomStep(estado, {segundos, nPlanos, puedeEscanear}) -> 'esperar' | 'escanear' | 'lista' | 'sin-sala'
  - espera 3 s antes de decidir que no hay planos; como mucho un escaneo por sesión
  - si el navegador no sabe escanear, sigue con la retícula actual y lo dice

fitZone(polígono, giro) -> {pos, yaw, w, d}          rectángulo mayor que cabe en la mesa
dragZone(p0, p1, yaw)   -> {pos, yaw, w, d}          de esquina a esquina con el láser
  - lado entre 0,5 y 2 m; nunca sale de la mesa si se eligió una

zoomRange({w, d}, bound) -> {min, max}
  - min: cabe el mapa entero, sin enseñar vacío, y nunca por debajo de 1/70 (rōnin ≈ 4 cm con charK)
  - max: se ven al menos 16 m de mapa en el lado corto

inWindow(centro, radio, ventana) -> sí/no            descarte de piezas y de enemigos en AR
```

- El seguimiento del rōnin (`followCenter`) y el recorte pasan de un lado a dos (`hx`, `hz`).
- El tamaño se guarda en el dispositivo; la posición no (cambia con la sala).

## 4. Borde y aparición

Propuesta: **las dos ideas juntas**.

1. **Piezas:** en el último ~15 % de la ventana, cada trozo se encoge hacia su centro, se separa, gira un poco y sube o cae con ruido. Casas, árboles y muros, por triángulo (el centro se calcula al cargar, solo en AR). El suelo tiene triángulos enormes: se trocea en losas en el sombreador.
2. **Humo de tinta:** un anillo bajo de niebla de papel con forma irregular tapa el final y la peana. La peana cuadrada desaparece. Pocas capas, porque la transparencia es cara en el Quest.
3. **Forma:** contorno redondeado e irregular, no un rectángulo.
4. **Aparición:** al confirmar la zona, el mapa se monta desde el centro hacia fuera en ~1,6 s.

- Sustituye a los 4 planos verticales de recorte, que ya descartan píxel a píxel: el coste de partida es parecido.
- Los enemigos y el rōnin **no** se trocean: se desvanecen en el humo. Jugar cerca del borde tiene que leerse bien.
- Con «movimiento reducido», solo humo, sin piezas moviéndose.

## 5. Pruebas

| Criterio | Nivel | Qué afirma |
|---|---|---|
| 1 Escaneo | Unidad (`roomStep`) + emulador sin planos | Con sala, pasa directo; sin sala, escanea una sola vez; sin soporte, no bloquea |
| 2 Zona | Unidad (`fitZone`, `dragZone`) + emulador | El rectángulo cabe en la mesa; arrastrar cambia las medidas; el mapa ocupa justo eso |
| 3 Zoom | Unidad (`zoomRange`) + emulador | En los dos topes se ve escenario y nunca el vacío |
| 4 Popping | Emulador: barrido de cabeza de 360° × 3 zooms × 2 mapas | La lista de lo dibujado es **idéntica** en todas las posturas, zombis incluidos |
| 5 Borde | Capturas + recuento | Se ve en ciudad y bosque; llamadas y vértices dentro del presupuesto |
| Rendimiento | **Solo en el Quest** | Panel `?ardebug=1` con fps, llamadas y triángulos en la oleada 10 |
| Sin regresiones | `verify-all.mjs` + Vitest | 4 apps, 0 errores |

## 6. Orden

1. **Popping y zoom** (criterios 3 y 4) + panel `?ardebug=1`. Es lo que más molesta, y tiene causa conocida. → subir a `dev`; Daniel prueba y dice los fps.
2. **Escaneo y zona** (1 y 2). Necesita la ventana rectangular. → subir.
3. **Borde: humo y forma**, con la aparición. → subir.
4. **Borde: piezas.** Empieza con un ensayo en una casa y el suelo; si pasa el presupuesto de vértices, se queda el troceado en el sombreador. → subir.
5. Documentos, ℹ y relevo en cada paso.

Cada paso se puede probar en las gafas por separado.

## 7. Riesgos y dudas

1. **El Quest va lento** (probable). El borde lo empeoraría. Freno: el paso 1 mide antes de añadir nada; si no llega a 72 fps, primero se reducen llamadas.
2. **El escaneo saca del juego** al asistente del Quest, que tarda uno o dos minutos. Freno: al volver se sigue donde estabas; si se cancela, se puede colocar a mano.
3. **Mesas mal detectadas.** Freno: arrastrar la zona a mano siempre está disponible.
4. **Trocear por triángulo multiplica vértices** (geometría sin índices). Freno: solo en AR y ensayo previo.
5. **La prueba del puñetazo falló una vez** de varias en el emulador, sin investigar. Sospecha: un tirón del PC parece un salto del seguimiento. Se revisa en el paso 1.

Decisiones de Daniel (recomendación primero):

- **¿Escanear siempre?** Recomendado: obligatorio solo si el Quest no tiene tu sala; si la tiene, se pasa directo a la mesa, con «Volver a escanear» a mano. Repetirlo en cada partida costaría un par de minutos.
- **¿Humo, piezas o las dos?** Recomendado: las dos, con el humo primero.

Vuelta atrás: cada paso es un commit propio en `dev`; `main` no se toca.
