# 27 dic 2026 · Modelos nuevos de todas las armas

- El material metálico sale casi negro en este juego: no hay reflejos que lo iluminen. El filo claro solo se ve con el mate de siempre.
- Pedir una pieza por su posición (`children[3]`) se rompe al cambiar el modelo: pasó con la cuerda del arco en el editor. Pedirla por su nombre.
- La rareza ensancha la hoja. En hoces y fusil hay que frenarlo.
- Al copiar un modelo, `clone` convierte `userData` en texto. Lo que apunta a mallas o materiales va en propiedades no enumerables.
- `verify-editor-pantalla` a la vez que `verify-ciudad` falla por tiempo (un toque tarda más de 2 s). A solas pasa.
- El filtro de tinta apaga cualquier color que no sea rojo. Un color que informa (la rareza) tiene que ir en los `fx` de `SUMIE`.
- Una captura hecha con `renderer.render` no enseña el filtro: para juzgar el color hay que pintar con `SUMIE.render`.
- Un poste cortado por encima del arma parece de otra: desde la cámara alta se ve más atrás. Un haz que nace en el suelo se entiende.
- Lo que se ve pequeño y de lejos no necesita modelo: la silueta se reconoce mejor y pesa mucho menos. Las hojas finas hay que ensancharlas.
- La noche de niebla viene encendida en `dev`: lo que lleva color propio se mira de día, de noche y en calidad baja, que no tiene borde de tinta.
- Un material transparente y de dos caras se dibuja dos veces y se rehace en cada fotograma. Si lo que se pinta mira siempre a la cámara, una cara.
- Para medir algo pequeño, encenderlo y apagarlo por turnos en la misma partida: entre dos arranques la medida baila más que el efecto.
