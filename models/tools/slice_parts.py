# Stick Ronin · trocea y tapa un modelo enemigo en 11 PIEZAS RÍGIDAS independientes (1 hueso por vértice, cero estiramientos al cortar).
# Uso: blender -b --factory-startup --python slice_parts.py -- entrada.glb salida.glb salida_rig.json [triangulos] [mesh=otra.glb] [cap=#6e1018] [nocap]
# - Hereda la misma asignación de huesos y transferencia LOD (mesh=otra.glb) que prep_tripo.py.
# - Cada cara se asigna a 1 solo tramo (0..10) por peso dominante, con suavizado de islas sueltas.
# - Separa las 11 piezas sin compartir vértices entre tramos distintos.
# - Tapa los bordes abiertos del corte con caras cerradas y color de paleta (pal=1, carmesí tinta) para que cada miembro cortado y cabeza decapitada sea sólido.
# - Guarda "rigid": true y "pal": [null, "#6e1018"] en salida_rig.json para que zmodel.js use el shader rápido ZM_RIGID (1 sola matriz por vértice).
import bpy, bmesh, sys, json, mathutils

a = sys.argv[sys.argv.index('--') + 1:]
src, out_glb, out_json = a[0], a[1], a[2]
target = 1500
lod_mesh = None
cap_col = None
do_cap = True
for t in a[3:]:
    if t.isdigit():
        target = int(t)
    elif t.startswith('mesh='):
        lod_mesh = t[5:]
    elif t.startswith('cap='):
        cap_col = t[4:]
    elif t == 'nocap':
        do_cap = False

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
for o in list(bpy.data.objects):
    if o.type == 'MESH' and not o.vertex_groups:
        bpy.data.objects.remove(o)

arm = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]
mesh = [o for o in bpy.data.objects if o.type == 'MESH'][0]
arm.animation_data_clear()
for pb in arm.pose.bones:
    pb.matrix_basis = mathutils.Matrix()
bpy.context.view_layer.update()

B = arm.data.bones
M = arm.matrix_world
MIX = 'mixamorig:Hips' in B
def mx(n): return 'mixamorig:' + n
def H(n): return M @ arm.pose.bones[n].head
def T(n): return M @ arm.pose.bones[n].tail

SEG = {
    'Hip': (3, 2), 'Pelvis': (3, 2), 'Waist': (3, 2), 'BoneRoot': (3, 2),
    'Spine01': (2, 1), 'Spine02': (2, 1), 'L_Clavicle': (2, 1), 'R_Clavicle': (2, 1),
    'NeckTwist01': (1, 0), 'NeckTwist02': (1, 0), 'Head': (1, 0), 'FacialBone': (1, 0), 'L_Eye': (1, 0), 'R_Eye': (1, 0),
    'L_Upperarm': (1, 4), 'L_UpperarmTwist01': (1, 4), 'L_UpperarmTwist02': (1, 4), 'L_ElbowShareBone': (4, 5), 'L_Forearm': (4, 5), 'L_ForearmTwist01': (4, 5), 'L_ForearmTwist02': (4, 5), 'L_Hand': (4, 5),
    'R_Upperarm': (1, 6), 'R_UpperarmTwist01': (1, 6), 'R_UpperarmTwist02': (1, 6), 'R_ElbowShareBone': (6, 7), 'R_Forearm': (6, 7), 'R_ForearmTwist01': (6, 7), 'R_ForearmTwist02': (6, 7), 'R_Hand': (6, 7),
    'L_Thigh': (3, 8), 'L_ThighTwist01': (3, 8), 'L_ThighTwist02': (3, 8), 'L_KneeShareBone': (8, 9), 'L_Calf': (8, 9), 'L_CalfTwist01': (8, 9), 'L_CalfTwist02': (8, 9), 'L_Foot': (8, 9), 'L_ToeBase': (8, 9),
    'R_Thigh': (3, 10), 'R_ThighTwist01': (3, 10), 'R_ThighTwist02': (3, 10), 'R_KneeShareBone': (10, 11), 'R_Calf': (10, 11), 'R_CalfTwist01': (10, 11), 'R_CalfTwist02': (10, 11), 'R_Foot': (10, 11), 'R_ToeBase': (10, 11),
}
if MIX:
    SEG = {
        mx('Hips'): (3, 2), mx('Spine'): (3, 2), mx('Spine1'): (2, 1), mx('Spine2'): (2, 1),
        mx('LeftShoulder'): (1, 4), mx('RightShoulder'): (1, 6),
        mx('Neck'): (1, 0), mx('Head'): (1, 0), mx('HeadTop_End'): (1, 0),
        mx('LeftArm'): (1, 4), mx('LeftForeArm'): (4, 5), mx('LeftHand'): (4, 5),
        mx('RightArm'): (1, 6), mx('RightForeArm'): (6, 7), mx('RightHand'): (6, 7),
        mx('LeftUpLeg'): (3, 8), mx('LeftLeg'): (8, 9), mx('LeftFoot'): (8, 9), mx('LeftToeBase'): (8, 9), mx('LeftToe_End'): (8, 9),
        mx('RightUpLeg'): (3, 10), mx('RightLeg'): (10, 11), mx('RightFoot'): (10, 11), mx('RightToeBase'): (10, 11), mx('RightToe_End'): (10, 11),
    }

def segOf(name):
    b = B.get(name)
    while b and b.name not in SEG:
        b = b.parent
    if b:
        return SEG[b.name]
    if MIX and ('LeftHand' in name or 'RightHand' in name):
        return (4, 5) if 'LeftHand' in name else (6, 7)
    if '_Hand' in name or name[2:] in ('Index1', 'Index2', 'Index3', 'Mid1', 'Mid2', 'Mid3', 'Ring1', 'Ring2', 'Ring3', 'Pinky1', 'Pinky2', 'Pinky3', 'Thumb1', 'Thumb2', 'Thumb3'):
        return (4, 5) if name.startswith('L_') else (6, 7)
    return (3, 2)

g = lambda v: [round(v.x, 4), round(v.z, 4), round(-v.y, 4)]
if MIX:
    RJ = [(H(mx('Head')) + H(mx('HeadTop_End'))) / 2, H(mx('Neck')), H(mx('Spine1')), H(mx('Hips')),
          H(mx('LeftForeArm')), H(mx('LeftHand')), H(mx('RightForeArm')), H(mx('RightHand')),
          H(mx('LeftLeg')), H(mx('LeftFoot')), H(mx('RightLeg')), H(mx('RightFoot'))]
    ROOT = {'1-4': H(mx('LeftArm')), '1-6': H(mx('RightArm')), '3-8': H(mx('LeftUpLeg')), '3-10': H(mx('RightUpLeg'))}
else:
    RJ = [(H('Head') + T('Head')) / 2, H('NeckTwist01'), H('Spine01'), H('Hip'),
          H('L_Forearm'), H('L_Hand'), H('R_Forearm'), H('R_Hand'),
          H('L_Calf'), H('L_Foot'), H('R_Calf'), H('R_Foot')]
    ROOT = {'1-4': H('L_Upperarm'), '1-6': H('R_Upperarm'), '3-8': H('L_Thigh'), '3-10': H('R_Thigh')}

for m in list(mesh.modifiers):
    if m.type == 'ARMATURE':
        mesh.modifiers.remove(m)

if lod_mesh:
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=lod_mesh)
    new = [o for o in bpy.data.objects if o not in before and o.type == 'MESH']
    bpy.ops.object.select_all(action='DESELECT')
    for o in new:
        o.select_set(True)
    bpy.context.view_layer.objects.active = new[0]
    if len(new) > 1:
        bpy.ops.object.join()
    tgt = bpy.context.view_layer.objects.active
    mw = tgt.matrix_world.copy()
    tgt.parent = None
    tgt.data.transform(mw)
    tgt.matrix_world = mathutils.Matrix()
    mw = mesh.matrix_world.copy()
    mesh.parent = None
    mesh.data.transform(mw)
    mesh.matrix_world = mathutils.Matrix()
    for vg_ in mesh.vertex_groups:
        tgt.vertex_groups.new(name=vg_.name)
    dt = tgt.modifiers.new('pesos', 'DATA_TRANSFER')
    dt.object = mesh
    dt.use_vert_data = True
    dt.data_types_verts = {'VGROUP_WEIGHTS'}
    dt.vert_mapping = 'POLYINTERP_NEAREST'
    dt.layers_vgroup_select_src = 'ALL'
    dt.layers_vgroup_select_dst = 'NAME'
    bpy.ops.object.select_all(action='DESELECT')
    tgt.select_set(True)
    bpy.context.view_layer.objects.active = tgt
    bpy.ops.object.modifier_apply(modifier='pesos')
    bpy.data.objects.remove(mesh)
    mesh = tgt

tris = sum(len(p.vertices) - 2 for p in mesh.data.polygons)
bpy.context.view_layer.objects.active = mesh
mesh.select_set(True)
if tris > target:
    d = mesh.modifiers.new('dec', 'DECIMATE')
    d.ratio = min(1.0, target / max(1, tris))
    d.use_collapse_triangulate = True
    bpy.ops.object.modifier_apply(modifier='dec')
else:
    # asegurar triángulos limpios
    tmod = mesh.modifiers.new('tri', 'TRIANGULATE')
    bpy.ops.object.modifier_apply(modifier='tri')

mesh.data.transform(mesh.matrix_world)
mesh.matrix_world = mathutils.Matrix()

ORDER = [(3, 2), (2, 1), (1, 0), (1, 4), (4, 5), (1, 6), (6, 7), (3, 8), (8, 9), (3, 10), (10, 11)]
ORDER_IDX = {pair: idx for idx, pair in enumerate(ORDER)}
gname = {vg.index: vg.name for vg in mesh.vertex_groups}
me = mesh.data

# Pesos de tramo (0..10) por vértice antes de trocear
v_seg_w = []
for v in me.vertices:
    acc = {}
    for ge in v.groups:
        si = ORDER_IDX[segOf(gname[ge.group])]
        acc[si] = acc.get(si, 0.0) + ge.weight
    if not acc:
        acc = {0: 1.0}
    v_seg_w.append(acc)

bm = bmesh.new()
bm.from_mesh(me)
bm.verts.ensure_lookup_table()
bm.edges.ensure_lookup_table()
bm.faces.ensure_lookup_table()

# Asignar 1 tramo dominante por cara en una capa persistente de bmesh
seg_layer = bm.faces.layers.int.new('seg')
for f in bm.faces:
    acc = {}
    for v in f.verts:
        for si, w in v_seg_w[v.index].items():
            acc[si] = acc.get(si, 0.0) + w
    f[seg_layer] = max(acc.items(), key=lambda kv: kv[1])[0]

# Soldar vértices duplicados de costuras UV (Tripo suele exportarlos sueltos): deja la malla estanca para tapar todos los cortes
bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=0.0005)
bm.verts.ensure_lookup_table()
bm.edges.ensure_lookup_table()
bm.faces.ensure_lookup_table()
bm.verts.index_update()
bm.faces.index_update()

face_seg = [f[seg_layer] for f in bm.faces]

# Suavizado de caras sueltas rodeadas por otro tramo (evita dientes de sierra en los cortes)
for _ in range(3):
    changed = 0
    new_seg = list(face_seg)
    for f in bm.faces:
        s0 = face_seg[f.index]
        neigh = {}
        same = 0
        for e in f.edges:
            for nf in e.link_faces:
                if nf is f:
                    continue
                ns = face_seg[nf.index]
                if ns == s0:
                    same += 1
                else:
                    neigh[ns] = neigh.get(ns, 0) + 1
        if same <= 1 and neigh:
            best_s, best_c = max(neigh.items(), key=lambda kv: kv[1])
            if best_c >= 2:
                new_seg[f.index] = best_s
                changed += 1
    face_seg = new_seg
    if not changed:
        break

# Detectar qué aristas originales cruzan un corte entre 2 tramos distintos
seam_edge_keys = set()
for e in bm.edges:
    if len(e.link_faces) >= 2:
        segs = {face_seg[lf.index] for lf in e.link_faces}
        if len(segs) > 1:
            a_i, b_i = e.verts[0].index, e.verts[1].index
            seam_edge_keys.add((a_i, b_i) if a_i < b_i else (b_i, a_i))

# Reconstruir las 11 piezas rígidas independientes (cero vértices compartidos) + tapas en cortes
bm_out = bmesh.new()
out_meta = []  # lista paralela a bm_out.verts: (seg_idx, pal_idx)
cap_tris_total = 0

for seg_i in range(len(ORDER)):
    faces_s = [f for f in bm.faces if face_seg[f.index] == seg_i]
    if not faces_s:
        continue
    vmap = {}
    def get_v(ov):
        nv = vmap.get(ov.index)
        if nv is None:
            nv = bm_out.verts.new(ov.co)
            vmap[ov.index] = nv
            out_meta.append((seg_i, 0))
        return nv

    # Registrar half-edges dirigidos (u_old -> v_old) para encontrar bucles de borde del corte
    half_edges = set()
    for f in faces_s:
        vs = list(f.verts)
        nvs = [get_v(v) for v in vs]
        try:
            nf = bm_out.faces.new(nvs)
            nf.smooth = True
        except ValueError:
            pass
        nlen = len(vs)
        for k in range(nlen):
            u_i = vs[k].index
            v_i = vs[(k + 1) % nlen].index
            half_edges.add((u_i, v_i))

    if not do_cap:
        continue

    # Aristas de frontera de esta pieza que provenían de un corte entre tramos
    adj_next = {}
    for (u_i, v_i) in half_edges:
        if (v_i, u_i) in half_edges:
            continue  # arista interior de esta pieza
        ek = (u_i, v_i) if u_i < v_i else (v_i, u_i)
        if ek not in seam_edge_keys:
            continue  # agujero preexistente de la malla, no un corte
        adj_next.setdefault(u_i, []).append(v_i)

    # Trazar cadenas/bucles de borde y tapar cada bucle con un abanico hacia su centroide
    used_edges = set()
    for start_u, nexts in adj_next.items():
        for start_v in nexts:
            if (start_u, start_v) in used_edges:
                continue
            loop = [start_u, start_v]
            used_edges.add((start_u, start_v))
            cur = start_v
            guard = 0
            while guard < 512:
                guard += 1
                cands = [w for w in adj_next.get(cur, []) if (cur, w) not in used_edges]
                if not cands:
                    break
                nxt = cands[0]
                used_edges.add((cur, nxt))
                if nxt == start_u:
                    break
                if nxt in loop:
                    break
                loop.append(nxt)
                cur = nxt
            if len(loop) < 3:
                continue
            pts = [bm.verts[idx].co for idx in loop]
            center = sum(pts, mathutils.Vector((0.0, 0.0, 0.0))) / len(pts)
            dists = [(p - center).length for p in pts]
            rad = sum(dists) / len(pts)
            max_r = max(dists)
            # Evita tapar aberturas gigantes o cóncavas (como bajos de túnica/hakama); solo secciones de articulación
            if rad < 0.003 or rad > 0.11 or max_r > 0.18:
                continue
            cap_pal = 1 if cap_col else 0
            # Receder ligeramente hacia el centroide para que la tapa quede oculta dentro de la articulación si no está cortada
            c_vert = bm_out.verts.new(center)
            out_meta.append((seg_i, cap_pal))
            ring_verts = []
            for p in pts:
                rv = bm_out.verts.new(center.lerp(p, 0.92))
                out_meta.append((seg_i, cap_pal))
                ring_verts.append(rv)
            m = len(ring_verts)
            for k in range(m):
                v0 = ring_verts[k]
                v1 = ring_verts[(k + 1) % m]
                # La cara exterior iba u->v (v0->v1); para cerrar hacia fuera, la tapa va v1->v0->centro
                try:
                    cf = bm_out.faces.new((v1, v0, c_vert))
                    cf.smooth = False
                    cap_tris_total += 1
                except ValueError:
                    pass

bm.free()
bm_out.verts.ensure_lookup_table()
bm_out.faces.ensure_lookup_table()

me_new = bpy.data.meshes.new('zombie_rigid')
bm_out.to_mesh(me_new)
bm_out.free()
mesh.data = me_new

# Guardar atributo de color 'zm': (seg/10, seg/10, 1.0, pal/63)
ca = me_new.color_attributes.new(name='zm', type='FLOAT_COLOR', domain='POINT')
for i, (si, pal_i) in enumerate(out_meta):
    sval = si / 10.0
    ca.data[i].color = (sval, sval, 1.0, pal_i / 63.0)
me_new.color_attributes.active_color = ca

# Limpiar materiales, texturas y grupos de vértices
for m in bpy.data.materials:
    if m.use_nodes:
        for n in list(m.node_tree.nodes):
            if n.type == 'TEX_IMAGE':
                m.node_tree.nodes.remove(n)
for im in list(bpy.data.images):
    bpy.data.images.remove(im)
for vg_ in list(mesh.vertex_groups):
    mesh.vertex_groups.remove(vg_)

mesh.name = 'zombie_body'
bpy.data.objects.remove(arm)
bpy.ops.object.select_all(action='DESELECT')
mesh.select_set(True)
kw = dict(filepath=out_glb, export_format='GLB', use_selection=True, export_animations=False,
          export_skins=False, export_morph=False, export_materials='NONE')
try:
    bpy.ops.export_scene.gltf(**kw, export_vertex_color='ACTIVE')
except TypeError:
    bpy.ops.export_scene.gltf(**kw, export_colors=True)

total_tris = sum(len(p.vertices) - 2 for p in me_new.polygons)
rig_out = {
    'RJ': [g(v) for v in RJ],
    'root': {k: g(v) for k, v in ROOT.items()},
    'tris': total_tris,
    'order': [list(o) for o in ORDER],
    'rigid': True,
}
if do_cap and cap_col:
    rig_out['pal'] = [None, cap_col]
json.dump(rig_out, open(out_json, 'w'))
print('OK_SLICE', out_glb, 'verts', len(me_new.vertices), 'tris', total_tris, 'cap_tris', cap_tris_total, 'rigid', True)
