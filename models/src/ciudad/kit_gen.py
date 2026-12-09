# Stick Ronin · kit de piezas de la ciudad de la montaña (mapa 0 ampliado) hecho con sculta.
# Uso: python kit_gen.py [pieza...]  -> escribe models/src/ciudad/<pieza>.sculta y, con sculta, models/ciudad/<pieza>.glb
# Coordenadas del JUEGO: x derecha, y arriba, z hacia delante (la fachada mira a +z). Origen: centro de la base.
# sculta usa (x, -z, y). Cada pieza es una lista de partes con su color; el juego une cada pieza en una sola geometría
# con colores por vértice y la dibuja con instancias (una llamada por pieza).
import os,sys,math,subprocess,random
H=os.path.dirname(os.path.abspath(__file__));ROOT=os.path.abspath(os.path.join(H,'..','..','..'))
OUT=os.path.join(ROOT,'models','ciudad');os.makedirs(OUT,exist_ok=True)
SCULTA=os.environ.get('SCULTA','node '+os.path.join(os.environ.get('TEMP','.'),'claude','s','391722422031','scratchpad','sculta','pkg','package','bin','sculta.mjs').replace('\\','/'))
# paleta (sRGB 0-1): tinta, papel, madera, teja, piedra, rojo bermellón
C=dict(yeso=(.91,.88,.81),madera=(.24,.18,.15),madera2=(.36,.27,.22),teja=(.31,.31,.34),teja2=(.38,.38,.41),
       piedra=(.55,.53,.5),piedra2=(.43,.42,.4),rojo=(.78,.06,.18),papel=(.94,.9,.82),pino=(.22,.27,.22),pino2=(.3,.35,.29),
       tronco=(.29,.23,.2),oro=(.72,.6,.32),negro=(.1,.09,.1),tierra=(.5,.45,.38))
f=lambda v:'%.3f'%v
class Kit:
    def __init__(s):s.L=[];s.n=0
    def part(s,expr,col):
        s.n+=1;c=C[col] if isinstance(col,str) else col
        s.L.append(f'p{s.n} = {expr} | color({f(c[0])},{f(c[1])},{f(c[2])})')
    # caja: ancho (x), alto (y), fondo (z); base en y0, centro en (x, z)
    def box(s,w,h,d,x=0,y0=0,z=0,col='madera'):s.part(f'box({f(w)},{f(d)},{f(h)}, at=({f(x)},{f(-z)},{f(y0+h/2)}))',col)
    # loft de rectángulos a distintas alturas: secs=[(y, x0,x1,z0,z1)]
    def loft(s,secs,col):
        t=','.join('(%s,[%s])'%(f(y),','.join('(%s,%s)'%(f(x),f(-z)) for x,z in((x0,z0),(x1,z0),(x1,z1),(x0,z1)))) for y,x0,x1,z0,z1 in secs)
        s.part(f'loft([{t}]) | flat()',col)
    def poly(s,secs,col):  # loft de polígonos cualesquiera: secs=[(y,[(x,z),...])]
        t=','.join('(%s,[%s])'%(f(y),','.join('(%s,%s)'%(f(x),f(-z)) for x,z in P)) for y,P in secs)
        s.part(f'loft([{t}]) | flat()',col)
    # tejado a cuatro aguas (yosemune) con el alero curvado hacia arriba: w x d en planta (con vuelo), de y0 a y0+h
    def roof(s,w,d,y0,h,x=0,z=0,col='teja',ridge=.5,curve=.22):
        hw,hd=w/2,d/2;rw=hw*ridge;rd=min(.16,hd*.1)
        s.loft([(y0,x-hw,x+hw,z-hd,z+hd),(y0+.12,x-hw*.97,x+hw*.97,z-hd*.97,z+hd*.97),
                (y0+h*(.3),x-hw*(.72-curve*.25),x+hw*(.72-curve*.25),z-hd*(.62-curve*.2),z+hd*(.62-curve*.2)),
                (y0+h,x-rw,x+rw,z-rd,z+rd)],col)
        s.box(rw*2+.4,.22,.3,x,y0+h-.05,z,'negro')  # cumbrera
        for sx in(-1,1):s.part(f'cone(0.16,0.02,0.45) | align(x,center,{f(x+sx*(rw+.25))}) | align(y,center,{f(-z)}) | align(z,min,{f(y0+h-.05)})','negro')
    def post(s,x,z,y0,h,r=.12,col='madera'):s.box(r*2,h,r*2,x,y0,z,col)
    def cyl(s,r,h,x=0,y0=0,z=0,col='piedra',segs=12):s.part(f'cyl({f(r)},{f(h)},segs={segs}) | align(x,center,{f(x)}) | align(y,center,{f(-z)}) | align(z,min,{f(y0)})',col)
    def ball(s,rx,ry,rz,x,y,z,col,n=6):  # elipsoide de pocas caras (octógonos en 5 alturas)
        R=lambda k:[(x+math.cos(a)*rx*k,z+math.sin(a)*rz*k) for a in [j*2*math.pi/n+math.pi/n for j in range(n)]]
        s.poly([(y-ry,R(.45)),(y-ry*.6,R(.85)),(y,R(1)),(y+ry*.6,R(.85)),(y+ry,R(.45))],col)
    def cone(s,r0,r1,h,x,y0,z,col,segs=8):s.part(f'cone({f(r0)},{f(r1)},{f(h)},segs={segs}) | align(x,center,{f(x)}) | align(y,center,{f(-z)}) | align(z,min,{f(y0)})',col)
    def tube(s,pts,r,col):s.part('tube([%s], r=%s)'%(','.join('(%s,%s,%s)'%(f(x),f(-z),f(y)) for x,y,z in pts),f(r)),col)
    # ventana enrejada (koshi) en la cara delantera: listones verticales oscuros
    def koshi(s,x0,x1,y0,y1,z,n=None,col='madera'):
        n=n or max(3,int((x1-x0)/.14));s.box(x1-x0,y1-y0,.04,(x0+x1)/2,y0,z-.01,'negro')
        for i in range(n+1):s.box(.05,y1-y0,.08,x0+(x1-x0)*i/n,y0,z+.02,col)
    def wallf(s,w,h,d,y0,x=0,z=0,frame=True):  # muro de yeso con entramado de madera
        s.box(w,h,d,x,y0,z,'yeso')
        if frame:
            for sx in(-1,1):
                for sz in(-1,1):s.post(x+sx*(w/2),z+sz*(d/2),y0,h,.11)
            for yy in(y0,y0+h-.14):
                s.box(w+.1,.14,.12,x,yy,z+d/2+.01);s.box(w+.1,.14,.12,x,yy,z-d/2-.01)
                s.box(.12,.14,d+.1,x-w/2-.01,yy,z);s.box(.12,.14,d+.1,x+w/2+.01,yy,z)
    def railing(s,x0,x1,z,y0,h=.7,n=None):
        n=n or max(2,int(abs(x1-x0)/.5));s.box(abs(x1-x0),.08,.08,(x0+x1)/2,y0+h,z)
        for i in range(n+1):s.box(.06,h,.06,x0+(x1-x0)*i/n,y0,z)
    def railz(s,z0,z1,x,y0,h=.7):
        n=max(2,int(abs(z1-z0)/.5));s.box(.08,.08,abs(z1-z0),x,y0+h,(z0+z1)/2)
        for i in range(n+1):s.box(.06,h,.06,x,y0,z0+(z1-z0)*i/n)
    def lantern(s,x,y,z,col='rojo',r=.2):
        s.ball(r*.8,r,r*.8,x,y,z,col);s.box(r*1.1,.05,r*1.1,x,y+r*.95,z,'negro');s.box(r*1.1,.05,r*1.1,x,y-r*1.0,z,'negro')
    def text(s):return '\n'.join(s.L)+'\n'

P={}
def piece(fn):P[fn.__name__]=fn;return fn

@piece
def machiya():  # casa de comerciante de 2 plantas, 5 x 4,4
    k=Kit();k.box(5.2,.3,4.6,0,0,0,'piedra2')
    k.wallf(4.8,2.5,4.2,.3)
    k.box(4.8,.9,.06,0,.3,2.12,'madera')                 # zócalo de madera
    k.koshi(-2.2,-.6,1.2,2.5,2.13);k.koshi(.9,2.2,1.2,2.5,2.13)
    k.box(1.2,2.1,.05,.15,.3,2.14,'negro');k.box(1.1,.75,.04,.15,1.7,2.19,'rojo')   # puerta y noren
    k.lantern(1.45,2.1,2.45)
    k.loft([(2.75,-2.8,2.8,1.4,3.05),(3.15,-2.8,2.8,1.6,1.9)],'teja')              # tejadillo (hisashi)
    k.wallf(4.6,1.9,3.4,3.1,0,-.3)
    k.koshi(-1.8,1.8,3.6,4.5,1.41,n=18,col='madera2')                              # mushiko
    k.roof(6.0,5.2,5.0,1.6,0,-.2)
    return k
@piece
def machiya_b():  # casa baja ancha con porche (engawa)
    k=Kit();k.box(6.4,.35,5.4,0,0,0,'piedra2')
    k.wallf(5.6,2.6,4.4,.35,0,-.2)
    k.box(5.8,.12,1.0,0,.55,2.4,'madera2')                 # engawa
    for x in(-2.7,-.9,.9,2.7):k.post(x,2.85,.35,2.7,.09)
    k.koshi(-2.4,-.4,.8,2.7,2.03);k.box(1.6,1.9,.05,1.2,.8,2.03,'papel')
    k.roof(7.4,6.8,2.95,2.3,0,0)
    k.lantern(-2.9,2.2,2.9,'papel',.17)
    return k
@piece
def kura():  # almacén blanco con zócalo negro
    k=Kit();k.box(4.2,.4,3.6,0,0,0,'piedra')
    k.box(3.8,1.2,3.2,0,.4,0,'negro');k.box(3.8,2.9,3.2,0,1.6,0,'yeso')
    k.box(1.0,1.6,.1,0,.4,1.62,'madera');k.box(.7,.6,.1,0,3.0,1.62,'negro')
    k.roof(4.6,4.0,4.5,1.4,0,0)
    return k
@piece
def yagura():  # torre de 3 alturas con balcón
    k=Kit();k.box(6.6,.5,6.6,0,0,0,'piedra2')
    k.wallf(6,3.2,6,.5);k.koshi(-2.4,-.6,1.4,3.2,3.01);k.koshi(.6,2.4,1.4,3.2,3.01)
    k.roof(7.8,7.8,3.7,1.1,ridge=.82,curve=.1)
    k.box(5.6,.2,5.6,0,4.6,0,'madera2')
    for sx in(-1,1):k.railing(-2.7,2.7,sx*2.7,4.8);k.railz(-2.7,2.7,sx*2.7,4.8)
    k.wallf(4.4,2.6,4.4,4.8);k.koshi(-1.6,1.6,5.6,6.9,2.21,n=12)
    k.roof(6.0,6.0,7.4,1.0,ridge=.8,curve=.1)
    k.wallf(3.2,2.2,3.2,8.4);k.koshi(-1.1,1.1,9.1,10.2,1.61,n=8)
    k.roof(4.8,4.8,10.6,2.0)
    for y in(4.2,7.9):
        for sx in(-1,1):k.lantern(sx*2.9,y-.4,3.1)
    return k
@piece
def castillo():  # tenshu sobre muralla de piedra (ishigaki)
    k=Kit()
    k.loft([(0,-7,7,-7,7),(2.5,-6.4,6.4,-6.4,6.4),(5,-5.4,5.4,-5.4,5.4),(6,-5.2,5.2,-5.2,5.2)],'piedra')
    for y in(1.2,2.4,3.6,4.8):k.loft([(y-.04,-7+y*.33,7-y*.33,-7+y*.33,7-y*.33),(y+.04,-7+y*.33-.03,7-y*.33+.03,-7+y*.33-.03,7-y*.33+.03)],'piedra2')
    k.wallf(9,3.4,9,6);
    for sz in(-1,1):k.koshi(-3.6,-1,7.4,9,sz*4.51 if sz>0 else -4.51)
    k.koshi(1,3.6,7.4,9,4.51)
    k.roof(11.2,11.2,9.4,1.3,ridge=.84,curve=.08)
    k.wallf(7,3,7,10.6);k.koshi(-2.8,2.8,11.4,13,3.51,n=16)
    k.roof(9.0,9.0,13.6,1.2,ridge=.82,curve=.08)
    k.loft([(13.9,-3.6,3.6,3.2,4.3),(15,-.2,.2,3.2,4.3)],'teja')     # hastial (chidori-hafu)
    k.wallf(5,2.6,5,14.6);k.koshi(-1.8,1.8,15.2,16.6,2.51,n=10)
    k.box(5.6,.2,5.6,0,14.6,0,'madera2')
    k.roof(7.0,7.0,17.2,2.6,ridge=.45)
    for sx in(-1,1):k.cone(.25,.02,.8,sx*1.7,19.6,0,'oro',6)                 # shachihoko
    return k
@piece
def pagoda():  # pagoda de 5 pisos
    k=Kit();k.box(5.2,.6,5.2,0,0,0,'piedra');k.box(4.4,.3,4.4,0,.6,0,'piedra2')
    y=.9;w=3.4
    for i in range(5):
        h=1.9 if i==0 else 1.25
        k.wallf(w,h,w,y);k.box(w*.36,h*.75,.05,0,y,w/2+.03,'negro' if i else 'rojo')
        y+=h;rw=w+2.6-i*.25;k.roof(rw,rw,y,.75,ridge=.12,curve=.1)
        k.box(w*.7,.3,w*.7,0,y+.75,0,'madera');y+=.95;w-=.38
    k.cyl(.12,4.2,0,y,0,'oro',8)
    for i in range(7):k.cyl(.32,.08,0,y+.7+i*.42,0,'oro',8)
    k.ball(.2,.3,.2,0,y+4.35,0,'oro')
    return k
def muro():  # muro de piedra (ishigaki) de 4 m: talud hacia dentro y piedras marcadas
    k=Kit();k.loft([(0,-2,2,-.9,.9),(3,-2,2,-.9,.35)],'piedra')
    random.seed(3)
    for r in range(4):
        y=.1+r*.72;zz=.9-(y/3)*.55
        for c in range(4):
            x=-1.75+c*1.15+(r%2)*.55
            if x>1.8:continue
            k.poly([(y,[(x-.5,zz-.05),(x+.5,zz-.05),(x+.5,zz+.04),(x-.5,zz+.04)]),(y+.6,[(x-.45,zz-.18),(x+.45,zz-.18),(x+.45,zz-.1),(x-.45,zz-.1)])],'piedra2')
    return k
@piece
def dobei():  # tapia blanca con teja (4 m)
    k=Kit();k.box(4,.5,.9,0,0,0,'piedra2');k.box(4,1.6,.6,0,.5,0,'yeso');k.box(4,.12,.7,0,.5,0,'negro')
    k.loft([(2.1,-2.05,2.05,-.65,.65),(2.5,-2.05,2.05,-.08,.08)],'teja');return k
@piece
def roca():
    k=Kit();random.seed(7);secs=[]
    for i,(y,R) in enumerate([(0,1.5),(.7,1.7),(1.6,1.3),(2.3,.6)]):
        P=[(math.cos(a)*R*random.uniform(.8,1.15),math.sin(a)*R*random.uniform(.8,1.15)) for a in [j*2*math.pi/7+i*.3 for j in range(7)]]
        secs.append((y,P))
    k.poly(secs,'piedra');return k
@piece
def roca_b():
    k=Kit();random.seed(11);secs=[]
    for i,(y,R) in enumerate([(0,1.0),(1.0,1.15),(2.4,.9),(3.4,.35)]):
        P=[(math.cos(a)*R*random.uniform(.75,1.2)*1.3,math.sin(a)*R*random.uniform(.75,1.2)) for a in [j*2*math.pi/6+i*.5 for j in range(6)]]
        secs.append((y,P))
    k.poly(secs,'piedra2');return k
@piece
def pino():  # pino retorcido con almohadillas de follaje
    k=Kit();k.tube([(0,-.1,0),(.3,1.4,.1),(-.2,2.6,0),(.5,3.7,-.2),(1.4,4.4,-.1)],.22,'tronco')
    k.tube([(-.1,2.5,0),(-1.2,3.2,.3),(-2.1,3.4,.2)],.12,'tronco');k.tube([(.4,3.6,-.1),(.2,4.6,.3)],.11,'tronco')
    def pad(x,y,z,r,col='pino'):
        P=lambda R,ph:[(x+math.cos(a+ph)*R,z+math.sin(a+ph)*R*.75) for a in [j*2*math.pi/7 for j in range(7)]]
        k.poly([(y,P(r*.8,0)),(y+.3,P(r,.2)),(y+.65,P(r*.45,.4))],col)
    pad(1.5,4.2,-.1,1.3);pad(-2.1,3.2,.2,1.0,'pino2');pad(.2,4.8,.3,1.1,'pino2');pad(-.6,3.9,0,.9);pad(.9,3.5,.5,.7,'pino2')
    return k
@piece
def cipres():  # conífera alta en pisos
    k=Kit();k.cyl(.18,1.2,0,0,0,'tronco',6)
    for i in range(5):k.cone(1.5-i*.25,.15,2.2-i*.15,0,1.0+i*1.25,0,'pino' if i%2 else 'pino2',7)
    return k
@piece
def toro():  # farol de piedra
    k=Kit();k.box(.9,.25,.9,0,0,0,'piedra2');k.cyl(.16,1.0,0,.25,0,'piedra',8);k.box(.7,.18,.7,0,1.25,0,'piedra2')
    k.box(.5,.45,.5,0,1.43,0,'piedra');k.box(.3,.25,.06,0,1.53,.26,'negro')
    k.cone(.62,.08,.45,0,1.88,0,'piedra2',6);k.ball(.09,.13,.09,0,2.4,0,'piedra');return k
@piece
def farol():  # farolillo de papel colgante (chōchin)
    k=Kit();k.lantern(0,0,0,'rojo',.24);k.box(.03,.25,.03,0,.24,0,'negro');return k
@piece
def farol_b():
    k=Kit();k.lantern(0,0,0,'papel',.22);k.box(.03,.25,.03,0,.22,0,'negro');return k
@piece
def torii():
    k=Kit()
    for sx in(-1,1):k.cyl(.2,4.2,sx*1.6,0,0,'rojo',10);k.box(.55,.3,.55,sx*1.6,0,0,'negro')
    k.box(4.2,.28,.36,0,3.35,0,'rojo')
    k.poly([(3.95,[(-2.6,-.25),(2.6,-.25),(2.6,.25),(-2.6,.25)]),(4.25,[(-2.4,-.22),(2.4,-.22),(2.4,.22),(-2.4,.22)])],'rojo')
    k.poly([(4.25,[(-2.75,-.27),(2.75,-.27),(2.75,.27),(-2.75,.27)]),(4.5,[(-2.9,-.2),(2.9,-.2),(2.9,.2),(-2.9,.2)])],'negro')
    k.box(.3,.6,.3,0,3.65,0,'negro');return k
@piece
def puente():  # puente cubierto de 8 m (eje z) y 2,6 de ancho
    k=Kit();k.box(2.6,.3,8,0,0,0,'madera2')
    for sx in(-1,1):
        for zz in(-3.8,-1.3,1.3,3.8):k.post(sx*1.2,zz,.3,2.4,.09)
        k.railz(-3.9,3.9,sx*1.2,.3,.8)
        k.tube([(sx*1.3,-.2,-4),(sx*1.3,-1.4,0),(sx*1.3,-.2,4)],.12,'madera')
    k.roof(3.6,8.6,2.7,1.0,ridge=.2,curve=.06)
    k.lantern(0,2.35,0,'rojo',.2);return k
def escalera():  # escalinata de piedra: 2,4 de ancho, sube 2 m en 3,2 m hacia -z
    k=Kit()
    for i in range(8):k.box(2.4,.25*(i+1),.42,0,0,1.6-.4*i-.2,'piedra' if i%2 else 'piedra2')
    for sx in(-1,1):k.poly([(0,[(sx*1.2-.15,-1.6),(sx*1.2+.15,-1.6),(sx*1.2+.15,1.6),(sx*1.2-.15,1.6)]),(.01,[(sx*1.2-.15,-1.6),(sx*1.2+.15,-1.6),(sx*1.2+.15,1.6),(sx*1.2-.15,1.6)])],'piedra2')
    return k
@piece
def valla():  # cerca de bambú de 3 m
    k=Kit()
    for i in range(9):k.cyl(.05,1.1,-1.4+i*.35,0,0,'oro',6)
    for y in(.35,.85):k.box(3,.07,.08,0,y,.06,'madera');return k
@piece
def pozo():
    k=Kit();k.cyl(.7,.8,0,0,0,'piedra',8);k.cyl(.5,.82,0,.01,0,'negro',8)
    for sx in(-1,1):k.post(sx*.75,0,0,2.1,.07)
    k.box(1.8,.12,.12,0,2.0,0);k.loft([(2.1,-1,1,-.6,.6),(2.5,-1,1,-.05,.05)],'teja');return k
@piece
def barriles():
    k=Kit()
    for x,z in((-.4,0),(.35,.15),(0,-.5)):k.cyl(.32,.75,x,0,z,'madera2',10);k.cyl(.33,.06,x,.55,z,'negro',10)
    k.box(.8,.6,.6,.9,0,-.2,'madera');return k
@piece
def campana():  # campana del templo (secreto)
    k=Kit()
    for sx in(-1,1):k.post(sx*1.1,0,0,3.2,.12)
    k.roof(3.4,2.4,3.2,1.0);k.box(2.4,.15,.18,0,3.0,0)
    k.poly([(1.4,[(math.cos(a)*.55,math.sin(a)*.55) for a in [j*2*math.pi/10 for j in range(10)]]),(2.9,[(math.cos(a)*.4,math.sin(a)*.4) for a in [j*2*math.pi/10 for j in range(10)]])],'oro')
    return k
def acantilado():  # bloque de roca facetada de 4 x 4 x 4 (para terrazas y cuevas)
    k=Kit();random.seed(21);secs=[]
    for i,y in enumerate([0,1.3,2.7,4.0]):
        P=[(x*random.uniform(.9,1.06),z*random.uniform(.9,1.06)) for x,z in((-2,-2),(0,-2.1),(2,-2),(2.1,0),(2,2),(0,2.1),(-2,2),(-2.1,0))]
        secs.append((y,P))
    k.poly(secs,'piedra');return k

def build(name):
    k=P[name]();src=os.path.join(H,name+'.sculta');open(src,'w').write(k.text())
    out=os.path.join(OUT,name+'.glb')
    r=subprocess.run(f'{SCULTA} eval --scene --out "{out}" "{src}"',shell=True,capture_output=True,text=True)
    bad=[l for l in (r.stdout+r.stderr).splitlines() if 'ERR' in l or 'invalid' in l]
    print(name,'OK' if r.returncode==0 else 'FALLO',len(k.L),'partes',*bad[:2])
    return r.returncode==0
if __name__=='__main__':
    # pino y cipres ya salen de Blender con geometry nodes (blender_kit.py): solo se rehacen aquí si se piden por nombre
    names=sys.argv[1:] or [n for n in P if n not in('pino','cipres')]
    for n in names:build(n)
