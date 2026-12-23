
## 2026-11-28 · editor-navegacion
- Barra de navegación común en un archivo compartido (`tools-nav.js`), no un menú «☰ Herramientas» (Daniel no quiere menús escondidos).
- Vistas solo con el gizmo de ejes (centro = vista libre); Mover/Rotar y deshacer/rehacer en una isla fija abajo a la izquierda.
- Aclaración de Daniel: un solo menú desplegable («⋯ Más») para lo poco usado; lo frecuente, siempre visible.

## 2026-12-10 · ronin-foot-ik (plan, pendiente de aprobar)
- El IK del rōnin actúa sobre la pose objetivo (al final de `targetPose`), no después de los muelles: `P.J` es estado y dibujo a la vez, y corregir después haría temblar. Pies clavados y manos en el borde se saltan el muelle, como `snapHands`.
- La lógica va en un módulo puro nuevo `src/engine/player-ik.js` (`SRPIK`) para poder probarla con Vitest; usa el `solveTwoBoneIK` de `procedural-locomotion.js`.
- `finishPose` no se toca: rodillas y codos entran por `ext`, que se vuelve a resolver con largos fijos (`ik3`).
- La bajada fija de la pelvis por `P.land` pasa a un muelle de aterrizaje proporcional a la velocidad de caída; `P.land` sigue para polvo, sonido y temblor.

## 2026-12-13 · mesa-ar-inmersion (plan, pendiente de aprobar)
- En AR, qué se dibuja depende de la ventana del tablero y nunca de hacia dónde mira la cabeza: el descarte por mirada es la causa del popping y sobre una mesa ahorra poco.
- Popping y «al alejar el zoom desaparece el escenario» son el mismo fallo (plano cercano de la cámara unión de three r172): a 1/110 se borrarían 299 de 306 piezas.
- El borde se hace en dos pasos, humo y después piezas, midiendo fps en el Quest antes.

## 2026-12-13 · mesa-ar: altura, hueco y giro
- Al girar, la zona dibujada se queda quieta en la mesa y gira el mapa dentro: con giro continuo, mover el rectángulo lo sacaría de la mesa.
- El hueco hacia el rōnin reutiliza el sombreador del borde y viaja en tres planos de recorte más, así funciona en los dos ojos sin tocar los materiales.
- La altura se guarda junto a la de la superficie: lo que subes en la cama no se aplica a la mesa.

## 2026-12-23 · pantalla del editor (r1-5)
- Daniel aprobó el boceto: «Sí, constrúyelo». El muñeco manda; cuatro botones a la izquierda y un único desplegable, «Más».
- El panel empieza cerrado. Tocar la misma pestaña lo cierra y devuelve a mover puntos.
- La cámara se adapta a cada pantalla en vez de mover los botones: así ningún tamaño tapa los pies.
