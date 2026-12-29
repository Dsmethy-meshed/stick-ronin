"""Pincel de tinta de todos los efectos (ficha 02-DOCS/wiki/ftd/vfx-tinta.md). Todo sale de aquí por código: no hay imágenes de otros.
   python tools/vfx/tinta.py            escribe assets/vfx/tinta/trazo.webp y manchas.webp
   python tools/vfx/tinta.py --ver X.png  además pinta las dos en color sobre papel, para mirarlas
Canales (iguales en las dos): R = tinta que queda (el efecto se seca borrando primero lo que tiene poca) · G = negro · B = tono (0 carmesí, 1 bermellón).
   Los dibujos 32 a 43 (láminas del 27 dic 2026) son de luz: G es lo que quema."""
import sys
from pathlib import Path
import numpy as np
from scipy.ndimage import gaussian_filter as G, zoom, map_coordinates
from PIL import Image

OUT = Path(__file__).resolve().parents[2] / 'assets/vfx/tinta'
S = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
rng = np.random.default_rng(7)


def noise(h, w, cy, cx, wrap=False):
    """ruido suave en [0,1]; wrap: se repite a lo largo (eje x)"""
    g = rng.random((cy + 3, cx + (0 if wrap else 3)))
    if wrap: g = np.concatenate([g, g[:, :3]], 1)
    y, x = np.mgrid[0:h, 0:w]
    return np.clip(map_coordinates(g, [y / h * cy + 1, x / w * cx + (0 if wrap else 1)], order=2, mode='wrap' if wrap else 'nearest'), 0, 1)


def bristles(h, w, n, dry, wrap, black=.3):
    """cerdas a lo largo de x: cada una con su grosor, su carga de tinta y sus cortes. Devuelve tinta, negro y tono"""
    ink = np.zeros((h, w)); blk = np.zeros((h, w)); ton = np.zeros((h, w)); y = np.arange(h)[:, None]; x = np.arange(w)[None]
    for i in range(n):
        c = rng.random() * h; r = h / n * rng.uniform(.5, 2.1) * (2.4 if rng.random() < .12 else 1)
        k = 2 * np.pi / w; wob = sum(rng.normal() * h * .006 * np.sin(k * f * x + rng.random() * 6.3) for f in (1, 2, 3))
        load = rng.uniform(.35, 1) ** dry
        cut = noise(1, w, 1, int(rng.integers(5, 26)), wrap)[0][None]
        a = max(0, int(c - r * 2 - h * .04)); z = min(h, int(c + r * 2 + h * .04) + 2); w_ = slice(a, z)
        l = np.clip(load * (.55 + .75 * cut), 0, 1) * np.exp(-((y[w_] - c - wob) / r) ** 4)
        m = l > ink[w_]; b = rng.random() < black; t = np.clip(rng.normal(.62, .3), 0, 1)
        ink[w_][m] = l[m]; blk[w_][m] = float(b); ton[w_][m] = t
    return ink, G(blk, (.8, 2)), G(ton, (1, 3))


def trazo(h=256, w=1024):
    """la pincelada de las armas. x a lo largo (se repite), y del mango (0) al filo (h). El negro se junta en el filo, por dentro y en alguna veta"""
    q = 2; ink, blk, ton = bristles(h * q, w * q, 150, .9, True, .1)
    v = np.linspace(0, 1, h * q)[:, None]
    e = np.zeros_like(ink); a, b, _ = bristles(h * q, w * q, 190, .7, True, .0)
    n1 = noise(h * q, w * q, 3, 7, True); band = lambda c, r: np.exp(-((v - c - (n1 - .5) * .07) / r) ** 2)
    e = np.clip(band(.9, .05) * 1.15 + band(.3, .05) * .8 + band(.62, .03) * .75 * (n1 > .5), 0, 1) * a
    blk = np.clip(np.maximum(blk * .9, S(.32, .6, e)), 0, 1)
    ink = np.clip(ink * (.72 + .4 * S(0, .5, v)) + .1 * noise(h * q, w * q, 20, 9, True) + e * .3, 0, 1)
    ton = np.clip(ton * (.55 + .55 * band(.72, .2)) + .1, 0, 1)
    return pack(ink, blk, ton, q)


def pack(*c):
    *c, q = c
    f = lambda a: np.clip(zoom(G(a, q * .35), 1 / q, order=1), 0, 1)
    return np.stack([f(a) for a in c], -1)


Q = 512
yy, xx = np.mgrid[0:Q, 0:Q]; X = (xx + .5) / Q * 2 - 1; Y = 1 - (yy + .5) / Q * 2; RR = np.hypot(X, Y); AA = np.arctan2(Y, X)


class C:
    """un dibujo de la hoja de manchas: se le van sumando gotas y trazos"""
    def __init__(s): s.i = np.zeros((Q, Q)); s.k = np.zeros((Q, Q)); s.t = np.full((Q, Q), .6); s.w = (slice(None), slice(None))
    def put(s, l, k=0., t=.7):
        w = s.w; s.w = (slice(None), slice(None)); m = l > s.i[w]; s.i[w][m] = l[m]
        for a, q in ((s.k, k), (s.t, t)): a[w][m] = q[m] if np.ndim(q) else q
        return s
    def win(s, x0, y0, x1, y1):
        """solo se calcula el trocito de imagen que toca"""
        f = lambda v: int(np.clip((v + 1) / 2 * Q, 0, Q)); s.w = (slice(f(-y1), f(-y0) + 1), slice(f(x0), f(x1) + 1)); return X[s.w], Y[s.w]
    def drop(s, x, y, r, k=0., t=.7, l=1.):
        """gota: redonda pero nunca perfecta"""
        X, Y = s.win(x - r * 1.5, y - r * 1.5, x + r * 1.5, y + r * 1.5); p = rng.random(3) * 6.3; a = np.arctan2(Y - y, X - x); d = np.hypot(X - x, Y - y) / (r * (1 + .14 * np.sin(2 * a + p[0]) + .1 * np.sin(3 * a + p[1]) + .05 * np.sin(7 * a + p[2])))
        return s.put(np.clip(1.6 - d ** 7, 0, 1) * l, k, t)
    def line(s, x0, y0, x1, y1, r0, r1, k=0., t=.7, l=1., dry=0., bow=0.):
        """trazo de x0,y0 a x1,y1, con grosor r0→r1 y pincel seco hacia el final"""
        g = max(r0, r1) * 1.3 + abs(bow) + .01; X, Y = s.win(min(x0, x1) - g, min(y0, y1) - g, max(x0, x1) + g, max(y0, y1) + g); dx, dy = x1 - x0, y1 - y0; L = np.hypot(dx, dy) + 1e-6; u = ((X - x0) * dx + (Y - y0) * dy) / L / L; v = ((Y - y0) * dx - (X - x0) * dy) / L - bow * np.sin(np.clip(u, 0, 1) * np.pi)
        r = np.maximum(r0 + (r1 - r0) * np.clip(u, 0, 1), 1e-4); d = np.maximum(np.abs(v) / r, np.where(u < 0, -u * L / r, np.where(u > 1, (u - 1) * L / r, 0)))
        a = np.clip(1.3 - d ** 3, 0, 1) * l
        if dry:
            n = np.sin(v / r * rng.uniform(9, 14) + rng.random() * 6 + 1.5 * np.sin(u * 9)) * .5 + .5; a = a * (1 - dry * S(.15, 1, u) * n)
        return s.put(a, k, t)
    def out(s, grain=.12):
        n = noise(Q, Q, 60, 60); edge = S(1, .9, np.maximum(np.abs(X), np.abs(Y)))
        return pack(np.clip(s.i * (1 - grain + grain * 2 * (n - .25)), 0, 1) * edge, np.clip(G(s.k, 1), 0, 1), np.clip(G(s.t, 1.5) + .25 * (noise(Q, Q, 9, 9) - .5), 0, 1), 2)


def spray(c, n, a0, da, r0, r1, big, black=.22, x=0., y=0.):
    """salpicadura: gotas con cola que salen de x,y"""
    for _ in range(n):
        a = a0 + rng.normal() * da if da < 3 else rng.random() * 6.3; d = r0 + (r1 - r0) * rng.random() ** .8; r = big * rng.uniform(.15, 1) * (1 - .55 * d); k = float(rng.random() < black); t = rng.uniform(.3, 1); ca, sa = np.cos(a), np.sin(a)
        if rng.random() < .55: q = d * rng.uniform(.45, .85); c.line(x + ca * q, y + sa * q, x + ca * d, y + sa * d, r * .12, r * .75, k, t, rng.uniform(.6, 1))
        c.drop(x + ca * d, y + sa * d, r, k, t, rng.uniform(.6, 1))
    return c


def burst(seed, black):
    """06 · impacto: mancha con púas de tinta y gotas alrededor"""
    global rng; rng = np.random.default_rng(seed); c = C()
    for _ in range(26):
        a = rng.random() * 6.3; d = rng.uniform(.28, .82); w = rng.uniform(.02, .07); c.line(np.cos(a) * .04, np.sin(a) * .04, np.cos(a) * d, np.sin(a) * d, w, .004, float(rng.random() < black), rng.uniform(.3, 1), rng.uniform(.7, 1), .5)
    b = .24 * (1 + .5 * (noise(Q, Q, 7, 7) - .3) + .5 * (noise(Q, Q, 22, 22) - .5)); c.put(np.clip(1.4 - (RR / b) ** 3, 0, 1), 0, .8)
    return spray(c, 46, 0, 9, .35, .93, .05, black).out()


def fan(seed):
    """salpicadura hacia +x, para la sangre y los cortes: hebras sueltas que acaban en gotas, sin punta maciza"""
    global rng; rng = np.random.default_rng(seed); c = C()
    for _ in range(26):
        a = rng.normal() * .27; q = rng.uniform(.05, .55); d = q + rng.uniform(.25, 1.0) * (1 - .5 * abs(a)); w = rng.uniform(.008, .03) * (2 if rng.random() < .2 else 1); k = float(rng.random() < .36); t = rng.uniform(0, 1); b = rng.normal() * .04
        x0, y0, x1, y1 = -.92 + np.cos(a) * q, np.sin(a) * q, min(.9, -.92 + np.cos(a) * d), np.sin(a) * d; c.line(x0, y0, x1, y1, .003, w, k, t, rng.uniform(.6, 1), .55, b)
        if rng.random() < .6: c.drop(x1, y1, w * rng.uniform(1, 1.7), k, t)
    return spray(c, 55, 0, .3, .5, 1.75, .045, .22, -.92).out()


def lance():
    """05 · estocada: punta de lanza hacia +x hecha de trazos"""
    global rng; rng = np.random.default_rng(21); c = C()
    for i in range(60):
        y = rng.normal() * .15; s = rng.uniform(-.95, .1); e = .97 - abs(y) * rng.uniform(1.6, 3.2) - rng.random() * .25; k = float(rng.random() < .3 or abs(y) > .24)
        c.line(s, y * rng.uniform(1, 1.7), e, y * .12, .003, rng.uniform(.012, .035), k, rng.uniform(.3, 1), rng.uniform(.6, 1), .2)
    for s in (1, -1): c.line(-.2, .3 * s, .97, 0, .004, .022, 1, .3, 1)
    w = np.clip(.1 * S(-.8, .35, X) * (1 - S(.3, .98, X)), 0, 1); c.put(np.clip(1.3 - (np.abs(Y) / (w + 1e-4)) ** 2, 0, 1) * S(-.8, -.1, X), 0, 1)
    return spray(c, 26, 0, .5, .3, .95, .03, .3, -.1).out()


def tajo():
    """corte: un trazo recto con los dos extremos afilados"""
    global rng; rng = np.random.default_rng(31); i, k, t = bristles(Q, Q, 120, 1., False, .2); w = .17 * np.sin(np.clip((X + 1) / 2, 0, 1) * np.pi) ** .7 * (1 - .35 * X) + 1e-3
    v = Y / w; body = np.clip(1.25 - np.abs(v) ** 4, 0, 1); src = np.clip((Y / .17 * .5 + .5) * Q, 0, Q - 1); f = lambda a: map_coordinates(a, [src, xx], order=1); c = C()
    c.i = body * (.45 + .6 * f(i)); c.k = np.maximum(f(k) * .8, S(.62, .9, np.abs(v))); c.t = f(t)
    return spray(c, 22, 0, .16, 1.0, 1.85, .03, .3, -.95).out(.05)


def lineas():
    """05 · líneas de velocidad"""
    global rng; rng = np.random.default_rng(41); c = C()
    for _ in range(38):
        y = rng.uniform(-.8, .8); a = rng.uniform(-.98, .1); L = rng.uniform(.4, 1.5) * (1 - abs(y) * .5); c.line(a, y, min(.96, a + L), y, .002, rng.uniform(.004, .022), float(rng.random() < .35), rng.uniform(.3, 1), rng.uniform(.35, 1), .5)
    return c.out(.3)


def aro(seed, w0, gap, black, sp):
    """anillo de una pincelada: carga al empezar y se seca al cerrar"""
    global rng; rng = np.random.default_rng(seed); i, k, t = bristles(Q, Q, 70, .8, False, black); u = (AA / 6.2832 + .5); R0 = .74 + .02 * np.sin(AA * 2 + 1) + .012 * np.sin(AA * 5)
    w = w0 * (1.15 - .6 * u); v = (RR - R0) / w; f = lambda a: map_coordinates(a, [np.clip((v * .5 + .5) * Q, 0, Q - 1), u * (Q - 1)], order=1); c = C()
    c.i = np.clip(1.25 - np.abs(v) ** 4, 0, 1) * (.3 + .8 * f(i)) * S(0, .02, u) * (1 - gap * S(.6, 1, u)); c.k = np.maximum(f(k), S(.55, .9, v)); c.t = f(t)
    if sp: spray(c, sp, 0, 9, .74, .97, .028, .3)
    return c.out(.1)


def nube(seed):
    """aguada: humo o polvo de tinta diluida, con el borde más cargado"""
    global rng; rng = np.random.default_rng(seed); f = np.zeros((Q, Q)); wx, wy = ((sum((noise(Q, Q, n, n) - .5) * g for n, g in ((4, .34), (10, .16), (26, .07)))) for _ in 'xy')
    for _ in range(8):
        a = rng.random() * 6.3; d = rng.uniform(.05, .36); r = rng.uniform(.26, .44); q = np.hypot(X + wx - np.cos(a) * d, Y + wy - np.sin(a) * d * .8) / r; f = np.maximum(f, 1 - q)
    f = f * S(1, .8, RR); body = S(0, .1, f); rim = body * (1 - S(.03, .3, f)); wash = noise(Q, Q, 6, 6) * .6 + noise(Q, Q, 18, 18) * .4
    c = C(); c.i = body * np.clip(.2 + .62 * wash + .42 * rim, 0, 1); c.k = np.clip(.35 + .4 * rim + .35 * (wash - .5), 0, 1); c.t = np.full((Q, Q), .4)
    return spray(c, 10, 0, 9, .6, .92, .03, 1).out(.1)


def grieta():
    """mazazo: trazos que salen del centro por el suelo"""
    global rng; rng = np.random.default_rng(61); c = C(); n = 15
    for i in range(n):
        a = i / n * 6.283 + rng.normal() * .14; d = rng.uniform(.5, .96); x = y = 0; b = a
        for s in range(3):
            nx, ny = x + np.cos(b) * d / 3, y + np.sin(b) * d / 3; w = .055 * (1 - s / 3); c.line(x, y, nx, ny, w, w * .55, float(rng.random() < .72), .3, 1, .35); x, y = nx, ny; b = a + rng.normal() * .38
    b = .2 * (1 + .25 * np.sin(AA * 6) + .15 * np.sin(AA * 11 + 1)); c.put(np.clip(1.4 - (RR / b) ** 3, 0, 1), 1, .3)
    return spray(c, 40, 0, 9, .3, .95, .035, .5).out()


def gota(): global rng; rng = np.random.default_rng(71); return C().drop(0, 0, .6, 0, .8).drop(.2, -.3, .4, 0, .9).drop(-.24, .16, .36, 0, .45, .8).drop(.7, .52, .1, 0, .7).drop(-.62, .66, .07, 0, .5).out()
def cola(): global rng; rng = np.random.default_rng(72); return C().line(-.92, .02, .42, 0, .012, .2, 0, .7, 1, .35).drop(.52, 0, .3, 0, .85).out()
def lasca():
    global rng; rng = np.random.default_rng(73); c = C()
    for y, w, a, b in ((-.12, .1, -.75, .7), (.06, .12, -.85, .85), (.2, .06, -.4, .6)): c.line(a, y, b, y + .08, w * .5, w, 1, .3, 1, .8)
    return c.line(-.5, 0, .6, .05, .02, .035, 0, .9, 1).out()
def destello():
    global rng; rng = np.random.default_rng(74); c = C()
    for i in range(12): a = i * 6.283 / 12 + rng.normal() * .1; d = .95 if i % 3 == 0 else rng.uniform(.3, .6); c.line(0, 0, np.cos(a) * d, np.sin(a) * d, .07 if i % 3 == 0 else .04, .002, 0, 1, 1, .15)
    return c.out(.05)


def rayo(seed):
    """relámpago hacia +x: un trazo quebrado con ramas"""
    global rng; rng = np.random.default_rng(seed); c = C(); x = -.95; y = 0.; w = .06
    while x < .94:
        nx = min(.95, x + rng.uniform(.1, .24)); ny = 0 if nx >= .95 else np.clip(rng.normal() * .17, -.32, .32)
        c.line(x, y, nx, ny, w * 1.9, w * 1.6, 1, .3, .99).line(x, y, nx, ny, w, w * .8, 0, .95, 1)
        if rng.random() < .55: a = np.arctan2(ny - y, nx - x) + rng.choice((-1, 1)) * rng.uniform(.5, 1); d = rng.uniform(.14, .34); c.line(nx, ny, nx + np.cos(a) * d, ny + np.sin(a) * d, w * .8, .003, float(rng.random() < .4), .8, 1, .2)
        x, y = nx, ny; w *= .97
    return spray(c, 22, 0, 9, .1, .8, .02, .3).out(.05)


def llama():
    """lengua de fuego a pinceladas, hacia arriba"""
    global rng; rng = np.random.default_rng(81); c = C()
    for i in range(34):
        x = rng.normal() * .24; h = rng.uniform(.5, 1.75) * np.exp(-(x / .42) ** 2); b = rng.normal() * .1 - x * .25; c.line(x, -.82, x * .4 + rng.normal() * .1, -.82 + h, rng.uniform(.05, .12), .003, float(rng.random() < .16 or abs(x) > .42), np.clip(1 - abs(x) * 1.6, .1, 1), 1, .3, b)
    return spray(c, 18, 1.57, .35, .3, 1.7, .035, .3, 0, -.75).out()


def hielo():
    """cristales que salen del centro"""
    global rng; rng = np.random.default_rng(82); c = C()
    for i in range(18):
        a = i / 18 * 6.283 + rng.normal() * .12; d = rng.uniform(.4, .95); w = rng.uniform(.05, .11); ca, sa = np.cos(a), np.sin(a); m = d * .35
        c.line(ca * .02, sa * .02, ca * m, sa * m, w * .3, w * 1.12, 1, .2, .97).line(ca * m, sa * m, ca * d, sa * d, w * 1.12, .002, 1, .2, .97).line(ca * .02, sa * .02, ca * m, sa * m, w * .1, w * .8, 0, rng.uniform(.4, 1), 1).line(ca * m, sa * m, ca * d * .93, sa * d * .93, w * .8, .001, 0, rng.uniform(.4, 1), 1)
    return spray(c, 16, 0, 9, .5, .95, .02, .4).out(.05)


def remolino():
    """viento que gira: tres pinceladas en espiral"""
    global rng; rng = np.random.default_rng(83); c = C()
    for j in range(3):
        for h in range(7):
            o = j * 2.094 + rng.normal() * .1; r0 = .16 + h * .022; g = rng.uniform(.9, 1.1); px = None; k = float(rng.random() < .3); t = rng.uniform(.3, 1); n = int(rng.integers(20, 30))
            for q in range(n):
                u = q / 29; a = o + u * 2.5; r = r0 + (.78 - h * .02) * u * g; x, y = np.cos(a) * r, np.sin(a) * r
                if px: c.line(*px, x, y, .02 * np.sin(np.pi * min(1, u + .12)) + .004, .02 * np.sin(np.pi * min(1, u + .15)) + .003, k, t, 1 - .5 * u)
                px = (x, y)
    return c.out(.1)


def media(R=.8, th=.3, dx=-.12, ang=1.25, seed=84):
    """media luna de una pincelada, con las puntas hacia -x"""
    global rng; rng = np.random.default_rng(seed); i, k, t = bristles(Q, Q, 130, 1.1, False, .26); x = X - dx; r = np.hypot(x, Y); a = np.arctan2(Y, x); w = th * np.clip(1 - (np.abs(a) / ang) ** 2.2, 0, 1) + 1e-3; v = (R - r) / w; f = lambda q: map_coordinates(q, [np.clip(v * Q, 0, Q - 1), (np.clip(a / ang, -1, 1) * .5 + .5) * (Q - 1)], order=1); c = C()
    c.i = np.where((v > 0) & (np.abs(a) < ang), np.clip(f(i) * 1.05 + .12 - .55 * v ** 1.5, 0, 1) * S(0, .05, v) * S(1, .8, v), 0); c.k = np.maximum(f(k), S(.2, .07, v)); c.t = f(t)
    return spray(c, 20, 0, .8, .8, .97, .028, .3, -.05).out(.05)


def petalos():
    global rng; rng = np.random.default_rng(85); c = C()
    for i in range(15):
        a = rng.random() * 6.3; d = rng.uniform(.1, .8); b = rng.random() * 6.3; x, y = np.cos(a) * d, np.sin(a) * d; L = rng.uniform(.1, .2); c.line(x, y, x + np.cos(b) * L, y + np.sin(b) * L, .012, L * .42, 0, rng.uniform(.4, 1), 1).line(x, y, x + np.cos(b) * L * .7, y + np.sin(b) * L * .7, .006, .004, 1, .2, 1)
    return c.out(.1)


def corazon():
    global rng; rng = np.random.default_rng(86); x, y = X * 1.25, Y * 1.25 + .1; f = (x * x + y * y - .62) ** 3 - x * x * y ** 3 * 1.6; c = C(); i, k, t = bristles(Q, Q, 60, .8, False, .1); g = f / (np.hypot(*np.gradient(f)) * Q / 2 + 1e-3); m = S(.02, -.01, g); c.i = m * (.6 + .4 * i); c.k = np.maximum(k * .5, m * S(-.09, -.045, g)); c.t = t * .5 + .4; return c.out()


def charco(seed):
    """charco: borde de salpicadura y centro casi liso, más oscuro en el canto"""
    global rng; rng = np.random.default_rng(seed); p = rng.random(4) * 6.3; b = .58 * (1 + .1 * np.sin(AA * 3 + p[0]) + .08 * np.sin(AA * 5 + p[1]) + .06 * np.sin(AA * 9 + p[2]) + .035 * np.sin(AA * 17 + p[3])); q = RR / b; c = C(); c.put(np.clip(1.5 - q ** 9, 0, 1) * (.86 + .14 * noise(Q, Q, 9, 9)), .18 + .6 * S(.7, .98, q), .32 + .5 * noise(Q, Q, 5, 5) * S(1, .3, q)); return spray(c, 34, 0, 9, .55, .95, .05, .1).out(.06)


def estrella():
    global rng; rng = np.random.default_rng(88); c = C(); P = [(np.sin(i * 2 * 2 * np.pi / 5) * .85, np.cos(i * 2 * 2 * np.pi / 5) * .85) for i in range(6)]
    for i in range(5): c.line(*P[i], *P[i + 1], .05, .02, 0, .8, 1, .5).line(*P[i], *P[i + 1], .012, .008, 1, .2, 1)
    return c.out()


def burbujas():
    global rng; rng = np.random.default_rng(89); c = C()
    for _ in range(17):
        a = rng.random() * 6.3; d = rng.uniform(0, .75); r = rng.uniform(.05, .2); x, y = np.cos(a) * d, np.sin(a) * d; c.drop(x, y, r, 1, .3, .96).drop(x, y, r * .84, 0, rng.uniform(.4, .9), .98).drop(x - r * .3, y + r * .35, r * .22, 0, 1, 1)
    return c.out(.05)


def puas():
    """algo que se deshace: gotas y esquirlas finas que salen girando"""
    global rng; rng = np.random.default_rng(90); c = C()
    for i in range(46):
        a = rng.random() * 6.3; d = rng.uniform(.38, .9); b = a + 1.1 + rng.normal() * .25; L = rng.uniform(.05, .2); w = rng.uniform(.006, .022); k = float(rng.random() < .4); t = rng.uniform(.2, 1); x, y = np.cos(a) * d, np.sin(a) * d
        c.line(x - np.cos(b) * L, y - np.sin(b) * L, x, y, .002, w, k, t, rng.uniform(.6, 1))
        if rng.random() < .55: c.drop(x, y, w * 1.35, k, t)
    return spray(c, 30, 0, 9, .5, .95, .02, .35).out()


# ---- Láminas de Daniel (27 dic 2026): dibujos de luz. Aquí G no es negro sino lo que QUEMA (el juego lo pinta casi blanco; en la Terrorífica, negro) y R es suave: el halo se transparenta ----
def luz(i, hot, t, seed=0, edge=True):
    global rng; rng = np.random.default_rng(900 + seed); e = S(1, .93, np.maximum(np.abs(X), np.abs(Y))) if edge else 1; return pack(np.clip(i, 0, 1) * e, np.clip(hot, 0, 1), np.clip(t, 0, 1), 2)


def ang_noise(a, n, seed):
    """ruido que solo cambia con el ángulo (n picos en la vuelta)"""
    g = np.random.default_rng(seed).random(n + 1); q = (a / 6.2832 + .5) * n; i = np.clip(q.astype(int), 0, n - 1); u = q - i; return g[i] * (1 - u) + g[i + 1] * u


def onda(R=.86, A=2.36):
    """mazazo: media luna abierta (270°) con el filo que quema y pinceladas secas que apuntan hacia dentro. La abertura queda hacia -x"""
    u = np.clip(np.abs(AA) / A, 0, 1.2); body = np.clip(1 - u ** 3.2, 0, 1); r0 = R + .008 * np.sin(AA * 5 + 1) + .006 * np.sin(AA * 11); d = r0 - RR
    sp = .5 * ang_noise(AA, 46, 1) + .3 * ang_noise(AA, 120, 2) + .35 * ang_noise(AA, 300, 3) ** 2; w = body * (.045 + .31 * sp) + 1e-3; v = np.maximum(d, 0) / w
    f = np.clip(1.15 - v ** 1.6, 0, 1) * (d > 0) * (.62 + .5 * ang_noise(AA + .3 * RR, 420, 4)) * S(0, .3, body)
    halo = np.exp(-(np.minimum(d, 0) / .03) ** 2) * (d <= 0) * .55 * S(0, .25, body); lw = .006 + .013 * body; line = np.exp(-((d - .006) / lw) ** 2) * S(0, .12, body)
    return luz(np.maximum(np.maximum(f * .95, halo), line), line, .95 - .75 * S(.15, 1, v) + .3 * line, 1)


def energia(R=.86, A=2.36):
    """borde de energía: el mismo arco, un hilo que quema con púas hacia fuera y gotas"""
    global rng; rng = np.random.default_rng(951); u = np.clip(np.abs(AA) / A, 0, 1.2); body = np.clip(1 - u ** 3.2, 0, 1); d = R - RR + .008 * np.sin(AA * 5 + 1) + .006 * np.sin(AA * 11); c = C()
    line = np.exp(-(d / (.008 + .008 * body)) ** 2) * S(0, .12, body); c.i = line; c.k = line
    for _ in range(26):
        a = rng.uniform(-A, A) * .96; l = rng.uniform(.04, .15) * (1.9 if rng.random() < .22 else 1); b = a + rng.choice((-1, 1)) * rng.uniform(.5, 1.25); x, y = np.cos(a) * R, np.sin(a) * R; c.line(x, y, x + np.cos(b) * l, y + np.sin(b) * l, .011, .001, 1, 1, 1)
        c.line(x, y, x - np.cos(b) * l * .6, y - np.sin(b) * l * .6, .009, .001, 1, 1, .9)
    core = c.i.copy()
    for _ in range(46): a = rng.uniform(-A, A); q = R + rng.normal() * .08; c.drop(np.cos(a) * q, np.sin(a) * q, rng.uniform(.004, .014), 0, .8, .8)
    return luz(np.maximum(c.i, G(core, 9) * 1.5 * .8), G(core, 1) * 1.1, np.full((Q, Q), .8), 2)


def magma():
    """grietas con luz: ramas quebradas que salen del golpe, blancas por dentro y con halo"""
    global rng; rng = np.random.default_rng(962); c = C()
    def rama(x, y, a, l, w, n):
        k = max(2, int(l / .13)); b = a
        for s in range(k):
            w1 = w * (1 - .75 * (s + 1) / k); nx, ny = x + np.cos(b) * l / k, y + np.sin(b) * l / k; c.line(x, y, nx, ny, w * (1 - .75 * s / k), w1, 1, 1, 1); x, y = nx, ny
            if n and rng.random() < .55: rama(x, y, b + rng.choice((-1, 1)) * rng.uniform(.5, 1.0), l * rng.uniform(.28, .5), w1 * .8, n - 1)
            b = a + rng.choice((-1, 1)) * rng.uniform(.12, .5)
    m = 9
    for i in range(m): rama(0, 0, i / m * 6.283 + rng.normal() * .16, rng.uniform(.5, .86), .034, 2)
    core = np.clip(c.i, 0, 1); b = .1 * (1 + .3 * np.sin(AA * 7) + .2 * np.sin(AA * 4 + 1)); core = np.maximum(core, np.clip(1.4 - (RR / b) ** 3, 0, 1)); mid = np.clip(G(core, 4) * 1.6, 0, 1); far = np.clip(G(core, 13) * 1.5, 0, 1); glow = np.exp(-(RR / .2) ** 2) * .75
    return luz(np.maximum(np.maximum(core, mid * .8), np.maximum(far * .42, glow)) * S(.97, .8, RR), np.maximum(G(core, 1.2) * 1.05, np.exp(-(RR / .11) ** 2)), .55 + .45 * mid, 3)


def sol():
    """amanecer: estallido de rayos finos de largos distintos, con el centro que quema"""
    global rng; rng = np.random.default_rng(963); i = np.zeros((Q, Q)); h = np.zeros((Q, Q))
    for j in range(54):
        a = j / 54 * 6.283 + rng.normal() * .05; l = rng.uniform(.3, .62) if j % 5 else rng.uniform(.8, .97); w = rng.uniform(.012, .026); ca, sa = np.cos(a), np.sin(a); p = X * ca + Y * sa; q = np.abs(Y * ca - X * sa); u = np.clip(p / l, 0, 1); m = np.exp(-(q / (w * (1 - .7 * u) + .001)) ** 2) * (p > 0) * (1 - u) ** .45; i = np.maximum(i, m * rng.uniform(.7, 1)); h = np.maximum(h, m * (1 - u) ** 1.5)
    g = np.exp(-(RR / .3) ** 2) * .6 + np.exp(-(RR / .1) ** 2); return luz(np.maximum(i, g), np.maximum(h * .9, np.exp(-(RR / .13) ** 2) * 1.2), .7 + .3 * i, 4)


def chispa():
    """destello limpio de cuatro puntas"""
    a = lambda u, v, l: np.exp(-(np.abs(v) / (.045 * np.clip(1 - np.abs(u) / l, 0, 1) ** 1.3 + .002)) ** 2) * np.clip(1 - np.abs(u) / l, 0, 1) ** .35
    m = np.maximum(a(X, Y, .7), a(Y, X, .97)); g = np.exp(-(RR / .2) ** 2) * .7 + np.exp(-(RR / .42) ** 2) * .22; return luz(np.maximum(m, g), np.maximum(m * 1.1 - .25 * RR, np.exp(-(RR / .12) ** 2) * 1.2), np.full((Q, Q), .85), 5)


def ojo():
    """el ojo de Hambre: almendra con borde negro, iris y pupila rasgada"""
    h = .36 * np.clip(1 - np.abs(X / .86) ** 1.8, 0, 1) + 1e-3; v = np.abs(Y + .05 * X) / h; iris = np.hypot(X, Y * 1.05); pup = np.clip(1.5 - np.abs(X) / (.06 * np.clip(1 - np.abs(Y) / .34, .02, 1)), 0, 1)
    m = S(1.35, 1.2, v) * (np.abs(X) < .93); g = np.exp(-((RR - .3) / .3) ** 2) * .35; return luz(np.maximum(m, g), np.clip(S(.85, 1.0, v) * m + pup * (v < 1), 0, 1), np.clip(1.15 - iris * 1.3, .15, 1), 6)


def garra():
    """un zarpazo hacia +x: largo, roto y afilado, con el borde encendido"""
    global rng; rng = np.random.default_rng(964); i, k, t = bristles(Q, Q, 90, 1., False, .2); u = np.clip((X + .97) / 1.94, 0, 1); w = .3 * u ** .55 * (1 - u) ** .9 * 1.5 + 1e-3; y = Y - .1 * np.sin(u * np.pi) + .05 + .02 * (noise(Q, Q, 3, 18) - .5); v = np.abs(y) / (w * (.75 + .5 * noise(Q, Q, 4, 26)))
    m = S(1.1, .85, v) * (np.abs(X) < .97); br = S(.12, .3, i + .55 * (1 - v)); return luz(np.maximum(m * br, np.exp(-(np.maximum(v - 1, 0) / .5) ** 2) * .3 * (np.abs(X) < .95) * S(0, .1, u) * S(1, .85, u)), S(.72, .5, v) * m, .9 - .3 * v, 7)


def fogon():
    """fogonazo del mosquete hacia +x: lenguas de fuego que salen de la boca"""
    global rng; rng = np.random.default_rng(965); c = C(); h = C()
    for j in range(30):
        a = rng.normal() * .3; l = rng.uniform(.5, 1.8) * np.exp(-(a / .5) ** 2); w = rng.uniform(.03, .09); x1, y1 = -.92 + np.cos(a) * l, np.sin(a) * l * .9; c.line(-.9, 0, x1, y1, w * .6, .002, 0, 1, rng.uniform(.6, 1), .35, rng.normal() * .05); h.line(-.92, 0, -.92 + np.cos(a) * l * .6, y1 * .5, w * .8, .002, 1, 1, 1)
    for s in (1, -1):
        for a in (1.15, .85): c.line(-.86, 0, -.86 + np.cos(a) * .5, s * np.sin(a) * .5, .045, .002, 0, 1, .9, .2)
    g = np.exp(-(np.hypot(X + .72, Y) / .3) ** 2); return luz(np.maximum(np.maximum(c.i, G(c.i, 8) * .5), g), np.maximum(G(h.i, 3), g * 1.1), .55 + .5 * G(h.i, 14), 8)


def columna():
    """columna de luz suave, hacia arriba (Y): nace en el suelo y se pierde"""
    n = noise(Q, Q, 1, 14); a = np.exp(-(np.abs(X) / .5) ** 3.5) * (.45 + .75 * n) * S(1, -.5, Y) * S(-1, -.86, Y); return luz(a * .85, np.exp(-(X / .16) ** 2) * S(.4, -1, Y) * .6, .7 + .3 * n, 9)


def espiral():
    """hilos de aire en espiral"""
    i = np.zeros((Q, Q)); h = np.zeros((Q, Q))
    for j in range(3):
        for u in np.linspace(0, 1, 260):
            a = j * 2.094 + u * 4.4; r = .14 + .74 * u; w = .02 * np.sin(np.pi * min(1, u * .92 + .06)) + .004; x, y = np.cos(a) * r, np.sin(a) * r; f = lambda v: int(np.clip((v + 1) / 2 * Q, 0, Q)); s_ = (slice(f(-y - w * 4), f(-y + w * 4) + 1), slice(f(x - w * 4), f(x + w * 4) + 1)); d = np.hypot(X[s_] - x, Y[s_] - y) / w; al = (1 - .55 * u); i[s_] = np.maximum(i[s_], np.exp(-d ** 2 * .6) * al); h[s_] = np.maximum(h[s_], np.exp(-d ** 2 * 2.5) * al)
    return luz(i, h, np.full((Q, Q), .75), 10)


def estela():
    """estela recta de un disparo: la cabeza en +x, un hilo que quema y cerdas que se quedan atrás"""
    global rng; rng = np.random.default_rng(966); i, k, t = bristles(Q, Q, 80, 1., False, .1); u = np.clip((X + .97) / 1.9, 0, 1); w = .2 * u ** .9 * np.sqrt(np.clip(1 - u ** 6, 0, 1)) + 1e-3; v = np.abs(Y) / w
    b = np.clip(1.1 - v ** 1.5, 0, 1) * S(.1, .75, i + .35 * u) * (.25 + .75 * u); l = np.exp(-(Y / (.012 + .05 * u ** 2)) ** 2) * u ** .6 * S(1, .93, u); return luz(np.maximum(b * .8, l), l * S(0, .3, u) * 1.1, .4 + .6 * u, 11)


def filo(R=.87):
    """hoja que gira: arco abierto de 300°, fino, con el filo que quema y cerdas a lo largo. Empieza grueso y se afila por la cola"""
    global rng; rng = np.random.default_rng(967); i, k, t = bristles(Q, Q, 80, 1., False, .1); u = np.clip((AA + np.pi - .52) / 5.24, 0, 1); on = (AA + np.pi > .52) & (AA + np.pi < 5.76); w = .2 * np.sin(np.pi * u ** 1.6) ** .8 + 1e-3; d = R - RR; v = np.maximum(d, 0) / w
    f = map_coordinates(i, [np.clip(v * Q, 0, Q - 1), u * (Q - 1)], order=1); b = np.clip(1.15 - v ** 1.3, 0, 1) * (d > 0) * S(.2, .8, f + .3 * (1 - v)) * on; e = S(0, .12, u) * S(1, .97, u) * on; l = np.exp(-((d - .004) / (.005 + .01 * np.sin(np.pi * u))) ** 2) * e; g = np.exp(-(np.minimum(d, 0) / .025) ** 2) * (d <= 0) * .45 * e * u
    return luz(np.maximum(np.maximum(b * .9, l), g), l, .95 - .6 * v, 12)


def piedra(seed):
    """cascote de suelo: polígono con canto negro y una cara más clara"""
    rg = np.random.default_rng(seed); n = 7; a = np.sort(rg.uniform(0, 6.283, n) * .35 + np.arange(n) / n * 6.283 * .65); r = rg.uniform(.55, .82, n); P = np.stack([np.cos(a) * r, np.sin(a) * r * .8], 1); d = np.full((Q, Q), 9.)
    for i in range(n): p, q = P[i], P[(i + 1) % n]; e = q - p; l = np.hypot(*e); d = np.minimum(d, ((X - p[0]) * -e[1] + (Y - p[1]) * e[0]) / l)
    c0 = P.mean(0) + rg.uniform(-.1, .1, 2); v = np.minimum(np.abs((X - c0[0]) * .8 + (Y - c0[1]) * .6), 1); face = ((X - c0[0]) * .8 + (Y - c0[1]) * .6 < 0); rng_ = noise(Q, Q, 14, 14)
    return pack(S(-.01, .01, d), np.maximum(S(.085, .05, d), S(.03, .012, v) * .8 * (d > 0)), np.clip(np.where(face, .95, .35) + .3 * (rng_ - .5), 0, 1), 2)


def hoja(seed, L=.88, W=.42, rota=False, curva=.12):
    """hoja suelta de los huertos: base en -x, punta en +x, nervio oscuro, media hoja más clara y borde comido si está rota"""
    global rng; rng = np.random.default_rng(seed); u = np.clip((X + L) / (2 * L), 0, 1); y = Y - curva * np.sin(np.pi * u); w = W * np.sin(np.pi * u ** .8) ** .75 * (1 + .1 * noise(Q, Q, 2, 11)) + 1e-3
    d = w - np.abs(y); on = (np.abs(X) < L); n = noise(Q, Q, 9, 9)
    if rota: d = d - .16 * S(.5, .78, noise(Q, Q, 5, 5)) - .5 * S(.62, .8, u) * (noise(Q, Q, 3, 7) > .45)
    vena = np.abs(((np.abs(y) * 1.1 - u * 1.5) * 5.2) % 1 - .5) / 5.2  # nervios en espiga
    k = np.maximum(S(.05, .015, d) * .8, np.maximum(S(.022, .008, np.abs(y)) * .85, S(.012, .003, vena) * .45 * (d > .05)))
    return pack(S(-.008, .008, d) * on, k * on, np.clip(np.where(y > 0, .95, .5) + .35 * (n - .5), 0, 1), 2)


def brizna(seed):
    """briznas de paja y grano: tres hebras y unas pepitas"""
    global rng; rng = np.random.default_rng(seed); c = C()
    for y, a in ((-.3, .25), (.02, -.12), (.34, .1)): c.line(-.86, y, .86, y + a, .05, .012, 0, .9, 1, .5)
    for x, y in ((.35, -.05), (.62, .22), (-.1, .5), (.5, -.42), (-.45, -.55)): c.drop(x, y, .1, 0, 1)
    return c.out()


CELDAS = [lambda: burst(11, .2), lambda: burst(12, .45), lambda: fan(13), lambda: fan(14), lance, tajo, lineas, lambda: aro(51, .15, .75, .2, 0),
          lambda: aro(52, .1, .1, .35, 46), lambda: nube(53), lambda: nube(54), grieta, gota, cola, lasca, destello,
          lambda: rayo(80), llama, hielo, remolino, lambda: media(.86, .34, -.34, 1.7, 84), petalos, corazon, lambda: media(.86, .3, -.06, 1.35, 87),
          lambda: charco(91), lambda: charco(92), estrella, lambda: nube(55), burbujas, lambda: rayo(93), lambda: aro(94, .035, .3, .2, 0), puas,
          onda, magma, sol, chispa, ojo, garra, fogon, columna, energia, espiral, estela, filo, *[lambda j=j: piedra(970 + j) for j in range(4)],
          lambda: hoja(301), lambda: hoja(302, .8, .5, True, -.1), lambda: hoja(303, .92, .2, False, .2), lambda: brizna(304)]


def color(a, mode='rojo'):
    paper = np.array([.937, .914, .875]); i, k, t = a[..., :1], a[..., 1:2], a[..., 2:]; red = np.array([.48, .04, .09]) * (1 - t) + np.array([.89, .2, .13]) * t; col = red * (1 - k) + np.array([.07, .062, .058]) * k; al = S(.12, .5, i)
    return ((paper * (1 - al) + col * al) * 255).astype(np.uint8)


if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True); T = trazo(); cells = [f() for f in CELDAS]
    H = np.concatenate([np.concatenate(cells[r * 4:r * 4 + 4], 1) for r in range(len(CELDAS) // 4)], 0)
    for n, a in (('trazo', T), ('manchas', H)): Image.fromarray((a * 255 + .5).astype(np.uint8)).save(OUT / f'{n}.webp', quality=86, method=6); print(n, a.shape, (OUT / f'{n}.webp').stat().st_size // 1024, 'KB')
    if '--luz' in sys.argv: L = np.concatenate([np.concatenate(cells[32 + r * 4:36 + r * 4], 1) for r in range(4)], 0); base = np.full(L.shape, .72) * [1, .97, .92]; i, h, t = L[..., :1], L[..., 1:2], L[..., 2:]; c = np.array([1, .416, .165]) * (.35 + .65 * t); c = c * (1 - h) + np.array([1, .96, .86]) * h; al = np.clip(i * (.6 + .4 * h), 0, 1); Image.fromarray(((base * (1 - al) + c * al) * 255).astype(np.uint8)).save(sys.argv[sys.argv.index('--luz') + 1])
    if '--ver' in sys.argv: Image.fromarray(np.concatenate([color(T), color(H)], 0)).save(sys.argv[sys.argv.index('--ver') + 1])
