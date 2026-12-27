# Sonidos del juego

- **Biblioteca:** 6.718 grabaciones CC0 de FSD50K, fuera del repo, en `F:\sfx-biblioteca\library` (unos 4,3 GB). Otra ruta: variable `SFX_SKILL_LIBRARY`.
  Para bajarla otra vez (2,9 GB): `python .claude/skills/sound-effects/scripts/sfx.py samples --library RUTA --download-fsd50k CARPETA`.
- `grabaciones.py`: busca una grabación, su arranque y su nota.
- `prueba_estilos.py`: los 6 sonidos de prueba en 3 estilos (A seco y natural, B tinta y madera, C arcade con pegada).
- `pagina.py` + `pagina.html`: la página para escucharlos junto a los de hoy.

Pasos, desde la raíz del repo:

1. `python tools/audio/prueba_estilos.py CARPETA/proyecto.json`
2. `python .claude/skills/sound-effects/scripts/sfx.py render CARPETA/proyecto.json --output CARPETA/r1 --samples F:\sfx-biblioteca\library`
3. `python tools/audio/pagina.py CARPETA/r1 CARPETA/pagina.html`

El agente mide volumen y brillo, pero no oye: si suena bien lo decide Daniel.

## Los sonidos del juego

- `juego.py`: la receta de los 157 sonidos del juego (voces, pisadas y golpes).
- `exportar.py`: los pasa a `audio/sfx/*.mp3` y compara su volumen con los cortes de espada.
- `sucesos.py`: dice en qué segundo está cada paso o gruñido dentro de una grabación.

1. `python tools/audio/juego.py CARPETA/juego.json`
2. `python .claude/skills/sound-effects/scripts/sfx.py render CARPETA/juego.json --output CARPETA/r1 --no-page --samples F:\sfx-biblioteca\library` (la carpeta tiene que ser nueva)
3. `python tools/audio/exportar.py CARPETA/r1/master`
4. Subir `SFX_VER` en `src/engine/sfx.js` y el `?v=` en `index.html` y `editor.html`.
