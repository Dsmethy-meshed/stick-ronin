"""Enseña los sucesos sueltos (un paso, un gruñido) que hay dentro de cada grabación: dónde empieza cada uno y cómo es.
   python tools/audio/sucesos.py 273112 372535 [--largo 0.12] [--n 12]"""
import argparse
from grabaciones import *


def sucesos(n, hueco=0.09, piso=-26):
    """[(inicio, largo, nivel dB, centro Hz, pico ms)] de lo que suena por encima de `piso` dB bajo el máximo, separado por `hueco` s."""
    x = leer(ruta(n)); w = int(SR * 0.005); m = len(x) // w
    e = np.sqrt((x[:m * w].reshape(m, w) ** 2).mean(1) + 1e-12); db = 20 * np.log10(e / e.max())
    on = db > piso; out = []; i = 0; g = int(hueco / 0.005)
    while i < m:
        if not on[i]: i += 1; continue
        j = i; q = 0
        while j < m and q < g: q = 0 if on[j] else q + 1; j += 1
        f = j - q; s = x[i * w:f * w]; F = np.abs(np.fft.rfft(s)) ** 2; h = np.fft.rfftfreq(len(s), 1 / SR)
        out.append((i * 0.005, (f - i) * 0.005, db[i:f].max(), (F * h).sum() / F.sum(), int(np.argmax(db[i:f]) * 5))); i = j
    return out


if __name__ == '__main__':
    a = argparse.ArgumentParser(); a.add_argument('ids', nargs='+'); a.add_argument('--largo', type=float, default=0.05); a.add_argument('--n', type=int, default=12); o = a.parse_args()
    for n in o.ids:
        E = [s for s in sucesos(int(n)) if s[1] >= o.largo]
        print(n, len(E), ' '.join('%.2f+%.2f(%.0fdB %.0fHz p%d)' % s for s in E[:o.n]))
