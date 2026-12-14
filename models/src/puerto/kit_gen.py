# Stick Ronin · kit del Puerto Fantasma (mapa 3, 2.ª campaña) hecho con sculta. Mismo método que models/src/ciudad/kit_gen.py.
# Uso: SCULTA="node .../sculta.mjs" python kit_gen.py [pieza...]  -> models/puerto/<pieza>.glb y models/puerto/kit.json
# Coordenadas del JUEGO: x derecha, y arriba, z delante. Origen: centro de la base (y=0 es el suelo). Cada pieza dice sus cajas de colisión
# (k.col, con st=1 si se sube andando y hook=1 si es punto de gancho) y sus puntos de gancho (k.hk).
import os,sys,math,random
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
import kitlib
from kitlib import K,C,f
# paleta del puerto: noche, madera mojada, sal, vela, brasa roja de los farolillos
C.update(brasa=(1.0,.22,.06),tabla=(.3,.23,.19),tabla2=(.4,.31,.25),mojada=(.14,.11,.1),musgo=(.2,.27,.23),percebe=(.55,.54,.5))
P={};META={}
def piece(fn):P[fn.__name__]=fn;return fn
PI=math.pi
# ---------- muelles ----------
def planks(k,x0,x1,z0,z1,y,t=.16,seed=1):
    """cubierta de tablones a lo largo de z con alturas y tonos algo distintos; la cara de arriba queda en y"""
    r=random.Random(seed);n=max(3,int(round((x1-x0)/.38)));w=(x1-x0)/n
    for i in range(n):
        h=t+r.uniform(-.015,.015);k.box(w-.02,h,z1-z0,x0+w*(i+.5),y-h,(z0+z1)/2,'tabla' if i%2 else 'tabla2')
def pilotes(k,xs,zs,h1,r=.15):
    for x in xs:
        for z in zs:k.cyl(r,h1,x,0,z,'mojada',8);k.cyl(r*1.12,.1,x,h1-.5,z,'hierro',8)
@piece
def muelle():  # recto de 3 x 6 m, cubierta a 1,2 m
    k=K();planks(k,-1.5,1.5,-3,3,1.2)
    for x in(-1.2,1.2):k.box(.22,.28,6,x,.76,0,'madera3')              # largueros bajo la cubierta
    for z in(-2.7,0,2.7):k.box(3,.18,.26,0,.8,z,'madera3')            # travesaños
    pilotes(k,(-1.3,1.3),(-2.7,0,2.7),1.62)
    for x in(-1.5,1.5):k.box(.2,.14,6,x,1.2,0,'madera3')               # tablón de borde
    for z in(-1.35,1.35):k.beam((-1.3,.35,z-1.35),(1.3,.95,z+1.35),.05,'madera3')  # cruz de arriostrado bajo la cubierta
    k.col(-1.5,0,-3,1.5,1.2,3,st=1)
    return k
@piece
def muelle_roto():  # hundido por el extremo +z: tablones colgando y pilotes partidos
    k=K();planks(k,-1.5,1.5,-3,.2,1.2,seed=4)
    for x in(-1.2,1.2):k.box(.22,.28,3.3,x,.76,-1.35,'madera3')
    for z in(-2.7,0):k.box(3,.18,.26,0,.8,z,'madera3')
    pilotes(k,(-1.3,1.3),(-2.7,0),1.62)
    for x in(-1.5,1.5):k.box(.2,.14,3.2,x,1.2,-1.4,'madera3')
    # tablones sueltos tras el corte: unos cuelgan inclinados, otros faltan
    k.rbox(.36,.14,2.0,-1.0,.78,1.15,pitch=-38,col='tabla2');k.rbox(.36,.14,1.4,-.1,.95,.85,pitch=-26,col='tabla')
    k.rbox(.36,.14,1.1,.55,1.02,.7,pitch=-15,col='tabla2');k.rbox(.36,.14,1.7,1.15,.8,1.05,pitch=-32,col='tabla')
    k.rbox(.34,.12,1.3,.5,.06,2.1,yaw=20,col='mojada')                                   # tablón caído en el suelo
    k.cyl(.15,.9,1.3,0,2.9,'mojada',8);k.cone(.15,.04,.35,1.3,.9,2.9,'madera3',6)      # pilote partido
    k.rbox(.22,.28,1.9,-1.2,.7,1.4,pitch=-28,col='madera3')                              # larguero roto
    k.cyl(.15,1.3,-1.3,0,2.7,'mojada',8)
    k.col(-1.5,0,-3,1.5,1.2,.2,st=1)
    return k
@piece
def muelle_esquina():  # en L: brazo a lo largo de z (x<0) y brazo a lo largo de x (z<0); 6 x 6 sin el cuarto +x +z
    k=K();planks(k,-3,0,-3,3,1.2,seed=2);planks(k,0,3,-3,0,1.2,seed=3)
    for x in(-2.7,-.3):k.box(.22,.28,6,x,.76,0,'madera3')
    for z in(-2.7,-.3):k.box(3,.22,.22,1.5,.76,z,'madera3')
    for z in(-2.7,0,2.7):k.box(3,.18,.26,-1.5,.8,z,'madera3')
    pilotes(k,(-2.8,-.2),(-2.7,0,2.7),1.62);pilotes(k,(1.5,2.8),(-2.8,-.2),1.62)
    k.cyl(.2,2.0,.0,0,.0,'mojada',10);k.cyl(.27,.12,0,1.9,0,'hierro',10)                # pilote gordo en la esquina interior
    k.box(.2,.14,6,-3,1.2,0,'madera3');k.box(.2,.14,3,3,1.2,-1.5,'madera3');k.box(3,.14,.2,1.5,1.2,-3,'madera3');k.box(.2,.14,3,0,1.2,1.5,'madera3')
    k.col(-3,0,-3,0,1.2,3,st=1);k.col(0,0,-3,3,1.2,0,st=1)
    return k
@piece
def rampa():  # de suelo a cubierta: 3 de ancho, 4 de largo (z), sube de 0 en -z a 1,2 en +z
    k=K();Lz=4.;H=1.2;pa=math.degrees(math.atan2(H,Lz))
    k.rbox(2.9,.16,4.2,0,.7,0,pitch=pa,col='tabla')
    for i in range(7):
        z=-1.8+i*.6;y=(z+2)/Lz*H;k.rbox(2.9,.06,.14,0,y+.19,z,pitch=pa,col='madera3')   # listones antideslizantes
    for x in(-1.2,0,1.2):k.beam((x,.1,-1.9),(x,1.12,1.9),.07,'madera3')
    for z in(-1.5,0,1.5):
        h=.7+z*H/Lz-.09
        for x in(-1.3,1.3):k.cyl(.1,h,x,0,z,'mojada',6)
    for x in(-1.52,1.52):k.rbox(.14,.14,4.2,x,.82,0,pitch=pa,col='madera3')
    for i in range(6):k.col(-1.5,0,-2+i*Lz/6,1.5,H*(i+1)/6,-2+(i+1)*Lz/6,st=1)
    return k
# ---------- barcos ----------
HZ=[-8,-6,-3,0,3,6,8];HF=[.78,.93,1,1,.97,.82,.55]
def hullpts(y,W,k=1.):
    s=.86+.14*(y/2.4);R=[(W*g*k,z*s) for g,z in zip(HF,HZ)];return R+[(-x,z) for x,z in reversed(R)]
LAY=[(0,1.35),(.45,1.85),(1.2,2.3),(2.0,2.52),(2.4,2.5)]
def rail(k,pts,y0,h,skip=(),fall=()):
    """barandilla en poligonal: postes en cada vértice y dos listones; skip = tramo que falta, fall = tramo caído hacia fuera"""
    for i,(x,z) in enumerate(pts):
        if i in fall:continue
        k.beam((x,y0,z),(x,y0+h,z),.06,'madera3')
    for i in range(len(pts)-1):
        a,b=pts[i],pts[i+1]
        if i in skip:continue
        if i in fall:
            o=-.9 if a[0]<0 else .9;k.beam((a[0],y0+h*.5,a[1]),(b[0]+o,y0-.15,b[1]),.07,'madera');continue
        k.beam((a[0],y0+h,a[1]),(b[0],y0+h,b[1]),.07,'madera')
def ojos(k,x,y,z):
    for sx in(-1,1):k.part(f'cyl(.3,.08,segs=10,axis=x) | align(x,center,{f(sx*x)}) | align(y,center,{f(-z)}) | align(z,min,{f(y-.3)})','rojo')
@piece
def barco():  # casco de junco encallado de 5 x 16, cubierta a 2,4; la proa es +z
    k=K();k.part('loft([%s]) | flat()'%','.join('(%s,[%s])'%(f(y),','.join('(%s,%s)'%(f(x),f(-z)) for x,z in hullpts(y,W))) for y,W in LAY),'madera3')
    for yy,Wc in((.7,2.1),(1.62,2.43)):k.prism(hullpts(yy,Wc,1.03),yy,yy+.14,'tabla')   # cintones
    k.prism(hullpts(2.4,2.5,.97),2.37,2.46,'tabla2')                                            # tablazón
    for z in(-5.2,-2.4,.4,3.2,5.6):k.box(4.7,.04,.1,0,2.46,z,'madera3')
    k.box(.3,.4,15,0,0,0,'mojada')                                                                                          # quilla
    k.box(3.3,1.7,3.2,0,2.4,-5.7,'tabla');k.box(3.5,.14,3.4,0,2.4,-5.7,'madera3')
    k.koshi(-1.4,-.3,2.8,3.9,-4.08);k.box(.8,1.5,.06,.85,2.45,-4.08,'negro')
    k.roof(4.2,4.2,4.0,.95,0,-5.7,'teja2',ridge=.4,curve=.1);k.lantern(1.45,3.3,-3.95,'brasa',.17)
    R=[(2.3,-7.1),(2.45,-3.5),(2.5,0),(2.45,3.5),(2.2,6.4)];Lp=[(-x,z) for x,z in R]
    rail(k,R,2.4,.75);rail(k,Lp,2.4,.75,skip=(1,),fall=(2,))                                                                # babor rota y caída
    k.box(2.6,1.5,.22,0,2.4,7.0,'tabla');k.box(2.8,.12,.34,0,3.85,7.0,'madera3')
    ojos(k,2.05,1.5,5.9)
    for z,h in((1.9,1.4),(5.0,1.0)):
        k.cyl(.3,h,0,2.4,z,'madera',8);k.cone(.3,.1,.5,0,2.4+h,z,'madera3',6);k.box(1.0,.14,.14,0,2.4+h*.55,z,'madera3')   # palos partidos
    k.box(1.5,.35,1.7,0,2.4,-1.4,'madera3');k.box(1.1,.08,1.3,0,2.75,-1.4,'negro')
    k.box(.9,.55,.7,-1.4,2.4,3.5,'madera2');k.box(.7,.45,.6,-1.5,2.4,2.55,'madera')
    k.cyl(.35,.2,1.3,2.4,3.4,'cuerda',10);k.cyl(.3,.12,1.3,2.6,3.4,'cuerda',10)
    k.col(-2.4,0,-4.5,2.4,2.4,4.5,st=1);k.col(-1.6,0,4.5,1.6,2.4,8,st=1);k.col(-1.9,0,-8,1.9,2.4,-4.5,st=1);k.col(-1.7,2.4,-7.3,1.7,4.1,-4.1)
    return k
def secP(y,W,zb=-3.,zt=3.):
    R=[(W*.97,zb),(W,zb+1.2),(W*.97,zb+2.4),(W*.82,zt-1.2),(W*.55,zt)];return R+[(-x,z) for x,z in reversed(R)]
@piece
def barco_proa():  # proa de un navío partido: 6 x 5, cubierta a 2,4; el extremo -z son cuadernas rotas
    k=K();k.poly([(y,secP(y,W)) for y,W in((0,1.3),(.5,1.8),(1.2,2.3),(2.0,2.5),(2.4,2.5))],'madera3')
    for yy,Wc in((.7,2.1),(1.62,2.43)):k.prism(secP(yy,Wc*1.03),yy,yy+.14,'tabla')
    k.prism(secP(2.4,2.4),2.37,2.46,'tabla2')
    for z in(-1.7,.1,1.7):k.box(4.7,.04,.1,0,2.46,z,'madera3')
    for i,x in enumerate((-2.1,-1.05,0,1.05,2.1)):k.beam((x,2.4,-2.8),(x*1.05,3.3+(i%2)*.7,-2.9),.1,'madera')   # cuadernas rotas mirando arriba
    k.box(5.0,.2,.2,0,2.35,-2.9,'madera3')
    for sx in(-1,1):k.beam((sx*2.4,.3,-2.9),(sx*2.4,2.2,-2.9),.1,'madera3')
    k.box(2.6,1.7,.22,0,2.4,2.75,'tabla');k.box(2.8,.12,.34,0,4.0,2.75,'madera3');ojos(k,2.0,1.5,1.6)
    k.cyl(.3,1.1,0,2.4,.6,'madera',8);k.cone(.3,.1,.5,0,3.5,.6,'madera3',6);k.box(.9,.55,.7,-1.4,2.4,1.5,'madera2')
    k.col(-2.4,0,-3,2.4,2.4,2.64,st=1);k.col(-1.4,2.4,2.64,1.4,4.0,2.86)
    return k
@piece
def barca():  # barca de pesca varada de 7 x 2,6, cubierta a 1,3
    k=K()
    def sec(y,W,zl=3.5):
        R=[(W*.85,-zl),(W,-zl*.45),(W,zl*.35),(W*.62,zl*.8),(0,zl)];return R+[(-x,z) for x,z in reversed(R[:-1])]
    k.poly([(y,sec(y,W)) for y,W in((.0,.7),(.35,1.0),(.9,1.25),(1.3,1.3))],'madera3')
    k.prism(sec(.5,1.15),.5,.62,'tabla');k.prism(sec(1.2,1.33),1.2,1.33,'tabla2');k.prism(sec(1.3,1.1),1.28,1.34,'tabla2')
    for z in(-1.8,-.4,1.0):k.box(2.5,.12,.3,0,1.32,z,'madera')
    k.cyl(.14,1.5,0,1.3,-1.4,'madera',8);k.cone(.14,.05,.3,0,2.8,-1.4,'madera3',6)
    k.box(.2,.3,.9,0,1.3,-3.2,'rojo')
    k.col(-1.2,0,-3.4,1.2,1.3,3.2,st=1)
    return k
# ---------- mástil y aparejos ----------
@piece
def mastil():  # palo de 9 m con verga y vela rota; la punta lleva una anilla de gancho
    k=K();k.box(1.5,.4,1.5,0,0,0,'madera3');k.box(1.1,.25,1.1,0,.4,0,'madera')
    k.part('cone(0.3,0.17,8.4,segs=8) | align(x,center,0) | align(y,center,0) | align(z,min,0.65)','madera2')
    for y in(1.8,4.4,6.6):k.cyl(.28,.1,0,y,0,'hierro',8)
    k.box(.55,.35,.55,0,9.0,0,'madera3');k.cone(.2,.05,.4,0,9.35,0,'hierro',6)
    for i in range(8):
        a=i*PI/4;k.box(.1,.1,.1,0,9.9+math.sin(a)*.2,math.cos(a)*.2,'hierro')    # anilla
    k.hk(0,9.9,0)
    k.box(5.6,.2,.2,0,7.35,0,'madera');k.box(.3,.3,.3,0,7.35,0,'hierro')
    k.cone(.1,.02,.35,-2.95,7.45,0,'madera3',6);k.cone(.1,.02,.35,2.95,7.45,0,'madera3',6)
    r=random.Random(5)
    for i,(x,h) in enumerate(((-2.4,2.2),(-1.5,3.0),(-.6,1.5),(.3,3.4),(1.2,2.1),(2.1,3.0))):
        k.rbox(.86,h,.05,x,7.3-h/2,.14,roll=r.uniform(-4,4),yaw=r.uniform(-4,4),col='vela' if i%2 else 'vela2')
    k.box(5.0,.2,.08,0,6.1,.2,'rojo')
    for sx in(-1,1):
        k.beam((sx*.15,8.3,0),(sx*1.35,.45,.5),.025,'cuerda');k.beam((sx*.15,8.3,0),(sx*1.35,.45,-.5),.025,'cuerda')
    k.beam((0,8.3,.1),(0,.45,1.3),.025,'cuerda');k.beam((0,8.3,-.1),(0,.45,-1.3),.025,'cuerda')
    k.col(-.3,0,-.3,.3,9,.3);k.col(-2.8,7.2,-.15,2.8,7.55,.15);k.col(-.4,9.5,-.4,.4,10.3,.4,hook=1)
    return k
@piece
def plancha():  # pasarela de tablones atados, 0,9 x 4,5 (rompible)
    k=K()
    for i,x in enumerate((-.3,0,.3)):k.box(.28,.12,4.5,x,0,0,'tabla' if i%2 else 'tabla2')
    for z in(-1.8,0,1.8):k.box(1.0,.07,.14,0,.12,z,'madera3')
    for sx in(-1,1):
        for z in(-2,2):k.beam((sx*.5,.1,z),(sx*.5,1.0,z),.05,'madera3')
        k.beam((sx*.5,.95,-2),(sx*.5,.95,2),.03,'cuerda');k.beam((sx*.5,.6,-2),(sx*.5,.4,0),.025,'cuerda');k.beam((sx*.5,.4,0),(sx*.5,.6,2),.025,'cuerda')
    k.col(-.45,0,-2.25,.45,.19,2.25,st=1)
    return k
# ---------- decorado del puerto ----------
@piece
def farol_mar():  # farol de piedra de puerto de 3,4 m con fuego encendido
    k=K();k.box(1.3,.25,1.3,0,0,0,'piedra2');k.box(1.0,.2,1.0,0,.25,0,'piedra');k.cyl(.2,1.2,0,.45,0,'piedra',8)
    k.cyl(.3,.2,0,1.65,0,'piedra2',8);k.box(1.0,.16,1.0,0,1.85,0,'piedra2');k.box(.8,.7,.8,0,2.01,0,'piedra')
    for sx,sz,w,d in((0,1,.34,.06),(0,-1,.34,.06),(1,0,.06,.34),(-1,0,.06,.34)):k.box(w,.4,d,sx*.41,2.17,sz*.41,'negro')
    k.ball(.2,.22,.2,0,2.37,0,'brasa');k.cone(.95,.1,.5,0,2.71,0,'piedra2',8);k.ball(.1,.15,.1,0,3.3,0,'piedra')
    k.box(1.34,.1,1.34,0,.2,0,'musgo')
    k.col(-.65,0,-.65,.65,.45,.65);k.col(-.45,.45,-.45,.45,3.4,.45)
    return k
@piece
def red():  # red de pesca colgada entre dos postes, 3,8 x 2,8
    k=K()
    for x in(-1.7,1.7):k.cyl(.11,2.8,x,0,0,'madera3',6)
    k.box(3.8,.12,.14,0,2.65,0,'madera');n=9
    for i in range(n):
        x=-1.5+3.0*i/(n-1);h=1.9-.35*(1-abs(x/1.5)**2)+(.15 if i%2 else 0);k.box(.03,h,.03,x,2.65-h,0,'cuerda')
    for j in range(4):k.box(3.0,.03,.03,0,2.4-j*.42,0,'cuerda')
    for i in(1,4,7):k.ball(.14,.1,.14,-1.5+3.0*i/(n-1),2.6,.14,'sal',6)
    for i in(0,3,6,8):k.box(.12,.12,.12,-1.5+3.0*i/(n-1),.62+(.12 if i%2 else 0),0,'hierro')
    k.col(-1.8,0,-.15,-1.6,2.8,.15);k.col(1.6,0,-.15,1.8,2.8,.15)
    return k
@piece
def ancla():  # ancla gigante de 2,9 m clavada en la arena
    k=K();k.box(.24,2.2,.2,0,.25,0,'hierro');k.box(1.7,.17,.17,0,2.15,0,'madera3')
    for sx in(-1,1):
        k.beam((sx*.08,.4,0),(sx*.95,.95,0),.1,'hierro');k.beam((sx*.95,.95,0),(sx*1.0,1.5,0),.1,'hierro')
        k.poly([(.85,[(sx*.7,-.2),(sx*1.2,-.2),(sx*1.2,.2),(sx*.7,.2)]),(1.45,[(sx*.95,-.03),(sx*1.0,-.03),(sx*1.0,.03),(sx*.95,.03)])],'hierro')
    for i in range(8):
        a=i*PI/4;k.box(.08,.08,.08,math.cos(a)*.18,2.52+math.sin(a)*.18,0,'hierro')
    k.tube([(0.18,2.5,0),(.5,1.6,.9),(.9,.2,1.1),(1.8,.1,1.5)],.07,'hierro')
    k.col(-.15,0,-.15,.15,2.7,.15);k.col(-1.2,.8,-.3,1.2,1.6,.3)
    return k
@piece
def cajas_pescado():  # tres cajones apilados con pescado
    k=K()
    def caja(x,y,z,w=1.1,d=.7,h=.5):
        k.box(w,h,d,x,y,z,'tabla2')
        for i in range(3):k.box(w+.04,.06,.06,x,y+.1+i*.15,z+d/2,'madera3');k.box(w+.04,.06,.06,x,y+.1+i*.15,z-d/2,'madera3')
        k.box(.08,h+.04,d+.04,x-w/2,y,z,'madera3');k.box(.08,h+.04,d+.04,x+w/2,y,z,'madera3')
    caja(-.55,0,0);caja(.65,0,.05);caja(0,.5,0,1.0,.64)
    k.ball(.34,.1,.1,0,1.1,0,'hueso',6);k.poly([(1.05,[(.3,-.04),(.5,-.1),(.5,.1),(.3,.04)]),(1.1,[(.3,-.04),(.5,-.1),(.5,.1),(.3,.04)])],'hueso')
    k.col(-1.2,0,-.4,1.2,.5,.42);k.col(-.5,.5,-.34,.5,1.0,.34)
    return k
@piece
def barril_sal():  # barril de sal con montón derramado
    k=K();k.cyl(.42,.95,0,0,0,'tabla',10)
    for y in(.12,.75):k.cyl(.44,.07,0,y,0,'hierro',10)
    k.cyl(.43,.06,0,.89,0,'tabla2',10);k.cone(.75,.05,.55,.82,0,.35,'sal',7);k.ball(.2,.1,.2,.4,.1,.55,'sal',5)
    k.col(-.45,0,-.45,.45,.95,.45)
    return k
@piece
def noray():  # noray de amarre con soga
    k=K();k.cyl(.3,.16,0,0,0,'piedra2',8);k.cyl(.2,.8,0,.16,0,'madera3',8);k.cyl(.3,.16,0,.96,0,'hierro',8)
    for y in(.3,.42,.54):k.cyl(.26,.08,0,y,0,'cuerda',10)
    k.tube([(.1,.34,.28),(.6,.04,.7),(1.2,.05,.4),(1.6,.04,.9)],.05,'cuerda');k.col(-.3,0,-.3,.3,1.12,.3)
    return k
@piece
def torii_mar():  # torii medio hundido: un pilar de pie, otro ladeado, dintel roto
    k=K();k.cyl(.3,.8,-1.7,0,0,'musgo',10);k.cyl(.22,3.6,-1.7,.8,0,'rojo',10);k.cyl(.3,.7,1.8,0,0,'musgo',10)
    k.beam((1.8,.6,0),(2.25,4.0,.1),.22,'rojo')
    k.rbox(4.9,.3,.36,.25,4.05,0,roll=-5,col='rojo');k.rbox(5.6,.26,.5,.2,4.38,0,roll=-5,col='negro');k.rbox(4.4,.26,.3,.1,3.1,0,roll=-5,col='rojo')
    k.rbox(.3,.7,.3,-.1,3.7,0,roll=-5,col='negro')
    k.rbox(.35,.35,.35,1.8,.175,.9,yaw=18,col='percebe');k.ball(.3,.18,.3,-1.7,.18,.55,'percebe',6)
    k.col(-1.95,0,-.3,-1.45,4.4,.3);k.col(1.5,0,-.3,2.5,4,.3)
    return k
def rock(k,x,z,R,h,col,seed,n=7,sq=1.15,prof=((0,1.0),(.45,1.12),(.8,.78),(1.0,.3))):
    """roca facetada: secciones con radios irregulares, giradas y ladeadas hacia un lado (no un cono)"""
    r=random.Random(seed);secs=[];lx,lz=r.uniform(-.35,.35)*R,r.uniform(-.35,.35)*R
    for i,(yy,Rk) in enumerate(prof):
        cx,cz=x+lx*yy,z+lz*yy;ph=i*.55+r.uniform(0,.3)
        secs.append((yy*h,[(cx+math.cos(a)*R*Rk*r.uniform(.72,1.2)*sq,cz+math.sin(a)*R*Rk*r.uniform(.72,1.2)) for a in[j*2*PI/n+ph for j in range(n)]]))
    k.poly(secs,col)
@piece
def rocas_mar():  # grupo de rocas de mar de 3,6 x 2,6
    k=K();rock(k,-.6,.1,1.0,2.4,'gris',1);rock(k,1.1,.4,.7,1.5,'gris2',2);rock(k,.3,-.8,.55,1.0,'gris',3);k.ball(.5,.14,.4,.5,.1,.95,'musgo',6)
    k.col(-1.6,0,-1.1,.4,2.4,1.1);k.col(.45,0,-.4,1.8,1.5,1.0)
    return k
@piece
def rocas_mar_b():  # arrecife bajo con una aguja
    k=K();rock(k,-1.0,-.2,1.1,.8,'gris2',5,sq=1.3);rock(k,1.2,.3,.9,.6,'gris',6,sq=1.3);rock(k,.1,.2,.5,3.1,'gris',9,6)
    for x,z,y in((-1.5,.6,.8),(.8,-.5,.6),(1.6,.9,.6)):k.ball(.28,.1,.24,x,y,z,'percebe',5)
    k.col(-2.2,0,-1.2,.2,.8,.8);k.col(-.3,0,-.3,.5,3.1,.7)
    return k
@piece
def almacen():  # almacén de puerto de 8 x 5, 5,1 m con tejado a cuatro aguas
    k=K();k.box(8.4,.4,5.4,0,0,0,'piedra2');k.box(8,.55,5,0,.4,0,'negro');k.wallf(7.8,2.8,4.8,.95)
    k.box(2.6,2.4,.08,0,.95,2.43,'madera3');k.box(.08,2.4,.1,-.65,.95,2.5,'negro');k.box(.08,2.4,.1,.65,.95,2.5,'negro');k.box(5.2,.1,.14,.5,3.45,2.5,'hierro')
    k.koshi(-3.4,-1.8,2.2,3.4,2.4,n=10);k.koshi(1.9,3.4,2.2,3.4,2.4,n=8)
    k.lantern(-1.8,3.5,2.62,'brasa',.2);k.lantern(1.8,3.5,2.62,'papel',.18)
    k.roof(9.2,6.2,3.75,1.35,0,0,'teja',ridge=.45,curve=.18)
    k.box(1.0,.5,.8,-3.2,.4,3.0,'tabla2');k.box(.9,.5,.7,-2.3,.4,3.1,'tabla')
    k.col(-4,0,-2.5,4,3.75,2.5);k.col(-3,3.75,-1.9,3,5.1,1.9)
    return k
@piece
def concha():  # almeja gigante abierta de 1,6 m con perla
    k=K();k.ball(.8,.28,.7,0,.28,0,'hueso',8)
    for i in range(7):
        a=(i-3)*.24;k.rbox(.1,.14,.58,math.sin(a)*.4,.6,.1+math.cos(a)*-.3,yaw=math.degrees(a),col='hueso')
    Hh=(0,.5,-.5);u=(0,math.sin(math.radians(68)),-math.cos(math.radians(68)))
    for i in range(7):                                                       # tapa abierta: abanico de costillas gruesas desde la bisagra
        a=(i-3)*.3;L=1.25-.08*abs(i-3);e=(Hh[0]+math.sin(a)*L,Hh[1]+math.cos(a)*L*u[1],Hh[2]+math.cos(a)*L*u[2])
        k.beam((Hh[0]+math.sin(a)*.1,Hh[1]+.02,Hh[2]),e,.13,'hueso' if i%2 else 'gris2')
    k.ball(.17,.17,.17,0,.62,.1,'papel')
    k.col(-.85,0,-.75,.85,.65,.75)
    return k
@piece
def coral():  # coral rojo ramificado de 1,9 m
    k=K();k.cyl(.3,.16,0,0,0,'percebe',7)
    br=[((0,.1,0),(.1,.8,.05)),((.1,.8,.05),(-.3,1.5,.2)),((.1,.8,.05),(.45,1.4,-.15)),((.45,1.4,-.15),(.9,1.8,-.1)),((-.3,1.5,.2),(-.55,1.9,.35)),((-.3,1.5,.2),(-.15,1.9,-.05)),((0,.3,0),(-.55,.85,-.25)),((-.55,.85,-.25),(-.95,1.25,-.3))]
    for a,b in br:k.beam(a,b,.07,'rojo')
    for p in((.9,1.8,-.1),(-.55,1.9,.35),(-.15,1.9,-.05),(-.95,1.25,-.3)):k.ball(.1,.1,.1,p[0],p[1]-.03,p[2],'rojo',5)
    k.col(-.5,0,-.4,.5,.5,.4)
    return k
@piece
def calavera_pez():  # cráneo gigante de pez, mojón del mapa; el hocico mira a +z
    k=K()
    k.poly([(0,[(-1.5,-1.0),(-.8,-1.8),(.8,-1.8),(1.5,-1.0),(1.4,.9),(.8,1.5),(-.8,1.5),(-1.4,.9)]),
            (1.0,[(-1.7,-1.1),(-.9,-2.0),(.9,-2.0),(1.7,-1.1),(1.6,1.0),(.9,1.7),(-.9,1.7),(-1.6,1.0)]),
            (2.0,[(-1.5,-1.0),(-.8,-1.8),(.8,-1.8),(1.5,-1.0),(1.3,1.0),(.8,1.6),(-.8,1.6),(-1.3,1.0)]),
            (2.8,[(-.9,-.8),(-.5,-1.3),(.5,-1.3),(.9,-.8),(.8,.6),(.5,1.0),(-.5,1.0),(-.8,.6)])],'hueso')
    k.poly([(.9,[(-1.0,1.2),(1.0,1.2),(.9,3.5),(-.9,3.5)]),(1.6,[(-1.1,1.0),(1.1,1.0),(.8,3.3),(-.8,3.3)]),(2.0,[(-.9,1.0),(.9,1.0),(.6,3.0),(-.6,3.0)])],'hueso')
    k.poly([(0,[(-1.0,.3),(1.0,.3),(.8,3.2),(-.8,3.2)]),(.55,[(-1.1,.2),(1.1,.2),(.9,3.35),(-.9,3.35)])],'gris2')
    for sx in(-1,1):
        k.ball(.34,.5,.55,sx*1.4,1.75,.8,'negro',8);k.rbox(.5,.16,1.3,sx*1.35,2.35,.8,roll=sx*-18,col='gris2')     # cuenca vacía y ceja
    for i in range(6):k.cone(.1,.01,.4,-.7+i*.28,.55,3.15,'hueso',5)
    for i in range(4):                                                    # columna sobre un arco de costillas
        z=-2.7-i*.75;k.box(.5,.5,.55,0,2.0,z,'hueso') if False else k.box(.55,.45,.5,0,2.05,z,'hueso')
        k.tube([(-1.7,0,z),(-2.0,.9,z),(-1.35,1.85,z),(0,2.15,z),(1.35,1.85,z),(2.0,.9,z),(1.7,0,z)],.1,'hueso')
    for i in range(3):k.box(.24,.3,.4,0,2.1,-2.9-i*.75,'gris2')
    k.col(-1.8,0,-2.1,1.8,2.9,3.5);k.col(-2.1,0,-5.1,2.1,2.4,-2.2)
    return k
META={'muelle_roto':{'desc':'cubierta rota'},'plancha':{'desc':'puente de tablones rompible','rompible':1},'mastil':{'desc':'punto de gancho en la punta'}}
if __name__=='__main__':kitlib.run(P,META,'puerto',sys.argv[1:],glow=C['brasa'])
