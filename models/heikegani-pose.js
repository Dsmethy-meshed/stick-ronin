(globalThis.SRV||(globalThis.SRV={}))["models/heikegani-pose.js"]="cfa18e93";
/* Stick Rōnin · pose procedural del cangrejo acorazado (heikegani). Sin dependencias: sirve en el juego, en páginas de prueba y en Node (tests).
   Regla «codos y rodillas con sentido» (CLAUDE.md, regla 5):
   - huesos de largo FIJO: el IK nunca estira un miembro;
   - rodillas hacia ARRIBA y AFUERA (cangrejo), codos de las garras hacia AFUERA y arriba, siempre respecto al caparazón;
   - ángulos con tope;
   - pies clavados en el mundo mientras apoyan (trípode alterno: el pie se mueve en local justo lo contrario que el cuerpo, también al girar);
   - caparazón, garras y poses con muelle amortiguado: ningún cambio de estado da un salto.
   Uso: const st=HEIKEGANI.state(); cada paso HEIKEGANI.step(st,dt,{vx,vz,w},{guard,open,strike,stagger,dead});
     vx, vz = velocidad del cuerpo en SUS ejes (x derecha, z adelante; anda de lado: casi todo en vx), w = giro (rad/s, d(yaw)/dt)
     guard, open, stagger, dead = 0..1 (cuánto); strike = fase del golpe 0..1 (0-0,4 carga, 0,4-0,58 pega, 1 = ya volvió)
     st.J = 35 puntos LOCALES (x der, y arriba, z adelante, metros); HEIKEGANI.world(st,x,y,z,yaw,s) los pasa al mundo (st.W). */
(function(root){
'use strict';
const NAMES=['vientre','lomo','frente'];
for(const s of['i','d'])for(const k of[1,2,3])NAMES.push('cadera_'+s+k,'rodilla_'+s+k,'punta_'+s+k);
for(const s of['i','d'])NAMES.push('hombro_'+s,'codo_'+s,'muneca_'+s,'garra_'+s,'alto_'+s,'bisagra_'+s,'dedo_'+s);
const I={};NAMES.forEach((n,i)=>I[n]=i);
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>Math.sqrt(dot(a,a)),nrm=a=>mul(a,1/(len(a)||1));
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],mix=(a,b,t)=>a+(b-a)*t,mix3=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
const C01=x=>x>0?(x<1?x:1):0,ease=t=>{t=C01(t);return t*t*(3-2*t)};
const LIM={min:28,max:174},FEM=.56,TIB=.88,BR=.36;
// IK de 2 huesos con polo: a = raíz, c = objetivo, pole = hacia dónde se dobla el medio → [medio, final alcanzado]
function ik2(a,La,Lb,c,pole){
  const d=sub(c,a);let dl=len(d);const u=dl>1e-9?mul(d,1/dl):[0,-1,0],k=x=>Math.sqrt(La*La+Lb*Lb-2*La*Lb*Math.cos(x*Math.PI/180));
  dl=Math.min(k(LIM.max),Math.max(k(LIM.min),dl));const ca=(La*La+dl*dl-Lb*Lb)/(2*La*dl),sa=Math.sqrt(Math.max(0,1-ca*ca));
  let p=sub(pole,mul(u,dot(pole,u)));if(len(p)<1e-6)p=[0,0,1];p=nrm(p);return [add(add(a,mul(u,La*ca)),mul(p,La*sa)),add(a,mul(u,dl))]}
// reposo: los mismos puntos que models/heikegani_rig.json (los calcula heikegani_gen.py)
const RJ=NAMES.map(()=>[0,0,0]),set=(n,p)=>RJ[I[n]]=p;
set('vientre',[0,.5,0]);set('lomo',[0,.92,0]);set('frente',[0,.5,.5]);
const LEGS=[];
for(const[s,sx]of[['i',-1],['d',1]])[[.28,.66],[-.02,-.04],[-.32,-.74]].forEach(([hz,fz],k)=>{const n=s+(k+1),a=[sx*.56,.52,hz],c=[sx*1.24,0,fz];
  set('cadera_'+n,a);set('rodilla_'+n,ik2(a,FEM,TIB,c,[sx*.35,1,0])[0]);set('punta_'+n,c);
  LEGS.push({n,sx,i:[I['cadera_'+n],I['rodilla_'+n],I['punta_'+n]],home:c,pole:[sx*.35,1,0],g:(k+(sx>0?1:0))%2})}); // g: los dos trípodes (i1,d2,i3) y (d1,i2,d3)
// garras: medidas en su propio marco (u a lo largo, v arriba, n hacia fuera)
const ARMS={i:{pole:[-1,.5,0],L:1.15,hin:[.66,.14,.05],fin:[.48,.02,-.05]},d:{pole:[1,.5,0],L:.62,hin:[.28,.07,0],fin:[.34,.03,0]}};
const arm0=(s,h,w,ax)=>{const A=ARMS[s],u=ax,v=[0,1,0],n=cross(u,v),q=(p,o)=>add(o,add(add(mul(u,p[0]),mul(v,p[1])),mul(n,p[2])));
  set('hombro_'+s,h);set('muneca_'+s,w);set('codo_'+s,ik2(h,BR,BR,w,A.pole)[0]);set('garra_'+s,q([A.L,0,0],w));set('alto_'+s,q([0,.3,0],w));const b=q(A.hin,w);set('bisagra_'+s,b);set('dedo_'+s,q(A.fin,b))};
arm0('i',[-.46,.5,.42],[-.56,.52,.84],[1,0,0]);arm0('d',[.46,.52,.42],[.68,.56,.80],[0,0,1]);
const SEGS=[[0,1]];for(const L of LEGS)SEGS.push([L.i[0],L.i[1]],[L.i[1],L.i[2]]);
for(const s of['i','d'])SEGS.push([I['hombro_'+s],I['codo_'+s]],[I['codo_'+s],I['muneca_'+s]],[I['muneca_'+s],I['garra_'+s]],[I['bisagra_'+s],I['dedo_'+s]]);
/* poses de las garras respecto al caparazón: [muñeca x,y,z, giro (0 = cruzada por delante hacia +x; crece hacia delante y afuera), elevación, apertura del dedo] */
const ESC={idle:[-.60,.50,.82,.30,.05,.12],guard:[-.55,.56,.80,0,.0,0],open:[-.86,.74,.44,2.05,.30,.75],dead:[-.74,.60,.66,1.15,.2,.45]},
 GOL={idle:[.66,.58,.76,.12,.10,.15],guard:[.62,.50,.62,.35,-.10,.0],wind:[.74,.95,.46,-.25,.95,.85],hit:[.36,.50,1.02,.12,-.28,0],dead:[.74,.60,.62,-.75,.3,.5]};
const DUTY=.56,LIFT=.16,STRIDE=.46,HZ=1.6,BC=[0,.5,0];
const HULL=[[.76,.6,0],[-.76,.6,0],[0,.6,.55],[0,.6,-.55],[.5,.6,.42],[-.5,.6,.42],[0,.9,0],[0,.9,-.3],[.3,.87,-.15],[-.3,.87,-.15],[.64,1.02,-.78],[-.64,1.02,-.78],[.2,.8,.6],[-.2,.8,.6]]; // para no hundirlo al volcar
// muelle con amortiguación crítica (estable con cualquier dt): o.x sigue a t
function spr(o,t,w,dt){const e=Math.exp(-w*dt),d=o.x-t,k=(o.v+w*d)*dt;o.x=t+(d+k)*e;o.v=(o.v-w*k)*e;return o.x}
const S0=x=>({x,v:0});
function state(){const st={J:RJ.map(p=>p.slice()),W:null,t:0,ph:0,amp:0,p:{g:S0(0),o:S0(0),st:S0(0),d:S0(0),lx:S0(0),lz:S0(0),lw:S0(0)},
  esc:ESC.idle.map(S0),gol:GOL.idle.map(S0),feet:LEGS.map(L=>({x:L.home[0],y:0,z:L.home[2],fx:L.home[0],fz:L.home[2],plant:true,q:0}))};return step(st,1e-6)}
const NO={};
function step(st,dt,vel,o){
  o=o||NO;vel=vel||NO;dt=Math.min(dt,1/20);const vx=vel.vx||0,vz=vel.vz||0,w=vel.w||0,P=st.p,J=st.J;st.t+=dt;
  const d=C01(spr(P.d,C01(o.dead),7.5,dt)),al=1-d,g=C01(spr(P.g,C01(o.guard),14,dt))*al,op=C01(spr(P.o,C01(o.open),12,dt))*al,sg=C01(spr(P.st,C01(o.stagger),16,dt))*al,s=C01(o.strike);
  const lx=spr(P.lx,Math.max(-5,Math.min(5,vx)),8,dt),lz=spr(P.lz,Math.max(-5,Math.min(5,vz)),8,dt),lw=spr(P.lw,Math.max(-5,Math.min(5,w)),8,dt);
  // --- marcha: trípodes alternos. El pie que apoya se queda quieto en el mundo; el que vuela va a su sitio adelantándose medio paso
  const sp=Math.hypot(vx,vz)+Math.abs(w)*1.2,far=st.feet.some((F,k)=>Math.hypot(F.x-LEGS[k].home[0],F.z-LEGS[k].home[2])>.05),go=sp>.05||far||st.feet.some(F=>!F.plant);
  const hz=go&&d<.02?Math.max(HZ,sp*DUTY/STRIDE):0;st.ph=(st.ph+hz*dt)%1;st.amp+=((go?1:0)-st.amp)*Math.min(1,dt*8);
  const cw=Math.cos(w*dt),sw=Math.sin(w*dt),tS=hz?DUTY/hz:0;
  LEGS.forEach((L,k)=>{const F=st.feet[k],mv=n=>{const x=F[n[0]]-vx*dt,z=F[n[1]]-vz*dt;F[n[0]]=x*cw-z*sw;F[n[1]]=x*sw+z*cw};
    if(d>=.02){F.plant=false;return}
    const q=(st.ph+L.g*.5)%1;mv(['x','z']);
    if(q<DUTY||!hz){F.y=0;F.plant=true;F.q=0}
    else{if(F.plant){F.plant=false;F.fx=F.x;F.fz=F.z;F.q=q}else mv(['fx','fz']);
      const u=C01((q-F.q)/Math.max(1e-6,1-F.q)),e=ease(u),ax=lx+lw*L.home[2],az=lz-lw*L.home[0];  // velocidad del cuerpo justo encima de ese pie
      F.x=mix(F.fx,L.home[0]+ax*tS*.5,e);F.z=mix(F.fz,L.home[2]+az*tS*.5,e);F.y=LIFT*Math.sin(Math.PI*u)*Math.min(1,.45+sp*.4)}});
  // --- caparazón: centro, cabeceo (frente arriba = +) y balanceo
  const n=ease(d),wob=sg*Math.sin(st.t*17)*.10,bob=st.amp*.018*Math.sin(st.ph*4*Math.PI)+.012*Math.sin(st.t*1.8);
  const str=s>0&&s<1?(s<.4?ease(s/.4)*.14:s<.58?mix(.14,-.16,ease((s-.4)/.18)):-.16*(1-ease((s-.58)/.42))):0;
  const pS=st.pS||(st.pS=S0(0)),pit=spr(pS,str,22,dt)*al-.10*g+.20*op+.26*sg-lz*.02*al+d*2.95,rol=(-lx*.022+wob)*al;
  const cp=Math.cos(pit),spn=Math.sin(pit),cr=Math.cos(rol),sr=Math.sin(rol);
  const R=p=>{const x=p[0]*cr-p[1]*sr,y=p[0]*sr+p[1]*cr;return [x,y*cp+p[2]*spn,p[2]*cp-y*spn]};
  let by=BC[1]+(bob-.07*g+.06*op-.10*sg)*al;if(n>0){let lo=0;for(const h of HULL)lo=Math.min(lo,R(sub(h,BC))[1]);by=Math.max(by*(1-n),.02-lo,by*(1-n)+(.02-lo)*n)}
  const B=[lx*.012*al,by,(-.05*g-.06*op-.10*sg)*al-.25*n],W=p=>add(B,R(sub(p,BC)));
  J[0]=W(RJ[0]);J[1]=W(RJ[1]);J[2]=W(RJ[2]);
  // --- patas: rodilla arriba y afuera respecto al caparazón; muerto, se encogen sobre el vientre con un temblor que se apaga
  LEGS.forEach((L,k)=>{const F=st.feet[k],a=W(RJ[L.i[0]]);let c=[F.x,F.y,F.z];
    if(n>0){const tw=.06*Math.sin(st.t*13+k*2.1)*Math.max(0,1-(st.td||0)/1.6);c=mix3(c,W([L.sx*(.24+tw),-.12+.07*(k%3),RJ[L.i[0]][2]*1.15+tw]),n);c[1]=Math.max(.001,c[1])}
    const[m,e]=ik2(a,FEM,TIB,c,R(mix3(L.pole,[L.sx,.2,0],n)));J[L.i[0]]=a;J[L.i[1]]=m;J[L.i[2]]=e});
  st.td=d>.5?(st.td||0)+dt:0;
  // --- garras
  const E=ESC.idle.map((v,i)=>{let x=mix(v,ESC.guard[i],g);x=mix(x,ESC.open[i],Math.max(op,sg*.55));return mix(x,ESC.dead[i],n)});
  const kw=s<.4?ease(s/.4):1-ease((s-.4)/.16),kh=s<.4?0:s<.7?ease((s-.4)/.16):1-ease((s-.7)/.3),on=s>0&&s<1?al*(1-sg):0;
  const D=GOL.idle.map((v,i)=>{let x=mix(v,GOL.guard[i],g*(1-on));x=mix(x,GOL.wind[i],kw*on);x=mix(x,GOL.hit[i],kh*on);x=mix(x,GOL.dead[i],Math.max(sg*.5,n));return x});
  if(st.amp>.01){E[1]+=.015*Math.sin(st.ph*4*Math.PI+1)*st.amp;D[1]+=.02*Math.sin(st.ph*4*Math.PI+2)*st.amp}
  arm('i',E.map((v,i)=>spr(st.esc[i],v,20,dt)),J,W,R);arm('d',D.map((v,i)=>spr(st.gol[i],v,34,dt)),J,W,R);
  return st}
function arm(s,e,J,W,R){const A=ARMS[s],h=W(RJ[I['hombro_'+s]]),ce=Math.cos(e[4]),se=Math.sin(e[4]),ca=Math.cos(e[3]),sa=Math.sin(e[3]);
  const flat=s==='i'?[ca,0,sa]:[-sa,0,ca],u=R([flat[0]*ce,se,flat[2]*ce]),v=R([-flat[0]*se,ce,-flat[2]*se]),n=cross(u,v);
  const[m,w]=ik2(h,BR,BR,W([e[0],e[1],e[2]]),R(A.pole)),q=(p,o)=>add(o,add(add(mul(u,p[0]),mul(v,p[1])),mul(n,p[2]))),co=Math.cos(e[5]),so=Math.sin(e[5]),f=A.fin,b=q(A.hin,w);
  J[I['hombro_'+s]]=h;J[I['codo_'+s]]=m;J[I['muneca_'+s]]=w;J[I['garra_'+s]]=q([A.L,0,0],w);J[I['alto_'+s]]=q([0,.3,0],w);J[I['bisagra_'+s]]=b;J[I['dedo_'+s]]=q([f[0]*co-f[1]*so,f[0]*so+f[1]*co,f[2]],b)}
// puntos al mundo, con el mismo giro que zmodel (x local → derecha del yaw)
function world(st,x,y,z,yaw,s){const k=s||1,c=Math.cos(yaw),n=Math.sin(yaw),W=st.W||(st.W=st.J.map(()=>[0,0,0]));
  for(let i=0;i<W.length;i++){const p=st.J[i],w=W[i];w[0]=x+(p[0]*c+p[2]*n)*k;w[1]=y+p[1]*k;w[2]=z+(p[2]*c-p[0]*n)*k}return W}
const API={NAMES,RJ,I,SEGS,LEGS,LIM,FEM,TIB,BR,ARMS,ik2,state,step,world,DUTY};
root.HEIKEGANI=API;if(typeof module!=='undefined'&&module.exports)module.exports=API;
})(typeof window!=='undefined'?window:globalThis);
