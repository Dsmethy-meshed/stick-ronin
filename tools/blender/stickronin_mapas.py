# Stick Rōnin · addon de Blender para editar mapas: abre el mapa del juego, lo recorres con el personaje, lo tocas y lo pruebas en el juego.
#
# Instalar: Blender → Editar → Preferencias → Complementos → (flecha) Instalar desde disco → este archivo.
# Usar: vista 3D → barra lateral (N) → pestaña «Stick Rōnin» → «Mapas». Guía: 02-DOCS/wiki/guias/mapas-blender.md
#
# Cómo está montado: cada pieza es un objeto (malla, o vacío si solo lleva adornos) con la propiedad sr_rol = 'pieza'. De ella cuelgan:
#   caja   cubo invisible que se pisa o bloquea (sr_camino: se sube andando · sr_gancho: admite gancho)
#   trepa  círculo: columna por la que suben los zombis      copa  círculo: copa pisable de un árbol grande
#   flor / farol / colgado   adornos que el juego dibuja a su manera
# El juego solo entiende cajas rectas: una caja girada o inclinada se parte sola en cajitas al exportar (obb_boxes).
# Ejes: juego (x, y arriba, z) ↔ Blender (x, −z, y).
bl_info={"name":"Stick Rōnin · Mapas","author":"Stick Rōnin","version":(1,0,0),"blender":(4,2,0),
 "location":"Vista 3D → barra lateral (N) → Stick Rōnin","description":"Edita los mapas del juego, recórrelos con el personaje y pruébalos","category":"Scene"}
import bpy,json,math,base64,os,re,threading,webbrowser,urllib.request,time
import numpy as np
from http.server import ThreadingHTTPServer,BaseHTTPRequestHandler
from mathutils import Vector,Matrix,Quaternion

RAW='https://raw.githubusercontent.com/Dsmethy-meshed/stick-ronin/dev/'
COL_MAPA,COL_CAJAS,COL_ADORNOS,COL_REF='SR Mapa','SR Colisiones','SR Adornos','SR Ayudas'
ROLES_HIJO=('caja','trepa','copa','flor','farol','colgado')
MAX_CAJAS,MAX_TRI,CELDA=8000,400000,.5
G2B=lambda v:Vector((v[0],-v[2],v[1]))
B2G=lambda v:[float(v[0]),float(v[2]),float(-v[1])]
r4=lambda x:round(float(x),4)

# ---------- utilidades de escena ----------
def rol(o):return o.get('sr_rol','')
def world(o):
    """matriz de mundo sin depender de que el objeto esté visible (Blender no actualiza la de los ocultos)"""
    m=o.matrix_basis.copy()
    return world(o.parent)@o.matrix_parent_inverse@m if o.parent else m
def pieza_de(o):
    while o is not None and rol(o)!='pieza':o=o.parent
    return o
def coleccion(name,hide=False):
    c=bpy.data.collections.get(name)
    if c is None:c=bpy.data.collections.new(name)
    if c.name not in bpy.context.scene.collection.children:bpy.context.scene.collection.children.link(c)
    return c
def piezas():
    c=bpy.data.collections.get(COL_MAPA);return sorted([o for o in c.objects if rol(o)=='pieza'],key=lambda o:o.name) if c else []
def descendientes(o):
    out=[]
    for c in o.children:out.append(c);out+=descendientes(c)
    return out
def material(name,color,attr=False):
    m=bpy.data.materials.get(name)
    if m:return m
    m=bpy.data.materials.new(name);m.use_nodes=True;m.diffuse_color=(*color,1);nt=m.node_tree
    b=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED');b.inputs['Base Color'].default_value=(*color,1);b.inputs['Roughness'].default_value=1
    if attr:
        a=nt.nodes.new('ShaderNodeVertexColor');a.layer_name='Color';nt.links.new(a.outputs['Color'],b.inputs['Base Color'])
    return m
def malla(name,verts,faces,mat=None):
    me=bpy.data.meshes.get(name)
    if me:return me
    me=bpy.data.meshes.new(name);me.from_pydata(verts,[],faces);me.update()
    if mat:me.materials.append(mat)
    return me
def m_cubo():return malla('SR_cubo',[(x,y,z) for x in(-1,1) for y in(-1,1) for z in(-1,1)],[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)])
def m_flor():
    me=bpy.data.meshes.get('SR_flor')
    if me:return me
    import bmesh
    b=bmesh.new();bmesh.ops.create_icosphere(b,subdivisions=2,radius=1);me=bpy.data.meshes.new('SR_flor');b.to_mesh(me);b.free();me.materials.append(material('SR_flor',(.85,.38,.55)));return me
def prisma(me_name,partes,color):
    v,f=[],[]
    for r0,r1,z0,z1,n in partes:
        o=len(v)
        for k in range(n):a=k/n*6.2832;v+=[(math.cos(a)*r0,math.sin(a)*r0,z0),(math.cos(a)*r1,math.sin(a)*r1,z1)]
        for k in range(n):q=(k+1)%n;f.append((o+2*k,o+2*q,o+2*q+1,o+2*k+1))
        f.append(tuple(o+2*k+1 for k in range(n)));f.append(tuple(o+2*k for k in reversed(range(n))))
    return malla(me_name,v,f,material(me_name,color))
def m_farol():return prisma('SR_farol',[(.4,.34,0,.18,6),(.17,.13,.18,.75,6),(.24,.34,.75,.87,6),(.2,.2,.87,1.25,4),(.52,.05,1.25,1.6,4)],(.8,.6,.25))
def m_colgado():return prisma('SR_colgado',[(.02,.02,.3,1.2,4),(.34,.05,.2,.4,4),(.22,.22,-.2,.2,4)],(1,.7,.25))

def hijo(p,name,r,loc,scale=(1,1,1),data=None,empty=None,size=1):
    o=bpy.data.objects.new(name,data);o['sr_rol']=r;o.parent=p;o.location=loc;o.scale=scale
    if data is None:o.empty_display_type=empty or 'CIRCLE';o.empty_display_size=size
    coleccion(COL_CAJAS if r in('caja','trepa','copa') else COL_ADORNOS).objects.link(o)
    if empty=='CIRCLE':o.rotation_euler=(math.pi/2,0,0)
    return o
def pinta_caja(o):
    o.display_type='WIRE' if not o.get('sr_camino') else 'TEXTURED'
    o.show_wire=True;o.color=(.2,.8,.35,.35) if o.get('sr_camino') else (.9,.2,.25,.35);o.hide_render=True
    o.display_type='WIRE'
def nueva_caja(p,q,o0,i):
    """q: caja del juego [x0,x1,z0,z1,y0,y1,marcas] absoluta; o0: origen de la pieza (Blender)"""
    c=G2B(((q[0]+q[1])/2,(q[4]+q[5])/2,(q[2]+q[3])/2))-o0
    b=hijo(p,f'{p.name}.caja{i:03d}','caja',c,((q[1]-q[0])/2,(q[3]-q[2])/2,(q[5]-q[4])/2),m_cubo())
    b['sr_camino']=bool(int(q[6])&1);b['sr_gancho']=not(int(q[6])&2);pinta_caja(b);return b

# ---------- abrir un mapa ----------
def limpiar():
    for n in(COL_MAPA,COL_CAJAS,COL_ADORNOS,COL_REF):
        c=bpy.data.collections.get(n)
        if not c:continue
        for o in list(c.objects):bpy.data.objects.remove(o,do_unlink=True)
        bpy.data.collections.remove(c)
def d64(t,ty):return np.frombuffer(base64.b64decode(t),dtype=ty)
def malla_pieza(name,m):
    P=d64(m['p'],'<f4').reshape(-1,3).astype(float);C=d64(m['c'],'u1').reshape(-1,3);N=d64(m['nr'],'i1').reshape(-1,3);I=d64(m['i'],'<u4').reshape(-1,3)
    P=np.stack([P[:,0],-P[:,2],P[:,1]],1);N=np.stack([N[:,0],-N[:,2],N[:,1]],1).astype(float);N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9)
    ok=(I[:,0]!=I[:,1])&(I[:,1]!=I[:,2])&(I[:,0]!=I[:,2]);I=I[ok]
    me=bpy.data.meshes.new(name);me.from_pydata(P.tolist(),[],I.tolist())
    at=me.color_attributes.new('Color','BYTE_COLOR','POINT');at.data.foreach_set('color_srgb',np.concatenate([C/255.,np.ones((len(C),1))],1).astype('f4').ravel())
    me.materials.append(material('SR_pieza',(.5,.4,.35),True))
    me.polygons.foreach_set('use_smooth',np.ones(len(me.polygons),bool));me.normals_split_custom_set_from_vertices(N.tolist());me.update();return me
def abrir(J):
    if J.get('v')!=1 or not isinstance(J.get('pieces'),list):raise ValueError('No es un mapa de Stick Rōnin')
    limpiar();cm=coleccion(COL_MAPA);coleccion(COL_CAJAS);coleccion(COL_ADORNOS);ref=coleccion(COL_REF)
    for p in J['pieces']:
        o0=G2B(p['o']);o=bpy.data.objects.new(p['n'],malla_pieza(p['n'],p['m']) if p.get('m') else None)
        if not p.get('m'):o.empty_display_type='PLAIN_AXES';o.empty_display_size=.4
        o['sr_rol']='pieza';o['sr_tipo']=p.get('k','pieza');o['sr_nofade']=bool(p.get('nofade'));o.location=o0;cm.objects.link(o)
        if p.get('fx'):f=p['fx'];a=G2B((f[0],f[4],f[2]))-o0;b=G2B((f[1],f[5],f[3]))-o0;o['sr_fx']=[*a,*b]
        for i,q in enumerate(p.get('b',[])):nueva_caja(o,q,o0,i)
        for i,q in enumerate(p.get('col',[])):
            h=hijo(o,f'{o.name}.trepa{i}','trepa',G2B((q[0],q[3],q[1]))-o0,(q[2],)*3,None,'CIRCLE');h['sr_H']=float(q[5])
        if p.get('tp'):t=p['tp'];hijo(o,f'{o.name}.copa','copa',G2B((t[0],t[1],t[2]))-o0,(t[3],)*3,None,'CIRCLE')
        for i,q in enumerate(p.get('tf',[])):hijo(o,f'{o.name}.flor{i:02d}','flor',G2B(q[:3])-o0,(q[3],q[3],q[3]*.75),m_flor())
        for i,q in enumerate(p.get('lg',[])):hijo(o,f'{o.name}.farol{i}','farol',G2B(q[:3])-o0,(q[3],)*3,m_farol())
        for i,q in enumerate(p.get('lh',[])):
            h=hijo(o,f'{o.name}.colgado{i}','colgado',G2B((q[0],q[1]-q[3]-.3,q[2]))-o0,(1,1,1),m_colgado());h['sr_cuelga']=float(q[3])
    B=float(J.get('bound',28));s=bpy.context.scene;s.sr_nombre=re.sub(r'[^\w-]','_',J.get('name','mapa'));s.sr_borde=B
    g=bpy.data.objects.new('SR_suelo',malla(f'SR_suelo_{B:g}',[(-B-1.5,-B-1.5,0),(B+1.5,-B-1.5,0),(B+1.5,B+1.5,0),(-B-1.5,B+1.5,0)],[(0,1,2,3)],material('SR_suelo',(.45,.36,.3))));g.hide_select=True;g.location.z=-.01;ref.objects.link(g)
    e=bpy.data.objects.new('SR_borde',malla('SR_borde_'+format(B,'g'),[(-B,-B,0),(B,-B,0),(B,B,0),(-B,B,0),(-B,-B,12),(B,-B,12),(B,B,12),(-B,B,12)],[(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]));e.display_type='WIRE';e.hide_select=True;e.hide_render=True;ref.objects.link(e)
    i=bpy.data.objects.new('SR_Inicio',None);i.empty_display_type='SINGLE_ARROW';i.empty_display_size=2;i.location=G2B(J.get('ini',[0,0,2]));ref.objects.link(i)
    ver(COL_CAJAS,False);ver(COL_ADORNOS,True);bpy.context.view_layer.update();return len(J['pieces'])
def lc_de(name):
    def f(l):
        if l.collection.name==name:return l
        for c in l.children:
            r=f(c)
            if r:return r
    return f(bpy.context.view_layer.layer_collection)
def ver(name,v):
    l=lc_de(name)
    if l:l.hide_viewport=not v
def visto(name):
    l=lc_de(name);return bool(l and not l.hide_viewport)

# ---------- cajas: de cualquier caja de Blender a cajas rectas del juego ----------
def obb_boxes(M,cell=CELDA):
    """caja de ±1 con la matriz M → lista de cajas rectas de Blender (x0,x1,y0,y1,z0,z1)"""
    A=np.array(M)[:3,:3];c=np.array(M)[:3,3];ext=np.abs(A).sum(1);big=np.abs(A).max()
    if big<1e-6:return []
    if ((np.abs(A)>big*1e-3).sum(0)<=1).all() and ((np.abs(A)>big*1e-3).sum(1)<=1).all():
        return [(c[0]-ext[0],c[0]+ext[0],c[1]-ext[1],c[1]+ext[1],c[2]-ext[2],c[2]+ext[2])] if min(ext)>1e-4 else []
    if abs(np.linalg.det(A))<1e-9:return []
    Ai=np.linalg.inv(A);nx=max(1,math.ceil(2*ext[0]/cell));ny=max(1,math.ceil(2*ext[1]/cell))
    while nx*ny>1600:cell*=1.25;nx=max(1,math.ceil(2*ext[0]/cell));ny=max(1,math.ceil(2*ext[1]/cell))
    sx,sy=2*ext[0]/nx,2*ext[1]/ny;d=Ai[:,2];out=[]
    for j in range(ny):
        y=c[1]-ext[1]+(j+.5)*sy;run=None
        for i in range(nx+1):
            z=None
            if i<nx:
                x=c[0]-ext[0]+(i+.5)*sx;o=Ai@np.array([x-c[0],y-c[1],0.]);lo,hi=-1e9,1e9
                for k in range(3):
                    if abs(d[k])<1e-9:
                        if abs(o[k])>1:lo,hi=1,0
                    else:
                        a,b=(-1-o[k])/d[k],(1-o[k])/d[k];lo=max(lo,min(a,b));hi=min(hi,max(a,b))
                if hi-lo>.02:z=(c[2]+lo,c[2]+hi)
            if run and z and abs(run[2]-z[0])<.02 and abs(run[3]-z[1])<.02:run[1]=i+1
            else:
                if run:out.append((c[0]-ext[0]+run[0]*sx,c[0]-ext[0]+run[1]*sx,y-sy/2,y+sy/2,run[2],run[3]))
                run=[i,i+1,z[0],z[1]] if z else None
    return out
def caja_juego(b,st,gancho):
    return [r4(b[0]),r4(b[1]),r4(-b[3]),r4(-b[2]),r4(b[4]),r4(b[5]),(1 if st else 0)+(0 if gancho else 2)]
def cajas_de(p):
    """[(caja del juego, objeto)] de una pieza"""
    out=[]
    for h in sorted([c for c in descendientes(p) if rol(c)=='caja'],key=lambda o:o.name):
        for b in obb_boxes(world(h)):out.append((caja_juego(b,h.get('sr_camino'),h.get('sr_gancho',True)),h))
    return [q for q in out if q[0][0]<q[0][1] and q[0][2]<q[0][3] and q[0][4]<q[0][5]]

# ---------- sacar el mapa ----------
def srgb(c):c=np.clip(np.asarray(c,float),0,1);return np.where(c<=.0031308,c*12.92,1.055*np.power(c,1/2.4)-.055)
def color_mat(m):
    if m is None:return np.array([.6,.6,.6])
    if m.use_nodes and m.node_tree:
        for n in m.node_tree.nodes:
            if n.type=='BSDF_PRINCIPLED':return srgb(n.inputs['Base Color'].default_value[:3])
    return srgb(m.diffuse_color[:3])
def saca_malla(objs,o0,dg):
    V,N,C,I=[],[],[],[];base=0
    for o in objs:
        ev=o.evaluated_get(dg);me=ev.to_mesh()
        if me is None:continue
        me.calc_loop_triangles();nt=len(me.loop_triangles);nl=len(me.loops)
        if nt:
            M=np.array(world(o));co=np.empty(len(me.vertices)*3,'f4');me.vertices.foreach_get('co',co);co=co.reshape(-1,3)@M[:3,:3].T+M[:3,3]
            vi=np.empty(nl,'i4');me.loops.foreach_get('vertex_index',vi);nn=np.empty(nl*3,'f4');me.corner_normals.foreach_get('vector',nn);nn=nn.reshape(-1,3)@np.linalg.inv(M[:3,:3]);nn/=np.maximum(np.linalg.norm(nn,axis=1,keepdims=True),1e-9)
            tl=np.empty(nt*3,'i4');me.loop_triangles.foreach_get('loops',tl);tl=tl.reshape(-1,3)
            if np.linalg.det(M[:3,:3])<0:tl=tl[:,::-1]
            at=me.color_attributes.active_color or (me.color_attributes[0] if len(me.color_attributes) else None)
            if at and len(at.data):
                k=np.empty(len(at.data)*4,'f4');at.data.foreach_get('color_srgb',k);k=k.reshape(-1,4)[:,:3];cl=k[vi] if at.domain=='POINT' else k
            else:
                mats=[color_mat(m) for m in me.materials] or [np.array([.6,.6,.6])];mi=np.empty(nt,'i4');me.loop_triangles.foreach_get('material_index',mi);cl=np.zeros((nl,3));cl[tl.ravel()]=np.repeat(np.array(mats)[np.minimum(mi,len(mats)-1)],3,0)
            used=np.unique(tl);row=np.concatenate([np.round((co[vi[used]]-np.array(o0))*1e4),np.round(nn[used]*127),np.round(np.clip(cl[used],0,1)*255)],1).astype('i8')
            un,inv=np.unique(row,axis=0,return_inverse=True);mp=np.zeros(nl,'i8');mp[used]=inv.ravel()
            V.append(un[:,:3]/1e4);N.append(un[:,3:6]);C.append(un[:,6:9]);I.append(mp[tl]+base);base+=len(un)
        ev.to_mesh_clear()
    if not V:return None,0
    V=np.concatenate(V);N=np.concatenate(N);C=np.concatenate(C);I=np.concatenate(I);e=lambda a,t:base64.b64encode(a.astype(t).tobytes()).decode()
    return {'p':e(np.stack([V[:,0],V[:,2],-V[:,1]],1),'<f4'),'nr':e(np.stack([N[:,0],N[:,2],-N[:,1]],1),'i1'),'c':e(C,'u1'),'i':e(I,'<u4')},len(I)
def sacar():
    """(mapa en el formato del juego, informe)"""
    ctx=bpy.context
    if ctx.object and ctx.object.mode!='OBJECT':bpy.ops.object.mode_set(mode='OBJECT')
    ctx.view_layer.update();dg=ctx.evaluated_depsgraph_get();s=ctx.scene;out=[];av=[];nc=nt=0;B=s.sr_borde
    for p in piezas():
        M=world(p);o0=M.translation;D=descendientes(p);q={'n':p.name,'k':p.get('sr_tipo','pieza'),'o':[r4(v) for v in B2G(o0)]}
        C=cajas_de(p);q['b']=[c for c,_ in C];nc+=len(C)
        vis=[o for o in [p]+D if o.type in('MESH','CURVE','SURFACE','FONT','META') and rol(o) in('','pieza')]
        m,t=saca_malla(vis,o0,dg);nt+=t
        if m:q['m']=m
        mi=lambda h:sum(abs(v) for v in world(h).to_scale())/3
        q['col']=[]
        for h in D:
            W=world(h);c=B2G(W.translation);sc=r4(mi(h)) if rol(h) in('trepa','copa') else 0
            if rol(h)=='trepa':
                best=None
                for i,(b,_) in enumerate(C):
                    if b[4]>c[1]-.05:continue  # lo que está encima de la columna (p. ej. el arbolito de un islote) no es la columna
                    d=math.hypot((b[0]+b[1])/2-c[0],(b[2]+b[3])/2-c[2]);k=(round(d/.3),-(b[5]-b[4]))
                    if best is None or k<best[0]:best=(k,i)
                if best is None:av.append(f'{p.name}: tiene columna de trepar pero ninguna caja')
                else:
                    H=h.get('sr_H',0)*sum(abs(v) for v in M.to_scale())/3;q['col'].append([r4(c[0]),r4(c[2]),sc,r4(c[1]),best[1],r4(H)])
            elif rol(h)=='copa':q['tp']=[r4(c[0]),r4(c[1]),r4(c[2]),sc]
            elif rol(h)=='flor':q.setdefault('tf',[]).append([r4(v) for v in c]+[r4(abs(W.to_scale()[0]))])
            elif rol(h)=='farol':q.setdefault('lg',[]).append([r4(v) for v in c]+[r4(mi(h))])
            elif rol(h)=='colgado':d=float(h.get('sr_cuelga',.8));q.setdefault('lh',[]).append([r4(c[0]),r4(c[1]+d+.3),r4(c[2]),r4(d)])
        if p.get('sr_fx') is not None and C:
            f=list(p['sr_fx']);pts=[M@Vector((f[a],f[b],f[c])) for a in(0,3) for b in(1,4) for c in(2,5)];gp=[B2G(v) for v in pts];q['fx']=[r4(min(v[0] for v in gp)),r4(max(v[0] for v in gp)),r4(min(v[2] for v in gp)),r4(max(v[2] for v in gp)),r4(min(v[1] for v in gp)),r4(max(v[1] for v in gp))]
        if p.get('sr_nofade'):q['nofade']=1
        for b in q['b']:
            if b[1]<-B or b[0]>B or b[3]<-B or b[2]>B:av.append(f'{p.name}: colisión fuera del borde, no se puede llegar');break
        if t and not C and q['k'] not in('adorno','fondo','farolillo'):av.append(f'{p.name}: sin colisión, se atraviesa')
        if t>20000:av.append(f'{p.name}: {t} triángulos, pesada para el móvil')
        out.append(q)
    if nc>MAX_CAJAS:av.insert(0,f'Demasiadas cajas: {nc} (máximo {MAX_CAJAS})')
    elif nc>3000:av.append(f'{nc} cajas: puede ir lento en el móvil (el bosque original tiene 1296)')
    if nt>MAX_TRI:av.insert(0,f'Demasiados triángulos: {nt} (máximo {MAX_TRI})')
    elif nt>180000:av.append(f'{nt} triángulos: puede ir lento en el móvil (el bosque original tiene 111836)')
    if len(out)>600:av.insert(0,f'Demasiadas piezas: {len(out)} (máximo 600)')
    i=bpy.data.objects.get('SR_Inicio');J={'v':1,'name':s.sr_nombre or 'mapa','bound':r4(B),'ini':[r4(v) for v in B2G(i.location)] if i else [0,0,2],'pieces':out}
    return J,{'piezas':len(out),'cajas':nc,'tri':nt,'avisos':av}
def txt(J):return json.dumps(J,ensure_ascii=False,separators=(',',':'))

# ---------- física del juego (sincronizada con src/story/metrics.js y SRPhysics) ----------
DT,GRAV,R_,H_,VEL,SALTO=1/60,24.,.28,1.8,6.8,10.5
MIN_TEJADO_W,MIN_CALLEJON_W,ALTO_PLANTA_1,ALTO_PLANTA_2=2.6,4.0,3.8,7.4
GANCHO_MIN_DY,GANCHO_MAX_DY,GANCHO_MIN_D,GANCHO_MAX_D=1.3,13.0,1.2,14.0
class Mundo:
    def __init__(s,cajas,borde):
        e=borde+1.5;s.B=borde;s.suelo=(-e,e,-e,e,-5.,0.,0);s.L=[s.suelo]+[tuple(c) for c in cajas];s.rej={};s.puntos=None
    def cerca(s,x,z):
        k=(math.floor(x/2),math.floor(z/2));L=s.rej.get(k)
        if L is None:
            x0,z0=k[0]*2-2.5,k[1]*2-2.5;x1,z1=x0+7,z0+7;L=s.rej[k]=[b for b in s.L if b[1]>x0 and b[0]<x1 and b[3]>z0 and b[2]<z1]
        return L
    def hay(s,x0,y0,z0,x1,y1,z1):
        return any(x1>b[0] and x0<b[1] and y1>b[4] and y0<b[5] and z1>b[2] and z0<b[3] for b in s.cerca((x0+x1)/2,(z0+z1)/2))
    def punto(s,x,y,z):return any(b[0]<x<b[1] and b[4]<y<b[5] and b[2]<z<b[3] for b in s.cerca(x,z))
    def alto(s,x,y,z):
        t=0.
        for b in s.cerca(x,z):
            if b is not s.suelo and b[0]-.1<x<b[1]+.1 and b[2]-.1<z<b[3]+.1 and b[5]<=y+.6 and b[5]>t:t=b[5]
        return t
    def ganchos(s):
        if s.puntos is None:
            s.puntos=[]
            for b in s.L[1:]:
                if b[5]<2 or int(b[6])&2:continue
                for x0,z0,x1,z1,n in((b[0],b[2],b[1],b[2],(0,-1)),(b[0],b[3],b[1],b[3],(0,1)),(b[0],b[2],b[0],b[3],(-1,0)),(b[1],b[2],b[1],b[3],(1,0))):
                    c=max(1,int(math.floor(math.hypot(x1-x0,z1-z0)/1.6+.5)))
                    for i in range(c):
                        t=(i+.5)/c;ex,ez=x0+(x1-x0)*t,z0+(z1-z0)*t;x,z=ex-n[0]*.3,ez-n[1]*.3
                        if s.hay(x-.3,b[5]+.05,z-.3,x+.3,b[5]+1.85,z+.3):continue
                        ax,az,ay=ex+n[0]*.55,ez+n[1]*.55,max(0,b[5]-1.35)
                        if s.hay(ax-.3,ay+.05,az-.3,ax+.3,ay+1.8,az+.3):continue
                        s.puntos.append((x,b[5],z,ax,ay,az))
        return s.puntos
    def libre(s,a,b):return not any(s.punto(a[0]+(b[0]-a[0])*i/12,a[1]+(b[1]-a[1])*i/12,a[2]+(b[2]-a[2])*i/12) for i in range(1,12))
class Jugador:
    def __init__(s,M,x,y,z):s.M=M;s.x,s.z=x,z;s.y=M.alto(x,y+.5,z);s.vx=s.vy=s.vz=0.;s.suelo=True;s.rumbo=0.;s.vel=0.;s.flota=0.;s.coyote=0.;s.salto=0.;s.dash=0.;s.dcd=0.;s.gancho=None
    def ov(s,b):return s.x+R_>b[0] and s.x-R_<b[1] and s.z+R_>b[2] and s.z-R_<b[3] and s.y+H_>b[4] and s.y<b[5]
    def mover(s):
        s.suelo=False;s.x+=s.vx*DT;L=s.M.cerca(s.x,s.z)
        for e in(0,1):
            if e:s.z+=s.vz*DT
            for b in L:
                if not s.ov(b):continue
                if int(b[6])&1 and b[5]-s.y<=.62 and s.vy<4:
                    s.y=b[5];s.vy=max(0.,s.vy);continue
                if e==0:
                    a,c=s.x+R_-b[0],b[1]-(s.x-R_)
                    if a<c:s.x-=a;s.vx=min(s.vx,0)
                    else:s.x+=c;s.vx=max(s.vx,0)
                else:
                    a,c=s.z+R_-b[2],b[3]-(s.z-R_)
                    if a<c:s.z-=a;s.vz=min(s.vz,0)
                    else:s.z+=c;s.vz=max(s.vz,0)
        s.y+=s.vy*DT
        for b in L:
            if not s.ov(b):continue
            u,d=b[5]-s.y,s.y+H_-b[4]
            if u<d:s.y+=u;s.suelo=True;s.vy=max(0.,s.vy)
            else:s.y-=d;s.vy=min(0.,s.vy)
        B=s.M.B;s.x=min(B,max(-B,s.x));s.z=min(B,max(-B,s.z))
        if s.y<-6:s.x,s.y,s.z,s.vy=0.,0.,2.,0.
    def objetivo(s):
        f=(math.sin(s.rumbo),math.cos(s.rumbo));best=None
        for g in s.M.ganchos():
            dy=g[1]-s.y
            if dy<1.3 or dy>13:continue
            dx,dz=g[0]-s.x,g[2]-s.z;d=math.hypot(dx,dz)
            if d<1.2 or d>14:continue
            dot=(dx*f[0]+dz*f[1])/d
            if dot<.15:continue
            k=d*.45+(1-dot)*7+abs(dy-4.5)*.2
            if best and k>=best[0]:continue
            if s.M.libre((s.x,s.y+1.6,s.z),(g[3],g[4]+1.2,g[5])) and s.M.libre((s.x,s.y+.6,s.z),(g[3],g[4]+.6,g[5])):best=(k,g)
        return best[1] if best else None
    def paso(s,mx,mz):
        """mx,mz: dirección pedida en el mundo del juego (0..1)"""
        s.salto-=DT;s.coyote-=DT;s.dcd-=DT;s.dash-=DT
        if s.gancho:
            g,f=s.gancho;t=(g[3],g[4],g[5]) if f==0 else (g[0],g[1],g[2]);d=math.dist((s.x,s.y,s.z),t);v=26*DT if f==0 else 9*DT
            if d<=v:
                s.x,s.y,s.z=t
                if f==0:s.gancho=(g,1)
                else:s.gancho=None;s.suelo=True;s.vx=s.vy=s.vz=0.;s.vel=0.
            else:k=v/d;s.x+=(t[0]-s.x)*k;s.y+=(t[1]-s.y)*k;s.z+=(t[2]-s.z)*k
            return
        m=min(1.,math.hypot(mx,mz))
        if m>.15:
            w=math.atan2(mx,mz);dif=(w-s.rumbo+math.pi)%(2*math.pi)-math.pi;k=min(1,s.vel/VEL);rate=(11-7.6*k)*(1 if s.suelo else .45)*DT
            s.rumbo+=max(-rate,min(rate,dif));ob=VEL*m*(.55 if abs(dif)>1.2 else 1);a=((14 if s.vel<ob else 20) if s.suelo else 5)*DT;s.vel=min(ob,s.vel+a) if s.vel<ob else max(ob,s.vel-a)
        else:s.vel=max(0.,s.vel-(20 if s.suelo else 5)*DT)
        v=13. if s.dash>0 else s.vel;s.vx,s.vz=math.sin(s.rumbo)*v,math.cos(s.rumbo)*v
        if s.suelo:s.coyote=.1
        if s.salto>0 and s.coyote>0:s.vy=SALTO;s.flota=.95;s.salto=s.coyote=0.;s.suelo=False
        fl=s.flota>0 and not s.suelo and -2.5<s.vy<2.8
        if fl:s.flota-=DT
        s.vy=0. if s.dash>0 else max(s.vy-GRAV*(.16 if fl else 1)*DT,-30.)
        s.mover()

# ---------- recorrer el mapa ----------
def m_jugador():
    v,f=[],[]
    def seg(a,b,r):
        a,b=Vector(a),Vector(b);d=(b-a).normalized();u=d.orthogonal().normalized();w=d.cross(u);o=len(v)
        for p in(a,b):
            for k in range(6):t=k/6*6.2832;v.append(p+(u*math.cos(t)+w*math.sin(t))*r)
        for k in range(6):q=(k+1)%6;f.append((o+k,o+q,o+6+q,o+6+k))
        f.append(tuple(o+k for k in reversed(range(6))));f.append(tuple(o+6+k for k in range(6)))
    for a,b,r in[((0,0,.92),(0,0,1.45),.09),((0,0,1.48),(0,0,1.76),.13),((-.16,-.05,0),(-.08,0,.92),.07),((.16,.05,0),(.08,0,.92),.07),((0,0,1.4),(-.3,-.15,1.0),.06),((0,0,1.4),(.3,-.2,1.0),.06),((.3,-.2,1.0),(.36,-.95,1.3),.025)]:seg(a,b,r)
    return malla('SR_jugador',[tuple(x) for x in v],f,material('SR_jugador',(.02,.02,.025)))
def ayuda(name,data):
    o=bpy.data.objects.get(name)
    if o is None:o=bpy.data.objects.new(name,data);coleccion(COL_REF).objects.link(o);o.hide_select=True;o.hide_render=True
    o.hide_viewport=False;return o
class SR_OT_pasear(bpy.types.Operator):
    bl_idname='sr.pasear';bl_label='Recorrer el mapa';bl_description='Mueve al personaje por el mapa: WASD, ratón, Espacio salta, Mayús esquiva, E gancho, R vuelve al inicio, Esc sale'
    desde_cursor:bpy.props.BoolProperty(default=False,options={'SKIP_SAVE'})
    @classmethod
    def poll(cls,c):return bool(piezas()) and c.area and c.area.type=='VIEW_3D'
    def invoke(s,c,e):
        if c.object and c.object.mode!='OBJECT':bpy.ops.object.mode_set(mode='OBJECT')
        L=[]
        for p in piezas():L+=[q for q,_ in cajas_de(p)]
        s.M=Mundo(L,c.scene.sr_borde);i=bpy.data.objects.get('SR_Inicio');s.ini=B2G(c.scene.cursor.location if s.desde_cursor or not i else i.location)
        s.J=Jugador(s.M,*s.ini);s.k=set();s.acc=0.;s.last=time.perf_counter();s.n=0;s.obj=None;s.yaw=0.;s.pitch=.5;s.dist=6.
        s.r3=c.space_data.region_3d;s.old=(s.r3.view_perspective,s.r3.view_location.copy(),s.r3.view_rotation.copy(),s.r3.view_distance);s.r3.view_perspective='PERSP'
        s.o=ayuda('SR_Jugador',m_jugador());s.g=ayuda('SR_Gancho',m_flor());s.g.scale=(.22,)*3;s.area=c.area
        reg=next(r for r in c.area.regions if r.type=='WINDOW');s.cx,s.cy=reg.x+reg.width//2,reg.y+reg.height//2
        c.window.cursor_modal_set('NONE');c.window.cursor_warp(s.cx,s.cy);s.prev=(s.cx,s.cy);s.t=c.window_manager.event_timer_add(1/60,window=c.window);c.window_manager.modal_handler_add(s);s.camara();return{'RUNNING_MODAL'}
    def camara(s):
        J=s.J;s.o.location=G2B((J.x,J.y,J.z));s.o.rotation_euler=(0,0,J.rumbo)  # rumbo 0 = +z del juego = −y de Blender, hacia donde mira la malla
        s.r3.view_location=s.o.location+Vector((0,0,1.2));s.r3.view_rotation=Quaternion((0,0,1),s.yaw)@Quaternion((1,0,0),math.pi/2-s.pitch)
        # la cámara se acerca si hay una pieza entre ella y el personaje
        d=s.r3.view_rotation@Vector((0,0,1));t=.6
        while t<s.dist:
            g=B2G(s.r3.view_location+d*t)
            if g[1]<.1 or s.M.punto(*g):break
            t+=.25
        s.r3.view_distance=max(.6,min(s.dist,t-.15))
    def mov(s):
        ix=('D' in s.k)-('A' in s.k);iy=('W' in s.k)-('S' in s.k);m=math.hypot(ix,iy)
        if not m:return 0.,0.
        ix/=m;iy/=m;f=(-math.sin(s.yaw),math.cos(s.yaw));r=(math.cos(s.yaw),math.sin(s.yaw));bx,by=f[0]*iy+r[0]*ix,f[1]*iy+r[1]*ix;return bx,-by
    def fin(s,c):
        c.window_manager.event_timer_remove(s.t);c.window.cursor_modal_restore();s.area.header_text_set(None);s.o.hide_viewport=s.g.hide_viewport=True
        c.scene.cursor.location=s.o.location;s.r3.view_perspective,s.r3.view_location,s.r3.view_rotation,s.r3.view_distance=s.old
    def modal(s,c,e):
        if e.type in{'ESC','RIGHTMOUSE'} and e.value=='PRESS':s.fin(c);return{'FINISHED'}
        if e.type in{'W','A','S','D'}:
            s.k.add(e.type) if e.value=='PRESS' else s.k.discard(e.type);return{'RUNNING_MODAL'}
        if e.value=='PRESS':
            J=s.J
            if e.type=='SPACE':J.salto=.13
            elif e.type in{'LEFT_SHIFT','RIGHT_SHIFT'} and J.dcd<=0 and not J.gancho:J.dash=.2;J.dcd=.45
            elif e.type=='E' and s.obj and not J.gancho:J.gancho=(s.obj,0)
            elif e.type=='R':s.J=Jugador(s.M,*s.ini)
            elif e.type=='WHEELUPMOUSE':s.dist=max(1.5,s.dist*.88)
            elif e.type=='WHEELDOWNMOUSE':s.dist=min(40,s.dist*1.14)
        if e.type=='MOUSEMOVE':
            dx,dy=e.mouse_x-s.prev[0],e.mouse_y-s.prev[1];s.prev=(e.mouse_x,e.mouse_y)
            if abs(dx)<400 and abs(dy)<400:s.yaw-=dx*.004;s.pitch=max(-.3,min(1.45,s.pitch-dy*.004))
            if abs(e.mouse_x-s.cx)>120 or abs(e.mouse_y-s.cy)>120:c.window.cursor_warp(s.cx,s.cy);s.prev=(s.cx,s.cy)
        elif e.type=='TIMER':
            t=time.perf_counter();s.acc=min(.06,s.acc+t-s.last);s.last=t;mx,mz=s.mov()
            while s.acc>=DT:s.J.paso(mx,mz);s.acc-=DT
            s.n+=1
            if s.n%6==0:
                s.obj=s.J.objetivo();s.g.hide_viewport=s.obj is None
                if s.obj:s.g.location=G2B(s.obj[:3])
                s.area.header_text_set(f'  🥷 altura {s.J.y:.1f} m   ·   WASD mover · Espacio saltar · Mayús esquivar · E gancho{" (bola rosa)" if s.obj else ""} · rueda acercar · R inicio · Esc salir (deja el cursor 3D donde estás)')
            s.camara();s.area.tag_redraw()
        return{'RUNNING_MODAL'}

# ---------- probar en el juego ----------
SRV={'s':None,'mapa':b'','raiz':'','cache':{}}
TIPOS={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json','.glb':'model/gltf-binary','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml'}
class Manejador(BaseHTTPRequestHandler):
    def log_message(s,*a):pass
    def do_GET(s):
        ruta=s.path.split('?')[0].lstrip('/') or 'index.html';d=None
        if ruta=='mapas/prueba.json':d=SRV['mapa']
        elif re.fullmatch(r'[\w][\w./-]*',ruta) and '..' not in ruta:
            try:
                if SRV['raiz']:
                    f=os.path.realpath(os.path.join(SRV['raiz'],ruta));raiz=os.path.realpath(SRV['raiz'])
                    if f.startswith(raiz+os.sep) and os.path.isfile(f) and os.path.splitext(f)[1] in TIPOS:
                        with open(f,'rb') as h:d=h.read()
                else:
                    k=SRV['cache'].get(ruta)
                    if k is None or time.time()-k[0]>120:
                        with urllib.request.urlopen(urllib.request.Request(RAW+ruta,headers={'User-Agent':'blender'}),timeout=20) as r:k=SRV['cache'][ruta]=(time.time(),r.read())
                    d=k[1]
            except Exception:d=None
        s.send_response(200 if d is not None else 404);s.send_header('Content-Type',TIPOS.get(os.path.splitext(ruta)[1],'application/octet-stream'));s.send_header('Cache-Control','no-store');s.send_header('Content-Length',str(len(d or b'')));s.end_headers()
        try:s.wfile.write(d or b'')
        except OSError:pass
def servir(J):
    SRV['mapa']=txt(J).encode()
    if SRV['s'] is None:
        for puerto in(8765,8766,8767,0):
            try:SRV['s']=ThreadingHTTPServer(('127.0.0.1',puerto),Manejador);break
            except OSError:continue
        SRV['s'].daemon_threads=True;threading.Thread(target=SRV['s'].serve_forever,daemon=True).start()
    return f'http://127.0.0.1:{SRV["s"].server_address[1]}/index.html?mapa=prueba'
def parar():
    if SRV['s']:SRV['s'].shutdown();SRV['s'].server_close();SRV['s']=None
def raiz_juego(c):
    r=bpy.path.abspath(c.scene.sr_carpeta).strip()
    if r:
        f=os.path.join(r,'index.html')
        if not os.path.isfile(f):raise ValueError('En la carpeta del juego no está index.html')
        with open(f,encoding='utf8') as h:
            if 'mapBad' not in h.read():raise ValueError('Esa copia del juego es vieja y no lee mapas: actualízala o deja la carpeta vacía')
    elif not bpy.app.online_access:raise ValueError('Permite el acceso a internet (Preferencias → Sistema) o elige la carpeta del juego')
    return r
class SR_OT_probar(bpy.types.Operator):
    bl_idname='sr.probar';bl_label='Probar en el juego';bl_description='Abre el juego en el navegador, en el dojo, con este mapa'
    @classmethod
    def poll(cls,c):return bool(piezas())
    def execute(s,c):
        try:
            SRV['raiz']=raiz_juego(c);J,inf=sacar();guarda_informe(c,inf)
            if inf['avisos'] and inf['avisos'][0].startswith('Demasiad'):raise ValueError(inf['avisos'][0])
            u=servir(J);webbrowser.open(u)
        except Exception as e:s.report({'ERROR'},str(e));return{'CANCELLED'}
        s.report({'INFO'},f'{inf["piezas"]} piezas · {u}');return{'FINISHED'}

# ---------- botones ----------
def guarda_informe(c,inf):c.scene.sr_informe=f'{inf["piezas"]} piezas · {inf["cajas"]} cajas · {inf["tri"]} triángulos\n'+'\n'.join(inf['avisos'][:30])
class SR_OT_traer(bpy.types.Operator):
    bl_idname='sr.traer';bl_label='Traer el bosque del juego';bl_description='Abre el bosque de sakura. Sustituye el mapa que tengas abierto en esta escena'
    def invoke(s,c,e):return c.window_manager.invoke_confirm(s,e) if piezas() else s.execute(c)
    def execute(s,c):
        try:
            r=bpy.path.abspath(c.scene.sr_carpeta).strip();f=os.path.join(r,'mapas','bosque.json')
            if r and os.path.isfile(f):
                with open(f,encoding='utf8') as h:J=json.load(h)
            else:
                if not bpy.app.online_access:raise ValueError('Permite el acceso a internet (Preferencias → Sistema) o elige la carpeta del juego')
                with urllib.request.urlopen(urllib.request.Request(RAW+'mapas/bosque.json',headers={'User-Agent':'blender'}),timeout=30) as q:J=json.load(q)
            n=abrir(J)
        except Exception as e:s.report({'ERROR'},str(e));return{'CANCELLED'}
        prepara_vista(c);s.report({'INFO'},f'{n} piezas');return{'FINISHED'}
def prepara_vista(c):
    if c.space_data and c.space_data.type=='VIEW_3D':
        sh=c.space_data.shading
        if sh.type=='SOLID':sh.color_type='VERTEX';sh.wireframe_color_type='OBJECT'  # cajas: verde = camino, rojo = muro
        c.space_data.overlay.show_relationship_lines=False
        c.space_data.clip_end=max(c.space_data.clip_end,500)
class SR_OT_abrir(bpy.types.Operator):
    bl_idname='sr.abrir';bl_label='Abrir .json';bl_description='Abre un mapa guardado. Sustituye el que tengas abierto en esta escena'
    filepath:bpy.props.StringProperty(subtype='FILE_PATH');filter_glob:bpy.props.StringProperty(default='*.json',options={'HIDDEN'})
    def invoke(s,c,e):c.window_manager.fileselect_add(s);return{'RUNNING_MODAL'}
    def execute(s,c):
        try:
            with open(s.filepath,encoding='utf8') as h:n=abrir(json.load(h))
        except Exception as e:s.report({'ERROR'},str(e));return{'CANCELLED'}
        prepara_vista(c);s.report({'INFO'},f'{n} piezas');return{'FINISHED'}
class SR_OT_guardar(bpy.types.Operator):
    bl_idname='sr.guardar';bl_label='Guardar .json';bl_description='Guarda el mapa en el formato del juego, para mandarlo o volver a abrirlo'
    filepath:bpy.props.StringProperty(subtype='FILE_PATH');filter_glob:bpy.props.StringProperty(default='*.json',options={'HIDDEN'})
    check_existing:bpy.props.BoolProperty(default=True,options={'HIDDEN'})
    def invoke(s,c,e):s.filepath=(c.scene.sr_nombre or 'mapa')+'.json';c.window_manager.fileselect_add(s);return{'RUNNING_MODAL'}
    def execute(s,c):
        f=s.filepath if s.filepath.lower().endswith('.json') else s.filepath+'.json';J,inf=sacar();guarda_informe(c,inf)
        with open(f,'w',encoding='utf8') as h:h.write(txt(J))
        s.report({'INFO'},f'{inf["piezas"]} piezas · {os.path.getsize(f)/1e6:.1f} MB');return{'FINISHED'}
class SR_OT_comprobar(bpy.types.Operator):
    bl_idname='sr.comprobar';bl_label='Comprobar';bl_description='Cuenta piezas, cajas y triángulos y avisa de los problemas'
    def execute(s,c):J,inf=sacar();guarda_informe(c,inf);return{'FINISHED'}
class SR_OT_ver(bpy.types.Operator):
    bl_idname='sr.ver';bl_label='Ver';bl_description='Muestra u oculta esta capa';col:bpy.props.StringProperty()
    def execute(s,c):ver(s.col,not visto(s.col));return{'FINISHED'}
class SR_OT_elegir(bpy.types.Operator):
    bl_idname='sr.elegir';bl_label='Elegir la pieza entera';bl_description='De cualquier parte, pasa a la pieza: al moverla va todo con ella';bl_options={'REGISTER','UNDO'}
    def execute(s,c):
        L={pieza_de(o) for o in c.selected_objects}-{None}
        if not L:s.report({'WARNING'},'Elige algo de una pieza');return{'CANCELLED'}
        for o in list(c.selected_objects):o.select_set(False)
        for o in L:o.select_set(True);c.view_layer.objects.active=o
        return{'FINISHED'}
def copia(o,padre,nombres):
    n=o.copy()
    if o.data and rol(o) in('pieza',''):n.data=o.data.copy()
    n.parent=padre
    if padre:n.matrix_parent_inverse=o.matrix_parent_inverse.copy()
    for cl in o.users_collection:cl.objects.link(n)
    for h in o.children:copia(h,n,nombres)
    return n
class SR_OT_duplicar(bpy.types.Operator):
    bl_idname='sr.duplicar';bl_label='Duplicar pieza';bl_description='Copia la pieza con sus colisiones y adornos';bl_options={'REGISTER','UNDO'}
    def execute(s,c):
        L=list({pieza_de(o) for o in c.selected_objects}-{None})
        if not L:s.report({'WARNING'},'Elige una pieza');return{'CANCELLED'}
        N=[copia(o,None,{}) for o in L]
        for o in list(c.selected_objects):o.select_set(False)
        for o in N:o.location.x+=2;o.select_set(True);c.view_layer.objects.active=o
        return{'FINISHED'}
class SR_OT_borrar(bpy.types.Operator):
    bl_idname='sr.borrar';bl_label='Borrar pieza';bl_description='Borra la pieza con sus colisiones y adornos (Ctrl+Z la recupera)';bl_options={'REGISTER','UNDO'}
    def execute(s,c):
        L=list({pieza_de(o) for o in c.selected_objects}-{None})
        for p in L:
            for o in descendientes(p)+[p]:bpy.data.objects.remove(o,do_unlink=True)
        if not L:s.report({'WARNING'},'Elige una pieza');return{'CANCELLED'}
        return{'FINISHED'}
def caja_malla(p):
    """límites de lo que se ve de la pieza, en el espacio de la pieza"""
    W=world(p).inverted();pts=[]
    for o in [p]+descendientes(p):
        if o.type in('MESH','CURVE','SURFACE','FONT','META') and rol(o) in('','pieza'):
            M=W@world(o);pts+=[M@Vector(b) for b in o.bound_box]
    return (Vector([min(q[k] for q in pts) for k in range(3)]),Vector([max(q[k] for q in pts) for k in range(3)])) if pts else (Vector((-.5,-.5,0)),Vector((.5,.5,1)))
def caja_local(p,a,b,camino):
    n=sum(1 for h in descendientes(p) if rol(h)=='caja');c=hijo(p,f'{p.name}.caja{n:03d}','caja',(a+b)/2,[max(.05,(b[k]-a[k])/2) for k in range(3)],m_cubo());c['sr_camino']=camino;c['sr_gancho']=not camino;pinta_caja(c);return c
class SR_OT_pieza(bpy.types.Operator):
    bl_idname='sr.pieza';bl_label='Convertir en pieza';bl_description='Mete en el mapa los objetos elegidos, con una caja de colisión a su medida';bl_options={'REGISTER','UNDO'}
    def execute(s,c):
        n=0;cm=coleccion(COL_MAPA);coleccion(COL_CAJAS)
        for o in list(c.selected_objects):
            if pieza_de(o) or o.type not in('MESH','CURVE','SURFACE','FONT','META') or o.name.startswith('SR_'):continue
            if o.parent and o.parent in c.selected_objects:continue
            o['sr_rol']='pieza';o['sr_tipo']='pieza'
            if o.name not in cm.objects:cm.objects.link(o)
            for cl in list(o.users_collection):
                if cl!=cm:cl.objects.unlink(o)
            caja_local(o,*caja_malla(o),False);n+=1
        if not n:s.report({'WARNING'},'Elige una malla que aún no sea del mapa');return{'CANCELLED'}
        ver(COL_CAJAS,True);s.report({'INFO'},f'{n} pieza(s) nueva(s)');return{'FINISHED'}
class SR_OT_caja(bpy.types.Operator):
    bl_idname='sr.caja';bl_label='Añadir caja';bl_description='Añade a la pieza activa una caja de colisión a su medida; luego muévela y escálala';bl_options={'REGISTER','UNDO'}
    camino:bpy.props.BoolProperty(default=False)
    def execute(s,c):
        p=pieza_de(c.object)
        if not p:s.report({'WARNING'},'Elige una pieza');return{'CANCELLED'}
        ver(COL_CAJAS,True);b=caja_local(p,*caja_malla(p),s.camino)
        for o in list(c.selected_objects):o.select_set(False)
        b.select_set(True);c.view_layer.objects.active=b;return{'FINISHED'}
class SR_OT_auto(bpy.types.Operator):
    bl_idname='sr.auto';bl_label='Colisión desde la malla';bl_description='Cambia las cajas de la pieza por otras que siguen su superficie superior: para rampas, curvas y terreno. No sirve para túneles ni para pasar por debajo';bl_options={'REGISTER','UNDO'}
    celda:bpy.props.FloatProperty(name='Tamaño',default=.6,min=.25,max=3)
    def execute(s,c):
        p=pieza_de(c.object)
        if not p or p.type!='MESH':s.report({'WARNING'},'Elige una pieza con malla');return{'CANCELLED'}
        from mathutils.bvhtree import BVHTree
        c.view_layer.update();dg=c.evaluated_depsgraph_get();M=world(p);ev=p.evaluated_get(dg);me=ev.to_mesh();V=[M@v.co for v in me.vertices];F=[tuple(q.vertices) for q in me.polygons];ev.to_mesh_clear()
        if not F:s.report({'WARNING'},'La malla está vacía');return{'CANCELLED'}
        t=BVHTree.FromPolygons(V,F);a=[min(v[k] for v in V) for k in range(3)];b=[max(v[k] for v in V) for k in range(3)];cel=s.celda
        while math.ceil((b[0]-a[0])/cel)*math.ceil((b[1]-a[1])/cel)>1500:cel*=1.2
        nx,ny=max(1,math.ceil((b[0]-a[0])/cel)),max(1,math.ceil((b[1]-a[1])/cel));sx,sy=(b[0]-a[0])/nx,(b[1]-a[1])/ny;Z={}
        for i in range(nx):
            for j in range(ny):
                h=t.ray_cast(Vector((a[0]+(i+.5)*sx,a[1]+(j+.5)*sy,b[2]+1)),Vector((0,0,-1)))[0]
                if h:Z[i,j]=round(h.z/.05)*.05
        if not Z:s.report({'WARNING'},'No encuentro superficie por arriba');return{'CANCELLED'}
        for h in [h for h in descendientes(p) if rol(h)=='caja']:bpy.data.objects.remove(h,do_unlink=True)
        W=M.inverted();hecho=set();n=0
        for(i,j),z in sorted(Z.items()):
            if(i,j) in hecho:continue
            w=1
            while Z.get((i+w,j))==z and(i+w,j) not in hecho:w+=1
            d=1
            while all(Z.get((i+k,j+d))==z and(i+k,j+d) not in hecho for k in range(w)):d+=1
            for k in range(w):
                for l in range(d):hecho.add((i+k,j+l))
            z0=min(z-.35,max(a[2],z-1.2));x0,x1,y0,y1=a[0]+i*sx,a[0]+(i+w)*sx,a[1]+j*sy,a[1]+(j+d)*sy
            o=hijo(p,f'{p.name}.caja{n:03d}','caja',(0,0,0),(1,1,1),m_cubo());o['sr_camino']=True;o['sr_gancho']=n%4==0;pinta_caja(o)
            o.matrix_parent_inverse=W.copy();o.matrix_basis=Matrix.Translation(((x0+x1)/2,(y0+y1)/2,(z0+z)/2))@Matrix.Diagonal(((x1-x0)/2,(y1-y0)/2,(z-z0)/2,1));n+=1
        ver(COL_CAJAS,True);s.report({'INFO'},f'{n} cajas');return{'FINISHED'}
class SR_OT_marcar(bpy.types.Operator):
    bl_idname='sr.marcar';bl_label='Marcar';bl_description='Cambia qué hacen las cajas elegidas (o todas las de la pieza elegida)';bl_options={'REGISTER','UNDO'}
    que:bpy.props.StringProperty()
    def execute(s,c):
        L=set()
        for o in c.selected_objects:
            if rol(o)=='caja':L.add(o)
            elif rol(o)=='pieza':L|={h for h in descendientes(o) if rol(h)=='caja'}
        for h in L:
            if s.que in('camino','muro'):h['sr_camino']=s.que=='camino'
            else:h['sr_gancho']=s.que=='gancho'
            pinta_caja(h)
        if not L:s.report({'WARNING'},'Elige cajas o una pieza');return{'CANCELLED'}
        c.area.tag_redraw();s.report({'INFO'},f'{len(L)} cajas');return{'FINISHED'}
class SR_OT_trepa(bpy.types.Operator):
    bl_idname='sr.trepa';bl_label='Que trepen los zombis';bl_description='Añade a la pieza una columna por la que suben los zombis';bl_options={'REGISTER','UNDO'}
    def execute(s,c):
        p=pieza_de(c.object)
        if not p:s.report({'WARNING'},'Elige una pieza');return{'CANCELLED'}
        a,b=caja_malla(p);r=max(b[0]-a[0],b[1]-a[1])/2;h=hijo(p,p.name+'.trepa','trepa',((a[0]+b[0])/2,(a[1]+b[1])/2,b[2]),(r,)*3,None,'CIRCLE');h['sr_H']=0.;ver(COL_CAJAS,True);return{'FINISHED'}
class SR_OT_adorno(bpy.types.Operator):
    bl_idname='sr.adorno';bl_label='Adorno';bl_description='Pone un adorno en el cursor 3D, colgado de la pieza elegida (o solo)';bl_options={'REGISTER','UNDO'}
    que:bpy.props.StringProperty()
    def execute(s,c):
        p=pieza_de(c.object) if c.object and c.object.select_get() else None
        if not p:
            p=bpy.data.objects.new(s.que,None);p['sr_rol']='pieza';p['sr_tipo']='farolillo';p.empty_display_size=.4;p.location=c.scene.cursor.location;coleccion(COL_MAPA).objects.link(p)
        h=hijo(p,f'{p.name}.{s.que}',s.que,world(p).inverted()@c.scene.cursor.location,(1.5,1.5,1.12) if s.que=='flor' else(1,1,1),{'flor':m_flor,'farol':m_farol,'colgado':m_colgado}[s.que]())
        if s.que=='colgado':h['sr_cuelga']=.8
        ver(COL_ADORNOS,True);return{'FINISHED'}

class SR_PT_mapas(bpy.types.Panel):
    bl_label='Mapas';bl_space_type='VIEW_3D';bl_region_type='UI';bl_category='Stick Rōnin'
    def draw(s,c):
        L=s.layout;sc=c.scene;hay=bool(piezas());b=L.box();b.operator('sr.traer',icon='IMPORT')
        r=b.row(align=True);r.operator('sr.abrir',icon='FILE_FOLDER');q=r.row();q.enabled=hay;q.operator('sr.guardar',icon='FILE_TICK')
        if not hay:b.label(text='Primero trae el bosque',icon='INFO');b.prop(sc,'sr_carpeta');return
        L.prop(sc,'sr_nombre')
        b=L.box();b.scale_y=1.4;b.operator('sr.pasear',icon='OUTLINER_OB_ARMATURE').desde_cursor=False;b.operator('sr.pasear',text='Recorrer desde el cursor 3D',icon='CURSOR').desde_cursor=True;b.operator('sr.probar',icon='PLAY')
        r=L.row(align=True)
        for n,t,i in((COL_CAJAS,'Colisiones','CUBE'),(COL_ADORNOS,'Adornos','OUTLINER_OB_LIGHT')):r.operator('sr.ver',text=t,icon='HIDE_OFF' if visto(n) else 'HIDE_ON',depress=visto(n)).col=n
        p=pieza_de(c.object);b=L.box();b.label(text=f'Pieza: {p.name}' if p else 'Ninguna pieza elegida',icon='OBJECT_DATA');b.operator('sr.elegir',icon='RESTRICT_SELECT_OFF')
        r=b.row(align=True);r.operator('sr.duplicar',icon='DUPLICATE');r.operator('sr.borrar',icon='TRASH');b.operator('sr.pieza',icon='ADD')
        b=L.box();b.label(text='Colisión',icon='MOD_PHYSICS');r=b.row(align=True);r.operator('sr.caja',text='+ Muro').camino=False;r.operator('sr.caja',text='+ Camino').camino=True;b.operator('sr.auto',icon='MOD_REMESH')
        r=b.row(align=True);r.operator('sr.marcar',text='Muro',icon='CUBE').que='muro';r.operator('sr.marcar',text='Camino',icon='IPO_LINEAR').que='camino'
        r=b.row(align=True);r.operator('sr.marcar',text='Con gancho',icon='HOOK').que='gancho';r.operator('sr.marcar',text='Sin gancho',icon='X').que='sin';b.operator('sr.trepa',icon='TRIA_UP')
        b=L.box();b.label(text='Adornos (en el cursor 3D)',icon='CURSOR');r=b.row(align=True)
        for q,t in(('flor','Flores'),('farol','Farol'),('colgado','Colgado')):r.operator('sr.adorno',text=t).que=q
        b=L.box();b.operator('sr.comprobar',icon='CHECKMARK')
        for i,t in enumerate(sc.sr_informe.split('\n')[:12]):
            if t:b.label(text=t,icon='NONE' if i==0 else 'ERROR')
        L.prop(sc,'sr_carpeta')
CLASES=(SR_OT_pasear,SR_OT_probar,SR_OT_traer,SR_OT_abrir,SR_OT_guardar,SR_OT_comprobar,SR_OT_ver,SR_OT_elegir,SR_OT_duplicar,SR_OT_borrar,SR_OT_pieza,SR_OT_caja,SR_OT_auto,SR_OT_marcar,SR_OT_trepa,SR_OT_adorno,SR_PT_mapas)
def register():
    for k in CLASES:bpy.utils.register_class(k)
    S=bpy.types.Scene;S.sr_nombre=bpy.props.StringProperty(name='Nombre',default='bosque');S.sr_borde=bpy.props.FloatProperty(name='Borde',default=28);S.sr_informe=bpy.props.StringProperty()
    S.sr_carpeta=bpy.props.StringProperty(name='Carpeta del juego',subtype='DIR_PATH',description='Opcional. Vacía = usa la versión de pruebas (dev) de internet')
def unregister():
    parar()
    for k in reversed(CLASES):bpy.utils.unregister_class(k)
    for n in('sr_nombre','sr_borde','sr_informe','sr_carpeta'):delattr(bpy.types.Scene,n)
if __name__=='__main__':register()
