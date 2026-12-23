# Stick Rōnin · junta el esqueleto (ronin_rig.json) y las animaciones elegidas (ronin_clips.json) en models/ronin-clips.js.
# Uso: python ronin_pack.py carpeta_de_mixamo_ronin ../ronin_rig.json ronin_clips.json ../ronin-clips.js
# Cada fotograma: 22 giros (x, y, z en int16; w sale sola) + la cadera (x, y, z). Los ciclos quedan en el sitio y todos empiezan en el mismo
# momento de la zancada (pie izquierdo arriba), para poder mezclar andar, correr y esprintar sin que los pies se crucen.
import json,sys,math,base64,struct,cmath
src,rigf,cfgf,out=sys.argv[1:5];ref=json.load(open(src+'/_ref.json'));rig=json.load(open(rigf));cfg=json.load(open(cfgf));NB=len(ref['bones'])
def qrot(q,v):
    x,y,z,w=q;tx,ty,tz=2*(y*v[2]-z*v[1]),2*(z*v[0]-x*v[2]),2*(x*v[1]-y*v[0]);return[v[0]+w*tx+y*tz-z*ty,v[1]+w*ty+z*tx-x*tz,v[2]+w*tz+x*ty-y*tx]
R=ref['rest'];B=ref['bones']
def foot_y(q,h,s):
    p=[c*ref['leg'] for c in h];ch=['Hips',s+'UpLeg',s+'Leg',s+'Foot']
    for a,b in zip(ch,ch[1:]):
        i=B.index(a);r=qrot(q[i*4:i*4+4],[R[b][k]-R[a][k] for k in range(3)]);p=[p[k]+r[k] for k in range(3)]
    return p[1]
clips={};buf=bytearray();total=0
for name,c in cfg.items():
    d=json.load(open('%s/%s.json'%(src,c['src'])));Q,H=d['q'],d['h'];a,b=c.get('de',0),c.get('a',len(Q)-1);n=b-a;st=c.get('cada',1);loop=c.get('loop',0)
    m={'n':0,'o':len(buf),'dur':round(n/30,4),'loop':loop}
    adv=[H[b][k]-H[a][k] for k in(0,2)];m['adv']=[round(v,4) for v in adv]
    idx=list(range(a,b if loop else b+1,st));shift=0
    if loop and st==1 and name!='guardia':
        f=sum((foot_y(Q[a+i],H[a+i],'Left')-foot_y(Q[a+i],H[a+i],'Right'))*cmath.exp(-2j*math.pi*i/n) for i in range(n));shift=round((-cmath.phase(f)/(2*math.pi)%1)*n)%n
        idx=[a+(i+shift)%n for i in range(n)]
    for j,i in enumerate(idx):
        q=Q[i]
        for k in range(NB):
            x,y,z,w=q[k*4:k*4+4];l=math.sqrt(x*x+y*y+z*z+w*w)*(-1 if w<0 else 1);buf+=struct.pack('<3h',*[max(-32767,min(32767,round(v/l*32767))) for v in(x,y,z)])
        if loop:mx=sum(H[a+t][0]-adv[0]*t/n for t in range(n))/n;mz=sum(H[a+t][2]-adv[1]*t/n for t in range(n))/n;hx=H[i][0]-adv[0]*(i-a)/n-mx;hz=H[i][2]-adv[1]*(i-a)/n-mz
        else:hx=hz=0
        buf+=struct.pack('<3h',*[round(v*8192) for v in(hx,H[i][1],hz)])
    m['n']=len(idx);total+=m['n'];clips[name]=m
js='/* Generado por models/tools/ronin_pack.py: esqueleto del protagonista y sus animaciones de Mixamo. No editar a mano. */\nglobalThis.RONIN='+json.dumps({'K':rig['K'],'skel':rig['skel'],'src':{'rest':[R[b] for b in B],'leg':ref['leg']},'clips':clips,'data':base64.b64encode(bytes(buf)).decode()},separators=(',',':'))+';\n'
open(out,'w',newline='\n').write(js);print(total,'fotogramas',len(js)//1024,'KB');print({k:(v['n'],v['dur'],v['adv']) for k,v in clips.items()})
