"""Base común de los modelos de Blender de las Islas de los cerezos: mallas con color por vértice, sombra de contacto y escritura del GLB.

Todo va en coordenadas del JUEGO (x derecha, y arriba, z delante). Colores en sRGB 0-1.
Una pieza = una malla G. `empaquetar` las escribe todas juntas, compactas (posición en enteros de 16 bits y color de 8): 5 veces menos que el GLB normal.
"""
import json, math, random, struct
from mathutils import Vector, Matrix, noise
from mathutils.bvhtree import BVHTree

PI = math.pi


def mix(a, b, t):
    t = 0 if t < 0 else 1 if t > 1 else t
    return tuple(a[i] + (b[i] - a[i]) * t for i in range(3))


def mul(a, k):
    return tuple(min(1, c * k) for c in a[:3])


def n3(x, y, z, s=1.0):
    return noise.noise(Vector((x * s, y * s, z * s)))


class G:
    """Malla: vértices, caras (3 o 4 índices) y color por cara o por esquina."""

    def __init__(s, seed=1):
        s.V, s.F, s.C, s.N, s.R = [], [], [], {}, random.Random(seed)
        s.vc = {}      # color propio de un vértice (manda sobre el de la cara)
        s.luz = []     # caras de papel encendido (sin sombra)

    def v(s, x, y, z):
        s.V.append((x, y, z))
        return len(s.V) - 1

    def f(s, idx, col, j=.05):
        k = 1 + s.R.uniform(-j, j)
        s.F.append(tuple(idx))
        s.C.append(mul(col, k))

    def box(s, w, h, d, x, y0, z, col, yaw=0, pitch=0, roll=0, j=.05, top=None):
        """caja con la base en y0; con giro, gira sobre su centro (grados; pitch>0 sube el lado +z)"""
        c = Vector((x, y0 + h / 2, z))
        M = Matrix.Rotation(math.radians(yaw), 3, 'Y') @ Matrix.Rotation(math.radians(-pitch), 3, 'X') @ Matrix.Rotation(math.radians(roll), 3, 'Z')
        o = len(s.V)
        for a in (-1, 1):
            for b in (-1, 1):
                for e in (-1, 1):
                    q = c + M @ Vector((a * w / 2, b * h / 2, e * d / 2))
                    s.V.append((q.x, q.y, q.z))
        for i, q in enumerate(((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3))):
            s.f([o + i2 for i2 in q], top if top and i == 3 else col, j)

    def beam(s, a, b, r, col, j=.05, r2=None):
        dx, dy, dz = b[0] - a[0], b[1] - a[1], b[2] - a[2]
        L = math.sqrt(dx * dx + dy * dy + dz * dz)
        s.box(r * 2, (r2 or r) * 2, L, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - (r2 or r), (a[2] + b[2]) / 2, col,
              yaw=math.degrees(math.atan2(dx, dz)), pitch=math.degrees(math.atan2(dy, math.hypot(dx, dz))), j=j)

    def tube(s, pts, rad, seg, col, ridge=.0, twist=0., cap=True, colf=None):
        """tubo que se afina por una lista de puntos: troncos, ramas, raíces. rad = lista de radios"""
        P = [Vector(p) for p in pts]
        rings = []
        up = Vector((0, 0, 1))
        for i, p in enumerate(P):
            t = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized()
            if i == 0:
                u = t.cross(up)
                if u.length < .1:
                    u = t.cross(Vector((1, 0, 0)))
                u.normalize()
            else:
                u = (u - t * u.dot(t)).normalized()
            w = t.cross(u)
            ring = []
            for k in range(seg):
                a = 2 * PI * k / seg + twist * i
                r = rad[i] * (1 + ridge * math.sin(k * 2 * PI / seg * 3 + i * .7) + ridge * .8 * math.sin(k * 2 * PI / seg * 5 + 1.3 + i * .4))
                q = p + (u * math.cos(a) + w * math.sin(a)) * r
                ring.append(s.v(q.x, q.y, q.z))
            rings.append(ring)
        for i in range(len(rings) - 1):
            for k in range(seg):
                k2 = (k + 1) % seg
                c = colf(P[i], i / (len(P) - 1), k) if colf else col
                s.f((rings[i][k], rings[i][k2], rings[i + 1][k2], rings[i + 1][k]), c, .07)
        if cap:
            e = P[-1]
            c = s.v(e.x, e.y, e.z)
            for k in range(seg):
                s.f((rings[-1][k], rings[-1][(k + 1) % seg], c), col, .07)

    def cyl(s, r0, r1, h, x, y0, z, col, seg=8, j=.05, cap=True):
        s.tube([(x, y0, z), (x, y0 + h, z)], [r0, r1], seg, col, cap=cap)

    def rock(s, rx, ry, rz, x, y, z, seed, cols, sub=1, cuts=7, moss=None, flat=0):
        """peñasco: bola a la que se le dan tajos planos; musgo en lo que mira hacia arriba"""
        R = random.Random(seed)
        vs, fs = ico(sub)
        vs = [Vector(q) for q in vs]
        for _ in range(cuts):
            n = Vector((R.uniform(-1, 1), R.uniform(-.8, .8), R.uniform(-1, 1))).normalized()
            d = R.uniform(.55, .85)
            for q in vs:
                k = q.dot(n) - d
                if k > 0:
                    q -= n * k
        a = R.uniform(0, 6.28)
        ca, sa = math.cos(a), math.sin(a)
        o = len(s.V)
        for q in vs:
            q = q * (1 + R.uniform(-.05, .05))
            s.V.append((x + (q.x * ca - q.z * sa) * rx, y + max(q.y, -flat if flat else -9) * ry, z + (q.x * sa + q.z * ca) * rz))
        for f in fs:
            A, B, D = [Vector(s.V[o + i]) for i in f]
            n = (B - A).cross(D - A)
            n.normalize()
            c = mix(cols[0], cols[1], R.random())
            if moss and n.y > .55:
                c = mix(c, moss, .75)
            s.f([o + i for i in f], c, .07)

    def add(s, g, M=None):
        o = len(s.V)
        s.V += [tuple(M @ Vector(q)) for q in g.V] if M else g.V
        s.F += [tuple(o + i for i in f) for f in g.F]
        s.C += g.C
        for k, v in g.N.items():
            s.N[o + k] = v
        for k, v in g.vc.items():
            s.vc[o + k] = v

    # ---- sombra de contacto: oscurece los rincones, como la aguada de una acuarela
    def ao(s, dist=2.0, rays=20, ground=True, extra=None, k=.8, tint=(.46, .38, .5)):
        F = list(s.F)
        V = [Vector(q) for q in s.V]
        if extra:
            o = len(V)
            V += [Vector(q) for q in extra[0]]
            F += [tuple(o + i for i in f) for f in extra[1]]
        T = BVHTree.FromPolygons(V, F)
        n = [Vector((0, 0, 0)) for _ in s.V]
        for f in s.F:
            A, B, D = Vector(s.V[f[0]]), Vector(s.V[f[1]]), Vector(s.V[f[2]])
            q = (B - A).cross(D - A)
            if q.length > 1e-9:
                q.normalize()
            for i in f:
                n[i] += q
        dirs = []
        for i in range(rays):
            y = 1 - 2 * (i + .5) / rays
            a = i * 2.39996
            r = math.sqrt(1 - y * y)
            dirs.append(Vector((math.cos(a) * r, y, math.sin(a) * r)))
        s.A = [1.] * len(s.V)
        cache = {}
        for i, p in enumerate(s.V):
            if n[i].length < 1e-6:
                continue
            m = n[i].normalized()
            key = (round(p[0], 2), round(p[1], 2), round(p[2], 2), round(m.x, 1), round(m.y, 1), round(m.z, 1))
            if key in cache:
                s.A[i] = cache[key]
                continue
            o = Vector(p) + m * .03
            hit = w = 0
            for d in dirs:
                c = d.dot(m)
                if c < 0:
                    d, c = -d, -c
                if c < .12:
                    continue
                w += c
                h = T.ray_cast(o, d, dist)
                e = h[3] if h[0] is not None else None
                if ground and d.y < -.05:
                    g = o.y / -d.y
                    if 0 <= g < dist and (e is None or g < e):
                        e = g
                if e is not None:
                    hit += c * (1 - e / dist)
            s.A[i] = cache[key] = 1 - k * hit / max(w, .001)
        s.tint = tint

    def bake(s):
        """triángulos con color por esquina ya mezclado con la sombra"""
        A = getattr(s, 'A', None)
        t = getattr(s, 'tint', (.46, .38, .5))
        out = []
        for f, c in zip(s.F, s.C):
            q = []
            for i in f:
                k = s.vc.get(i, c)
                if A and c not in LUZ:
                    a = A[i]
                    k = tuple(k[e] * (t[e] + (1 - t[e]) * a) for e in range(3))
                q.append((i, k))
            for b in range(1, len(q) - 1):
                out.append((q[0], q[b], q[b + 1]))
        return out


LUZ = {(1.0, .83, .5)}


def ico(sub):
    t = (1 + 5 ** .5) / 2
    V = [Vector(q).normalized() for q in ((-1, t, 0), (1, t, 0), (-1, -t, 0), (1, -t, 0), (0, -1, t), (0, 1, t), (0, -1, -t), (0, 1, -t), (t, 0, -1), (t, 0, 1), (-t, 0, -1), (-t, 0, 1))]
    F = [(0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11), (1, 5, 9), (5, 11, 4), (11, 10, 2), (10, 7, 6), (7, 1, 8), (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9), (4, 9, 5), (2, 4, 11), (6, 2, 10), (8, 6, 7), (9, 8, 1)]
    for _ in range(sub):
        m, N = {}, []

        def e(a, b):
            k = (min(a, b), max(a, b))
            if k not in m:
                V.append(((V[a] + V[b]) / 2).normalized())
                m[k] = len(V) - 1
            return m[k]
        for a, b, c in F:
            x, y, z = e(a, b), e(b, c), e(c, a)
            N += [(a, x, z), (b, y, x), (c, z, y), (x, y, z)]
        F = N
    return [tuple(q) for q in V], F


def lin(c):
    return ((c + .055) / 1.055) ** 2.4 if c > .04045 else c / 12.92


def leer_glb(path):
    """pieza de sculta → G (un color por parte)"""
    d = open(path, 'rb').read()
    n = struct.unpack('<I', d[12:16])[0]
    j = json.loads(d[20:20 + n])
    B = d[20 + n + 8:]
    g = G()

    def acc(i):
        a = j['accessors'][i]
        v = j['bufferViews'][a['bufferView']]
        o = v.get('byteOffset', 0) + a.get('byteOffset', 0)
        c = {'SCALAR': 1, 'VEC3': 3}[a['type']]
        t, z = {5126: ('f', 4), 5123: ('H', 2), 5125: ('I', 4), 5121: ('B', 1)}[a['componentType']]
        st = v.get('byteStride') or c * z
        return [struct.unpack_from('<%d%s' % (c, t), B, o + k * st) for k in range(a['count'])]
    for nd in j['nodes']:
        if 'mesh' not in nd:
            continue
        t, q, sc = nd.get('translation', [0, 0, 0]), nd.get('rotation', [0, 0, 0, 1]), nd.get('scale', [1, 1, 1])
        from mathutils import Quaternion
        M = Matrix.LocRotScale(Vector(t), Quaternion((q[3], q[0], q[1], q[2])), Vector(sc))
        for pr in j['meshes'][nd['mesh']]['primitives']:
            c = j['materials'][pr['material']]['pbrMetallicRoughness']['baseColorFactor'][:3]
            c = tuple(12.92 * x if x < .0031308 else 1.055 * x ** (1 / 2.4) - .055 for x in c)
            for u in LUZ:
                if max(abs(c[i] - u[i]) for i in range(3)) < .02:
                    c = u
            P = acc(pr['attributes']['POSITION'])
            m = {}
            ix = [q[0] for q in acc(pr['indices'])]
            idx = []
            for p in P:
                w = M @ Vector(p)
                k = (round(w.x, 4), round(w.y, 4), round(w.z, 4))
                if k not in m:
                    m[k] = g.v(*w)
                idx.append(m[k])
            for a in range(0, len(ix), 3):
                f = (idx[ix[a]], idx[ix[a + 1]], idx[ix[a + 2]])
                if len(set(f)) == 3:
                    g.F.append(f)
                    g.C.append(c if c in LUZ else mul(c, 1 + g.R.uniform(-.035, .035)))
    return g


def empaquetar(piezas, path):
    """escribe un GLB con un nodo por pieza. Posición int16 (escala por nodo), color uint8 lineal, normal int8 solo en las copas"""
    bin_ = bytearray()
    views, accs, meshes, nodes = [], [], [], []
    tot = 0

    def view(b, target):
        while len(bin_) % 4:
            bin_.append(0)
        views.append({'buffer': 0, 'byteOffset': len(bin_), 'byteLength': len(b), 'target': target})
        bin_.extend(b)
        return len(views) - 1
    for name, g in piezas:
        T = g.bake()
        S = max(max(abs(c) for c in q) for q in g.V) / 32700
        m, vp, vc, vn, ix = {}, bytearray(), bytearray(), bytearray(), []
        lo, hi = [32767] * 3, [-32767] * 3
        soft = bool(g.N)
        for t in T:
            for i, c in t:
                p = tuple(int(round(x / S)) for x in g.V[i])
                col = tuple(max(0, min(255, int(round(lin(max(0, min(1, x))) * 255)))) for x in c)
                n = g.N.get(i) if soft else None
                k = (p, col, i if soft else 0)
                if k not in m:
                    m[k] = len(m)
                    vp += struct.pack('<4h', *p, 0)
                    vc += struct.pack('<4B', *col, 255)
                    if soft:
                        vn += struct.pack('<4b', *[max(-127, min(127, int(round(x * 127)))) for x in (n or (0, 1, 0))], 0)
                    for e in range(3):
                        lo[e] = min(lo[e], p[e])
                        hi[e] = max(hi[e], p[e])
                ix.append(m[k])
        nv = len(m)
        at = {}
        v = view(vp, 34962)
        views[v]['byteStride'] = 8
        accs.append({'bufferView': v, 'componentType': 5122, 'count': nv, 'type': 'VEC3', 'min': lo, 'max': hi})
        at['POSITION'] = len(accs) - 1
        v = view(vc, 34962)
        views[v]['byteStride'] = 4
        accs.append({'bufferView': v, 'componentType': 5121, 'normalized': True, 'count': nv, 'type': 'VEC4'})
        at['COLOR_0'] = len(accs) - 1
        if soft:
            v = view(vn, 34962)
            views[v]['byteStride'] = 4
            accs.append({'bufferView': v, 'componentType': 5120, 'normalized': True, 'count': nv, 'type': 'VEC3'})
            at['NORMAL'] = len(accs) - 1
        big = nv > 65535
        v = view(struct.pack('<%d%s' % (len(ix), 'I' if big else 'H'), *ix), 34963)
        accs.append({'bufferView': v, 'componentType': 5125 if big else 5123, 'count': len(ix), 'type': 'SCALAR'})
        meshes.append({'name': name, 'primitives': [{'attributes': at, 'indices': len(accs) - 1, 'material': 0}]})
        nodes.append({'name': name, 'mesh': len(meshes) - 1, 'scale': [S, S, S]})
        tot += len(T)
        print('%-16s %6d tris %6d vert  %s %s' % (name, len(T), nv, [round(x * S, 2) for x in lo], [round(x * S, 2) for x in hi]))
    J = {'asset': {'version': '2.0', 'generator': 'Stick Ronin · models/src/cerezos'}, 'extensionsUsed': ['KHR_mesh_quantization'], 'extensionsRequired': ['KHR_mesh_quantization'],
         'scene': 0, 'scenes': [{'nodes': list(range(len(nodes)))}], 'nodes': nodes, 'meshes': meshes, 'accessors': accs, 'bufferViews': views,
         'materials': [{'name': 'cerezos', 'doubleSided': True, 'pbrMetallicRoughness': {'baseColorFactor': [1, 1, 1, 1], 'metallicFactor': 0, 'roughnessFactor': 1}}],
         'buffers': [{'byteLength': len(bin_)}]}
    js = json.dumps(J, separators=(',', ':')).encode()
    js += b' ' * (-len(js) % 4)
    while len(bin_) % 4:
        bin_.append(0)
    with open(path, 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(bin_)))
        f.write(struct.pack('<II', len(js), 0x4E4F534A) + js)
        f.write(struct.pack('<II', len(bin_), 0x004E4942) + bytes(bin_))
    print('TOTAL', len(nodes), 'piezas', tot, 'tris', round((len(js) + len(bin_)) / 1024), 'KB')
