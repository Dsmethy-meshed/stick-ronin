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

Si suena bien lo decide Daniel.

## Los sonidos del juego

- `receta.txt`: qué grabaciones lleva cada sonido. Es lo único que hay que tocar para cambiar uno.
- `mezcla.py`: corta, mezcla e iguala el volumen. Explica cómo se escribe una toma.
- `juego.py`: hace todos los sonidos con la receta y rehace los créditos.
- `exportar.py`: los pasa a `audio/sfx/*.mp3`.

1. `python tools/audio/juego.py CARPETA`
2. `python tools/audio/exportar.py CARPETA`
3. `python tools/audio/juego.py --licencias`
4. Subir `SFX_VER` en `src/engine/sfx.js`, el `?v=` en `index.html` y `editor.html`, y `npm run build:engine`.

Además de FSD50K hacen falta siete paquetes CC0 de rubberduck (15 MB), descomprimidos en `F:\sfx-biblioteca\juegos`. Sus enlaces están en `audio/sfx/LICENSES.md`. Otra ruta: variable `SFX_BIBLIO`.

## Escuchar

El agente no oye, pero estos modelos sí dicen a qué suena algo. Están en `F:\sfx-biblioteca\oido` (5,2 GB): Python 3.12, `torch` 2.8.0 de CPU, `earshot` 1.0.0 y `audiobox-aesthetics`. No envían los sonidos a ningún sitio.

- `oido.py`: examina una carpeta. `F:/sfx-biblioteca/oido/venv/Scripts/python tools/audio/oido.py audio/sfx salida.json [ids]`. Lento: repartir en 4 procesos con `EARSHOT_THREADS=3`.
- `trozos.py`: parte la biblioteca en trozos y guarda cómo suena cada uno (ya hecho, en `oido/trozos2`).
- `buscar.py`: busca trozos describiendo el sonido en inglés.

Las notas sirven para comparar, no para decir que un sonido gusta.
