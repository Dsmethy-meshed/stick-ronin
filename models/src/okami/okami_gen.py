# Stick Ronin · genera el lobo (okami) con sculta a partir de los puntos del esqueleto.
# Uso: python okami_gen.py  -> okami.sculta (sculta) y ../../rigs/okami.json (rig para prep_rig.py)
# Estilo: lobo facetado de papel (pocas caras, aristas marcadas), melena en puntas, cuerda shimenawa roja con shide y ojos rojos.
# Coordenadas del JUEGO: x derecha, y arriba, z adelante. sculta/Blender: (x, -z, y).
import json,os
H=os.path.dirname(os.path.abspath(__file__))
# --- esqueleto (metros). Delanteras: codo ATRÁS del hombro, muñeca recta. Traseras: rodilla DELANTE, corvejón ATRÁS.
J={'pecho':(0,.80,.34),'cadera':(0,.80,-.40),'cuello':(0,.90,.46),'cabeza':(0,1.02,.62),'hocico':(0,.97,.92)}
for sd,x in(('i',-.11),('d',.11)):
    J.update({'hombro_'+sd:(x,.78,.36),'codo_'+sd:(x*1.05,.50,.28),'muneca_'+sd:(x,.14,.32),'mano_'+sd:(x,.03,.38),
              'anca_'+sd:(x,.78,-.42),'rodilla_'+sd:(x*1.1,.50,-.30),'corvejon_'+sd:(x,.22,-.52),'pata_'+sd:(x,.03,-.46)})
J.update({'cola0':(0,.80,-.50),'cola1':(0,.58,-.70),'cola2':(0,.30,-.84)})
NAMES=list(J);I={n:i for i,n in enumerate(NAMES)}
SEG=[('cadera','pecho'),('cuello','cabeza'),('cabeza','hocico')]
for sd in'id':SEG+=[('hombro_'+sd,'codo_'+sd),('codo_'+sd,'muneca_'+sd),('muneca_'+sd,'mano_'+sd)]
for sd in'id':SEG+=[('anca_'+sd,'rodilla_'+sd),('rodilla_'+sd,'corvejon_'+sd),('corvejon_'+sd,'pata_'+sd)]
SEG+=[('cola0','cola1'),('cola1','cola2')]
S=lambda p:'(%.3f,%.3f,%.3f)'%(p[0],-p[2],p[1])
f3=lambda v:'%.3f'%v
L=[]
# --- cuerpo entero (rabo de la grupa -> nariz) en UN loft facetado. Marco local: z = adelante, y = arriba; luego rot(90,0,0).
def sec(cy,hh,w,lo=.6):  # octógono irregular: lomo plano, flancos, vientre en quilla
    P=[(0,cy+hh),(w*.7,cy+hh*.85),(w,cy+hh*.2),(w*.8,cy-hh*.55),(w*.3,cy-hh*.95),(0,cy-hh)]
    P=P+[(-x,y) for x,y in reversed(P[1:-1])]
    return '['+','.join('(%s,%s)'%(f3(x),f3(y)) for x,y in P)+']'
BODY=[(-.53,.80,.07,.08),(-.45,.79,.14,.13),(-.30,.78,.15,.14),(-.14,.78,.13,.12),(.04,.76,.19,.14),
      (.22,.74,.26,.16),(.36,.78,.26,.16),(.46,.88,.20,.15),(.55,.99,.16,.13),(.63,1.06,.11,.11),
      (.71,1.05,.085,.095),(.78,1.005,.055,.06),(.86,.98,.034,.036),(.90,.975,.02,.018)]
L.append('_cuerpo = loft(['+','.join('(%s,%s)'%(f3(z),sec(cy,hh,w)) for z,cy,hh,w in BODY)+']) | rot(90,0,0)')
# --- patas: loft vertical (z de sculta = arriba) con secciones centradas en cada articulación; las aristas siguen al hueso
def leg(name,pts,K=1.3):  # pts: (punto juego, ancho x, fondo z, adelanto z extra)
    secs=[]
    for (gx,gy,gz),w,d,dz in sorted(pts,key=lambda q:q[0][1]):
        cx,cy=gx,-(gz+dz);w*=K;d*=K;P=[(cx,cy-d),(cx+w*.8,cy-d*.4),(cx+w*.8,cy+d*.5),(cx,cy+d),(cx-w*.8,cy+d*.5),(cx-w*.8,cy-d*.4)]
        secs.append('(%s,[%s])'%(f3(gy),','.join('(%s,%s)'%(f3(x),f3(y)) for x,y in P)))
    L.append(f'_{name} = loft([{",".join(secs)}])')
for sd in'id':
    g=lambda n:J[n+'_'+sd]
    s=-1 if sd=='i' else 1
    leg('del'+sd,[((g('mano')[0],.0,g('mano')[2]),.045,.07,.02),((g('mano')[0],.05,g('mano')[2]),.045,.065,.0),
                  (g('muneca'),.038,.045,0),((g('codo')[0],.40,.30),.045,.06,0),(g('codo'),.055,.08,0),
                  ((g('hombro')[0]*.9,.70,.35),.07,.12,0),((g('hombro')[0]*.6,.86,.36),.05,.10,0)])
    leg('tra'+sd,[((g('pata')[0],.0,g('pata')[2]),.045,.07,.02),((g('pata')[0],.05,g('pata')[2]),.045,.065,0),
                  (g('corvejon'),.035,.05,0),((g('rodilla')[0],.38,-.40),.045,.07,0),(g('rodilla'),.06,.10,0),
                  ((g('anca')[0]*.9,.68,-.38),.075,.15,0),((g('anca')[0]*.6,.84,-.42),.05,.12,0)])
# --- cola: loft hacia atrás y abajo, ancha en medio y en punta
TAIL=[(-.90,.22,.012,.012),(-.85,.33,.075,.06),(-.77,.50,.11,.08),(-.66,.65,.085,.065),(-.55,.76,.05,.045),(-.47,.80,.04,.04)]
L.append('_cola = loft(['+','.join('(%s,%s)'%(f3(z),sec(cy,hh,w)) for z,cy,hh,w in TAIL)+']) | rot(90,0,0)')
# --- orejas: pirámides de 3 caras (loft triangular hasta un punto)
for sd,x in(('i',-.055),('d',.055)):
    tri='[(%s,0.035),(%s,-0.03),(%s,-0.03)]'%(f3(x),f3(x-.045),f3(x+.045))
    tip='[(%s,0.0),(%s,-0.005),(%s,-0.005)]'%(f3(x),f3(x-.004),f3(x+.004))
    L.append(f'_oreja{sd} = loft([(1.08,{tri}),(1.24,{tip})]) | move(0,-0.60,0)')
# --- melena: puntas de papel alrededor del cuello, hacia atrás y afuera
k=0
for ring,(cz,cy,r,n,ln) in enumerate([(.53,.98,.10,9,.20),(.45,.90,.13,11,.18)]):
    for i in range(n):
        a=-120+240*i/(n-1)  # de un costado al otro pasando por arriba y abajo-delante (sin tapar el pecho)
        import math;A=math.radians(a+ring*9);t=math.radians(40);dz=math.cos(t);dy=math.sin(t);c=(r+ln*.4)
        px,py,pz=dz*math.sin(A)*c,-cz+dy*c,cy+dz*math.cos(A)*c  # centro de la punta en coordenadas de sculta
        L.append(f'_mel{k} = cone(0.07,0,{ln},segs=4) | rot(-40,0,0) | rot(0,{a+ring*9:.1f},0) | align(x,center,{px:.3f}) | align(y,center,{py:.3f}) | align(z,center,{pz:.3f})');k+=1
for i,(x,y,z) in enumerate([(-.07,.78,.46),(.07,.78,.46),(0,.74,.47)]):  # mechones bajo el cuello
    L.append(f'_mel{k} = cone(0.04,0,0.12,segs=4) | rot(160,0,0) | move{S((x,y,z))}');k+=1
parts=[l.split(' =')[0] for l in L]
L.append('okami = '+parts[0]+''.join(f' | add({p})' for p in parts[1:])+' | flat()')
# --- piezas sueltas (se pintan por paleta): cuerda shimenawa, shide y ojos
L.append(f'cuerda = torus(0.15,0.028) | rot(62,0,0) | move{S((0,.93,.49))}')
for i,(x,y,z,t) in enumerate([(-.06,.73,.58,10),(.0,.71,.60,0),(.06,.73,.58,-10)]):
    L.append(f'shide{i} = box(0.03,0.004,0.09) | rot(0,{t},0) | move{S((x,y,z))}')
for sd,x in(('i',-.088),('d',.088)):L.append(f'ojo{sd} = sphere(1) | scale(0.014,0.03,0.013) | move{S((x,1.06,.71))}')
open(os.path.join(H,'okami.sculta'),'w').write('\n'.join(L)+'\n')
rig={'RJ':[list(J[n]) for n in NAMES],'segs':[[I[a],I[b]] for a,b in SEG],'names':[a+'>'+b for a,b in SEG],'joints':NAMES,
     'center':0,'K':1,'smin':.55,'smax':1.8,'enc':63,'place':{'ground':True},'weights':'dist','blend':.05,
     'adj':[[0,1],[0,3],[0,6],[0,9],[0,12],[0,15]],
     'rad':[.14,.09,.06]+[.05,.035,.03]*2+[.07,.035,.03]*2+[.05,.04],
     # paleta: 0 = color del cuerpo (papel), 1 rojo bermellón (cuerda y ojos), 2 papel blanco (shide)
     'pal':[None,'#c8102e','#efe9dc'],
     'paint':[{'pal':1,'whole':1,'y':[1.0,1.12],'z':[.66,.76],'allow':[1]},
              {'pal':2,'whole':1,'y':[.62,.78],'z':[.52,.66],'allow':[1]},
              {'pal':1,'whole':1,'y':[.85,.99],'z':[.42,.58],'ax':[0,.02],'allow':[1,0]}]}
json.dump(rig,open(os.path.join(H,'..','..','rigs','okami.json'),'w'),indent=0)
print(len(NAMES),'puntos',len(SEG),'tramos')
