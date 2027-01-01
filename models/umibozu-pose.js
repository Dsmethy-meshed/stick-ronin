(globalThis.SRV||(globalThis.SRV={}))["models/umibozu-pose.js"]="8446a28a";
/* Stick Rōnin · pose procedural del Umibōzu (coloso del mar, jefe del puerto). Sin dependencias: juego, páginas de prueba y Node (tests).
   Solo sale del agua medio cuerpo: tronco, cuello, cabeza y dos brazos. Regla «codos y rodillas con sentido» (CLAUDE.md, regla 5):
   - huesos de largo FIJO (si la mano no llega, se queda corta: st.arms[k].miss dice cuánto); codos hacia AFUERA, arriba y algo atrás; ángulos con tope;
   - la mano clavada se queda EXACTA en su punto del mundo aunque el cuerpo se balancee; todo lo demás va con muelles pesados (inercia).
   Uso: const st=UMIBOZU.state(); cada paso
     UMIBOZU.step(st,dt,{x,y,z,yaw,s},{rise,sink,broken,deck,look,i,d});
       x,z = centro del cuerpo, y = altura del AGUA, yaw = hacia dónde mira, s = escala
       rise 0..1 (por defecto 1) emerge · sink 0..1 se hunde · broken 0..1 postura rota: la cabeza cae sobre la cubierta · deck = alto de la cubierta sobre el agua (1,2 m)
       look = [x,y,z] del mundo al que mira la cabeza · i / d = brazo izquierdo (x local −) / derecho:
         {slam:0..1, target:[x,y,z] del mundo, pinned:bool}  fase del golpe (0-0,45 sube, 0,5-0,66 cae, desde 0,66 clavada); con pinned sigue clavada
         {sweep:0..1, r:7, y:deck, a0:1.4, a1:-0.6}         barrido bajo en arco (0-0,35 carga, 0,35-0,75 barre de su lado al otro, 1 = ya volvió)
     st.W = 27 puntos del MUNDO (para ZM.add(st.W,yaw,s,…)); st.J = los mismos en local
     st.hits = [{n:'cabeza'|'sello'|'mano_i'|'mano_d', p:[x,y,z] mundo, r}] esferas para los golpes; st.arms.i.nailed = mano clavada. */
(function(root){
'use strict';
const NAMES=['base','torax','frente','nuca','craneo','cara','agua','ola','frente2'],PARTS=['hombro','codo','muneca','palma','dorso','medio','punta','pulgar0','pulgar1'];
for(const s of['i','d'])for(const p of PARTS)NAMES.push(p+'_'+s);
const I={};NAMES.forEach((n,i)=>I[n]=i);
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>Math.sqrt(dot(a,a)),nrm=a=>mul(a,1/(len(a)||1)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const mix=(a,b,t)=>a+(b-a)*t,mix3=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)],C01=x=>x>0?(x<1?x:1):0,ease=t=>{t=C01(t);return t*t*(3-2*t)},clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const LIM={min:30,max:172},LA=3.4,LB=3.5,SX={i:-1,d:1},POLE=[1,.55,-.35],HAND=1.5,FING=.9,DEEP=11,DECK=1.2;
function ik2(a,La,Lb,c,pole){
  const d=sub(c,a);let dl=len(d);const u=dl>1e-9?mul(d,1/dl):[0,-1,0],k=x=>Math.sqrt(La*La+Lb*Lb-2*La*Lb*Math.cos(x*Math.PI/180));
  dl=Math.min(k(LIM.max),Math.max(k(LIM.min),dl));const ca=(La*La+dl*dl-Lb*Lb)/(2*La*dl),sa=Math.sqrt(Math.max(0,1-ca*ca));
  let p=sub(pole,mul(u,dot(pole,u)));if(len(p)<1e-6)p=[0,0,1];p=nrm(p);return [add(add(a,mul(u,La*ca)),mul(p,La*sa)),add(a,mul(u,dl))]}
// giro: cabeceo p (+ = se inclina hacia delante), balanceo r y vuelta w (+ = hacia x)
const turn=(w,p,r)=>{const cw=Math.cos(w),sw=Math.sin(w),cp=Math.cos(p),sp=Math.sin(p),cr=Math.cos(r),sr=Math.sin(r);
  return v=>{const x=v[0]*cr-v[1]*sr,y=v[0]*sr+v[1]*cr,y2=y*cp-v[2]*sp,z=y*sp+v[2]*cp;return [x*cw+z*sw,y2,z*cw-x*sw]}};
const V1=[0,7.4,.2],V2=[0,1.9,.4],V3=[0,2.9,.4],HC=[0,1.55,.3];
// reposo: los mismos puntos que models/umibozu_rig.json
const RJ=NAMES.map(()=>[0,0,0]),set=(n,p)=>RJ[I[n]]=p;
set('base',[0,-3,0]);set('torax',[0,4.4,.2]);set('frente',[0,-3,2]);set('nuca',[0,6.3,.6]);set('craneo',[0,9.2,1]);set('cara',[0,6.3,2.6]);set('agua',[0,0,0]);set('ola',[0,1,0]);set('frente2',[0,4.4,2.2]);
const SEGS=[[0,1],[1,3],[3,4],[6,7]],T0={};
for(const s of['i','d']){const x=SX[s],h=[x*2.5,4.5,.2],m=[x*4.3,.9,3],t=add(m,[-x*.62,-.05,.55]);
  set('hombro_'+s,h);set('codo_'+s,ik2(h,LA,LB,m,[x,POLE[1],POLE[2]])[0]);set('muneca_'+s,m);set('palma_'+s,add(m,[0,0,HAND]));set('dorso_'+s,add(m,[0,1,0]));set('medio_'+s,add(m,[0,0,HAND+FING]));set('punta_'+s,add(m,[0,0,HAND+2*FING]));
  set('pulgar0_'+s,t);set('pulgar1_'+s,add(t,[-x*.85,-.1,.75]));const q=n=>I[n+'_'+s];
  SEGS.push([q('hombro'),q('codo')],[q('codo'),q('muneca')],[q('muneca'),q('palma')],[q('palma'),q('medio')],[q('medio'),q('punta')],[q('pulgar0'),q('pulgar1')])}
// muelle con amortiguación crítica
function spr(o,t,w,dt){const e=Math.exp(-w*dt),d=o.x-t,k=(o.v+w*d)*dt;o.x=t+(d+k)*e;o.v=(o.v-w*k)*e;return o.x}
const S0=x=>({x,v:0}),S3=p=>p.map(S0),spr3=(o,t,w,dt)=>[spr(o[0],t[0],w,dt),spr(o[1],t[1],w,dt),spr(o[2],t[2],w,dt)];
const IDLE=(x,t)=>[x*(4.2+.25*Math.sin(t*.53+x)),.35+.28*Math.sin(t*.8+x*.9),3.9+.3*Math.sin(t*.61+x*2)];
function state(){const mk=x=>({p:null,d:S3([x*.12,-.1,1]),v:S3([0,1,0]),c:S0(.35),lock:false,nailed:false,miss:0});
  return {J:RJ.map(p=>p.slice()),W:RJ.map(p=>p.slice()),t:0,m:{up:S0(-1),sk:S0(0),br:S0(0),tw:S0(0),le:S0(0),ro:S0(0),vz:S0(0),hy:S0(0),hp:S0(0)},last:null,
    arms:{i:mk(-1),d:mk(1)},hits:[{n:'cabeza',p:[0,0,0],r:1.95},{n:'sello',p:[0,0,0],r:.95},{n:'mano_i',p:[0,0,0],r:1.2},{n:'mano_d',p:[0,0,0],r:1.2}]}}
const NO={};
function step(st,dt,ctx,o){
  o=o||NO;ctx=ctx||NO;dt=Math.min(dt,1/20);st.t+=dt;const t=st.t,M=st.m,J=st.J,X=ctx.x||0,Y=ctx.y||0,Z=ctx.z||0,k=ctx.s||1,cy=Math.cos(ctx.yaw||0),sy=Math.sin(ctx.yaw||0),deck=o.deck==null?DECK:o.deck;
  const toL=p=>{const x=(p[0]-X)/k,z=(p[2]-Z)/k;return [x*cy-z*sy,(p[1]-Y)/k,x*sy+z*cy]},toW=(p,w)=>{w[0]=X+(p[0]*cy+p[2]*sy)*k;w[1]=Y+p[1]*k;w[2]=Z+(p[2]*cy-p[0]*sy)*k;return w};
  const ri=C01(o.rise==null?1:o.rise);if(M.up.x<0)M.up.x=ri;const up=C01(spr(M.up,ri,5,dt)),sk=C01(spr(M.sk,C01(o.sink),5,dt)),br=C01(spr(M.br,C01(o.broken),4.5,dt));
  // velocidad del cuerpo por el agua → balanceo con retraso
  let vx=0,vz=0;if(st.last&&dt>1e-5){const a=(X-st.last[0])/dt,b=(Z-st.last[1])/dt;vx=clamp(a*cy-b*sy,-6,6);vz=clamp(a*sy+b*cy,-6,6)}st.last=[X,Z];
  // --- qué quiere cada brazo (en local)
  const plan={},A=st.arms;let tw=0,le=0;
  for(const s of['i','d']){const a=A[s],q=o[s]||NO,x=SX[s],sl=C01(q.slam),sw=C01(q.sweep),pin=!!q.pinned&&!!q.target;let P=IDLE(x,t),D=[x*.12,-.1,1],V=[0,1,0],c=.35,w=4.5,act=0,hit=false,grip=0;
    if(br>0){P=mix3(P,[x*3.7,deck-.1,4.9],br);c=mix(c,.15,br)}
    if(q.target&&(sl>0||pin)){const T=toL(q.target),e=pin&&sl<=0?1:sl,hz=nrm([T[0]-x*2.2,0,Math.max(.5,T[2]-.2)]),r=ease(e/.45),f=C01((e-.5)/.16),g=f*f;act=Math.max(r,f);grip=g;
      P=mix3(mix3(P,[x*2.7+.2*T[0],8.4,1.4+.2*T[2]],r),T,g);D=mix3(mix3(D,[x*.1,.8,.6],r),hz,f);V=mix3(mix3(V,[0,.6,-.8],r),[0,1,0],f);c=mix(mix(c,.1,r),.85,f);w=sl<=0?14:f>0?34:9;hit=e>=.66}
    else if(sw>0){const a0=q.a0==null?1.4:q.a0,a1=q.a1==null?-.6:q.a1,R=q.r||7,y=(q.y==null?deck:q.y)+.70,u=ease((sw-.35)/.40),th=mix(a0,a1,u),b=sw<.3?ease(sw/.3):sw<.8?1:1-ease((sw-.8)/.2),li=1-ease((sw-.10)/.22);act=b;
      const rad=[x*Math.sin(th),0,Math.cos(th)],mo=[-x*Math.cos(th),0,Math.sin(th)];
      P=mix3(P,add(mul(rad,R),[0,y+2.4*li,-.8*li]),b);D=mix3(D,[rad[0],-.10+.3*li,rad[2]],b);V=mix3(V,[-mo[0],.45,-mo[2]],b);c=mix(c,.25,b);w=sw>.2&&sw<.8?24:9}
    const go=sl>0||pin||sw>0;if(go){const f=act*(1-.6*br);tw+=clamp(Math.atan2(P[0],Math.max(1.2,P[2])),-1.1,1.1)*(sw>0&&sl<=0?.6:.42)*f;le=Math.max(le,clamp((Math.hypot(P[0]-x*2.5,P[1]+.8-4.5,P[2]-.9)-5.9)/6,0,.42)*f)}
    if(up<1||sk>0){const off=-DEEP*(1-ease(up))-DEEP*ease(sk);P=add(P,[0,off*.95+4.5*Math.sin(Math.PI*Math.min(1,sk*1.15))*(1-sk)].map(v=>v*(1-grip)).concat(0))}
    plan[s]={P,D,V,c,w,hit,pin,T:q.target}}
  // --- tronco, cuello y cabeza: cadena de largo fijo con muelles pesados
  tw=spr(M.tw,clamp(tw,-.75,.75),6,dt);le=spr(M.le,le,6,dt);const ro=spr(M.ro,-vx*.035,2.6,dt),lz=spr(M.vz,-vz*.03,2.6,dt);
  let ly=0,lp=0;if(o.look){const L=toL(o.look);ly=clamp(Math.atan2(L[0],Math.max(.5,L[2]))-tw,-.8,.8);lp=clamp(Math.atan2(6.5-L[1],Math.max(3,Math.hypot(L[0],L[2])))*.35,-.1,.4)}
  const hy=spr(M.hy,ly*(1-br),3,dt),hp=spr(M.hp,lp*(1-br),3,dt),b=br,n=1-br;
  const p1=mix(.05+.025*Math.sin(t*.7)+le+lz-.10*sk,.62,b),p2=mix(.10+.03*Math.sin(t*.7-.6)+le*.35+lz*1.6-.25*sk,1.28,b),p3=mix(.06+.035*Math.sin(t*.7-1.2)-le*.5+lz*2+hp-.35*sk,1.48+.04*Math.sin(t*2.1),b),r1=ro+.03*Math.sin(t*.45)*n;
  const R0=turn(tw*(1-.5*b),p1,r1),R1=turn(tw*.9*n+hy*.35,p2,r1*1.4),R2=turn(tw*.9*n+hy,p3,r1*1.8+.04*Math.sin(t*.45-.8)*n+.10*b*Math.sin(t*1.3));
  const v1=R0(V1),v2=R1(V2),hc=R2(HC),free=-3+.16*Math.sin(t*.7),fall=deck+1.5-(v1[1]+v2[1]+hc[1]);  // rota: la cabeza queda apoyada en la cubierta
  const B=[0,mix(free,fall,ease(b))-DEEP*(1-ease(up))-DEEP*ease(sk),-1.6*ease(b)];
  const Tx=add(B,v1),Nu=add(Tx,v2),Cr=add(Nu,R2(V3));J[0]=B;J[1]=Tx;J[2]=add(B,R0([0,0,2]));J[3]=Nu;J[4]=Cr;J[5]=add(Nu,R2([0,0,2]));J[8]=add(Tx,R1([0,0,2]));
  // espuma: donde el tronco corta el agua; si no lo corta, bajo el agua
  {const f=C01(-B[1]/Math.max(.5,v1[1])),vis=ease((Tx[1]+1)/3);J[6]=[mix(B[0],Tx[0],f),-2.4*(1-vis)+.10*Math.sin(t*1.4),mix(B[2],Tx[2],f)];J[7]=add(J[6],[0,1,0])}
  // --- brazos
  for(const s of['i','d']){const a=A[s],p=plan[s],x=SX[s],h=add(Tx,R0([x*2.5,.1,0]));
    if(!a.p)a.p=S3(p.P);
    // el muelle de la mano va en local; la mano clavada sigue al punto del mundo exacto
    let P=spr3(a.p,p.P,p.w,dt);a.lock=p.hit||(p.pin&&a.lock);
    if(a.lock&&p.T){const T=toL(p.T),f=Math.min(1,dt*30);P=mix3(P,T,f);if(len(sub(P,T))<.02)P=T;a.p.forEach((q,i)=>{q.x=P[i];q.v=0});a.at=P===T}else a.at=false;
    const D=nrm(spr3(a.d,nrm(p.D),Math.max(9,p.w*.8),dt)),V0=spr3(a.v,nrm(p.V),Math.max(9,p.w*.8),dt),V=nrm(sub(V0,mul(D,dot(D,V0)))),U=cross(V,D),c=spr(a.c,p.c,Math.max(8,p.w*.8),dt);
    const lift=.62+.5*c,want=add(P,add(mul(V,lift),mul(D,-HAND/2))),[el,w]=ik2(h,LA,LB,want,turn(tw*(1-.5*b),0,0)([x*POLE[0],POLE[1],POLE[2]])),df=sub(w,want);
    a.miss=len(df);a.nailed=a.at&&a.miss<.05;const q=(u,v,d)=>add(w,add(add(mul(U,u),mul(V,v)),mul(D,d))),j=n=>I[n+'_'+s],c1=.12+.36*c,c2=c1+.08+.8*c,g=(f,l)=>add(mul(D,Math.cos(f)*l),mul(V,-Math.sin(f)*l));
    J[j('hombro')]=h;J[j('codo')]=el;J[j('muneca')]=w;const pa=J[j('palma')]=q(0,0,HAND);J[j('dorso')]=q(0,1,0);const me=J[j('medio')]=add(pa,g(c1,FING));J[j('punta')]=add(me,g(c2,FING));
    const t0=J[j('pulgar0')]=q(-x*.62,-.05,.55),bl=Math.hypot(.85,.1,.75),an=.1/bl+.75*c,hx=-x*.85/Math.hypot(.85,.75),hz=.75/Math.hypot(.85,.75);J[j('pulgar1')]=add(t0,add(mul(add(mul(U,hx),mul(D,hz)),bl*Math.cos(an)),mul(V,-bl*Math.sin(an))));
    toW(add(P,df),st.hits[s==='i'?2:3].p);st.hits[s==='i'?2:3].r=1.2*k}
  toW(add(Nu,hc),st.hits[0].p);toW(Cr,st.hits[1].p);st.hits[0].r=1.95*k;st.hits[1].r=.95*k;
  for(let i=0;i<J.length;i++)toW(J[i],st.W[i]);return st}
const API={NAMES,RJ,I,SEGS,LIM,LA,LB,SX,POLE,DECK,ik2,state,step};
root.UMIBOZU=API;if(typeof module!=='undefined'&&module.exports)module.exports=API;
})(typeof window!=='undefined'?window:globalThis);
