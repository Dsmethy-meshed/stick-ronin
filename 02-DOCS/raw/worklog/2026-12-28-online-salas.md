# 2026-12-28 · Online y salas

- **Qué:** las salas conectan con datos móviles, 1 contra 1 y todos contra todos en cinco mapas, Asedio con mapa, dificultad y 1-4 jugadores, y milisegundos en la sala.
- **Por qué:** lo pidió Daniel. Los relevos gratuitos de PeerJS ya no existen y el dibujo fallaba en cada partida entre jugadores.
- **Archivos:** `index.html`, `src/engine/net-link.js`, `src/engine/sala.js`, `scripts/build-engine.mjs`, `tests/unit/net-link.test.js`, `tests/unit/sala.test.js`, `tests/e2e/verify-salas.mjs`, `tests/e2e/verify-asedio.mjs`.
- **Resultado:** en `dev` (e9c84c8 y bc46f61). 701 pruebas unitarias, `verify-all`, `verify-salas` y `verify-asedio` pasan. Sin probar con dos móviles de verdad.
- **Después:** Asedio entre amigos y un camino por jugador para los enemigos. 706 pruebas unitarias, `verify-asedio-amigos` en los cinco mapas y `verify-asedio-partida` con tres móviles, también por el relevo público.
- **Después (tarde):** en cada móvil se ven los ataques, efectos y bajas del compañero, que sale con el modelo del rōnin. El relevo confirma y repite los mensajes importantes; reserva nueva. Prueba nueva: `verify-companero.mjs`.
- **Después (noche):** primera prueba de Daniel con un amigo, injugable como invitado. Enemigos con la hora del anfitrión, golpes del invitado al instante y transformaciones a la vista. Prueba nueva: `verify-red-mala.mjs`, que el código anterior suspende.
- **29 dic:** «Jugar cerca», canal directo en la misma wifi con permiso de micrófono (no se graba). Prueba nueva: `verify-cerca.mjs`.
- **Siguiente:** repetirlo con dos móviles de verdad.
