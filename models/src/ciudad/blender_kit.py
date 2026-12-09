"""Piezas de la Ciudad de la montaña hechas en Blender por código (9 dic 2026, a petición de Daniel).

Uso (sin ventana):
  blender -b --factory-startup --python models/src/ciudad/blender_kit.py [-- nombre nombre ...]

Sale models/ciudad/<nombre>.glb. Piezas:
  - Árboles con GEOMETRY NODES (un grupo de nodos por especie, se aplica al exportar):
      pino    matsu 松 de jardín: tronco torcido, ramas en pisos y almohadillas de follaje (niwaki)
      pino_b  otro matsu, más alto e inclinado
      cipres  sugi 杉: tronco recto con pisos de conos
      sugi_b  sugi grande para el bosque de fuera de la valla
  - Vallas de 3 m (X de 0 a 3, base en 0; el juego las estira de punto a punto del borde):
      kaki_ita   板塀 tablas de madera con tejadillo
      kaki_take  四つ目垣 bambú en cuadrícula con ataduras negras
  - Objetos abandonados: caja (cajas apiladas), carro (daihachi-guruma apoyado en las varas),
      carro_b (carro volcado con una rueda suelta y tablas)
  - Objetos pequeños (llenan la escena): oke 桶, kame 甕, lena 薪, tawara 俵, kasa_rota 和傘, kanban 看板,
      jizo 地蔵, tablas, tendedero, hierba, gorinto 五輪塔, piedras (derrumbe), farol_suelo

Ejes: Blender Z arriba; el GLB sale con Y arriba (X igual, Z del juego = −Y de Blender).
Un material por color (lo lee townGeo en el juego) y caras planas (estilo facetado).
"""
import bpy, bmesh, math, os, sys, random
from mathutils import Vector, Matrix, Euler

OUT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'ciudad'))

COL = dict(madera=(.24, .18, .15), madera2=(.36, .27, .22), madera3=(.45, .36, .28), teja=(.31, .31, .34),
           piedra=(.55, .53, .5), negro=(.1, .09, .1), tronco=(.29, .23, .2), pino=(.22, .27, .22),
           pino2=(.3, .35, .29), sugi=(.19, .23, .2), bambu=(.62, .6, .48), bambu2=(.5, .49, .38),
           saco=(.72, .66, .55), hierro=(.2, .2, .22), barro=(.42, .33, .27), barro2=(.32, .25, .21),
           paja=(.66, .6, .42), paja2=(.52, .47, .32), rojo=(.7, .07, .16), papel=(.9, .86, .78), tela=(.58, .56, .52),
           tela2=(.34, .33, .36), hierba=(.27, .31, .25), hierba2=(.36, .38, .3), piedra2=(.43, .42, .4))


def material(n):
    m = bpy.data.materials.get(n)
    if m:
        return m
    m = bpy.data.materials.new(n)
    m.use_nodes = True
    b = next(x for x in m.node_tree.nodes if x.type == 'BSDF_PRINCIPLED')
    c = COL[n]
    b.inputs['Base Color'].default_value = (c[0], c[1], c[2], 1)
    b.inputs['Roughness'].default_value = 1
    m.diffuse_color = (c[0], c[1], c[2], 1)
    return m


def limpiar():
    bpy.ops.wm.read_factory_settings(use_empty=True)


# ---------------------------------------------------------------- mallas a mano (vallas y objetos)
class M:
    def __init__(s):
        s.bm = {}

    def _b(s, c):
        if c not in s.bm:
            s.bm[c] = bmesh.new()
        return s.bm[c]

    def caja(s, c, sx, sy, sz, at=(0, 0, 0), rot=(0, 0, 0)):
        """Caja de tamaño (sx,sy,sz) con centro en at, girada (Euler XYZ en radianes)."""
        bm = s._b(c)
        R = Euler(rot).to_matrix().to_4x4()
        T = Matrix.Translation(Vector(at)) @ R @ Matrix.Diagonal((sx, sy, sz, 1))
        bmesh.ops.create_cube(bm, size=1, matrix=T)

    def cil(s, c, r, h, at=(0, 0, 0), rot=(0, 0, 0), lados=6):
        """Cilindro de eje Z local (centro en at)."""
        bm = s._b(c)
        R = Euler(rot).to_matrix().to_4x4()
        T = Matrix.Translation(Vector(at)) @ R
        bmesh.ops.create_cone(bm, cap_ends=True, segments=lados, radius1=r, radius2=r, depth=h, matrix=T)

    def esfera(s, c, r, at, esc=(1, 1, 1), sub=1):
        bm = s._b(c)
        T = Matrix.Translation(Vector(at)) @ Matrix.Diagonal((esc[0], esc[1], esc[2], 1))
        bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r, matrix=T)

    def torno(s, c, perfil, at=(0, 0, 0), lados=8, rot=(0, 0, 0), arco=1.0):
        """Sólido de revolución sobre Z: perfil [(radio, z)...] de abajo arriba; arco<1 = trozo (vasija rota)."""
        bm = s._b(c)
        T = Matrix.Translation(Vector(at)) @ Euler(rot).to_matrix().to_4x4()
        n = lados if arco >= 1 else lados + 1
        A = []
        for r, z in perfil:
            A.append([bm.verts.new(T @ Vector((r * math.cos(2 * math.pi * arco * k / lados), r * math.sin(2 * math.pi * arco * k / lados), z))) for k in range(n)])
        for i in range(len(A) - 1):
            for k in range(lados):
                k2 = (k + 1) % n if arco >= 1 else k + 1
                bm.faces.new((A[i][k], A[i][k2], A[i + 1][k2], A[i + 1][k]))
        if arco >= 1:
            bm.faces.new(A[0][::-1])

    def tri(s, c, a, b, d):
        bm = s._b(c)
        v = [bm.verts.new(p) for p in (a, b, d)]
        bm.faces.new(v)

    def prisma(s, c, L, w, h, at):
        """Tejadillo a dos aguas a lo largo de X (largo L, ancho w, alto h, base en at)."""
        bm = s._b(c)
        x0, x1 = at[0] - L / 2, at[0] + L / 2
        y, z = at[1], at[2]
        P = [(-w / 2, 0), (w / 2, 0), (0, h)]
        A = [bm.verts.new((x0, y + a, z + b)) for a, b in P]
        B = [bm.verts.new((x1, y + a, z + b)) for a, b in P]
        bm.faces.new(A[::-1])
        bm.faces.new(B)
        for i in range(3):
            j = (i + 1) % 3
            bm.faces.new((A[i], A[j], B[j], B[i]))

    def crear(s, nombre):
        objs = []
        for c, bm in s.bm.items():
            if not getattr(s, 'doble', False):
                bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
            else:  # piezas finas (papel, tela, paredes de cubo): se duplica todo con las caras al revés
                d = bmesh.ops.duplicate(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:])
                bmesh.ops.reverse_faces(bm, faces=[f for f in d['geom'] if isinstance(f, bmesh.types.BMFace)])
            me = bpy.data.meshes.new(nombre + '_' + c)
            bm.to_mesh(me)
            bm.free()
            for p in me.polygons:
                p.use_smooth = False
            o = bpy.data.objects.new(nombre + '_' + c, me)
            o.data.materials.append(material(c))
            bpy.context.scene.collection.objects.link(o)
            objs.append(o)
        return objs


def kaki_ita():
    """板塀: tablas verticales, postes, zócalo de piedra y tejadillo. De X=0 a X=3."""
    m, R = M(), random.Random(3)
    L, H = 3.0, 1.75
    m.caja('piedra', L, .34, .22, (L / 2, 0, .11))
    for x in (.08, L / 2, L - .08):
        m.caja('madera', .14, .14, H + .1, (x, 0, (H + .1) / 2))
    n = 15
    for i in range(n):
        x = (i + .5) * L / n
        h = H - .25 - R.uniform(0, .06)
        m.caja('madera2' if i % 3 else 'madera3', L / n - .015, .05, h, (x, .03 * (1 if i % 2 else -1), .22 + h / 2))
    m.caja('madera', L, .1, .08, (L / 2, 0, .55))
    m.caja('madera', L, .1, .08, (L / 2, 0, H - .25))
    m.prisma('teja', L + .05, .55, .22, (L / 2, 0, H - .02))
    m.caja('negro', L + .05, .08, .07, (L / 2, 0, H + .2))
    return m


def kaki_take():
    """四つ目垣: postes de bambú, 3 travesaños y cañas verticales en cuadrícula, atadas en negro."""
    m, R = M(), random.Random(5)
    L, H = 3.0, 1.35
    for x in (.06, L / 2, L - .06):
        m.cil('bambu2', .055, H + .12, (x, 0, (H + .12) / 2), lados=6)
        m.cil('negro', .058, .025, (x, 0, H + .1), lados=6)
    for z in (.35, .75, 1.15):
        m.cil('bambu', .028, L, (L / 2, .05, z), rot=(0, math.pi / 2, 0), lados=5)
    n = 11
    for i in range(n):
        x = (i + .5) * L / n
        h = H - R.uniform(0, .1)
        y = -.02 if i % 2 else .1
        m.cil('bambu', .022, h, (x, y, h / 2), lados=5)
        for z in (.35, .75, 1.15):
            if R.random() < .7:
                m.caja('negro', .05, .07, .05, (x, .04, z))
    return m


def tablon(m, c, L, at, rot):
    m.caja(c, L, .2, .04, at, rot)


def caja():
    """Tres cajas de madera apiladas (marcos y tablas) y una tapa caída."""
    m, R = M(), random.Random(11)

    def una(cx, cy, cz, s, giro):
        rot = (0, 0, giro)
        m.caja('madera2', s, s, s, (cx, cy, cz + s / 2), rot)
        e = s / 2 + .01
        for dx in (-1, 1):
            for dy in (-1, 1):
                v = Matrix.Rotation(giro, 3, 'Z') @ Vector((dx * (e - .03), dy * (e - .03), 0))
                m.caja('madera', .07, .07, s + .02, (cx + v.x, cy + v.y, cz + s / 2), rot)
        for dz in (.12, s - .12):
            m.caja('madera', s + .04, s + .04, .06, (cx, cy, cz + dz), rot)
        # tablas diagonales de dos caras
        for lado in (-1, 1):
            v = Matrix.Rotation(giro, 3, 'Z') @ Vector((0, lado * (e + .005), 0))
            m.caja('madera3', s * 1.25, .02, .09, (cx + v.x, cy + v.y, cz + s / 2), (0, math.atan2(1, 1) * lado, giro))
    una(0, 0, 0, .72, .05)
    una(.78, .1, 0, .65, -.2)
    una(.3, .05, .72, .62, .35)
    m.caja('madera3', .7, .7, .05, (-.65, .45, .2), (.0, .5, .8))  # tapa caída apoyada
    m.esfera('saco', .32, (-.55, -.4, .22), (1.1, 1, .7))
    return m


def rueda(m, at, r=.55, giro=(0, 0, 0), rota=False):
    """Rueda de carro: llanta de 12 tramos, 8 radios y buje. Eje local Y."""
    E = Euler(giro).to_matrix()
    n = 12
    for i in range(n):
        a0 = 2 * math.pi * i / n
        a1 = 2 * math.pi * (i + 1) / n
        p0 = Vector((math.cos(a0) * r, 0, math.sin(a0) * r))
        p1 = Vector((math.cos(a1) * r, 0, math.sin(a1) * r))
        c = (p0 + p1) / 2
        ang = math.atan2(p1.z - p0.z, p1.x - p0.x)
        rot = (E @ Euler((0, -ang, 0)).to_matrix()).to_euler()
        if rota and i in (2, 3):
            continue
        m.caja('madera', (p1 - p0).length + .03, .09, .09, Vector(at) + E @ c, rot)
    for i in range(8):
        if rota and i == 1:
            continue
        a = math.pi * i / 4
        c = Vector((math.cos(a) * r / 2, 0, math.sin(a) * r / 2))
        rot = (E @ Euler((0, -a, 0)).to_matrix()).to_euler()
        m.caja('madera2', r, .05, .05, Vector(at) + E @ c, rot)
    m.cil('hierro', .09, .16, Vector(at), (E @ Euler((math.pi / 2, 0, 0)).to_matrix()).to_euler(), lados=6)


def carro():
    """Daihachi-guruma abandonado: plataforma de tablas, varas largas apoyadas en el suelo, 2 ruedas y sacos."""
    m = M()
    r = .55
    inc = math.radians(13)  # se inclina hacia delante hasta apoyar las varas
    E = Euler((0, inc, 0)).to_matrix()

    def P(x, y, z):  # punto de la plataforma (eje en x=0, altura del eje = r)
        return Vector((0, 0, r)) + E @ Vector((x, y, z))
    rot = (0, inc, 0)
    for i in range(6):
        y = -.5 + .2 * i
        m.caja('madera2' if i % 2 else 'madera3', 2.1, .18, .05, P(.1, y, .12), rot)
    for y in (-.56, .56):
        m.caja('madera', 3.4, .08, .08, P(.55, y, .06), rot)   # varas
    m.caja('madera', .08, 1.2, .08, P(2.2, 0, .06), rot)      # travesaño de empujar
    for x in (-.8, .9):
        m.caja('madera', .08, 1.2, .08, P(x, 0, .06), rot)
    m.cil('hierro', .04, 1.5, Vector((0, 0, r)), (math.pi / 2, 0, 0), lados=5)
    for y in (-.68, .68):
        rueda(m, (0, y, r), r)
    m.esfera('saco', .3, P(-.3, -.2, .42), (1.2, .9, .75))
    m.esfera('saco', .28, P(.4, .25, .4), (1.1, 1, .7))
    m.caja('madera3', .5, .5, .45, P(-.5, .3, .38), (0, inc, .3))
    return m


def carro_b():
    """Carro volcado de lado, una rueda rota en el suelo y tablas sueltas."""
    m, R = M(), random.Random(21)
    r = .55
    # plataforma de canto (girada 80° sobre X)
    rot = (math.radians(78), 0, .15)
    E = Euler(rot).to_matrix()
    base = Vector((0, 0, .62))
    for i in range(6):
        y = -.5 + .2 * i
        m.caja('madera2' if i % 2 else 'madera3', 2.1, .18, .05, base + E @ Vector((0, y, 0)), rot)
    for y in (-.56, .56):
        m.caja('madera', 3.2, .08, .08, base + E @ Vector((.5, y, -.06)), rot)
    rueda(m, base + E @ Vector((0, .68, -.55)), r, giro=(math.radians(78) + math.pi / 2, 0, .15))
    rueda(m, (1.2, -1.0, .05), r, giro=(math.pi / 2, 0, .6), rota=True)   # rueda suelta tumbada
    for i in range(4):
        tablon(m, 'madera3', R.uniform(.7, 1.2), (R.uniform(-1.4, 1.6), R.uniform(-1.3, -.4), .03 + .04 * i), (0, 0, R.uniform(0, 3)))
    m.esfera('saco', .3, (-.6, -.7, .2), (1.2, 1, .65))
    return m


# ---------------------------------------------------------------- objetos pequeños de pueblo abandonado (9 dic 2026)
def oke():
    """桶 dos cubos de madera con aros, uno volcado."""
    m = M(); m.doble = True
    pf = [(.2, 0), (.23, .38)]
    m.torno('madera2', pf, (0, 0, 0), 8)
    m.torno('madera', [(.2, 0), (.2, .02)], (0, 0, 0), 8)
    for z in (.08, .3):
        m.torno('hierro', [(.205 + z * .08, z), (.21 + z * .08, z + .035)], (0, 0, 0), 8)
    m.torno('madera3', pf, (.55, .1, .21), 8, rot=(math.pi / 2, 0, .7))
    m.torno('hierro', [(.215, .1), (.22, .14)], (.55, .1, .21), 8, rot=(math.pi / 2, 0, .7))
    return m


def kame():
    """甕 tinaja de barro grande y otra rota a su lado."""
    m = M(); m.doble = True
    pf = [(.18, 0), (.3, .15), (.36, .38), (.3, .62), (.2, .72), (.22, .78)]
    m.torno('barro', pf, (0, 0, 0), 9)
    m.torno('barro2', pf[:4], (.62, .15, 0), 9, arco=.62)
    for k in range(4):
        a = k * 1.7
        m.caja('barro2', .18, .12, .03, (.55 + math.cos(a) * .4, .5 + math.sin(a) * .25, .015), (0, 0, a))
    return m


def lena():
    """薪 leña apilada contra una pared, con dos palos de soporte."""
    m = M()
    R = random.Random(31)
    for fila in range(4):
        n = 7 - (fila % 2)
        for i in range(n):
            x = -.8 + (i + (fila % 2) * .5) * .23
            m.cil('madera3' if (i + fila) % 3 else 'madera2', .1 + R.uniform(-.01, .02), .55, (x, 0, .1 + fila * .19), rot=(math.pi / 2, 0, R.uniform(-.08, .08)), lados=6)
    for x in (-.95, .7):
        m.caja('madera', .06, .06, .95, (x, .3, .47))
    return m


def tawara():
    """俵 balas de arroz de paja apiladas (3 + 2 + 1), atadas."""
    m = M()
    pts = [(-.45, 0), (0, 0), (.45, 0), (-.225, 1), (.225, 1), (0, 2)]
    for i, (x, f) in enumerate(pts):
        z = .2 + f * .36
        m.cil('paja' if i % 2 else 'paja2', .2, .62, (x, 0, z), rot=(math.pi / 2, 0, 0), lados=7)
        for y in (-.18, .18):
            m.cil('negro', .205, .03, (x, y, z), rot=(math.pi / 2, 0, 0), lados=6)
        for y in (-.31, .31):
            m.cil('paja2', .12, .04, (x, y * 1.06, z), rot=(math.pi / 2, 0, 0), lados=7)
    return m


def kasa_rota():
    """和傘 paraguas de papel roto en el suelo: cono plano rasgado, varillas y mango."""
    m = M(); m.doble = True
    R = random.Random(8)
    n = 12
    rr = .55
    c = Vector((0, 0, .12))
    for k in range(n):
        if k in (3, 4, 8):
            continue
        a0, a1 = 2 * math.pi * k / n, 2 * math.pi * (k + 1) / n
        r1 = rr * (R.uniform(.55, 1) if k % 4 == 1 else 1)
        p0 = Vector((math.cos(a0) * r1, math.sin(a0) * r1, .02))
        p1 = Vector((math.cos(a1) * rr, math.sin(a1) * rr, .02))
        m.tri('rojo' if k % 2 else 'papel', c, p0, p1)
    for k in range(0, n, 2):
        a = 2 * math.pi * k / n
        m.caja('madera', rr, .015, .015, (math.cos(a) * rr / 2, math.sin(a) * rr / 2, .07), (0, .2, a))
    m.cil('madera2', .018, .7, (.25, -.3, .03), rot=(math.pi / 2, 0, 1.1), lados=4)
    return m


def kanban():
    """看板 cartel de madera en dos patas, algo torcido, con una tabla caída."""
    m = M()
    inc = .12
    for x in (-.45, .45):
        m.caja('madera', .07, .07, 1.5, (x, 0, .75), (inc, 0, 0))
    m.caja('madera3', 1.05, .05, .7, (0, .12, 1.05), (inc, 0, 0))
    m.caja('madera', 1.15, .07, .06, (0, .1, 1.43), (inc, 0, 0))
    for z in (.85, 1.05, 1.25):  # trazos de tinta (kanji borrosos)
        m.caja('negro', .08, .02, .12, (-.05 + (z - 1.05) * .3, .155, z), (inc, 0, z))
    m.caja('madera3', .9, .2, .04, (.4, -.45, .02), (0, 0, .5))
    return m


def jizo():
    """地蔵 estatua de piedra pequeña con babero rojo y gorro, sobre una base."""
    m = M()
    m.caja('piedra2', .5, .45, .18, (0, 0, .09))
    m.torno('piedra', [(.17, .18), (.2, .4), (.17, .62), (0, .66)], (0, 0, 0), 8)
    m.esfera('piedra', .13, (0, 0, .76), sub=1)
    m.torno('rojo', [(.21, .5), (.24, .42), (.17, .62)], (0, 0, 0), 8)
    m.torno('rojo', [(.135, .8), (.1, .9), (0, .93)], (0, 0, 0), 8)
    return m


def tablas():
    """Montón de tablas y vigas rotas tiradas."""
    m = M()
    R = random.Random(44)
    for i in range(7):
        L = R.uniform(.7, 1.6)
        m.caja('madera3' if i % 2 else 'madera2', L, R.uniform(.14, .22), .04, (R.uniform(-.4, .4), R.uniform(-.4, .4), .03 + i * .035), (R.uniform(-.1, .1), R.uniform(-.06, .06), R.uniform(0, 3.1)))
    m.caja('madera', 1.4, .12, .12, (.1, .5, .1), (0, .15, .3))
    return m


def tendedero():
    """Tendedero de bambú en dos aspas con trapos raídos colgando (2,4 m)."""
    m = M(); m.doble = True
    R = random.Random(13)
    for x in (-1.2, 1.2):
        for s in (-1, 1):
            m.cil('bambu2', .025, 1.9, (x, s * .25, .9), rot=(s * .28, 0, 0), lados=5)
    m.cil('bambu', .03, 2.7, (0, 0, 1.75), rot=(0, math.pi / 2, 0), lados=5)
    x = -1.0
    while x < .9:
        w = R.uniform(.3, .55)
        h = R.uniform(.45, .9)
        c = R.choice(['tela', 'tela2', 'papel'])
        bm = m._b(c)
        a = [bm.verts.new(v) for v in ((x, 0, 1.73), (x + w, 0, 1.73), (x + w, R.uniform(-.05, .05), 1.73 - h * R.uniform(.6, 1)), (x + w * .5, 0, 1.73 - h * .7), (x, R.uniform(-.05, .05), 1.73 - h))]
        bm.faces.new(a)
        x += w + R.uniform(.05, .2)
    return m


def hierba():
    """Mata de hierba seca: hojas finas en abanico (muy barata, se pone a montones)."""
    m = M(); m.doble = True
    R = random.Random(2)
    for i in range(9):
        a = R.uniform(0, 2 * math.pi)
        h = R.uniform(.25, .5)
        b = Vector((math.cos(a) * .06, math.sin(a) * .06, 0))
        t = Vector((math.cos(a) * R.uniform(.12, .28), math.sin(a) * R.uniform(.12, .28), h))
        n = Vector((-math.sin(a), math.cos(a), 0)) * .035
        m.tri('hierba' if i % 2 else 'hierba2', b - n, b + n, t)
    return m


def gorinto():
    """五輪塔 torre funeraria de piedra de cinco piezas, algo ladeada."""
    m = M()
    m.caja('piedra2', .42, .42, .3, (0, 0, .15), (0, 0, .1))
    m.esfera('piedra', .22, (0, 0, .46), (1, 1, .85), sub=1)
    m.prisma('piedra2', .5, .5, .2, (0, 0, .62))
    m.torno('piedra', [(.12, .8), (.13, .9), (0, .98)], (0, 0, 0), 6)
    m.esfera('piedra', .08, (0, 0, 1.04), sub=1)
    return m


def piedras():
    """Derrumbe: piedras sueltas de distintos tamaños (pie de los muros)."""
    m = M()
    R = random.Random(77)
    for i in range(6):
        r = R.uniform(.15, .42)
        m.esfera('piedra' if i % 2 else 'piedra2', r, (R.uniform(-.7, .7), R.uniform(-.5, .5), r * .45), (R.uniform(.9, 1.4), 1, R.uniform(.6, .9)), sub=1)
    return m


def farol_suelo():
    """Farolillos caídos y aplastados en el suelo, con su cordel."""
    m = M(); m.doble = True
    for i, (x, y, rojo) in enumerate(((0, 0, True), (.45, .25, False))):
        pf = [(.0, -.02), (.12, 0), (.17, .12), (.16, .26), (.1, .34), (0, .35)]
        m.torno('rojo' if rojo else 'papel', pf, (x, y, .14), 7, rot=(math.pi / 2 - .2, 0, .8 + i))
        m.torno('negro', [(.09, 0), (.09, .04)], (x, y, .14), 7, rot=(math.pi / 2 - .2, 0, .8 + i))
    m.cil('negro', .008, 1.1, (.2, .1, .02), rot=(math.pi / 2, 0, 1.3), lados=3)
    return m


# ---------------------------------------------------------------- árboles con geometry nodes
class NG:
    """Ayuda pequeña para montar un grupo de nodos de geometría desde código."""

    def __init__(s, nombre):
        s.g = bpy.data.node_groups.new(nombre, 'GeometryNodeTree')
        s.g.interface.new_socket('Geometry', in_out='INPUT', socket_type='NodeSocketGeometry')
        s.g.interface.new_socket('Geometry', in_out='OUTPUT', socket_type='NodeSocketGeometry')
        s.out = s.n('NodeGroupOutput')

    def n(s, tipo, **props):
        nd = s.g.nodes.new(tipo)
        for k, v in props.items():
            setattr(nd, k, v)
        return nd

    def L(s, a, b):
        s.g.links.new(a, b)

    def math(s, op, a, b=None):
        nd = s.n('ShaderNodeMath', operation=op)
        for i, v in enumerate((a, b)):
            if v is None:
                continue
            if isinstance(v, (int, float)):
                nd.inputs[i].default_value = v
            else:
                s.L(v, nd.inputs[i])
        return nd.outputs[0]

    def vec(s, op, a, b=None, esc=None):
        nd = s.n('ShaderNodeVectorMath', operation=op)
        for i, v in enumerate((a, b)):
            if v is None:
                continue
            if isinstance(v, (tuple, list)):
                nd.inputs[i].default_value = v
            else:
                s.L(v, nd.inputs[i])
        if esc is not None:
            sk = nd.inputs['Scale']
            if isinstance(esc, (int, float)):
                sk.default_value = esc
            else:
                s.L(esc, sk)
        return nd.outputs[0]

    def xyz(s, x=0, y=0, z=0):
        nd = s.n('ShaderNodeCombineXYZ')
        for k, v in zip('XYZ', (x, y, z)):
            if isinstance(v, (int, float)):
                nd.inputs[k].default_value = v
            else:
                s.L(v, nd.inputs[k])
        return nd.outputs[0]

    def rnd(s, lo, hi, seed, tipo='FLOAT'):
        nd = s.n('FunctionNodeRandomValue', data_type=tipo)
        if tipo == 'FLOAT':
            nd.inputs['Min'].default_value = lo
            nd.inputs['Max'].default_value = hi
            nd.inputs['Seed'].default_value = seed
            return nd.outputs['Value']
        nd.inputs[0].default_value = lo
        nd.inputs[1].default_value = hi
        nd.inputs['Seed'].default_value = seed
        return nd.outputs[0]

    def mat(s, geo, nombre):
        nd = s.n('GeometryNodeSetMaterial')
        s.L(geo, nd.inputs['Geometry'])
        nd.inputs['Material'].default_value = material(nombre)
        return nd.outputs['Geometry']

    def tubo(s, curva, r0, r1, lados):
        """Curva → malla con grosor que va de r0 (base) a r1 (punta)."""
        sp = s.n('GeometryNodeSplineParameter')
        rad = s.n('ShaderNodeMapRange')
        s.L(sp.outputs['Factor'], rad.inputs['Value'])
        rad.inputs['To Min'].default_value = r0
        rad.inputs['To Max'].default_value = r1
        sr = s.n('GeometryNodeSetCurveRadius')
        s.L(curva, sr.inputs['Curve'])
        s.L(rad.outputs['Result'], sr.inputs['Radius'])
        cir = s.n('GeometryNodeCurvePrimitiveCircle')
        cir.inputs['Resolution'].default_value = lados
        cir.inputs['Radius'].default_value = 1
        cm = s.n('GeometryNodeCurveToMesh')
        s.L(sr.outputs['Curve'], cm.inputs['Curve'])
        s.L(cir.outputs['Curve'], cm.inputs['Profile Curve'])
        cm.inputs['Fill Caps'].default_value = True
        if 'Scale' in cm.inputs:  # Blender 4.3+: el grosor sale del radio de la curva
            rr = s.n('GeometryNodeInputRadius')
            s.L(rr.outputs[0], cm.inputs['Scale'])
        return cm.outputs['Mesh']

    def linea(s, a, b, n):
        ln = s.n('GeometryNodeCurvePrimitiveLine')
        ln.inputs['Start'].default_value = a
        ln.inputs['End'].default_value = b
        rs = s.n('GeometryNodeResampleCurve')
        s.L(ln.outputs['Curve'], rs.inputs['Curve'])
        rs.inputs['Count'].default_value = n
        return rs.outputs['Curve']

    def ruido_z(s, geo, sel, amp, escala, seed_w, H, pot=1.3, lean=(0, 0)):
        """Dobla toda la geometría según su altura: ruido(z)·(z/H)^pot + inclinación·(z/H)^2."""
        pos = s.n('GeometryNodeInputPosition')
        sep = s.n('ShaderNodeSeparateXYZ')
        s.L(pos.outputs[0], sep.inputs[0])
        z = sep.outputs['Z']
        nz = s.n('ShaderNodeTexNoise', noise_dimensions='2D')
        s.L(s.xyz(z, seed_w), nz.inputs['Vector'])
        nz.inputs['Scale'].default_value = escala
        c = s.vec('SUBTRACT', nz.outputs['Color'], (.5, .5, .5))
        t = s.math('DIVIDE', z, H)
        t = s.math('MAXIMUM', t, 0)
        f = s.math('POWER', t, pot)
        off = s.vec('SCALE', c, esc=s.math('MULTIPLY', f, amp * 2))
        off = s.vec('MULTIPLY', off, (1, 1, .15))
        t2 = s.math('MULTIPLY', t, t)
        ln = s.vec('SCALE', (lean[0], lean[1], 0), esc=t2)
        off = s.vec('ADD', off, ln)
        sp = s.n('GeometryNodeSetPosition')
        s.L(geo, sp.inputs['Geometry'])
        if sel is not None:
            s.L(sel, sp.inputs['Selection'])
        s.L(off, sp.inputs['Offset'])
        return sp.outputs['Geometry']

    def grumos(s, geo, nombre_mat, amp, escala):
        """Deforma con ruido 3D solo las caras de un material (follaje con bultos)."""
        ms = s.n('GeometryNodeMaterialSelection')
        ms.inputs['Material'].default_value = material(nombre_mat)
        pos = s.n('GeometryNodeInputPosition')
        nz = s.n('ShaderNodeTexNoise')
        s.L(pos.outputs[0], nz.inputs['Vector'])
        nz.inputs['Scale'].default_value = escala
        c = s.vec('SUBTRACT', nz.outputs['Color'], (.5, .5, .5))
        off = s.vec('SCALE', c, esc=amp * 2)
        sp = s.n('GeometryNodeSetPosition')
        s.L(geo, sp.inputs['Geometry'])
        s.L(ms.outputs[0], sp.inputs['Selection'])
        s.L(off, sp.inputs['Offset'])
        return sp.outputs['Geometry']

    def plano(s, geo):
        ss = s.n('GeometryNodeSetShadeSmooth')
        s.L(geo, ss.inputs['Geometry'])
        ss.inputs['Shade Smooth'].default_value = False
        return ss.outputs['Geometry']

    def unir(s, *geos):
        j = s.n('GeometryNodeJoinGeometry')
        for g in reversed(geos):
            s.L(g, j.inputs[0])
        return j.outputs[0]

    def en_puntos(s, puntos, inst, rot=None, esc=None):
        ip = s.n('GeometryNodeInstanceOnPoints')
        s.L(puntos, ip.inputs['Points'])
        s.L(inst, ip.inputs['Instance'])
        if rot is not None:
            s.L(rot, ip.inputs['Rotation'])
        if esc is not None:
            s.L(esc, ip.inputs['Scale'])
        ri = s.n('GeometryNodeRealizeInstances')
        s.L(ip.outputs['Instances'], ri.inputs[0])
        return ri.outputs[0]

    def puntos_tronco(s, z0, z1, n):
        ml = s.n('GeometryNodeMeshLine')
        ml.inputs['Count'].default_value = n
        ml.inputs['Start Location'].default_value = (0, 0, z0)
        ml.inputs['Offset'].default_value = (0, 0, (z1 - z0) / max(1, n - 1))
        return ml.outputs['Mesh']

    def transf(s, geo, t=(0, 0, 0), r=(0, 0, 0), e=(1, 1, 1)):
        nd = s.n('GeometryNodeTransform')
        s.L(geo, nd.inputs['Geometry'])
        nd.inputs['Translation'].default_value = t
        nd.inputs['Rotation'].default_value = r
        nd.inputs['Scale'].default_value = e
        return nd.outputs['Geometry']

    def fin(s, geo):
        s.L(s.plano(geo), s.out.inputs[0])
        return s.g


def ico(g, r, sub=2):
    nd = g.n('GeometryNodeMeshIcoSphere')
    nd.inputs['Radius'].default_value = r
    nd.inputs['Subdivisions'].default_value = sub
    return nd.outputs['Mesh']


def gn_matsu(nombre, H=4.2, ramas=6, largo=1.5, lean=(.7, .2), semilla=1):
    """松 matsu de jardín: tronco torcido + ramas casi horizontales con almohadillas de follaje."""
    g = NG(nombre)
    tronco = g.mat(g.tubo(g.linea((0, 0, 0), (0, 0, H), 12), .24, .08, 6), 'tronco')
    # rama: curva un poco hacia arriba con almohadilla grande al final y otra pequeña detrás
    rama = g.mat(g.tubo(g.linea((0, 0, 0), (largo, 0, largo * .28), 5), .07, .03, 4), 'tronco')
    pad = g.mat(g.transf(ico(g, 1, 2), (largo + .15, 0, largo * .28 + .12), (0, 0, 0), (.85, .75, .32)), 'pino')
    pad2 = g.mat(g.transf(ico(g, 1, 1), (largo * .55, 0, largo * .2 + .1), (0, 0, .4), (.45, .4, .2)), 'pino2')
    comp = g.unir(rama, pad, pad2)
    pts = g.puntos_tronco(H * .38, H * .92, ramas)
    # giro alrededor del tronco: ~137,5° entre ramas (filotaxis) + algo al azar; las de arriba más cortas
    idx = g.n('GeometryNodeInputIndex').outputs[0]
    ang = g.math('ADD', g.math('MULTIPLY', idx, 2.4), g.rnd(-.5, .5, semilla))
    rot = g.xyz(g.rnd(-.12, .12, semilla + 1), g.rnd(-.25, -.05, semilla + 2), ang)
    e = g.math('SUBTRACT', 1.15, g.math('MULTIPLY', idx, .55 / ramas))
    e = g.math('MULTIPLY', e, g.rnd(.8, 1.1, semilla + 3))
    ramas_g = g.en_puntos(pts, comp, rot, g.xyz(e, e, e))
    copa = g.mat(g.transf(ico(g, 1, 2), (0, 0, H + .1), (0, 0, .3), (.9, .85, .42)), 'pino')
    copa2 = g.mat(g.transf(ico(g, 1, 1), (.35, .2, H - .35), (0, 0, 0), (.55, .5, .25)), 'pino2')
    todo = g.unir(tronco, ramas_g, copa, copa2)
    todo = g.grumos(todo, 'pino', .16, 1.6)
    todo = g.grumos(todo, 'pino2', .12, 2.2)
    todo = g.ruido_z(todo, None, .55, .35, semilla * 3.7, H, 1.2, lean)
    return g.fin(todo)


def gn_sugi(nombre, H=6.5, pisos=7, R0=1.5, semilla=4):
    """杉 sugi: tronco recto y pisos de conos que se estrechan hacia arriba, cada uno algo ladeado."""
    g = NG(nombre)
    tronco = g.mat(g.tubo(g.linea((0, 0, 0), (0, 0, H * .97), 6), .2, .05, 6), 'tronco')
    cono = g.n('GeometryNodeMeshCone')
    cono.inputs['Vertices'].default_value = 7
    cono.inputs['Radius Top'].default_value = 0
    cono.inputs['Radius Bottom'].default_value = R0
    cono.inputs['Depth'].default_value = H * .26
    piso = g.mat(cono.outputs['Mesh'], 'sugi')
    pts = g.puntos_tronco(H * .3, H * .9, pisos)
    idx = g.n('GeometryNodeInputIndex').outputs[0]
    rot = g.xyz(g.rnd(-.08, .08, semilla), g.rnd(-.08, .08, semilla + 1), g.math('MULTIPLY', idx, 1.1))
    e = g.math('SUBTRACT', 1.0, g.math('MULTIPLY', idx, .8 / pisos))
    e = g.math('MULTIPLY', e, g.rnd(.88, 1.08, semilla + 2))
    pis = g.en_puntos(pts, piso, rot, g.xyz(e, e, g.math('ADD', g.math('MULTIPLY', e, .5), .5)))
    todo = g.unir(tronco, pis)
    todo = g.grumos(todo, 'sugi', .13, 1.3)
    todo = g.ruido_z(todo, None, .25, .3, semilla * 2.3, H, 1.5, (.15, -.1))
    return g.fin(todo)


def arbol(grupo):
    me = bpy.data.meshes.new('base')
    o = bpy.data.objects.new(grupo.name, me)
    bpy.context.scene.collection.objects.link(o)
    mod = o.modifiers.new('arbol', 'NODES')
    mod.node_group = grupo
    # los materiales del grupo deben estar en el objeto para exportar
    for n in ('tronco', 'pino', 'pino2', 'sugi'):
        o.data.materials.append(material(n))
    return [o]


PIEZAS = {
    'pino': lambda: arbol(gn_matsu('pino', 4.2, 6, 1.5, (.6, .25), 1)),
    'pino_b': lambda: arbol(gn_matsu('pino_b', 5.2, 7, 1.7, (-.9, .4), 7)),
    'cipres': lambda: arbol(gn_sugi('cipres', 6.2, 7, 1.35, 4)),
    'sugi_b': lambda: arbol(gn_sugi('sugi_b', 8.5, 8, 1.8, 9)),
    'kaki_ita': lambda: kaki_ita().crear('kaki_ita'),
    'kaki_take': lambda: kaki_take().crear('kaki_take'),
    'caja': lambda: caja().crear('caja'),
    'carro': lambda: carro().crear('carro'),
    'carro_b': lambda: carro_b().crear('carro_b'),
}
for _n in ('oke', 'kame', 'lena', 'tawara', 'kasa_rota', 'kanban', 'jizo', 'tablas', 'tendedero', 'hierba', 'gorinto', 'piedras', 'farol_suelo'):
    PIEZAS[_n] = (lambda f, n: (lambda: f().crear(n)))(globals()[_n], _n)


def exportar(objs, ruta):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=ruta, export_format='GLB', use_selection=True, export_apply=True,
                              export_yup=True, export_normals=True, export_materials='EXPORT')


def tris(objs):
    dg = bpy.context.evaluated_depsgraph_get()
    t = 0
    for o in objs:
        me = o.evaluated_get(dg).to_mesh()
        me.calc_loop_triangles()
        t += len(me.loop_triangles)
        o.evaluated_get(dg).to_mesh_clear()
    return t


def main():
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    nombres = args or list(PIEZAS)
    os.makedirs(OUT, exist_ok=True)
    for n in nombres:
        limpiar()
        objs = PIEZAS[n]()
        bpy.context.view_layer.update()
        ruta = os.path.join(OUT, n + '.glb')
        exportar(objs, ruta)
        dg = bpy.context.evaluated_depsgraph_get()
        mn = Vector((1e9,) * 3)
        mx = Vector((-1e9,) * 3)
        for o in objs:
            ev = o.evaluated_get(dg)
            for v in ev.to_mesh().vertices:
                w = o.matrix_world @ v.co
                mn = Vector(map(min, mn, w))
                mx = Vector(map(max, mx, w))
            ev.to_mesh_clear()
        print('OK', n, 'tris', tris(objs), 'min', tuple(round(c, 2) for c in mn), 'max', tuple(round(c, 2) for c in mx))


main()
