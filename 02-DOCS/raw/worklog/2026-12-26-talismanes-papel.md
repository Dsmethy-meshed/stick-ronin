---
type: worklog
title: Talismanes de papel según el dios y la rareza
timestamp: 2026-12-27T00:30:00+01:00
---
# 26 dic 2026 · Talismanes de papel

- Tres talismanes van al mismo enemigo: dibujados en su sitio real se amontonan. Se separan solo en el dibujo.
- El borde de rareza se veía bien de cerca y en el móvil se comía la figura: el pez raro salía azul. El ancho depende ahora de lo grande que se vea.
- La estela empezaba cortada en recto. Ahora empieza y acaba en punta.
- Comparar el azar total de dos partidas iguales no sirve: cambia solo de una vez a otra. Hay que contar las llamadas dentro de las funciones de dibujo.
- Una prueba con miles de `expect` tarda más de 5 s con el equipo cargado. Se comprueba la lista entera de una vez.
- La primera medida perdía fluidez: con 3 figuras se mandaba a la tarjeta gráfica la lista entera (500 KB por fotograma). Hay que mandar solo lo que se ve (`addUpdateRange`), y ahora lo vigila una prueba.
