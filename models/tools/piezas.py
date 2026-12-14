# Stick Ronin · piezas facetadas por código para criaturas (las usa prep_rig.py cuando la fuente es un .json).
# Coordenadas del JUEGO en metros: x derecha, y arriba, z adelante. Cada pieza: vértices, caras, color de la paleta y tramos a los que se pega:
#   allow=[i] rígida al tramo i · allow=[i,j,…] peso por distancia entre esos tramos · w=[(i,j,peso de i), …] por vértice (a mano).
# El sentido de las caras da igual: prep_rig.py las orienta hacia fuera pieza a pieza (por eso cada pieza debe ser casi cerrada).
import json
import math
import subprocess

add = lambda a, b: [a[i] + b[i] for i in range(3)]
sub = lambda a, b: [a[i] - b[i] for i in range(3)]
mul = lambda a, k: [t * k for t in a]
dot = lambda a, b: sum(a[i] * b[i] for i in range(3))
cross = lambda a, b: [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
lerp = lambda a, b, t: [a[i] + (b[i] - a[i]) * t for i in range(3)]


def nrm(a):
    n = math.sqrt(dot(a, a)) or 1
    return [t / n for t in a]


def marco(d, up=(0, 1, 0)):
    """ejes (lado, arriba) perpendiculares a d, con 'arriba' lo más cerca posible de up"""
    d = nrm(d)
    u = sub(up, mul(d, dot(up, d)))
    if dot(u, u) < 1e-6:
        u = sub([0, 0, 1], mul(d, d[2]))
    u = nrm(u)
    return cross(u, d), u


def aro(c, d, rx, ry, n=6, up=(0, 1, 0), ph=0.0):
    """anillo de n puntos en el plano perpendicular a d: rx a los lados, ry hacia 'up'"""
    s, u = marco(d, up)
    return [add(c, add(mul(s, rx * math.cos(ph + 2 * math.pi * k / n)), mul(u, ry * math.sin(ph + 2 * math.pi * k / n)))) for k in range(n)]


def ik2(a, la, lb, c, pole):
    """codo o rodilla de 2 huesos con polo (igual que en los *-pose.js, sin topes)"""
    d = sub(c, a)
    dl = math.sqrt(dot(d, d))
    u = mul(d, 1 / dl)
    ca = (la * la + dl * dl - lb * lb) / (2 * la * dl)
    p = nrm(sub(pole, mul(u, dot(pole, u))))
    return add(add(a, mul(u, la * ca)), mul(p, la * math.sqrt(1 - ca * ca)))


class Modelo:
    def __init__(self):
        self.p = []

    def pieza(self, V, F, pal=0, allow=None, w=None):
        self.p.append({'v': [[round(t, 5) for t in q] for q in V], 'f': [list(f) for f in F], 'pal': pal, 'allow': allow, 'w': w})

    def tubo(self, R, pal=0, allow=None, ws=None, caps=(1, 1), cerrado=True):
        """une anillos (listas de puntos del mismo largo); un anillo de 1 punto hace punta. ws: un peso (i,j,k) por anillo"""
        V, F, I, W = [], [], [], []
        for k, r in enumerate(R):
            I.append(range(len(V), len(V) + len(r)))
            V += r
            if ws:
                W += [ws[k]] * len(r)
        for a, b in zip(I, I[1:]):
            n = max(len(a), len(b))
            for k in range(n if cerrado else n - 1):
                q = []
                for t in (a[k % len(a)], a[(k + 1) % len(a)], b[(k + 1) % len(b)], b[k % len(b)]):
                    if t not in q:
                        q.append(t)
                F.append(q)
        if caps[0] and len(R[0]) > 2:
            F.append(list(I[0]))
        if caps[1] and len(R[-1]) > 2:
            F.append(list(I[-1]))
        self.pieza(V, F, pal, allow, W or None)

    def hueso(self, P, r, n=6, pal=0, allow=None, ws=None, up=(0, 1, 0), ph=0.0, caps=(1, 1)):
        """tubo a lo largo de los puntos P con radios r (número o (lado, arriba)); radio 0 = punta"""
        R = []
        for k, p in enumerate(P):
            q = r[k] if isinstance(r[k], (tuple, list)) else (r[k], r[k])
            d = sub(P[min(k + 1, len(P) - 1)], P[max(k - 1, 0)])
            R.append([list(p)] if q[0] <= 0 else aro(p, d, q[0], q[1], n, up, ph))
        self.tubo(R, pal, allow, ws, caps)

    def pincho(self, p, q, r, n=4, pal=0, allow=None, ws=None):
        self.hueso([p, q], [r, 0], n, pal, allow, [ws, ws] if ws else None)

    def bola(self, c, r, n=6, m=4, pal=0, allow=None, ws=None):
        """elipsoide de pocas caras"""
        R = [[[c[0], c[1] - r[1], c[2]]]]
        for j in range(1, m):
            t = math.pi * j / m
            R.append([[c[0] + r[0] * math.sin(t) * math.cos(2 * math.pi * k / n), c[1] - r[1] * math.cos(t), c[2] + r[2] * math.sin(t) * math.sin(2 * math.pi * k / n)] for k in range(n)])
        R.append([[c[0], c[1] + r[1], c[2]]])
        self.tubo(R, pal, allow, [ws] * len(R) if ws else None)

    def manta(self, G, base, pal=0, allow=None, w=None, fondo=False):
        """rejilla de puntos G (filas × columnas) con un faldón que baja hasta base(punto): relieves pegados a una superficie (sin cara de abajo)"""
        a, b = len(G), len(G[0])
        V = [list(q) for r in G for q in r]
        F = [(i * b + j, i * b + j + 1, (i + 1) * b + j + 1, (i + 1) * b + j) for i in range(a - 1) for j in range(b - 1)]
        B = list(range(b)) + [i * b + b - 1 for i in range(1, a)] + [(a - 1) * b + j for j in range(b - 2, -1, -1)] + [i * b for i in range(a - 2, 0, -1)]
        s = len(V)
        V += [list(base(V[i])) for i in B]
        n = len(B)
        F += [(B[k], B[(k + 1) % n], s + (k + 1) % n, s + k) for k in range(n)]
        if fondo:
            F.append(list(range(s, s + n)))
        self.pieza(V, F, pal, allow, w)

    def tris(self):
        return sum(len(f) - 2 for p in self.p for f in p['f'])

    def guarda(self, f):
        json.dump({'piezas': self.p}, open(f, 'w'), separators=(',', ':'))
        print(f, len(self.p), 'piezas', self.tris(), 'triángulos')


def guarda_rig(f, J, SEG, **k):
    """J: {nombre: punto}; SEG: [(a, b[, punto que fija el giro, o (punta, origen) de una flecha])]; escribe el rigdef de prep_rig.py"""
    N = list(J)
    I = {n: i for i, n in enumerate(N)}
    rig = {'RJ': [[round(t, 5) for t in J[n]] for n in N], 'segs': [[I[s[0]], I[s[1]]] for s in SEG], 'names': [s[0] + '>' + s[1] for s in SEG], 'joints': N,
           'up': {str(i): [I[t] for t in s[2]] if isinstance(s[2], tuple) else I[s[2]] for i, s in enumerate(SEG) if len(s) > 2}, 'center': 0, 'K': 1, 'smin': .6, 'smax': 1.6, 'enc': 63,
           'place': {'ground': False}, 'weights': 'dist', 'blend': .05}
    rig.update(k)
    json.dump(rig, open(f, 'w'), separators=(',', ':'))
    print(f, len(N), 'puntos', len(SEG), 'tramos')
    return rig['RJ']


def esqueleto_js(f, nombre):
    """lee NAMES, RJ, SEGS y ROOT del módulo de pose (una sola fuente para el modelo y el juego); SEGS: [a, b, padre o null, giro o null]"""
    r = subprocess.run(['node', '-e', f"require({json.dumps(f)});const A=globalThis.{nombre};console.log(JSON.stringify({{RJ:A.RJ,segs:A.SEGS,names:A.NAMES,root:A.ROOT}}))"], capture_output=True, text=True, check=True)
    return json.loads(r.stdout)
