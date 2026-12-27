"""Todos los sonidos nuevos del juego (28 dic 2026). python tools/audio/juego.py proyecto.json
Cada línea es una toma: archivo final = <id>.mp3. Los cortes de espada (swish, spin, slice, iai, unsheathe, sheath) son los de antes: son los que le gustan a Daniel."""
import sys
from grabaciones import *
from sfxkit import *

S, CREDITO = [], set()


def g(n, t, largo, c=0, gain=0.0, filt=None, start=0.0, env=None, **k):
    """Trozo de una grabación: n = número, t = dónde empieza, largo = cuánto coge del original, c = cents (al bajarlo, dura más)."""
    CREDITO.add(n); L = largo / 2 ** (c / 1200)
    return rec(pack(n), str(n), start, L, offset=max(0, t - .004), cents=c, gain=gain, filt=filt, env=env or clip(L, .004, min(.09, L * .35)), **k)


def golpe(start, hz, dur, gain):  # cuerpo del golpe que sí se oye en un móvil
    return noise(start, dur, 'pink', env=decay(dur, .001), filt=bp(hz, .8), gain=gain)


def bambu(start, hz, gain=0.0, length=.45):
    CREDITO.add(130531); return rec(pack(130531), '130531', start, length, offset=arranque(130531), cents=cents(130531, hz), gain=gain, env=decay(length, .001))


def pon(i, cat, tomas, trim=0, chain=None, **k):
    for n, capas in enumerate(tomas, 1):
        S.append(sound(f'{i}_{n}', cat, i, capas, chain=chain, trim_db=trim, variants=1, **k))


GARG = {'saturation': {'drive': .4, 'mix': .6}, 'eq': {'low_cut_hz': 90, 'high_cut_hz': 5200}}                 # garganta
GRAN = {'saturation': {'drive': .6, 'mix': .7}, 'eq': {'low_cut_hz': 45, 'high_cut_hz': 5000}, 'room': {'size': 1.4, 'decay': .7, 'mix': .14}}  # algo enorme
AIRE = {'eq': {'low_cut_hz': 180, 'high_cut_hz': 7500}}

# ---------- voces de los bichos: _ve = te ha visto / gruñe, _at = ataca, _mu = muere ----------
pon('zombi_ve', 'voice', [[g(336672, 1.17, .52, -350), g(345731, .97, .6, -300, -4)], [g(336672, 2.44, .6, -400), g(259513, .99, .44, -700, -5)], [g(259513, .99, .44, -900), g(108519, 1.73, .24, -900, -6)],
    [g(23499, 2.75, .9, -800), g(233146, .5, .8, -1100, -10)], [g(108519, .6, .21, -1100), g(108519, 1.73, .24, -1000, 0, start=.38)], [g(233141, .4, .62, -1200), g(336672, 4.73, .23, -900, -4)]], -5, GARG)
pon('zombi_at', 'voice', [[g(391362, .1, .6, -900), g(372531, .01, .6, -500, -8)], [g(243380, .45, .7, -1000)], [g(343904, .41, .43, -1100, 0), g(372537, .02, .6, -700, -7)], [g(151921, .15, .5, -900), g(233182, .83, .19, -500, -7)]], -2, GARG)
pon('zombi_mu', 'voice', [[g(178313, 1.9, .8, -1000)], [g(243376, .95, .8, -1100)], [g(345731, .97, .7, -500), g(259513, .99, .44, -1000, -5)], [g(391362, 2.75, .8, -1100)]], -4, GARG)
pon('arana_at', 'voice', [[g(99846, 0, .13, -900), g(99846, 0, .13, -700, -2, start=.13), g(99843, 0, .11, -500, -2, start=.24), g(209330, .1, .4, -1500, -5)], [g(99843, 0, .11, -1100), g(89606, .04, .3, -900, -3, start=.1)]], -5, {'eq': {'low_cut_hz': 300, 'high_cut_hz': 6500}})
pon('arana_mu', 'voice', [[g(336619, .26, .17, -500), g(361030, .02, .3, 100, -2), g(209330, .4, .35, -900, -8)], [g(398984, .05, .4, 200), g(360942, .02, .3, 200, -3)]], -5, {'eq': {'low_cut_hz': 150, 'high_cut_hz': 6000}})
pon('oni_ve', 'voice', [[g(233173, .77, .82, -900), g(372535, .05, 1.0, -900, -3)], [g(345731, .97, .7, -900), g(372536, .03, .9, -1000, -4)]], 0, GRAN)
pon('oni_at', 'voice', [[g(332176, .14, .55, -1100), g(233182, .83, .19, -800, -4)], [g(372537, .02, .8, -1200), g(243380, .45, .5, -1300, -4)], [g(89213, .62, .17, -1300), g(372531, .01, .6, -1200, -2)]], 0, GRAN)
pon('oni_mu', 'voice', [[g(233177, .19, .75, -1100), g(178313, 1.2, .8, -1300, -3)], [g(243376, .8, .9, -1500), g(372536, .5, .8, -1100, -5)]], 0, GRAN)
pon('jefe_ve', 'voice', [[g(53759, .21, 2.0, -400), g(372535, 2.14, 1.2, -1500, -4), thump(0, 110, 45, .5, gain=-10)]], 3, GRAN)
pon('jefe_at', 'voice', [[g(53759, .21, .95, -200), thump(0, 120, 50, .3, gain=-12)], [g(53759, 1.0, .9, -500), g(332176, .14, .5, -1500, -4)]], 2, GRAN)
pon('jefe_mu', 'voice', [[g(53759, .3, 2.1, -900), g(178313, 1.2, 1.4, -1700, -5)]], 3, GRAN)
pon('shuten_ve', 'voice', [[g(332627, .03, .92, -700), g(332627, 1.28, .3, -700, 0, start=1.35), g(332627, 2.6, .44, -800, 0, start=1.8), g(372535, 2.14, 1.2, -1500, -9)]], 3, GRAN)
pon('kappa_ve', 'voice', [[g(377109, .52, .31, -500), g(377109, .52, .31, -300, -1, start=.45)], [g(354132, .67, .2, -300), g(354132, .67, .2, -450, 0, start=.27)]], -3, {'eq': {'low_cut_hz': 150, 'high_cut_hz': 5500}})
pon('kappa_at', 'voice', [[g(377109, .52, .31, 0), g(361030, .02, .3, -200, -6)], [g(354132, .67, .2, 250), g(377109, .6, .2, -200, -3, start=.05)]], -2, {'eq': {'low_cut_hz': 150, 'high_cut_hz': 5500}})
pon('kappa_mu', 'voice', [[g(354132, .67, .2, -900), g(137028, .05, .7, -300, -3, start=.12)]], -3, {'eq': {'low_cut_hz': 120, 'high_cut_hz': 5500}})
pon('kasa_ve', 'voice', [[g(104096, .2, .7, -200, -4), g(166139, .48, .47, 300, 0, start=.35)]], -3, AIRE)
pon('kasa_at', 'voice', [[g(343981, .01, .26, -300), g(264155, .07, .35, -200, -5)], [g(166139, .48, .4, 500), g(264155, .07, .3, 100, -7)]], -2, AIRE)
pon('kasa_mu', 'voice', [[g(183451, .05, .7, -200), g(104096, .8, .6, -500, -4, start=.08)]], -3, AIRE)
pon('rokuro_ve', 'voice', [[g(370166, .18, 1.3, 900)]], -2, {'eq': {'low_cut_hz': 200, 'high_cut_hz': 6000}, 'room': {'size': 1.3, 'decay': .8, 'mix': .2}})
pon('rokuro_at', 'voice', [[g(169811, .35, .7, -350)], [g(191938, .75, .7, -900), g(169811, .5, .5, -700, -5)]], -2, {'eq': {'low_cut_hz': 200, 'high_cut_hz': 5000}, 'room': {'size': 1.2, 'decay': .6, 'mix': .15}})
pon('rokuro_mu', 'voice', [[g(169811, .45, 1.0, -900), g(370166, .6, .6, 400, -8)]], -3, {'eq': {'low_cut_hz': 180, 'high_cut_hz': 5000}, 'room': {'size': 1.3, 'decay': .8, 'mix': .2}})
pon('cuervo_ve', 'voice', [[g(348192, .02, .42, -150), g(348192, .81, .41, -200, 0, start=.5)], [g(389609, 1.38, .4, -200), g(389609, 1.9, .37, -250, -1, start=.46)]], -4, AIRE)
pon('cuervo_at', 'voice', [[g(348192, 1.64, .45, -100)], [g(389609, 2.56, .39, -100)], [g(54973, 0, .33, -200)]], -3, AIRE)
pon('cuervo_mu', 'voice', [[g(250094, .01, .42, -500)], [g(250095, 3.0, .32, -600), g(330967, .1, .5, -200, -4, start=.1)]], -4, AIRE)
pon('karura_ve', 'voice', [[g(152715, .5, 1.6, -500), g(389609, 1.38, .4, -1500, -2), g(53759, .21, 1.1, -200, -8)]], 3, GRAN)
pon('karura_at', 'voice', [[g(152715, .9, .8, -300), g(348192, .02, .42, -1200, -2)], [g(389609, 2.56, .39, -1300), g(152715, 1.4, .7, -600, -3)]], 1, GRAN)
pon('karura_mu', 'voice', [[g(152715, .5, 1.8, -1100), g(250094, .01, .42, -1500, -3)]], 3, GRAN)
pon('tela_ve', 'voice', [[g(172627, .05, .8, -600), whoosh(0, .9, 250, 1200, gain=-2, q=1, peak=.5)]], -5, AIRE)
pon('tela_at', 'voice', [[g(172623, .37, .3, -400), whoosh(0, .35, 400, 2200, gain=-2, q=1, peak=.6)]], -4, AIRE)
pon('tela_mu', 'voice', [[g(172625, .2, 1.0, -300), whoosh(.2, .8, 700, 200, gain=-4, q=1, peak=.2)]], -4, AIRE)
pon('sierpe_ve', 'voice', [[g(395917, .26, .59, -400), g(405425, .4, .9, -300, -9)]], -4, {'eq': {'low_cut_hz': 250, 'high_cut_hz': 6500}})
pon('sierpe_at', 'voice', [[g(395917, 3.16, .59, -500)], [g(395917, .26, .5, -100), g(361030, .02, .3, 0, -6, start=.2)]], -3, {'eq': {'low_cut_hz': 250, 'high_cut_hz': 6500}})
pon('sierpe_mu', 'voice', [[g(191938, .75, .9, -1000), g(405425, .4, 1.0, -500, -8)]], -4, {'eq': {'low_cut_hz': 200, 'high_cut_hz': 5500}})
pon('medusa_ve', 'voice', [[g(148972, .02, .6, -900), tone(0, .9, [[0, 392, 'exp'], [.45, 523], [.9, 370]], 'sine', env=swell(.9, .5), gain=-12, vibrato={'rate_hz': 6, 'depth_cents': 40})]], -5, {'room': {'size': 1.2, 'decay': .7, 'mix': .2}})
pon('medusa_at', 'voice', [[g(360942, .02, .5, -500), g(137028, .05, .4, 300, -5)]], -5, {})
pon('medusa_mu', 'voice', [[g(361030, .02, .6, -700), g(164594, .3, .8, -200, -5, start=.05)]], -4, {})
pon('duende_ve', 'voice', [[g(241160, .28, .61, 450)], [g(127032, .68, 1.0, 350)]], -4, AIRE)
pon('duende_at', 'voice', [[g(343981, .01, .26, 0)]], -4, AIRE)
pon('duende_mu', 'voice', [[g(343954, .05, .55, 250)]], -4, AIRE)
pon('lobo_ve', 'voice', [[g(155315, .21, 1.46, -350)], [g(372535, 2.14, 1.1, -400)]], -2, {'eq': {'low_cut_hz': 120, 'high_cut_hz': 5500}, 'room': {'size': 1.4, 'decay': .8, 'mix': .14}})
pon('lobo_at', 'voice', [[g(332176, .14, .7, -400), g(372531, .01, .5, -300, -5)], [g(372531, .01, .8, -350)], [g(332176, 1.09, .3, -450), g(372537, .02, .7, -500, -3)]], -1, GARG)
pon('lobo_mu', 'voice', [[g(118969, .3, 1.0, -300)], [g(118969, 3.04, .65, -350)]], -3, {'eq': {'low_cut_hz': 150, 'high_cut_hz': 5500}})
pon('cangrejo_ve', 'voice', [[g(398880, .05, .18, -700), g(398880, .05, .18, -500, -1, start=.2), g(398880, .05, .18, -800, 0, start=.38), g(103999, .02, .1, -300, -4, start=.38)]], -4, {'eq': {'low_cut_hz': 200, 'high_cut_hz': 5500}})
pon('cangrejo_at', 'voice', [[g(103999, .02, .12, -500), g(336619, .26, .17, -600, -2, start=.02), golpe(0, 900, .08, 2)], [g(398880, .05, .18, -900), g(103999, .02, .12, -200, -2, start=.09)]], -2, {'eq': {'low_cut_hz': 150, 'high_cut_hz': 5500}})
pon('cangrejo_mu', 'voice', [[g(336619, .26, .17, -900), g(361030, .02, .4, -400, -2, start=.04), g(398984, .05, .5, -600, -3)]], -3, {'eq': {'low_cut_hz': 120, 'high_cut_hz': 5500}})
pon('ciempies_ve', 'voice', [[g(209331, 1.2, .9, -1900, -2), g(191938, .7, 1.0, -1800), g(89606, .04, .45, -1200, -6)]], 3, GRAN)
pon('ciempies_at', 'voice', [[g(191938, .75, .7, -1500), g(99843, 0, .11, -1200, -3), g(99846, 0, .14, -1300, -3, start=.18)], [g(395917, 3.16, .59, -1400), g(89606, .04, .45, -1300, -4)]], 1, GRAN)
pon('ciempies_mu', 'voice', [[g(191938, .7, 1.04, -2100), g(336619, .26, .17, -1500, -2), g(361030, .02, .5, -900, -4, start=.3)]], 3, GRAN)
pon('marino_ve', 'voice', [[g(233146, .47, 1.1, -1500), g(164591, .4, 1.4, -700, -8), rumble(0, 200, 1.6, gain=-10, attack=.3)]], 3, GRAN)
pon('marino_at', 'voice', [[g(233141, .4, .62, -1500), g(164594, .3, .7, -500, -4)]], 2, GRAN)
pon('marino_mu', 'voice', [[g(233146, .47, 1.2, -1900), g(164595, .3, 1.6, -700, -4, start=.4)]], 3, GRAN)
pon('hidra_ve', 'voice', [[g(53760, .21, 1.8, -100), g(395917, 3.16, .59, -1200, -3, start=.2), g(372535, 2.14, 1.1, -1400, -6)]], 3, GRAN)
pon('hidra_at', 'voice', [[g(395917, .26, .59, -1100), g(53760, .3, .7, 0, -4)], [g(372536, .03, .9, -1200), g(395917, 1.69, .6, -900, -3)]], 2, GRAN)
pon('hidra_mu', 'voice', [[g(53760, .3, 2.0, -800), g(191938, .7, 1.0, -1900, -4)]], 3, GRAN)

# ---------- pisadas: el suelo que tienes debajo ----------
def paso(n, t, l, c, extra, hz, gan):
    return [g(n, t, l, c, env=decay(l / 2 ** (c / 1200), .002)), golpe(0, hz, .05, gan), *extra]
ADO = [(2.12, .08), (7.53, .17), (7.96, .08), (8.71, .13), (9.89, .1), (10.33, .07)]
pon('paso_piedra', 'foley', [paso(273112, t, l, -150, [g(273116, u, .11, -100, -4)], 700, -2) for (t, l), u in zip(ADO, (1.04, 1.81, 2.59, 3.0, 3.83, 6.24))], -9, {'eq': {'low_cut_hz': 110, 'high_cut_hz': 5500}})
MAD = [(1.16, .14), (1.86, .1), (2.58, .13), (3.31, .15), (4.06, .14), (4.78, .16)]
pon('paso_madera', 'foley', [paso(273399, t, l, -200, [modal(0, .22, hz, 11, modes=4, hardness=.3, gain=-5, ratios=[1, 1.9, 2.7, 3.9]), g(369638, u, .13, 100, -9)], 760, 4) for (t, l), hz, u in zip(MAD, (392, 428, 376, 448, 410, 360), (.46, .76, 1.43, 2.09, 2.77, 3.14))], -8, {'eq': {'low_cut_hz': 100, 'high_cut_hz': 4200}})
pon('paso_crujido', 'foley', [[g(264155, .07, .3, -500)], [g(104096, .3, .35, -600)]], -13, {'eq': {'low_cut_hz': 200, 'high_cut_hz': 3800}})
pon('paso_tierra', 'foley', [paso(401346, t, l, -150, [], 380, 0) for t, l in ((.44, .14), (.83, .12), (1.58, .14), (2.39, .14), (3.18, .12))], -11, {'eq': {'low_cut_hz': 110, 'high_cut_hz': 3400}})
pon('paso_agua', 'foley', [[g(n, arranque(n), .3, -100, env=decay(.32, .004))] for n in (186747, 186748, 406757, 406775)], -10, {'eq': {'low_cut_hz': 180, 'high_cut_hz': 5500}})
pon('paso_pesado', 'foley', [[g(273116, t, .15, -1100), thump(0, 130, 50, .22, gain=-7), golpe(0, 420, .1, 4), g(187136, arranque(187136), .2, -700, -5)] for t in (1.04, 2.19, 3.42)], -4, {'eq': {'low_cut_hz': 45, 'high_cut_hz': 3500}})

# ---------- lo demás ----------
SAT = {'saturation': {'drive': .5, 'mix': .75}, 'eq': {'low_cut_hz': 60, 'high_cut_hz': 5500}}
a = arranque
pon('blunt', 'impact', [[g(n, a(n), .28, c, env=decay(.3, .001)), g(348244, a(348244), .16, c2, 1, hp(260)), golpe(0, 650, .09, 8), thump(0, 150, 58, .2, gain=-9)] for n, c, c2 in ((187136, 0, 100), (346693, -100, 0), (346692, -50, 200), (187136, -250, -100))], 0, SAT)
pon('kick', 'impact', [[g(348244, a(348244), .18, c, 0, env=decay(.2, .001)), golpe(0, 800, .06, 6), thump(0, 190, 70, .13, gain=-10)] for c in (-100, 150)], -2, SAT)
pon('splat', 'impact', [[g(n, a(n), .32, c, env=decay(.34, .002)), golpe(0, 1100, .05, 2)] for n, c in ((360942, -150), (361030, 0), (148972, 0))], -3, {'eq': {'low_cut_hz': 120, 'high_cut_hz': 5000}})
pon('boom', 'impact', [[g(94185, a(94185), 1.1, c, env=decay(1.1, .002)), thump(0, 120, 42, .45, gain=-6), golpe(0, 380, .25, 6), g(183451, a(183451), .4, -500, -8)] for c in (-100, -400)], 3, GRAN)
METAL = [1, 1.52, 2.44, 3.41, 4.77]
pon('parry', 'impact', [[modal(0, .55, hz, 95, hardness=.55, gain=-3, ratios=METAL), g(n, a(n), .25, 0, -3, lp(5200)), golpe(0, 1300, .04, 2), thump(0, 210, 90, .1, gain=-12)] for hz, n in ((740, 395264), (831, 395265), (698, 402181))], 1, {'eq': {'high_cut_hz': 6500, 'low_cut_hz': 90}, 'room': {'size': .9, 'decay': .45, 'mix': .1}})
pon('block', 'impact', [[g(103999, a(103999), .15, c), golpe(0, 900, .06, 3), modal(0, .2, 520, 30, hardness=.4, gain=-9, ratios=METAL)] for c in (-300, -100)], -2, {'eq': {'high_cut_hz': 5000, 'low_cut_hz': 90}})
pon('hurt', 'impact', [[g(346692, a(346692), .25, -200, env=decay(.28, .001)), g(n, t, .4, c, -2, hp(180)), golpe(0, 600, .08, 6)] for n, t, c in ((151921, .15, -100), (151921, .2, -250))], 1, SAT)
pon('whoosh', 'foley', [[whoosh(0, .3, 260, 1500, gain=2, q=1, peak=.45), g(60007, a(60007), .25, -400, -4)], [whoosh(0, .34, 220, 1200, gain=2, q=1, peak=.5), g(60013, a(60013), .28, -500, -5)]], -6, {'eq': {'high_cut_hz': 4500}})
pon('dash', 'foley', [[whoosh(0, .24, 350, 1900, gain=1, q=1, peak=.25), g(330967, a(330967), .2, 0, -3, hp(300))], [whoosh(0, .24, 300, 1700, gain=1, q=1, peak=.3), g(330967, a(330967) + .05, .2, -200, -3, hp(300))]], -6, {'eq': {'high_cut_hz': 4800}})
pon('jump', 'foley', [[g(330967, a(330967), .16, c, 2, hp(450)), noise(0, .1, 'pink', env=decay(.1, .008), filt=bp(900, .8), gain=2)] for c in (200, 0)], -10, {'eq': {'high_cut_hz': 3800}})
pon('land', 'foley', [[g(273116, t, .13, -300, 0, env=decay(.16, .001)), golpe(0, 760, .07, 7), thump(0, 150, 65, .12, gain=-13)] for t in (1.04, 2.19)], -7, {'eq': {'high_cut_hz': 3600, 'low_cut_hz': 70}})
pon('skid', 'foley', [[g(401346, 4.78, .29, -300), noise(0, .3, 'pink', env=swell(.3, .3), filt=bp(1100, .7), gain=0)]], -10, {'eq': {'high_cut_hz': 4000, 'low_cut_hz': 150}})
pon('hook', 'foley', [[whoosh(0, .28, 700, 2600, gain=0, q=1.4, peak=.7), g(398880, .05, .18, -200, -4), modal(.0, .2, 660, 40, hardness=.4, gain=-10, ratios=METAL)]], -5, {'eq': {'high_cut_hz': 5500}})
pon('zip', 'foley', [[whoosh(0, .3, 400, 2400, gain=2, q=1.6, peak=.8), g(157288, a(157288), .3, -400, -8)]], -6, {'eq': {'high_cut_hz': 5000}})
pon('morph', 'magic', [[whoosh(0, .5, 200, 1500, gain=0, q=1, peak=.7), modal(.25, .9, 293.66, 170, modes=4, hardness=.3, gain=-4, ratios=[1, 2.71, 5.2]), thump(.25, 160, 55, .3, gain=-6)]], -2, {'room': {'size': 1.3, 'decay': .8, 'mix': .18}, 'eq': {'high_cut_hz': 5000}})
CLA = 103999
pon('peril', 'impact', [[g(CLA, a(CLA), .1, 0), g(CLA, a(CLA), .15, c, 1, start=.11), tone(0, .36, [[0, 262], [.36, 350]], 'triangle', env=swell(.36, .8), gain=-9, tremolo={'rate_hz': 50, 'depth': .5})] for c in (200, 300)], 1, {'eq': {'high_cut_hz': 5000}})
pon('omen', 'magic', [[modal(0, 1.8, 293.66, 190, modes=5, hardness=.4, gain=0, ratios=[1, 2.0, 2.76, 4.1, 5.4]), g(209988, a(209988), 1.4, -700, -6), thump(0, 110, 50, .4, gain=-8), rumble(0, 260, 1.2, gain=-9, attack=.2)]], 0, {'room': {'size': 1.6, 'decay': 1.2, 'mix': .2}, 'eq': {'high_cut_hz': 4500}})
MO = (349279, 349275)
pon('prize', 'ui', [[bambu(0, x, -3), bambu(.08, y, -3), bambu(.16, z, -1, .6), modal(.16, .9, x, 150, modes=3, hardness=.2, gain=-10, ratios=[1, 2.71, 5.2]), g(m, a(m), .4, -200, -12)] for (x, y, z), m in (((466.16, 622.25, 932.33), MO[0]), ((523.25, 698.46, 1046.5), MO[1]))], -3, {'eq': {'high_cut_hz': 5500}, 'room': {'size': 1, 'decay': .6, 'mix': .12}})
pon('tap', 'ui', [[bambu(0, 622.25, 0, .14)]], -8, {'eq': {'high_cut_hz': 4500}})
pon('ally', 'ui', [[bambu(0, 466.16, 0, .3), bambu(.11, 698.46, 0, .45)]], -5, {'eq': {'high_cut_hz': 5000}, 'room': {'size': 1, 'decay': .5, 'mix': .1}})
pon('spell', 'magic', [[whoosh(0, .35, 300, 1900, gain=0, q=1, peak=.3), modal(.03, 1.0, hz, 150, modes=4, hardness=.3, gain=-3, ratios=[1, 2.71, 5.2, 8.1]), thump(0, 170, 60, .2, gain=-9)] for hz in (440, 493.88)], -3, {'room': {'size': 1.2, 'decay': .7, 'mix': .16}, 'eq': {'high_cut_hz': 6000}})
pon('ready', 'magic', [[modal(0, .8, 587.33, 150, modes=4, hardness=.3, gain=0, ratios=[1, 2.71, 5.2]), bambu(0, 1174.66, -7, .3)]], -4, {'room': {'size': .9, 'decay': .5, 'mix': .12}, 'eq': {'high_cut_hz': 6000}})
pon('charge', 'magic', [[noise(0, .55, 'pink', env=swell(.55, .8), filt={'type': 'bandpass', 'cutoff': [[0, 300, 'exp'], [.55, 1400]], 'q': 1.2}, gain=0), tone(0, .55, [[0, 196, 'exp'], [.55, 294]], 'triangle', env=swell(.55, .85), gain=-10)]], -8, {'eq': {'high_cut_hz': 4000}})
save(sys.argv[1], 'Stick Ronin', S, variants=1, channels=1)
print(len(S), 'sonidos ·', len(CREDITO), 'grabaciones')
if len(sys.argv) > 2:
    open(sys.argv[2], 'w').write(' '.join(map(str, sorted(CREDITO))))
