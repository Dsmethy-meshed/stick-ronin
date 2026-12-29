# Stick Ronin · piezas de las Islas de los cerezos (mapa 1, 27 dic 2026) hechas con sculta, a partir del concept de Daniel.
# Uso: python models/src/cerezos/kit_gen.py [pieza...]  -> .build/sculta/<pieza>.glb (no van al repositorio)
# Después: blender_kit.py (terreno, casas y árboles) y empaquetar.py, que lo junta todo en models/cerezos/cerezos.glb.
# Coordenadas del JUEGO: x derecha, y arriba, z delante. Origen: centro de la base (y=0 es el suelo). Las cajas de colisión NO van aquí:
# están en KIT de src/engine/cerezos.js (si cambias una medida, cámbiala en los dos sitios; lo vigila tests/unit/cerezos.test.js).
# El color `luz` es el papel encendido de los faroles: el juego lo dibuja sin sombra.
import os,sys,math,random
H=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,os.path.join(H,'..'))
import kitlib
from kitlib import K,C
C.update(madera=(.47,.31,.2),madera2=(.6,.42,.27),madera3=(.31,.2,.13),tabla=(.55,.39,.26),tabla2=(.64,.47,.32),cuerda=(.74,.62,.43),negro=(.17,.12,.1),
 piedra=(.62,.58,.53),piedra2=(.72,.68,.61),piedra3=(.48,.45,.43),rojo=(.74,.16,.12),laca=(.55,.1,.09),oro=(.85,.63,.25),papel=(.93,.87,.76),
 luz=(1.0,.83,.5),paja=(.74,.58,.33),paja2=(.62,.46,.25),tierra=(.38,.25,.17),verde=(.42,.55,.24),verde2=(.55,.66,.3),naranja=(.86,.5,.16),maiz=(.93,.75,.26),
 tela_r=(.76,.22,.17),tela_o=(.88,.64,.24),tela_a=(.24,.42,.58),tela_m=(.5,.3,.5),tela_v=(.33,.5,.36),teja=(.29,.29,.33),hierro=(.24,.24,.27),fruta=(.8,.3,.16))
P={}
def piece(fn):P[fn.__name__]=fn;return fn
PI=math.pi
# ---------------------------------------------------------------- puentes, muelles y escaleras
@piece
def puente_tramo():  # 1 m de puente de cuerda (a lo largo de z); la tapa de las tablas está en y=0
    k=K()
    for i,z in enumerate((-.34,0,.34)):k.box(2.4-.06*i,.08,.3,(i-1)*.03,-.08,z,('tabla','tabla2','tabla')[i])
    for s in(-1,1):
        k.box(.09,.09,1.0,s*.8,-.17,0,'cuerda');k.box(.06,.95,.06,s*1.2,-.1,0,'madera3')
        k.box(.055,.055,1.02,s*1.2,.82,0,'cuerda');k.box(.04,.04,1.02,s*1.2,.42,0,'cuerda')
    return k
@piece
def poste_puente():
    k=K();k.box(.28,1.4,.28,0,0,0,'madera');k.box(.34,.1,.34,0,1.4,0,'madera3');k.box(.33,.2,.33,0,.74,0,'cuerda');return k
@piece
def tablon():  # loseta de muelle de 2 x 2
    k=K()
    for i in range(4):k.box(2.0,.1,.46,0,-.1,-.75+i*.5,'tabla' if i%2 else 'tabla2')
    for x in(-.8,.8):k.box(.16,.2,2.0,x,-.3,0,'madera3')
    return k
@piece
def balcon():  # loseta de balcón de 2 x 2, con el canto grueso
    k=K()
    for i in range(4):k.box(2.0,.1,.47,0,-.1,-.75+i*.5,'tabla2' if i%2 else 'tabla')
    for s in(-1,1):k.box(2.0,.22,.14,0,-.32,s*.93,'madera');k.box(.14,.22,1.8,s*.93,-.32,0,'madera')
    return k
@piece
def pilote():  # pilote largo: cuelga 9 m desde y=0
    k=K();k.cyl(.15,9,0,-9,0,'madera',6);k.box(.44,.16,.44,0,-.2,0,'madera3');k.beam((0,-1.7,0),(.95,-.2,0),.06,'madera3');k.beam((0,-1.7,0),(0,-.2,.95),.06,'madera3');k.box(.36,.24,.36,0,-3.2,0,'cuerda');return k
@piece
def peldano_piedra():  # 2,4 x 0,5; la huella está en y=0
    k=K();k.box(2.4,.5,.5,0,-.5,0,'piedra');k.box(2.46,.09,.56,0,-.09,-.03,'piedra2');return k
@piece
def peldano_madera():
    k=K();k.box(2.34,.42,.4,0,-.5,.05,'madera3');k.box(2.5,.1,.58,0,-.1,-.03,'tabla2')
    for s in(-1,1):k.box(.12,.5,.5,s*1.2,-.52,0,'madera')
    return k
@piece
def tramo_escalera():  # escalera del árbol casa: 7 m hacia +z, sube 3; el lado de fuera es −x
    k=K();n=8;d=7/n
    for i in range(n):k.box(1.96,.11,d*.96,0,3*(i+1)/n-.11,-3.5+(i+.5)*d,'tabla2' if i%2 else 'tabla')
    for s in(-1,1):k.beam((s*.9,-.08,-3.5),(s*.9,2.75,3.5),.1,'madera')
    k.beam((-1.0,1.25,-3.4),(-1.0,3.95,3.4),.05,'madera2');k.beam((-1.0,.8,-3.4),(-1.0,3.5,3.4),.035,'madera2')
    for i in range(5):z=-3.2+i*1.6;y=3*(z+3.5)/7;k.box(.1,1.15,.1,-1.0,y+.15,z,'madera')
    return k
@piece
def escala():  # escalera de mano, apoyada
    k=K()
    for s in(-1,1):k.beam((s*.3,0,.0),(s*.3,3.1,-.35),.05,'madera2')
    for i in range(8):t=(i+.7)/8;k.box(.6,.06,.06,0,3.1*t,-.35*t,'madera')
    return k
@piece
def plancha():  # pasarela al barco, 1,8 x 2 (a lo largo de z)
    k=K();k.box(1.7,.09,2.0,0,-.09,0,'tabla2')
    for i in range(4):k.box(1.6,.05,.08,0,0,-.75+i*.5,'madera3')
    return k
@piece
def puente_arco():  # puentecito curvo a lo largo de x, 4,6 m
    k=K();Y=lambda x:.6*max(0,1-(x/2.45)**2)**.75;X=[-2.3+4.6*i/8 for i in range(9)]
    for i in range(8):
        a,b=X[i],X[i+1];ya,yb=Y(a),Y(b);k.rbox(.62,.1,1.96,(a+b)/2,(ya+yb)/2-.05,0,roll=-math.degrees(math.atan2(yb-ya,b-a)),col='tabla2' if i%2 else 'tabla')
        for s in(-1,1):k.beam((a,ya-.16,s*.86),(b,yb-.16,s*.86),.09,'madera');k.beam((a,ya+.7,s*.95),(b,yb+.7,s*.95),.055,'rojo')
    for i in(0,2,4,6,8):
        for s in(-1,1):k.box(.12,.82,.12,X[i],Y(X[i])-.1,s*.95,'laca')
    return k
@piece
def valla():  # valla rústica de 2 m
    k=K()
    for x in(-.9,0,.9):k.box(.12,.95,.12,x,0,0,'madera')
    k.beam((-1,.75,.02),(1,.8,.02),.045,'madera2');k.beam((-1,.42,-.02),(1,.38,-.02),.04,'madera2');return k
@piece
def baranda():  # barandilla de balcón de 2 m
    k=K();k.box(2.0,.09,.12,0,.9,0,'madera2');k.box(2.0,.06,.07,0,.48,0,'madera');k.box(2.0,.06,.07,0,.12,0,'madera')
    for x in(-.96,0,.96):k.box(.12,.98,.12,x,0,0,'madera')
    for x in(-.64,-.32,.32,.64):k.box(.05,.8,.05,x,.12,0,'madera2')
    return k
# ---------------------------------------------------------------- puerto volador
@piece
def grua():  # grúa de muelle: el brazo sale hacia +z
    k=K();k.box(.7,.18,.7,0,0,0,'madera3');k.box(.3,3.5,.3,0,.1,0,'madera');k.beam((0,3.2,-.6),(0,4.3,2.5),.12,'madera2');k.beam((0,2.0,.1),(0,3.75,1.0),.08,'madera')
    k.cyl(.2,.5,0,1.0,.3,'cuerda',6);k.beam((0,4.22,2.4),(0,1.9,2.4),.03,'cuerda');k.beam((0,4.2,2.3),(0,1.25,.3),.025,'cuerda')
    k.box(.5,.45,.5,0,1.42,2.4,'tabla2');k.box(.54,.07,.54,0,1.6,2.4,'cuerda');return k
@piece
def barco():  # barco volador de 12 m (proa hacia +x); la cubierta está en y=0
    k=K()
    def pl(L0,L1,w,n=9):  # contorno en planta: popa roma y proa afilada
        a=[];
        for i in range(n):t=i/(n-1);x=L0+(L1-L0)*t;v=w*(1-max(0,(t-.45)/.55)**2.2)*(1-.32*max(0,(.18-t)/.18));a.append((x,max(.05,v)))
        return [(x,z) for x,z in a]+[(x,-z) for x,z in a[::-1]]
    k.poly([(-2.3,pl(-3.6,3.0,.35)),(-1.7,pl(-4.6,4.3,1.15)),(-.8,pl(-5.2,5.5,1.75)),(-.06,pl(-5.5,6.1,1.95))],'madera')
    k.poly([(-1.28,pl(-4.98,5.05,1.56)),(-1.05,pl(-5.12,5.3,1.72))],'laca');k.poly([(-.06,pl(-5.35,5.8,1.82)),(0,pl(-5.35,5.8,1.82))],'tabla2')
    for i in range(6):k.box(9.4-abs(i-2.5)*.5,.02,.05,-.3,0,-1.25+i*.5,'madera3')
    O=pl(-5.5,6.1,1.95);n=len(O)//2
    for S in(O[:n],O[n:]):
        for i in range(n-1):
            (x0,z0),(x1,z1)=S[i],S[i+1];h0=.5+.75*max(0,(x0-2.5)/3.6)**1.5+.5*max(0,(-x0-3)/2.5);h1=.5+.75*max(0,(x1-2.5)/3.6)**1.5+.5*max(0,(-x1-3)/2.5)
            k.beam((x0,h0,z0),(x1,h1,z1),.075,'madera2');k.beam((x0,h0*.5,z0),(x1,h1*.5,z1),.045,'madera3')
            if i:k.box(.1,h0,.1,x0,0,z0,'madera')
    k.beam((-5.5,.95,-1.3),(-5.5,.95,1.3),.075,'madera2')
    k.box(2.1,.55,3.0,-4.15,0,0,'tabla');k.box(2.0,1.75,2.1,-1.9,0,0,'madera');k.box(2.02,.1,2.14,-1.9,.8,0,'madera3')
    for s in(-1,1):k.box(.5,.45,.03,-1.9,.98,s*1.06,'luz');k.box(.03,.5,.5,-1.9+s*1.01,.95,0,'luz')
    k.loft([(1.75,-3.2,-.6,-1.35,1.35),(1.85,-3.2,-.6,-1.35,1.35),(2.35,-2.7,-1.1,-.35,.35)],'paja2')
    k.box(1.4,.45,1.8,4.9,0,0,'tabla')
    for x,z,tx,tz in((1.2,.9,3.5,1.7),(2.6,-.9,.6,-1.9)):k.box(.24,3.0,.24,x,0,z,'madera3');k.beam((x-(tx-x)*.25,2.6,z),(tx,3.7,tz),.09,'madera');k.beam((tx,3.65,tz),(tx,2.4,tz),.025,'cuerda');k.beam((x,1.5,z),((x+tx)/2,3.1,(z+tz)/2),.06,'madera')
    k.box(.3,.4,.3,3.5,2.05,1.7,'luz');k.box(.36,.08,.36,3.5,2.45,1.7,'negro');k.box(.42,.36,.42,.6,2.05,-1.9,'tabla2')
    k.beam((5.8,1.2,0),(7.0,1.9,0),.07,'madera');k.box(.7,.5,.5,2.9,0,.55,'tabla2');k.cyl(.26,.6,3.6,0,-.6,'madera2',8)
    k.box(.5,.9,.1,-5.5,-1.2,0,'madera3');return k
# ---------------------------------------------------------------- molinos, torre y mirador
@piece
def rueda():  # rueda del molino: gira sobre el eje x, centro en el origen (la dibuja aparte el juego). El eje va de la caseta al apoyo de la otra orilla
    k=K();n=12;r=1.2;h=.58;c=lambda i,q:(math.cos(2*PI*i/n)*q,math.sin(2*PI*i/n)*q)
    for i in range(n):
        for s in(-1,1):  # dos aros por lado, con las duelas de dos tonos
            a,b=c(i,r-.1),c(i+1,r-.1);k.beam((s*h,*a),(s*h,*b),.065,('madera','madera2')[i%2])
            a,b=c(i,r*.62),c(i+1,r*.62)
            if i%2==0:b=c(i+2,r*.62);k.beam((s*h,*a),(s*h,*b),.04,'madera3')
        a,b=c(i,r*.6),c(i,r+.07);k.rbox(h*2-.1,math.hypot(b[0]-a[0],b[1]-a[1]),.05,0,(a[0]+b[0])/2,(a[1]+b[1])/2,pitch=-360*i/n,col=('tabla2','tabla')[i%2])  # pala
        if i%2==0:
            for s in(-1,1):k.beam((s*h,0,0),(s*h,*c(i,r-.06)),.05,'madera3')
    k.beam((-1.55,0,0),(1.55,0,0),.085,'madera3')
    for s in(-1,1):k.box(.12,.3,.3,s*h,-.15,0,'hierro')
    return k
@piece
def apoyo():  # caballete de la otra orilla, donde se apoya el eje del molino (a .74 m del suelo)
    k=K()
    for s in(-1,1):k.beam((0,-.05,s*.42),(0,.95,s*.13),.075,'madera')
    k.box(.24,.14,.5,0,.52,0,'madera3');k.box(.2,.24,.34,0,.64,0,'madera2');k.box(.3,.08,1.05,0,0,0,'piedra2');return k
@piece
def espantapajaros():  # con su sombrero de paja, los brazos abiertos y el kimono remendado
    k=K();k.beam((0,0,0),(0,1.62,0),.045,'madera3');k.beam((-.72,1.17,0),(.72,1.2,0),.04,'madera')
    k.box(.42,.62,.24,0,.62,0,'tela_a');k.box(.46,.1,.27,0,.8,0,'tela_o');k.rbox(.5,.2,.2,-.4,1.12,0,roll=-4,col='tela_a');k.rbox(.5,.2,.2,.4,1.13,0,roll=4,col='tela_a')
    k.rbox(.2,.18,.02,.1,1.08,-.13,roll=12,col='tela_o');k.box(.05,.05,.03,-.07,1.46,-.14,'negro');k.box(.05,.05,.03,.07,1.46,-.14,'negro')
    k.ball(.15,.16,.15,0,1.44,0,'papel',7);k.cone(.42,.03,.26,0,1.52,0,'paja',9)
    for s in(-1,1):
        for i in(-1,0,1):k.beam((s*.66,1.16,0),(s*(.86-.04*abs(i)),1.1+.05*i,.07*i),.018,'paja')
    for i in range(7):a=2*PI*i/7;k.beam((math.cos(a)*.12,.64,math.sin(a)*.07),(math.cos(a)*.2,.4,math.sin(a)*.13),.022,'paja2')
    return k
@piece
def torre():  # atalaya sobre caballete: plataforma a 6 m
    k=K()
    for sx in(-1,1):
        for sz in(-1,1):k.box(.24,8.2,.24,sx*1.08,0,sz*1.08,'madera')
    for y in(.4,2.3,4.2):
        for s in(-1,1):
            k.beam((-1.08,y,s*1.1),(1.08,y+1.6,s*1.1),.05,'madera3');k.beam((s*1.1,y,-1.08),(s*1.1,y+1.6,1.08),.05,'madera3')
            k.box(2.3,.12,.12,0,y+1.6,s*1.08,'madera2');k.box(.12,.12,2.3,s*1.08,y+1.6,0,'madera2')
    k.box(2.7,.22,2.7,0,5.82,0,'tabla2')
    for s in(-1,1):k.box(2.6,.09,.1,0,6.9,s*1.24,'madera2');k.box(.1,.09,2.6,s*1.24,6.9,0,'madera2');k.box(2.6,.06,.06,0,6.45,s*1.24,'madera');k.box(.06,.06,2.6,s*1.24,6.45,0,'madera')
    k.roof(3.4,3.4,8.1,1.35,col='paja2',ridge=.12);return k
@piece
def mirador():  # cenador del balcón alto
    k=K()
    for sx in(-1,1):
        for sz in(-1,1):k.box(.2,2.5,.2,sx*1.4,0,sz*1.4,'madera')
    for s in(-1,1):k.box(3.0,.16,.16,0,2.36,s*1.4,'madera3');k.box(.16,.16,3.0,s*1.4,2.36,0,'madera3')
    for s in(-1,1):k.box(2.7,.08,.3,0,.45,s*1.25,'tabla2')
    k.roof(4.2,4.2,2.45,1.7,col='paja',ridge=.1);k.box(.3,.42,.3,0,1.7,0,'luz');k.box(.36,.08,.36,0,2.12,0,'negro');return k
# ---------------------------------------------------------------- santuario
@piece
def torii():
    k=K()
    for s in(-1,1):k.cyl(.27,.34,s*1.7,0,0,'negro',8);k.cyl(.2,4.0,s*1.7,.2,0,'rojo',8);k.box(.2,.5,.2,s*1.7,4.0,0,'rojo')
    k.box(4.3,.26,.22,0,3.3,0,'rojo');k.box(.44,.62,.12,0,3.5,.1,'negro');k.box(.3,.46,.14,0,3.58,.1,'oro')
    k.box(4.4,.24,.3,0,4.12,0,'rojo')
    for s in(-1,1):k.beam((0,4.44,0),(s*2.75,4.66,0),.17,'negro')
    k.box(.5,.34,.36,0,4.28,0,'negro');return k
@piece
def toro():  # linterna de piedra
    k=K();k.cyl(.34,.2,0,0,0,'piedra3',6);k.cyl(.13,.62,0,.2,0,'piedra',6);k.cyl(.3,.13,0,.8,0,'piedra2',6);k.box(.34,.34,.34,0,.93,0,'luz')
    for sx in(-1,1):
        for sz in(-1,1):k.box(.08,.36,.08,sx*.16,.92,sz*.16,'piedra3')
    k.cone(.52,.12,.28,0,1.27,0,'piedra3',6);k.cone(.1,.02,.2,0,1.53,0,'piedra2',5);return k
@piece
def komainu():  # perro guardián sobre su peana (mira a +z)
    k=K();k.box(.74,.44,1.0,0,0,0,'piedra3');k.box(.66,.08,.92,0,.44,0,'piedra2');k.rbox(.4,.42,.62,0,.78,-.1,pitch=22,col='piedra');k.box(.36,.42,.2,0,.52,.24,'piedra')
    k.ball(.28,.27,.26,0,1.18,.2,'piedra2');k.box(.22,.16,.16,0,1.02,.44,'piedra');k.ball(.2,.24,.12,0,.96,-.42,'piedra2',6)
    for s in(-1,1):k.box(.1,.12,.08,s*.17,1.36,.16,'piedra3')
    return k
# ---------------------------------------------------------------- faroles y banderines
@piece
def farol_poste():
    k=K();k.box(.16,2.45,.16,0,0,0,'madera');k.box(.24,.12,.24,0,0,0,'piedra3');k.beam((-.1,2.36,0),(.62,2.42,0),.05,'madera3');k.beam((.05,2.0,0),(.35,2.38,0),.035,'madera3')
    k.box(.02,.12,.02,.5,2.26,0,'negro');k.box(.24,.06,.24,.5,2.2,0,'negro');k.cyl(.16,.34,.5,1.86,0,'luz',8);k.box(.2,.05,.2,.5,1.82,0,'negro');return k
@piece
def farolillo():  # cuelga de una rama: la cuerda sube 1 m desde y=0
    k=K();k.box(.03,1.1,.03,0,0,0,'cuerda');k.box(.26,.07,.26,0,-.06,0,'negro');k.cyl(.21,.5,0,-.56,0,'luz',8);k.box(.24,.06,.24,0,-.62,0,'negro');k.box(.05,.22,.05,0,-.84,0,'rojo');return k
@piece
def banderines():  # cuerda de telas entre dos postes, 6 m a lo largo de x
    k=K()
    for s in(-1,1):k.box(.12,2.9,.12,s*3,0,0,'madera')
    n=10;Y=lambda t:2.8-.55*4*t*(1-t);cl=('tela_r','papel','tela_o','tela_a','papel','tela_m')
    for i in range(n):
        a,b=i/n,(i+1)/n;k.beam((-3+6*a,Y(a),0),(-3+6*b,Y(b),0),.02,'cuerda')
        k.box(.34,.42,.02,-3+6*(a+.05),Y(a+.05)-.42,0,cl[i%6])
    return k
# ---------------------------------------------------------------- mercado y campo
def puesto(tela,cosas,seed):
    k=K();rr=random.Random(seed)
    for sx in(-1,1):k.box(.1,2.35,.1,sx*1.15,0,-.62,'madera');k.box(.1,1.95,.1,sx*1.15,0,.72,'madera')
    k.box(2.4,.72,.9,0,.08,0,'madera');k.box(2.52,.1,1.02,0,.8,0,'tabla2');k.box(2.42,.1,.04,0,.45,.46,'madera3')
    n=8
    for i in range(n):  # toldo a rayas, inclinado hacia delante
        k.rbox(2.7/n,.05,1.75,-1.35+2.7*(i+.5)/n,2.18,.16,pitch=-17,col=tela if i%2==0 else 'papel')
        k.box(2.7/n*.96,.2,.03,-1.35+2.7*(i+.5)/n,1.72+(.05 if i%2 else 0),1.0,tela if i%2==0 else 'papel')
    for i in range(6):
        x=-.95+i*.38;c=cosas[i%len(cosas)];k.box(.32,.1,.6,x,.9,.02,'madera2');k.box(.26,.12+rr.random()*.1,.5,x,.97,.02,c)
    k.box(.5,.4,.45,-1.55,0,-.3,'tabla2');k.box(.03,.7,.4,1.05,1.25,-.62,tela);return k
@piece
def puesto_a():return puesto('tela_r',('fruta','verde2','naranja'),1)
@piece
def puesto_b():return puesto('tela_o',('papel','tela_a','tela_r'),2)
@piece
def puesto_c():return puesto('tela_a',('piedra2','tela_o','fruta'),3)
@piece
def puesto_d():return puesto('tela_m',('verde','maiz','verde2'),4)
@piece
def tendedero():  # secadero de telas y mazorcas, 2,6 m
    k=K()
    for s in(-1,1):k.beam((s*1.25,0,-.25),(s*1.25,1.9,0),.05,'madera');k.beam((s*1.25,0,.25),(s*1.25,1.9,0),.05,'madera')
    k.box(2.8,.07,.07,0,1.86,0,'madera2')
    for i,(c,h) in enumerate((('tela_r',.85),('maiz',.6),('tela_o',.95),('tela_v',.8),('maiz',.55),('papel',.9))):k.box(.36,h,.04,-1.05+i*.42,1.84-h,0,c)
    return k
@piece
def barriles():
    k=K()
    for x,z,h in((-.38,-.12,.85),(.3,-.1,.8),(-.02,.36,.6)):k.cyl(.3,h,x,0,z,'madera2',8);k.cyl(.315,.07,x,h*.2,z,'hierro',8);k.cyl(.315,.07,x,h*.72,z,'hierro',8)
    return k
@piece
def cajas():
    k=K();k.box(.72,.6,.66,-.3,0,0,'tabla2');k.box(.76,.08,.7,-.3,.26,0,'madera');k.rbox(.5,.45,.5,.42,.225,.08,yaw=18,col='tabla');k.rbox(.46,.36,.46,-.26,.78,0,yaw=-12,col='tabla')
    k.box(.56,.12,.2,.42,.45,.08,'tela_o');return k
@piece
def tocon():  # tocón de cortar leña con el hacha y unos troncos
    k=K();k.cyl(.36,.48,0,0,0,'madera',8);k.cyl(.3,.03,0,.47,0,'tabla2',8);k.beam((.05,.5,0),(.5,.95,.1),.03,'madera2');k.box(.05,.16,.2,.03,.46,0,'hierro')
    for i,z in enumerate((-.5,-.68,-.59)):k.beam((-.35,.1+(i==2)*.16,z),(.35,.1+(i==2)*.16,z),.09,'madera2')
    return k
if __name__=='__main__':
    root=os.path.join(H,'.build','sculta');os.makedirs(root,exist_ok=True)
    from concurrent.futures import ThreadPoolExecutor
    names=sys.argv[1:] or list(P)
    with ThreadPoolExecutor(8) as T:R=list(T.map(lambda n:kitlib.build(n,P,root,root)[1],names))
    bad=[n for n,ok in zip(names,R) if not ok]
    for n in names:
        if n in bad:continue
        t,mn,mx,_=kitlib.measure(os.path.join(root,n+'.glb'));print('%-16s %5d tris'%(n,t),[round(v,2) for v in mn],[round(v,2) for v in mx])
    print('FALLAN',bad if bad else 'ninguna')
