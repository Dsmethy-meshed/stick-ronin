# Stick Ronin · genera el Umibōzu (coloso del mar): cabeza lisa y enorme con dos ojos pálidos, cuello largo, hombros y dos brazos con manos que se clavan.
# Uso, desde la raíz del repo: python models/tools/criaturas.py umibozu
# y = 0 es el agua: sobresale unos 9 m; por debajo baja hasta -3,5 m para que no se vea el corte.
import math
import os
import sys
H = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(H, '..', '..', 'tools'))
from piezas import Modelo, guarda_rig, ik2, aro, add, sub, mul, nrm, cross, lerp

J = {'base': (0, -3, 0), 'torax': (0, 4.4, .2), 'frente': (0, -3, 2), 'nuca': (0, 6.3, .6), 'craneo': (0, 9.2, 1.0), 'cara': (0, 6.3, 2.6), 'agua': (0, 0, 0), 'ola': (0, 1, 0)}
SEG = [('base', 'torax', 'frente'), ('torax', 'nuca', 'frente2'), ('nuca', 'craneo', 'cara'), ('agua', 'ola')]
J['frente2'] = (0, 4.4, 2.2)
LA, LB = 3.4, 3.5
for s, x in (('i', -1), ('d', 1)):
    h, m = (x * 2.5, 4.5, .2), (x * 4.3, .9, 3.0)
    J['hombro_' + s] = h
    J['codo_' + s] = tuple(ik2(h, LA, LB, m, (x, .55, -.35)))
    J['muneca_' + s] = m
    J['palma_' + s] = add(m, (0, 0, 1.5))
    J['dorso_' + s] = add(m, (0, 1, 0))
    J['medio_' + s] = add(m, (0, 0, 2.4))
    J['punta_' + s] = add(m, (0, 0, 3.3))
    J['pulgar0_' + s] = add(m, (-x * .62, -.05, .55))
    J['pulgar1_' + s] = add(J['pulgar0_' + s], (-x * .85, -.1, .75))
    SEG += [('hombro_' + s, 'codo_' + s, 'muneca_' + s), ('codo_' + s, 'muneca_' + s, 'hombro_' + s), ('muneca_' + s, 'palma_' + s, 'dorso_' + s),
            *[(p + s, q + s, ('dorso_' + s, 'muneca_' + s)) for p, q in (('palma_', 'medio_'), ('medio_', 'punta_'), ('pulgar0_', 'pulgar1_'))]]
S = {a[0] + '>' + a[1]: i for i, a in enumerate(SEG)}
P = {n: list(p) for n, p in J.items()}
PAL = [None, '#e9e1cf', '#171413', '#c8102e', '#6f675e', [2.0, 1.94, 1.8]]
T, C, K, AG = 0, 1, 2, 3
# cuerpo: (alto, centro z, medio ancho, medio fondo, peso). La cabeza es una bóveda lisa, más ancha arriba que el cuello
CUERPO = [(-3.5, 0, 2.5, 2.0, (T, T, 1)), (-1.2, 0, 2.65, 2.05, (T, T, 1)), (1.0, .0, 2.35, 1.85, (T, T, 1)), (2.9, .05, 2.55, 1.75, (T, T, 1)), (4.1, .1, 2.75, 1.65, (T, C, .85)),
          (4.95, .2, 2.15, 1.45, (T, C, .55)), (5.55, .35, 1.45, 1.25, (C, T, .75)), (6.05, .5, 1.3, 1.22, (C, K, .6)), (6.5, .65, 1.62, 1.52, (K, C, .75)), (7.1, .78, 1.98, 1.86, (K, K, 1)),
          (7.8, .88, 2.12, 2.02, (K, K, 1)), (8.5, .95, 1.92, 1.84, (K, K, 1)), (9.05, 1.0, 1.36, 1.32, (K, K, 1)), (9.32, 1.02, .62, .62, (K, K, 1))]


def sec(y):
    """sección del cuerpo a la altura y: centro z, medio ancho y medio fondo"""
    for a, b in zip(CUERPO, CUERPO[1:]):
        if a[0] <= y <= b[0]:
            t = (y - a[0]) / (b[0] - a[0])
            return [a[i] + (b[i] - a[i]) * t for i in (1, 2, 3)]


def piel(a, y, e=0.0):
    """punto de la piel: ángulo a (0 = delante, + = derecha), alto y, separado e"""
    z, rx, rz = sec(y)
    return [math.sin(a) * (rx + e), y, z + math.cos(a) * (rz + e)]


def crea(lod):
    M = Modelo()
    n = 18
    M.tubo([[[math.sin(2 * math.pi * (k + .5) / n) * rx, y, z + math.cos(2 * math.pi * (k + .5) / n) * rz] for k in range(n)] for y, z, rx, rz, w in CUERPO] + [[[0, 9.4, 1.03]]], 0, None, [c[4] for c in CUERPO] + [(K, K, 1)], caps=(0, 0))
    k = [K]
    for s in (-1, 1):
        # ojos: disco pálido abombado con cerco rojo fino dentro de una cuenca negra, y párpado pesado encima
        a, y = s * .45, 7.5
        c, d = piel(a, y, -.06), nrm([math.sin(a), .05, math.cos(a)])
        M.tubo([aro(add(c, mul(d, -.12)), d, .60, .52, 10), aro(add(c, mul(d, .10)), d, .60, .52, 10), aro(add(c, mul(d, .13)), d, .46, .40, 10)], 2, k, caps=(0, 1))
        M.tubo([aro(add(c, mul(d, .05)), d, .47, .40, 10), aro(add(c, mul(d, .17)), d, .45, .38, 10), aro(add(c, mul(d, .18)), d, .39, .32, 10)], 3, k, caps=(0, 1))
        M.tubo([aro(add(c, mul(d, .12)), d, .37, .30, 10), aro(add(c, mul(d, .27)), d, .27, .22, 10), [add(c, mul(d, .31))]], 5, k, caps=(0, 0))
        M.manta([[piel(a + s * t, y + h0 - .22 * (t + .42) + .04, e) for t in (-.42, -.15, .15, .42)] for h0, e in ((.66, .02), (.44, .24), (.22, .25))], lambda q: [q[0] * .86, q[1], (q[2] - .9) * .86 + .9], 0, k)
    # sello rojo en la coronilla: el punto débil que queda a mano cuando se desploma
    def top(r, a, e):
        Q = [(0, 9.4, 1.03)] + [((c[2] + c[3]) / 2, c[0], c[1]) for c in CUERPO[:8:-1]]
        for p, q in zip(Q, Q[1:]):
            if p[0] <= r <= q[0]:
                t = (r - p[0]) / (q[0] - p[0])
                return [math.sin(a) * r, p[1] + (q[1] - p[1]) * t + e, p[2] + (q[2] - p[2]) * t + math.cos(a) * r]
    for r0, r1 in ((.74, 1.0),):
        R = [[top(r, 2 * math.pi * j / 12, e) for j in range(12)] for r, e in ((r0, -.1), (r0, .10), (r1, .12), (r1, -.1))]
        M.tubo(R, 3, k, caps=(0, 0))
    for j in range(3):
        a = 2 * math.pi * j / 3 + math.pi
        q = [top(r, a + g, .10) for r, g in ((.18, -.2), (.50, -.35), (.60, .2), (.60, .8), (.58, 1.5), (.42, .75))]
        M.pieza(q + [add(p, (0, -.14, 0)) for p in q], [tuple(range(6))] + [(i, (i + 1) % 6, 6 + (i + 1) % 6, 6 + i) for i in range(6)], 3, k)
    # cuerda sagrada rota al cuello, con papeles
    m = 14
    R = []
    for j in range(m + 1):
        a = 2 * math.pi * j / m
        y = 5.72 - .24 * math.cos(a)
        c = piel(a, y, .10)
        R.append(aro(c, [math.cos(a), .0, -math.sin(a)], .23 + .04 * (j % 2), .23 + .04 * (j % 2), 5))
    M.tubo(R, 3, None, [(C, T, .75)] * (m + 1), caps=(0, 0))
    for a, l in ((-.75, 1.0), (-.25, 1.35), (.25, 1.15), (.75, 1.4)):
        y = 5.72 - .24 * math.cos(a) - .15
        w, t = .20, .05
        pts = []
        for j in range(4):
            c = piel(a + (.06 if j % 2 else -.06), y - l * j / 3, .36)
            e = [math.cos(a), 0, -math.sin(a)]
            f = [math.sin(a), 0, math.cos(a)]
            pts.append([add(c, add(mul(e, p * w), mul(f, q * t))) for p, q in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
        M.tubo(pts, 1, None, [(T, C, .6)] * 4)
    # algas negras colgando de los hombros y la espalda
    for a, y, l in ((1.25, 4.5, 2.6), (1.75, 4.6, 3.1), (2.3, 4.7, 2.8), (2.85, 4.8, 3.3), (-1.25, 4.5, 2.9), (-1.75, 4.6, 2.6), (-2.3, 4.7, 3.2), (-2.85, 4.8, 2.7)):
        pts = [piel(a, y, -.05)] + [piel(a + .07 * math.sin(j * 2 + a), y - l * j / 4, .16 + .05 * (j % 2)) for j in (1, 2, 3)] + [piel(a, y - l, .10)]
        M.hueso(pts, [(.28, .10), (.36, .12), (.30, .11), (.2, .08), 0], 4, 2, [T], up=(math.sin(a), 0, math.cos(a)))
    # espuma: corona de puntas de papel donde el cuerpo corta el agua
    for j in range(16):
        a = 2 * math.pi * j / 16
        r = 3.0 + .25 * (j % 2)
        c = [math.sin(a) * r, -.35, math.cos(a) * r * .84]
        t = [math.cos(a), 0, -math.sin(a)]
        q = [math.sin(a) * (r + .75), .55 + .45 * ((j * 7) % 5) / 4, math.cos(a) * (r * .84 + .75)]
        M.hueso([c, lerp(c, q, .5), q], [(.62, .30), (.40, .16), 0], 4, 1, [AG], up=[math.sin(a), 0, math.cos(a)])
    for s, x in (('i', -1), ('d', 1)):
        brazo(M, s, x)
    return M


def brazo(M, s, x):
    a, b, c = P['hombro_' + s], P['codo_' + s], P['muneca_' + s]
    U, F, H_, D1, D2, TH = (S[q % (s, s)] for q in ('hombro_%s>codo_%s', 'codo_%s>muneca_%s', 'muneca_%s>palma_%s', 'palma_%s>medio_%s', 'medio_%s>punta_%s', 'pulgar0_%s>pulgar1_%s'))
    c2 = add(c, (0, 0, .25))
    M.hueso([add(a, (-x * .7, .05, 0)), a, lerp(a, b, .35), lerp(a, b, .8), b, lerp(b, c, .2), lerp(b, c, .6), lerp(b, c, .9), c2],
            [.95, 1.12, .98, .78, .80, .84, .74, .56, (.62, .42)], 9, 0, None,
            [(U, T, .5), (U, T, .8), (U, U, 1), (U, F, .85), (U, F, .5), (F, U, .85), (F, F, 1), (F, H_, .75), (H_, F, .7)])
    Q = lambda u, v, w: [c[0] + u, c[1] + v, c[2] + w]  # marco de la mano: u a los lados, v dorso, w hacia los dedos
    h = [H_]
    M.hueso([Q(0, 0, .05), Q(0, .04, .55), Q(0, .05, 1.1), Q(0, -.02, 1.55)], [(.58, .40), (.82, .46), (.90, .40), (.78, .28)], 8, 0, h)
    for i, (u, l, r) in enumerate(((-.66, .86, .20), (-.22, 1.0, .23), (.22, .97, .23), (.66, .80, .20))):
        g = u * .16
        p0, p1, p2, p3 = Q(u, .02, 1.25), Q(u + g, .03, 1.5 + .9 * l), Q(u + g * 1.6, .0, 1.5 + 1.5 * l), Q(u + g * 1.9, -.04, 1.5 + 2.0 * l)
        M.hueso([p0, lerp(p0, p1, .55), p1, p2], [r * 1.15, r * 1.05, r * 1.12, r * .8], 6, 0, None, [(H_, D1, .6), (D1, D1, 1), (D1, D2, .5), (D2, D2, 1)])
        M.hueso([lerp(p1, p2, .75), p2, p3], [(r * 1.12, r * 1.08), (r * .95, r * .92), 0], 5, 1, [D2], caps=(0, 0))
    t0, t1 = P['pulgar0_' + s], P['pulgar1_' + s]
    M.hueso([lerp(t0, t1, -.35), lerp(t0, t1, .45), lerp(t0, t1, .85)], [.34, .29, .22], 6, 0, None, [(H_, TH, .6), (TH, TH, 1), (TH, TH, 1)])
    M.hueso([lerp(t0, t1, .7), lerp(t0, t1, .9), lerp(t0, t1, 1.35)], [.28, .24, 0], 5, 1, [TH], caps=(0, 0))
    # percebes en el antebrazo
    for t, g in ((.3, .4), (.45, 1.3), (.55, 2.3)):
        q = lerp(b, c, t)
        d = nrm(add(mul((x, 0, 0), math.cos(g)), mul((0, 1, 0), math.sin(g))))
        M.hueso([add(q, mul(d, .6)), add(q, mul(d, 1.02))], [.26, .13], 5, 4, [F])


if __name__ == '__main__':
    crea(0).guarda(os.path.join(sys.argv[1] if len(sys.argv) > 1 else H, 'umibozu.json'))
    guarda_rig(os.path.join(H, '..', '..', 'rigs', 'umibozu.json'), J, SEG, pal=PAL, ink=1.8, smin=.7, smax=1.4)
