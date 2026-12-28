"""Corta, mezcla e iguala grabaciones tocándolas lo mínimo (28 dic 2026: lo filtrado y bajado de tono sonaba a caja).
Una toma es un texto con capas separadas por « + ». Cada capa: archivo[@inicio+largo] [cN cents] [gN dB] [dN retraso en s] [hN corta graves] [lN corta agudos]
  «A/human_05 c-200»   «348192@2.42+.42 c-100 + 330967@.1+.5 g-6 d.1»
Archivo = letra/nombre de un paquete de juegos (PAQ) o número de una grabación de FSD50K."""
import functools, glob, os, re, subprocess
import numpy as np
from scipy.signal import butter, sosfilt, sosfiltfilt, resample_poly
from fractions import Fraction

SR = 48000
BIB = os.environ.get('SFX_BIBLIO', 'F:/sfx-biblioteca')
PAQ = {'A': '80-CC0-creature-SFX_0', 'B': '80-CC0-creature-sfx-2', 'R': '80-CC0-RPG-SFX_0', 'S': '100-CC0-SFX_0', 'V': 'sfx_100_v2', 'W': 'water-splash-slime-sfx', 'M': '100-CC0-wood-metal-SFX'}


@functools.lru_cache(None)
def ruta(n):
    if '/' in n:
        p, f = n.split('/'); c = [os.path.join(BIB, 'juegos', PAQ[p], x + f + '.ogg') for x in ('', 'sfx100v2_')]
    else:
        c = [os.path.join(BIB, 'library', d, n + e) for d in ('fsd50k-dev', 'fsd50k-eval') for e in ('.wav', '.flac')]
    for x in c:
        if os.path.exists(x): return x
    raise SystemExit(f'falta la grabación {n}')


@functools.lru_cache(256)
def leer(r):
    b = subprocess.run(['ffmpeg', '-v', 'error', '-i', r, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(b, '<f4').astype(np.float64)


def capa(t):
    m = re.match(r'(\S+?)(?:@([\d.]+)\+([\d.]+))?((?: [cgdhl]-?[\d.]+)*)$', t.strip())
    if not m: raise SystemExit('no entiendo: ' + t)
    n, a, l, op = m.groups(); o = {k[0]: float(k[1:]) for k in op.split()}
    x = leer(ruta(n))
    if a: x = x[int(max(0, float(a) - .006) * SR):int((float(a) + float(l) + .06) * SR)]
    else:
        ix = np.flatnonzero(np.abs(x) > .006 * np.abs(x).max()); x = x[max(0, ix[0] - 200):ix[-1] + 400]  # sin silencios
    if o.get('c'):
        f = Fraction(2 ** (-o['c'] / 1200)).limit_denominator(60); x = resample_poly(x, f.numerator, f.denominator)
    x = sosfiltfilt(butter(2, o.get('h', 55), 'high', fs=SR, output='sos'), x)
    if o.get('l'): x = sosfilt(butter(2, o['l'], 'low', fs=SR, output='sos'), x)
    x /= np.abs(x).max() + 1e-9
    e = np.ones(len(x)); i = min(len(x) // 4, int(.003 * SR)); f = min(len(x) // 3, int((.09 if a else .02) * SR))
    e[:i] = np.linspace(0, 1, i); e[-f:] = .5 + .5 * np.cos(np.linspace(0, np.pi, f))
    return np.concatenate([np.zeros(int(o.get('d', 0) * SR)), x * e * 10 ** (o.get('g', 0) / 20)])


K = [butter(2, 110, 'high', fs=SR, output='sos'), butter(1, 1500, 'high', fs=SR, output='sos')]


def nivel(x):
    """Volumen que nota el oído (los agudos cuentan más, los graves de menos de 110 Hz casi no se oyen en un móvil), en los 100 ms más fuertes."""
    y = sosfilt(K[0], x); y = y + .6 * sosfilt(K[1], y); n = SR // 10
    y = np.pad(y, (0, max(0, n - len(y)))); c = np.concatenate([[0], np.cumsum(y ** 2)])
    return 10 * np.log10(max(c[n:] - c[:-n]) / n + 1e-12)


def toma(t, db=None):
    C = [capa(c) for c in t.split(' + ')]; x = np.zeros(max(map(len, C)))
    for c in C: x[:len(c)] += c
    if db is None: return x / (np.abs(x).max() + 1e-9) * .7
    for _ in range(3):  # iguala y, si un pico se sale, lo redondea
        x = x * 10 ** ((db - nivel(x)) / 20); p = np.abs(x); u = .6
        x = np.where(p > u, np.sign(x) * (u + .3 * np.tanh((p - u) / .3)), x)
    return x


def guarda(x, w):
    import wave
    with wave.open(w, 'wb') as f:
        f.setnchannels(1); f.setsampwidth(2); f.setframerate(SR); f.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes())


def golpes(n, sep=.18):
    """Dónde empieza cada golpe suelto de una grabación (pisadas): [(inicio, largo), …]"""
    x = np.abs(leer(ruta(n))); w = SR // 200; e = np.sqrt(np.convolve(x ** 2, np.ones(w) / w, 'same'))[::w]; m = np.percentile(e, 98); r = []
    i = 0
    while i < len(e):
        if e[i] > .3 * m:
            a = i
            while a > 0 and e[a - 1] > .06 * m and i - a < 8: a -= 1
            b = i
            while b < len(e) - 1 and (e[b] > .07 * m or b - i < 8) and b - i < 60: b += 1
            r.append((round(a * w / SR, 3), round((b - a) * w / SR, 3))); i = max(b, a + int(sep * SR / w))
        else: i += 1
    return r
