# Stick Ronin · kanabō del Ō-oni (27 dic 2026): el del rōnin (src/engine/kanabo.js) en versión de jefe, más gordo y con pinchos de verdad.
# Uso: python models/tools/criaturas.py kanabo (hace las piezas y el .glb). Mide 1: la mano en el 0 y la punta en el 1; el juego lo estira a 2,7 m (K).
import json
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../tools'))
from piezas import Modelo

IRON, SPIKE, GRIP = 0, 1, 2
N = 8
M = Modelo()


def anillo(y, r, n=N, g=0.0):
    """anillo tumbado de n caras; con g=0 las caras miran a los ángulos k·360/n"""
    return [[r * math.sin(2 * math.pi * (k + .5) / n + g), y, r * math.cos(2 * math.pi * (k + .5) / n + g)] for k in range(n)] if r else [[0, y, 0]]


def torno(P, pal, n=N):
    M.tubo([anillo(y, r, n) for y, r in P], pal, [0])


# la porra: cuello con aro, ocho caras que se ensanchan y la cabeza con el canto matado
CLUB = [(.235, .036), (.24, .062), (.285, .062), (.295, .05), (.36, .064), (.86, .118), (.925, .11), (.957, .07)]
torno(CLUB, IRON)
rad = lambda y: next(a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0]) for a, b in zip(CLUB, CLUB[1:]) if y <= b[0])
# aros claros: cuello, arranque de los pinchos y cabeza
for y, r in ((.262, .069), (.375, .072), (.872, .125)):
    torno([(y - .013, r - .014), (y - .008, r), (y + .008, r), (y + .013, r - .014)], SPIKE)
# pinchos: seis filas al tresbolillo, cada vez más grandes, sobre un pie de hierro
for k in range(6):
    y, s = .425 + k * .078, .021 + k * .0018
    for i in range(4):
        a = 2 * math.pi * (i + (.5 if k % 2 else 0)) / 4
        d, r = [math.sin(a), 0, math.cos(a)], rad(y) * math.cos(math.pi / N) - .004
        p = lambda t, dy=0.0: [d[0] * (r + t), y + dy, d[2] * (r + t)]
        M.hueso([p(0), p(.013), p(.062 + k * .004, .006)], [s * 1.5, s, 0], 4, SPIKE, [0], ph=math.pi / 4)
# la púa de la punta y su corona
torno([(.945, .05), (.965, .046), (1, 0)], SPIKE, 6)
for i in range(4):
    a = 2 * math.pi * (i + .5) / 4
    M.pincho([.074 * math.sin(a), .925, .074 * math.cos(a)], [.128 * math.sin(a), .985, .128 * math.cos(a)], .024, 4, SPIKE, [0])
# mango: vueltas de cordón rojo
P, n, y0, y1 = [], 9, -.055, .238
for i in range(n):
    a, h = y0 + (y1 - y0) * i / n, (y1 - y0) / n
    P += [(a, .029), (a + h * .28, .039), (a + h * .72, .039)]
torno(P + [(y1, .029)], GRIP, 6)
# pomo de hierro y su anilla
torno([(-.09, .03), (-.082, .044), (-.06, .044), (-.05, .032)], IRON)
R, r0, c = .032, .0095, -.118
t = [[[(R + r0 * math.cos(2 * math.pi * j / 4)) * math.sin(2 * math.pi * i / 10), c + (R + r0 * math.cos(2 * math.pi * j / 4)) * math.cos(2 * math.pi * i / 10), r0 * math.sin(2 * math.pi * j / 4)] for j in range(4)] for i in range(10)]
M.tubo(t + [t[0]], SPIKE, [0], caps=(0, 0))

M.guarda(sys.argv[1] + '/kanabo.json')
RIG = 'models/rigs/kanabo.json'
q = json.load(open(RIG, encoding='utf8'))
q['pal'] = ['#232126', '#c9c4bb', '#7d1a16']  # hierro, pinchos y aros, cordón: los del kanabō del rōnin, más oscuros porque este sombreado los aclara
q['ink'] = 2
json.dump(q, open(RIG, 'w', encoding='utf8'))
