# Hombros del rōnin con músculo (31 dic 2026): deltoides, trapecio, pecho y bíceps sobre la malla ya hecha por malla_ronin.py.
# Solo mueve puntos y rehace normales: ni huesos, ni pesos, ni textura, ni triángulos.
# Uso: python models/tools/hombros.py entrada.glb salida.glb        (la entrada tiene que ser la malla SIN músculo)
import json,struct,sys
import numpy as np
SRC,DST=sys.argv[1:3]
b=bytearray(open(SRC,'rb').read());n=struct.unpack('<I',b[12:16])[0];J=json.loads(b[20:20+n]);off=28+n
if J['asset'].get('extras',{}).get('hombros'):sys.exit('esta malla ya tiene los hombros hechos: usa la de antes')
A,V,pr=J['accessors'],J['bufferViews'],J['meshes'][0]['primitives'][0]
def view(i,t,c):
    a=A[i];return np.frombuffer(b,t,a['count']*c,off+V[a['bufferView']].get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,c)
P0,N0,T=view(pr['attributes']['POSITION'],'<f4',3),view(pr['attributes']['NORMAL'],'<f4',3),view(pr['indices'],'<u2',1).reshape(-1,3).astype(int)
_,I=np.unique(np.round(P0/2e-5).astype(int),axis=0,return_inverse=True);I=I.ravel();m=I.max()+1   # puntos sin repetir en las costuras
P=np.zeros((m,3));P[I]=P0;P1=P.copy();F=I[T]
E=np.unique(np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1),axis=0)
ss=lambda a,c,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(c-a),0,1));bell=lambda x,a,p,c:np.where(x<p,ss(a,p,x),1-ss(p,c,x))
nrm=lambda v:v/np.maximum(np.linalg.norm(v,axis=1,keepdims=True),1e-9)
def normals(P):
    f=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]);o=np.zeros_like(P)
    for k in range(3):np.add.at(o,F[:,k],f)
    return nrm(o)
# medidas en espacio del modelo (1 = 1,8 m): hombro, codo
DEL,TRA,PEC,BIC=.0155,.007,.006,.004
N=normals(P);reg=np.zeros(m)
for s in(1,-1):
    S=np.array([.002+.0937*s,.8062,-.0098]);C=np.array([.002+.182*s,.6766,-.0137]);L=np.linalg.norm(C-S);u=(C-S)/L;o=np.array([-u[1]*s,u[0]*s,0]);o/=np.linalg.norm(o)
    r=P1-S;t=r@u/L;q=r-np.outer(r@u,u);d=np.linalg.norm(q,axis=1);h=nrm(q);w=h@o;x=(P1[:,0]-.002)*s
    arm=(d<.075)*ss(.055,.085,x)*(P1[:,1]>.66)
    k=DEL*bell(t,-.42,.16,.74)*(.12+.88*ss(-.45,.55,w))*arm          # deltoides: por fuera, delante y detrás; nada en la axila
    k+=BIC*bell(t,.3,.58,.92)*(.4+.6*np.abs(h[:,2]))*arm             # bíceps y tríceps
    P+=h*k[:,None];reg=np.maximum(reg,(arm>0)*bell(t,-.7,.15,1.05))
    c=TRA*bell(x,.018,.062,.105)*ss(.785,.815,P1[:,1])*ss(-.1,.6,N[:,1]);P[:,1]+=c;reg=np.maximum(reg,c/TRA)        # trapecio
    c=PEC*bell(x,.004,.046,.092)*bell(P1[:,1],.70,.757,.80)*ss(.1,.7,N[:,2]);P[:,2]+=c;reg=np.maximum(reg,c/PEC)      # pecho
# sin alisar después: lo que se suma ya es suave, y alisar puntos tan desiguales sacaba bultos en el brazo
mv=np.linalg.norm(P-P1,axis=1);tc=mv>1e-6;P0[:]=np.where(tc[I][:,None],P[I],P0);n2=normals(P);near=tc.copy()
for i,j in((0,1),(1,0)):near[E[:,i]]|=tc[E[:,j]]
N0[:]=np.where(near[I][:,None],n2[I],N0)
a=A[pr['attributes']['POSITION']];a['min'],a['max']=[float(v) for v in P0.min(0)],[float(v) for v in P0.max(0)];J['asset'].setdefault('extras',{})['hombros']=1
j=json.dumps(J,separators=(',',':')).encode();j+=b' '*(-len(j)%4);rest=bytes(b[20+n:]);open(DST,'wb').write(struct.pack('<4sIII4s',b'glTF',2,20+len(j)+len(rest),len(j),b'JSON')+j+rest)
print('puntos movidos',int(tc.sum()),'de',m,'· máximo',round(mv.max()*180,1),'cm · normales giradas',round(float((n2*normals(P1)).sum(1)[near].min()),2))
