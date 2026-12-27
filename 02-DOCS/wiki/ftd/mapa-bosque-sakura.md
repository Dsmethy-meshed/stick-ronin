---
estado: prueba jugable en dev, pendiente de que Daniel la valore
fecha: 2026-11-30
---

# Mapa «Bosque de sakura», voladores con gancho y oleada 20

> **Sustituido el 27 dic 2026** por las [Islas de los cerezos](mapa-islas-cerezos.md). El bosque ya no está en el juego. Los voladores, el gancho y la oleada 20 siguen igual.

## Intención
Daniel: en la oleada 20 dos jefes a la vez y superarla desbloquea el mapa de prestigio. Mapa nuevo, algo más grande y vertical, con sakuras gigantes que sueltan pétalos. Muchos enemigos voladores, a los que se lanza el gancho y te llevan volando hasta que los matas. Pide una prueba. Imagen de referencia: islas flotantes sobre nubes, árboles retorcidos con raíces y musgo, farolillos, torii y cielo violeta.

## Hecho
- [x] Oleada 20 (y cada 20): Ō-oni y Karura a la vez, a 26 m uno del otro. La oleada no acaba hasta vencer a los dos; entonces se guarda `META.p20`. **Prueba:** 5, 10, 15 y 25 un jefe; 20 y 40 dos; 60 s con los dos en cada mapa sin errores.
- [x] Mapa 1: 56×56 m (azoteas 39×39), hasta 17 m. 10 sakuras gigantes con ramas a 4, 8 y 12 m, 4 puentes de raíces, 11 islotes alcanzables, torii, rocas, farolillos, mar de nubes, cascadas y 900 pétalos en la GPU. **Prueba:** el gancho sube en 65 de 71 puntos muestreados (3-12 m).
- [x] Colisiones por zonas (`near`). **Prueba:** mismas respuestas que repasando todas las cajas en 720.000 consultas (0 distintas en los dos mapas); movimientos: 0 de 40.000 en azoteas y 19 de 40.000 en el bosque, con cuerpos colocados al azar dentro de cajas.
- [x] Lo que tapa al jugador se transparenta por piezas (`FADE`) y las copas se agujerean.
- [x] Gancho a tengu, cuervos (karasu) e ittan-momen en los dos mapas: te cuelgas, vuelan esquivando, atacar, saltar para soltarte, gancho para pasar a otro, encadenar (空) cura y baja el especial. **Prueba:** `forest.js` 35 de 35, tres veces seguidas.
- [x] Bandadas en el bosque (`FLY_.n`): 5 en la oleada 1, 12 en la 6, hasta 26; zombis ×0,6.
- [x] Rendimiento (PC, CPU ×4, 66 enemigos, medianas): paso 2,5 ms en azoteas y 2,4 en el bosque; dibujo 2,2 y 2,5 ms; 60 y 58 fps. El ruido es parecido a la diferencia. **La GPU del móvil no se ha medido** (≈180.000 triángulos frente a menos en azoteas).
- [x] Fallo antiguo corregido: si te mataba el agarre del Ō-oni o una caída de jefe, `hurtPlayer` daba error y no morías.

## Más caminos y copas pisables (30 nov 2026, petición de Daniel)
- [x] Raíz en espiral en cada sakura gigante: suelo → 4,2 → 8 → 12 m → copa. **Prueba** (`walk.js`, andando con pasos reales): 10 de 10 del suelo a la copa, en unos 8 s.
- [x] Copas pisables a 19-21 m, unidas por 14 puentes; a 8 m, un anillo por árbol y 10 puentes. **Prueba:** 24 de 24 cruzados andando.
- [x] Los caminos (`b.st`) se suben andando, también los enemigos (`moveBody`); sin puntos de gancho en los escalones (`b.nh`). La espiral elige sola el lado que no choca con los puentes.
- [x] Los zombis aparecen también a tu altura, para que arriba no estés a salvo.
- Rendimiento (PC, CPU ×4, 66 enemigos, medianas de 4): 1.297 cajas con rejilla de 2 m; paso 2,1 ms en azoteas y 3,1 en el bosque; dibujo 2,2 y 4,1 ms; 59 y 60 fps. Colisiones por zonas: 0 diferencias en 720.000 consultas y en 80.000 movimientos de cuerpos que no empiezan dentro de una caja. ≈263.000 triángulos. La GPU del móvil sigue sin medir.

## Zombis más rápidos que trepan detrás de ti (30 nov 2026)
- [x] Velocidad ×1,85 (minis ×1,35): media 2,1 → 3,9 m/s; solo en el bosque.
- [x] Van al árbol, islote o pilar que les acerca a ti, trepan rodeando ramas, se lanzan al llegar a tu altura y no se caen solos de los puentes (`forZ`, `forPick`, `forLeap`, `forEdge`, números en `FORZ`). Lianas en los islotes.
- [x] **Prueba** (`chase.js`, 12 zombis, 25 s, tú quieto en 13 sitios): llegan 32 de 156 antes y 124 de 156 después. Huyendo por la espiral hasta otra copa: 0 de 10 arriba antes, 9 de 10 después.
- [ ] Lo más flojo: puente a 8 m (5 de 12) y rama a 12 m (7 de 12).
- [x] Primero se apilaban en torres de hasta 54 m: ya no trepan unos sobre otros por encima de ti.

## Desbloqueo y dificultad (30 nov 2026)
- [x] Se abre al superar la oleada 20. En `dev` sigue abierto para probarlo. **Prueba:** `hard.js`, simulando la web oficial.
- [x] Enemigos mucho más difíciles (`FORH`). **Prueba:** `hard.js` 39 de 39. Zombi oleada 1/5/10/15: 6/21/52/106 en azoteas y 16/55/136/275 aquí. Campeones en la oleada 1: 2 % → 15 %.
- [ ] Números elegidos por mí: sin jugar partidas reales.

## Tinta japonesa y menús (30 nov 2026)
- [x] Menús: los zombis se movían en los 12 menús probados (2,4-11,5 m en 2,5 s). Ahora 0 m en los 12, sin salto de tiempo al reanudar. **Prueba:** `freeze.js` 15 de 15 (antes 3 de 15).
- [x] Estilo tinta en el bosque (`sumi`). **Prueba:** capturas y GPU (RTX 3060, 1071×2379 px, mediana de 5): bosque sin tinta 0,50 ms, con tinta 0,51, calidad 2 0,65, calidad 0 0,33; azoteas 0,43. Una GPU de móvil es mucho más lenta: sin medir.
- [ ] El paso de lógica del bosque cuesta cerca del doble que en azoteas (4,4 frente a 2,1 ms con la CPU ×4): optimizar si va lento en el móvil.

## Decidido por mí
- Es una isla flotante sin caída al vacío (el borde frena). Colores propios, distintos del blanco-negro-rojo.
- El prestigio se desbloquea solo con la oleada 20; antes era con nivel 3.

## Pendiente
- [ ] Probar en el móvil de Daniel (fps y si se ve bien al volar).
- [ ] Jefe propio. Vacío entre islas. Sonido.
- [ ] Cuervos e ittan sin modelo 3D (zona de la sesión de modelados).

## Siguiente
- Que Daniel lo pruebe con «🌸 Probar el bosque». Después, los estilos de Kama y Ofuda.

## Desbloqueo solo desde las azoteas (1 dic 2026, petición de Daniel)
- [x] Quitado el atajo de las versiones de pruebas (bosque siempre abierto y botón «🌸 Probar el bosque»). Bosque y prestigio piden superar la oleada 20 en las azoteas; el dojo sigue dejando mirar el bosque. **Prueba:** `forest.js` 40 de 40 (con candado sin superarla; la 20 del bosque y la 19 de azoteas no abren; la 20 de azoteas sí), `hard.js` 39 de 39.
