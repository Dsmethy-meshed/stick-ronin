# 2026-12-13 · Mesa AR: zona dibujada, sin popping y borde con humo

- **Qué:** escaneo de la sala, zona de juego dibujada, juego desde cualquier lado, topes de zoom, fin del popping, borde en piezas con humo.
- **Por qué:** Daniel lo probó en el Quest 3: al alejarse desaparecía el escenario y al girar la cabeza los objetos aparecían y desaparecían.
- **Archivos:** `src/engine/xr-table.js`, `index.html`, `tests/unit/xr-zone.test.js`, `tests/unit/xr-table.test.js`, `tests/e2e/verify-xr.mjs`.
- **Resultado:** pruebas en verde en el emulador. Las llamadas de dibujo con el zoom lejos bajan de ~658 a 182.
- **Aprendido:** el popping y el mapa que desaparecía eran el mismo fallo (cámara unión de three r172).
- **Siguiente:** medir los fps en el Quest con `?ardebug=1`, sobre todo en el bosque.
