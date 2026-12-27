"""Monta la página de escucha. python tools/audio/pagina.py CARPETA_RENDER salida.html"""
import base64, glob, json, os, re, subprocess, sys
from grabaciones import *
render, salida = sys.argv[1:3]
HOY = {'tajo': ('slice', .92), 'golpe': ('blunt', .96), 'esquiva': ('parry', .98), 'salto': ('jump', .54), 'peligro': ('charge', .58), 'premio': ('ready', .7)}
TXT = {'tajo': ('Tajo', 'El filo corta a un enemigo. Es lo que más vas a oír.'), 'golpe': ('Mazazo', 'La maza o un puño dan de lleno.'),
       'esquiva': ('Esquiva perfecta', 'Tu mejor momento. Tiene que dar gusto.'), 'salto': ('Salto', 'Suena mucho, así que debe ser discreto.'),
       'peligro': ('Aviso de peligro', 'Un enemigo va a pegarte. Tiene que oírse en plena horda.'), 'premio': ('Premio', 'Un cofre, un arma, una piedra.')}


def fuerza(x):
    """Nivel del trozo de 200 ms más fuerte."""
    n = SR // 5
    p = np.convolve(x ** 2, np.ones(n) / n)
    return float(np.sqrt(p.max()))


def mp3(r):
    return base64.b64encode(subprocess.run(['ffmpeg', '-v', 'error', '-i', r, '-ac', '1', '-ar', '44100', '-b:a', '96k', '-f', 'mp3', '-'], capture_output=True, check=True).stdout).decode()


def onda(x, n=56):
    x = np.abs(x[:int(SR * .9)])
    x = np.pad(x, (0, int(SR * .9) - len(x)))
    p = x.reshape(-1)[:len(x) // n * n].reshape(n, -1).max(1)
    return [round(float(v), 2) for v in p / max(p.max(), 1e-6)]


D, nivel = [], {'hoy': [], 'n': []}
for k, (cue, vol) in HOY.items():
    s = {}
    for e in ('hoy', 'a', 'b', 'c'):
        fs = sorted(glob.glob(f'{RAIZ}/audio/sfx/{cue}_*.mp3') if e == 'hoy' else [f for f in glob.glob(f'{render}/**/{k}_{e}*.wav', recursive=True)])
        assert fs, (k, e)
        xs = [leer(f) for f in fs]
        g = vol if e == 'hoy' else 1.0
        nivel['hoy' if e == 'hoy' else 'n'].append(np.mean([fuerza(x) for x in xs]) * g)
        s[e] = {'f': [mp3(f) for f in fs], 'w': onda(xs[0]), 'g': g}
    D.append({'id': k, 'name': TXT[k][0], 'note': TXT[k][1], 's': s})
m = float(np.mean(nivel['hoy']) / np.mean(nivel['n']))   # mismo volumen medio que hoy: que no gane el más fuerte
for d in D:
    for e in d['s']:   # todo por debajo de 0 dB para que la página no sature
        d['s'][e]['g'] = round((d['s'][e]['g'] if e == 'hoy' else m) / max(1, m), 3)
h = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'pagina.html'), encoding='utf8').read()
open(salida, 'w', encoding='utf8', newline='\n').write(h.replace('/*DATOS*/null', json.dumps(D, ensure_ascii=False)))
print(salida, os.path.getsize(salida) // 1024, 'KB · ganancia', round(m, 2))
