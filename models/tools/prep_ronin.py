# Stick Rōnin · prepara el protagonista con su esqueleto de Mixamo de 22 huesos (los dedos van con la mano, que queda en puño).
# Uso: blender -b --factory-startup --python prep_ronin.py -- player_ronin.glb _ref.json salida.glb salida_rig.json [triángulos] [K]
#   _ref.json: lo escribe mixamo_ronin.py (pose en T de Mixamo, el cero de las animaciones).
# Cada vértice guarda en su color los 2 huesos que más lo mueven y la proporción (igual que los demás modelos; ver zmodel.js).
# El reposo de la malla lleva los brazos bajados y los puños cerrados (pose_rest.py). Para que las animaciones de Mixamo valgan tal cual,
# cada hueso de brazos y piernas guarda en 'A' el giro que lo lleva de ese reposo a la pose en T de Mixamo.
import bpy,sys,os,json,mathutils
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));import pose_rest
a=sys.argv[sys.argv.index('--')+1:];src,ref,out_glb,out_json=a[:4];target=int(a[4]) if len(a)>4 else 3200;K=float(a[5]) if len(a)>5 else 1.8
REF=json.load(open(ref));BONES=REF['bones']
PAR=[-1,0,1,2,3,4,3,6,7,8,3,10,11,12,0,14,15,16,0,18,19,20]
# tramo de los 12 puntos del juego al que pertenece cada hueso (para cortes y trozos sueltos)
SEG=[[3,2],[3,2],[2,1],[2,1],[1,0],[1,0],[1,4],[1,4],[4,5],[4,5],[1,6],[1,6],[6,7],[6,7],[3,8],[8,9],[8,9],[8,9],[3,10],[10,11],[10,11],[10,11]]
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=src)
for o in list(bpy.data.objects):
    if o.type=='MESH' and not o.vertex_groups:bpy.data.objects.remove(o)
arm=next(o for o in bpy.data.objects if o.type=='ARMATURE');mesh=next(o for o in bpy.data.objects if o.type=='MESH')
arm.animation_data_clear()
for pb in arm.pose.bones:pb.matrix_basis=mathutils.Matrix()
bpy.context.view_layer.update();mx=lambda n:'mixamorig:'+n
pose_rest.apply_rest_pose(arm,apose=50,fist=82);pose_rest.bake_pose(mesh);bpy.context.view_layer.update()
M=arm.matrix_world;H=lambda n:M@arm.pose.bones[mx(n)].head;g=lambda v:mathutils.Vector((v.x,v.z,-v.y));r4=lambda v:[round(c,4) for c in v]
P={b:g(H(b)) for b in BONES};TOP=g(H('HeadTop_End'))
# giro reposo de la malla → pose en T de Mixamo, por la dirección del hueso
T={k:mathutils.Vector(v) for k,v in REF['rest'].items()};A=[mathutils.Quaternion() for _ in BONES]
for s in('Left','Right'):
    for b,e in((s+'Arm',s+'ForeArm'),(s+'ForeArm',s+'Hand'),(s+'UpLeg',s+'Leg'),(s+'Leg',s+'Foot')):A[BONES.index(b)]=(P[e]-P[b]).rotation_difference(T[e]-T[b])
    A[BONES.index(s+'Hand')]=A[BONES.index(s+'ForeArm')].copy()
# centro del puño (por donde pasa el mango) respecto a la muñeca, en el reposo de la malla
grip=[]
for s in('Left','Right'):
    i=BONES.index(s+'Hand');k=[g(H(s+'HandMiddle%d'%n)) for n in(1,2,3)];grip.append(r4((k[0]+k[1]+k[2])/3-P[s+'Hand']))
for m in list(mesh.modifiers):
    if m.type=='ARMATURE':mesh.modifiers.remove(m)
tris=sum(len(p.vertices)-2 for p in mesh.data.polygons);bpy.context.view_layer.objects.active=mesh;mesh.select_set(True)
hs=[vg.index for vg in mesh.vertex_groups if 'Hand' in vg.name];rest=mesh.vertex_groups.new(name='resto')
for v in mesh.data.vertices:rest.add([v.index],max(0.,1.-min(1.,sum(q.weight for q in v.groups if q.group in hs))),'REPLACE')
d=mesh.modifiers.new('dec','DECIMATE');d.ratio=min(1,target/tris);d.use_collapse_triangulate=True;d.vertex_group='resto'
bpy.ops.object.modifier_apply(modifier='dec');mesh.vertex_groups.remove(mesh.vertex_groups['resto'])
mesh.data.transform(mesh.matrix_world);mesh.matrix_world=mathutils.Matrix();me=mesh.data
def bone_of(n):
    b=arm.data.bones.get(n)
    while b and b.name[len('mixamorig:'):] not in BONES:b=b.parent
    return BONES.index(b.name[len('mixamorig:'):]) if b else 0
gi={vg.index:bone_of(vg.name) for vg in mesh.vertex_groups};N=len(BONES)-1
for c in list(me.color_attributes):me.color_attributes.remove(c)
ca=me.color_attributes.new(name='zm',type='FLOAT_COLOR',domain='POINT');lost=0
for v in me.vertices:
    acc={}
    for q in v.groups:acc[gi[q.group]]=acc.get(gi[q.group],0)+q.weight
    top=sorted(acc.items(),key=lambda e:-e[1])[:2] or [(0,1)];t=sum(acc.values()) or 1;w=sum(e[1] for e in top);lost=max(lost,1-w/t)
    ca.data[v.index].color=(top[0][0]/N,top[-1][0]/N,top[0][1]/w if w else 1,1.)
me.color_attributes.active_color=ca
for im in bpy.data.images:
    if im.size[0]>512:im.scale(512,512)
for vg in list(mesh.vertex_groups):mesh.vertex_groups.remove(vg)
mesh.name='ronin_body';bpy.data.objects.remove(arm);bpy.ops.object.select_all(action='DESELECT');mesh.select_set(True)
bpy.ops.export_scene.gltf(filepath=out_glb,export_format='GLB',use_selection=True,export_animations=False,export_skins=False,export_morph=False,export_materials='EXPORT',export_image_format='JPEG',export_jpeg_quality=82,export_vertex_color='ACTIVE')
ys=[v.co.z for v in me.vertices]
rig={'K':K,'enc':N,'center':3,'segs':SEG,'RJ':[r4(v) for v in((P['Head']+TOP)/2,P['Neck'],P['Spine1'],P['Hips'],P['LeftForeArm'],P['LeftHand'],P['RightForeArm'],P['RightHand'],P['LeftLeg'],P['LeftFoot'],P['RightLeg'],P['RightFoot'])],
 'tris':sum(len(p.vertices)-2 for p in me.polygons),
 'skel':{'bones':BONES,'par':PAR,'head':[r4(P[b]) for b in BONES],'top':r4(TOP),'A':[[round(c,5) for c in(q.x,q.y,q.z,q.w)] for q in A],'grip':grip,'sole':round(min(ys),4)}}
json.dump(rig,open(out_json,'w'),separators=(',',':'))
print('OK vertices',len(me.vertices),'triangulos',rig['tris'],'alto %.3f..%.3f'%(min(ys),max(ys)),'peso perdido max %.2f'%lost,'grip',grip,'A',[round(q.angle*57.3) for q in A])
