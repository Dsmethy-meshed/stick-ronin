"""Busca en la biblioteca por cómo suena, no por la etiqueta (antes: trozos.py).
  python tools/audio/buscar.py carpeta_trozos lista.json salida.json [cuántos]
lista.json = {"id": {"q": ["frases en inglés"], "no": ["a qué no debe sonar"], "dur": [min, max], "lab": ["etiquetas que valen"]}}"""
import glob, json, os, sys
os.environ.setdefault('EARSHOT_HOME', 'F:/sfx-biblioteca/oido/modelos')
import numpy as np
from earshot import vocab

if __name__ == '__main__':
    M, E = [], []
    for f in sorted(glob.glob(sys.argv[1] + '/[pj]*.npz')):
        if '.tmp' in f: continue
        d = np.load(f); M += [t.split('|') for t in d['m']]; E.append(d['e'])
    E = np.concatenate(E); D = np.array([float(b) - float(a) for _, a, b in M]); v = vocab.get()
    I = {f['file']: f for f in json.load(open('F:/sfx-biblioteca/library/index.json', encoding='utf8'))['files']}
    for m in M: I.setdefault(m[0], {'title': 'JUEGO', 'labels': []})
    L, N, sal = json.load(open(sys.argv[2], encoding='utf8')), int(sys.argv[4]) if len(sys.argv) > 4 else 12, {}
    print(len(M), 'trozos')
    for k, t in L.items():
        ok = (D >= t['dur'][0]) & (D <= t['dur'][1])
        if t.get('lab'): ok &= np.array([bool(set(t['lab']) & set(I[m[0]]['labels']) or '/' in m[0]) for m in M])
        ix = np.flatnonzero(ok)
        if not len(ix): print(k, 'nada'); continue
        q = list(t['q']) + list(t.get('no', [])); z = np.array([[r['z'] for r in R] for R in v.scores(E[ix], q)]); n = len(t['q'])
        s = z[:, :n].mean(1) - (.35 * np.maximum(0, z[:, n:].max(1)) if z.shape[1] > n else 0); sal[k], vis = [], {}
        for j in np.argsort(-s):
            m = M[ix[j]]
            if vis.get(m[0], 0) >= t.get('por', 2): continue
            vis[m[0]] = vis.get(m[0], 0) + 1; sal[k].append([m[0], float(m[1]), float(m[2]), round(float(s[j]), 2)])
            if len(sal[k]) >= N: break
        print(f'\n## {k}')
        for n_, a, b, s_ in sal[k]: f = I[n_]; print(f"{s_:5.1f} {n_} {a:.2f}-{b:.2f} ({b - a:.2f}s) {f['title'][:38]} · {','.join(f['labels'][:3])}")
    json.dump(sal, open(sys.argv[3], 'w'))
