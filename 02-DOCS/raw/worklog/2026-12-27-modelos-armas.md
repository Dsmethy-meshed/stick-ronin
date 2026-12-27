# 27 dic 2026 · Modelos nuevos de todas las armas

- El material metálico sale casi negro en este juego: no hay reflejos que lo iluminen. El filo claro solo se ve con el mate de siempre.
- Pedir una pieza por su posición (`children[3]`) se rompe al cambiar el modelo: pasó con la cuerda del arco en el editor. Pedirla por su nombre.
- La rareza ensancha la hoja. En hoces y fusil hay que frenarlo.
- Al copiar un modelo, `clone` convierte `userData` en texto. Lo que apunta a mallas o materiales va en propiedades no enumerables.
- `verify-editor-pantalla` a la vez que `verify-ciudad` falla por tiempo (un toque tarda más de 2 s). A solas pasa.
