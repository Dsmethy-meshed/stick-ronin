(globalThis.SRV||(globalThis.SRV={}))["models/okami-pose.js"]="4c08a299";
/* Stick Rōnin · pose procedural del lobo 狼 (okami). Sin dependencias: sirve en el juego, en páginas de prueba y en Node (tests).
   Regla «codos y rodillas con sentido» (CLAUDE.md, regla 5):
   - huesos de largo FIJO: el IK nunca estira un miembro (el objetivo se acorta si no llega);
   - vector polo por miembro: delanteras con el codo ATRÁS; traseras con la rodilla DELANTE y el corvejón ATRÁS;
   - ángulos con tope (ni rectos del todo ni cerrados del todo);
   - pies clavados en el suelo mientras apoyan (trote en diagonal, sin patinar);
   - cuello, cabeza y cola con muelle y amortiguación.
   Uso: const st=OKAMI.state(); cada paso OKAMI.step(st,dt,velocidad,{crouch,leap,bite}); st.J = 24 puntos LOCALES (x der, y arriba, z adelante, metros).
   Para el mundo: girar por el yaw y sumar la posición (como toW). Los puntos de reposo son los de models/okami_rig.json. */
(function(root){
'use strict';
const NAMES=['pecho','cadera','cuello','cabeza','hocico','hombro_i','codo_i','muneca_i','mano_i','anca_i','rodilla_i','corvejon_i','pata_i',
 'hombro_d','codo_d','muneca_d','mano_d','anca_d','rodilla_d','corvejon_d','pata_d','cola0','cola1','cola2'];
const RJ=[[0,.8,.34],[0,.8,-.4],[0,.9,.46],[0,1.02,.62],[0,.97,.92],[-.11,.78,.36],[-.1155,.5,.28],[-.11,.14,.32],[-.11,.03,.38],
 [-.11,.78,-.42],[-.121,.5,-.3],[-.11,.22,-.52],[-.11,.03,-.46],[.11,.78,.36],[.1155,.5,.28],[.11,.14,.32],[.11,.03,.38],
 [.11,.78,-.42],[.121,.5,-.3],[.11,.22,-.52],[.11,.03,-.46],[0,.8,-.5],[0,.58,-.7],[0,.3,-.84]];
const I={};NAMES.forEach((n,i)=>I[n]=i);
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>Math.sqrt(dot(a,a)),nrm=a=>{const l=len(a)||1;return mul(a,1/l)};
const D=(a,b)=>len(sub(RJ[a],RJ[b]));
// topes de la articulación del medio (grados): nunca recta del todo ni cerrada del todo
const LIM={min:35,max:172};
/* IK de 2 huesos con polo: a = raíz, c = objetivo, pole = dirección hacia la que debe doblarse el medio.
   Devuelve [b, c'] (c' = objetivo acortado/alargado para respetar largos y topes). */
function ik2(a,La,Lb,c,pole){
  const d=sub(c,a);let dl=len(d);const u=dl>1e-9?mul(d,1/dl):[0,-1,0];
  const cmin=Math.sqrt(La*La+Lb*Lb-2*La*Lb*Math.cos(LIM.min*Math.PI/180)),cmax=Math.sqrt(La*La+Lb*Lb-2*La*Lb*Math.cos(LIM.max*Math.PI/180));
  dl=Math.min(cmax,Math.max(cmin,dl));
  const ca=(La*La+dl*dl-Lb*Lb)/(2*La*dl),sa=Math.sqrt(Math.max(0,1-ca*ca));
  let p=sub(pole,mul(u,dot(pole,u)));if(len(p)<1e-6)p=[0,0,1];p=nrm(p);
  const b=add(add(a,mul(u,La*ca)),mul(p,La*sa));return [b,add(a,mul(u,dl))]}
// patas: [raíz, medio, bajo, pie], polo del medio, fase del trote (diagonales juntas)
const LEGS=[
 {j:['hombro_i','codo_i','muneca_i','mano_i'],pole:[0,0,-1],ph:0},   // delantera izq.: codo atrás
 {j:['hombro_d','codo_d','muneca_d','mano_d'],pole:[0,0,-1],ph:.5},
 {j:['anca_i','rodilla_i','corvejon_i','pata_i'],pole:[0,0,1],ph:.5}, // trasera izq.: rodilla delante (el corvejón queda atrás por el metatarso)
 {j:['anca_d','rodilla_d','corvejon_d','pata_d'],pole:[0,0,1],ph:0}];
for(const L of LEGS){const [r,m,b,f]=L.j.map(n=>I[n]);L.i=[r,m,b,f];L.La=D(r,m);L.Lb=D(m,b);L.off=sub(RJ[b],RJ[f]);L.home=RJ[f].slice()}
const DUTY=.62,LIFT=.09,HZ_K=1.15,STRIDE=.4,CROUCH=.05; // apoyo 62 % del ciclo; pasos por segundo ≈ HZ_K·√velocidad+0,6
function state(){const J=RJ.map(p=>p.slice());
  return {J,t:0,ph:0,v:0,head:{y:0,vy:0},tail:[RJ[I.cola1].slice(),RJ[I.cola2].slice()],tailV:[[0,0,0],[0,0,0]],
   feet:LEGS.map(L=>({z:L.home[2],y:L.home[1],plant:true}))}}
/* posturas de ataque (0..1, con muelle): crouch = agazapado antes del salto (el cuerpo baja y las patas se doblan con sus polos),
   leap = en el aire (delanteras estiradas hacia delante, traseras hacia atrás), bite = cuello y hocico hacia delante */
const C01=x=>x>0?(x<1?x:1):0,NO={};
function step(st,dt,speed,o){
  o=o||NO;dt=Math.min(dt,1/20);const pz=st.pz||(st.pz={c:0,l:0,b:0}),kk=Math.min(1,dt*14);
  pz.c+=(C01(o.crouch)-pz.c)*kk;pz.l+=(C01(o.leap)-pz.l)*kk;pz.b+=(C01(o.bite)-pz.b)*Math.min(1,dt*20);const c=pz.c,l=pz.l,b=pz.b;st.t+=dt;st.v+=(Math.max(0,speed)-st.v)*Math.min(1,dt*6);const v=st.v;
  // ritmo: crece con la velocidad, y si el paso no cabe en lo que alcanza la pata (STRIDE), se acelera el ritmo en vez de alargar el paso
  const hz=v>.05?Math.max(HZ_K*Math.sqrt(v)+.6,v*DUTY/STRIDE):0;st.ph=(st.ph+hz*dt)%1;
  const stride=hz>0?v*DUTY/hz:0;  // lo que recorre el cuerpo mientras un pie apoya → el pie, quieto en el mundo
  const crouch=-CROUCH*Math.min(1,v/1.5);  // corriendo baja el cuerpo: las patas se doblan y llegan más lejos
  const J=st.J,bob=crouch+(v>.05?.018*Math.min(1,v/2)*Math.cos(st.ph*4*Math.PI):0),pitch=v>.05?.012*Math.sin(st.ph*2*Math.PI):0;
  // tronco: pecho y cadera con el bote del trote; hombros, ancas y cola0 pegados a ellos
  const ch=add(RJ[I.pecho],[0,bob+pitch-.13*c+.03*l,0]),hp=add(RJ[I.cadera],[0,bob-pitch-.17*c-.03*l,0]);J[I.pecho]=ch;J[I.cadera]=hp;
  for(const n of['hombro_i','hombro_d'])J[I[n]]=add(RJ[I[n]],sub(ch,RJ[I.pecho]));
  for(const n of['anca_i','anca_d','cola0'])J[I[n]]=add(RJ[I[n]],sub(hp,RJ[I.cadera]));
  // patas: el pie apoya (va hacia atrás a la velocidad del cuerpo: quieto en el mundo) o vuela (arco hacia delante)
  LEGS.forEach((L,k)=>{const F=st.feet[k],q=(st.ph+L.ph)%1,h=L.home;
    if(v<=.05){F.z+=(h[2]-F.z)*Math.min(1,dt*8);F.y=h[1];F.plant=true}
    else if(q<DUTY){F.z=h[2]+stride*(.5-q/DUTY);F.y=h[1];F.plant=true}
    else{const s=(q-DUTY)/(1-DUTY);F.z=h[2]+stride*(-.5+s);F.y=h[1]+LIFT*Math.min(1,v/1.5+.4)*Math.sin(Math.PI*s);F.plant=false}
    if(l>0){const lf=k<2?[0,.3,.2]:[0,.24,-.24];F.z+=(h[2]+lf[2]-F.z)*l;F.y+=(h[1]+lf[1]-F.y)*l;if(l>.5)F.plant=false}
    const foot=[h[0],F.y,F.z];
    // el hueso bajo (metatarso/caña) mantiene su largo y su inclinación de reposo; en el aire se recoge un poco
    const tuck=F.plant?0:.35*Math.sin(Math.PI*((q-DUTY)/(1-DUTY)));
    const off=L.off,lo=len(off),ang=Math.atan2(off[2],off[1])+(k<2?-tuck:tuck);
    let low=add(foot,[0,lo*Math.cos(ang),lo*Math.sin(ang)]);
    const pole=add(L.pole,[0,0,0]);const [mid,low2]=ik2(J[L.i[0]],L.La,L.Lb,low,pole);
    const corr=sub(low2,low);J[L.i[1]]=mid;J[L.i[2]]=low2;J[L.i[3]]=add(foot,corr);
    if(J[L.i[3]][1]<.0)J[L.i[3]][1]=0});
  // cuello y cabeza: muelle amortiguado que sigue al bote con retraso (la cabeza "flota")
  const H=st.head,ky=90,cy=14;H.vy+=(-(H.y-bob*.7)*ky-H.vy*cy)*dt;H.y+=H.vy*dt;
  const hy=-.1*c-.04*b,hzz=.05*c+.13*b;
  J[I.cuello]=add(RJ[I.cuello],[0,bob*.8+H.y*.5-.11*c-.02*b,.03*c+.06*b]);J[I.cabeza]=add(RJ[I.cabeza],[0,H.y+hy,hzz]);J[I.hocico]=add(RJ[I.hocico],[0,H.y+hy-.03*b,hzz]);
  // cola: 2 eslabones con muelle hacia su reposo (más un vaivén al trotar) y largo fijo
  const sway=v>.05?.06*Math.sin(st.ph*2*Math.PI):0;let prev=J[I.cola0];
  for(let i=0;i<2;i++){const ti=I['cola'+(i+1)],rest=add(J[I['cola'+i]],sub(RJ[ti],RJ[I['cola'+i]]));rest[0]+=sway*(i+1);
    const p=st.tail[i],vv=st.tailV[i];for(let a=0;a<3;a++){vv[a]+=((rest[a]-p[a])*60-vv[a]*9)*dt;p[a]+=vv[a]*dt}
    const Ls=D(ti,I['cola'+i]),dir=nrm(sub(p,prev));const np=add(prev,mul(dir,Ls));p[0]=np[0];p[1]=np[1];p[2]=np[2];J[ti]=np.slice();prev=J[ti]}
  return st}
const API={NAMES,RJ,I,LEGS,LIM,ik2,state,step,DUTY};
root.OKAMI=API;if(typeof module!=='undefined'&&module.exports)module.exports=API;
})(typeof window!=='undefined'?window:globalThis);
