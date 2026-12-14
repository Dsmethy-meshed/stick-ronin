# Stick Ronin · base común de los kits de mapa (puerto, fragua...). Reutiliza la clase Kit de la ciudad SIN cambiarla.
# Cada pieza es una función que devuelve un K; K guarda también las cajas de colisión (col) y los puntos de gancho (hook).
# Uso desde un generador: kitlib.run(P, META, 'puerto', sys.argv[1:])
import os,sys,math,subprocess,json,struct,importlib.util
H=os.path.dirname(os.path.abspath(__file__));ROOT=os.path.abspath(os.path.join(H,'..','..'))
_s=importlib.util.spec_from_file_location('ciudad_kit_gen',os.path.join(H,'ciudad','kit_gen.py'))
_c=importlib.util.module_from_spec(_s);_s.loader.exec_module(_c)
Kit=_c.Kit;C=_c.C;f=_c.f
SCULTA=os.environ.get('SCULTA','node C:/Users/eleme/AppData/Local/Temp/claude/sculta/pkg/package/bin/sculta.mjs')
# paleta común (sRGB 0-1): tinta, papel hueso, rojo bermellón; cada kit añade las suyas
C.update(tabla=(.3,.23,.19),tabla2=(.4,.31,.25),mojada=(.14,.11,.1),musgo=(.2,.27,.23),percebe=(.55,.54,.5),sal=(.82,.8,.74),cuerda=(.62,.55,.42),vela=(.86,.82,.72),vela2=(.74,.7,.62),hierro=(.2,.2,.22),hueso=(.88,.85,.76),
         mar=(.16,.17,.2),alga=(.2,.26,.24),madera3=(.17,.13,.11),gris=(.34,.34,.37),gris2=(.46,.46,.49),
         brasa=(1.0,.22,.06),basalto=(.21,.21,.24),basalto2=(.29,.29,.33),ceniza=(.5,.48,.46),carbon=(.07,.07,.08),escoria=(.45,.12,.08))
class K(Kit):
    def __init__(s):
        super().__init__();s.cols=[];s.hooks=[];s.zones=[];s.hang=False;s.glow=None
    # caja de colisión en coordenadas del juego (x0,y0,z0,x1,y1,z1); st=se sube andando, hook=punto de gancho, ng=sin gancho
    def col(s,x0,y0,z0,x1,y1,z1,st=0,hook=0):
        d={'b':[round(x0,3),round(y0,3),round(z0,3),round(x1,3),round(y1,3),round(z1,3)]}
        if st:d['st']=1
        if hook:d['hook']=1
        s.cols.append(d)
    # zona de suelo con efecto (p. ej. canal de escoria): t = tipo, y = altura de la superficie
    def zone(s,t,x0,y0,z0,x1,y1,z1):s.zones.append({'t':t,'b':[round(v,3) for v in(x0,y0,z0,x1,y1,z1)]})
    def hk(s,x,y,z):s.hooks.append([round(x,3),round(y,3),round(z,3)])
    # caja girada: yaw sobre la vertical, pitch (inclinación hacia delante: sube hacia +z) y roll (sobre z); grados
    def rbox(s,w,h,d,x,y,z,yaw=0,pitch=0,roll=0,col='madera'):
        # sculta: x igual, y=-z, z=y. Giro sobre el eje x de sculta con signo para que pitch>0 suba el lado +z
        s.part(f'box({f(w)},{f(d)},{f(h)}, at=({f(x)},{f(-z)},{f(y)}), rot=({f(-pitch)},{f(roll)},{f(yaw)}))',col)
    # viga de sección cuadrada (r = medio lado) entre dos puntos: caja girada (12 triángulos). tube() de sculta sale con 44.
    def beam(s,a,b,r,col='madera'):
        dx,dy,dz=b[0]-a[0],b[1]-a[1],b[2]-a[2];L=math.sqrt(dx*dx+dy*dy+dz*dz)
        yaw=math.degrees(math.atan2(dx,dz));pitch=math.degrees(math.atan2(dy,math.hypot(dx,dz)))
        s.rbox(r*2,r*2,L,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,yaw=yaw,pitch=pitch,col=col)
    # tejado a cuatro aguas como el de la ciudad pero con remates de 5 lados (los conos de 32 lados cuestan 124 triángulos cada uno)
    def roof(s,w,d,y0,h,x=0,z=0,col='teja',ridge=.5,curve=.22):
        hw,hd=w/2,d/2;rw=hw*ridge;rd=min(.16,hd*.1)
        s.loft([(y0,x-hw,x+hw,z-hd,z+hd),(y0+.12,x-hw*.97,x+hw*.97,z-hd*.97,z+hd*.97),
                (y0+h*(.3),x-hw*(.72-curve*.25),x+hw*(.72-curve*.25),z-hd*(.62-curve*.2),z+hd*(.62-curve*.2)),
                (y0+h,x-rw,x+rw,z-rd,z+rd)],col)
        s.box(rw*2+.4,.22,.3,x,y0+h-.05,z,'negro')
        for sx in(-1,1):s.cone(.16,.02,.45,x+sx*(rw+.25),y0+h-.05,z,'negro',5)
    # elipsoide barato (revolve de 8 caras, ~50 triángulos): sustituye al ball de la ciudad, cuyo loft sale con ~240
    def ball(s,rx,ry,rz,x,y,z,col,n=8):
        s.part(f'revolve([(0.001,-1),(.78,-.62),(1,0),(.78,.62),(0.001,1)],segs={n}) | scale({f(rx)},{f(rz)},{f(ry)}) | align(x,center,{f(x)}) | align(y,center,{f(-z)}) | align(z,center,{f(y)})',col)
    # prisma vertical de un polígono (x,z) de y0 a y1 (sin las ~90 tris de un loft de dos secciones)
    def prism(s,pts,y0,y1,col):
        q=[(x,-z) for x,z in pts];a=sum(q[i][0]*q[(i+1)%len(q)][1]-q[(i+1)%len(q)][0]*q[i][1] for i in range(len(q)))
        if a<0:q=q[::-1]
        s.part('extrude2d([%s],%s,%s)'%(','.join('(%s,%s)'%(f(x),f(y)) for x,y in q),f(y0),f(y1)),col)
    def hexc(s,r,h,x,y0,z,col='basalto',r1=None):  # columna hexagonal (cono truncado si r1)
        if r1 is None:s.part(f'cyl({f(r)},{f(h)},segs=6) | align(x,center,{f(x)}) | align(y,center,{f(-z)}) | align(z,min,{f(y0)})',col)
        else:s.cone(r,r1,h,x,y0,z,col,6)
def tuple_(p):return '(%s,%s,%s)'%(f(p[0]),f(-p[2]),f(p[1]))
# --- medida de un GLB (con los nodos TRS que escribe sculta) ---
def _qm(q,p):
    x,y,z,w=q;px,py,pz=p
    tx,ty,tz=2*(y*pz-z*py),2*(z*px-x*pz),2*(x*py-y*px)
    return (px+w*tx+y*tz-z*ty,py+w*ty+z*tx-x*tz,pz+w*tz+x*ty-y*tx)
def measure(path):
    d=open(path,'rb').read();l=struct.unpack('<I',d[12:16])[0];j=json.loads(d[20:20+l]);bo=20+l+8;bin_=d[bo:]
    tris=0;mn=[1e9]*3;mx=[-1e9]*3;cols=set()
    for nd in j['nodes']:
        if 'mesh' not in nd:continue
        t=nd.get('translation',[0,0,0]);sc=nd.get('scale',[1,1,1]);q=nd.get('rotation',[0,0,0,1])
        for pr in j['meshes'][nd['mesh']]['primitives']:
            ac=j['accessors'][pr['attributes']['POSITION']];ic=j['accessors'][pr['indices']];tris+=ic['count']//3
            bv=j['bufferViews'][ac['bufferView']];off=bv.get('byteOffset',0)+ac.get('byteOffset',0)
            for i in range(ac['count']):
                p=struct.unpack_from('<3f',bin_,off+i*12);p=_qm(q,(p[0]*sc[0],p[1]*sc[1],p[2]*sc[2]));p=(p[0]+t[0],p[1]+t[1],p[2]+t[2])
                for k in range(3):mn[k]=min(mn[k],p[k]);mx[k]=max(mx[k],p[k])
            cols.add(tuple(j['materials'][pr['material']]['pbrMetallicRoughness']['baseColorFactor'][:3]))
    return tris,mn,mx,cols
def build(name,P,outdir,srcdir):
    k=P[name]();src=os.path.join(srcdir,name+'.sculta');open(src,'w').write(k.text())
    out=os.path.join(outdir,name+'.glb')
    r=subprocess.run(f'{SCULTA} eval --scene --out "{out}" "{src}"',shell=True,capture_output=True,text=True)
    bad=[l for l in (r.stdout+r.stderr).splitlines() if 'ERR' in l or 'invalid' in l or 'error' in l.lower()]
    ok=r.returncode==0 and os.path.exists(out)
    print(name,'OK' if ok else 'FALLO',len(k.L),'partes',*bad[:3])
    return k,ok
def run(P,META,kit,argv,glow=None):
    srcdir=os.path.join(H,kit);outdir=os.path.join(ROOT,'models',kit);os.makedirs(outdir,exist_ok=True)
    names=argv or list(P)
    jpath=os.path.join(outdir,'kit.json');J=json.load(open(jpath)) if os.path.exists(jpath) else {'pieces':{}}
    for n in names:
        k,ok=build(n,P,outdir,srcdir)
        if not ok:continue
        tris,mn,mx,_=measure(os.path.join(outdir,n+'.glb'));m=META.get(n,{})
        for c in k.cols:   # las cajas se miden contra la geometría real: nunca salen de la pieza
            for i in range(3):
                lo=max(c['b'][i],round(mn[i],3));hi=min(c['b'][i+3],round(mx[i],3))
                if abs(lo-c['b'][i])>.2 or abs(hi-c['b'][i+3])>.2:print('  AVISO',n,'caja recortada >20 cm',c)
                c['b'][i]=lo;c['b'][i+3]=hi
        e={'size':[round(mx[0]-mn[0],2),round(mx[1]-mn[1],2),round(mx[2]-mn[2],2)],'tris':tris,'boxes':k.cols}
        if k.hooks:e['hooks']=k.hooks
        if k.zones:e['zones']=k.zones
        if k.hang or m.get('hang'):e['hang']=1
        if m.get('desc'):e['desc']=m['desc']
        e['bbox']=[[round(v,3) for v in mn],[round(v,3) for v in mx]]
        J['pieces'][n]=e
    J['kit']=kit;J['units']='m';J['glow']={}
    if glow:
        lin=[((c+.055)/1.055)**2.4 if c>.04045 else c/12.92 for c in glow]
        J['glow']={'srgb':list(glow),'lin':[round(v,5) for v in lin]}
    J['pieces']={n:J['pieces'][n] for n in P if n in J['pieces']}
    json.dump(J,open(jpath,'w'),indent=1)
    print('kit.json',len(J['pieces']),'piezas',sum(p['tris'] for p in J['pieces'].values()),'tris')
