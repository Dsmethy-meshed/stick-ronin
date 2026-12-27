"""Ayudas para diseñar sonidos con grabaciones CC0 de FSD50K (biblioteca fuera del repo, ver tools/audio/LEEME.md)."""
import functools, glob, os, subprocess, sys
import numpy as np

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SKILL = os.path.join(RAIZ, '.claude', 'skills', 'sound-effects', 'scripts')
BIBLIO = os.environ.get('SFX_SKILL_LIBRARY', r'F:\sfx-biblioteca\library')
sys.path.insert(0, SKILL)
SR = 48000


def leer(ruta, canales=1):
    """Cualquier audio como números, a 48 kHz."""
    b = subprocess.run(['ffmpeg', '-v', 'error', '-i', ruta, '-ac', str(canales), '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(b, dtype='<f4').copy()


@functools.lru_cache(None)
def ruta(num):
    r = [p for p in glob.glob(os.path.join(BIBLIO, '**', f'{num}.*'), recursive=True) if p.lower().endswith(('.wav', '.flac', '.ogg'))]
    if not r:
        raise SystemExit(f'falta la grabación {num} en {BIBLIO}')
    return r[0]


def pack(num):
    return 'fsd50k-dev' if 'fsd50k-dev' in ruta(num) else 'fsd50k-eval'


@functools.lru_cache(None)
def arranque(num, umbral=0.12):
    """Segundo en que empieza de verdad el sonido (3 ms antes de pasar del umbral)."""
    x = np.abs(leer(ruta(num)))
    return max(0.0, int(np.argmax(x > umbral * x.max())) / SR - 0.003)


@functools.lru_cache(None)
def nota(num):
    """Frecuencia más fuerte entre 80 y 2500 Hz, para afinar una grabación con cents."""
    x = leer(ruta(num))
    i = int((arranque(num) + 0.02) * SR)
    x = x[i:i + SR // 3]
    n = 1 << 17
    f = np.fft.rfftfreq(n, 1 / SR)
    m = np.abs(np.fft.rfft(x * np.hanning(len(x)), n))
    m[(f < 80) | (f > 2500)] = 0
    return float(f[int(np.argmax(m))])


def cents(num, hz):
    return int(round(1200 * np.log2(hz / nota(num))))


def toma(*nums, gain=0.0, umbral=0.12):
    """Una toma por variante, cada una desde su arranque."""
    from sfxkit import take
    return [take(str(n), offset=arranque(n, umbral), gain=gain, library=pack(n)) for n in nums]
