---
estado: prueba jugable en dev, pendiente de que Daniel la valore
fecha: 2026-11-30
---

# Mapa «Bosque de sakura», voladores con gancho y oleada 20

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

## Decidido por mí
- Es una isla flotante sin caída al vacío (el borde frena). Solo en pruebas (`MAPTEST`), no en github.io. Colores propios, distintos del blanco-negro-rojo.
- El prestigio se desbloquea solo con la oleada 20; antes era con nivel 3.

## Pendiente
- [ ] Probar en el móvil de Daniel (fps y si se ve bien al volar).
- [ ] Cómo se desbloquea el mapa. Jefe propio. Vacío entre islas. Sonido.
- [ ] Cuervos e ittan sin modelo 3D (zona de la sesión de modelados).

## Siguiente
- Que Daniel lo pruebe con «🌸 Probar el bosque». Después, los estilos de Kama y Ofuda.
