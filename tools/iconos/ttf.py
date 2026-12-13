"""TTF mínimo con color (COLR v0 + CPAL), sin dependencias de fuentes.
Entrada: {caracter: [(color '#rrggbb', geometría shapely), …]} en un lienzo 100×100 (y hacia abajo)."""
import struct
from shapely.geometry.polygon import orient
from shapely.ops import unary_union

UPEM, ASC, DESC = 1000, 880, -120


def _polys(g):
    if g.is_empty:
        return []
    if g.geom_type == 'Polygon':
        return [g]
    return [p for s in getattr(g, 'geoms', []) for p in _polys(s)]


def _glyph(g):
    cs = []
    for p in _polys(g.simplify(0.12)):
        if p.area < 0.25:
            continue
        p = orient(p, 1.0)
        for r in [p.exterior, *p.interiors]:
            q = [(round(x * 10), round(ASC - y * 10)) for x, y in list(r.coords)[:-1]]
            q = [a for i, a in enumerate(q) if a != q[i - 1]]
            if len(q) > 2:
                cs.append(q)
    if not cs:
        return b'', (0, 0, 0, 0), 0, 0
    pts = [a for c in cs for a in c]
    xs, ys = [a[0] for a in pts], [a[1] for a in pts]
    bb = (min(xs), min(ys), max(xs), max(ys))
    ends, n = [], -1
    for c in cs:
        n += len(c)
        ends.append(n)
    fl, X, Y = bytearray(), bytearray(), bytearray()
    px = py = 0
    for x, y in pts:
        f = 1
        for d, sh, same, out in ((x - px, 2, 16, X), (y - py, 4, 32, Y)):
            if d == 0:
                f |= same
            elif -256 < d < 256:
                f |= sh | (same if d > 0 else 0)
                out.append(abs(d))
            else:
                out += struct.pack('>h', d)
        fl.append(f)
        px, py = x, y
    d = struct.pack('>5h', len(cs), *bb) + b''.join(struct.pack('>H', e) for e in ends) + b'\0\0' + bytes(fl) + bytes(X) + bytes(Y)
    return d + b'\0' * (-len(d) % 4), bb, len(pts), len(cs)


def build(icons, path, name='SR Dibujos'):
    chars = sorted(icons)
    pal, base, lay = [], [], []
    glyphs = [_glyph(unary_union([]))]
    for ch in chars:
        glyphs.append(_glyph(unary_union([g for _, g in icons[ch]])))
    for i, ch in enumerate(chars):
        a = len(lay)
        for col, g in icons[ch]:
            q = _glyph(g)
            if not q[0]:
                continue
            if col not in pal:
                pal.append(col)
            lay.append((len(glyphs), pal.index(col)))
            glyphs.append(q)
        base.append((i + 1, a, len(lay) - a))
    N = len(glyphs)
    loca, glyf = [0], b''
    for g in glyphs:
        glyf += g[0]
        loca.append(len(glyf))
    bbs = [g[1] for g in glyphs if g[0]]
    X0, Y0 = min(b[0] for b in bbs), min(b[1] for b in bbs)
    X1, Y1 = max(b[2] for b in bbs), max(b[3] for b in bbs)
    T = {}
    T['head'] = struct.pack('>IIIIHHQQhhhhHHhhh', 0x10000, 0x10000, 0, 0x5F0F3CF5, 3, UPEM, 3848000000, 3848000000, X0, Y0, X1, Y1, 0, 8, 2, 1, 0)
    T['hhea'] = struct.pack('>IhhhHhhhhhhhhhhhH', 0x10000, ASC, DESC, 0, UPEM, X0, UPEM - X1, X1, 1, 0, 0, 0, 0, 0, 0, 0, N)
    T['maxp'] = struct.pack('>IHHHHHHHHHHHHHH', 0x10000, N, max(g[2] for g in glyphs), max(g[3] for g in glyphs), 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0)
    T['hmtx'] = b''.join(struct.pack('>Hh', UPEM, g[1][0]) for g in glyphs)
    T['loca'] = struct.pack('>%dI' % len(loca), *loca)
    T['glyf'] = glyf
    cps = [ord(c) for c in chars]
    seg = [(c, i + 1 - c) for i, c in enumerate(cps)] + [(0xFFFF, 1)]
    k, e = len(seg), 0
    while 2 << e <= k:
        e += 1
    sr = 2 << e
    H = lambda v: b''.join(struct.pack('>H', x & 0xFFFF) for x in v)
    sub = struct.pack('>7H', 4, 16 + 8 * k, 0, 2 * k, sr, e, 2 * k - sr) + H(s[0] for s in seg) + b'\0\0' + H(s[0] for s in seg) + H(s[1] for s in seg) + b'\0\0' * k
    T['cmap'] = struct.pack('>HHHHI', 0, 1, 3, 1, 12) + sub
    nm = [(1, name), (2, 'Regular'), (3, name + ' 1'), (4, name), (5, 'Version 1.0'), (6, name.replace(' ', ''))]
    rec, st = b'', b''
    for i, s in nm:
        b = s.encode('utf-16-be')
        rec += struct.pack('>6H', 3, 1, 0x409, i, len(b), len(st))
        st += b
    T['name'] = struct.pack('>3H', 0, len(nm), 6 + len(rec)) + rec + st
    T['post'] = struct.pack('>IIhhIIIII', 0x30000, 0, -75, 50, 0, 0, 0, 0, 0)
    T['OS/2'] = struct.pack('>HhHHH11h10s4I4sHHHhhhHHIIhhHHH', 4, UPEM, 400, 5, 0, 650, 600, 0, 75, 650, 600, 0, 350, 50, 300, 0, b'\0' * 10, 0, 0, 0, 0, b'SRKN', 0x40, min(cps), max(cps), ASC, DESC, 0, ASC, -DESC, 1, 0, 500, 700, 0, 32, 1)
    b = b''.join(struct.pack('>3H', *x) for x in base)
    l = b''.join(struct.pack('>2H', *x) for x in lay)
    T['COLR'] = struct.pack('>HHIIH', 0, len(base), 14, 14 + len(b), len(lay)) + b + l
    cp = b''.join(bytes([int(c[5:7], 16), int(c[3:5], 16), int(c[1:3], 16), 255]) for c in pal)
    T['CPAL'] = struct.pack('>HHHHIH', 0, len(pal), 1, len(pal), 14, 0) + cp
    pad = lambda d: d + b'\0' * (-len(d) % 4)
    csum = lambda d: sum(struct.unpack('>%dI' % (len(pad(d)) // 4), pad(d))) & 0xFFFFFFFF
    tags = sorted(T)
    n, e = len(tags), 0
    while 2 << e <= n:
        e += 1
    sr = 16 << e
    off = 12 + 16 * n
    h = struct.pack('>IHHHH', 0x10000, n, sr, e, n * 16 - sr)
    body, ho = b'', 0
    for t in tags:
        if t == 'head':
            ho = off + len(body)
        h += struct.pack('>4sIII', t.encode(), csum(T[t]), off + len(body), len(T[t]))
        body += pad(T[t])
    f = bytearray(h + body)
    struct.pack_into('>I', f, ho + 8, (0xB1B0AFBA - csum(bytes(f))) & 0xFFFFFFFF)
    with open(path, 'wb') as o:
        o.write(f)
    return len(f), N, len(pal)
