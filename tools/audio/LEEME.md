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
