# Stick Ronin · genera el cangrejo acorazado (heikegani): caparazón con cara de samurái enfadado, garra-escudo y garra de golpe.
# Uso, desde la raíz del repo: python models/tools/criaturas.py heikegani (genera las piezas y ../../rigs/heikegani.json, y pasa prep_rig.py)
# La frente de la cara está atrás y la barbilla delante: si el cangrejo viene hacia la cámara, la cara se ve derecha.
import math
import os
import sys
H = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(H, '..', '..', 'tools'))
from piezas import Modelo, guarda_rig, ik2, add, sub, mul, nrm, cross, lerp

# --- esqueleto. El caparazón es un tramo vertical (vientre -> lomo) con 'frente' fijando el giro
J = {'vientre': (0, .50, 0), 'lomo': (0, .92, 0), 'frente': (0, .50, .50)}
SEG = [('vientre', 'lomo', 'frente')]
FEM, TIB = .56, .88
PATAS = []
for sd, s in (('i', -1), ('d', 1)):
    for k, (hz, fz) in enumerate(((.28, .66), (-.02, -.04), (-.32, -.74))):
        n = f'{sd}{k + 1}'
        a, c = (s * .56, .52, hz), (s * 1.24, 0, fz)
        J['cadera_' + n] = a
        J['rodilla_' + n] = tuple(ik2(a, FEM, TIB, c, (s * .35, 1, 0)))
        J['punta_' + n] = c
        SEG += [('cadera_' + n, 'rodilla_' + n), ('rodilla_' + n, 'punta_' + n)]
        PATAS.append((n, s))
BR = .36
# garra-escudo (izquierda): la garra va de la muñeca a la punta cruzada por delante (+x)
hi, mi = (-.46, .50, .42), (-.56, .52, .84)
J.update({'hombro_i': hi, 'codo_i': tuple(ik2(hi, BR, BR, mi, (-1, .5, 0))), 'muneca_i': mi, 'garra_i': (mi[0] + 1.15, mi[1], mi[2]), 'alto_i': (mi[0], mi[1] + .3, mi[2]),
          'bisagra_i': (mi[0] + .66, mi[1] + .14, mi[2] + .05), 'dedo_i': (mi[0] + 1.14, mi[1] + .16, mi[2])})
# garra de golpe (derecha): hacia delante
hd, md = (.46, .52, .42), (.68, .56, .80)
J.update({'hombro_d': hd, 'codo_d': tuple(ik2(hd, BR, BR, md, (1, .5, 0))), 'muneca_d': md, 'garra_d': (md[0], md[1], md[2] + .62), 'alto_d': (md[0], md[1] + .3, md[2]),
          'bisagra_d': (md[0], md[1] + .07, md[2] + .28), 'dedo_d': (md[0], md[1] + .10, md[2] + .62)})
for s in 'id':
    SEG += [(f'hombro_{s}', f'codo_{s}'), (f'codo_{s}', f'muneca_{s}'), (f'muneca_{s}', f'garra_{s}', f'alto_{s}'), (f'bisagra_{s}', f'dedo_{s}', f'alto_{s}')]
S = {a[0] + '>' + a[1]: i for i, a in enumerate(SEG)}
P = {n: list(p) for n, p in J.items()}
# paleta: 0 = color del cuerpo (lo da el juego), 1 papel hueso, 2 tinta negra, 3 bermellón, 4 gris papel
PAL = [None, '#e9e1cf', '#171413', '#c8102e', '#6f675e']

# --- caparazón: cúpula ancha atrás (frente) y estrecha delante (barbilla)
AN, FO, Y0 = .76, .55, .60


def ancho(z):
    return AN * (1 - .20 * z / FO)


def cupula(x, z):
    r = (x / ancho(z)) ** 2 + (z / FO) ** 2
    return Y0 + (.30 - .10 * z / FO) * max(0, 1 - r) ** .55


def borde(t, k):
    c, s = math.cos(t), math.sin(t)
    z = FO * math.copysign(abs(s) ** .85, s) * k
    return math.copysign(abs(c) ** .85, c) * ancho(z) * k, z


def cinta(M, filas, alto, pal, hunde=.05):
    """relieve pegado a la cúpula: filas de puntos (x, z) con su altura extra"""
    G = [[[x, cupula(x, z) + a, z] for (x, z), a in zip(f, al)] for f, al in zip(filas, alto)]
    M.manta(G, lambda q: [q[0], cupula(q[0], q[2]) - hunde, q[2]], pal, [0])


def crea(lod):
    M = Modelo()
    B = [0]
    n = 10 if lod else 16
    an = [[[*borde(2 * math.pi * k / n, r)] for k in range(n)] for r in (.78, 1, .84, .5)]
    M.tubo([[[0, .41, 0]], [[x, .46, z] for x, z in an[0]], [[x, Y0, z] for x, z in an[1]], [[x, cupula(x, z), z] for x, z in an[2]], [[x, cupula(x, z), z] for x, z in an[3]], [[0, cupula(0, 0), 0]]], 0, B)
    # cara (menpō): relieve de hueso con pómulos y ceño; más estrecha en la barbilla
    zs = [-.40, -.26, -.10, .04, .17, .30, .43] if not lod else [-.40, -.10, .17, .43]
    wz = {-.40: .34, -.26: .50, -.10: .55, .04: .52, .17: .44, .30: .33, .43: .20}
    us = [-1, -.72, -.36, 0, .36, .72, 1] if not lod else [-1, -.5, 0, .5, 1]

    def rel(u, z):
        a = .035
        a += .05 * math.exp(-((abs(u) - .72) / .25) ** 2 - ((z - .10) / .12) ** 2)   # pómulos
        a += .03 * math.exp(-(u / .3) ** 2 - ((z + .26) / .12) ** 2)                # entrecejo
        a -= .03 * math.exp(-((abs(u) - .45) / .25) ** 2 - ((z + .05) / .10) ** 2)   # cuencas
        a += .05 * math.exp(-(u / .5) ** 2 - ((z - .43) / .10) ** 2)                # barbilla
        return a
    cinta(M, [[(u * wz[z], z) for u in us] for z in zs], [[rel(u, z) for u in us] for z in zs], 1)
    for s in (-1, 1):
        # cuenca negra, ojo rojo rasgado y ceja negra inclinada hacia la nariz
        cinta(M, [[(s * .46, -.17), (s * .27, -.11), (s * .08, .0)], [(s * .43, .0), (s * .27, .06), (s * .13, .09)]], [[.075, .065, .06]] * 2, 2)
        cinta(M, [[(s * .40, -.115), (s * .26, -.06), (s * .13, .025)], [(s * .37, -.03), (s * .25, .015), (s * .15, .055)]], [[.095, .085, .08]] * 2, 3)
        cinta(M, [[(s * .60, -.37), (s * .30, -.27), (s * .03, -.11)], [(s * .50, -.22), (s * .28, -.13), (s * .05, .0)]], [[.07, .13, .16], [.09, .13, .15]], 2)
        # bigote
        cinta(M, [[(s * .02, .13), (s * .20, .14), (s * .44, .25)], [(s * .02, .19), (s * .19, .21), (s * .42, .28)]], [[.12, .11, .05], [.10, .09, .05]], 2)
    # nariz
    cinta(M, [[(-.03, -.08), (0, -.08), (.03, -.08)], [(-.10, .12), (0, .13), (.10, .12)]], [[.06, .10, .06], [.07, .17, .07]], 1)
    # boca roja hacia abajo con dientes y colmillos
    cinta(M, [[(-.17, .215), (0, .20), (.17, .215)], [(-.25, .37), (0, .32), (.25, .37)]], [[.085, .10, .085], [.08, .10, .08]], 3)
    for x, w, l in ((-.20, .035, .11), (.20, .035, .11)) if lod else ((-.20, .035, .12), (-.10, .035, .055), (-.02, .035, .055), (.06, .035, .055), (.14, .035, .055), (.22, .035, .12)):
        z = .215 if l < .1 else .37
        x -= .01
        M.pincho([x, cupula(x, z) + .09, z], [x * 1.05, cupula(x, z) + .14, z + (l if l < .1 else -l)], w, 4, 1, B)
    # cuernos de kabuto en la frente (atrás) y pinchos del borde
    for s in (-1, 1):
        c = [[s * .20, .80, -.44], [s * .46, .97, -.56], [s * .66, 1.04, -.80]]
        M.hueso(c, [(.075, .05), (.06, .04), 0], 4 if lod else 5, 3, B)
        for z, l in ((-.18, .20),) if lod else ((-.42, .15), (-.18, .20), (.06, .18), (.28, .15)):
            x = ancho(z) * math.sqrt(1 - (z / FO) ** 2) * s
            d = nrm([s, .12, z * 1.2])
            M.pincho([x - d[0] * .06, Y0 + .02, z - d[2] * .06], add([x, Y0, z], mul(d, l)), .065, 4, 1, B)
        if not lod:  # ojos de cangrejo en sus pedúnculos, delante
            M.hueso([[s * .15, .58, .50], [s * .18, .74, .62]], [.03, .035], 4, 0, B)
            M.bola([s * .18, .78, .63], [.05, .05, .05], 5, 3, 3, B)
    # vientre: solapa segmentada
    if not lod:
        M.tubo([[[-.20, .42, .18], [.20, .42, .18], [.20, .46, .18], [-.20, .46, .18]], [[-.15, .385, -.05], [.15, .385, -.05], [.15, .44, -.05], [-.15, .44, -.05]], [[-.04, .42, -.34], [.04, .42, -.34], [.04, .46, -.34], [-.04, .46, -.34]]], 4, B)
    # --- patas: fémur aplanado con cresta y tibia en punta de hueso
    for n, s in PATAS:
        a, b, c = P['cadera_' + n], P['rodilla_' + n], P['punta_' + n]
        i, j = S[f'cadera_{n}>rodilla_{n}'], S[f'rodilla_{n}>punta_{n}']
        k = 4 if lod else 6
        if lod:
            M.hueso([a, add(b, mul(nrm(sub(b, a)), .04))], [(.075, .11), (.07, .10)], k, 0, [i])
            M.hueso([b, lerp(b, c, .3), c], [(.065, .075), (.06, .085), 0], 4, 0, [j])
        else:
            M.hueso([a, lerp(a, b, .5), add(b, mul(nrm(sub(b, a)), .04))], [(.07, .08), (.075, .125), (.07, .085)], k, 0, [i])
            M.hueso([b, lerp(b, c, .28), lerp(b, c, .66)], [(.06, .075), (.06, .09), (.04, .05)], 5, 0, [j], caps=(1, 0))
            M.hueso([lerp(b, c, .62), c], [(.045, .06), 0], 4, 1, [j])
            M.pincho(add(b, [0, -.02, 0]), add(b, [s * .10, .13, 0]), .05, 4, 1, [i])
    # --- brazos
    for s in 'id':
        a, b, c = P['hombro_' + s], P['codo_' + s], P['muneca_' + s]
        k = 4 if lod else 6
        M.hueso([a, lerp(a, b, .6), add(b, mul(nrm(sub(b, a)), .05))], [.09, .12, .09], k, 0, [S[f'hombro_{s}>codo_{s}']])
        M.hueso([b, lerp(b, c, .6), c], [.08, .115, .09], k, 0, [S[f'codo_{s}>muneca_{s}']])
    escudo(M, lod)
    golpe(M, lod)
    return M


def escudo(M, lod):
    o, g, d = P['muneca_i'], [S['muneca_i>garra_i']], [S['bisagra_i>dedo_i']]
    Q = lambda u, y, n: [o[0] + u, o[1] + y, o[2] + n]
    # palma: placa abombada (u a lo largo, y alto, n hacia fuera)
    U = [(-.06, .13, .05), (.10, .33, .13), (.34, .43, .19), (.58, .41, .18), (.70, .30, .15)]
    Y = (-1, -.5, 0, .5, 1)
    if lod:
        U, Y = [U[0], U[2], U[4]], (-1, 0, 1)
    M.manta([[Q(u, y * h - .02, b * (1 - .75 * y * y)) for y in Y] for u, h, b in U], lambda q: [q[0], q[1], o[2] - .05], 0, g, fondo=True)
    # cordones rojos (lacado) y lámina de hueso entre ellos
    f = lambda u, y: (lambda h, b: Q(u, y * h - .02, b * (1 - .75 * y * y) + .025))(*[a + (c - a) * ((u - U[i][0]) / (U[i + 1][0] - U[i][0])) for i in [max(0, min(len(U) - 2, sum(u > q[0] for q in U) - 1))] for a, c in ((U[i][1], U[i + 1][1]), (U[i][2], U[i + 1][2]))])
    baja = lambda q: [q[0], q[1], q[2] - .06]
    YY = (-.82, 0, .82) if lod else (-.82, -.4, 0, .4, .82)
    M.manta([[f(u, y) for y in YY] for u in (.20, .34, .52)], baja, 1, g)
    for u in (.11, .57):
        M.manta([[f(u + e, y) for y in YY] for e in (0, .06)], baja, 3, g)
    if not lod:
        for u, y, l in ((.06, .27, .13), (.24, .37, .16), (.44, .39, .16)):
            M.pincho(Q(u, y - .06, .03), Q(u + .03, y + l, .03), .06, 4, 1, g)
            M.pincho(Q(u, -y + .03, .03), Q(u + .03, -y - l + .06, .03), .05, 4, 1, g)
    # dedo fijo (abajo) y dedo móvil (arriba): cerrados tapan como un escudo
    n = 4 if lod else 6
    M.hueso([Q(.62, -.17, .06), Q(.86, -.22, .08), Q(1.04, -.12, .05), Q(1.16, .02, .0)], [(.09, .17), (.085, .15), (.06, .09), 0], n, 0, g, up=(0, 1, 0))
    M.hueso([Q(.60, .16, .06), Q(.82, .24, .08), Q(1.04, .20, .05), Q(1.17, .03, .02)], [(.09, .15), (.085, .15), (.06, .09), 0], n, 0, d, up=(0, 1, 0))
    if not lod:
        for u in (.80, .94):
            M.pincho(Q(u, -.10, .07), Q(u + .02, .02, .07), .045, 4, 1, g)
            M.pincho(Q(u + .07, .12, .07), Q(u + .08, .0, .07), .045, 4, 1, d)


def golpe(M, lod):
    o, g, d = P['muneca_d'], [S['muneca_d>garra_d']], [S['bisagra_d>dedo_d']]
    Q = lambda x, y, z: [o[0] + x, o[1] + y, o[2] + z]
    n = 4 if lod else 6
    M.hueso([Q(0, 0, -.04), Q(0, .0, .12), Q(0, -.02, .30), Q(0, -.09, .46), Q(-.02, -.0, .68)], [.08, (.12, .16), (.11, .15), (.06, .07), 0], n, 0, g)
    M.hueso([Q(0, .08, .24), Q(0, .15, .40), Q(0, .12, .54), Q(-.02, .0, .67)], [(.07, .07), (.07, .085), (.05, .06), 0], n, 3, d)
    if not lod:
        M.pincho(Q(0, .10, .06), Q(0, .27, .02), .06, 4, 1, g)
        for z in (.40, .50):
            M.pincho(Q(0, -.06, z), Q(0, .04, z), .035, 4, 1, g)


if __name__ == '__main__':
    for lod, f in ((0, 'heikegani.json'), (1, 'heikegani_lod1.json')):
        crea(lod).guarda(os.path.join(sys.argv[1] if len(sys.argv) > 1 else H, f))
    guarda_rig(os.path.join(H, '..', '..', 'rigs', 'heikegani.json'), J, SEG, pal=PAL)
