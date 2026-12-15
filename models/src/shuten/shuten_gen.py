# Stick Ronin · genera a Shuten-dōji (rey oni): cinco cuernos, melena roja, barriga con faja de cuerda, maza de hierro y calabaza de sake con brasas.
# Uso, desde la raíz del repo: python models/tools/criaturas.py shuten
# El esqueleto (12 puntos humanos + adornos) sale de models/shuten-pose.js. Medidas a s = 1 (1,7 m); el juego lo dibuja a s = 2.
import json
import math
import os
import sys
H = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(H, '..', '..', 'tools'))
from piezas import Modelo, esqueleto_js, aro, add, sub, mul, nrm, lerp

E = esqueleto_js(os.path.abspath(os.path.join(H, '..', '..', 'shuten-pose.js')), 'SHUTEN')
J = {n: E['RJ'][i] for i, n in enumerate(E['names'])}
PE, TO, CA, BI, AI, BD, AD, MI, PI_, MD, PD, M1, M2, BA, F1, F2, MZ, CB, QJ = range(19)
# 0 cuerpo (lo da el juego), 1 hueso, 2 tinta, 3 bermellón, 4 hierro, 5 ojos encendidos, 6 brasa, 7 rojo oscuro
PAL = [None, '#e9e1cf', '#171413', '#c8102e', '#4a4643', [1.9, 1.55, .75], [2.0, .55, .12], '#7d0f20']


def crea(lod):
    M = Modelo()
    n = 8 if lod else 12
    # --- tronco de barril
    T = [(.74, .0, .20, .17, (PE, PE, 1)), (.86, .01, .25, .21, (PE, PE, 1)), (1.02, .03, .27, .22, (PE, TO, .8)), (1.17, .055, .28, .215, (TO, PE, .6)), (1.31, .07, .29, .19, (TO, TO, 1)), (1.40, .08, .19, .15, (TO, TO, 1)), (1.47, .11, .10, .10, (TO, CA, .5))]
    M.tubo([[[math.sin(2 * math.pi * k / n) * rx, y, z + math.cos(2 * math.pi * k / n) * rz] for k in range(n)] for y, z, rx, rz, w in T], 0, None, [t[4] for t in T])
    M.bola([0, 1.0, .15], [.27, .235, .23], 8 if lod else 10, 5 if lod else 6, 0, [BA])
    if not lod:
        M.bola([0, 1.0, .375], [.022, .03, .02], 4, 3, 2, [BA])  # ombligo
        for s in (-1, 1):
            M.bola([s * .125, 1.285, .205], [.135, .085, .075], 7, 4, 0, [TO])
    cabeza(M, lod)
    melena(M, lod)
    for s, B, A, L, P in ((1, BI, AI, MI, PI_), (-1, BD, AD, MD, PD)):
        c = 'i' if s > 0 else 'd'
        r, e, h = E['root']['1-4' if s > 0 else '1-6'], J['codo_' + c], J['mano_' + c]
        k = 6 if lod else 8
        M.bola([s * .235, 1.365, .08], [.135, .125, .135], k, 4, 0, None, (B, TO, .65))
        M.hueso([r, lerp(r, e, .55), e, lerp(e, h, .3), lerp(e, h, .62)], [.105, .105, .088, .10, .085], k, 0, None, [(B, TO, .8), (B, B, 1), (B, A, .5), (A, A, 1), (A, A, 1)])
        # muñequera de hierro con pinchos, puño y garras
        M.hueso([lerp(e, h, .48), lerp(e, h, .86)], [.105, .092], k, 2, [A])
        M.hueso([lerp(e, h, .82), lerp(e, h, 1.0), lerp(e, h, 1.2)], [.07, .098, .07], k, 0, [A])
        d = nrm(sub(h, e))
        if not lod:
            for a in (0, 1, 2):
                q = lerp(e, h, .58 + .0 * a)
                o = aro(q, d, 1, 1, 3, ph=.5)[a]
                o = nrm(sub(o, q))
                M.pincho(add(q, mul(o, .09)), add(q, mul(o, .17)), .03, 4, 1, [A])
        # piernas: calzón negro ancho, venda de hueso y pie con garras
        r, e, h = E['root']['3-8' if s > 0 else '3-10'], J['rodilla_' + c], J['pie_' + c]
        M.hueso([add(r, [-s * .02, .06, 0]), lerp(r, e, .5), add(e, [0, .0, 0]), lerp(e, h, .22)], [(.15, .15), (.175, .165), (.155, .145), (.10, .10)], k, 2, None, [(L, PE, .6), (L, L, 1), (L, P, .6), (P, P, 1)])
        M.hueso([lerp(e, h, .16), lerp(e, h, .45), lerp(e, h, .84)], [.098, .105, .072], k, 1, [P])
        a = [h[0], .0, h[2]]
        M.tubo([[add(a, p) for p in q] for q in ([(-.065, .0, -.09), (.065, 0, -.09), (.05, .13, -.07), (-.05, .13, -.07)], [(-.085, 0, .07), (.085, 0, .07), (.06, .10, .04), (-.06, .10, .04)], [(-.10, 0, .17), (.10, 0, .17), (.085, .05, .16), (-.085, .05, .16)])], 0, [P])
        for x in () if lod else (-.065, 0, .065):
            M.pincho(add(a, [x, .025, .155]), add(a, [x * 1.15, .005, .235]), .028, 4, 1, [P])
    # --- faja: cuerda gruesa trenzada, nudo y dos cintas rojas
    m = 8 if lod else 14
    R = []
    for k in range(m + 1):
        a = 2 * math.pi * k / m
        c = [math.sin(a) * .265, .85 - .035 * math.cos(a), .02 + math.cos(a) * .235]
        q = .062 + .014 * (k % 2)
        R.append(aro(c, [math.cos(a), 0, -math.sin(a)], q, q * 1.25, 4 if lod else 5))
    M.tubo(R, 1, [PE], caps=(0, 0))
    f = J['faja0']
    M.bola(add(f, [0, 0, .02]), [.085, .075, .06], 6, 4, 3, [PE])
    for s in (-1, 1):
        M.hueso([f, add(f, [s * .11, .06, .03]), add(f, [s * .15, -.03, .03])], [(.02, .03), (.05, .03), (.02, .02)], 4, 3, [PE])
    for dx, w, pal in ((.0, .062, 3), (-.10, .05, 7)):
        g = [add(J['faja0'], [dx * .3, 0, .012 * (dx != 0)]), add(J['faja1'], [dx * .7, 0, .0]), add(J['faja2'], [dx, .06 * (dx != 0), 0])]
        M.hueso([g[0], lerp(g[0], g[1], .6), g[1], lerp(g[1], g[2], .5), g[2], add(g[2], [0, -.05, 0])], [(w * .6, .016)] + [(w * q, .016) for q in (.9, 1.0, 1.1, 1.2)] + [(w * .5, .01)], 4, pal, None, [(F1, F1, 1), (F1, F1, 1), (F1, F2, .5), (F2, F2, 1), (F2, F2, 1), (F2, F2, 1)], up=(0, 0, 1))
    # --- rosario de cuentas grandes
    if not lod:
        for k in range(11):
            a = (k / 10 - .5) * 3.5
            c = [math.sin(a) * .245, 1.36 - .135 * (math.cos(a) * .5 + .5) ** 2, .085 + math.cos(a) * .215]
            M.bola(c, [.047, .047, .047] if k != 5 else [.062, .062, .062], 5, 3, 3 if k == 5 else 2, [TO])
    maza(M, lod)
    calabaza(M, lod)
    return M


def cabeza(M, lod):
    c = [CA]
    n = 8 if lod else 10
    R = [(1.43, .13, .085, .10), (1.50, .145, .125, .145), (1.58, .15, .145, .165), (1.66, .145, .135, .155), (1.73, .13, .09, .10)]
    M.tubo([[[math.sin(2 * math.pi * (k + .5) / n) * rx, y, z + math.cos(2 * math.pi * (k + .5) / n) * rz] for k in range(n)] for y, z, rx, rz in R], 0, c)
    z = .30
    for s in (-1, 1):
        X = lambda x, y, d: [s * x, y, d]
        M.hueso([X(.015, 1.585, z + .02), X(.075, 1.615, z + .02), X(.155, 1.675, z - .07)], [(.02, .03), (.028, .034), (.01, .02)], 4, 2, c)     # ceja
        M.pieza([X(.03, 1.558, z + .012), X(.105, 1.60, z - .005), X(.112, 1.565, z - .01), X(.05, 1.535, z + .012), X(.03, 1.558, z - .05), X(.105, 1.60, z - .06), X(.112, 1.565, z - .06), X(.05, 1.535, z - .05)],
                [(0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], 5, c)                                             # ojo
        M.hueso([X(.135, 1.54, .13), X(.205, 1.60, .10), X(.25, 1.69, .06)], [(.02, .045), (.018, .04), 0], 4, 0, c)                              # oreja
        M.hueso([X(.06, 1.505, z + .005), X(.115, 1.50, z - .04), X(.15, 1.47, z - .12)], [(.02, .02), (.035, .03), (.02, .02)], 4, 0, c)         # pómulo
        # cuernos: dos grandes curvados y dos pequeños
        M.hueso([X(.085, 1.68, .15), X(.17, 1.78, .15), X(.235, 1.91, .12), X(.225, 2.06, .07)], [.052, .045, .03, 0], 4 if lod else 6, 1, c)
        M.hueso([X(.085, 1.68, .15), X(.135, 1.74, .151)], [.06, .056], 4 if lod else 6, 3, c)
        if not lod:
            M.hueso([X(.065, 1.69, .235), X(.10, 1.77, .28), X(.105, 1.85, .28)], [.03, .022, 0], 5, 1, c)
    M.hueso([[0, 1.67, .26], [0, 1.77, .33], [0, 1.89, .33]], [.04, .03, 0], 5, 1, c)
    M.hueso([[0, 1.60, z - .01], [0, 1.53, z + .055], [0, 1.505, z + .01]], [(.018, .02), (.048, .03), (.03, .015)], 5, 0, c)                    # nariz
    # boca por dentro (brasa) y colmillos de arriba
    M.pieza([[-.095, 1.49, z - .03], [.095, 1.49, z - .03], [.08, 1.455, z - .05], [-.08, 1.455, z - .05], [-.06, 1.48, .16], [.06, 1.48, .16]], [(0, 1, 2, 3), (0, 1, 5, 4), (3, 2, 5, 4), (0, 3, 4), (1, 2, 5)], 6, c)
    # mandíbula con colmillos hacia arriba y barba roja
    q = [QJ]
    M.tubo([[[-.12, 1.47, .12], [.12, 1.47, .12], [.10, 1.40, .12], [-.10, 1.40, .12]], [[-.105, 1.468, .27], [.105, 1.468, .27], [.085, 1.385, .26], [-.085, 1.385, .26]], [[-.06, 1.465, .345], [.06, 1.465, .345], [.045, 1.395, .335], [-.045, 1.395, .335]]], 0, q)
    M.pieza([[-.085, 1.474, .15], [.085, 1.474, .15], [.085, 1.474, .28], [.045, 1.474, .33], [-.045, 1.474, .33], [-.085, 1.474, .28], [0, 1.44, .22]], [(0, 1, 2, 3, 4, 5)] + [(i, (i + 1) % 6, 6) for i in range(6)], 6, q)
    for s in (-1, 1):
        M.pincho([s * .075, 1.455, .315], [s * .088, 1.555, .345], .022, 4, 1, q)
        if not lod:
            M.pincho([s * .03, 1.46, .335], [s * .03, 1.497, .345], .014, 4, 1, q)
    for x, y, d in ((0, 1.24, .36), (.06, 1.28, .32), (-.06, 1.28, .32), (.11, 1.33, .24), (-.11, 1.33, .24)) if not lod else ((0, 1.24, .36), (.08, 1.29, .29), (-.08, 1.29, .29)):
        M.pincho([x * .9, 1.405, d * .55 + .10], [x * 1.25, y, d], .045, 4, 3, q)


def melena(M, lod):
    """puntas de papel: corona pegada a la cabeza y dos capas que cuelgan con muelle"""
    def punta(p, q, r, w, pal=3):
        m = add(lerp(p, q, .45), [0, .035, 0])
        M.hueso([p, m, q], [(r * .8, r * .6), (r, r * .65), 0], 4, pal, None, [w[0], w[1], w[2]])
    C1 = (CA, CA, 1)
    k = 9 if not lod else 6
    for i in range(k):  # corona: de sien a sien por detrás, hacia arriba y atrás
        a = (i / (k - 1) - .5) * 3.6
        s, c = math.sin(a), math.cos(a)
        punta([s * .115, 1.66, .10 - c * .06], [s * (.33 + .05 * (i % 2)), 1.80 + .10 * (i % 2) + .05 * c, .06 - c * (.36 + .06 * (i % 2))], .075, (C1, C1, C1), 3 if i % 2 else 7)
    k = 7 if not lod else 5
    for i in range(k):  # capa media
        a = (i / (k - 1) - .5) * 3.2
        s, c = math.sin(a), math.cos(a)
        punta([s * .12, 1.58, .08 - c * .08], [s * .36, 1.25 - .05 * (i % 2), -.02 - c * .33], .095, ((CA, M1, .8), (M1, CA, .75), (M1, M2, .6)), 7 if i % 2 else 3)
    k = 6 if not lod else 3
    for i in range(k):  # capa larga por la espalda
        x = (i / (k - 1) - .5) * 2
        punta([x * .09, 1.50, -.03], [x * .27, .98 - .10 * (i % 2) + .06 * abs(x), -.33], .10, ((CA, M1, .5), (M1, M2, .55), (M2, M2, 1)), 3 if i % 2 else 7)


def maza(M, lod):
    g, w = J['mano_d'], [MZ]
    z = lambda d, x=0, y=0: [g[0] + x, g[1] + y, g[2] + d]
    n = 6 if lod else 8
    M.hueso([z(-.24), z(-.20), z(-.17)], [.03, .05, .035], 6, 4, w)
    M.hueso([z(-.18), z(.30)], [.030, .034], 5, 3, w, caps=(0, 0))
    M.hueso([z(.28), z(.34), z(.62), z(1.0), z(1.20), z(1.27)], [.045, .065, .085, .118, .125, .085], n, 4, w)
    M.hueso([z(.45), z(.50)], [.088, .092], n, 1, w)
    M.hueso([z(1.10), z(1.16)], [.137, .139], n, 1, w)
    for i, d in enumerate((.60, .74, .88, 1.02) if not lod else (.70, .95)):
        r = .083 + .035 * (d - .6) / .4
        for a in range(4):
            t = math.pi / 2 * a + (math.pi / 4) * (i % 2)
            c, s = math.cos(t), math.sin(t)
            M.hueso([z(d, c * r * .9, s * r * .9), z(d, c * (r + .058), s * (r + .058))], [.030, 0], 4, 1, w, caps=(0, 0))


def calabaza(M, lod):
    a, b, w = J['calabaza0'], J['calabaza1'], [CB]
    n = 8 if lod else 12
    L = lambda t: lerp(a, b, t)
    R = [(-.02, .10), (.06, .215), (.22, .275), (.38, .235), (.50, .125), (.56, .115), (.66, .175), (.76, .185), (.86, .12), (.93, .062)]
    if lod:
        R = [R[i] for i in (0, 1, 2, 4, 6, 7, 9)]
    M.hueso([L(t) for t, r in R], [r for t, r in R], n, 1, w)
    M.hueso([L(.90), L(.94), L(1.02)], [.072, .078, .068], 6 if lod else 8, 2, w, caps=(1, 0))        # gollete negro
    M.hueso([L(.96), L(1.015), L(1.05)], [.060, .058, 0], 6 if lod else 8, 6, w, caps=(0, 0))         # boca con brasa
    M.hueso([L(.49), L(.53), L(.57)], [.150, .168, .150], n, 3, w)                                    # cordón en la cintura
    M.hueso([L(.10), L(.135)], [.250, .262], n, 2, w)
    if not lod:
        # grietas con brasa y borla
        d = nrm(sub(b, a))
        for ph, t0 in ((.6, .20), (2.4, .16), (4.4, .24)):
            P = []
            for i in range(4):
                t = t0 + .055 * i
                r = .275 if t < .3 else .262
                q = L(t)
                o = nrm(sub(aro(q, d, 1, 1, 1, ph=ph + (.14 if i % 2 else -.10))[0], q))
                P.append(add(q, mul(o, r * .985)))
            M.hueso(P, [.010, .022, .018, .008], 4, 6, w)
        q = add(L(.53), [0, -.15, .06])
        M.hueso([q, add(q, [0, -.06, .01]), add(q, [0, -.20, .0])], [.02, .04, .05], 5, 3, w)


if __name__ == '__main__':
    for lod, f in ((0, 'shuten.json'), (1, 'shuten_lod1.json')):
        crea(lod).guarda(os.path.join(sys.argv[1] if len(sys.argv) > 1 else H, f))
    rig = {'RJ': E['RJ'], 'segs': [s[:2] + ([s[2]] if len(s) > 2 and s[2] else []) for s in E['segs']], 'root': E['root'], 'up': {str(i): s[3] for i, s in enumerate(E['segs']) if len(s) > 3 and s[3]},
           'names': ['%s>%s' % (E['names'][s[0]], E['names'][s[1]]) for s in E['segs']], 'pal': PAL, 'center': 3, 'K': 1, 'ink': .8, 'smin': .6, 'smax': 1.7, 'enc': 63, 'place': {'ground': False}, 'weights': 'dist'}
    json.dump(rig, open(os.path.join(H, '..', '..', 'rigs', 'shuten.json'), 'w'), separators=(',', ':'))
