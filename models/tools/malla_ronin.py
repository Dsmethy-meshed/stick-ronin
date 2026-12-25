# Stick Rōnin · rehace la malla y los pesos del protagonista para que se deforme bien (25 dic 2026; ficha 02-DOCS/wiki/ftd/ronin-deformaciones.md).
# Uso: blender -b --factory-startup --python malla_ronin.py -- player_ronin.glb ronin_rig.json salida.glb salida_rig.json
#   ronin_rig.json: el que escribió prep_ronin.py (los 22 huesos no cambian; aquí se añaden los de ayuda y el reparto de cada vértice).
# Qué hace, en la pose en T (ahí las articulaciones están rectas y es fácil medir):
#   1. suaviza y añade puntos en brazos, tronco y pantalón (la malla de Tripo es muy basta) y corta anillos completos en hombros, codos, muñecas,
#      cintura y rodillas: al doblar, la piel se reparte entre varios anillos en vez de quebrarse en triángulos sueltos;
#   2. calcula los pesos por geometría (hasta 4 huesos por vértice) en vez de usar los automáticos;
#   3. baja los brazos y cierra los puños conservando el volumen (esa es la forma de reposo).
# Huesos de ayuda (los coloca SRRIG.helpers): brazo/antebrazo/muslo SIN giro sobre sí mismos (así el giro se reparte a lo largo del miembro, no se
# estrangula en la articulación), bajo del pantalón (acompaña a la espinilla y cae con la gravedad), melena y puntas del fajín.
import bpy,bmesh,sys,os,json,math,mathutils
sys.dont_write_bytecode=True;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));import pose_rest,puno
src,rig_in,out_glb,out_json=sys.argv[sys.argv.index('--')+1:][:4]
rig=json.load(open(rig_in));B=rig['skel']['bones'];NB=len(B);I={b:i for i,b in enumerate(B)}
HELP=['LeftArm0','RightArm0','LeftForeArm0','RightForeArm0','LeftUpLeg0','RightUpLeg0','LeftHem','RightHem','Hair','Sash'];ALL=B+HELP;IX={b:i for i,b in enumerate(ALL)}
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=src)
for o in list(bpy.data.objects):
    if o.type=='MESH' and not o.vertex_groups:bpy.data.objects.remove(o)
arm=next(o for o in bpy.data.objects if o.type=='ARMATURE');mesh=next(o for o in bpy.data.objects if o.type=='MESH')
arm.animation_data_clear()
for pb in arm.pose.bones:pb.matrix_basis=mathutils.Matrix()
bpy.context.view_layer.update();mx=lambda n:'mixamorig:'+n
V=mathutils.Vector;g=lambda v:V((v.x,v.z,-v.y));H={b:g(arm.matrix_world@arm.pose.bones[mx(b)].head) for b in B}   # x: su izquierda, y arriba, z delante
def bone_of(n):
    b=arm.data.bones.get(n)
    while b and b.name[10:] not in I:b=b.parent
    return b.name[10:] if b else 'Hips'
GN={vg.index:vg.name for vg in mesh.vertex_groups};own={i:bone_of(n) for i,n in GN.items()}
mesh.data.transform(mesh.matrix_world);mw=mesh.matrix_world.copy();mesh.parent=None;mesh.matrix_world=mathutils.Matrix()
bm=bmesh.new();bm.from_mesh(mesh.data);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5)
dl=bm.verts.layers.deform.active;il=bm.verts.layers.int.new('isla')
# --- piezas sueltas: 0 y 6 pies, 1 cuerpo con pantalón, 2 y 7 espinillas, 3 fajín, 4 y 5 melena, 8 y 9 puntas del fajín, 10 nudo
bm.verts.ensure_lookup_table();seen=set();k=0
for v in bm.verts:
    if v in seen:continue
    st=[v];seen.add(v)
    while st:
        x=st.pop();x[il]=k
        for e in x.link_edges:
            y=e.other_vert(x)
            if y not in seen:seen.add(y);st.append(y)
    k+=1
assert k==11,k
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(min(1,max(0,(x-a)/(b-a))));P=lambda v:g(v.co)
b2=lambda v:V((v.x,-v.z,v.y))
def srcw(v):
    o={}
    for gi,w in v[dl].items():o[own[gi]]=o.get(own[gi],0)+w
    t=sum(o.values()) or 1;return {b:w/t for b,w in o.items()}
ARMB=[(s+'Arm',s+'ForeArm',s+'Hand') for s in('Left','Right')]
hand=lambda v:max(srcw(v).get('LeftHand',0),srcw(v).get('RightHand',0))
soft=lambda v:v[il]==1 and hand(v)<.05 and P(v).y<H['Neck'].y+.005   # brazos, tronco y pantalón: ni manos, ni cabeza
# --- 1a. más puntos donde los triángulos son grandes, con curvatura
for lim in(.034,.03):
    es=[e for e in bm.edges if e.verts[0][il] in(1,3) and e.calc_length()>lim and all(soft(v) or v[il]==3 for v in e.verts)]
    bmesh.ops.subdivide_edges(bm,edges=es,cuts=1,smooth=.55,use_grid_fill=False);bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>3])
# --- 1b. suavizado sin encoger (Taubin) en los brazos y el tronco: quita los bultos de codo y hombro
A=[v for v in bm.verts if soft(v) and P(v).y>.62]
for it in range(8):
    f=.45 if it%2==0 else -.47;new={}
    for v in A:
        if v.is_boundary:continue
        n=[e.other_vert(v).co for e in v.link_edges];new[v]=v.co+(sum(n,V())/len(n)-v.co)*f
    for v,c in new.items():v.co=c
# --- 1b2. brazos con forma de brazo: la malla de Tripo tiene bultos (codo y antebrazo). Por cada tramo se mide su centro y su grosor medios y se llevan a un
# perfil suave (hombro, bíceps, codo, antebrazo, muñeca); el relieve alrededor del brazo se conserva
def prof(t,K=((0,.036),(.17,.033),(.30,.0305),(.46,.0245),(.53,.0245),(.66,.0285),(.80,.0232),(.93,.0182),(1,.0182))):
    for (a,x),(b,y) in zip(K,K[1:]):
        if t<=b:return (x+(y-x)*ss(a,b,t))*.88
    return K[-1][1]*.88
for s,sg in(('Left',1),('Right',-1)):
    x0,x1=H[s+'Arm'].x*sg,H[s+'Hand'].x*sg;L=x1-x0;vs=[v for v in bm.verts if v[il]==1 and P(v).x*sg>x0-.02 and P(v).x*sg<x1+.03 and P(v).y>.7];Q=[(P(v).x*sg-x0)/L for v in vs]
    def mean(f,t,w):
        a=[math.exp(-((q-t)/w)**2) for q in Q];return sum((f[i]*a[i] for i in range(len(vs))),0*f[0])/sum(a)
    C=[V((0,P(v).y,P(v).z)) for v in vs];N=60;cs=[mean(C,i/N,.035) for i in range(N+1)];cw=[mean(C,i/N,.16) for i in range(N+1)];at=lambda T,q:(lambda x:T[min(N,int(x))].lerp(T[min(N,int(x)+1)],x-int(x)) if isinstance(T[0],V) else T[min(N,int(x))])(min(1,max(0,q))*N)
    R=[(c-at(cs,q)).length for c,q in zip(C,Q)];rs=[mean(R,i/N,.03) for i in range(N+1)]
    print(s,'grosor',[round(rs[i],4) for i in range(0,N+1,5)])
    for v,q,c in zip(vs,Q,C):
        k=ss(.06,.22,q)*(1-ss(.94,1.03,q));m=at(cs,q);n=m.lerp(at(cw,q),.8*k)+(c-m)*(1+(prof(q)/at(rs,q)-1)*.85*k);v.co=b2(V((P(v).x,n.y,n.z)))
# --- 1c. anillos completos en las articulaciones
def rings(sel,co,no,offs):
    for d in offs:
        fs=[f for f in bm.faces if sel(f)];geom=set(fs)|{e for f in fs for e in f.edges}|{v for f in fs for v in f.verts}
        bmesh.ops.bisect_plane(bm,geom=list(geom),dist=.0015,plane_co=co+no*d,plane_no=no)
cen=lambda f:g(f.calc_center_median())
for s,sg in(('Left',1),('Right',-1)):
    for j,offs in((s+'Arm',(-.012,.012,.036,.06)),(s+'ForeArm',(-.036,-.024,-.012,0,.012,.024,.036)),(s+'Hand',(-.03,-.014))):
        rings(lambda f,x=H[j].x*sg:f.verts[0][il]==1 and abs(cen(f).x*sg-x)<.14 and cen(f).y>.7 and cen(f).x*sg>.07,b2(H[j]),V((sg,0,0)),offs)
    kn=H[s+'Leg'];ax=b2((H[s+'Foot']-kn).normalized())
    rings(lambda f:f.verts[0][il] in(1,2,7) and cen(f).x*sg>0 and abs(cen(f).y-kn.y)<.14,b2(kn),ax,(-.075,-.05,-.025,0,.025,.05,.075))
rings(lambda f:f.verts[0][il]==1 and abs(cen(f).x)<.1 and .55<cen(f).y<.8,V((0,0,.655)),V((0,0,1)),(-.045,-.022,0,.022,.045,.07))
bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>3])
# --- 1d. fuera astillas: aristas diminutas y triángulos planos
for it in range(3):
    bad=[e for e in bm.edges if e.calc_length()<.0045 and all(soft(v) for v in e.verts) and not any(v.is_boundary for v in e.verts)];used=set();pick=[]
    for e in sorted(bad,key=lambda e:e.calc_length()):
        if any(v in used for v in e.verts):continue
        pick.append(e);[used.update(q.verts) for v in e.verts for q in v.link_edges]
    if not pick:break
    bmesh.ops.collapse(bm,edges=pick,uvs=True)
bmesh.ops.dissolve_degenerate(bm,edges=bm.edges,dist=1e-5);bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>3])
# voltea diagonales de triángulos muy estirados (sin cruzar costuras de textura)
uv=bm.loops.layers.uv.active
def seam(e):
    if len(e.link_loops)!=2:return True
    a,b=e.link_loops;return (a[uv].uv-b.link_loop_next[uv].uv).length>1e-4 or (a.link_loop_next[uv].uv-b[uv].uv).length>1e-4
bmesh.ops.beautify_fill(bm,faces=[f for f in bm.faces if all(soft(v) for v in f.verts)],edges=[e for e in bm.edges if all(soft(v) for v in e.verts) and not seam(e) and e.calc_face_angle(9)<.35],method='ANGLE')
bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>3])
# la parte de arriba de las espinillas va siempre tapada por el pantalón: fuera (asomaba por detrás de la rodilla al doblarla)
bmesh.ops.delete(bm,geom=[f for f in bm.faces if f.verts[0][il] in(2,7) and cen(f).y>H['LeftLeg'].y-.075],context='FACES')
# --- 1d. manos: fuera las de Tripo; en su lugar el puño de puno.py, cosido al anillo de la muñeca
ml=bm.verts.layers.int.new('mano');uv=bm.loops.layers.uv.active;SK=rig['skel']
def skin_uv():   # un punto de piel de la textura para toda la mano (color liso: los pliegues los da la forma)
    im=next(i for i in bpy.data.images if i.size[0]);w,h=im.size;px=im.pixels[:];c=[]
    for f in bm.faces:
        if all(hand(v)>.9 for v in f.verts):
            u=sum((l[uv].uv for l in f.loops),mathutils.Vector((0,0)))/len(f.loops);j=(min(h-1,int(u.y%1*h))*w+min(w-1,int(u.x%1*w)))*4;c.append((sum(px[j:j+3]),tuple(u)))
    c.sort();return mathutils.Vector(c[int(len(c)*.7)][1])
SUV=skin_uv()
def fist(s,sg):
    hx=H[s+'Hand'];cut=hx.x*sg-.006;co,no=b2(V((cut*sg,hx.y,hx.z))),b2(V((sg,0,0)))
    G0=[f for f in bm.faces if f.verts[0][il]==1 and max(P(v).x*sg for v in f.verts)>cut-.03 and P(f.verts[0]).y>.6];ge=set(G0)|{e for f in G0 for e in f.edges}|{v for f in G0 for v in f.verts}
    bmesh.ops.bisect_plane(bm,geom=list(ge),dist=2e-4,plane_co=co,plane_no=no)
    bmesh.ops.delete(bm,geom=[v for v in bm.verts if v[il]==1 and P(v).x*sg>cut+3e-4 and P(v).y>.6],context='VERTS')
    ring=[e for e in bm.edges if e.is_boundary and all(v[il]==1 and abs(P(v).x*sg-cut)<4e-4 and P(v).y>.6 for v in e.verts)];rv={v for e in ring for v in e.verts}
    c=sum((P(v) for v in rv),V((0,0,0)))/len(rv);r=sum((P(v)-c).length for v in rv)/len(rv)
    A=mathutils.Quaternion([SK['A'][I[s+'Hand']][k] for k in(3,0,1,2)]);gt=V((puno.AGARRE[0]*sg,)+puno.AGARRE[1:]);SK['grip'][0 if sg>0 else 1]=[round(q,5) for q in A.inverted()@gt]   # el agarre de siempre estaba a 10 cm de la muñeca: mano de gigante
    pts,fc=puno.malla((gt.x*sg,gt.y,gt.z),(c.y-hx.y,c.z-hx.z),r)
    m2=bpy.data.meshes.new('puno');m2.from_pydata([tuple(b2(V((hx.x+q[0]*sg,hx.y+q[1],hx.z+q[2])))) for q in pts],[],fc);ob=bpy.data.objects.new('puno',m2);bpy.context.collection.objects.link(ob)
    t=ob.modifiers.new('s','SMOOTH');t.factor=.4;t.iterations=2
    t=ob.modifiers.new('d','DECIMATE');t.ratio=TRI_MANO/(2*len(fc));m3=bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    b=bmesh.new();b.from_mesh(m3);x1=cut+.004
    bmesh.ops.bisect_plane(b,geom=b.verts[:]+b.edges[:]+b.faces[:],dist=2e-4,plane_co=b2(V((x1*sg,0,0))),plane_no=no,clear_inner=True)
    bmesh.ops.recalc_face_normals(b,faces=b.faces);b.normal_update()
    f0=max(b.faces,key=lambda f:f.calc_center_median().z)   # la cara más alta (dorso) tiene que mirar hacia arriba
    if f0.normal.z<0:bmesh.ops.reverse_faces(b,faces=b.faces)
    mp={v:bm.verts.new(v.co) for v in b.verts};nf=[bm.faces.new([mp[v] for v in f.verts]) for f in b.faces if len({mp[v] for v in f.verts})>2]
    for v in mp.values():v[il]=1;v[ml]=1
    r2=[e for f in nf for e in f.edges if e.is_boundary];r2=list(dict.fromkeys(r2))
    br=bmesh.ops.bridge_loops(bm,edges=ring+r2)['faces'];br=bmesh.ops.triangulate(bm,faces=br)['faces']
    for f in nf+br:
        f.smooth=True;f.material_index=0
        for l in f.loops:l[uv].uv=SUV

    zn=[v for v in bm.verts if v[il]==1 and P(v).y>.6 and -.016<P(v).x*sg-cut<.012]   # la costura se alisa: ni escalón ni estrangulamiento
    for _ in range(4):
        n={v:sum((e.other_vert(v).co for e in v.link_edges),V((0,0,0)))/len(v.link_edges) for v in zn}
        for v,c1 in n.items():v.co=v.co.lerp(c1,.5)
    c2=sum((P(v) for v in rv if v.is_valid),V((0,0,0)))/len(rv)
    for v in zn:   # el alisado encoge: se recupera el grosor
        w=1-abs((P(v).x*sg-cut+.002)/.014)
        if w>0:q=P(v);v.co=b2(V((q.x,c2.y+(q.y-c2.y)*(1+.16*w),c2.z+(q.z-c2.z)*(1+.16*w))))
    print(s,'puño',len(nf),'costura',len(ring),len(r2),len(br),'radio',round(r,4),'agarre',[round(q,4) for q in gt]);b.free();bpy.data.objects.remove(ob)
TRI_MANO=900
fist('Left',1);fist('Right',-1)
# --- 2. pesos
yH=[H[b].y for b in('Spine','Spine1','Spine2')];SP=['Hips','Spine','Spine1','Spine2']
def spine(y,k=1):
    c=[1]+[ss(h-.034,h+.034,y) for h in yH]+[0];return {SP[i]:(c[i]-c[i+1])*k for i in range(4) if c[i]-c[i+1]>1e-5}
def add(o,b,w):
    if w>1e-5:o[b]=o.get(b,0)+w
def limb(o,s,a,b,c,p,k,w,tw,end,hem=None):   # reparte k entre los dos huesos de un miembro: a→b→c, codo o rodilla de ancho w, giro repartido
    A0,B0,C0=H[s+a],H[s+b],H[s+c];u=(B0-A0);v=(C0-B0);t=(p-A0).dot(u)/u.length_squared;q=(p-B0).dot(v.normalized());d=(p-B0).dot(((u.normalized()+v.normalized())).normalized())
    e=ss(-w,w,d);tt=ss(.15,.9,t);add(o,s+a+'0',k*(1-e)*(1-tt));add(o,s+a,k*(1-e)*tt)
    if hem:add(o,s+hem,k*e);return
    h=ss(v.length-.03,v.length+.004,q) if end else 0;r=ss(.12,.85,q/v.length) if tw else 1
    if tw:add(o,s+b+'0',k*e*(1-h)*(1-r))
    add(o,s+b,k*e*(1-h)*r);add(o,s+c,k*e*h)
W={}
for v in bm.verts:
    p=P(v);i=v[il];w0=srcw(v);o={}
    if v[ml]:limb(o,'Left' if p.x>0 else 'Right','Arm','ForeArm','Hand',p,1,.03,True,True)
    elif i in(4,5):
        h=.75*(1-ss(.80,.895,p.y));add(o,'Head',1-h);add(o,'Hair',h)
    elif i in(0,6):o=dict(w0)
    elif i in(2,7):limb(o,'Left' if i==7 else 'Right','UpLeg','Leg','Foot',p,1,.045,False,False)
    elif i in(8,9,10):
        h=0 if i==10 else 1-ss(.50,.585,p.y)
        for b,w in spine(p.y,1-h).items():add(o,b,w)
        add(o,'Sash',h)
    elif i==3:
        l=(.85 if p.z>0 else .6)*(1-ss(.40,.55,p.y));f=ss(-.055,.055,p.x)
        for b,w in spine(p.y,1-l).items():add(o,b,w)
        add(o,'LeftUpLeg0',l*f);add(o,'RightUpLeg0',l*(1-f))
    elif p.y<.60 and abs(p.x)<.3:   # pantalón
        l=1-ss(.44,.565,p.y);wd=.004+.034*ss(.33,.42,p.y);f=ss(-wd,wd,p.x-.002)
        for b,w in spine(p.y,1-l).items():add(o,b,w)
        limb(o,'Left','UpLeg','Leg','Foot',p,l*f,.062,False,False,'Hem');limb(o,'Right','UpLeg','Leg','Foot',p,l*(1-f),.062,False,False,'Hem')
    else:   # tronco, brazos, cuello y cabeza: cuánto es de cada parte lo dice el modelo de Tripo; cómo se reparte dentro, la geometría
        ar=[sum(w0.get(b,0) for b in q) for q in ARMB];low=sum(w0.get(b,0) for b in SP)+sum(w for b,w in w0.items() if 'Leg' in b)
        for b in('LeftShoulder','RightShoulder','Neck','Head'):add(o,b,w0.get(b,0))
        for b,w in spine(p.y,low).items():add(o,b,w)
        for s,k in zip(('Left','Right'),ar):
            if k>1e-4:limb(o,s,'Arm','ForeArm','Hand',p,k,.03,True,True)
    W[v]=o
# suaviza los pesos sobre la malla (hombros, pecho y cintura más; manos y cabeza nada)
def smooth(sel,n,f):
    vs=[v for v in bm.verts if sel(v)]
    for _ in range(n):
        N={}
        for v in vs:
            o={};nb=[e.other_vert(v) for e in v.link_edges]
            for x in nb:
                for b,w in W[x].items():o[b]=o.get(b,0)+w/len(nb)
            N[v]={b:W[v].get(b,0)*(1-f)+o.get(b,0)*f for b in set(o)|set(W[v])}
        W.update(N)
smooth(lambda v:soft(v) and P(v).y>.70 and abs(P(v).x)<.2,7,.6);smooth(lambda v:soft(v) or v[il]==3,2,.5)
smooth(lambda v:v[il]==1 and .28<P(v).y<.52 and abs(P(v).x)<.075,10,.6)   # entrepierna: es una sola tela entre las dos piernas y se tensa toda, no solo la costura
for v in bm.verts:
    t=sorted(W[v].items(),key=lambda e:-e[1])[:4];s=sum(w for _,w in t);W[v]=[(b,w/s) for b,w in t if w/s>.004];s=sum(w for _,w in W[v]);W[v]=[(b,w/s) for b,w in W[v]]
# --- 3. reposo: puños cerrados y brazos bajados, conservando volumen
bm.verts.index_update();WL=[W[v] for v in bm.verts];HV=[None]*len(bm.verts);ISL=[v[il] for v in bm.verts]
me=mesh.data;bm.to_mesh(me);bm.free()
if me.has_custom_normals:
    bpy.context.view_layer.objects.active=mesh;bpy.ops.mesh.customdata_custom_splitnormals_clear()
for p in me.polygons:p.use_smooth=True
for e in me.edges:e.use_edge_sharp=False
for vg in list(mesh.vertex_groups):mesh.vertex_groups.remove(vg)
VG={}
def put(n,i,w):
    if n not in VG:VG[n]=mesh.vertex_groups.new(name=n)
    VG[n].add([i],w,'ADD')
PARENT={'LeftHem':'LeftLeg','RightHem':'RightLeg','Hair':'Head','Sash':'Hips'};real=lambda b:PARENT.get(b,b.rstrip('0'))
for i,l in enumerate(WL):
    if HV[i]:
        for gi,w in HV[i].items():put(GN[gi],i,w)
    else:
        for b,w in l:put(mx(real(b)),i,w)
for m in list(mesh.modifiers):mesh.modifiers.remove(m)
mo=mesh.modifiers.new('a','ARMATURE');mo.object=arm;mo.use_deform_preserve_volume=True
pose_rest.apply_rest_pose(arm,apose=50,fist=82,thumb_wrap=True);bpy.context.view_layer.update();pose_rest.bake_pose(mesh)
# --- salida: los 4 huesos en el color del vértice (índice/63) y 3 de los 4 pesos en dos juegos de coordenadas de textura (el cuarto es lo que falta hasta 1).
# (El exportador de Blender pone en blanco el primer color si se le piden todos; por eso los pesos no van en un segundo color.)
me=mesh.data
for c in list(me.color_attributes):me.color_attributes.remove(c)
c0=me.color_attributes.new(name='zm',type='FLOAT_COLOR',domain='POINT')
for i,l in enumerate(WL):WL[i]=l=l+[(l[0][0],0)]*(4-len(l));c0.data[i].color=[IX[b]/63 for b,_ in l]
me.color_attributes.active_color=c0
for n,j in(('w1',(1,2)),('w2',(3,3))):
    me.uv_layers.new(name=n);d=me.uv_layers[n].data
    for l in me.loops:w=WL[l.vertex_index];d[l.index].uv=(w[j[0]][1],1-w[j[1]][1])   # el exportador da la vuelta a la V
for im in bpy.data.images:
    if im.size[0]>512:im.scale(512,512)
for vg in list(mesh.vertex_groups):mesh.vertex_groups.remove(vg)
for n in('isla','mano'):
    if me.attributes.get(n):me.attributes.remove(me.attributes[n])
mesh.name='ronin_body';bpy.data.objects.remove(arm);bpy.ops.object.select_all(action='DESELECT');mesh.select_set(True)
bpy.ops.export_scene.gltf(filepath=out_glb,export_format='GLB',use_selection=True,export_animations=False,export_skins=False,export_morph=False,export_materials='EXPORT',export_image_format='JPEG',export_jpeg_quality=85,export_vertex_color='ACTIVE')
R=rig['segs'][:NB];S=lambda b:R[I[real(b)]];rig['segs']=R+[S(b) for b in HELP];rig['enc']=63;rig['nw']=4;rig['tris']=len(me.polygons)
rig['skel']['help']={'names':HELP,'hair':[.002,.935,-.035],'sash':[.045,.578,.062]}
json.dump(rig,open(out_json,'w'),separators=(',',':'))
print('OK vertices',len(me.vertices),'triangulos',len(me.polygons),'por pieza',[ISL.count(i) for i in range(11)])
