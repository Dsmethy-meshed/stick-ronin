# Stick Rōnin · saca animaciones de Mixamo (FBX) para el esqueleto de 22 huesos del protagonista.
# Uso: blender -b --factory-startup --python mixamo_ronin.py -- referencia.fbx carpeta_salida a.fbx b.fbx …
#   referencia.fbx = un FBX de Mixamo CON personaje (Ch08_nonPBR.fbx): su pose en T es el cero de todas las animaciones.
# De cada fotograma guarda, a 30 fps:
#   q: giro de cada hueso respecto a la pose en T, en ejes del mundo (no locales: así tronco, brazos y piernas se mezclan por separado)
#   h: posición de la cadera dividida por el largo de la pierna (cadera→rodilla→tobillo), para que valga en otro cuerpo
# Ejes: Blender (Z arriba, el personaje mira a −Y) → juego (Y arriba, mira a +Z, su izquierda en +X): (x, z, −y).
import bpy,sys,os,json
BONES=['Hips','Spine','Spine1','Spine2','Neck','Head','LeftShoulder','LeftArm','LeftForeArm','LeftHand','RightShoulder','RightArm','RightForeArm','RightHand',
       'LeftUpLeg','LeftLeg','LeftFoot','LeftToeBase','RightUpLeg','RightLeg','RightFoot','RightToeBase']
def load(f):
    bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.fbx(filepath=f)
    arm=next(o for o in bpy.data.objects if o.type=='ARMATURE')
    return arm,next(b.name for b in arm.data.bones if b.name.endswith('Hips'))[:-4]
def main(a):
    ref,out,files=a[0],a[1],a[2:];os.makedirs(out,exist_ok=True)
    arm,p=load(ref);M=arm.matrix_world.copy();B=arm.data.bones
    rest={b:(M@B[p+b].matrix_local).to_quaternion().inverted() for b in BONES}
    pos=lambda b:(M@B[p+b].matrix_local).to_translation()
    leg=(pos('LeftUpLeg')-pos('LeftLeg')).length+(pos('LeftLeg')-pos('LeftFoot')).length
    g=lambda v:[round(v.x,4),round(v.z,4),round(-v.y,4)]
    json.dump({'bones':BONES,'leg':leg,'rest':{b:g(pos(b)) for b in BONES+['HeadTop_End','LeftToe_End','RightToe_End']}},open(os.path.join(out,'_ref.json'),'w'))
    for f in files:
        arm,p=load(f);act=max(bpy.data.actions,key=lambda x:x.frame_range[1]-x.frame_range[0]);sc=bpy.context.scene
        f0,f1=int(round(act.frame_range[0])),int(round(act.frame_range[1]));Q=[];H=[]
        for fr in range(f0,f1+1):
            sc.frame_set(fr);M=arm.matrix_world;row=[]
            for b in BONES:
                q=(M@arm.pose.bones[p+b].matrix).to_quaternion()@rest[b];row+=[round(q.x,5),round(q.z,5),round(-q.y,5),round(q.w,5)]
            Q.append(row);h=(M@arm.pose.bones[p+'Hips'].matrix).to_translation()/leg;H.append(g(h))
        n=os.path.splitext(os.path.basename(f))[0];d=os.path.basename(os.path.dirname(f))
        name=(n if d=='raw' else d.split()[0]+'_'+n).replace(' ','_')
        json.dump({'src':d+'/'+n,'fps':sc.render.fps/sc.render.fps_base,'q':Q,'h':H},open(os.path.join(out,name+'.json'),'w'),separators=(',',':'));print('OK',name,len(Q))
main(sys.argv[sys.argv.index('--')+1:])
