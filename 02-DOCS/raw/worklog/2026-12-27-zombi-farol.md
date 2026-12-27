---
type: worklog
title: El zombi atascado en el farol
timestamp: 2026-12-27T14:10:00+01:00
---
# 27 dic 2026 · El zombi atascado en el farol

- Fallaba 1 de cada 10 veces porque dependía del tamaño del zombi, que es al azar. Fijar el azar y repetir el mismo recorrido 200 veces dio 3 atascos y enseñó la causa.
- El camino iba justo de frente contra la esquina, así que la regla «apártate hacia el lado del camino» no tenía lado. En marcha se libraba; parado, no.
- No se subió la holgura del buscador (`NAV_PAD`): podría cerrar pasos estrechos en todos los mapas. No se ha probado.
- Medir por recorridos no enseñaba nada (0 de 2.000). Colocar al zombi en cada esquina sí: 14 atascos de 4.064.
- En la fragua el medidor daba 44 atascados: estaban muertos en la escoria. Al medir, contar solo vivos.
- En partida lo tapaba `wStuck`, que los recoloca a los 7 s (4 s al final de la oleada).
