# Stick Ronin · prepara un modelo de Tripo SIN rig con un ESQUELETO PROPIO (jefes: Ō-oni, Karura).
# Uso: blender -b --factory-startup --python prep_rig.py -- malla.glb|fbx rigdef.json salida.glb salida_rig.json [triangulos]
# rigdef.json:
#   RJ: puntos de reposo en coordenadas del JUEGO (x, y arriba, z adelante) y en las unidades del modelo ya colocado (ver 'place')
#   segs: tramos [a,b] o [a,b,[pa,pb]] (con padre: el tramo se ancla en su raíz 'root', que sigue al giro del tramo padre, como los hombros)
#   root: {"a-b":[x,y,z]} raíces de los tramos con padre; names: nombre de cada tramo (solo para leerlo)
#   place: {rotz:grados, height:m, ground:true} giro y escala que se aplican a la malla antes de nada (Tripo: 1 m de alto mirando a -Y)
#   extra: [{"glb":"otra.glb","seg":i}] mallas extra (p. ej. el kanabō) pegadas al 100 % a un tramo
#   center, K, smin, smax, enc, up: se copian al _rig.json (ver zmodel.js)
#   up: {"i": p} el punto p (o [p, q]: la flecha de q a p) fija el giro del tramo i sobre sí mismo · ink: grosor del contorno (1 = normal; jefes gigantes, más)
# malla.json (piezas.py): piezas hechas por código que ya traen su color de paleta y sus tramos ('paint' no hace falta)
# Pesos: un hueso por tramo y pesos automáticos de Blender (calor); si el calor falla en algún vértice, el tramo más cercano.
# Cada vértice guarda en su color (índice del tramo A / enc, índice del tramo B / enc, peso de A), como prep_tripo.py.
import bpy,sys,json,math,mathutils
from mathutils import Vector,Matrix
a=sys.argv[sys.argv.index('--')+1:]
src,rdef,out_glb,out_json=a[0],a[1],a[2],a[3];target=int(a[4]) if len(a)>4 else 0
R=json.load(open(rdef,encoding='utf8'));ENC=R.get('enc',63)
bpy.ops.wm.read_factory_settings(use_empty=True)
PALV={};ALW={};WMAN={}
def imp_piezas(f):
    import bmesh
    V=[];F=[]
    for p in json.load(open(f,encoding='utf8'))['piezas']:
        n0=len(V);bm=bmesh.new();vs=[bm.verts.new((q[0],-q[2],q[1])) for q in p['v']];bm.verts.index_update()
        for c in p['f']:bm.faces.new([vs[i] for i in c])
        bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
        V+=[tuple(v.co) for v in vs];F+=[[n0+v.index for v in c.verts] for c in bm.faces];bm.free()
        for i in range(len(vs)):
            PALV[n0+i]=p['pal']
            if p.get('w'):WMAN[n0+i]=p['w'][i]
            elif p.get('allow'):ALW[n0+i]=p['allow']
    m=bpy.data.meshes.new('piezas');m.from_pydata(V,[],F);m.update();o=bpy.data.objects.new('piezas',m);bpy.context.collection.objects.link(o);return o
def imp(f):
    if f.lower().endswith('.json'):return imp_piezas(f)
    before=set(bpy.data.objects)
    if f.lower().endswith('.fbx'):bpy.ops.import_scene.fbx(filepath=f)
    else:bpy.ops.import_scene.gltf(filepath=f)
    new=[o for o in bpy.data.objects if o not in before]
    ms=[o for o in new if o.type=='MESH']
    for o in new:
        if o.type!='MESH':bpy.data.objects.remove(o)
    bpy.ops.object.select_all(action='DESELECT')
    for o in ms:
        mw=o.matrix_world.copy();o.parent=None;o.data.transform(mw);o.matrix_world=Matrix();o.select_set(True)
    bpy.context.view_layer.objects.active=ms[0]
    if len(ms)>1:bpy.ops.object.join()
    return bpy.context.view_layer.objects.active
mesh=imp(src)
pl=R.get('place',{})
if pl.get('rotz'):mesh.data.transform(Matrix.Rotation(math.radians(pl['rotz']),4,'Z'))
vs=[v.co for v in mesh.data.vertices];mn=Vector([min(v[i] for v in vs) for i in range(3)]);mx=Vector([max(v[i] for v in vs) for i in range(3)])
if pl.get('height'):
    k=pl['height']/(mx.z-mn.z);mesh.data.transform(Matrix.Scale(k,4))
    vs=[v.co for v in mesh.data.vertices];mn=Vector([min(v[i] for v in vs) for i in range(3)]);mx=Vector([max(v[i] for v in vs) for i in range(3)])
if pl.get('ground',True):mesh.data.transform(Matrix.Translation((-(mn.x+mx.x)/2,-(mn.y+mx.y)/2,-mn.z)))
# mallas extra (pegadas a un tramo)
extra_v=0
for ex in R.get('extra',[]):
    o=imp(ex['glb']);n0=len(mesh.data.vertices)
    vg=o.vertex_groups.new(name='EXTRA%d'%ex['seg']);vg.add(list(range(len(o.data.vertices))),1.0,'REPLACE')
    bpy.ops.object.select_all(action='DESELECT');o.select_set(True);mesh.select_set(True);bpy.context.view_layer.objects.active=mesh;bpy.ops.object.join()
# juego (x, y arriba, z adelante) -> Blender (x, -z, y)
B=lambda p:Vector((p[0],-p[2],p[1]))
RJ=R['RJ'];SEGS=R['segs'];ROOT=R.get('root',{})
key=lambda x,y:'%d-%d'%(min(x,y),max(x,y))
arm_d=bpy.data.armatures.new('rig');arm=bpy.data.objects.new('rig',arm_d);bpy.context.collection.objects.link(arm)
bpy.context.view_layer.objects.active=arm;bpy.ops.object.mode_set(mode='EDIT')
for i,sg in enumerate(SEGS):
    s0,s1=sg[0],sg[1];h=B(ROOT[key(s0,s1)]) if len(sg)>2 else B(RJ[s0]);t=B(RJ[s1])
    if (t-h).length<1e-4:t=h+Vector((0,0,.01))
    b=arm_d.edit_bones.new('S%d'%i);b.head=h;b.tail=t;b.use_deform=True
bpy.ops.object.mode_set(mode='OBJECT')
# los vértices de las mallas extra no reciben pesos automáticos: se quitan del cálculo y luego se ponen a mano
ex_groups={vg.name:vg.index for vg in mesh.vertex_groups if vg.name.startswith('EXTRA')}
ex_vert={}
for v in mesh.data.vertices:
    for g in v.groups:
        for nm,gi in ex_groups.items():
            if g.group==gi:ex_vert[v.index]=int(nm[5:])
for nm in list(ex_groups):mesh.vertex_groups.remove(mesh.vertex_groups[nm])
bpy.ops.object.select_all(action='DESELECT');mesh.select_set(True);arm.select_set(True);bpy.context.view_layer.objects.active=arm
bpy.ops.object.parent_set(type='ARMATURE_AUTO')
for m in list(mesh.modifiers):
    if m.type=='ARMATURE':mesh.modifiers.remove(m)
mesh.parent=None
# menos triángulos
tris=sum(len(p.vertices)-2 for p in mesh.data.polygons)
if target and tris>target:
    bpy.ops.object.select_all(action='DESELECT');mesh.select_set(True);bpy.context.view_layer.objects.active=mesh
    # las mallas extra no se tocan al bajar triángulos: grupo 'resto' a 0 en ellas
    rest=mesh.vertex_groups.new(name='resto')
    rest.add([v.index for v in mesh.data.vertices if v.index not in ex_vert],1.0,'REPLACE')
    exg=mesh.vertex_groups.new(name='EXKEEP')
    if ex_vert:exg.add(list(ex_vert),1.0,'REPLACE')
    d=mesh.modifiers.new('dec','DECIMATE');d.ratio=target/tris;d.use_collapse_triangulate=True;d.vertex_group='resto'
    bpy.ops.object.modifier_apply(modifier='dec');mesh.vertex_groups.remove(mesh.vertex_groups['resto'])
    # tras bajar triángulos los índices cambian: las mallas extra se reconocen por su grupo
    gi=mesh.vertex_groups['EXKEEP'].index;old=ex_vert;ex_vert={}
    segs_ex=sorted(set(old.values()))
    for v in mesh.data.vertices:
        if any(g.group==gi and g.weight>.5 for g in v.groups):ex_vert[v.index]=segs_ex[0] if len(segs_ex)==1 else None
    mesh.vertex_groups.remove(mesh.vertex_groups['EXKEEP'])
else:
    if 'EXKEEP' in mesh.vertex_groups:mesh.vertex_groups.remove(mesh.vertex_groups['EXKEEP'])
# 'paint': reparte las CARAS en colores de la paleta 'pal' (va en el canal alfa) y, con 'allow', limita sus tramos. Regla: {pal, y:[..], z:[..], ax:[|x|], whole}
# whole: se mira el centro de la pieza suelta entera en vez del de la cara. Gana la primera regla que encaja. Los bordes entre colores se cortan.
import bmesh
if R.get('paint'):
    bm=bmesh.new();bm.from_mesh(mesh.data);bm.verts.ensure_lookup_table()
    w=bm.copy();bmesh.ops.remove_doubles(w,verts=w.verts,dist=1e-5);w.verts.ensure_lookup_table();cen={};seen=set()
    for v in w.verts:
        if v in seen:continue
        st=[v];seen.add(v);c=[]
        while st:
            x=st.pop();c.append(x)
            for e in x.link_edges:
                y=e.other_vert(x)
                if y not in seen:seen.add(y);st.append(y)
        mid=Vector([(min(q.co[k] for q in c)+max(q.co[k] for q in c))/2 for k in range(3)])
        for q in c:cen[tuple(round(t,4) for t in q.co)]=mid
    def rule(f):
        fc=f.calc_center_median();pc=cen.get(tuple(round(t,4) for t in f.verts[0].co),fc)
        for i,Z in enumerate(R['paint']):
            p=pc if Z.get('whole') else fc;t=lambda n,x:n not in Z or Z[n][0]<=x<=Z[n][1]
            if t('y',p.z) and t('z',-p.y) and t('ax',abs(p.x)):return i
        return -1
    ru={f:rule(f) for f in bm.faces};pl_=lambda f:R['paint'][ru[f]]['pal'] if ru[f]>=0 else 0
    bmesh.ops.split_edges(bm,edges=[e for e in bm.edges if len(e.link_faces)==2 and pl_(e.link_faces[0])!=pl_(e.link_faces[1])])
    bm.verts.index_update()
    for f in bm.faces:
        for v in f.verts:
            PALV[v.index]=pl_(f);al=R['paint'][ru[f]].get('allow') if ru[f]>=0 else None
            if al:ALW[v.index]=al
    bm.to_mesh(mesh.data);w.free();bm.free();print('paleta:',{k:list(PALV.values()).count(k) for k in set(PALV.values())})
# pesos -> color
gname={vg.index:vg.name for vg in mesh.vertex_groups}
me=mesh.data
if 'zm' in me.color_attributes:me.color_attributes.remove(me.color_attributes['zm'])
ca=me.color_attributes.new(name='zm',type='FLOAT_COLOR',domain='POINT')
def nearest_seg(p):
    best=(1e9,0)
    for i,sg in enumerate(SEGS):
        s0,s1=sg[0],sg[1];h=B(ROOT[key(s0,s1)]) if len(sg)>2 else B(RJ[s0]);t=B(RJ[s1]);d=t-h;L=d.length or 1e-6
        u=max(0,min(1,(p-h).dot(d)/(L*L)));q=h+d*u;dd=(p-q).length
        if dd<best[0]:best=(dd,i)
    return best[1]
# pesos por distancia (si el calor falla en muchos vértices, o rigdef 'weights':'dist'): el tramo más cercano y, si está cerca, el vecino
# (comparten un punto) más cercano; la mezcla va de 50/50 en la frontera a 100 % a 'blend' de distancia
ADJ=[set(j for j,t in enumerate(SEGS) if j!=i and (set(t[:2])&set(sg[:2]))) for i,sg in enumerate(SEGS)]
for x,y in R.get('adj',[]):ADJ[x].add(y);ADJ[y].add(x)  # vecinos sin punto común (cuerpo con cuello, patas, alas…)
BL=R.get('blend',.03);RAD=R.get('rad',[0]*len(SEGS))
def seg_d(p,i):
    sg=SEGS[i];s0,s1=sg[0],sg[1];h=B(ROOT[key(s0,s1)]) if len(sg)>2 else B(RJ[s0]);t=B(RJ[s1]);d=t-h;L=d.length or 1e-6
    u=max(0,min(1,(p-h).dot(d)/(L*L)));return (p-(h+d*u)).length-RAD[i]  # 'rad': grosor de cada tramo (los anchos ganan a los finos)
# 'zones': vértices que por el color de la textura y la altura solo pueden ir a ciertos tramos (melena, taparrabos):
# {lum:[a,b], sat:[a,b], hue:[a,b], y:[a,b], z:[a,b], allow:[tramos]} (y arriba, z adelante, en coordenadas del juego)
import colorsys
def vert_colors():
    im=next((n.image for m in me.materials if m and m.use_nodes for n in m.node_tree.nodes if n.type=='TEX_IMAGE' and n.image and any(l.to_socket.name=='Base Color' for l in n.outputs[0].links)),None)
    if not im or not me.uv_layers:return None
    W,H=im.size;px=list(im.pixels);uv=me.uv_layers.active.data;out={}
    for l in me.loops:
        u,v=uv[l.index].uv;i=(min(H-1,int((v%1)*H))*W+min(W-1,int((u%1)*W)))*4
        out[l.vertex_index]=colorsys.rgb_to_hsv(*px[i:i+3])
    return out
NB=R.get('nbase',len(SEGS))  # los tramos a partir de aquí son de adornos: no atraen vértices del cuerpo
VC=vert_colors() if R.get('zones') else None;zc=[0]*len(R.get('zones',[]))
def allowed(v):
    if v.index in ALW:return ALW[v.index]
    if not VC or v.index not in VC:return None
    h,sa,lu=VC[v.index];P=(v.co.z,-v.co.y)
    for k,Z in enumerate(R['zones']):
        t=lambda n,x:n not in Z or Z[n][0]<=x<=Z[n][1]
        if t('hue',h) and t('sat',sa) and t('lum',lu) and t('y',P[0]) and t('z',P[1]):zc[k]+=1;return Z['allow']
    return None
def dist_w(p,al=None):
    ds=[(seg_d(p,i) if al is None or i in al else 1e9) if i<NB else 2e9 for i in range(len(SEGS))];i=min(range(len(ds)),key=lambda k:ds[k])
    nb=[j for j in ADJ[i] if ds[j]<1e8];
    if not nb:return (i,i,1.0)
    j=min(nb,key=lambda k:ds[k]);t=(ds[j]-ds[i])/BL
    return (i,j,.5+.5*min(1,t))
heat_ok=sum(1 for v in me.vertices if any(gname.get(g.group,'').startswith('S') for g in v.groups))
use_dist=R.get('weights')=='dist' or heat_ok<.5*len(me.vertices)
print('pesos:', 'distancia' if use_dist else 'calor', 'calor en',heat_ok,'de',len(me.vertices))
miss=0
for v in me.vertices:
    if v.index in WMAN:ia,ib,wa=WMAN[v.index];ca.data[v.index].color=(ia/ENC,ib/ENC,wa,1.0);continue
    if use_dist and not (v.index in ex_vert and ex_vert[v.index] is not None):
        ia,ib,wa=dist_w(v.co,allowed(v));ca.data[v.index].color=(ia/ENC,ib/ENC,wa,1.0);continue
    if v.index in ex_vert and ex_vert[v.index] is not None:ca.data[v.index].color=(ex_vert[v.index]/ENC,ex_vert[v.index]/ENC,1.0,1.0);continue
    acc={}
    for g in v.groups:
        nm=gname.get(g.group,'')
        if nm.startswith('S') and nm[1:].isdigit():acc[int(nm[1:])]=acc.get(int(nm[1:]),0)+g.weight
    if not acc or sum(acc.values())<1e-4:miss+=1;acc={nearest_seg(v.co):1.0}
    top=sorted(acc.items(),key=lambda kv:-kv[1])[:2]
    ia,wa=top[0];ib,wb=top[1] if len(top)>1 else (ia,0)
    t=wa+wb;wa=wa/t if t>0 else 1
    ca.data[v.index].color=(ia/ENC,ib/ENC,wa,1.0)
if PALV:
    for v in me.vertices:c=ca.data[v.index].color;ca.data[v.index].color=(c[0],c[1],c[2],PALV.get(v.index,0)/63)
if R.get('props'):
    import os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));import adornos
    bpy.ops.object.select_all(action='DESELECT');np_=0
    for V_,F_,nm,pal in getattr(adornos,R['props'])():
        m_=bpy.data.meshes.new('p');m_.from_pydata([B(v) for v in V_],[],F_);m_.update()
        b_=bmesh.new();b_.from_mesh(m_);bmesh.ops.recalc_face_normals(b_,faces=b_.faces);b_.to_mesh(m_);b_.free()
        i_=R['names'].index(nm);c_=m_.color_attributes.new(name='zm',type='FLOAT_COLOR',domain='POINT')
        for d_ in c_.data:d_.color=(i_/ENC,i_/ENC,1.0,pal/63)
        o_=bpy.data.objects.new('p',m_);bpy.context.collection.objects.link(o_);o_.select_set(True);np_+=len(F_)
    mesh.select_set(True);bpy.context.view_layer.objects.active=mesh;bpy.ops.object.join();me=mesh.data;ca=me.color_attributes['zm']
    print('adornos: caras',np_)
me.color_attributes.active_color=ca
print('zonas por color:',zc)
for vg in list(mesh.vertex_groups):mesh.vertex_groups.remove(vg)
TEX=R.get('tex',0)  # >0: conserva la textura de Tripo a ese tamaño (px) y las UV; 0: sin textura (el juego pone el color)
if TEX:
    for im in bpy.data.images:
        if im.size[0]>TEX:im.scale(TEX,TEX)
else:
    for m in bpy.data.materials:
        if m.use_nodes:
            for n in list(m.node_tree.nodes):
                if n.type=='TEX_IMAGE':m.node_tree.nodes.remove(n)
mesh.name='boss_body';bpy.data.objects.remove(arm)
bpy.ops.object.select_all(action='DESELECT');mesh.select_set(True);bpy.context.view_layer.objects.active=mesh
kw=dict(filepath=out_glb,export_format='GLB',use_selection=True,export_animations=False,export_skins=False,export_morph=False,export_materials='EXPORT' if TEX else 'NONE')
if TEX:kw.update(export_image_format='JPEG',export_jpeg_quality=85)
try:bpy.ops.export_scene.gltf(**kw,export_vertex_color='ACTIVE')
except TypeError:bpy.ops.export_scene.gltf(**kw,export_colors=True)
out={'RJ':RJ,'root':ROOT,'segs':SEGS,'enc':ENC,'tris':sum(len(p.vertices)-2 for p in me.polygons)}
if TEX:out['tex']=1
for k in('center','K','smin','smax','names','pal','up','ink'):
    if k in R:out[k]=R[k]
json.dump(out,open(out_json,'w'))
print('OK',out_glb,'vertices',len(me.vertices),'tris',out['tris'],'sin pesos de calor',miss,'extra',len(ex_vert))
