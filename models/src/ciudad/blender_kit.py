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

Ejes: Blender Z arriba; el GLB sale con Y arriba (X igual, Z del juego = −Y de Blender).
Un material por color (lo lee townGeo en el juego) y caras planas (estilo facetado).
"""
import bpy, bmesh, math, os, sys, random
from mathutils import Vector, Matrix, Euler

OUT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'ciudad'))

COL = dict(madera=(.24, .18, .15), madera2=(.36, .27, .22), madera3=(.45, .36, .28), teja=(.31, .31, .34),
           piedra=(.55, .53, .5), negro=(.1, .09, .1), tronco=(.29, .23, .2), pino=(.22, .27, .22),
           pino2=(.3, .35, .29), sugi=(.19, .23, .2), bambu=(.62, .6, .48), bambu2=(.5, .49, .38),
           saco=(.72, .66, .55), hierro=(.2, .2, .22))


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
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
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
