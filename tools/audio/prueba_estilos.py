"""Prueba de escucha: 6 sonidos en 3 estilos (27 dic 2026). python tools/audio/prueba_estilos.py proyecto.json
A = seco y natural · B = tinta y madera · C = arcade con pegada."""
import sys
from grabaciones import *
from sfxkit import *


def g(nums, start, length, gain=0.0, filt=None, env=None, c=0, umbral=0.12, **k):
    nums = nums if isinstance(nums, (list, tuple)) else [nums]
    return rec(pack(nums[0]), toma(*nums, umbral=umbral), start, length, cents=c, gain=gain, filt=filt, env=env or decay(length, .001), **k)


def bambu(start, hz, gain=0.0, num=130531, length=.45):
    return g(num, start, length, gain, c=cents(num, hz))


def taiko(start, hz=86, gain=0.0, length=.42):
    return [modal(start, length, hz, 14, modes=5, hardness=.35, gain=gain, ratios=[1, 1.59, 2.14, 2.3, 2.65]), thump(start, hz * 1.7, hz * .8, length * .7, gain=gain - 1),
            noise(start, .03, 'pink', env=decay(.03, .001), filt=bp(1500, .8), gain=gain + 2)]


SW = [395264, 395265, 402181]          # espadas moviéndose
AIRE = [60004, 60013, 60007]           # tajos al aire
CLAP = [103999]                        # madera contra madera
PUNO, CUERPO, CARNE = [348244], [187136, 346693, 346692], [360942, 361030]
S = []


def par(i, nota_, cat, a, b, c, var, trim=0, **k):
    for e, (capas, cadena) in zip('abc', (a, b, c)):
        S.append(sound(f'{i}_{e}', cat, nota_, capas, chain=cadena, vary=var, trim_db=trim, **k))


V = {'pitch_cents': 45, 'gain_db': 1.2}
par('tajo', 'El filo corta a un enemigo. Suena cientos de veces.', 'impact',
    ([g(AIRE, 0, .16, 1, hp(500)), g(CARNE, 0, .13, 1, hp(280)), noise(0, .07, 'pink', env=decay(.07, .001), filt=bp(1700, .8), gain=5), thump(0, 190, 85, .10, gain=-15)], {'eq': {'high_cut_hz': 5500, 'low_cut_hz': 90}, 'saturation': {'drive': .5, 'mix': .8}}),
    ([whoosh(0, .18, 600, 2100, gain=10, q=1.0, peak=.12), g(172629, 0, .10, -5, bp(1800, .7)), bambu(0, 622, -9, length=.16), thump(0, 170, 80, .11, gain=-17)], {'eq': {'high_cut_hz': 4500, 'low_cut_hz': 90}, 'room': {'size': .7, 'decay': .25, 'mix': .08}}),
    ([g(SW, 0, .15, 2, hp(700)), tone(0, .11, [[0, 1700], [.10, 420]], 'triangle', env=decay(.11, .001), gain=-13), g(PUNO, 0, .14, -4, hp(300)), noise(0, .05, 'white', env=decay(.05, .001), filt=bp(2300, .8), gain=2), thump(0, 220, 80, .12, gain=-11)],
     {'saturation': {'drive': .35, 'mix': .5}, 'eq': {'high_cut_hz': 6500, 'low_cut_hz': 80}}), V)
par('golpe', 'La maza o un puño dan de lleno.', 'impact',
    ([g(CUERPO, 0, .30, 0, hp(130)), g(PUNO, 0, .2, 2, hp(260)), noise(0, .09, 'pink', env=decay(.09, .001), filt=bp(650, .8), gain=8), thump(0, 150, 58, .2, gain=-9)], {'eq': {'low_cut_hz': 55, 'high_cut_hz': 5000}, 'saturation': {'drive': .55, 'mix': .85}}),
    ([*taiko(0, 98, -14, .45), bambu(0, 311, -4, length=.2), g(CLAP, 0, .14, -3, hp(250), umbral=.3), noise(0, .12, 'pink', env=decay(.12, .001), filt=bp(520, .9), gain=7)], {'saturation': {'drive': .45, 'mix': .6}, 'room': {'size': 1, 'decay': .45, 'mix': .12}, 'eq': {'high_cut_hz': 4200}}),
    ([g(171505, 0, .3, -7), g(PUNO, 0, .2, 3, hp(300)), crack(0, gain=-6, cutoff=2000), noise(0, .13, 'pink', env=decay(.13, .001), filt=bp(850, .7), gain=10), thump(0, 240, 52, .24, gain=-8)],
     {'saturation': {'drive': .55, 'mix': .6}, 'compressor': {'threshold_db': -20, 'ratio': 4, 'attack_ms': 9, 'release_ms': 90}, 'eq': {'high_cut_hz': 7000}}), V)
par('esquiva', 'Esquiva perfecta: el momento más tuyo. Se tiene que notar.', 'magic',
    ([g(AIRE, 0, .26, -5, lp(5000), c=-300), modal(.015, .7, 740, 120, modes=4, hardness=.35, gain=-9), thump(0, 140, 70, .12, gain=-16)], {'room': {'size': .9, 'decay': .5, 'mix': .12}}),
    ([modal(0, 1.1, 587.33, 170, modes=4, hardness=.25, gain=-3, ratios=[1, 2.71, 5.2, 8.1]), bambu(.0, 880, -7), bambu(.085, 1174.66, -7), whoosh(0, .3, 350, 1500, gain=-3, q=1, peak=.35)], {'room': {'size': 1.3, 'decay': .8, 'mix': .18}, 'eq': {'high_cut_hz': 6500}}),
    ([whoosh(0, .22, 500, 3200, gain=0, q=1.6, peak=.5), fm(0, .5, 880, 2, [[0, 2.2], [.4, .1]], env=decay(.5, .001), gain=-7), fm(.07, .65, 1318.5, 2, [[0, 2.0], [.4, .1]], env=decay(.65, .001), gain=-7), thump(0, 260, 50, .24, gain=-2)],
     {'room': {'size': 1, 'decay': .6, 'mix': .14}}), {'pitch_cents': 15}, 1)
par('salto', 'Saltas. Suena mucho, así que va suave.', 'foley',
    ([g(330967, 0, .17, 2, hp(450)), noise(0, .1, 'pink', env=decay(.1, .008), filt=bp(900, .8), gain=2)], {'eq': {'high_cut_hz': 3800}}),
    ([whoosh(0, .2, 260, 1100, gain=4, q=.9, peak=.15), bambu(0, 440, -10, length=.14)], {'eq': {'high_cut_hz': 3800}}),
    ([tone(0, .16, [[0, 330], [.14, 720]], 'triangle', env=decay(.16, .003), gain=-10), g(AIRE, 0, .16, -1, hp(500))], {}), {'pitch_cents': 60, 'gain_db': 1}, -7)
par('peligro', 'Un enemigo va a pegarte. Tiene que oírse por encima de todo.', 'impact',
    ([g(CLAP, 0, .16, 0, hp(260), umbral=.3), g(CLAP, .13, .22, 1, hp(260), c=200, umbral=.3), tone(0, .42, [[0, 196], [.42, 262]], 'triangle', env=swell(.42, .8), gain=-9, tremolo={'rate_hz': 55, 'depth': .6})], {}),
    (taiko(0, 128, -10, .2) + taiko(.13, 152, -8, .34) + [bambu(0, 466, 0, length=.16), bambu(.13, 622, 2, length=.3), g(CLAP, 0, .1, -4, hp(300), umbral=.3), g(CLAP, .13, .14, -3, hp(300), umbral=.3), tone(.05, .36, [[0, 311], [.36, 330]], 'triangle', env=swell(.36, .7), gain=-11, tremolo={'rate_hz': 45, 'depth': .6})], {'room': {'size': .9, 'decay': .35, 'mix': .1}}),
    ([fm(0, .13, 440, 1.41, 1.6, env=decay(.13, .001), gain=-3), fm(.12, .28, 622, 1.41, 1.8, env=decay(.28, .001), gain=-2), tone(0, .38, [[0, 220], [.38, 330]], 'saw', env=swell(.38, .8), gain=-13, filt=lp(2200), tremolo={'rate_hz': 70, 'depth': .7}), thump(0, 180, 70, .14, gain=-12)], {}), {'pitch_cents': 12}, 1)
MONEDA = [349279, 349275, 349280]
P5 = [523.25, 659.26, 783.99, 1046.5]
par('premio', 'Coges algo bueno: cofre, arma, piedra.', 'ui',
    ([g(MONEDA, 0, .4, -6, lp(6000)), modal(.02, .6, 1046.5, 110, modes=3, hardness=.3, gain=-9), modal(.12, .7, 1568, 130, modes=3, hardness=.3, gain=-10)], {'room': {'size': .7, 'decay': .4, 'mix': .1}}),
    ([bambu(0, 466.16, -3), bambu(.085, 622.25, -3), bambu(.17, 932.33, -1, length=.6), modal(.18, 1.0, 466.16, 150, modes=3, hardness=.2, gain=-10, ratios=[1, 2.71, 5.2])], {'eq': {'high_cut_hz': 5500}, 'room': {'size': 1.1, 'decay': .6, 'mix': .15}}),
    ([fm(i * .06, .3 if i < 3 else .6, h, 3, [[0, 1.4], [.25, .1]], env=decay(.3 if i < 3 else .6, .001), gain=-5) for i, h in enumerate(P5)] + [tone(.18, .5, 261.63, 'triangle', env=decay(.5, .005), gain=-10)], {'delay': {'time': .11, 'feedback': .25, 'mix': .15}}), {'pitch_cents': 8}, 0)
save(sys.argv[1], 'Stick Ronin prueba de estilos', S, variants=3, channels=1)
print(len(S), 'sonidos')
