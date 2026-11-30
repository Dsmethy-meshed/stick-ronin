---
estado: hecho, falta probar en el móvil
fecha: 2026-11-30
---

# Cartas, fusiones, martillos, onis, árbol y prestigio

## Intención
Daniel: a partir de la oleada 15-20 solo salen bendiciones que reemplazan y ya no se mejora. Quiere reemplazos mucho más raros, más fusiones que dejen un hueco libre, más martillos (en la oleada 4), onis progresivos tras la 15, sin campeones con el jefe, y un árbol entre partidas pagado con oro, con niveles y mapa de prestigio.

## Hecho
- [x] Cartas. **Prueba** (400 partidas simuladas por forma de elegir, `cards.js`, jugando «listo»): cartas que reemplazan 76 % → 1 % (oleadas 16-20) y 84 % → 2 % (21-30); tandas solo de reemplazos 39 % y 55 % → 0 %. Con todo al máximo siguen saliendo 3 cartas.
- [x] 28 fusiones × 5 ranuras: 140 de 140 hacen más daño que la mejor de sus dos bendiciones sola. Unir, liberar la ranura, dos fusiones a la vez, nunca reemplazables.
- [x] 48 martillos (24 nuevos): los 24 nuevos con efecto medido con y sin martillo. `kusariuzu` (antiguo) no tenía código: ahora sí. Otros 9 antiguos dependen de situaciones que esta prueba no provoca (armadura, girar, agarrar…) y no se volvieron a medir.
- [x] Martillo en 4, 9, 14 y 19 (recorridas las oleadas 3-20).
- [x] Campeones: 0 de 660 en oleadas 5 y 10.
- [x] Onis: 0 en la 15, 15 en la 16, 8 en la 20 (ninguno con el jefe vivo), 20 en la 26; 6 vivos como mucho; la oleada termina.
- [x] Oro, árbol, prestigio: 45 de 45 pruebas con toques reales (sin duplicar al continuar, compra, topes, bloqueos, vida ×1,8, campeones 4,8 → 16,7 %, oro ×2, segunda vida).
- [x] Rendimiento (PC, CPU ×4, ~100 vivos): 59 y 48 fps sin onis, 51 y 59 con 6 onis. El ruido es mayor que la diferencia.

## Tienda sin tope y venta automática (30 nov 2026)
- [x] Tienda sin límite por visita ni por partida; 1-3 unidades por objeto y cada una más cara (`SHOP.up` 0,35).
- [x] Botón de recogida con 3 modos (Manual, Auto-venta, Auto-forja), recordado entre partidas. Sustituye a la venta automática por tener una legendaria. Reglas finales de Daniel: auto-venta vende todo; auto-forja fusiona las iguales y funde el resto; manual fusiona y pregunta. El arma soltada sigue igual, con su afilado; lo que Daniel no quiere es que se traspase a otra (por error mío se lo quité durante unas horas, corregido el 30 nov) y, por petición suya, durante la oleada en que se suelta abre siempre el menú.
- [x] Sin acero con las dos armas legendarias; sin «Templar» en un arma legendaria.
- Prueba: `shop.js`, con toques reales y pisando las armas.

## Menas que no se veían (30 nov 2026)
- Causa: roca negra y pequeña (igual que zombis y edificios en tinta), sin luz ni marca, a 4-12 m; el 13 % en tejados (333 de 2499); el aviso salía cortado.
- [x] Siempre en el suelo (0 de 2504 en alto en 1000 oleadas), color de su piedra, columna de luz, marca ⛏ en el borde. Prueba: `mena2.js` (captura) y `audit2.js` (se rompen y sueltan piedra).
- [ ] Verlo en el móvil de Daniel.

## Decidido por mí (por confirmar con Daniel)
- «Pasada la 15» = desde la 16. En las de jefe, 8 onis en vez de 15-20.
- Martillo también en 9, 14 y 19. Costes del árbol y mapa de prestigio en el nivel 3: estimados, sin partidas reales.

## Pendiente
- [ ] Probar en el móvil y ajustar el ritmo del oro.
- [ ] Ranking: las partidas de prestigio no se distinguen.

## Siguiente
- Probar en el móvil en `dev` y ajustar con lo que diga Daniel.
