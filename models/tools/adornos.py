# Stick Ronin · adornos de las variantes de los yokai (los usa prep_rig.py con 'props' en el rigdef).
# Cada pieza es (vértices, caras, nombre del tramo, color de la paleta), en coordenadas del juego (x, y arriba, z adelante) y unidades del modelo.
# Van en tramos propios (copias del de la cabeza, la mano o el caparazón): el juego los enciende o apaga con 'vis' según la variante.
import math


def _n(a):
    l = math.sqrt(sum(t * t for t in a)) or 1
    return [t / l for t in a]


def _x(a, b):
    return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]


def cono(p, q, r, r2=0.0, n=5, e=(1, 1)):
    """tronco de cono de p (radio r) a q (radio r2); e = achatado de los dos ejes"""
    d = _n([q[i] - p[i] for i in range(3)])
    u = _n(_x(d, [0, 1, 0] if abs(d[1]) < .9 else [1, 0, 0]))
    w = _x(d, u)
    V, F = [], []
    for c, rr in ((p, r), (q, max(r2, 1e-4))):
        for k in range(n):
            a = 2 * math.pi * k / n
            V.append([c[i] + (u[i] * math.cos(a) * e[0] + w[i] * math.sin(a) * e[1]) * rr for i in range(3)])
    for k in range(n):
        F.append((k, (k + 1) % n, n + (k + 1) % n, n + k))
    F += [tuple(range(n))[::-1], tuple(range(n, 2 * n))]
    return V, F


def elipse(c, r, n=8, m=5):
    V = [[c[0], c[1] + r[1], c[2]]]
    for j in range(1, m):
        t = math.pi * j / m
        for k in range(n):
            a = 2 * math.pi * k / n
            V.append([c[0] + r[0] * math.sin(t) * math.cos(a), c[1] + r[1] * math.cos(t), c[2] + r[2] * math.sin(t) * math.sin(a)])
    V.append([c[0], c[1] - r[1], c[2]])
    F = [(0, 1 + (k + 1) % n, 1 + k) for k in range(n)]
    for j in range(m - 2):
        a, b = 1 + j * n, 1 + (j + 1) * n
        F += [(a + k, a + (k + 1) % n, b + (k + 1) % n, b + k) for k in range(n)]
    L = len(V) - 1
    F += [(L, L - n + k, L - n + (k + 1) % n) for k in range(n)]
    return V, F


def anillo(c, rx, rz, y0, y1, g, n=12):
    """banda elíptica de y0 a y1 y grosor g"""
    V = []
    for k in range(n):
        a = 2 * math.pi * k / n
        for y, s in ((y0, 0), (y0, g), (y1, g), (y1, 0)):
            V.append([c[0] + (rx + s) * math.cos(a), y, c[1] + (rz + s) * math.sin(a)])
    F = []
    for k in range(n):
        a, b = k * 4, ((k + 1) % n) * 4
        F += [(a + j, a + (j + 1) % 4, b + (j + 1) % 4, b + j) for j in range(4)]
    return V, F


def hoja(p, d, up, l, w, t=.008):
    """hoja plana con forma de rombo alargado, con algo de grosor"""
    d = _n(d)
    s = _n(_x(d, up))
    n = _x(s, d)
    P = lambda a, b, c: [p[i] + d[i] * a * l + s[i] * b * w + n[i] * c * t for i in range(3)]
    V = [P(0, 0, 0), P(.55, 1, 0), P(1, 0, 0), P(.55, -1, 0), P(.5, 0, 1), P(.5, 0, -1)]
    return V, [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4), (1, 0, 5), (2, 1, 5), (3, 2, 5), (0, 3, 5)]


def kappa():
    out = []
    # cinta blanca (hachimaki) del kappa rojo, con dos puntas colgando por detrás
    out.append((*anillo((0, .062), .098, .094, .682, .712, .014), 'cinta', 6))
    for sd in (-1, 1):
        out.append((*hoja([sd * .012, .695, -.04], [sd * .35, -1, -.55], [0, 0, 1], .13, .022), 'cinta', 6))
    # plato de agua del kappa de río
    out.append((*cono([0, .745, .062], [0, .768, .062], .078, .104, 12), 'plato', 7))
    out.append((*anillo((0, .062), .096, .096, .758, .778, .014), 'plato', 8))
    # pinchos dorados en el caparazón
    for p in ((0, .56, -.12), (-.09, .48, -.11), (.09, .48, -.11), (0, .43, -.19), (-.1, .34, -.1), (.1, .34, -.1), (0, .3, -.18)):
        d = _n([p[0] * 1.3, (p[1] - .41) * .9, p[2] + .02])
        out.append((*cono(p, [p[i] + d[i] * .095 for i in range(3)], .03), 'pinchos', 9))
    return out


def tengu():
    out = []
    # cabeza de cuervo del karasu (sustituye a la suya)
    out.append((*cono([0, .74, .095], [0, .81, .105], .04, .035, 8), 'cuervo', 1))
    out.append((*elipse([0, .835, .105], [.058, .07, .07]), 'cuervo', 1))
    out.append((*cono([0, .83, .15], [0, .79, .285], .034, .004, 6, (1, .8)), 'cuervo', 7))
    for sd in (-1, 1):
        out.append((*elipse([sd * .043, .852, .148], [.013, .013, .012], 6, 4), 'cuervo', 8))
    for k in range(4):
        out.append((*hoja([0, .9 - k * .022, .08 - k * .02], [0, .75 - k * .3, -1], [1, 0, 0], .1, .022, .01), 'cuervo', 1))
    out.append((*cono([0, .895, .135], [0, .93, .135], .024, .016, 6), 'cuervo', 9))
    # melena blanca del ō-tengu
    for k in range(9):
        a = (k / 8 - .5) * 2.5
        sx, cx = math.sin(a), math.cos(a)
        out.append((*hoja([.04 * sx, .875, .09 - .05 * cx], [.55 * sx, -1, -.42 * cx], [sx, 0, -cx], .26 + .03 * (k % 2), .032, .02), 'melena', 6))
    # abanico de hojas del konoha, prolongando el antebrazo
    out.append((*cono([-.375, .702, .077], [-.5, .702, .077], .011, .009, 5), 'abanico', 4))
    for k in range(7):
        a = (k / 6 - .5) * 2.1
        out.append((*hoja([-.49, .702, .077], [-math.cos(a), math.sin(a), 0], [0, 0, 1], .25 - .03 * abs(k - 3) / 3, .05, .012), 'abanico', 10 if k % 2 else 11))
    return out
