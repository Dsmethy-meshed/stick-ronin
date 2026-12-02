---
estado: hecho, falta probar en el móvil
fecha: 2026-11-29
---

# Fusiones de kami 合体

## Intención
Daniel: que las bendiciones se mezclen y haya builds únicas que se desbloquean (viento + rayo = tormenta). Diseño: `planes/armas-y-fusiones.md` 6.2.

## Hecho
- [x] 8 fusiones × 5 ranuras. **Prueba:** 40 de 40 hacen más daño con la fusión que sin ella con las mismas ranuras (`FUSN`); sin errores.
- [x] Dormida si falta un kami. **Prueba:** 0 fusiones activas y 0 zonas; el daño varía lo mismo que entre dos partidas iguales sin fusión.
- [x] Carta dorada, rótulo, guardado en la partida y libro. **Prueba:** toque real en la carta; `stickronin_fus` y la partida guardada la contienen.
- [x] Alcanzable. **Prueba** (1500 partidas simuladas de cartas): buscándola, 21-24 % hacia la oleada 5, 83 % hacia la 10, 97 % hacia la 15; eligiendo al azar, 3, 27 y 50 %. No cuenta muertes ni tienda.
- [x] Coste. **Prueba** (PC, 50 zombis, mediana de 6): 1,13 → 1,30 ms de CPU por fotograma; solo el estado de rayo ya sube a 1,21. La GPU no se midió.

## Pendiente
- [ ] Probar en el móvil. El especial es lo más fuerte: hace de ×2,4 a ×6 (y hasta ×19 en Nueve colas, que partía de casi 0).
- [ ] Hoja de equilibrio. Reacciones automáticas (6.1 del plan), sin hacer.

> 30 nov 2026: ahora son 28 y unen dos ranuras en una. Ver `progreso-y-prestigio.md`.
