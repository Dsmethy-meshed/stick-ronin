# Stick Ronin · kit de la Fragua Volcánica (mapa 4, 2.ª campaña) hecho con sculta. Mismo método que el de la ciudad y el puerto (kitlib.py).
# Uso: SCULTA="node .../sculta.mjs" python kit_gen.py [pieza...]  -> models/fragua/<pieza>.glb y models/fragua/kit.json
# Coordenadas del JUEGO: x derecha, y arriba, z delante. Origen: centro de la base (y=0 es el suelo).
# El color `lava` es EL brillo del kit (escoria, bocas de horno, grietas): un único color exacto que el juego vuelve emisivo (glow en kit.json).
import os,sys,math,random
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
import kitlib
from kitlib import K,C,f
C.update(carbon=(.17,.16,.18),lava=(1.0,.34,.07),costra=(.4,.1,.08),ladrillo=(.34,.29,.27),cuero=(.32,.22,.16),hollin=(.13,.12,.13))
P={};META={}
def piece(fn):P[fn.__name__]=fn;return fn
PI=math.pi;S3=math.sqrt(3)
def hexpos(i,j,R):return (1.5*R*i,S3*R*(j+i/2.))
def cluster(k,items,col='basalto',col2='basalto2',R=.52):
    """columnas hexagonales: items=[(x,z,alto,radio)]; cada una con un chaflán gris más claro en la punta"""
    for n,(x,z,h,r) in enumerate(items):
        k.hexc(r,h-.1,x,0,z,col if n%2 else col2);k.hexc(r,.1,x,h-.1,z,col2 if n%2 else col,r1=r*.78)
# ---------- basalto ----------
def basalto_k(hs,seed,rad=.52):
    k=K();r=random.Random(seed);L=[]
    for n,(i,j) in enumerate(((0,0),(1,0),(1,-1),(0,-1),(-1,0),(-1,1),(0,1))):
        x,z=hexpos(i,j,rad*1.02);L.append((x,z,hs[n%len(hs)]*r.uniform(.85,1.1),rad*.98))
    cluster(k,L);return k,L
@piece
def basalto_bajo():  # racimo de columnas de 0,8 a 1,3 m
    k,L=basalto_k((1.2,.9,1.1,.8,1.3,.95,1.05),1);k.col(-1.4,0,-1.4,1.4,.85,1.4,st=1);return k
@piece
def basalto_medio():  # racimo de columnas de 2 a 3 m
    k,L=basalto_k((2.6,2.0,2.3,3.0,2.2,2.8,2.4),2);k.col(-1.45,0,-1.45,1.45,2.0,1.45);return k
@piece
def basalto_alto():  # racimo de columnas de 3,8 a 5,6 m
    k,L=basalto_k((5.2,4.1,4.6,5.6,3.9,4.8,4.3),3,.6);k.col(-1.6,0,-1.6,1.6,3.8,1.6);return k
@piece
def terraza_basalto():  # bloque andable de 4 x 4 x 2,4 hecho de columnas con la cima plana; borde astillado
    k=K();R=.5;r=random.Random(4)
    for i in range(-3,4):
        for j in range(-4,4):
            x,z=hexpos(i,j,R)
            if abs(x)>1.95 or abs(z)>1.9:continue
            edge=abs(x)>1.4 or abs(z)>1.4;h=2.4-(r.choice((.0,.0,.35,.7)) if edge else 0)
            k.hexc(R*.96,h-.08,x,0,z,'basalto' if (i+j)%2 else 'basalto2');k.hexc(R*.96,.08,x,h-.08,z,'basalto2' if (i+j)%2 else 'ceniza',r1=R*.84)
    k.col(-1.4,0,-1.4,1.4,2.4,1.4,st=1);return k
# ---------- canales de escoria ----------
def wallseg(k,x,z0,z1,h,seed,axis='z',t=.6):
    """tramo de muro de canal con piezas de distinta altura; axis z: a lo largo de z en x; axis x: a lo largo de x en z"""
    r=random.Random(seed);n=max(1,int(round(abs(z1-z0)/1.0)));w=abs(z1-z0)/n
    for i in range(n):
        hh=h+r.uniform(-.1,.15);c=z0+w*(i+.5)
        if axis=='z':k.box(t,hh,w-.04,x,0,c,'basalto' if i%2 else 'basalto2')
        else:k.box(w-.04,hh,t,c,0,x,'basalto' if i%2 else 'basalto2')
def slag(k,x0,x1,z0,z1,seed):
    k.box(x1-x0,.2,z1-z0,(x0+x1)/2,0,(z0+z1)/2,'hollin');k.box(x1-x0-.1,.12,z1-z0-.1,(x0+x1)/2,.2,(z0+z1)/2,'lava')
    r=random.Random(seed)
    for _ in range(int((x1-x0)*(z1-z0)/1.6)):                    # costras oscuras flotando sobre la escoria
        w,d=r.uniform(.3,.6),r.uniform(.3,.6);x=r.uniform(x0+w/2+.05,x1-w/2-.05);z=r.uniform(z0+d/2+.05,z1-d/2-.05);k.box(w,.05,d,x,.31,z,'costra')
@piece
def canal_escoria():  # canal recto de 3 x 6: escoria incandescente entre dos muros de basalto
    k=K();slag(k,-.9,.9,-3,3,1);wallseg(k,-1.2,-3,3,.7,2);wallseg(k,1.2,-3,3,.7,3)
    k.col(-1.5,0,-3,-.9,.75,3);k.col(.9,0,-3,1.5,.75,3);k.zone('escoria',-.9,.2,-3,.9,.32,3);return k
@piece
def canal_escoria_esquina():  # codo en L: brazo a lo largo de z (x<0) y brazo a lo largo de x (z<0); 6 x 6 sin el cuarto +x +z
    k=K();slag(k,-2.4,-.6,-2.4,3,5);slag(k,-.6,3,-2.4,-.6,6)
    wallseg(k,-2.7,-3,3,.7,7);wallseg(k,-.3,0,3,.7,8)                      # a lo largo de z: oeste y este del brazo A
    wallseg(k,-2.7,-2.4,3,.7,10,'x');wallseg(k,-.3,0,3,.7,11,'x')          # a lo largo de x: sur y norte del brazo B
    k.box(.6,.75,.6,-.3,0,-.3,'basalto2')
    k.col(-3,0,-3,-2.4,.75,3);k.col(-.6,0,0,0,.75,3);k.col(-2.4,0,-3,3,.75,-2.4);k.col(0,0,-.6,3,.75,0)
    k.zone('escoria',-2.4,.2,-2.4,-.6,.32,3);k.zone('escoria',-.6,.2,-2.4,3,.32,-.6);return k
# ---------- hierro, fuego y forja ----------
@piece
def puente_hierro():  # puente de hierro de 2,4 x 7 sobre un canal: cubierta a 1 m con celosía lateral
    k=K()
    for z in(-3.2,3.2):k.box(2.8,.8,1.3,0,0,z,'basalto2');k.box(2.9,.2,1.4,0,.8,z,'basalto')                   # estribos
    k.box(2.4,.14,5.3,0,.86,0,'hierro')                                                                         # cubierta
    for i in range(10):k.box(2.2,.03,.28,0,1.0,-2.4+i*.53,'gris')
    for x in(-1.1,1.1):
        k.box(.16,.3,5.4,x,.58,0,'hierro')                                                                      # viga bajo la cubierta
        k.box(.12,.12,6.4,x,1.9,0,'hierro')                                                                     # cordón superior
        for z in(-3.1,-1.55,0,1.55,3.1):k.box(.12,.9,.12,x,1.0,z,'hierro')                                      # montantes
        for z in(-2.3,-.8,.8,2.3):k.beam((x,1.0,z-.77),(x,1.9,z),.045,'hierro');k.beam((x,1.9,z),(x,1.0,z+.77),.045,'hierro')   # diagonales
    for z in(-1.5,1.5):k.box(2.2,.1,.1,0,1.9,z,'hierro')
    for z in(-3.1,3.1):
        for x in(-1.1,1.1):k.lantern(x,2.2,z,'lava',.13) if False else k.ball(.13,.16,.13,x,2.08,z,'lava',6)
    k.col(-1.4,0,-3.85,1.4,1.0,-2.55,st=1);k.col(-1.4,0,2.55,1.4,1.0,3.85,st=1);k.col(-1.2,.82,-2.55,1.2,1.0,2.55,st=1)
    return k
@piece
def yunque():  # yunque ancestral de 1,7 m sobre tocón de basalto, con un lingote al rojo
    k=K();k.hexc(.55,.5,0,0,0,'basalto2');k.hexc(.5,.1,0,.5,0,'ceniza')
    k.box(.8,.2,.6,0,.6,0,'hierro');k.box(.5,.32,.42,0,.8,0,'hierro')
    k.box(1.2,.22,.6,0,1.12,0,'gris');k.prism([(.6,-.2),(1.1,-.12),(1.1,.12),(.6,.2)],1.12,1.34,'gris')   # cuerno
    k.box(.3,.2,.5,-.7,1.2,0,'hierro')
    k.box(.5,.06,.14,.05,1.34,.06,'lava');k.box(.3,.06,.1,.5,1.34,-.1,'lava')
    k.col(-.6,0,-.6,.6,1.34,.6) if False else None
    k.col(-.6,0,-.55,1.15,1.34,.55);return k
@piece
def horno():  # horno grande de 5,5 m: cuerpo de basalto que se estrecha, boca incandescente y chimenea
    k=K();k.box(4.8,.4,4.8,0,0,0,'basalto2');k.loft([(.4,-2.2,2.2,-2.2,2.2),(3.4,-1.7,1.7,-1.7,1.7)],'basalto')
    k.box(3.8,.25,3.8,0,3.4,0,'basalto2');k.box(2.4,1.4,2.4,0,3.65,0,'basalto');k.box(1.6,1.4,1.6,0,5.05,0,'basalto2');k.box(1.9,.2,1.9,0,6.45,0,'hierro')
    # boca: arco oscuro con la escoria dentro
    k.box(2.2,1.7,.12,0,.45,2.0,'negro');k.box(1.7,.7,.14,0,.5,2.06,'lava');k.box(1.4,.6,.14,0,1.2,2.06,'costra');k.box(.8,.4,.14,0,1.8,2.06,'lava')
    k.box(2.6,.22,.4,0,2.15,2.0,'hierro');k.box(.22,1.9,.4,-1.3,.4,2.0,'hierro');k.box(.22,1.9,.4,1.3,.4,2.0,'hierro')
    k.box(3.0,.5,1.0,0,.4,2.7,'basalto2')                                                                       # umbral de carga
    for y in(1.3,2.7):k.box(3.9-y*.28,.14,3.9-y*.28,0,y,0,'hierro') if False else None
    for y in(1.1,2.5):
        w=4.4-(y-.4)/3.0*1.0+.18
        for sx in(-1,1):k.box(.14,.22,w,sx*(w/2-.02),y,0,'hierro')
        for sz in(-1,1):k.box(w,.22,.14,0,y,sz*(w/2-.02),'hierro')
    for sx in(-1,1):k.box(.7,2.7,.7,sx*1.95,.4,1.95,'basalto2');k.box(.8,.16,.8,sx*1.95,3.1,1.95,'hierro')     # contrafuertes frontales
    k.loft([(2.4,-1.5,1.5,1.7,2.4),(2.95,-1.0,1.0,1.4,1.8)],'hierro')                                          # campana sobre la boca
    k.box(1.0,.1,1.0,0,6.65,0,'lava')                                                                          # borde de la chimenea al rojo
    k.box(.8,.5,.15,0,4.3,1.25,'negro');k.box(.45,.28,.16,0,4.4,1.26,'lava')                                   # tronera alta
    for sx in(-1,1):k.part(f'cyl(.35,.2,segs=8,axis=x) | align(x,center,{f(sx*2.0)}) | align(y,center,-.4) | align(z,min,1.3)','hierro')   # toberas laterales
    k.col(-2.4,0,-2.4,2.4,3.4,2.4);k.col(-1.2,3.4,-1.2,1.2,6.4,1.2);k.col(-1.5,0,2.2,1.5,.9,3.2,st=1)
    return k
@piece
def fuelle():  # fuelle de fragua de 1,8 x 1,3
    k=K();k.box(.2,.7,.2,-.5,0,-.35,'madera3');k.box(.2,.7,.2,-.5,0,.35,'madera3');k.box(.2,.7,.2,.4,0,-.35,'madera3');k.box(.2,.7,.2,.4,0,.35,'madera3')
    k.box(1.4,.12,1.0,0,.7,0,'tabla2')
    for i in range(5):k.box(1.2-i*.07,.1,.9-i*.07,0,.82+i*.11,0,'cuero' if i%2 else 'madera3')
    k.box(.9,.1,.7,0,1.39,0,'tabla')
    k.beam((0,1.45,0),(-.9,1.2,0),.06,'madera');k.beam((-.9,1.2,0),(-.95,.8,0),.05,'madera');k.box(.2,.12,.2,-.95,.76,0,'madera')   # palanca
    k.beam((.7,.95,0),(1.35,.55,0),.12,'hierro');k.beam((1.35,.55,0),(1.8,.45,0),.09,'hierro')                                 # tobera
    k.col(-.75,0,-.55,.75,1.45,.55);return k
@piece
def chimenea():  # chimenea de ladrillo de 7,8 m que se estrecha, con aros de hierro y borde ardiendo
    k=K();k.box(2.2,.5,2.2,0,0,0,'basalto2')
    k.loft([(.5,-.9,.9,-.9,.9),(7.0,-.5,.5,-.5,.5)],'ladrillo');k.box(1.3,.35,1.3,0,7.0,0,'basalto2');k.box(1.0,.1,1.0,0,7.35,0,'lava')
    for y,w in((1.4,1.8),(3.2,1.55),(5.0,1.25)):k.box(w,.16,w,0,y,0,'hierro')
    for y in(2.2,4.1,5.9):k.box(.3,.5,.06,0,y,(.84-y*.06),'hollin') if False else None
    k.col(-1.0,0,-1.0,1.0,.5,1.0);k.col(-.6,.5,-.6,.6,7.4,.6);return k
@piece
def cadena():  # cadena colgante de 4 m con gancho (cuelga: no toca el suelo)
    k=K();k.hang=True;k.box(.5,.2,.5,0,4.6,0,'hierro');k.box(.2,.4,.2,0,4.2,0,'hierro')
    for i in range(12):
        y=4.1-i*.3
        k.box(.18,.32,.08,0,y,0,'hierro') if i%2 else k.box(.08,.32,.18,0,y,0,'hierro')
        k.box(.04,.14,.04,0,y+.09,0,'gris') if False else None
    k.beam((0,.55,0),(0,.3,.25),.07,'hierro');k.beam((0,.3,.25),(0,.5,.55),.07,'hierro');k.box(.12,.12,.12,0,.62,0,'hierro')
    k.hk(0,.6,.2);return k
@piece
def grua():  # grúa de forja de 6,6 m con brazo, polea y gancho; la polea es punto de gancho
    k=K();k.box(2.2,.4,2.2,0,0,0,'basalto2');k.hexc(.45,5.6,-.0,.4,0,'hierro')
    k.box(1.0,.3,1.0,0,.4,0,'basalto');k.cyl(.55,.15,0,5.95,0,'hierro',8)
    k.beam((0,5.9,0),(3.6,5.6,0),.12,'hierro');k.beam((0,5.0,0),(3.0,5.55,0),.08,'hierro')                       # brazo y tirante
    k.beam((.2,5.9,0),(.2,5.0,0),.07,'hierro');k.beam((1.4,5.75,0),(1.4,5.3,0),.06,'hierro');k.beam((2.6,5.65,0),(2.6,5.4,0),.06,'hierro')
    k.cyl(.3,.14,3.6,5.5,0,'hierro',8);k.cyl(.14,.2,3.6,5.45,0,'gris',6)
    for i in range(8):k.box(.14,.3,.07,3.6,5.2-i*.28,0,'hierro') if i%2 else k.box(.07,.3,.14,3.6,5.2-i*.28,0,'hierro')   # cadena
    k.beam((3.6,3.0,0),(3.6,2.7,.3),.07,'hierro');k.beam((3.6,2.7,.3),(3.6,2.95,.6),.07,'hierro');k.box(.5,.4,.5,3.6,3.0,0,'basalto2')
    k.hk(3.6,5.6,0)
    k.col(-1.1,0,-1.1,1.1,.4,1.1);k.col(-.3,.4,-.3,.3,6.0,.3);k.col(-.1,5.5,-.2,3.9,6.05,.2,hook=1)
    return k
@piece
def pila_lingotes():  # pila de lingotes de hierro; los de arriba aún al rojo
    k=K();k.box(2.6,.15,1.5,0,0,0,'madera3')
    rows=((.15,5,'hierro'),(.4,4,'gris'),(.65,3,'hierro'),(.9,2,'gris'))
    for y,n,c in rows:
        for i in range(n):
            x=(i-(n-1)/2)*.5;k.box(.46,.24,.7,x,y,-.4 if False else 0,c);k.box(.34,.04,.56,x,y+.24,0,'ceniza')
    k.box(.46,.22,.7,-.25,1.15,0,'lava');k.box(.46,.22,.7,.25,1.15,0,'lava')
    for i in range(3):k.box(.46,.24,.7,(i-1)*.52,.15,.78,'hierro');k.box(.34,.04,.56,(i-1)*.52,.39,.78,'ceniza')
    k.col(-1.3,0,-.5,1.3,.9,1.15);return k
@piece
def pila_carbon():  # montón de carbón con brasas y una pala
    k=K();r=random.Random(8)
    for n,(x,z,a,b) in enumerate(((0,0,1.0,.75),(.7,.3,.7,.5),(-.7,.25,.75,.5),(.1,.7,.6,.4),(-.25,-.6,.7,.45),(.65,-.5,.55,.4))):
        k.ball(a,b*.8,a*.9,x,b*.8,z,'carbon' if n%2==0 else 'hollin',6)
    for i in range(4):k.ball(.14,.1,.12,(-.9,-.3,.4,1.0)[i],.1,(.9,.9,.95,-.1)[i],'gris' if i%2 else 'carbon',5)
    for x,y,z in((.1,1.0,.1),(.55,.78,.5),(-.55,.7,.3)):k.box(.12,.07,.1,x,y,z,'lava')
    k.beam((1.1,.15,.9),(1.9,.2,1.3),.05,'madera');k.box(.4,.06,.4,.9,.1,.7,'hierro')
    k.col(-1.2,0,-.9,1.2,1.1,.95);return k
@piece
def mena_volcanica():  # roca de basalto agrietada con vetas de lava pegadas a la superficie, 1,5 m
    k=K();r=random.Random(12);secs=[];prof=((0,.9),(.5,1.0),(1.0,.88),(1.45,.4))
    for i,(y,R) in enumerate(prof):
        secs.append((y,[(math.cos(a)*R*r.uniform(.85,1.1),math.sin(a)*R*r.uniform(.85,1.1)) for a in[j*2*PI/7+i*.5 for j in range(7)]]))
    k.poly(secs,'basalto')
    def Rr(y):
        for (y0,r0),(y1,r1) in zip(prof,prof[1:]):
            if y<=y1:return r0+(r1-r0)*(y-y0)/(y1-y0)
        return prof[-1][1]
    for th,y,w,h in((20,.35,.09,.4),(75,.62,.5,.08),(130,.3,.09,.36),(190,.45,.08,.4),(250,.5,.45,.08),(300,.4,.08,.4),(345,.3,.09,.34),(100,.85,.07,.3),(215,.2,.4,.08)):
        t=math.radians(th);rad=Rr(y)*.9;x,z=math.cos(t)*rad,math.sin(t)*rad
        k.rbox(w,h,.1,x,y+h/2,z,yaw=math.degrees(math.atan2(x,z)),col='lava')
    k.col(-.9,0,-.9,.9,1.45,.9);return k
@piece
def martillo_gigante():  # martillo gigante clavado entre piedras: mojón de la fragua, 6,6 m
    k=K();rr=random.Random(3)
    for (x,z,R,h) in((0,0,1.1,.7),(.9,.5,.6,.5),(-.8,.3,.65,.55),(.2,-.8,.6,.5)):
        s=[]
        for i,(y,Rk) in enumerate(((0,1.0),(.55,.95),(1.0,.45))):s.append((y*h,[(x+math.cos(a)*R*Rk*rr.uniform(.85,1.15),z+math.sin(a)*R*Rk*rr.uniform(.85,1.15)) for a in[j*2*PI/6+i*.4 for j in range(6)]]))
        k.poly(s,'basalto' if x<.5 else 'basalto2')
    k.beam((0,.3,0),(.45,5.4,0),.19,'madera3')
    for y in(1.2,2.6,4.0):k.box(.46,.14,.46,.45*y/5.4,y,0,'hierro')
    k.rbox(2.9,1.15,1.15,.5,5.8,0,roll=-5,col='hierro');k.rbox(.35,1.28,1.28,-.95,5.8,0,roll=-5,col='gris');k.rbox(.35,1.28,1.28,1.95,5.8,0,roll=-5,col='gris')
    k.rbox(2.2,.16,1.2,.5,6.45,0,roll=-5,col='lava');k.rbox(2.2,.12,1.2,.5,5.15,0,roll=-5,col='lava')
    k.rbox(.4,.4,.4,.5,6.65,0,roll=-5,col='hierro')
    k.hk(.5,6.4,0)
    k.col(-.3,.5,-.3,.6,5.2,.3);k.col(-1.1,5.2,-.65,2.1,6.45,.65,hook=1);k.col(-1.4,0,-1.4,1.4,.75,1.1);return k
@piece
def torre_forja():  # torre de la forja de ~10 m: cuerpo de basalto, ventanales incandescentes, balcón y brasero
    k=K();k.box(5.2,.5,5.2,0,0,0,'basalto2');k.box(4.4,3.4,4.4,0,.5,0,'basalto')
    for sx in(-1,1):
        for sz in(-1,1):k.box(.5,3.5,.5,sx*2.1,.5,sz*2.1,'basalto2')
    for sz in(-1,1):
        for sx in(-1,1):k.box(.9,1.5,.1,sx*1.0,1.5,sz*2.22,'negro');k.box(.6,1.1,.1,sx*1.0,1.6,sz*2.26,'lava')
    k.box(2.0,2.0,.1,0,.5,2.22,'negro');k.box(1.6,.1,.2,0,2.55,2.28,'hierro')
    k.box(4.8,.3,4.8,0,3.9,0,'hierro');k.box(3.6,3.0,3.6,0,4.2,0,'basalto2')
    for y in(5.0,6.4):k.box(3.8,.15,3.8,0,y,0,'hierro')
    for sx in(-1,1):k.box(.1,1.0,.9,sx*1.85,4.9,0,'negro');k.box(.1,.7,.6,sx*1.9,5.05,0,'lava')
    for sz in(-1,1):k.box(.9,1.0,.1,0,4.9,sz*1.85,'negro');k.box(.6,.7,.1,0,5.05,sz*1.9,'lava')
    k.box(4.4,.25,4.4,0,7.2,0,'hierro')
    for sx in(-1,1):
        k.railing(-2.1,2.1,sx*2.1,7.45,.8,6);k.railz(-2.1,2.1,sx*2.1,7.45,.8)
    k.box(2.4,1.8,2.4,0,7.45,0,'basalto');k.box(2.8,.2,2.8,0,9.25,0,'hierro')
    k.box(1.2,.8,1.2,0,9.45,0,'basalto2');k.box(.9,.2,.9,0,10.25,0,'lava');k.box(1.3,.12,1.3,0,10.2,0,'hierro')
    for sz in(-1,1):k.box(.7,2.4,.05,sz*0,3.8,sz*2.26 if False else 2.26,'rojo') if False else None
    k.box(.7,2.6,.05,-1.55,1.0,2.26,'rojo');k.box(.7,2.6,.05,1.55,1.0,2.26,'rojo')                              # estandartes
    k.col(-2.6,0,-2.6,2.6,3.9,2.6);k.col(-1.8,3.9,-1.8,1.8,7.2,1.8);k.col(-1.2,7.2,-1.2,1.2,9.25,1.2);return k
@piece
def muro_basalto():  # muro de columnas de basalto de 4 x 3,2 con la cima desigual
    k=K();r=random.Random(6);R=.5
    for row,zz in((0,.28),(1,-.28)):
        for i in range(5):
            x=-1.95+i*.98+(.49 if row else 0)
            if abs(x)>2.05:continue
            h=3.2-r.choice((0,.2,.45,.7))*(1 if (i+row)%2 else .4)
            k.hexc(R*.97,h-.1,x,0,zz,'basalto' if (i+row)%2 else 'basalto2');k.hexc(R*.97,.1,x,h-.1,zz,'basalto2' if (i+row)%2 else 'ceniza',r1=R*.75)
    k.col(-2.1,0,-.8,2.1,2.8,.8);return k
@piece
def puerta_oni():  # puerta de basalto con máscara de oni sobre el dintel: 6,6 x 6,6 x 1,4
    k=K()
    for sx in(-1,1):
        k.box(1.5,.35,1.4,sx*2.4,0,0,'basalto2');k.hexc(.62,4.0,sx*2.4,.35,0,'basalto');k.hexc(.7,.25,sx*2.4,4.35,0,'ceniza')
    k.box(6.6,.6,1.2,0,4.6,0,'basalto2');k.box(7.0,.22,1.4,0,5.2,0,'rojo')
    # máscara: cara de hueso grande sobre el dintel, ojos de lava, cuernos gruesos y colmillos
    k.box(2.6,2.0,.5,0,5.2,.45,'hueso');k.box(2.9,.2,.6,0,7.2,.45,'hueso');k.box(3.1,.16,.7,0,5.12,.45,'gris2')
    for sx in(-1,1):
        k.box(.7,.3,.12,sx*.7,6.2,.74,'lava');k.rbox(.95,.16,.14,sx*.7,6.55,.74,roll=sx*-20,col='negro')
        k.beam((sx*1.0,7.3,.45),(sx*1.5,8.0,.45),.24,'hueso');k.beam((sx*1.5,8.0,.45),(sx*1.8,8.8,.45),.16,'negro')
        k.part(f'cone(.012,.16,.7,segs=5) | align(x,center,{f(sx*.55)}) | align(y,center,-.82) | align(z,min,5.15)','hueso')
    k.box(.5,.5,.14,0,5.85,.76,'negro');k.box(1.6,.3,.14,0,5.35,.76,'negro')
    k.col(-3.15,0,-.7,-1.65,4.4,.7);k.col(1.65,0,-.7,3.15,4.4,.7);k.col(-3.3,4.3,-.6,3.3,5.3,.6);return k
@piece
def craneo_oni():  # cráneo de oni gigante de 2,3 m sobre un montón de piedras; ojos con brasa
    k=K();rr=random.Random(9)
    for (x,z,R,h) in((0,0,1.15,.5),(.8,.6,.55,.4),(-.8,.5,.55,.35)):
        s=[]
        for i,(y,Rk) in enumerate(((0,1.0),(.6,.9),(1.0,.5))):s.append((y*h,[(x+math.cos(a)*R*Rk*rr.uniform(.85,1.15),z+math.sin(a)*R*Rk*rr.uniform(.85,1.15)) for a in[j*2*PI/6+i*.4 for j in range(6)]]))
        k.poly(s,'basalto2')
    k.ball(1.0,.95,1.1,0,1.45,0,'hueso',8);k.box(1.3,.45,1.0,0,.55,.35,'hueso');k.box(1.1,.25,.8,0,.45,.35,'gris2')
    for sx in(-1,1):
        k.ball(.3,.34,.2,sx*.45,1.5,.85,'negro',6);k.ball(.14,.14,.1,sx*.45,1.46,.95,'lava',6)
        k.beam((sx*.6,2.15,.1),(sx*1.2,2.55,.1),.24,'hueso');k.beam((sx*1.2,2.55,.1),(sx*1.75,3.1,.1),.17,'hueso');k.beam((sx*1.75,3.1,.1),(sx*1.95,3.8,.1),.1,'negro')
    k.box(.24,.32,.1,0,1.2,1.0,'negro')
    for i in range(6):k.part(f'cone(.012,.09,.34,segs=5) | align(x,center,{f(-.5+i*.2)}) | align(y,center,-.95) | align(z,min,.75)','hueso')
    k.col(-1.2,0,-1.2,1.2,2.3,1.2);return k
META={'canal_escoria':{'desc':'zona escoria incandescente'},'cadena':{'desc':'cuelga'}}
if __name__=='__main__':kitlib.run(P,META,'fragua',sys.argv[1:],glow=C['lava'])
