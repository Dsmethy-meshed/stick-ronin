---
estado: hecho, falta la primera subida real de Daniel
fecha: 2026-11-29
---

# Editor desde el menú de dev y exportar a GitHub

- [x] Botón grande «🎬 Editor de animaciones» bajo el título (no sale en la web oficial). Se entendió «que me mande al editor» como un acceso directo en el menú, no como que el enlace de dev abra el editor en vez del juego.
- [x] Exportar sin claves: archivo + página de subida de GitHub. Decisión: no guardar tokens en el navegador (raw.githack.com comparte el almacenamiento entre páginas de todo el mundo).
- [x] Juego y editor leen lo subido. **Prueba:** 26 comprobaciones con varios móviles emulados y un GitHub simulado: exporta solo lo cambiado, llega al juego y al editor de otro móvil y se usa al atacar, no pisa ediciones sin subir, sin red o con la API saturada usa lo último leído, descarta archivos maliciosos, borrar una subida la deshace.
- [ ] La subida en la página de GitHub no se puede probar sin la cuenta de Daniel.
