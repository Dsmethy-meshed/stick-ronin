# YA NO SE USA (27 dic 2026): el kanabō del Ō-oni sale de models/src/kanabo/kanabo_gen.py. Este es el de antes.
# Stick Ronin · kanabō (porra de hierro con pinchos) de baja poligonalidad para el Ō-oni. Sale a lo largo de +Z (juego: +Y), 1 de largo:
# mango en 0, punta en 1. Uso: blender -b --factory-startup --python make_kanabo.py -- salida.glb
import bpy,bmesh,sys,math
out=sys.argv[sys.argv.index('--')+1:][0]
bpy.ops.wm.read_factory_settings(use_empty=True)
bm=bmesh.new();N=8
# perfil: (altura, radio)
prof=[(0,.03),(.05,.04),(.08,.03),(.32,.042),(.40,.075),(.92,.095),(.99,.07),(1,.0)]
rings=[]
for z,r in prof:
    rings.append([bm.verts.new((r*math.cos(2*math.pi*i/N+math.pi/N),r*math.sin(2*math.pi*i/N+math.pi/N),z)) for i in range(N)])
for a,b in zip(rings,rings[1:]):
    for i in range(N):bm.faces.new((a[i],a[(i+1)%N],b[(i+1)%N],b[i]))
bm.faces.new(list(reversed(rings[0])))
# pinchos: pirámides de 4 caras en la cabeza
for k,z in enumerate([.48,.6,.72,.84]):
    for i in range(N):
        a=2*math.pi*i/N+(math.pi/N if k%2 else 0);r=.075+(.095-.075)*(z-.4)/.52
        c=(r*math.cos(a),r*math.sin(a),z);d=(math.cos(a),math.sin(a),0);t=(-math.sin(a),math.cos(a),0);s=.018
        base=[bm.verts.new((c[0]+t[0]*s*u+0,c[1]+t[1]*s*u,c[2]+s*w)) for u,w in((-1,-1),(1,-1),(1,1),(-1,1))]
        tip=bm.verts.new((c[0]+d[0]*.05,c[1]+d[1]*.05,c[2]))
        for j in range(4):bm.faces.new((base[j],base[(j+1)%4],tip))
me=bpy.data.meshes.new('kanabo');bm.to_mesh(me);o=bpy.data.objects.new('kanabo',me);bpy.context.collection.objects.link(o)
for p in me.polygons:p.use_smooth=False
o.select_set(True);bpy.context.view_layer.objects.active=o
bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',use_selection=True,export_materials='NONE')
print('OK',out,len(me.polygons))
