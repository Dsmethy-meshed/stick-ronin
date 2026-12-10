"""Stick Ronin 3D - convierte efectos de ejemplo de Effekseer (CC0) al estilo Sumi-e.

Uso:
  python -I tools/vfx/efk_sumie.py <carpeta Effekseer1.80.8Win> <salida assets/vfx/efk>

Que hace con cada efecto de la tabla FX:
  1. Lee el .efkproj (XML) de la carpeta Sample del editor oficial (licencia CC0).
  1b. Sin generación infinita y tope de MAXGEN partículas por nodo (rendimiento en móvil).
  2. Mezcla: todo nodo aditivo/opaco/resta pasa a mezcla alfa (sobre papel claro lo
     aditivo no se ve).
  3. Color: cada hueco de color principal (ColorAll, Outer/Center/InnerColor, ColorLeft...)
     pasa a la paleta: tonos neutros o frios -> color base del efecto; calidos y
     saturados -> acento. Los colores de vertice quedan en gris (solo su intensidad).
  4. Texturas: RGB blanco y alfa = alfa * maximo(R,G,B) -> manchas de tinta suaves
     que el color del nodo tine.
  5. Compila con la linea de comandos del editor: Effekseer.exe -cui -in X.efkproj -o X.efkefc

Paleta: tinta #12100e, papel #efe9df, bermellon #c8102e, oro #c9a24a.
"""
import colorsys
import os
import shutil
import subprocess
import sys
import xml.etree.ElementTree as ET

from PIL import Image

PAL = {
    'ink': (0x12, 0x10, 0x0e),
    'paper': (0xef, 0xe9, 0xdf),
    'red': (0xc8, 0x10, 0x2e),
    'gold': (0xc9, 0xa2, 0x4a),
}

# id: (efkproj de Sample, base, acento)
FX = {
    'zan': ('01_NextSoft01/Sword1', 'ink', 'red'),
    'shinobi': ('01_AndrewFM01/hit_eff', 'red', 'ink'),
    'taikan': ('01_AndrewFM01/actionLines_shockwave', 'ink', 'red'),
    'hi': ('01_AndrewFM01/actionLines_radial', 'ink', 'gold'),
    'rai': ('01_NextSoft01/MagicThunder', 'ink', 'gold'),
    'tp': ('01_AndrewFM01/actionLines_halo', 'red', 'ink'),
    'henge': ('01_AndrewFM01/magic_circle', 'red', 'gold'),
    'chest': ('01_NextSoft01/MagicHeal1', 'gold', 'red'),
    'boss': ('01_AndrewFM01/boss_death', 'ink', 'red'),
}

RENDER = {'Sprite': ['ColorAll'], 'Ribbon': ['ColorAll'], 'Model': ['ColorAll'],
          'Ring': ['OuterColor', 'CenterColor', 'InnerColor'],
          'Track': ['ColorLeft', 'ColorCenter', 'ColorRight', 'ColorLeftMiddle',
                    'ColorCenterMiddle', 'ColorRightMiddle']}
TYPE_EL = {2: 'Sprite', 3: 'Ribbon', 4: 'Ring', 5: 'Model', 6: 'Track'}
SUFFIX = {0: '_Fixed', 1: '_Random', 2: '_Easing'}
CH = ('R', 'G', 'B')
# tope de partículas por nodo (móvil): las líneas de acción traen 200-400 a la vez
MAXGEN = 48


def chan(el, c):
    """Valor medio de un canal (fijo o aleatorio); 255 si no esta."""
    e = el.find(c)
    if e is None:
        return 255.0
    if len(e):
        v = [float(x.text) for x in e if x.tag in ('Center', 'Max', 'Min') and x.text]
        return sum(v) / len(v) if v else 255.0
    return float(e.text or 255)


def set_chan(el, c, v):
    e = el.find(c)
    if e is None:
        e = ET.SubElement(el, c)
    if len(e):
        for x in e:
            if x.tag in ('Center', 'Max', 'Min'):
                x.text = str(int(v))
    else:
        e.text = str(int(v))


def pick(rgb, base, acc):
    r, g, b = (x / 255.0 for x in rgb)
    h, s, v = colorsys.rgb_to_hsv(r, g, b)
    if s > 0.35 and v > 0.25 and (h < 0.17 or h > 0.88):
        return PAL[acc]
    return PAL[base]


def recolor(group, base, acc):
    rgb = [chan(group, c) for c in CH]
    for c, v in zip(CH, pick(rgb, base, acc)):
        set_chan(group, c, v)


def gray(group):
    rgb = [chan(group, c) for c in CH]
    lum = 0.3 * rgb[0] + 0.59 * rgb[1] + 0.11 * rgb[2]
    for c in CH:
        set_chan(group, c, lum)


def convert(src, dst, base, acc):
    tree = ET.parse(src)
    root = tree.getroot()
    for n in root.iter('Node'):
        # nada se genera sin fin: los ejemplos en bucle (boss_death, magic_circle) seguían toda la oleada
        inf = n.find('CommonValues/MaxGeneration/Infinite')
        if inf is not None and inf.text == 'True':
            inf.text = 'False'
            if n.find('CommonValues/MaxGeneration/Value') is None:
                ET.SubElement(n.find('CommonValues/MaxGeneration'), 'Value').text = '8'
        mg = n.find('CommonValues/MaxGeneration/Value')
        if mg is not None and mg.text and int(float(mg.text)) > MAXGEN:
            mg.text = str(MAXGEN)
        rc = n.find('RendererCommonValues')
        if rc is not None:
            ab = rc.find('AlphaBlend')
            if ab is not None and ab.text in ('0', '2', '3', '4'):
                ab.text = '1'
        dv = n.find('DrawingValues')
        if dv is None:
            continue
        te = dv.find('Type')
        typ = int(te.text) if te is not None else 2
        name = TYPE_EL.get(typ)
        if not name:
            continue
        rend = dv.find(name)
        if rend is None:
            rend = ET.SubElement(dv, name)
        for slot in RENDER[name]:
            se = rend.find(slot)
            kind = int(se.text) if se is not None else 0
            suf = SUFFIX.get(kind)
            if not suf:
                continue
            g = rend.find(slot + suf)
            if g is None:
                g = ET.SubElement(rend, slot + suf)
            if kind == 2:
                for part in ('Start', 'End'):
                    p = g.find(part)
                    if p is None:
                        p = ET.SubElement(g, part)
                    recolor(p, base, acc)
            else:
                recolor(g, base, acc)
        # colores de vertice del sprite/cinta: solo intensidad
        for e in rend:
            if e.tag.startswith('Color_Fixed_'):
                gray(e)
    tree.write(dst, encoding='utf-8', xml_declaration=True)
    return [t.text.strip() for t in root.iter()
            if t.tag in ('ColorTexture', 'Model') and t.text and '.' in t.text]


def ink_tex(src, dst):
    im = Image.open(src).convert('RGBA')
    px = im.load()
    w, h = im.size
    out = Image.new('RGBA', (w, h))
    po = out.load()
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            po[x, y] = (255, 255, 255, int(a * max(r, g, b) / 255))
    # las texturas grandes se reducen a 256 px (movil)
    if max(w, h) > 256:
        k = 256 / max(w, h)
        out = out.resize((max(1, int(w * k)), max(1, int(h * k))), Image.LANCZOS)
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    out.save(dst, optimize=True)


def main():
    ed, out = sys.argv[1], sys.argv[2]
    sample = os.path.join(ed, 'Sample')
    exe = os.path.join(ed, 'Tool', 'Effekseer.exe')
    only = sys.argv[3:]
    for fid, (rel, base, acc) in FX.items():
        if only and fid not in only:
            continue
        src = os.path.join(sample, rel + '.efkproj')
        sdir = os.path.dirname(src)
        fdir = os.path.join(out, fid)
        os.makedirs(fdir, exist_ok=True)
        # el .efkproj de trabajo va junto al efecto: las rutas de textura se guardan relativas a él
        proj = os.path.join(fdir, '_' + fid + '.efkproj')
        res = convert(src, proj, base, acc)
        for r in set(res):
            s = os.path.join(sdir, r)
            if not os.path.exists(s):
                print('  falta en el ejemplo, se omite:', r)
                continue
            if r.lower().endswith('.png'):
                ink_tex(s, os.path.join(fdir, r))
            else:
                os.makedirs(os.path.dirname(os.path.join(fdir, r)), exist_ok=True)
                shutil.copy(s, os.path.join(fdir, r))
        efc = os.path.join(fdir, fid + '.efkefc')
        subprocess.run([exe, '-cui', '-in', os.path.abspath(proj), '-o', os.path.abspath(efc)],
                       check=True)
        os.remove(proj)
        print(fid, os.path.getsize(efc), 'bytes', sorted(set(res)))


if __name__ == '__main__':
    main()
