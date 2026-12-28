"""Hace los sonidos del juego con receta.txt.
  python tools/audio/juego.py CARPETA            un WAV por toma en CARPETA (luego exportar.py)
  python tools/audio/juego.py --licencias        rehace la tabla de créditos de audio/sfx/LICENSES.md"""
import json, os, re, sys
from concurrent.futures import ThreadPoolExecutor
import mezcla as m

AQUI = os.path.dirname(os.path.abspath(__file__)); L = []
for r in open(os.path.join(AQUI, 'receta.txt'), encoding='utf8'):
    if ': ' in r and not r.startswith('#'):
        k, t = r.strip().split(': ', 1); i, db = k.split(); T = t.split(' | ')
        L += [(f'{i}_{n}', x.strip(), float(db)) for n, x in enumerate(T, 1)]
USADAS = sorted({re.match(r'[^\s@]+', c.strip())[0] for _, t, _ in L for c in t.split(' + ')})
PAG = {'A': ('80 CC0 creature SFX', '80-cc0-creature-sfx'), 'B': ('80 CC0 creature SFX #2', '80-cc0-creture-sfx-2'), 'R': ('80 CC0 RPG SFX', '80-cc0-rpg-sfx'), 'S': ('100 CC0 SFX', '100-cc0-sfx'),
       'V': ('100 CC0 SFX #2', '100-cc0-sfx-2'), 'W': ('40 CC0 water / splash / slime SFX', '40-cc0-water-splash-slime-sfx'), 'M': ('100 CC0 metal and wood SFX', '100-cc0-metal-and-wood-sfx')}


def licencias():
    I = {f['file']: f for f in json.load(open(m.BIB + '/library/index.json', encoding='utf8'))['files']}
    p = os.path.join(AQUI, '..', '..', 'audio', 'sfx', 'LICENSES.md'); T = open(p, encoding='utf8').read().split('## Voces, pisadas')[0]
    N = [n for n in USADAS if '/' not in n]; assert all(I[n]['licence'] == 'CC0-1.0' for n in N)
    T += '## Voces, pisadas y resto de sonidos (28 dic 2026)\n\nTodo lo demás está hecho con `tools/audio/juego.py`, solo con grabaciones **CC0 1.0 (Dominio Público)**.\n\nPaquetes de **rubberduck** en OpenGameArt.org:\n\n| Paquete | Archivos usados | Fuente |\n|---|---|---|\n'
    for k, (n, u) in PAG.items():
        T += f"| {n} | {', '.join(x[2:] for x in USADAS if x.startswith(k + '/'))} | https://opengameart.org/content/{u} |\n"
    T += f'\nY {len(N)} grabaciones de Freesound, sacadas de FSD50K (https://zenodo.org/records/4060432):\n\n| Grabación | Autor | Fuente |\n|---|---|---|\n'
    T += ''.join(f"| {I[n]['title'].replace('|', '/')} | {I[n]['author']} | {I[n]['page']} |\n" for n in sorted(N, key=int))
    open(p, 'w', encoding='utf8', newline='\n').write(T)


if __name__ == '__main__':
    if sys.argv[1] == '--licencias': licencias()
    else:
        os.makedirs(sys.argv[1], exist_ok=True)
        with ThreadPoolExecutor(6) as ex: list(ex.map(lambda q: m.guarda(m.toma(q[1], q[2]), os.path.join(sys.argv[1], q[0] + '.wav')), L))
    print(len(L), 'sonidos ·', len(USADAS), 'grabaciones')
