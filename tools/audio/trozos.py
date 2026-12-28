"""Escucha la biblioteca CC0: parte cada grabación en sus sucesos sueltos y guarda cómo suena cada uno (para buscar.py).
  python tools/audio/trozos.py carpeta parte de_cuantas   (varios procesos a la vez; si se corta, sigue donde iba)"""
import json, os, sys
os.environ.setdefault('EARSHOT_HOME', 'F:/sfx-biblioteca/oido/modelos'); os.environ.setdefault('EARSHOT_THREADS', '3')
import numpy as np
B = 'F:/sfx-biblioteca/library/'
VALE = {'Animal', 'Human_voice', 'Walk_and_footsteps', 'Run', 'Wood', 'Crack', 'Creak', 'Thump_and_thud', 'Whoosh_and_swoosh_and_swish', 'Splash_and_splatter', 'Gurgling', 'Tearing', 'Crumpling_and_crinkling',
        'Crushing', 'Hiss', 'Squeak', 'Screech', 'Gong', 'Chime', 'Church_bell', 'Boom', 'Hammer', 'Rattle', 'Gasp', 'Sigh', 'Breathing', 'Explosion', 'Ratchet_and_pawl', 'Chewing_and_mastication', 'Slam', 'Wind'}
FUERA = {'Musical_instrument', 'Vehicle', 'Engine', 'Typing', 'Alarm', 'Fart', 'Bicycle', 'Zipper_(clothing)', 'Fireworks', 'Power_tool', 'Crowd', 'Chatter', 'Cough', 'Sneeze', 'Purr'}
DENTRO = {'Gong', 'Chime', 'Church_bell'}

def sucesos(x, sr=48000, tope=3):
    """trozos con sonido (principio, fin) separados por al menos 90 ms de casi silencio; los más fuertes primero"""
    h = sr // 100; n = len(x) // h
    if n < 3: return []
    e = np.sqrt((x[:n * h].reshape(n, h) ** 2).mean(1) + 1e-12); on = e > max(e.max() * .05, 1e-4); S, i = [], 0
    while i < n:
        if on[i]:
            j = k = i
            while k < n and k - j < 9:
                if on[k]: j = k
                k += 1
            a, b = i, j + 1
            if b - a > 260: p = a + int(np.argmax(e[a:b])); a = max(a, p - 60); b = min(b, a + 260)
            if b - a >= 4: S.append((e[a:b].max(), max(0, a / 100 - .01), min(len(x) / sr, b / 100 + .05)))
            i = j + 1 if b == j + 1 else b
        else: i += 1
    return [(round(a, 2), round(b, 2)) for _, a, b in sorted(S, reverse=True)[:tope]]


if __name__ == '__main__':
    sal, p, de = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); os.makedirs(sal, exist_ok=True)
    from earshot import audio
    from earshot.models import clap
    C = clap.get()
    if p == 9:  # los paquetes para juegos (rubberduck, CC0): cada archivo entero
        import glob
        J = sorted(glob.glob('F:/sfx-biblioteca/juegos/**/*.ogg', recursive=True))[de::int(sys.argv[4])]; M, X = [], []
        for f in J:
            x = np.asarray(audio.load(f, mono=True), np.float32); t = sucesos(x, tope=1)
            if len(x) > 48000 * 4 and t: a, b = t[0]
            else: a, b = 0, len(x) / 48000
            f = f.replace(os.sep, '/').split('juegos/')[1]; M.append(f'{f}|{a:.2f}|{b:.2f}'); X.append(x[int(a * 48000):int(b * 48000)])
        np.savez(f'{sal}/j{de}.npz', m=np.array(M), e=C.embed_audio(X, batch=8)); sys.exit(print(len(M)))
    F = json.load(open(B + 'index.json', encoding='utf8'))['files']
    F = [f for f in F if f['licence'] == 'CC0-1.0' and (VALE & set(f['labels']) and not FUERA & set(f['labels']) or DENTRO & set(f['labels']))]
    if p == 0: print(len(F), 'grabaciones', flush=True)
    F.sort(key=lambda f: int(f['file']) * 7919 % 10007)
    F = F[p::de]
    for q in range(0, len(F), 60):
        o = f'{sal}/p{p}_{q:05}.npz'
        if os.path.exists(o): continue
        M, X = [], []
        for f in F[q:q + 60]:
            x = np.asarray(audio.load(B + f['path'], mono=True), np.float32)
            for a, b in sucesos(x): M.append((f['file'], a, b)); X.append(x[int(a * 48000):int(b * 48000)])
        np.savez(o + '.tmp.npz', m=np.array([f'{n}|{a}|{b}' for n, a, b in M]), e=C.embed_audio(X, batch=8)); os.replace(o + '.tmp.npz', o)
