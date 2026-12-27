"""Pasa los WAV generados a audio/sfx/*.mp3 y compara su volumen con los cortes que se conservan.
python tools/audio/exportar.py CARPETA_MASTER [--mirar]   (--mirar: solo mide, no escribe)"""
import subprocess, sys, re
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np
R = Path(__file__).resolve().parents[2] / 'audio' / 'sfx'
SRC = Path(sys.argv[1])


def nivel(p):
    a = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', str(p), '-f', 'f32le', '-ac', '1', '-ar', '24000', '-'], capture_output=True, check=True).stdout, np.float32)
    n = 2400; c = np.concatenate([[0], np.cumsum(a.astype(float) ** 2)]); m = max(1, len(a) - n)
    r = (c[np.minimum(np.arange(0, m, 240) + n, len(a))] - c[np.arange(0, m, 240)]) / n
    return 10 * np.log10(r.max() + 1e-12), 20 * np.log10(np.abs(a).max() + 1e-9)


def pasa(w):
    out = R / (re.sub(r'_01$', '', w.stem) + '.mp3')
    if '--mirar' not in sys.argv:
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(w), '-ac', '1', '-ar', '32000', '-c:a', 'libmp3lame', '-b:a', '64k', '-map_metadata', '-1', str(out)], check=True)
    return out


with ThreadPoolExecutor(8) as ex:
    nuevos = set(ex.map(pasa, sorted(SRC.glob('*.wav'))))
    todos = sorted(R.glob('*.mp3')); m = dict(zip(todos, ex.map(nivel, todos)))
G = {}
for p, (l, k) in m.items():
    G.setdefault((p.stem.rsplit('_', 1)[0], p in nuevos), []).append((l, k, p.stat().st_size))
for (n, es), v in sorted(G.items()):
    print(('nuevo ' if es else 'antes ') + f'{n:14s} x{len(v)} nivel {np.mean([q[0] for q in v]):6.1f} pico {max(q[1] for q in v):5.1f} {sum(q[2] for q in v) / 1024:5.0f} KB')
print('total', sum(p.stat().st_size for p in todos) // 1024, 'KB en', len(todos))
