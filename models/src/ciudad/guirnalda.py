"""Guirnaldas de farolillos (chōchin) para la Ciudad de la montaña, hechas por código en Blender.

Uso (sin ventana):
  blender -b --factory-startup --python models/src/ciudad/guirnalda.py

Sale models/ciudad/guirnalda_<largo>.glb para tres largos (4,5 / 6,5 / 9 m).
Cada guirnalda va de X=0 a X=largo, con los dos extremos a la altura 0, y cuelga hacia abajo.
En el juego (townLoad) se estira en X hasta el largo real de la cuerda, que va de casa a casa.

Lleva:
  - cuerda trenzada de dos cabos en catenaria (shimenawa fina),
  - farolillos de papel con costillas, tapas negras, banda y borla,
  - shide (tiras de papel en zigzag) entre farolillo y farolillo,
  - nudos donde cuelga cada farolillo.
Todo facetado (sombreado plano) y con un material por color, que es lo que lee townGeo.
"""
import bpy, bmesh, math, os, random
from mathutils import Vector, Matrix

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'ciudad')
LARGOS = [4.5, 6.5, 9.0]

COL = {
    'cuerda': (0.10, 0.07, 0.08),
    'cuerda2': (0.20, 0.15, 0.14),
    'papel': (0.91, 0.86, 0.78),
    'rojo': (0.70, 0.07, 0.16),
    'tapa': (0.08, 0.06, 0.07),
    'shide': (0.95, 0.93, 0.88),
    'borla': (0.55, 0.05, 0.12),
}


def limpiar():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def material(nombre):
    m = bpy.data.materials.get(nombre)
    if m:
        return m
    m = bpy.data.materials.new(nombre)
    m.use_nodes = True
    bsdf = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    c = COL[nombre]
    bsdf.inputs['Base Color'].default_value = (c[0], c[1], c[2], 1)
    bsdf.inputs['Roughness'].default_value = 1.0
    m.diffuse_color = (c[0], c[1], c[2], 1)
    return m


class Malla:
    """Acumula caras por color y crea un objeto por color al final."""

    def __init__(s):
        s.bm = {}

    def _bm(s, col):
        if col not in s.bm:
            s.bm[col] = bmesh.new()
        return s.bm[col]

    def cara(s, col, pts):
        bm = s._bm(col)
        vs = [bm.verts.new(p) for p in pts]
        bm.faces.new(vs)

    def doble(s, col, pts):
        """Cara de las dos caras (papel fino)."""
        s.cara(col, pts)
        s.cara(col, list(reversed(pts)))

    def tubo(s, col, camino, r, lados=5, fase=0.0):
        """Tubo de sección poligonal a lo largo de una polilínea."""
        bm = s._bm(col)
        anillos = []
        for i, p in enumerate(camino):
            a = camino[max(0, i - 1)]
            b = camino[min(len(camino) - 1, i + 1)]
            t = (b - a).normalized()
            up = Vector((0, 0, 1)) if abs(t.z) < .9 else Vector((0, 1, 0))
            n1 = t.cross(up).normalized()
            n2 = t.cross(n1).normalized()
            anillo = []
            for k in range(lados):
                ang = fase + 2 * math.pi * k / lados
                anillo.append(bm.verts.new(p + (n1 * math.cos(ang) + n2 * math.sin(ang)) * r))
            anillos.append(anillo)
        for i in range(len(anillos) - 1):
            A, B = anillos[i], anillos[i + 1]
            for k in range(lados):
                bm.faces.new((A[k], A[(k + 1) % lados], B[(k + 1) % lados], B[k]))
        bm.faces.new(list(reversed(anillos[0])))
        bm.faces.new(anillos[-1])

    def torno(s, col, perfil, centro, lados=8, rot=0.0):
        """Sólido de revolución alrededor del eje Z: perfil = [(radio, z), ...] de arriba abajo."""
        bm = s._bm(col)
        anillos = []
        for (rr, z) in perfil:
            if rr < 1e-4:
                anillos.append([bm.verts.new(centro + Vector((0, 0, z)))])
                continue
            anillos.append([bm.verts.new(centro + Vector((rr * math.cos(rot + 2 * math.pi * k / lados),
                                                           rr * math.sin(rot + 2 * math.pi * k / lados), z)))
                            for k in range(lados)])
        for i in range(len(anillos) - 1):
            A, B = anillos[i], anillos[i + 1]
            if len(A) == 1 and len(B) == 1:
                continue
            if len(A) == 1:
                for k in range(lados):
                    bm.faces.new((A[0], B[(k + 1) % lados], B[k]))
            elif len(B) == 1:
                for k in range(lados):
                    bm.faces.new((A[k], A[(k + 1) % lados], B[0]))
            else:
                for k in range(lados):
                    bm.faces.new((A[k], A[(k + 1) % lados], B[(k + 1) % lados], B[k]))
        if len(anillos[0]) > 1:
            bm.faces.new(list(reversed(anillos[0])))
        if len(anillos[-1]) > 1:
            bm.faces.new(anillos[-1])

    def crear(s, nombre):
        objs = []
        for col, bm in s.bm.items():
            me = bpy.data.meshes.new(nombre + '_' + col)
            if col != 'shide':  # caras hacia fuera (el papel ya va por las dos caras)
                bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
            bm.to_mesh(me)
            bm.free()
            for p in me.polygons:
                p.use_smooth = False
            ob = bpy.data.objects.new(nombre + '_' + col, me)
            ob.data.materials.append(material(col))
            bpy.context.scene.collection.objects.link(ob)
            objs.append(ob)
        return objs


def catenaria(L, caida, n):
    """Puntos de la cuerda: de (0,0,0) a (L,0,0) colgando `caida` en el centro (cosh)."""
    # z = a*cosh((x-L/2)/a) - a*cosh(L/2/a) con la caída pedida: se busca a por bisección
    lo, hi = .05, 500.0
    for _ in range(80):
        a = (lo + hi) / 2
        d = a * math.cosh(L / 2 / a) - a
        if d > caida:
            lo = a
        else:
            hi = a
    pts = []
    for i in range(n + 1):
        x = L * i / n
        z = a * math.cosh((x - L / 2) / a) - a * math.cosh(L / 2 / a)
        pts.append(Vector((x, 0, z)))
    return pts


def en_cuerda(pts, x):
    for i in range(len(pts) - 1):
        if pts[i].x <= x <= pts[i + 1].x:
            t = (x - pts[i].x) / (pts[i + 1].x - pts[i].x)
            return pts[i].lerp(pts[i + 1], t)
    return pts[-1].copy()


def farolillo(M, top, rojo, R, alto):
    """Chōchin: tapa negra, cuerpo de papel con costillas (anillos alternos), banda y borla."""
    cuerpo = 'rojo' if rojo else 'papel'
    banda = 'tapa' if rojo else 'rojo'
    h = alto
    # tapa de arriba
    M.torno('tapa', [(0, 0), (R * .42, -.01), (R * .5, -.05)], top, lados=6)
    # cuerpo con costillas: perfil ovalado, cada anillo un poco hundido entre costillas
    perfil = []
    nr = 9
    for i in range(nr + 1):
        t = i / nr
        z = -.05 - t * h
        r = R * (.5 + .5 * math.sin(math.pi * t) ** .7)
        if 0 < i < nr and i % 2:
            r *= .94
        perfil.append((r, z))
    # la banda va en el tercio central: se parte el torno en tres colores
    a, b = 3, 6
    M.torno(cuerpo, perfil[:a + 1], top, lados=6)
    M.torno(banda, perfil[a:b + 1], top, lados=6)
    M.torno(cuerpo, perfil[b:], top, lados=6)
    # tapa de abajo y borla
    zb = -.05 - h
    M.torno('tapa', [(R * .5, zb), (R * .42, zb - .04), (0, zb - .05)], top, lados=6)
    M.torno('borla', [(0, zb - .05), (R * .18, zb - .1), (R * .22, zb - .26), (0, zb - .3)], top, lados=5)


def shide(M, p, d, alto=.34, ancho=.07):
    """Tira de papel en zigzag colgando del punto p, perpendicular a la cuerda (dirección d)."""
    n = Vector((-d.y, d.x, 0)).normalized() if d.length > 1e-6 else Vector((0, 1, 0))
    t = d.normalized()
    pasos = 4
    for k in range(pasos):
        z0 = -alto * k / pasos
        z1 = -alto * (k + 1) / pasos
        off = (ancho * .6) * (1 if k % 2 else -1)
        c0 = p + t * off + Vector((0, 0, z0))
        c1 = p - t * off + Vector((0, 0, z1))
        M.doble('shide', [c0 - n * .002 + t * 0, c0 + t * ancho, c1 + t * ancho, c1])


def guirnalda(L, semilla=7):
    rnd = random.Random(semilla + int(L * 10))
    caida = .09 * L + .15
    pts = catenaria(L, caida, 20)
    M = Malla()
    # cuerda de dos cabos trenzados: dos tubos finos que giran uno alrededor del otro
    for cabo, col in ((0, 'cuerda'), (1, 'cuerda2')):
        camino = []
        for i, p in enumerate(pts):
            ang = i * 1.3 + cabo * math.pi
            camino.append(p + Vector((0, math.cos(ang) * .018, math.sin(ang) * .018)))
        M.tubo(col, camino, .02, lados=5, fase=cabo * .6)
    # farolillos cada ~1,1 m, sin tocar los extremos
    n = max(2, round(L / 1.1))
    paso = L / n
    for i in range(1, n):
        x = i * paso + rnd.uniform(-.08, .08)
        p = en_cuerda(pts, x)
        cuelga = .1 + rnd.uniform(0, .12) + (.06 if i % 2 else 0)
        # nudo y cordel
        M.torno('cuerda', [(0, .03), (.04, 0), (.035, -.03), (0, -.05)], p, lados=5)
        M.tubo('cuerda', [p, p + Vector((0, 0, -cuelga))], .008, lados=3)
        grande = rnd.random() < .3
        R = .2 if grande else .15
        farolillo(M, p + Vector((0, 0, -cuelga)), rojo=(i % 3 != 0), R=R, alto=.42 if grande else .32)
        # shide a medio camino hasta el siguiente farolillo
        if i < n:
            xs = x + paso / 2
            if xs < L - .3:
                q = en_cuerda(pts, xs)
                d = en_cuerda(pts, xs + .05) - en_cuerda(pts, xs - .05)
                shide(M, q, Vector((d.x, d.y, 0)))
    # shide junto a los dos anclajes
    for xs in (.35, L - .35):
        q = en_cuerda(pts, xs)
        shide(M, q, Vector((1, 0, 0)))
    return M.crear('guirnalda_%g' % L)


def exportar(objs, ruta):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=ruta, export_format='GLB', use_selection=True,
                              export_apply=True, export_yup=True, export_normals=True,
                              export_materials='EXPORT')


def main():
    os.makedirs(OUT, exist_ok=True)
    for L in LARGOS:
        limpiar()
        objs = guirnalda(L)
        nombre = 'guirnalda_%d' % round(L * 10)
        ruta = os.path.abspath(os.path.join(OUT, nombre + '.glb'))
        exportar(objs, ruta)
        tris = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in objs)
        print('OK', nombre, 'triangulos', tris, ruta)


main()
