"""Islas de los cerezos (mapa 1, 27 dic 2026): terreno, casas, pagoda y cerezos hechos en Blender por código, a partir del concept de Daniel.

Uso (sin ventana), en este orden:
  python models/src/cerezos/kit_gen.py            piezas de sculta
  node   models/src/cerezos/plano.mjs             plano del juego (contornos, terrazas, cajas)
  blender -b --factory-startup --python models/src/cerezos/blender_kit.py [-- hoja=carpeta] [solo=pieza,pieza]
Sale models/cerezos/cerezos.glb: todas las piezas, las de sculta incluidas, con color por vértice y sombra de contacto.
  hoja=carpeta   además, imágenes de repaso (Workbench)
Coordenadas del juego (y arriba, z delante). Las cajas de colisión están en KIT de src/engine/cerezos.js: si cambias un tamaño, cámbialo allí.
Las piezas que acaban en ~copa son hojas y flores: llevan normales suaves y el juego les abre un hueco si tapan al rōnin.
"""
import json, math, os, random, sys, time
import bpy
from mathutils import Vector, Matrix, geometry, noise

H = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, H)
from malla import G, ico, mix, mul, n3, leer_glb, empaquetar, PI

ROOT = os.path.abspath(os.path.join(H, '..', '..', '..'))
PL = json.load(open(os.path.join(H, '.build', 'plano.json')))
MAD, MAD2, MAD3 = (.52, .36, .25), (.65, .47, .32), (.38, .26, .19)
TABLA, YESO, YESO2 = (.56, .4, .27), (.9, .83, .7), (.82, .73, .59)
TEJA, TEJA2, TEJA3 = (.5, .47, .48), (.6, .56, .55), (.38, .35, .37)
PAJA, PAJA2, PAJA3 = (.76, .61, .37), (.65, .5, .29), (.5, .38, .23)
PIE, PIE2, PIE3 = (.72, .68, .61), (.81, .77, .69), (.58, .55, .53)
ROJO, LACA, ORO, NEGRO, PAPEL = (.76, .18, .13), (.55, .12, .1), (.88, .67, .28), (.17, .13, .12), (.95, .88, .74)
LUZ = (1.0, .83, .5)
ROCA, ROCA2, ROCA3, MUSGO = (.75, .7, .66), (.64, .59, .59), (.53, .49, .53), (.55, .64, .34)
HIERBA, HIERBA2, SECA, CAMINO, CAMINO2 = (.55, .63, .33), (.68, .73, .41), (.76, .71, .46), (.85, .73, .55), (.76, .62, .45)
CORT, CORT2, CORT3 = (.5, .35, .28), (.65, .48, .37), (.38, .26, .22)
ROSA = ((.98, .72, .8), (.95, .6, .71), (.89, .48, .61), (1.0, .83, .87))
P = {}


def pieza(fn):
    P[fn.__name__] = fn
    return fn


def spline(pts, n):
    """curva suave por los puntos: n puntos repartidos"""
    Q = [Vector(p) for p in pts]
    out = []
    m = len(Q) - 1
    for i in range(n):
        t = i / (n - 1) * m
        k = min(int(t), m - 1)
        u = t - k
        a, b, c, d = Q[max(k - 1, 0)], Q[k], Q[k + 1], Q[min(k + 2, m)]
        out.append(.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u))
    return out


def cara(g, pts, col, ref, j=.05):
    """cara que mira hacia fuera de ref"""
    v = [Vector(p) for p in pts]
    n = (v[1] - v[0]).cross(v[2] - v[0])
    if n.length < 1e-9 and len(v) > 3:
        n = (v[2] - v[0]).cross(v[3] - v[0])
    c = sum(v, Vector()) / len(v)
    if n.dot(c - Vector(ref)) < 0:
        v.reverse()
    g.f([g.v(*q) for q in v], col, j)


# ======================================================================= tejados
def dos_aguas(g, w, d, y, rise, ox, oz, tipo, x=0., z=0.):
    """tejado a dos aguas (cumbrera a lo largo de x) apoyado en unos muros de w x d a la altura y"""
    W, m = w / 2 + ox, rise / (d / 2)
    D = d / 2 + oz
    t = .12 if tipo != 'paja' else .34
    ref = (x, y - 1, z)
    K = {'teja': (TEJA, TEJA2, TEJA3), 'paja': (PAJA, PAJA2, PAJA3), 'tabla': ((.55, .41, .3), (.47, .34, .25), (.38, .27, .2))}[tipo]
    Y = lambda k: y + rise - m * D * k - .1 * math.sin(k * PI) + (.07 if k > .9 else 0)  # algo cóncavo, con el alero levantado
    nx = max(4, round(2 * W / (.5 if tipo == 'teja' else .62)))
    rows = 3
    for s in (-1, 1):
        for r in range(rows):
            k0, k1 = r / rows, (r + 1) / rows
            for i in range(nx):
                x0, x1 = x - W + 2 * W * i / nx, x - W + 2 * W * (i + 1) / nx
                c = mix(K[0], K[1] if (i + r) % 2 else K[2], g.R.random() * .55)
                if tipo == 'paja':
                    c = mix(c, K[2], .35 * (r == rows - 1))
                q = [(x0, Y(k0) + t, z + s * D * k0), (x1, Y(k0) + t, z + s * D * k0), (x1, Y(k1) + t, z + s * D * k1), (x0, Y(k1) + t, z + s * D * k1)]
                cara(g, q, c, ref)
            # canto lateral
            for e in (-1, 1):
                cara(g, [(x + e * W, Y(k0) + t, z + s * D * k0), (x + e * W, Y(k1) + t, z + s * D * k1), (x + e * W, Y(k1) - .02, z + s * D * k1), (x + e * W, Y(k0) - .02, z + s * D * k0)], K[2] if tipo == 'paja' else MAD, (x, y, z))
        cara(g, [(x - W, Y(1) + t, z + s * D), (x + W, Y(1) + t, z + s * D), (x + W, Y(1) - .02, z + s * D), (x - W, Y(1) - .02, z + s * D)], K[2] if tipo != 'tabla' else MAD3, (x, y, z))
        # por debajo
        cara(g, [(x - W, Y(0) - .02, z), (x + W, Y(0) - .02, z), (x + W, Y(1) - .02, z + s * D), (x - W, Y(1) - .02, z + s * D)], MAD3, (x, y + rise + 3, z))
        if tipo == 'teja':  # nervios
            for i in range(nx + 1):
                xx = x - W + 2 * W * i / nx
                for r in range(2):
                    a, b = r / 2, (r + 1) / 2
                    g.beam((xx, Y(a) + t + .02, z + s * D * a), (xx, Y(b) + t + .02, z + s * D * b), .05, K[2])
        elif tipo == 'paja':  # flecos del alero
            for i in range(nx):
                xx = x - W + 2 * W * (i + .5) / nx
                g.box(2 * W / nx * .9, .2 + g.R.random() * .1, .1, xx, Y(1) - .16, z + s * (D - .04), K[1])
        else:
            for a in (.32, .68):
                g.beam((x - W, Y(a) + t + .03, z + s * D * a), (x + W, Y(a) + t + .03, z + s * D * a), .04, MAD3)
    top = y + rise + t
    if tipo == 'teja':
        g.box(2 * W + .1, .2, .28, x, top - .05, z, TEJA3)
        for e in (-1, 1):
            g.box(.2, .34, .36, x + e * (W + .02), top - .08, z, TEJA3)
    elif tipo == 'paja':
        g.box(2 * W + .06, .2, .5, x, top - .1, z, PAJA3)
        for i in range(5):
            xx = x - W * .8 + W * 1.6 * i / 4
            for s in (-1, 1):
                g.beam((xx, top + .22, z - s * .16), (xx, top - .3, z + s * .5), .05, MAD)
        g.beam((x - W * .9, top + .15, z), (x + W * .9, top + .15, z), .06, MAD)
    else:
        g.box(2 * W + .06, .08, .34, x, top - .02, z, MAD)
    # hastiales y vigas vistas
    for e in (-1, 1):
        cara(g, [(x + e * w / 2, y - .02, z - d / 2), (x + e * w / 2, y - .02, z + d / 2), (x + e * w / 2, y + rise - .05, z)], YESO if tipo == 'teja' else TABLA, (x, y, z))
        for s in (-1, 1):
            g.beam((x + e * (W - .04), Y(0) - .06, z), (x + e * (W - .04), Y(1) - .06, z + s * D), .06, MAD3, r2=.08)
        g.box(.1, .12, d, x + e * (w / 2 + .03), y - .06, z, MAD)
        g.box(.1, rise * .8, .12, x + e * (w / 2 + .03), y, z, MAD)


def faldon(g, X0, Z0, X1, Z1, y0, y1, lift, segs=6, col=(TEJA, TEJA2, TEJA3), under=LACA, ribs=True, t=.1):
    """anillo de tejado de cuatro faldones curvos, con las esquinas levantadas (pagodas, salones y aleros)"""
    T = (0, .3, .65, 1)
    ref = (0, y0 - 3, 0)

    def pt(sd, u, k, dy=0.):
        a, b = X0 + (X1 - X0) * k, Z0 + (Z1 - Z0) * k
        y = y0 + (y1 - y0) * k ** 1.45 + lift * abs(u) ** 3 * (1 - k) ** 1.6 + dy
        return ((u * a, y, b), (a, y, -u * b), (-u * a, y, -b), (-a, y, u * b))[sd]
    for sd in range(4):
        for i in range(segs):
            u0, u1 = -1 + 2 * i / segs, -1 + 2 * (i + 1) / segs
            for r in range(3):
                c = mix(col[0], col[1] if (i + r) % 2 else col[2], g.R.random() * .5)
                cara(g, [pt(sd, u0, T[r]), pt(sd, u1, T[r]), pt(sd, u1, T[r + 1]), pt(sd, u0, T[r + 1])], c, ref)
            cara(g, [pt(sd, u0, 0), pt(sd, u1, 0), pt(sd, u1, 0, -t), pt(sd, u0, 0, -t)], col[2], (0, y0, 0))
            for r in range(2):  # por debajo sigue la misma curva: recto asomaba por encima de las tejas
                cara(g, [pt(sd, u0, T[r], -t), pt(sd, u1, T[r], -t), pt(sd, u1, T[r + 1], -t), pt(sd, u0, T[r + 1], -t)], under, (0, y0 + 9, 0))
            if ribs:
                u = (u0 + u1) / 2
                g.beam(pt(sd, u, .02, .03), pt(sd, u, .65, .03), .045, col[2])
        for r in range(3):  # limatesas
            g.beam(pt(sd, 1, T[r], .05), pt(sd, 1, T[r + 1], .05), .075, col[2])


# ======================================================================= casas
def ventana(g, x, y, z, w, h, lado, luz=False, rej=4):
    """ventana de papel con celosía; lado: 0 delante, 1 derecha (+x), 2 detrás, 3 izquierda"""
    def B(a, b, c, u, yy, o, col):  # ancho, alto, fondo, a lo largo, altura, hacia fuera
        if lado in (0, 2):
            g.box(a, b, c, x + u, yy, z + (o if lado == 0 else -o), col)
        else:
            g.box(c, b, a, x + (o if lado == 1 else -o), yy, z + u, col)
    B(w, h, .05, 0, y, .02, LUZ if luz else PAPEL)
    B(w + .14, .09, .1, 0, y - .07, .03, MAD)
    B(w + .14, .09, .1, 0, y + h - .02, .03, MAD)
    for i in range(rej + 1):
        B(.045, h, .08, -w / 2 + w * i / rej, y, .03, MAD3)
    B(w, .045, .08, 0, y + h / 2, .03, MAD3)


def casa(w, d, hs, tejado, seed, rise=1.4, muro=YESO, toldo=None, balcon=True, zoc=.2, tablas=False, faldas=True, luz=(0, 2)):
    g = G(seed)
    R = random.Random(seed)
    g.box(w + .16, zoc, d + .16, 0, 0, 0, PIE)
    if zoc > .4:  # sobre pilotes
        g.F, g.C, g.V = [], [], []
        for x in (-w / 2 + .15, 0, w / 2 - .15):
            for z in (-d / 2 + .15, d / 2 - .15):
                g.box(.2, zoc, .2, x, 0, z, MAD)
        g.box(w + .5, .14, d + .7, 0, zoc - .14, .1, TABLA)
    y = zoc
    for f, h in enumerate(hs):
        a, b = w - .24 * f, d - .24 * f
        if tablas:  # muros de tablones
            g.box(a, h, b, 0, y, 0, MAD2)
            for s in (-1, 1):
                n = round(a / .36)
                for i in range(n):
                    g.box(a / n - .03, h, .04, -a / 2 + a * (i + .5) / n, y, s * (b / 2 + .02), mix(TABLA, MAD, R.random()))
                n = round(b / .36)
                for i in range(n):
                    g.box(.04, h, b / n - .03, s * (a / 2 + .02), y, -b / 2 + b * (i + .5) / n, mix(TABLA, MAD, R.random()))
        else:
            g.box(a, h, b, 0, y, 0, muro)
            for s in (-1, 1):  # zócalo de madera
                g.box(a + .03, .62, .05, 0, y, s * b / 2, MAD2)
                g.box(.05, .62, b + .03, s * a / 2, y, 0, MAD2)
        for sx in (-1, 1):
            for sz in (-1, 1):
                g.box(.18, h, .18, sx * a / 2, y, sz * b / 2, MAD)
        for yy in (y, y + h - .16):
            for s in (-1, 1):
                g.box(a + .1, .16, .1, 0, yy, s * (b / 2 + .02), MAD)
                g.box(.1, .16, b + .1, s * (a / 2 + .02), yy, 0, MAD)
        for s in (-1, 1):
            g.box(.1, h, .1, s * a * .17, y, b / 2 + .02, MAD)
            g.box(.1, h, .1, s * (a / 2 + .02), y, 0, MAD)
        if f == 0:
            g.box(a * .3, h * .78, .06, 0, y + .02, b / 2 + .01, NEGRO)
            for i in range(3):  # cortina de tela en la puerta
                g.box(a * .095, .5, .03, (i - 1) * a * .1, y + h * .78 - .46, b / 2 + .08, toldo or (.3, .4, .52))
            for s in (-1, 1):
                ventana(g, s * a * .34, y + .75, b / 2, a * .22, h * .42, 0, luz=(0 in luz and s < 0))
                ventana(g, s * a / 2, y + .8, -b * .24, b * .28, h * .4, 1 if s > 0 else 3, luz=False)
        else:
            for u in ((-.3, 0, .3) if a > 4 else (-.24, .24)):
                ventana(g, u * a, y + .62, b / 2, a * .2, h * .46, 0, luz=(2 in luz and u >= 0))
            for s in (-1, 1):
                ventana(g, s * a / 2, y + .62, 0, b * .4, h * .44, 1 if s > 0 else 3)
            if balcon:
                zz = b / 2 + .52
                g.box(a + .3, .12, .8, 0, y - .06, b / 2 + .36, TABLA)
                g.box(a + .3, .08, .08, 0, y + .72, zz + .2, MAD2)
                for i in range(7):
                    g.box(.06, .74, .06, -a / 2 - .1 + (a + .2) * i / 6, y, zz + .2, MAD)
                for s in (-1, 1):
                    g.box(.08, .08, .72, s * (a / 2 + .12), y + .72, b / 2 + .38, MAD2)
        y += h
        if f == 0 and len(hs) > 1 and faldas:  # tejadillo entre plantas
            c = G(seed + 5)
            faldon(c, a / 2 + .62, b / 2 + .62, a / 2 - .15, b / 2 - .15, y - .38, y - .02, .06, segs=4, ribs=False, under=MAD3)
            g.add(c)
    dos_aguas(g, w - .24 * (len(hs) - 1), d - .24 * (len(hs) - 1), y, rise, .5, .62, tejado)
    if toldo:  # toldo de la tienda
        for i in range(8):
            x0 = -w * .42 + w * .84 * i / 8
            c = toldo if i % 2 == 0 else PAPEL
            g.box(w * .84 / 8, .05, 1.3, x0 + w * .84 / 16, zoc + hs[0] - .62, d / 2 + .72, c, pitch=-20)
            g.box(w * .84 / 8 * .96, .2, .03, x0 + w * .84 / 16, zoc + hs[0] - 1.02, d / 2 + 1.33, c)
        for s in (-1, 1):
            g.box(.08, zoc + hs[0] - .9, .08, s * w * .41, 0, d / 2 + 1.28, MAD)
        g.box(w * .34, .5, .5, w * .24, 0, d / 2 + .5, MAD2)
        for i in range(3):
            g.box(.24, .16, .3, w * .13 + i * w * .11, .5, d / 2 + .5, ((.8, .32, .18), (.58, .66, .3), (.9, .68, .25))[i])
    return g


@pieza
def casa_a():
    return casa(5.0, 4.4, (2.45, 2.1), 'teja', 3, 1.5, toldo=(.78, .24, .18))


@pieza
def casa_b():
    return casa(4.2, 3.8, (2.35, 1.9), 'teja', 7, 1.3, toldo=(.26, .43, .58), muro=YESO2, luz=(2,))


@pieza
def casa_c():
    return casa(3.4, 3.2, (2.5,), 'teja', 11, 1.1, luz=(0,))


@pieza
def casa_p():
    return casa(4.4, 3.8, (2.85,), 'paja', 13, 1.7, tablas=True, zoc=.5, luz=(0,))


@pieza
def choza():
    return casa(4.2, 3.6, (2.4,), 'paja', 17, 1.8, muro=YESO2, zoc=.15, luz=(0,))


@pieza
def molino():
    """caseta del molino de agua: el eje de la rueda entra por un costado (sirve para las dos orillas)"""
    g = casa(2.5, 2.1, (1.75,), 'paja', 41, 1.05, tablas=True, zoc=.3, luz=(0,))
    for s in (-1, 1):
        g.box(.1, .5, .5, s * 1.3, .5, 0, MAD3)
        g.box(.14, .1, .62, s * 1.32, .98, 0, MAD)
    g.tube([(.62, .3, 1.32), (.62, .34, 1.2)], [.34, .34], 10, PIE3)  # muela apoyada en el porche
    g.tube([(.62, .3, 1.36), (.62, .31, 1.33)], [.09, .09], 6, NEGRO)
    for x, z, h, a in ((-.72, 1.28, .44, .3), (-1.02, 1.2, .38, 1.2), (-.86, 1.46, .34, 2.)):  # sacos de grano
        g.tube([(x, .3, z), (x + .01, .3 + h * .45, z), (x, .3 + h * .85, z), (x + .02 * math.cos(a), .3 + h, z)], [.15, .18, .13, .05], 7, PAPEL if h > .35 else PAJA, colf=lambda p, t, k: mix((.78, .68, .5), (.93, .86, .7), t))
    return g


@pieza
def cabana():
    return casa(2.8, 2.8, (2.2,), 'tabla', 19, 1.0, tablas=True, zoc=.1, luz=(0,))


@pieza
def salon():
    g = G(23)
    g.box(5.4, .3, 4.6, 0, 0, 0, PIE2)
    g.box(5.0, .2, 4.2, 0, .3, 0, TABLA)
    g.box(4.2, 2.6, 3.4, 0, .5, 0, YESO)
    for x in (-2.1, -.75, .75, 2.1):
        for z in (-1.7, 1.7):
            g.cyl(.15, .15, 2.7, x, .5, z, ROJO, 8, cap=False)
    for s in (-1, 1):
        g.box(4.6, .22, .22, 0, 2.95, s * 1.72, ROJO)
        g.box(.22, .22, 3.7, s * 2.12, 2.95, 0, ROJO)
        g.box(4.5, .12, .16, 0, 1.0, s * 1.72, LACA)
        ventana(g, s * 1.42, 1.15, 1.7, 1.0, 1.3, 0, luz=True)
        ventana(g, s * 2.1, 1.2, 0, 1.7, 1.2, 1 if s > 0 else 3)
        for i in range(4):
            g.box(.07, .5, .07, s * (1.0 + i * .46), .5, 2.02, LACA)
        g.box(1.5, .07, .09, s * 1.7, .98, 2.02, ROJO)
    g.box(1.2, 2.0, .08, 0, .5, 1.72, NEGRO)
    g.box(.6, .3, .1, 0, 2.6, 1.82, ORO)
    faldon(g, 3.25, 2.85, 1.5, .5, 3.2, 4.4, .42, segs=6)
    dos_aguas(g, 2.9, 1.0, 4.3, .62, .28, .3, 'teja')
    for s in (-1, 1):
        g.box(.14, .5, .14, s * 1.7, 5.05, 0, ORO)
    g.box(1.4, .3, .5, 0, 0, 2.5, PIE)
    return g


@pieza
def pagoda5():
    g = G(29)
    g.box(6.0, .5, 6.0, 0, 0, 0, PIE)
    g.box(5.6, .3, 5.6, 0, .5, 0, PIE2)
    for s in (-1, 1):
        g.box(1.6, .4, .5, 0, 0, s * 3.2, PIE2)
    y, w = .8, 4.2
    for i in range(5):
        h = 1.35 if i else 1.9
        g.box(w - .2, h + .5, w - .2, 0, y, 0, YESO)
        for a in (-1, -.34, .34, 1):
            for s in (-1, 1):
                g.box(.2, h, .2, a * (w / 2 - .1), y, s * (w / 2 - .1), ROJO)
                if abs(a) < 1:
                    g.box(.2, h, .2, s * (w / 2 - .1), y, a * (w / 2 - .1), ROJO)
        for s in (-1, 1):
            for yy in (y, y + h - .24):
                g.box(w + .06, .18, .16, 0, yy, s * (w / 2 - .06), LACA if yy == y else ROJO)
                g.box(.16, .18, w + .06, s * (w / 2 - .06), yy, 0, LACA if yy == y else ROJO)
            g.box(w * .3, h * .7, .06, 0, y + .1, s * (w / 2 - .06), LACA if i == 0 else LUZ)
            g.box(.06, h * .7, w * .3, s * (w / 2 - .06), y + .1, 0, LACA if i == 0 else LUZ)
            for a in (-1, 1):
                ventana(g, a * w * .33, y + h * .3, s * (w / 2 - .1), w * .16, h * .4, 0 if s > 0 else 2, rej=3)
            if i:  # barandilla de cada piso
                b = w / 2 + .32
                g.box(2 * b, .07, .08, 0, y + .42, s * b, ROJO)
                g.box(.08, .07, 2 * b, s * b, y + .42, 0, ROJO)
                for k in range(5):
                    g.box(.06, .5, .06, -b + 2 * b * k / 4, y - .05, s * b, LACA)
                    g.box(.06, .5, .06, s * b, y - .05, -b + 2 * b * k / 4, LACA)
                g.box(2 * b + .1, .08, .4, 0, y - .1, s * (b - .1), TABLA)
                g.box(.4, .08, 2 * b + .1, s * (b - .1), y - .1, 0, TABLA)
        rw = (w + 2.5 - i * .2) / 2
        if i < 4:
            faldon(g, rw, rw, w / 2 - .3, w / 2 - .3, y + h, y + h + .95, .42, segs=6)
        else:
            faldon(g, rw, rw, .12, .12, y + h, y + h + 1.6, .42, segs=6)
        y += h + .95
        w -= .44
    y += .5
    g.box(.5, .3, .5, 0, y - .05, 0, ORO)
    g.cyl(.07, .04, 3.2, 0, y, 0, ORO, 6)
    for k in range(7):
        r = .34 - k * .028
        g.cyl(r, r, .08, 0, y + .5 + k * .26, 0, ORO, 8)
    g.cyl(.02, .16, .2, 0, y + 2.5, 0, ORO, 6)
    g.cyl(.16, .02, .3, 0, y + 2.7, 0, ORO, 6)
    return g


# ======================================================================= árboles
# Tronco: hebras gruesas que nacen como raíces, se retuercen juntas y se abren en ramas. Se funden en una sola piel (voxeles), se les graban
# surcos de corteza que siguen cada hebra, nudos y musgo, y se bajan de triángulos conservando la forma.
# Copa: aquí solo van las bolas de dentro. Las flores las pone el juego encima (cerHojas en index.html): ramilletes pintados que miran a la cámara.
HONDO, CORTEZA, CLARA = (.3, .21, .18), (.66, .52, .41), (.93, .78, .62)
FLOR = ((.72, .37, .52), (.9, .54, .67), (.98, .71, .79), (1., .85, .89))


def tramos(T, x):
    """valor de una tabla [(x, v), …] con líneas rectas entre puntos"""
    if x <= T[0][0]:
        return T[0][1]
    for (a, u), (b, v) in zip(T, T[1:]):
        if x <= b:
            return u + (v - u) * (x - a) / (b - a)
    return T[-1][1]


def hebra(pts, rad, n):
    """(puntos, radios) de una hebra suave que pasa por pts"""
    m = len(pts) - 1
    T = [(i, r) for i, r in enumerate(rad)]
    return spline(pts, n), [tramos(T, i / (n - 1) * m) for i in range(n)]


def fundir(H, vox, tris, grano, seed, nudos=(), limite=None, musgo=0.):
    """une las hebras en una malla con corteza. grano = ancho de una placa de corteza; limite(co) recorta (sitio de las escaleras)"""
    import numpy as np
    V, F = [], []
    for P, r in H:  # tubos cerrados
        t = G(1)
        t.tube(P, r, 10, CORT)
        o = len(V)
        V += t.V
        F += [tuple(o + i for i in f) for f in t.F]
        F.append(tuple(o + i for i in range(9, -1, -1)))
    me = bpy.data.meshes.new('h')
    me.from_pydata(V, [], F)
    ob = bpy.data.objects.new('h', me)
    bpy.context.scene.collection.objects.link(ob)
    m = ob.modifiers.new('r', 'REMESH')
    m.mode, m.voxel_size, m.adaptivity = 'VOXEL', vox, 0
    m = ob.modifiers.new('s', 'SMOOTH')
    m.factor, m.iterations = .5, 5

    def evaluar():
        dg = bpy.context.evaluated_depsgraph_get()
        dg.update()
        return bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    al = evaluar()
    n = len(al.vertices)
    co = np.empty(n * 3)
    al.vertices.foreach_get('co', co)
    co = co.reshape(-1, 3)
    no = np.empty(n * 3, dtype=np.float32)
    al.vertex_normals.foreach_get('vector', no)
    no = no.reshape(-1, 3)
    # eje de cada hebra con su marco, para que los surcos la sigan
    A, U, W, S, D, I = [], [], [], [], [], []
    for k, (P, r) in enumerate(H):
        u, s_ = None, 0
        for i in range(len(P) - 1):
            for e in range(3):
                q = P[i].lerp(P[i + 1], e / 3)
                t = (P[i + 1] - P[i]).normalized()
                if u is None:
                    u = t.orthogonal().normalized()
                u = (u - t * u.dot(t)).normalized()
                A.append(q); U.append(u.copy()); W.append(t.cross(u)); S.append(s_ + (P[i + 1] - P[i]).length * e / 3)
                D.append(r[i] + (r[i + 1] - r[i]) * e / 3); I.append(k)
            s_ += (P[i + 1] - P[i]).length
    A, U, W, S, D, I = (np.array(q, dtype=float) for q in (A, U, W, S, D, I))
    best = np.empty(n, dtype=int)
    surco = np.empty(n)
    for a in range(0, n, 4000):
        d = np.linalg.norm(co[a:a + 4000, None] - A[None], axis=2) - D[None]
        j = d.argmin(1)
        best[a:a + 4000] = j
        d2 = np.where(I[None] == I[j][:, None], 9e9, d).min(1)  # la segunda hebra más cercana: entre las dos hay un surco
        surco[a:a + 4000] = d2 - d[np.arange(len(j)), j]
    v = co - A[best]
    th = np.arctan2((v * W[best]).sum(1), (v * U[best]).sum(1))
    rr, ss, ii = D[best], S[best], I[best]
    gr = np.empty(n)
    pl = np.empty(n)
    N3 = noise.noise
    for i in range(n):
        R_ = max(rr[i], grano * .5) / grano
        x, z, y = math.cos(th[i]) * R_, math.sin(th[i]) * R_, ss[i] / (grano * 5.5) + ii[i] * 9.1
        w = N3(Vector((co[i][0], co[i][1], co[i][2])) * (.7 / grano)) * .35
        gr[i] = N3(Vector((x + w, y, z - w)) * 1.15)
        pl[i] = N3(Vector((x * .5 + 31, y * .8, z * .5)) * 1.0)
    grieta = np.clip(1 - np.abs(gr) / .15, 0, 1) ** 1.4
    entre = np.clip(1 - surco / (grano * 1.5), 0, 1)
    fino = np.clip(rr / (grano * 1.3), 0, 1)
    dz = (-.42 * grieta + .3 * pl - .5 * entre) * grano * fino
    hueco = np.zeros(n)
    for (kx, ky, kz, r) in nudos:  # nudos: un labio alrededor de un hueco
        q = np.linalg.norm(co - np.array([kx, ky, kz]), axis=1) / r
        dz += r * (.34 * np.exp(-((q - .8) / .3) ** 2) - .42 * np.exp(-(q / .5) ** 2))
        hueco = np.maximum(hueco, np.exp(-(q / .52) ** 2))
    co2 = co + no * dz[:, None]
    if limite:
        limite(co2)
    al.vertices.foreach_set('co', co2.reshape(-1))
    al.update()
    no2 = np.empty(n * 3, dtype=np.float32)
    al.vertex_normals.foreach_get('vector', no2)
    no2 = no2.reshape(-1, 3)
    ob.modifiers.clear()
    ob.data = al
    m = ob.modifiers.new('d', 'DECIMATE')
    m.ratio = min(1, tris / max(1, sum(len(p.vertices) - 2 for p in al.polygons)))
    m.use_collapse_triangulate = True
    ba = evaluar()
    from mathutils.kdtree import KDTree
    kd = KDTree(n)
    for i in range(n):
        kd.insert(co2[i], i)
    kd.balance()
    g = G(seed)
    for q in ba.vertices:
        i = kd.find(q.co)[1]
        j = g.v(*q.co)
        nn = Vector(no2[i])
        g.N[j] = tuple(nn)
        c = mix(CORTEZA, CLARA, .28 + 1.1 * pl[i] + .3 * nn.y)
        c = mix(c, HONDO, min(1, .85 * grieta[i] * fino[i] + .75 * entre[i] + hueco[i]))
        if musgo:
            k = (nn.y - .2) * 1.2 + (1 - q.co.y / musgo) * .6 + N3(q.co * (.9 / grano) * .35) * 2.2 - .75
            c = mix(c, mix(MUSGO, HIERBA2, .5 + pl[i]), min(.85, max(0, k)))
        g.vc[j] = c
    for f in ba.polygons:
        g.F.append(tuple(f.vertices))
        g.C.append(CORTEZA)
    bpy.data.objects.remove(ob)
    return g


def copa(seed, B, C, E):
    """bolas de la copa: solo la piel de fuera, más clara arriba y más oscura abajo y donde se juntan. C, E = centro y radios de la copa entera"""
    c, R = G(seed), random.Random(seed)
    vs, fs = ico(1)

    def dentro(p, k):  # cuánto se mete en las otras bolas (0 = nada)
        h = 0
        for j, (x, y, z, r, a) in enumerate(B):
            if j != k:
                d = math.sqrt(((p[0] - x) / r) ** 2 + ((p[1] - y) / (r * a)) ** 2 + ((p[2] - z) / r) ** 2)
                h = max(h, 1.3 - d)
        return h
    for k, (x, y, z, r, a) in enumerate(B):
        o, hid = len(c.V), []
        for q in vs:
            f = .86 * (1 + .34 * n3(q[0] * 1.4 + k * 3.7, q[1] * 1.4, q[2] * 1.4))
            p = (x + q[0] * r * f, y + q[1] * r * a * f * (1 if q[1] > 0 else .72), z + q[2] * r * f)
            i = c.v(*p)
            w = Vector(((p[0] - C[0]) / E[0], (p[1] - C[1]) / E[1], (p[2] - C[2]) / E[0]))
            nn = (Vector(q) * .62 + w * .5 + Vector((0, .12, 0))).normalized()
            c.N[i] = tuple(nn)
            h = dentro(p, k)
            hid.append(h > .42)
            t = .5 + .34 * q[1] + .3 * w.y - .55 * max(0, h) + R.uniform(-.06, .06)
            c.vc[i] = mix(FLOR[0], FLOR[1], t * 3) if t < .33 else mix(FLOR[1], FLOR[2], t * 3 - 1) if t < .66 else mix(FLOR[2], FLOR[3], t * 3 - 2)
        for f in fs:
            if not all(hid[i] for i in f):
                c.f([o + i for i in f], FLOR[2])
    return c


def arbol(seed, R0, alto_t, alto, radio, nh, nl, vox, tris, grano, giro=1.3, raiz=2.7, lean=(0, 0), curva=.16, bola=1., relleno=12, sub=2, cintura=.7, diag=False, limite=None, nudos=3, musgo=0.):
    """R0 radio al pie · alto_t altura a la que se abre · alto y radio de la copa · nh hebras · nl ramas grandes"""
    R = random.Random(seed)
    f1, f2 = R.uniform(0, 6), R.uniform(0, 6)
    A0 = Vector((math.sin(f1), 0, math.sin(f2))) * curva * R0

    def eje(y):
        t = max(0, y / alto_t)
        return Vector((lean[0] * t ** 1.5 + curva * R0 * math.sin(f1 + t * 5.2) - A0.x, y, lean[1] * t ** 1.5 + curva * R0 * math.sin(f2 + t * 4.4) - A0.z))
    ancho = [(-.1, 1.0), (0, 1.0), (.14, .9), (.34, cintura + .05), (.58, cintura), (.84, cintura + .1), (1.05, .94)]
    H_, puntas, finas = [], [], []
    ce = [eje(alto_t * k) for k in (-.05, .2, .45, .7, .92)]
    H_.append(hebra(ce, [R0 * k * cintura / .7 for k in (.7, .52, .42, .4, .46)], 12))
    for i in range(nh):
        a0 = (i // 2) * PI / 2 + PI / 4 + (i % 2 - .5) * .62 if diag else i * 2 * PI / nh
        a0 += R.uniform(-.14, .14) + f1 * (not diag)
        rs = R0 * R.uniform(.36, .46)
        L = R0 * raiz * R.uniform(.78, 1.12)
        q, r = [], []
        b = a0
        for u, y, k in ((1, -.24, .1), (.8, -.03, .2), (.62, .06, .38), (.47, .17, .58), (.36, .34, .82)):  # raíz
            b = a0 + R.uniform(-.2, .2) * u * 1.6 + math.sin(u * 7 + i * 2) * .14 * u
            q.append((math.cos(b) * L * u, y * R0, math.sin(b) * L * u))
            r.append(rs * k)
        for t in (.22, .42, .62, .82, .98):
            y = alto_t * t
            a = a0 + giro * t + R.uniform(-.08, .08)
            w = tramos(ancho, t)  # la hebra adelgaza con el tronco: si no, en la cintura se tapan los surcos y parece un tubo
            d = R0 * w - rs * w * .9
            e = eje(y)
            q.append((e.x + math.cos(a) * d, y, e.z + math.sin(a) * d))
            r.append(rs * w * (1.06 + R.uniform(-.14, .14)))
        H_.append(hebra(q, r, 26))
    for i in range(nh):  # raíces menudas entre las grandes
        a = (i + .5) * 2 * PI / nh + R.uniform(-.25, .25) + f1
        L = R0 * raiz * R.uniform(.5, .8)
        q = [(math.cos(a + w) * L * u, y * R0, math.sin(a + w) * L * u) for u, y, w in ((.3, .3, 0), (.52, .1, .1), (.75, .0, -.12), (1, -.18, .1))]
        H_.append(hebra(q, [R0 * k for k in (.2, .15, .1, .05)], 9))
    dh = alto - alto_t
    for i in range(nl):  # ramas grandes: quebradas, como las de un cerezo viejo
        a = i * 2 * PI / nl + R.uniform(-.22, .22) + f2
        L = radio * R.uniform(.78, .98)
        up = R.uniform(.86, 1.14)
        s0 = eje(alto_t * .8)
        T = eje(alto_t)
        q = [tuple(s0)]
        z = 1
        for u, y in ((.14, .06), (.34, .27), (.56, .38), (.78, .58), (1, .6)):
            z = -z
            b = a + z * R.uniform(.08, .24) * (1.1 - .4 * u)
            q.append((T.x + math.cos(b) * L * u, alto_t + dh * y * up + R.uniform(-.02, .02) * dh, T.z + math.sin(b) * L * u))
        rl = R0 * R.uniform(.4, .5) * (6 / (nl + 1)) ** .4
        S, r = hebra(q, [rl * k for k in (1.15, 1, .74, .52, .32, .12)], 18)
        H_.append((S, r))
        puntas += [(S[17], .24), (S[13] + Vector((0, .05 * dh, 0)), .24)]
        fu = Vector((math.cos(a), 0, math.sin(a)))  # faldones que cuelgan por fuera: rompen el borde de la copa
        for w, u, y, k in ((.24, .1, -.1, .15), (-.3, .02, -.07, .16), (.02, .19, -.03, .12)):
            puntas.append((S[17] + fu * radio * u + Vector((-fu.z, 0, fu.x)) * radio * w + Vector((0, dh * y, 0)), k * R.uniform(.85, 1.2)))
        for t, sd in ((7, 1), (10, -1), (13, 1), (8, -1))[:sub + 1]:
            o, ro = S[t], r[t]
            b = a + sd * R.uniform(.6, 1.05)
            l = L * R.uniform(.34, .5) * (1.15 - t / 30)
            up2 = dh * R.uniform(.06, .22)
            q = [tuple(o), (o.x + math.cos(b + .3 * sd) * l * .35, o.y + up2 * .25, o.z + math.sin(b + .3 * sd) * l * .35), (o.x + math.cos(b) * l * .7, o.y + up2 * .8, o.z + math.sin(b) * l * .7), (o.x + math.cos(b - .2 * sd) * l, o.y + up2, o.z + math.sin(b - .2 * sd) * l)]
            S2, r2 = hebra(q, [ro * .72, ro * .5, ro * .3, ro * .1], 9)
            (H_ if ro * .72 > vox * 1.5 else finas).append((S2, r2))
            puntas.append((S2[8], .21))
            for t2, s2 in ((4, 1), (6, -1)):
                o2 = S2[t2]
                b2 = b + s2 * R.uniform(.6, 1.1)
                l2 = l * R.uniform(.35, .55)
                e = Vector((o2.x + math.cos(b2) * l2, o2.y + dh * R.uniform(.04, .16), o2.z + math.sin(b2) * l2))
                finas.append(hebra([tuple(o2), tuple(o2.lerp(e, .5) + Vector((0, .02 * dh, 0))), tuple(e)], [r2[t2] * .7, r2[t2] * .42, r2[t2] * .12], 4))
                puntas.append((e, .155))
    K = []
    for i in range(nudos):
        t, a = .2 + .55 * i / max(1, nudos - 1) + R.uniform(-.05, .05), R.uniform(0, 6.28)
        e, d = eje(alto_t * t), R0 * tramos(ancho, t)
        K.append((e.x + math.cos(a) * d, e.y, e.z + math.sin(a) * d, R0 * R.uniform(.2, .32)))
    g = fundir(H_, vox, tris, grano, seed, K, limite, musgo)
    for S, r in finas:
        g.tube(S, r, 5, CORTEZA)
    for i, q in enumerate(g.V):  # las ramas finas, con normales redondas
        if i not in g.N:
            g.N[i] = None
    nn = {}
    for f in g.F:
        if g.N[f[0]] is None or f[0] in nn:
            a, b, c = (Vector(g.V[f[k]]) for k in range(3))
            w = (b - a).cross(c - a)
            for k in f:
                nn[k] = nn.get(k, Vector()) + w
    for k, w in nn.items():
        g.N[k] = tuple(w.normalized())
        g.vc[k] = mix(HONDO, CORTEZA, .45 + .4 * w.normalized().y)
    T = eje(alto_t)
    B = [(p.x, p.y + radio * k * .22, p.z, radio * k * bola * R.uniform(.86, 1.14), R.uniform(.6, .74)) for p, k in puntas]
    for i in range(relleno):  # corona
        a, u = i * 2.39996 + f1, math.sqrt((i + .4) / relleno)
        B.append((T.x + math.cos(a) * u * radio * .66, alto - dh * (.1 + .34 * u * u) + R.uniform(-.03, .03) * dh, T.z + math.sin(a) * u * radio * .66, radio * .235 * bola * R.uniform(.85, 1.2), R.uniform(.62, .78)))
    y0, y1 = min(b[1] for b in B), max(b[1] for b in B)
    return g, copa(seed + 1, B, (T.x, (y0 + y1) / 2 - .1 * dh, T.z), (radio, (y1 - y0) * .62 + radio * .1))


@pieza
def sakura_g():
    return arbol(41, 1.95, 5.4, 12.8, 9.4, 7, 6, .1, 5200, .34, giro=1.25, raiz=2.9, lean=(.7, -.3), curva=.2, musgo=1.6)


@pieza
def sakura_g2():
    return arbol(58, 1.75, 5.8, 12.4, 9.2, 6, 6, .1, 4800, .32, giro=-1.4, raiz=2.4, lean=(-1.3, -.5), curva=.26, musgo=1.4)


@pieza
def arbol_casa():
    """tronco colosal: cabe dentro del anillo de escaleras (3,4 m por los lados, más ancho en las diagonales)"""
    def limite(co):
        k = (co[:, 1] > .85) & (co[:, 1] < 15.2)
        for e in (0, 2):
            co[k, e] = co[k, e].clip(-3.36, 3.36)
    return arbol(73, 3.35, 14.2, 26.5, 12.8, 8, 6, .15, 9000, .5, giro=2.1, raiz=2.55, curva=.17, cintura=.66, relleno=15, sub=3, diag=True, limite=limite, nudos=5, musgo=3.4)


@pieza
def sakura_a():
    return arbol(83, .3, 1.75, 4.7, 2.35, 3, 4, .035, 900, .1, giro=1.5, raiz=2.5, lean=(.35, .1), curva=.5, bola=1.45, relleno=4, sub=1, nudos=1)


@pieza
def sakura_b():
    return arbol(97, .33, 2.1, 5.4, 2.6, 3, 5, .035, 1000, .1, giro=-1.3, raiz=2.4, lean=(-.45, .2), curva=.6, bola=1.4, relleno=4, sub=1, nudos=1)


@pieza
def arbusto():
    R = random.Random(101)
    B = [(R.uniform(-.42, .42), R.uniform(.16, .3), R.uniform(-.34, .34), R.uniform(.3, .46), .85) for _ in range(4)]
    c = copa(101, B, (0, .2, 0), (.8, .5))
    for i, k in c.vc.items():
        c.vc[i] = mix((.3, .4, .22), (.66, .73, .4), .5 + .45 * c.N[i][1])
    return G(1), c


@pieza
def hierba():
    c, R = G(103), random.Random(103)
    for i in range(11):
        a, r = R.uniform(0, 6.28), R.uniform(0, .3)
        x, z = math.cos(a) * r, math.sin(a) * r
        h, b = R.uniform(.18, .42), R.uniform(0, 6.28)
        col = mix(HIERBA, HIERBA2, R.random())
        ids = [c.v(x - math.cos(b) * .04, 0, z - math.sin(b) * .04), c.v(x + math.cos(b) * .04, 0, z + math.sin(b) * .04), c.v(x + math.cos(a) * h * .5, h, z + math.sin(a) * h * .5)]
        for k, j in enumerate(ids):
            c.N[j] = (0, 1, 0)
            c.vc[j] = col if k == 2 else mul(col, .7)
        c.f(ids, col)
        if i % 4 == 0:
            p = Vector((x + math.cos(a) * h * .5, h, z + math.sin(a) * h * .5))
            ids = [c.v(p.x + .06, p.y, p.z), c.v(p.x, p.y + .02, p.z + .06), c.v(p.x - .06, p.y, p.z), c.v(p.x, p.y + .02, p.z - .06)]
            for j in ids:
                c.N[j] = (0, 1, 0)
                c.vc[j] = (ROSA[1], (.98, .9, .6), ROSA[3])[i % 3]
            c.f(ids, ROSA[1])
    return G(1), c


# ======================================================================= huertos (29 dic 2026)
# Cada planta es una pieza suelta (el juego las dibuja por instancias) y tiene su versión rota, `_r`: lo que queda cuando la pisan o la cortan.
def lamina(g, b, a, largo, ancho, sube, cae, c0, c1, seg=2, pliegue=.25, nervio=1.16):
    """hoja con nervio: sale de b hacia el ángulo a, sube `sube` y se dobla `cae`; c0 en la base, c1 en la punta"""
    ca, sa = math.cos(a), math.sin(a)
    prev = None
    for i in range(seg + 1):
        t = i / seg
        r, y = largo * t, b[1] + sube * t - cae * t * t
        n = Vector((-(sube - 2 * cae * t) * ca, largo, -(sube - 2 * cae * t) * sa)).normalized()
        n = (n + Vector((0, .8, 0))).normalized()
        c = mix(c0, c1, t)
        w = ancho * math.sin(PI * (.16 + .84 * t)) ** .7 if i < seg else 0
        m = g.v(b[0] + ca * r, y, b[2] + sa * r)
        g.N[m], g.vc[m] = tuple(n), mul(c, nervio)
        if not w:
            g.f((prev[0], prev[1], m), c)
            g.f((prev[1], prev[2], m), c)
            break
        q = [m]
        for s in (-1, 1):
            j = g.v(b[0] + ca * r - sa * w * s, y + pliegue * w, b[2] + sa * r + ca * w * s)
            g.N[j], g.vc[j] = tuple((n + Vector((sa * s, 0, -ca * s)) * pliegue).normalized()), mul(c, .93)
            q.insert(0 if s < 0 else 2, j)
        if prev:
            g.f((prev[0], prev[1], q[1], q[0]), c)
            g.f((prev[1], prev[2], q[2], q[1]), c)
        prev = q
    return g


def redondo(g, fn):
    """normales suaves en lo que añada fn (cuerpos redondos)"""
    o = len(g.F)
    fn()
    n = {}
    for f in g.F[o:]:
        A, B, D = (Vector(g.V[i]) for i in f[:3])
        for i in f:
            n[i] = n.get(i, Vector()) + (B - A).cross(D - A)
    for i, w in n.items():
        if i not in g.N:
            g.N[i] = tuple(w.normalized()) if w.length > 1e-9 else (0, 1, 0)


COL0, COL1, COL2 = (.3, .45, .28), (.55, .68, .38), (.82, .88, .6)
CAL0, CAL1, CAL2 = (.72, .33, .1), (.93, .55, .17), (.98, .78, .42)
MAI0, MAI1, MAI2 = (.36, .5, .22), (.66, .74, .36), (.96, .8, .32)
ARR0, ARR1, ARR2 = (.6, .58, .28), (.87, .72, .34), (.98, .85, .5)
NAB0, NAB1, NAB2 = (.28, .48, .24), (.56, .72, .34), (.97, .95, .88)


@pieza
def col():
    g, R = G(301), random.Random(301)
    for i in range(6):
        lamina(g, (0, .02, 0), i * 1.047 + R.uniform(-.15, .15), R.uniform(.27, .33), .16, .16, .12, COL0, COL1, 2, .3, 1.3)
    for i in range(5):
        lamina(g, (0, .05, 0), i * 1.257 + .5, .19, .14, .27, .06, COL1, COL2, 2, .1, 1.2)
    vs, fs = ico(1)
    o = len(g.V)
    for q in vs:
        j = g.v(q[0] * .135, .19 + q[1] * .125, q[2] * .135)
        g.N[j], g.vc[j] = q, mix(COL1, COL2, .5 + .55 * q[1] + .16 * math.sin(6 * math.atan2(q[2], q[0])))
    for f in fs:
        if sum(vs[i][1] for i in f) > -.9:
            g.f([o + i for i in f], COL2)
    return g


@pieza
def col_r():
    g, R = G(302), random.Random(302)
    for i in range(6):
        a = i * 1.047 + R.uniform(-.3, .3)
        r = R.uniform(.05, .16)
        lamina(g, (math.cos(a) * r, .015, math.sin(a) * r), a + R.uniform(-.9, .9), R.uniform(.2, .32), .13, .05, .05, mul(COL0, .9), COL1 if i % 2 else COL2, 2, .16, 1.2)
    redondo(g, lambda: g.cyl(.06, .05, .05, 0, 0, 0, COL2, 6))
    return g


def gajos(g, i0, i1, fuera=(0, 0), giro=0., vuelca=0., dentro=False):
    """la calabaza, de gajo en gajo: 10 cortes que alternan lomo y surco"""
    PF = ((.15, .0), (.25, .1), (.235, .2), (.1, .265), (0., .245))
    M = Matrix.Translation((fuera[0], 0, fuera[1])) @ Matrix.Rotation(giro, 4, 'Y') @ Matrix.Rotation(vuelca, 4, 'X')
    rows = []
    for r, y in PF:
        row = []
        for i in range(i0, i1 + 1):
            a = 2 * PI * i / 10
            k = r * (1 if i % 2 else .84)
            q = M @ Vector((math.cos(a) * k, y - (.012 if i % 2 == 0 and y > .2 else 0), math.sin(a) * k))
            j = g.v(q.x, max(q.y, .004), q.z)
            g.vc[j] = mix(CAL0, CAL1, (.95 if i % 2 else .25) * (.55 + .45 * min(1, y / .2)))
            row.append(j)
        rows.append(row)
    for A, B in zip(rows, rows[1:]):
        for i in range(len(A) - 1):
            g.f((A[i], B[i], B[i + 1], A[i + 1]), CAL1)
    if dentro:  # la carne clara, por dentro
        m = M @ Vector((0, .1, 0))
        m = g.v(m.x, max(m.y, .02), m.z)
        g.vc[m] = CAL2
        for A, B in zip(rows, rows[1:]):
            for i in (0, len(A) - 1):
                g.f((m, A[i], B[i]) if i else (m, B[i], A[i]), CAL2)


@pieza
def calabaza():
    g, R = G(303), random.Random(303)
    redondo(g, lambda: gajos(g, 0, 10))
    redondo(g, lambda: g.tube([(0, .24, 0), (.02, .31, .01), (.07, .34, .02)], [.035, .024, .03], 4, NAB0))
    for i, a in enumerate((.4, 2.1, 3.7, 5.2)):
        x, z = math.cos(a) * .2, math.sin(a) * .2
        lamina(g, (x, .03, z), a, .3, .17, .22, .2, COL0, COL1, 2, .22, 1.25)
    x, z = .33, -.2
    for i in range(5):  # flor
        lamina(g, (x, .1, z), i * 1.257, .1, .04, .07, .02, (.95, .62, .14), (1., .85, .3), 1 + 1, .1, 1.)
    return g


@pieza
def calabaza_r():
    g = G(304)
    for i0, f, giro, v in ((0, (.16, .06), .3, -.5), (4, (-.17, .1), -.2, .45), (7, (.02, -.2), .5, .6)):
        redondo(g, lambda: gajos(g, i0, i0 + 3, f, giro, v, True))
    for a in (.9, 2.9, 4.6):
        lamina(g, (math.cos(a) * .12, .012, math.sin(a) * .12), a + .4, .3, .14, .04, .04, mul(COL0, .9), COL1, 2, .12, 1.2)
    n = 9  # pulpa en la tierra
    m = g.v(0, .03, 0)
    g.vc[m], g.N[m] = CAL2, (0, 1, 0)
    ring = []
    for i in range(n):
        r = .2 + .09 * math.sin(i * 2.4)
        j = g.v(math.cos(2 * PI * i / n) * r, .014, math.sin(2 * PI * i / n) * r)
        g.vc[j], g.N[j] = CAL1, (0, 1, 0)
        ring.append(j)
    for i in range(n):
        g.f((m, ring[(i + 1) % n], ring[i]), CAL2)
    return g


def mazorca(g, p, d, k=1.):
    p, d = Vector(p), Vector(d).normalized()
    redondo(g, lambda: g.tube([tuple(p + d * t * .24 * k) for t in (0, .35, .75, 1)], [.035 * k, .05 * k, .042 * k, .012 * k], 5, MAI2, colf=lambda q, t, i: mix((.9, .66, .2), (1., .88, .44), i % 2)))


@pieza
def maiz():
    g, R = G(305), random.Random(305)
    redondo(g, lambda: g.tube([(0, 0, 0), (.02, .5, .01), (-.01, 1.02, .02)], [.034, .028, .014], 4, MAI0, colf=lambda p, t, k: mix(MAI0, MAI1, t * .8)))
    for i in range(7):
        y = .12 + i * .125
        a = i * 2.75 + R.uniform(-.3, .3)
        L = (.42, .5, .54, .5, .44, .36, .28)[i]
        lamina(g, (.02 * math.cos(a), y, .02 * math.sin(a)), a, L, .05, .36, .5 if i < 5 else .34, MAI0, MAI1, 3, .3, 1.25)
    for y, a in ((.46, .6), (.62, 3.6)):
        d = (math.cos(a) * .45, 1, math.sin(a) * .45)
        mazorca(g, (math.cos(a) * .035, y, math.sin(a) * .035), d)
        for e in (-.7, .7):
            lamina(g, (math.cos(a) * .03, y - .02, math.sin(a) * .03), a + e, .1, .035, .2, .02, MAI1, (.8, .84, .5), 2, .2, 1.)
    for i in range(6):  # penacho
        lamina(g, (-.01, 1., .02), i * 1.05, .13, .016, .24, .08, ARR1, ARR2, 2, .1, 1.)
    return g


@pieza
def maiz_r():
    g, R = G(306), random.Random(306)
    redondo(g, lambda: g.tube([(0, 0, 0), (.015, .15, .01)], [.036, .034], 4, MAI1))
    redondo(g, lambda: g.tube([(.05, .06, .02), (.4, .035, .13), (.72, .03, .12)], [.03, .026, .014], 4, MAI0, colf=lambda p, t, k: mix(MAI0, MAI1, t)))
    for x, z, a in ((.2, .08, 1.5), (.35, .1, -1.1), (.5, .13, 1.), (.62, .12, -.5), (.02, 0, 2.7), (.02, 0, 4.1)):
        lamina(g, (x, .03, z), a, R.uniform(.28, .4), .05, .07, .07, mul(MAI0, .95), MAI1, 2, .2, 1.2)
    mazorca(g, (-.2, .05, -.12), (-.6, 0, .5), 1.05)
    return g


@pieza
def arroz():
    g, R = G(307), random.Random(307)
    for i in range(9):
        a = i * .698 + R.uniform(-.2, .2)
        r = .03 + .05 * (i % 3) / 2
        L, h = R.uniform(.16, .26), R.uniform(.5, .64)
        b = (math.cos(a) * r, 0, math.sin(a) * r)
        if i % 3 == 2:
            lamina(g, b, a, L * .9, .018, h * .9, h * .25, ARR0, MAI1, 2, .2, 1.1)
            continue
        P0 = [Vector((b[0] + math.cos(a) * L * t * t, h * (1.25 * t - .25 * t * t), b[2] + math.sin(a) * L * t * t)) for t in (0, .5, .92)]
        redondo(g, lambda: g.tube([tuple(q) for q in P0], [.011, .009, .007], 3, ARR0, cap=False, colf=lambda p, t, k: mix(ARR0, ARR1, t)))
        e = P0[-1]  # espiga vencida por el peso
        D = Vector((math.cos(a), 0, math.sin(a)))
        redondo(g, lambda: g.tube([tuple(e), tuple(e + D * .07 + Vector((0, .02, 0))), tuple(e + D * .15 - Vector((0, .04, 0))), tuple(e + D * .19 - Vector((0, .13, 0)))], [.012, .034, .034, .008], 4, ARR1, colf=lambda p, t, k: mix(ARR1, ARR2, (k % 2) * .8 + .1)))
    return g


@pieza
def arroz_r():
    g, R = G(308), random.Random(308)
    for i in range(7):  # rastrojo
        a, r = i * .9, .03 + .05 * (i % 3) / 2
        x, z = math.cos(a) * r, math.sin(a) * r
        redondo(g, lambda: g.tube([(x, 0, z), (x * 1.3, R.uniform(.07, .13), z * 1.3)], [.014, .013], 3, ARR1))
    for i in range(7):  # paja caída
        a = R.uniform(0, 6.28)
        r = R.uniform(.05, .2)
        lamina(g, (math.cos(a) * r, .02, math.sin(a) * r), a + R.uniform(-1.2, 1.2), R.uniform(.26, .4), .02, .05, .05, ARR1, ARR2, 2, .1, 1.1)
    return g


@pieza
def nabo():
    g, R = G(309), random.Random(309)
    redondo(g, lambda: g.tube([(0, -.02, 0), (0, .07, 0), (0, .12, 0)], [.085, .09, .05], 7, NAB2, colf=lambda p, t, k: mix(NAB2, (.75, .85, .55), t)))
    for i in range(8):
        a = i * .785 + R.uniform(-.2, .2)
        k = i % 2
        lamina(g, (math.cos(a) * .02, .11, math.sin(a) * .02), a, .2 + .08 * k, .058, .46 - .14 * k, .16 + .08 * k, NAB0, NAB1, 3, .28, 1.35)
    return g


@pieza
def nabo_r():
    g, R = G(310), random.Random(310)
    redondo(g, lambda: g.tube([(-.05, .075, .02), (.05, .08, 0), (.2, .055, -.05), (.36, .02, -.1)], [.05, .08, .055, .012], 7, NAB2, colf=lambda p, t, k: mix((.8, .88, .62), NAB2, t * 2)))
    for i in range(6):
        a = 3.1 + (i - 2.5) * .42
        lamina(g, (-.07, .06, .02), a, R.uniform(.24, .36), .055, .02, .06, NAB0, NAB1, 2, .15, 1.3)
    return g


def tierra(seed, alto, surcos, cols, borde):
    """bancal de 3,4 x 2,3: tierra labrada (tres caballones a lo largo de x, o llana) con su borde"""
    g = G(seed)
    X, Z = 1.62, 1.08
    nx, nz = 12, 18 if surcos else 8
    V = []
    for i in range(nx + 1):
        for k in range(nz + 1):
            x, z = -X + 2 * X * i / nx, -Z + 2 * Z * k / nz
            c = .5 + .5 * math.cos(z / .72 * 2 * PI) if surcos else .5
            e = min(1, (X - abs(x)) / .16) * min(1, (Z - abs(z)) / .12)  # se hunde hacia el borde
            y = .02 + e * (alto * c ** .8 + .025 * n3(x * 2.3, seed, z * 2.3))
            j = g.v(x + .03 * n3(x * 3, z * 3, 1), y, z + .03 * n3(z * 3, 2, x * 3))
            g.vc[j] = mix(cols[0], cols[1], min(1, .15 + .75 * c * e + .35 * n3(x * 1.7, 5, z * 1.7)))
            V.append(j)
    for i in range(nx):
        for k in range(nz):
            a, b = i * (nz + 1) + k, (i + 1) * (nz + 1) + k
            g.f((V[a], V[a + 1], V[b + 1], V[b]), cols[0], .06)
    borde(g)
    return g


@pieza
def bancal():
    def borde(g):  # troncos partidos y estacas
        R = random.Random(9)
        for s in (-1, 1):
            for i in range(2):
                g.tube([(-1.7 + 1.72 * i, .07, s * 1.13), (-.01 + 1.72 * i, .075, s * (1.13 + R.uniform(-.02, .02)))], [.075, .068], 6, CORT2, colf=lambda p, t, k: mix(CORT, CORT2, (k % 3) / 2))
            g.tube([(s * 1.68, .07, -1.12), (s * 1.68, .075, 1.12)], [.072, .068], 6, CORT2, colf=lambda p, t, k: mix(CORT, CORT2, (k % 3) / 2))
            for x in (-1.72, 0, 1.72):
                g.cyl(.045, .04, R.uniform(.2, .27), x, 0, s * 1.2, CORT3, 5)
    return tierra(311, .1, True, ((.4, .28, .2), (.62, .46, .33)), borde)


@pieza
def arrozal():
    def borde(g):  # caballete de barro con hierba
        n = 26
        P0 = []
        for i in range(n):
            a = 2 * PI * i / n
            c, s = math.cos(a), math.sin(a)
            k = (abs(c) ** 6 + abs(s) ** 6) ** (-1 / 6)
            P0.append((c * k * 1.64, s * k * 1.12, c, s))
        rows = [[], [], [], []]
        for i, (x, z, c, s) in enumerate(P0):
            for r, (o, y) in enumerate(((-.2, -.03), (.02, .17 + .025 * math.sin(i * 1.9)), (.13, .15), (.24, 0))):
                j = g.v(x + c * o, y, z + s * o)
                g.vc[j] = ((.45, .34, .24), HIERBA2, HIERBA, mul(HIERBA, .85))[r]
                rows[r].append(j)
        for A, B in zip(rows, rows[1:]):
            for i in range(n):
                g.f((A[i], A[(i + 1) % n], B[(i + 1) % n], B[i]), HIERBA)
    return tierra(313, .02, False, ((.46, .37, .25), (.62, .53, .35)), borde)


# ======================================================================= rocas y monte
@pieza
def roca_a():
    g = G(111)
    g.rock(1.15, 1.2, .95, 0, .45, 0, 5, (ROCA, ROCA2), 2, 9, MUSGO)
    g.rock(.6, .55, .5, -.75, .25, .55, 6, (ROCA, ROCA2), 1, 6, MUSGO)
    return g


@pieza
def roca_b():
    g = G(113)
    g.rock(.75, .62, .65, 0, .22, 0, 8, (ROCA, ROCA2), 1, 6, MUSGO)
    g.rock(.4, .35, .36, .55, .14, .3, 9, (ROCA2, ROCA), 1, 5, MUSGO)
    return g


@pieza
def monte():
    g, R = G(127), random.Random(127)
    for i, (x, z, rx, ry, rz) in enumerate(((-6.6, .8, 3.0, 5.4, 2.4), (-3.6, 1.3, 2.9, 8.2, 2.4), (-1.9, 1.7, 1.8, 7.0, 2.0), (2.0, 1.6, 2.2, 8.6, 2.2), (4.6, 1.1, 2.7, 6.6, 2.3), (7.0, .8, 2.3, 4.6, 2.1), (-.2, 2.3, 2.6, 6.4, 1.8), (-5.0, -.6, 1.6, 2.6, 1.2), (3.6, -.5, 1.5, 2.8, 1.2), (6.4, -.7, 1.5, 1.8, 1.1), (-7.8, -.4, 1.2, 2.0, 1.0))):
        g.rock(rx, ry, rz, x, 0, z, 200 + i, (ROCA, ROCA2), 2, 11, MUSGO)
    c = G(128)
    for i in range(16):
        x, z = R.uniform(-7.5, 7.5), R.uniform(-.4, 2.2)
        if abs(x + .2) < 1.4:
            continue
        r = R.uniform(.45, .95)
        y = 1.2 + (5.2 - abs(x) * .35) * R.uniform(.35, 1.1)
        vs, fs = ico(1)
        o = len(c.V)
        for q in vs:
            j = c.v(x + q[0] * r * 1.2, y + q[1] * r * .8, z - .5 + q[2] * r)
            c.N[j] = q
            c.vc[j] = mix((.31, .42, .24), (.6, .69, .36), .5 + .5 * q[1])
        for f in fs:
            c.f([o + i2 for i2 in f], HIERBA)
    return g, c


def islote(seed, r, alto, con_arbol):
    """isla pequeña del fondo: solo se ve de lejos"""
    g, c, R = G(seed), G(seed + 1), random.Random(seed)
    n = 14
    O = [(math.cos(2 * PI * i / n) * r * R.uniform(.8, 1.15), math.sin(2 * PI * i / n) * r * R.uniform(.7, 1.0)) for i in range(n)]
    prev = None
    for k, (s, y) in enumerate(((1, 0), (1.02, -.5), (.86, -alto * .3), (.55, -alto * .65), (.12, -alto))):
        ring = [g.v(x * s * R.uniform(.92, 1.08), y + R.uniform(-.2, .2) * (k > 1), z * s * R.uniform(.92, 1.08)) for x, z in O]
        if prev:
            for i in range(n):
                g.f((prev[i], prev[(i + 1) % n], ring[(i + 1) % n], ring[i]), mix(MUSGO if k == 1 else ROCA, ROCA2, R.random() * (k > 1)), .08)
        else:
            m = g.v(0, .5, 0)
            for i in range(n):
                g.f((m, ring[(i + 1) % n], ring[i]), mix(HIERBA, HIERBA2, R.random()))
        prev = ring
    for i in range(4):
        a = R.uniform(0, 6.28)
        g.rock(r * .28, r * .3, r * .25, math.cos(a) * r * .5, .2, math.sin(a) * r * .4, seed + i, (ROCA, ROCA2), 1, 6, MUSGO)
    if con_arbol:
        t, h = arbol(seed + 7, .34, 2, 5.4, 2.7, 3, 4, .07, 320, .14, giro=1.2, raiz=2, lean=(.4, .1), curva=.5, bola=1.5, relleno=3, sub=0, nudos=0)
        M = Matrix.Translation((r * .1, .3, 0)) @ Matrix.Scale(r / 4.2, 4)
        g.add(t, M)
        c.add(h, M)
        nn = {}
        for f in g.F:
            A, B, D = (Vector(g.V[f[k]]) for k in range(3))
            for i in f:
                nn[i] = nn.get(i, Vector()) + (B - A).cross(D - A)
        for i, w in nn.items():
            g.N.setdefault(i, tuple(w.normalized()))
    return g, c


@pieza
def islote_a():
    return islote(131, 4.6, 8, True)


@pieza
def islote_b():
    return islote(139, 3.4, 6, False)


# ======================================================================= terreno
CAM = {
    'aldea': [(2.4, [(3.2, -15.4), (9, -14.5), (16, -13.3), (24, -13), (31.5, -13), (36, -12.5)]), (2.0, [(9, -14.5), (9.5, -20), (16, -22), (23, -22), (27, -21), (31, -20), (32.5, -13)]),
              (2.0, [(9.5, -20), (8, -25), (5, -26.2)]), (2.3, [(9, -14.5), (6, -9), (5.8, -3), (6, 2), (5, 4.4), (2.9, 4.4)]), (1.9, [(6, 2), (8.6, 7.4)]), (2.0, [(13, -10), (12.6, -4), (12, .6), (12.2, 5.6)]),
              (1.7, [(20.2, -8.8), (19, -5), (18.2, 0), (20, 3.6)]), (1.6, [(20.2, -8.2), (26, -7.2), (32.4, -8.6)]), (1.6, [(32.4, -8.6), (33.6, -2), (33.6, 2)]), (1.5, [(16, -22), (19, -24.4), (24, -24.6)])],
    'pagoda': [(2.6, [(7.2, 14.8), (4.6, 18.4)]), (2.3, [(-7.4, 20.4), (4.6, 19.6), (13.6, 18.4)]), (3.0, [(4.6, 23.6), (4.6, 27)]), (2.8, [(-3.6, 27.6), (4, 26.8), (12.2, 27.6)]), (2.0, [(13.6, 23.5), (12.2, 28)])],
    'huertos': [(2.1, [(-13.8, 11.4), (-17, 12.2), (-20.2, 13.6)]), (2.0, [(-14.4, 20.4), (-15.4, 17), (-16, 12.6)]), (1.8, [(-20.2, 11.8), (-24.4, 9.2)]), (1.6, [(-20.2, 12.8), (-26, 14.9), (-32, 14.7), (-35, 13.6)]),
                (1.8, [(-20.2, 17.4), (-21.4, 21.6)]), (1.6, [(-21.4, 21), (-26, 21), (-32, 21), (-34.4, 21.6)]), (1.8, [(-21.4, 25.4), (-22.2, 29.4)]), (1.6, [(-22, 28.9), (-28, 28.8), (-34.4, 28.6)]), (1.4, [(-18, 23), (-20.6, 23)])],
    'arbol': [(2.2, [(-11, -15.4), (-15, -15), (-20.4, -13)]), (2.1, [(-14, -16), (-14.2, -21), (-13, -27)]), (1.9, [(-14.4, -21), (-20, -21.4), (-27, -25), (-33.6, -25.6)]), (2.0, [(-20, -12), (-21, -8), (-24.4, -5.2)]),
              (1.8, [(-24.4, -6), (-32, -8), (-35, -14), (-36, -22), (-33.6, -25.6)])],
}


def dseg(x, z, a, b):
    dx, dz = b[0] - a[0], b[1] - a[1]
    t = max(0, min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)))
    return math.hypot(x - a[0] - dx * t, z - a[1] - dz * t)


def en_poli(p, x, z):
    c = False
    j = len(p) - 1
    for i in range(len(p)):
        if (p[i][1] > z) != (p[j][1] > z) and x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]:
            c = not c
        j = i
    return c


def isla(I, k):
    g, R = G(300 + k), random.Random(300 + k)
    O = [tuple(q) for q in I['out']]
    ter, cuts = I['ter'], [c for c in PL['cuts'] if c['i'] == k]
    mo = I.get('mound')
    OCT = [(mo['x'] + a * mo['r'], mo['z'] + b * mo['r']) for a, b in ((1, .5), (.5, 1), (-.5, 1), (-1, .5), (-1, -.5), (-.5, -1), (.5, -1), (1, -.5))] if mo else None

    def nivel(x, z):
        y = I['base']
        for t in ter:
            if t['x0'] < x < t['x1'] and t['z0'] < z < t['z1']:
                y = max(y, t['y'])
        for c in cuts:
            if c['x0'] < x < c['x1'] and c['z0'] < z < c['z1']:
                y -= PL['cutd']
        if OCT and en_poli(OCT, x, z):
            y = mo['y']
        return y

    def tipo(x, z, y):  # de qué es el muro que sube hasta y
        if mo and y == mo['y'] and en_poli(OCT, x, z):
            return 'piedra'
        for t in ter:
            if abs(t['y'] - y) < .6 and t['x0'] - .01 <= x <= t['x1'] + .01 and t['z0'] - .01 <= z <= t['z1'] + .01:
                return t['k']
        return 'tierra'
    # --- puntos y aristas obligadas
    pts, eds = [], []

    def linea(L, cerrada=False, paso=.7):
        q = []
        n = len(L) if cerrada else len(L) - 1
        for i in range(n):
            a, b = L[i], L[(i + 1) % len(L)]
            m = max(1, round(math.hypot(b[0] - a[0], b[1] - a[1]) / paso))
            q += [(a[0] + (b[0] - a[0]) * j / m, a[1] + (b[1] - a[1]) * j / m) for j in range(m)]
        if not cerrada:
            q.append(L[-1])
        o = len(pts)
        pts.extend(q)
        for i in range(len(q) - (0 if cerrada else 1)):
            eds.append((o + i, o + (i + 1) % len(q)))
    linea(O, True)
    for t in ter:
        linea([(t['x0'], t['z0']), (t['x1'], t['z0']), (t['x1'], t['z1']), (t['x0'], t['z1'])], True)
    for c in cuts:
        linea([(c['x0'], c['z0']), (c['x1'], c['z0']), (c['x1'], c['z1']), (c['x0'], c['z1'])], True)
    if OCT:
        linea(OCT, True)
    fijos = list(pts)
    xs, zs = [q[0] for q in O], [q[1] for q in O]
    st = .68
    grid = {}
    for q in fijos:
        grid.setdefault((int(q[0] // 1), int(q[1] // 1)), []).append(q)
    z = min(zs)
    while z < max(zs):
        x = min(xs)
        while x < max(xs):
            u, w = x + R.uniform(-.2, .2), z + R.uniform(-.2, .2)
            if en_poli(O, u, w) and not any(math.hypot(q[0] - u, q[1] - w) < .4 for a in (-1, 0, 1) for b in (-1, 0, 1) for q in grid.get((int(u // 1) + a, int(w // 1) + b), ())):
                pts.append((u, w))
            x += st
        z += st
    vs, es, fs, *_ = geometry.delaunay_2d_cdt([Vector(q) for q in pts], eds, [], 0, 1e-4)
    vs = [(q.x, q.y) for q in vs]
    # --- color del suelo
    arb = [(p['x'], p['z'], 7.5 if p['n'].startswith('sakura_g') else 9 if p['n'] == 'arbol_casa' else 2.6) for p in PL['P'] if p['n'].startswith('sakura') or p['n'] == 'arbol_casa']
    cam = CAM[I['id']]
    losa = I['id'] == 'pagoda'

    def color(x, z, y):
        m = n3(x, 0, z, .28) * .9 + n3(x, 5, z, .9) * .4
        c = mix(HIERBA, HIERBA2, .5 + m)
        c = mix(c, SECA, max(0, n3(x, 9, z, .16) * 1.5))
        d = min((min(dseg(x, z, L[i], L[i + 1]) for i in range(len(L) - 1)) - w / 2 for w, L in cam), default=9)
        d += n3(x, 2, z, .8) * .5
        if I['id'] == 'aldea' and y == 10 and 4 < x < 19 and -21 < z < -9:
            d = min(d, max(abs(x - 11) - 5.6, abs(z + 14.6) - 4.4) + n3(x, 3, z, .5))  # plaza
        if d < .7:
            q = mix(CAMINO, CAMINO2, .5 + n3(x, 4, z, .7))
            if losa:
                q = mix(PIE2, PIE, .5 + n3(x, 4, z, 1.6))
            c = mix(q, c, max(0, (d + .15) / .85))
        for ax, az, r in arb:
            e = math.hypot(x - ax, z - az) / r
            if e < 1:
                c = mix(c, ROSA[1], max(0, (1 - e) * .75 + n3(x, 7, z, 1.2) * .45) * .62)
        if any(q['x0'] - .02 < x < q['x1'] + .02 and q['z0'] < z < q['z1'] for q in cuts) and y < round(y + .3) - .2:
            c = mix((.55, .53, .5), (.68, .64, .57), .5 + n3(x, 1, z, 1.3))
        return c
    # --- tapas
    lados, idx = {}, {}
    for f in fs:
        cx, cz = sum(vs[i][0] for i in f) / 3, sum(vs[i][1] for i in f) / 3
        if not en_poli(O, cx, cz):
            continue
        y = nivel(cx, cz)
        q = []
        for i in f:
            if (i, y) not in idx:
                idx[(i, y)] = g.v(vs[i][0], y, vs[i][1])
                g.vc[idx[(i, y)]] = color(vs[i][0], vs[i][1], y)
            q.append(idx[(i, y)])
        a, b, c = [vs[i] for i in f]
        if (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0:
            q.reverse()
        g.f(q, HIERBA, 0)
        for i in range(3):
            lados.setdefault(tuple(sorted((f[i], f[(i + 1) % 3]))), []).append((y, cx, cz))
    # --- muros entre niveles
    for (i, j), L in lados.items():
        if len(L) < 2 or L[0][0] == L[1][0]:
            continue
        lo, hi = sorted(L)
        a, b = vs[i], vs[j]
        mx, mz = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
        n = Vector((lo[1] - mx, 0, lo[2] - mz))
        e = Vector((b[0] - a[0], 0, b[1] - a[1]))
        L1 = e.length
        e.normalize()
        n = (n - e * n.dot(e)).normalized()
        k2 = tipo(mx - n.x * .05, mz - n.z * .05, hi[0]) if hi[0] - lo[0] > .8 else 'tierra'
        base = {'madera': MAD3, 'piedra': PIE3, 'roca': ROCA2, 'tierra': (.52, .42, .31)}[k2]
        cara(g, [(a[0], lo[0], a[1]), (b[0], lo[0], b[1]), (b[0], hi[0], b[1]), (a[0], hi[0], a[1])], base, (mx - n.x, lo[0], mz - n.z))
        yaw = math.degrees(math.atan2(n.x, n.z))
        h = hi[0] - lo[0]
        if k2 == 'madera':  # empalizada de troncos con dos travesaños
            m = max(1, round(L1 / .36))
            for q in range(m):
                t = (q + .5) / m
                g.box(L1 / m * .92, h + R.uniform(-.02, .1), .16, a[0] + (b[0] - a[0]) * t + n.x * .05, lo[0], a[1] + (b[1] - a[1]) * t + n.z * .05, mix(MAD, MAD2, R.random()), yaw=yaw)
            for yy in (.35, h - .4):
                g.box(L1 + .06, .14, .12, mx + n.x * .16, lo[0] + yy, mz + n.z * .16, MAD3, yaw=yaw)
        elif k2 in ('piedra', 'roca'):
            rows = max(1, round(h / (.5 if k2 == 'piedra' else .95)))
            for r in range(rows):
                t = .5 + (.22 if r % 2 else -.22) * (k2 == 'piedra')
                hh = h / rows
                pr = R.uniform(.05, .17) if k2 == 'piedra' else R.uniform(.05, .38)
                c = mix(PIE, PIE3, R.random()) if k2 == 'piedra' else mix(ROCA, ROCA3, R.random())
                if r == rows - 1 and R.random() < .55 or R.random() < .12:
                    c = mix(c, MUSGO, .65)
                g.box(L1 * R.uniform(.92, 1.1), hh * .96, pr * 2, a[0] + (b[0] - a[0]) * t, lo[0] + r * hh, a[1] + (b[1] - a[1]) * t, c, yaw=yaw + R.uniform(-5, 5) * (k2 == 'roca'), roll=R.uniform(-2, 2))
        elif h < .8:  # orilla del arroyo
            if R.random() < .75:
                r = R.uniform(.16, .34)
                g.rock(r * 1.2, r * .8, r, mx + n.x * .12, hi[0] - .24, mz + n.z * .12, R.randrange(9999), (PIE2, PIE), 0, 3, MUSGO)
    # --- acantilado: bloques que se meten hacia dentro al bajar
    tx, tz = I['tip']
    D = I['depth']
    Q = [((0, 1.0)), (-.3, 1.012), (-1.3, .995), (-2.7, .985), (-4.4, .955), (-6.6, .89), (-9, .76), (-.72 * D, .56), (-.86 * D, .34), (-D, .1)]
    n = len(O)
    per = 0
    cel = []
    for i in range(n):
        cel.append(per)
        per += math.hypot(O[(i + 1) % n][0] - O[i][0], O[(i + 1) % n][1] - O[i][1])
    HR = {}

    def bloque(u, y):  # cuánto se mete cada bloque de roca
        k3 = (int(u / 2.3 + (int(y / 2.6) % 2) * .5), int(y / 2.6))
        if k3 not in HR:
            HR[k3] = R.random()
        return HR[k3]
    prev = None
    for r, (dy, s) in enumerate(Q):
        ring = []
        for i, (x, z) in enumerate(O):
            y = nivel(x + (tx - x) * .02, z + (tz - z) * .02) if r < 2 else I['base']
            y0 = y + dy
            q = s
            if r > 1:
                dist = math.hypot(x - tx, z - tz)
                q -= (bloque(cel[i], y0) * 1.0 + .35 * (n3(x, y0, z, .5) + .5)) / dist * (1 if r > 2 else .4)
                y0 += n3(x * .3, r, z * .3, 1) * min(1.4, r * .25)
            ring.append(g.v(tx + (x - tx) * q, y0, tz + (z - tz) * q))
        if prev:
            for i in range(n):
                k2 = (i + 1) % n
                p = g.V[prev[i]]
                m = bloque(cel[i], p[1])
                c = mix(mix(ROCA, ROCA2, m), ROCA3, .25 * (n3(p[0], p[1], p[2], .6) + .5))
                if r <= 2:
                    c = mix(c, MUSGO if r > 1 else HIERBA, .85 if r == 1 else .5 + n3(p[0], 0, p[2], .5))
                elif r < 6 and n3(p[0], p[1] * .15, p[2], .45) > .22:
                    c = mix(c, MUSGO, .55)
                y = (p[1] + g.V[ring[i]][1]) / 2
                c = mix(c, (.93, .87, .89), max(0, min(.8, (4.5 - y) / 9)))  # se pierde en las nubes
                g.f((prev[i], prev[k2], ring[k2], ring[i]), c, .06)
        prev = ring
    lejos = [(b['a'][0], b['a'][2]) for b in PL['bridges']] + [(b['b'][0], b['b'][2]) for b in PL['bridges']]
    i = 0
    while i < n:  # peñascos y raíces colgando del borde
        x, z = O[i]
        i += R.randrange(4, 9)
        if any(math.hypot(x - a, z - b) < 2.4 for a, b in lejos) or any(c['x0'] - 1 < x < c['x1'] + 1 and z < c['z1'] for c in cuts):
            continue
        y = nivel(x + (tx - x) * .03, z + (tz - z) * .03)
        r = R.uniform(.5, 1.15)
        g.rock(r * 1.15, r * .95, r, x, y - r * .85, z, R.randrange(9999), (ROCA, ROCA2), 1, 7, MUSGO)
        if R.random() < .7:
            a = math.atan2(z - tz, x - tx) + R.uniform(-.08, .08)
            d = math.hypot(x - tx, z - tz)
            L = R.uniform(1.6, 4.2)
            q = [(tx + math.cos(a) * (d - .4), y + .02, tz + math.sin(a) * (d - .4)), (tx + math.cos(a) * (d + .28), y - .2, tz + math.sin(a) * (d + .28)), (tx + math.cos(a + .02) * (d + .22), y - L * .5, tz + math.sin(a + .02) * (d + .22)), (tx + math.cos(a + .03) * (d - .1), y - L, tz + math.sin(a + .03) * (d - .1))]
            g.tube(spline(q, 5), [.09, .1, .08, .05, .02], 4, mix(CORT, MUSGO, R.random() * .7), cap=False)
    # --- sombra con las casas y objetos puestos
    V, F = [], []
    for b in PL['boxes']:
        if b[4] > 24 or b[1] < min(xs) or b[0] > max(xs) or b[3] < min(zs) or b[2] > max(zs):
            continue
        o = len(V)
        V += [(x, y, z) for x in b[:2] for y in b[4:6] for z in b[2:4]]
        F += [tuple(o + i for i in q) for q in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3))]
    g.ao(2.4, 18, ground=False, extra=(V, F), k=.72)
    return g


# ======================================================================= todo junto
COLGADAS = {'puente_tramo', 'tablon', 'balcon', 'pilote', 'peldano_piedra', 'peldano_madera', 'barco', 'rueda', 'apoyo', 'farolillo', 'plancha'}


def todas(solo=None):
    out = []
    t0 = time.time()
    quiero = lambda n: not solo or n in solo
    for n in sorted(os.listdir(os.path.join(H, '.build', 'sculta'))):
        if n.endswith('.glb') and quiero(n[:-4]):
            g = leer_glb(os.path.join(H, '.build', 'sculta', n))
            g.ao(1.1, 16, ground=n[:-4] not in COLGADAS, k=.7)
            out.append((n[:-4], g))
    print('sculta', round(time.time() - t0, 1), 's')
    for n, fn in P.items():
        if not quiero(n):
            continue
        g = fn()
        c = None
        if isinstance(g, tuple):
            g, c = g
        if g.F:
            g.ao(3.0 if n in ('arbol_casa', 'sakura_g', 'sakura_g2', 'monte') else 1.9, 16, k=.75)
            out.append((n, g))
        if c and c.F:
            out.append((n + '~copa', c))
        print(n, round(time.time() - t0, 1), 's')
    for k, I in enumerate(PL['isles']):
        if quiero('isla_' + I['id']):
            out.append(('isla_' + I['id'], isla(I, k)))
            print(I['id'], round(time.time() - t0, 1), 's')
    return out


def hoja(L, out, name='hoja', cols=6, ancho=1500, eje=(-1, -1.35, .9)):
    """imagen de repaso con Workbench: cada pieza en su cuadro"""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'BLENDER_WORKBENCH'
    sh = sc.display.shading
    sh.light, sh.color_type, sh.show_cavity, sh.show_object_outline = 'STUDIO', 'VERTEX', False, True
    sc.view_settings.view_transform = 'Standard'
    gr = {}
    for n, g in L:
        gr.setdefault(n.split('~')[0], []).append(g)
    k = 0
    rows = math.ceil(len(gr) / cols)
    for n, gs in gr.items():
        lo = [min(min(v[i] for v in g.V) for g in gs) for i in range(3)]
        hi = [max(max(v[i] for v in g.V) for g in gs) for i in range(3)]
        S = 1.55 / max(math.hypot(hi[0] - lo[0], hi[2] - lo[2]), hi[1] - lo[1])
        ox, oz = (k % cols) * 2, -(k // cols) * 2
        for g in gs:
            T = g.bake()
            me = bpy.data.meshes.new(n)
            V = []
            C = []
            for t in T:
                for i, c in t:
                    p = g.V[i]
                    V.append((p[0] - (lo[0] + hi[0]) / 2, -(p[2] - (lo[2] + hi[2]) / 2), p[1] - (lo[1] + hi[1]) / 2))
                    C.append(c)
            me.from_pydata(V, [], [(i, i + 1, i + 2) for i in range(0, len(V), 3)])
            at = me.color_attributes.new('Col', 'BYTE_COLOR', 'CORNER')
            for i, c in enumerate(C):
                at.data[i].color_srgb = (*c, 1)
            o = bpy.data.objects.new(n, me)
            o.scale = (S, S, S)
            sc.collection.objects.link(o)
            o['q'] = (ox, oz)
            if g.N:
                me.normals_split_custom_set([g.N.get(i, (0, 1, 0)) and Vector((g.N[i][0], -g.N[i][2], g.N[i][1])) for t in T for i, _ in t])
        k += 1
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    sc.collection.objects.link(cam)
    sc.camera = cam
    d = Vector(eje).normalized()
    cam.data.type = 'ORTHO'
    q = (-d).to_track_quat('-Z', 'Y')
    q = d.to_track_quat('Z', 'Y')
    cam.rotation_euler = q.to_euler()
    ex, ey = q @ Vector((1, 0, 0)), q @ Vector((0, 1, 0))
    for o in sc.objects:
        if 'q' in o:
            o.location = ex * o['q'][0] + ey * o['q'][1]
    c = ex * (cols - 1) + ey * -(rows - 1)
    cam.location = c + d * 60
    cam.data.clip_end = 200
    cam.data.ortho_scale = 2 * max(cols, rows)
    sc.render.resolution_x, sc.render.resolution_y = ancho, int(ancho * rows / cols)
    sc.world = bpy.data.worlds.new('w')
    sc.render.film_transparent = False
    sc.render.filepath = os.path.join(out, name + '.png')
    bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    A = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    O = dict(a.split('=', 1) for a in A if '=' in a)
    solo = O['solo'].split(',') if 'solo' in O else None
    L = todas(solo)
    if not solo:
        os.makedirs(os.path.join(ROOT, 'models', 'cerezos'), exist_ok=True)
        empaquetar(L, os.path.join(ROOT, 'models', 'cerezos', 'cerezos.glb'))
    if 'hoja' in O:
        os.makedirs(O['hoja'], exist_ok=True)
        hoja(L, O['hoja'], O.get('nombre', 'hoja'), int(O.get('cols', 6)))
