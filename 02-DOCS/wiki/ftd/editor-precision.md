---
estado: hecho, falta probar en el móvil de Daniel
fecha: 2026-11-29
---

# Editor: precisión, deshacer a mano y pantalla completa

Pedido por Daniel con una captura del móvil.

- [x] Juego: pantalla completa al primer toque, vuelve sola en el móvil, interruptor «⛶ Pantalla completa» en la armería (1 dic 2026, petición de Daniel). **Prueba:** `full.js` 13 de 13. Sin probar en el móvil.
- [x] Pantalla completa por defecto (el navegador exige un toque: entra al primero) y «Jugar» también.
- [x] Deshacer/rehacer junto a añadir/quitar clave. Cubre A3 de `sdd/specs/editor-navegacion.md` (esa propuesta sigue sin aprobar y no se ha tocado lo demás).
- [x] Números escribibles, botones − y +, barra más precisa, en todos los controles.
- [x] La duración estira también los efectos.
- **Prueba:** 34 comprobaciones con toques emulados (412×760 y 915×412) sin errores; fila sin solapes en 412, 360, 915 y 740 de ancho; deslizar el panel sobre barra, número y botones lo desplaza sin cambiar valores (en la versión anterior, deslizar sobre la barra cambiaba el valor).
- [ ] Sin probar en un teléfono real.
