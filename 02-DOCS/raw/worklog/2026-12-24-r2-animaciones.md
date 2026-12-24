# 24 dic 2026 · R2, animaciones con vida (r2-1 y r2-5)

- El plan decía «5 cm de diferencia con el salto». Con el esqueleto de Mixamo es 0: misma postura.
- En la otra carpeta de Daniel (99 animaciones) no hay ninguna de recibir golpes: se calcula.
- Primer fallo de la prueba: también golpeaba al rōnin en el salto de comparación.
- Los puntos de `ZMP.sol.pos` están en ejes del cuerpo (su izquierda en +x), no del mundo.
- Si te daban en pleno salto, la postura se cortaba: `P.jumping` sigue encendido en el aire. Ahora solo la corta un salto nuevo.
- Estela: con más puntos, el pincel salía a motitas porque su dibujo avanzaba uno por punto. Solo se vio en las capturas, no en la prueba.
- Los ataques automáticos (sin animación de editor) conservan su dibujo de pincel de siempre.
