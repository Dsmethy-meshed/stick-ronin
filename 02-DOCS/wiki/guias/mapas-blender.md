---
type: guide
title: Editar mapas en Blender
description: Instalar el addon, recorrer el mapa con el personaje, tocarlo y probarlo en el juego.
tags: [mapas, blender]
timestamp: 2026-12-01T00:00:00Z
---
# Editar mapas en Blender

> **Retirado el 27 dic 2026.** Editaba el bosque de sakura, que ya no está en el juego. El addon y `mapas/bosque.json` se conservan por si se rehace para otro mapa.

## Instalar (una vez)
1. Descarga `stickronin_mapas.py` (botón de descarga, arriba a la derecha): https://github.com/Dsmethy-meshed/stick-ronin/blob/dev/tools/blender/stickronin_mapas.py
2. Blender → Editar → Preferencias → Complementos → flecha de arriba a la derecha → **Instalar desde disco** → ese archivo.
3. Preferencias → Sistema → marca **Permitir acceso en línea** (para traer el bosque y el juego de internet).
4. En la vista 3D pulsa **N** → pestaña **Stick Rōnin** → **Mapas**.

Sirve en Blender 4.2 o más nuevo.

## Uso
1. **Traer el bosque del juego.**
2. **Recorrer el mapa:** WASD mover, ratón mirar, Espacio saltar, Mayús esquivar, E gancho (bola rosa), rueda acercar, R inicio, Esc salir. Al salir, el cursor 3D se queda donde estabas.
3. **Mover, girar o escalar** una pieza: elígela y usa G, R o S. Sus colisiones y adornos van con ella. Si elegiste una flor o una caja, pulsa **Elegir la pieza entera**.
4. **Copiar o borrar:** con los botones del panel (Mayús+D solo copiaría la malla, sin colisión).
5. **Algo tuyo:** modélalo, ponle color (material o color de vértice, sin texturas) y **Convertir en pieza**.
6. **Probar en el juego:** abre el navegador en el dojo con tu mapa.
7. **Guardar .json:** para mandármelo o volver a abrirlo. Guarda también tu `.blend`.

## Colisión (lo que se pisa y lo que bloquea)
- Botón **Colisiones**: verde = camino (se sube andando, escalones de hasta 62 cm); rojo = muro.
- **+ Muro / + Camino** añade una caja a la pieza; se mueve y escala como cualquier objeto.
- **Colisión desde la malla**: para rampas, curvas y terreno. No vale para pasar por debajo.
- Las cajas giradas o inclinadas se parten solas en cajitas rectas al exportar.
- **Con / Sin gancho** decide si el borde admite gancho. **Que trepen los zombis** pone una columna por la que suben.
- **Comprobar** avisa de piezas que se atraviesan, demasiado pesadas o fuera del borde.

## Límites
- El paseo imita andar, saltar, esquivar, escalones y gancho. No hay pared, armas ni enemigos: eso, en «Probar en el juego».
- El suelo de hierba, el cielo, las nubes y los pétalos no se editan. El tamaño del mapa es fijo.
- El juego dibuja flores y farolillos a su manera; en Blender son muñecos sencillos.
- Todavía no hay forma de que los jugadores elijan tu mapa: se guarda el `.json` y se integra aparte.
