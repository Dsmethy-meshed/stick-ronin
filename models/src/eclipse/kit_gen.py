# Stick Ronin · kit del Eclipse del santuario roto (mapa 4, 2.ª campaña) hecho con sculta. Mismo método que el de la ciudad, el puerto y la fragua (kitlib.py).
# Uso: SCULTA="node .../sculta.mjs" python kit_gen.py [pieza...]  -> models/eclipse/<pieza>.glb y models/eclipse/kit.json
# Coordenadas del JUEGO: x derecha, y arriba, z delante. Origen: centro de la base (y=0 es el suelo).
# El color `glow` es EL brillo del kit (ojos, grietas y sellos de la luna negra): un único rojo exacto que el juego vuelve emisivo (glow en kit.json).
import os,sys,math,random
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
import kitlib
from kitlib import K,C,f
C.update(luna=(.74,.72,.68),luna2=(.5,.49,.48),sombra=(.17,.16,.19),laca=(.55,.05,.12),glow=(1.0,.02,.12),cuerda2=(.8,.74,.6))
P={};META={}
def piece(fn):P[fn.__name__]=fn;return fn
PI=math.pi
def rock(k,r,rx,rz,h,seed,col='luna2',col2='luna',n=7):
    """roca de 4 secciones con el contorno irregular; la cima en col2"""
    rr=random.Random(seed);S=[]
    for i,(y,s) in enumerate(((0,1.0),(.38,1.08),(.75,.86),(1.0,.5))):
        S.append((h*y,[(math.cos(a)*rx*s*rr.uniform(.82,1.14),math.sin(a)*rz*s*rr.uniform(.82,1.14)) for a in[j*2*PI/n+i*.3 for j in range(n)]]))
    k.poly(S,col)
# ---------- torii ----------
@piece
def torii_roto():  # torii de laca roja: un pilar entero, otro partido y el dintel caído en diagonal
    k=K()
    for x in(-2.3,2.3):k.box(.95,.32,.95,x,0,0,'luna2')
    k.cyl(.34,5.2,-2.3,.32,0,'rojo',8);k.box(.8,.3,.8,-2.3,2.0,0,'negro');k.box(.8,.2,.8,-2.3,4.6,0,'negro')
    k.cyl(.34,1.7,2.3,.32,0,'rojo',8);k.cone(.34,.1,.45,2.3,2.0,0,'laca',5)
    k.rbox(.66,.66,2.6,3.15,.34,-.7,yaw=-28,col='laca')
    k.beam((-2.6,5.45,0),(1.6,.75,1.3),.3,'negro');k.beam((-2.4,5.0,.05),(1.4,.55,1.3),.12,'rojo')
    k.box(2.0,.26,.24,-1.3,3.9,0,'negro')
    k.box(.1,.5,.02,-2.3,3.2,.36,'glow')
    k.col(-2.65,0,-.5,-1.95,5.5,.5);k.col(1.95,0,-.5,2.65,2.1,.5);return k
@piece
def torii_caido():  # torii tumbado entero: dos pilares y el dintel en el suelo
    k=K()
    k.rbox(.68,.68,4.4,-1.6,.34,0,yaw=0,col='rojo');k.rbox(.68,.68,4.4,1.6,.34,.2,yaw=6,col='rojo')
    k.rbox(.6,.6,5.6,0,.9,-2.0,yaw=90,col='negro')
    k.box(.1,.5,.02,-1.6,.4,.37,'glow')
    k.col(-2.0,0,-2.3,2.0,.7,2.5,st=1);return k
# ---------- linternas de piedra ----------
@piece
def toro_pie():  # linterna de piedra en pie, con la ventana roja
    k=K();k.box(.9,.25,.9,0,0,0,'luna2');k.cyl(.17,.9,0,.25,0,'luna',6);k.box(.72,.18,.72,0,1.15,0,'luna')
    k.box(.56,.5,.56,0,1.33,0,'luna2')
    for s in(-1,1):k.box(.3,.28,.02,0,1.44,s*.29,'glow')
    k.cone(.62,.1,.44,0,1.83,0,'luna',4);k.cone(.11,.02,.22,0,2.27,0,'luna',6)
    k.col(-.45,0,-.45,.45,2.5,.45);return k
@piece
def toro_caido():  # linterna de piedra tumbada y partida en tres
    k=K();k.box(.9,.3,.9,-1.2,0,.15,'luna2');k.rbox(1.1,.3,.34,-.2,.17,-.2,yaw=18,col='luna')
    k.box(.6,.55,.6,.95,0,.1,'luna2');k.rbox(.95,.2,.95,1.0,.65,.05,yaw=25,pitch=-14,roll=8,col='luna');k.box(.3,.28,.02,.95,.2,.41,'glow')
    k.col(-1.7,0,-.6,1.5,.6,.7,st=1);return k
# ---------- pabellón ----------
@piece
def pabellon_partido():  # sala del santuario: media cubierta de teja con sus postes y la otra media hundida
    k=K();k.box(8.4,.5,6.4,0,0,0,'luna2');k.box(8.6,.1,6.6,0,.5,0,'luna')
    for x in(-3.5,-1.1):
        for z in(-2.4,2.4):k.box(.7,.18,.7,x,.6,z,'luna2');k.cyl(.23,3.4,x,.6,z,'rojo',8)
    for x in(1.7,3.5):
        for z in(-2.4,2.4):k.box(.7,.18,.7,x,.6,z,'luna2');k.cyl(.23,1.4+(x>3)*.5,x,.6,z,'rojo',8)
    k.box(.34,.3,6.0,-3.5,4.0,0,'negro');k.box(.34,.3,6.0,-1.1,4.0,0,'negro');k.box(2.7,.3,.34,-2.3,4.0,-2.4,'negro');k.box(2.7,.3,.34,-2.3,4.0,2.4,'negro')
    k.roof(5.6,6.6,4.2,1.5,-2.3,0,'teja')
    k.box(.2,3.2,5.6,-4.0,.6,0,'papel');k.box(.1,.9,.02,-3.88,2.0,0,'glow')
    k.rbox(2.8,.2,3.2,2.7,.95,.4,yaw=20,pitch=-16,roll=12,col='teja');k.rbox(.3,.3,3.8,1.4,.75,-1.4,yaw=70,pitch=10,col='negro')
    k.rbox(2.0,.18,2.4,3.0,.7,-1.5,yaw=-30,roll=-10,col='teja2')
    k.col(-4.2,0,-3.2,4.2,.5,3.2,st=1)
    for x in(-3.5,-1.1):
        for z in(-2.4,2.4):k.col(x-.25,.5,z-.25,x+.25,4.0,z+.25)
    for x in(1.7,3.5):
        for z in(-2.4,2.4):k.col(x-.25,.5,z-.25,x+.25,2.0,z+.25)
    k.col(-4.1,.5,-2.9,-3.9,3.8,2.9);return k
# ---------- terrazas y muros ----------
@piece
def terraza_ruina():  # bloque andable de 3,3 x 3,3 x 2 m de sillares con el borde astillado y musgo
    k=K();rr=random.Random(4);k.box(3.3,1.9,3.3,0,0,0,'luna2');k.box(3.34,.1,3.34,0,1.9,0,'luna')
    for i in range(7):
        s=rr.choice((-1,1));w,d=rr.uniform(.5,1.1),rr.uniform(.4,.9);h=rr.uniform(.4,1.2);y=rr.uniform(0,1.3)
        if rr.random()<.5:k.box(.14+w*.2,h,d,s*1.65,y,rr.uniform(-1.1,1.1),'luna' if i%2 else 'luna2')
        else:k.box(w,h,.14+d*.2,rr.uniform(-1.1,1.1),y,s*1.65,'luna' if i%2 else 'luna2')
    for i in range(3):k.box(rr.uniform(.5,1.0),.04,rr.uniform(.4,.8),rr.uniform(-1,1),2.0,rr.uniform(-1,1),'musgo')
    k.col(-1.65,0,-1.65,1.65,2.0,1.65);return k
@piece
def muro_ruina():  # tramo de muro de piedra de 4 m con la cima desportillada
    k=K();hs=(1.9,1.4,1.9,.9,1.6)
    for i,h in enumerate(hs):k.box(.78,h,.7,-1.6+i*.8,0,0,'luna' if i%2 else 'luna2')
    k.box(4.1,.18,.8,0,0,0,'luna2');k.rbox(.7,.5,.6,1.9,.3,.9,yaw=20,col='luna')
    k.col(-2.0,0,-.4,2.0,1.9,.4);return k
@piece
def estela():  # estela de piedra con tres sellos rojos
    k=K();k.box(1.3,.22,.7,0,0,0,'luna2');k.box(.9,2.6,.3,0,.22,0,'luna');k.cone(.5,.1,.3,0,2.82,0,'luna2',4)
    for y in(.8,1.4,2.0):k.box(.1,.34,.02,0,y,.16,'glow')
    k.col(-.65,0,-.35,.65,3.1,.35);return k
@piece
def roca_sagrada():  # roca con la cuerda sagrada y tiras de papel
    k=K();rock(k,1,1.5,1.4,2.7,7);k.box(3.0,.14,.14,0,1.3,1.38,'cuerda2');k.box(.14,.14,2.8,1.45,1.3,0,'cuerda2');k.box(.14,.14,2.8,-1.45,1.3,0,'cuerda2')
    for x in(-.9,0,.9):k.box(.2,.55,.02,x,.7,1.46,'papel')
    k.col(-1.5,0,-1.4,1.5,2.7,1.4);return k
@piece
def komainu_roto():  # perro guardián de piedra sin cabeza (la cabeza rueda a su lado)
    k=K();k.box(1.1,.5,1.5,0,0,0,'luna2');k.box(.8,.7,1.1,0,.5,-.05,'luna');k.box(.7,.7,.4,0,.9,.35,'luna2')
    for s in(-1,1):k.box(.2,.5,.2,s*.28,.5,.7,'luna2')
    k.ball(.34,.3,.34,1.1,.3,.5,'luna',6);k.box(.1,.1,.02,1.1,.42,.84,'glow')
    k.col(-.6,0,-.8,.6,1.6,.8);return k
# ---------- columnas y pagoda ----------
@piece
def columna_alta():  # columna de piedra de 6 m partida en la cima: punto de gancho
    k=K();k.box(1.3,.35,1.3,0,0,0,'luna2');k.cyl(.46,5.7,0,.35,0,'luna',8);k.cone(.46,.18,.55,0,6.0,0,'luna2',5)
    for y in(1.6,3.2,4.8):k.box(1.0,.14,1.0,0,y,0,'luna2')
    k.col(-.5,0,-.5,.5,6.4,.5);return k
@piece
def columna_baja():  # columna truncada de 2,6 m con un tambor caído
    k=K();k.box(1.3,.35,1.3,0,0,0,'luna2');k.cyl(.46,2.1,0,.35,0,'luna',8);k.cone(.46,.2,.4,0,2.45,0,'luna2',5)
    k.rbox(.9,.9,1.5,1.3,.45,.7,yaw=35,col='luna')
    k.col(-.5,0,-.5,.5,2.85,.5);return k
@piece
def pagoda_rota():  # pagoda de tres pisos a la que le falta el pico: silueta del fondo
    k=K();k.box(5.4,1.2,5.4,0,0,0,'luna2');k.box(5.6,.15,5.6,0,1.2,0,'luna')
    k.box(3.4,2.3,3.4,0,1.35,0,'papel')
    for x in(-1.8,1.8):
        for z in(-1.8,1.8):k.cyl(.17,2.4,x,1.35,z,'rojo',6)
    k.roof(6.2,6.2,3.6,1.1,0,0,'teja');k.box(2.6,1.8,2.6,0,4.7,0,'papel')
    for x in(-1.4,1.4):
        for z in(-1.4,1.4):k.cyl(.14,1.9,x,4.7,z,'rojo',6)
    k.roof(4.6,4.6,6.5,.9,0,0,'teja')
    for x in(-.8,.8):
        for z in(-.8,.8):k.cyl(.11,1.0+(x>0)*.5-(z>0)*.4,x,7.4,z,'rojo',5)
    k.rbox(.3,.3,2.6,.8,7.6,.4,yaw=40,pitch=-30,col='negro')
    k.col(-2.7,0,-2.7,2.7,1.3,2.7);k.col(-1.7,1.3,-1.7,1.7,3.7,1.7);return k
# ---------- fondo ----------
@piece
def risco():  # peñasco para el acantilado de fuera (solo se ve)
    k=K();rock(k,1,2.3,2.0,3.6,11);k.col(-1.8,0,-1.6,1.8,3.0,1.6);return k
@piece
def arbol_muerto():  # árbol seco y negro con las ramas retorcidas
    k=K();k.cone(.55,.2,4.4,0,0,0,'sombra',7)
    k.beam((0,3.2,0),(1.5,4.7,.4),.1,'sombra');k.beam((1.5,4.7,.4),(2.2,5.8,.2),.06,'sombra')
    k.beam((0,3.8,0),(-1.6,5.2,-.3),.1,'sombra');k.beam((-1.6,5.2,-.3),(-2.0,6.4,-.5),.06,'sombra')
    k.beam((0,4.3,0),(.3,6.0,.9),.08,'sombra')
    k.col(-.5,0,-.5,.5,4.4,.5);return k
# ---------- el círculo del jefe ----------
@piece
def circulo_ritual():  # losas de 11 m: ocho cuñas, aro rojo y el sol negro del centro con su corona
    k=K();n=8
    for i in range(n):
        a0=i*2*PI/n;a1=(i+1)*2*PI/n;k.prism([(0,0),(math.cos(a0)*5.4,math.sin(a0)*5.4),(math.cos((a0+a1)/2)*5.55,math.sin((a0+a1)/2)*5.55),(math.cos(a1)*5.4,math.sin(a1)*5.4)],0,.09,'luna' if i%2 else 'luna2')
    m=20
    for i in range(m):
        a=(i+.5)*2*PI/m;t=math.degrees(math.atan2(-math.sin(a),math.cos(a)))
        k.rbox(.2,.05,1.75,math.cos(a)*5.0,.11,math.sin(a)*5.0,yaw=t,col='laca')
    k.prism([(math.cos(i*PI/6)*2.2,math.sin(i*PI/6)*2.2) for i in range(12)],0,.15,'negro')
    for i in range(12):
        a=(i+.5)*2*PI/12;t=math.degrees(math.atan2(-math.sin(a),math.cos(a)))
        k.rbox(.14,.04,1.1,math.cos(a)*2.55,.14,math.sin(a)*2.55,yaw=t,col='glow')
    for i in range(8):
        a=i*2*PI/8+PI/8;k.rbox(.16,.04,1.3,math.cos(a)*3.9,.11,math.sin(a)*3.9,yaw=math.degrees(math.atan2(math.cos(a),-math.sin(a))),col='glow')
    k.col(-.1,0,-.1,.1,.02,.1);return k
META={'torii_roto':{'desc':'pilar roto y dintel caído'},'circulo_ritual':{'desc':'losas sin colisión: el suelo del jefe'},'risco':{'desc':'solo se ve'}}
if __name__=='__main__':kitlib.run(P,META,'eclipse',sys.argv[1:],glow=C['glow'])
