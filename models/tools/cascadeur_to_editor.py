# Stick Rōnin · Conversor Cascadeur / Mixamo / Mannequin (FBX o GLB) → clip JSON para editor-cascadeur.html y editor.html
#
# Uso en consola (sin ventana):
#   blender -b --factory-startup --python models/tools/cascadeur_to_editor.py -- animacion.fbx salida.json [weapon=katana] [slot=k1] [step=1] [mode=ensitio|encuerpo|root] [turn] [loop] [name="Mi golpe"]
#
# Soporta esqueletos exportados desde:
#   - Cascadeur (Cascy / Quick Rig / Unreal Mannequin: pelvis, spine_02/chest, neck, head, upperarm_l/r, lowerarm_l/r, hand_l/r, thigh_l/r, calf_l/r, foot_l/r)
#   - Mixamo (mixamorig:Hips / Hips, Spine1/2, Neck, Head, LeftArm/ForeArm/Hand, LeftUpLeg/Leg/Foot)
#   - Tripo (Hip, Spine01, NeckTwist01, Head, L_Upperarm/Forearm/Hand, L_Thigh/Calf/Foot)
#
# Devuelve un JSON {"stickronin": 1, "fecha": ..., "anims": [...]} listo para arrastrar o pegar en editor-cascadeur.html.
import bpy, json, math, os, sys, datetime
from mathutils import Vector

L_HEAD, L_TORSO, CHEST_K, L_ARM, L_LEG = 0.15, 0.55, 0.58, 0.30, 0.47
IDLE_BLADE = [0.1199, -0.3797, 0.9173]
GRIP_D = 0.36

# Tablas de alias por rol semántico (en minúsculas, quitando prefijos tipo mixamorig:)
ALIASES = {
    'hips':    ['hips', 'pelvis', 'hip', 'root_hips', 'bip01_pelvis', 'cc_base_pelvis'],
    'chest':   ['spine2', 'spine_03', 'spine_02', 'chest', 'upper_chest', 'spine02', 'spine01', 'spine1', 'stomach', 'torso'],
    'neck':    ['neck', 'neck_01', 'necktwist01', 'neck_1', 'bip01_neck'],
    'head':    ['head', 'head_01', 'bip01_head'],
    'headtop': ['headtop_end', 'head_end', 'head_top', 'head_tip'],
    'armL':    ['leftarm', 'upperarm_l', 'l_upperarm', 'arm_l', 'leftupperarm', 'upper_arm.l', 'left_arm', 'l_arm'],
    'foreL':   ['leftforearm', 'lowerarm_l', 'l_forearm', 'forearm_l', 'leftlowerarm', 'forearm.l', 'left_forearm', 'l_lowerarm'],
    'handL':   ['lefthand', 'hand_l', 'l_hand', 'wrist_l', 'hand.l', 'left_hand'],
    'armR':    ['rightarm', 'upperarm_r', 'r_upperarm', 'arm_r', 'rightupperarm', 'upper_arm.r', 'right_arm', 'r_arm'],
    'foreR':   ['rightforearm', 'lowerarm_r', 'r_forearm', 'forearm_r', 'rightlowerarm', 'forearm.r', 'right_forearm', 'r_lowerarm'],
    'handR':   ['righthand', 'hand_r', 'r_hand', 'wrist_r', 'hand.r', 'right_hand'],
    'thighL':  ['leftupleg', 'thigh_l', 'l_thigh', 'upperleg_l', 'leftthigh', 'thigh.l', 'left_thigh', 'l_upleg'],
    'calfL':   ['leftleg', 'calf_l', 'l_calf', 'shin_l', 'lowerleg_l', 'leftshin', 'shin.l', 'left_calf', 'l_leg'],
    'footL':   ['leftfoot', 'foot_l', 'l_foot', 'ankle_l', 'foot.l', 'left_foot'],
    'thighR':  ['rightupleg', 'thigh_r', 'r_thigh', 'upperleg_r', 'rightthigh', 'thigh.r', 'right_thigh', 'r_upleg'],
    'calfR':   ['rightleg', 'calf_r', 'r_calf', 'shin_r', 'lowerleg_r', 'rightshin', 'shin.r', 'right_calf', 'r_leg'],
    'footR':   ['rightfoot', 'foot_r', 'r_foot', 'ankle_r', 'foot.r', 'right_foot'],
}

def strip_ns(name):
    n = name.split(':')[-1].strip().lower()
    for pref in ('def-', 'org-', 'mch-', 'cc_base_', 'bip01_', 'bip001_'):
        if n.startswith(pref):
            n = n[len(pref):]
    return n

def map_bones(arm):
    by_clean = {}
    for b in arm.pose.bones:
        c = strip_ns(b.name)
        by_clean.setdefault(c, b.name)
    mapping = {}
    for role, cands in ALIASES.items():
        for cand in cands:
            if cand in by_clean:
                mapping[role] = by_clean[cand]
                break
        if role not in mapping:
            # búsqueda por sufijo/subcadena para prefijos personalizados de Cascadeur
            for cand in cands:
                hit = next((orig for cl, orig in by_clean.items() if cl.endswith(cand)), None)
                if hit:
                    mapping[role] = hit
                    break
    required = [k for k in ALIASES if k != 'headtop']
    missing = [k for k in required if k not in mapping]
    if missing:
        raise RuntimeError(f"Esqueleto no compatible (faltan huesos: {', '.join(missing)}). Huesos vistos: {[b.name for b in arm.pose.bones[:20]]}")
    return mapping

def to_local(v, turn):
    gx, gy, gz = v.x, v.z, -v.y
    if turn:
        gx, gz = -gx, -gz
    return Vector((-gx, gy, gz))

def r4(v):
    return [round(float(c), 4) for c in v]

def sample_pose(arm, bm, turn, k_leg):
    M = arm.matrix_world
    PB = arm.pose.bones
    H = lambda role: to_local(M @ PB[bm[role]].head, turn)
    def top():
        if 'headtop' in bm:
            return H('headtop')
        return to_local(M @ PB[bm['head']].tail, turn)
    d = lambda a, b: (b - a).normalized() if (b - a).length > 1e-6 else Vector((0, 1, 0))
    hips = H('hips')
    pel = Vector((hips.x * k_leg, hips.y * k_leg, hips.z * k_leg))
    chest = pel + d(hips, H('chest')) * (L_TORSO * CHEST_K)
    neck = chest + d(H('chest'), H('neck')) * (L_TORSO * (1.0 - CHEST_K))
    hm = (H('head') + top()) * 0.5
    head = neck + d(H('neck'), hm) * L_HEAD
    out = {'head': head, 'neck': neck, 'pel': pel, 'chest': chest}
    for s in ('L', 'R'):
        e = neck + d(H('arm' + s), H('fore' + s)) * L_ARM
        h = e + d(H('fore' + s), H('hand' + s)) * L_ARM
        kn = pel + d(H('thigh' + s), H('calf' + s)) * L_LEG
        ft = kn + d(H('calf' + s), H('foot' + s)) * L_LEG
        out['e' + s] = e
        out['h' + s] = h
        out['k' + s] = kn
        out['f' + s] = ft
    foot_z = min((M @ PB[bm['footL']].head).z, (M @ PB[bm['footR']].head).z)
    return out, foot_z

def leg_scale(arm, bm):
    M = arm.matrix_world
    B = arm.data.bones
    hl = lambda role: M @ B[bm[role]].head_local
    lm = sum(((hl('thigh' + s) - hl('calf' + s)).length + (hl('calf' + s) - hl('foot' + s)).length) for s in ('L', 'R')) * 0.5
    return (2.0 * L_LEG / lm if lm > 1e-6 else 1.0), min(hl('footL').z, hl('footR').z)

def convert(src, out_json, weapon='katana', slot='none', step=1, mode='root', turn=False, loop=False, name=None, action_name=None):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    ext = os.path.splitext(src)[1].lower()
    if ext == '.fbx':
        bpy.ops.import_scene.fbx(filepath=src)
    elif ext in ('.glb', '.gltf'):
        bpy.ops.import_scene.gltf(filepath=src)
    elif ext == '.dae':
        bpy.ops.wm.collada_import(filepath=src)
    else:
        raise RuntimeError(f'Formato no soportado: {ext} (usa .fbx, .glb o .dae)')

    arm = next((o for o in bpy.data.objects if o.type == 'ARMATURE'), None)
    if not arm:
        raise RuntimeError('No se encontró ningún Armature en ' + src)
    bm = map_bones(arm)

    act = bpy.data.actions.get(action_name) if action_name else (arm.animation_data.action if arm.animation_data and arm.animation_data.action else (bpy.data.actions[0] if bpy.data.actions else None))
    if not act:
        raise RuntimeError('No se encontró ninguna acción animada en ' + src)

    ad = arm.animation_data or arm.animation_data_create()
    for t in ad.nla_tracks:
        t.mute = True
    ad.action = act
    try:
        if hasattr(ad, 'action_slot') and len(getattr(act, 'slots', [])) > 0 and ad.action_slot is None:
            ad.action_slot = act.slots[0]
    except Exception:
        pass

    sc = bpy.context.scene
    fps = sc.render.fps / sc.render.fps_base
    f0, f1 = [int(round(x)) for x in act.frame_range]
    frames = list(range(f0, f1 + 1, max(1, step)))
    if not frames or frames[-1] != f1:
        frames.append(f1)

    k_leg, ank = leg_scale(arm, bm)
    keys = []
    base = None
    last_bl = None
    for f in frames:
        sc.frame_set(f)
        bpy.context.view_layer.update()
        P, foot_z = sample_pose(arm, bm, turn, k_leg)
        grip = P['hR'] - P['hL']
        if grip.length < GRIP_D and grip.length > 1e-4:
            bl = r4(grip.normalized())
        else:
            fa = P['hR'] - P['eR']
            bl = r4(fa.normalized()) if fa.length > 1e-4 else (last_bl or IDLE_BLADE)
        last_bl = bl

        if base is None:
            base = P['pel'].copy()

        root_delta = [0, 0, 0]
        if mode == 'ensitio':
            off = Vector((P['pel'].x, 0, P['pel'].z))
        elif mode == 'root':
            dx = P['pel'].x - base.x
            dz = P['pel'].z - base.z
            off = Vector((P['pel'].x, 0, P['pel'].z))
            root_delta = [round(-dx, 4), 0, round(dz, 4)]
        else:
            off = Vector((base.x, 0, base.z))

        for j in P:
            P[j] = P[j] - off
        up = Vector((0, max(0.0, (foot_z - ank) * k_leg) - min(P['fL'].y, P['fR'].y), 0))
        for j in P:
            P[j] = P[j] + up

        keys.append({
            't': round((f - f0) / fps, 4),
            'ease': 'lin',
            'p': {j: r4(v) for j, v in P.items()},
            'blade': bl,
            'root': root_delta,
            'ry': 0,
        })

    dur = max(0.1, keys[-1]['t'])
    clip_name = (name or os.path.splitext(os.path.basename(src))[0] or act.name)[:60]
    clip = {
        'name': clip_name,
        'dur': round(dur, 4),
        'loop': bool(loop),
        'weapon': weapon,
        'keys': keys,
        'hurt': {'r': 0.3, 'h': 1.8},
        'hits': [],
        'fx': [],
        'slot': slot,
        'live': slot != 'none',
        'src': 'cascadeur',
    }
    payload = {
        'stickronin': 1,
        'fecha': datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%S.000Z'),
        'anims': [clip],
    }
    with open(out_json, 'w', encoding='utf-8') as fh:
        json.dump(payload, fh, ensure_ascii=False, separators=(',', ':'))
    print(f'OK_CASCADEUR {out_json} keys={len(keys)} dur={dur:.3f}s rig_bones={len(bm)}')

if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--') + 1:]
    src, out_json = args[0], args[1]
    kw = {}
    for t in args[2:]:
        if t == 'turn': kw['turn'] = True
        elif t == 'loop': kw['loop'] = True
        elif t.startswith('weapon='): kw['weapon'] = t.split('=', 1)[1]
        elif t.startswith('slot='): kw['slot'] = t.split('=', 1)[1]
        elif t.startswith('step='): kw['step'] = int(t.split('=', 1)[1])
        elif t.startswith('mode='): kw['mode'] = t.split('=', 1)[1]
        elif t.startswith('name='): kw['name'] = t.split('=', 1)[1]
        elif t.startswith('action='): kw['action_name'] = t.split('=', 1)[1]
    convert(src, out_json, **kw)
