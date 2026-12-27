---
type: spec
title: Rōnin — peso al moverse y transiciones con animación propia
description: Giro con inercia, tronco que se inclina y se retuerce con muelles, y arranque, frenada y media vuelta con animación propia, sobre el esqueleto de 22 huesos que ya existe.
status: approved (27 dic 2026, Daniel: «dale, empieza la fase 1»)
tags: [spec, animacion, protagonista, locomocion, r2]
timestamp: 2026-12-27
slug: ronin-peso-y-transiciones
---

# El rōnin tiene peso al moverse

## Por qué
Daniel quiere traer a Stick Rōnin la forma de moverse de su proyecto de zombis: inercia, transiciones con animación propia y tronco con vida, **adaptada al estilo, ritmo y silueta de Stick Rōnin, no copiada**.

La propuesta que aprobó se hizo mirando `dev` del 23 dic por la mañana. Desde entonces `dev` tiene esqueleto de 22 huesos y 19 animaciones de Mixamo. Este documento la pone al día: lo hecho no se rehace.

## Qué hay ya y qué falta
| Pilar | Ya está | Falta |
|---|---|---|
| Piezas separadas | `SRANIM` (qué animación), `SRRIG` (huesos), `SRPIK` (pies) | El movimiento sigue dentro de `updateLocomotion`, en `index.html`, sin pruebas |
| Inercia | Mezcla guardia → andar → correr → esprintar según la velocidad; el paso avanza con los metros | El giro arranca y para en seco: de 0 a 195°/s en un fotograma |
| Transiciones | Frenar, aterrizar (2), rodar, salir del dash, saltar vallas, con fundidos de 0,03 a 0,16 s | No hay arranque. La media vuelta es la frenada sin acabar. Frenar y salir del dash usan siempre el mismo pie |
| Cuerpo con muelles | Aterrizaje, cadera y pies; inclinación pequeña y con mezcla simple | Muelle en la inclinación, tronco que se adelanta al giro, cabeza que mira a dónde vas |
| Mixamo | 19 animaciones en `models/ronin-clips.js` | 1 nueva, y reutilizar 1 mejor (ver la lista) |

## Cómo se juega cuando esté
- **Arrancar:** el cuerpo se echa adelante y empuja con una pierna, sin tardar más en correr.
- **Girar:** la cabeza va primero, después el pecho y luego la cadera. El cuerpo se tumba hacia dentro de la curva.
- **Media vuelta corriendo:** clava el pie que iba delante, gira y sale empujando.
- **Parar:** frena con el pie que toca, con el tronco pasándose un poco y volviendo.
- **Atacar, saltar o hacer dash corta cualquiera de ellas al momento.**

## Límites
- Ningún botón nuevo. Ningún botón responde más tarde.
- No cambian velocidad máxima, daño, alcance, dash, salto ni las animaciones de ataque de Daniel.
- Codos y rodillas con su polo, huesos de largo fijo, pies sin patinar.
- Los enemigos y los bots no entran.
- Los FBX no se suben (repositorio público). En el proyecto de zombis solo se lee.

## Maneras de hacerlo
1. **Ampliar lo que ya hay (elegida).** El movimiento pasa a un módulo propio y `SRANIM` gana las animaciones que faltan. Poco código, y juego y editor siguen compartiendo todo.
2. Traer las piezas del proyecto de zombis y sustituir las de aquí. Repite lo hecho el 23 dic y obliga a rehacer armas, editor, vallas y paredes.
3. Solo muelles, sin animaciones nuevas. Es lo más barato, pero el arranque y la media vuelta seguirían pobres.

Lo que Daniel aprobó («pasar las animaciones a los puntos del muñeco») ya no encaja: ahora hay huesos de verdad. La 1 es su continuación directa.

## Fases

### 1 · Peso
- Módulo nuevo `src/engine/ronin-motor.js` (`SRMOTOR`): lógica pura, con rumbo, velocidad, giro del cuerpo e inclinación. `updateLocomotion` lo llama y conserva sus casos especiales (hielo, arco, cargas, aire).
- **Giro con muelle** sin rebote, a 120 Hz y con tope de 420°/s. Rapidez 14 corriendo y 28 casi parado (con 18, el primer paso salía tarde). Casi parado el tope es 630°/s, como hoy. La velocidad de giro sube con límite: sin él, un giro grande arrancaba tan de golpe como antes.

| Giro corriendo (hasta el 90 %) | Hoy | Con muelle |
|---|---|---|
| 30° | 0,15 s | 0,28 s |
| 60° | 0,28 s | 0,28 s |
| 90° | 0,35 s | 0,27 s |
| 120° | 0,35 s | 0,30 s |

  Los giros grandes salen antes y las correcciones pequeñas, más redondas y 0,13 s más lentas. Es el precio del peso. **Lo decide Daniel jugando:** `?peso=0` deja el giro de hoy para comparar. Si molesta al esquivar, el muelle se queda solo en el cuerpo y la trayectoria sigue como hoy.
- **Cuerpo:** inclinación en curva y al acelerar con muelle (topes 15° y 10°). El pecho se adelanta al giro (tope 34°) y la cabeza un poco más. Con un ataque, una carga o apuntando, esta capa se apaga en 0,08 s y vuelve la inclinación de siempre. Disparando el arco, el giro es el de siempre.
- **Pies en curva:** el pie apoyado se agarra donde pisó (`grip` en `SRPIK.feet`).
- Se conservan 0,45 s para llegar al 90 % de la carrera y 0,38 s para parar.

### 2 · Animaciones
| Uso | Animación | Tramo → duración | Origen |
|---|---|---|---|
| Arranque | `Idle To Sprint` | 0,25–0,54 s → 0,18 s | Mixamo, nueva |
| Frenada | `Standing Run Forward Stop` | la de hoy | ya está; se añade el espejo |
| Media vuelta | frenada + arranque, con el giro repartido | 0,30 s | ya está + la nueva |
| Salida del dash | `Crouched To Sprinting` | la de hoy | ya está; se añade el espejo |

- **A medida, con fórmulas:** inclinación, torsión, mirada y giro parado. Ahí el estilo es nuestro y Mixamo queda blando.
- **No se traen:** `Run To Stop` (repite la frenada), giros parados de Mixamo (lentos), ni los que ya descartó el análisis (agachado, caídas, patadas).
- **Tampoco los generados** (`Turn_Run_90`, `Turn_Run_180`, `Land_Run`, `Start_*`): los hizo MotionBricks y no se ha encontrado su licencia. No se publican sin aclararla. Por eso la media vuelta se compone con dos de Mixamo.
- Tramos y duraciones son de partida; se afinan mirando láminas de fotogramas.

### 3 · Transiciones
- `SRANIM.ONE` gana `arranque` y `vuelta`.
- **Espejo según el pie:** si el que apoya es el otro, se usa la animación en espejo (`SRRIG.mirror`, que ya existe).
- **Corte temprano:** cambiar de idea con el joystick, atacar, saltar o hacer dash la corta con un fundido de 0,08 a 0,16 s (dash, 0,03 como hoy).
- **La vuelta** sustituye al derrape con el mismo disparo (más de 132° y 3,8 m/s) y la misma duración, 0,30 s. El arco sigue sin ella.
- El arranque solo sale desde casi parado, para que no se repita con toques cortos.
- **Editor:** dos huecos nuevos, «Arranque» y «Media vuelta», como los de dash y frenazo. Si Daniel los llena, mandan los suyos.

### 4 · Unirlo al combate
- Al acabar un golpe sin soltar el joystick, las piernas vuelven a la carrera con el pie que toca.
- El tronco vuelve con el mismo muelle, sin salto entre ataque y carrera.
- Repaso con las 12 armas: pesadas (kanabō, ōdachi) más inclinación y vuelta más ancha; ligeras, más secas. Solo dibujo.
- **No se tocan los ataques.** Los exagerados son r2-6 y ya van por su lado.

## Cómo se comprueba
- [x] `tests/unit/ronin-motor.test.js`: tiempos de la tabla ±0,03 s, sin pasarse del rumbo, mismo resultado a 30, 60 y 120 Hz, y arranque y frenada como hoy.
- [ ] `ronin-anim.test.js` ampliada: pie apoyado por debajo de los topes de hoy, también al arrancar y dar la vuelta; sin tirones; espejo correcto con los dos pies.
- [ ] Rodillas delante y codos atrás en cada fotograma de lo nuevo. La prueba debe fallar si se invierte uno a propósito.
- [ ] Atacar, saltar y hacer dash en mitad de cada transición responde en el mismo fotograma que hoy.
- [ ] `verify-ronin`, `verify-vault`, `verify-ronin-golpe` y las `verify-editor-*` siguen pasando.
- [ ] Coste: menos de 0,1 ms más por fotograma en este PC.
- [ ] Daniel lo prueba en su Android al acabar las fases 1 y 3.

## Entrega
Rama `r2-animaciones`. Cada fase pasa a `dev` cuando sus pruebas pasan. A `main`, solo si Daniel lo aprueba.

## Decidido por Claude, se puede corregir
- `?peso=0` es provisional: se quita cuando Daniel elija.
- La Mesa AR recibe lo mismo, sin trabajo aparte.
- Los números del muelle quedan juntos en una tabla del módulo.
