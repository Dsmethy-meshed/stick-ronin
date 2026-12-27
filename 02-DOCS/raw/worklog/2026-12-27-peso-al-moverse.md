---
type: worklog
title: Peso al moverse (fase 1)
timestamp: 2026-12-27T23:30:00+01:00
---
# 27 dic 2026 · Peso al moverse

- Un muelle sin rebote no basta para que el giro arranque suave: en 90° daba 223°/s en el primer fotograma, más que el código de antes (198). Hace falta limitar la aceleración.
- Girar más deprisa arrastraba el pie apoyado, porque por encima de 4 m/s `SRPIK` solo fija la altura. Agarrarlo solo durante la curva lo hacía saltar al acabar: el agarre tiene que durar toda la pisada.
- La primera medida del patinaje daba números distintos en cada pasada (5,5 y 6,3 m): la ruta chocaba con casas y la cámara empezaba girada. Con azar, cámara y suelo fijos, dos pasadas salen idénticas.
- Nada del movimiento puede depender de `P.bw` (la postura del arco): es solo dibujo. `verify-arco` lo comprueba con el recorrido de las flechas.
- `?peso=0` contra el `dev` anterior: idéntico byte a byte (22 huesos y posición, 920 fotogramas con kanabō, katana y ōdachi). Ojo al repetirlo: solo coincide si el reloj `time` arranca igual; el propio `dev` varía consigo mismo si no.
