# Stick Rōnin · puño del protagonista, modelado por código (lo usa malla_ronin.py). La mano de Tripo era una pala con los dedos rotos.
# Forma: suma de cápsulas (metacarpos, cuatro dedos de tres falanges y pulgar) fundidas entre sí, alrededor de un mango de MANGO de radio que cruza la palma en
# diagonal, como al empuñar una espada. Ejes de la mano izquierda en T: x hacia los dedos, y hacia el dorso, z hacia el pulgar (la hoja sale por ahí). Origen: la muñeca.
import math, numpy as np
MANGO=.0112                       # radio del mango (unidades del modelo; ×1,8 = metros)
AGARRE=(.0435,-.0125,.0040)    # centro del mango medido desde la muñeca, con la mano izquierda en T
EJE=np.array([.545,0,.839])       # el mismo de AGARRE en src/engine/ronin-rig.js
FR=.0074                          # radio de un dedo
def _cap(p,a,b,ra,rb):
    a,b=np.array(a),np.array(b);d=b-a;t=np.clip(((p-a)@d)/max(d@d,1e-12),0,1);return np.linalg.norm(p-a-t[...,None]*d,axis=-1)-(ra+(rb-ra)*t)
def _u(a,b,k):   # unión suave
    h=np.clip(.5+.5*(b-a)/k,0,1);return b+(a-b)*h-k*h*(1-h)
def malla(G,wr,rw,paso=.0011):
    """G: centro del mango; wr=(y,z): centro de la muñeca; rw: su radio. Devuelve puntos y caras (cuadriláteros y triángulos) de la mano izquierda."""
    import openvdb
    G=np.array(G);e1=np.array([1.,0,0])-EJE*EJE[0];e1/=np.linalg.norm(e1);e2=np.array([0,1.,0]);R=MANGO+FR
    at=lambda o,g,k:G+EJE*o+(e1*math.cos(math.radians(g))+e2*math.sin(math.radians(g)))*R*k
    lo=np.array([-.034,G[1]-.040,-.050]);hi=np.array([G[0]+.052,.030,.060]);n=np.ceil((hi-lo)/paso).astype(int)
    p=np.stack(np.meshgrid(*[lo[i]+paso*np.arange(n[i]) for i in range(3)],indexing='ij'),-1)
    W=np.array([0,wr[0],wr[1]])
    # antebrazo y dorso: cuatro metacarpos muy fundidos
    s=_cap(p,W+[-.05,0,0],W+[.004,0,0],rw,rw*.98);F=[(.0196,1.0),(.0066,1.06),(-.0066,1.0),(-.0188,.88)];palm=None
    for o,k in F:
        kn=at(o,70,1.10);b=W+np.array([.009,.0005,o*.5]);m=_cap(p,b,kn-np.array([.001,.0016,0]),rw*.74,FR*1.18*k);palm=m if palm is None else _u(palm,m,.008)
    # talón de la mano (lado del meñique), almohadilla del pulgar y la piel entre el pulgar y el índice
    palm=_u(palm,_cap(p,W+[.010,-.003,-.006],at(-.013,176,1.10),.0098,.0084),.006)
    palm=_u(palm,_cap(p,W+[.009,-.003,.005],at(.0165,168,1.15),.0104,.0088),.007)
    palm=_u(palm,_cap(p,at(.0205,164,1.18),at(.0205,104,1.12),.0066,.0060),.006)
    s=_u(s,palm,.009)
    # dedos enrollados al mango: nudillo, media falange, nudillo… (los nudillos sobresalen un poco)
    fing=None
    for o,k in F:
        q=[(70,1.12,1.14),(32,1.08,1.0),(-6,1.13,1.06),(-46,1.06,.97),(-84,1.08,1.0),(-120,1.02,.94),(-150,.98,.88)];f=None
        for (g0,k0,r0),(g1,k1,r1) in zip(q,q[1:]):
            c=_cap(p,at(o,g0,k0),at(o*.985,g1,k1),FR*k*r0,FR*k*r1);f=c if f is None else _u(f,c,.0014)
        fing=f if fing is None else _u(fing,f,.0009)
    s=_u(s,fing,.0032)
    # pulgar: nace junto a la muñeca, rodea el mango por el otro lado y se cierra sobre el índice y el corazón
    q=[(W+np.array([.009,-.003,.009]),.0104),(at(.0215,178,1.22),.0096),(at(.0240,-146,1.34),.0088),(at(.0190,-104,1.60),.0084),(at(.0110,-66,1.74),.0072)];th=None
    for (a,ra),(b,rb) in zip(q,q[1:]):
        c=_cap(p,a,b,ra,rb);th=c if th is None else _u(th,c,.0022)
    s=_u(s,th,.0018)
    g=openvdb.FloatGrid(background=1.0);g.copyFromArray(s.astype(np.float32));pts,tri,quad=g.convertToPolygons(isovalue=0.0,adaptivity=0.0)
    return np.asarray(pts,float)*paso+lo,[list(map(int,q)) for q in quad]+[list(map(int,q)) for q in tri]
