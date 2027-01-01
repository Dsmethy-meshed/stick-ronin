(globalThis.SRV||(globalThis.SRV={}))["models/shuten-pose.js"]="e78322ea";
/* Stick Rōnin · Shuten-dōji (rey oni, jefe de la fragua). Usa los 12 puntos humanos del juego (finishPose / ykHum, como el Ō-oni);
   aquí solo está lo que ese código no sabe hacer:
   1) SHUTEN.pose(st,dt,w,{drink,fire}) → las dos poses nuevas, beber de la calabaza y escupir fuego, mezcladas sobre la pose base w={pel,neck,head,hL,hR,fL,fR,club}
      en las coordenadas de ykHum (izquierda = x −). drink = fase 0..1 (0-0,25 sube la calabaza, 0,25-0,8 traga, 1 = ya la bajó);
      fire = fase 0..1 (0-0,35 coge aire, 0,45-0,85 ESCUPE, 1 = de pie). Devuelve una pose nueva; con las dos a 0, la misma w.
   2) SHUTEN.rig(st,dt,J,yaw,s,{club,gourd,jaw}) → los 24 puntos del modelo en el MUNDO a partir de los 12 de S.J:
      melena (2 tramos), barriga, cinta de la faja (2 tramos), maza, calabaza y mandíbula, con muelles y largos fijos.
      club = dirección de la maza en coordenadas de ykHum · gourd 0 = colgada a la espalda, 1 = en la mano izquierda (fase 2) · jaw 0..1 boca abierta.
      Deja en st: W, mouth={p,d} (boca y hacia dónde echa el fuego), spout={p,d} (boca de la calabaza), gourdMid (centro de la calabaza).
   Uso: const w=SHUTEN.pose(st,DT,base,{drink,fire}); S.J=ykHum(S,w.head,w.neck,w.pel,w.hL,w.hR,w.fL,w.fR);
        const W=SHUTEN.rig(st,DT,S.J,S.yaw,S.s,{club:w.club,gourd:fase2?1:0}); ZMS.add(W,S.yaw,S.s,vis,color);  // S.s = 2 → 3,4 m
   Para esconder piezas, quitar de vis: maza '7-18', calabaza '19-20'. */
(function(root){
'use strict';
const NAMES=['cabeza','cuello','pecho','pelvis','codo_i','mano_i','codo_d','mano_d','rodilla_i','pie_i','rodilla_d','pie_d','cara','melena1','melena2','barriga','faja0','faja1','maza','calabaza0','calabaza1','quijada0','quijada1','faja2'];
const I={};NAMES.forEach((n,i)=>I[n]=i);
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>Math.sqrt(dot(a,a)),nrm=a=>mul(a,1/(len(a)||1)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const mix=(a,b,t)=>a+(b-a)*t,mix3=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)],C01=x=>x>0?(x<1?x:1):0,ease=t=>{t=C01(t);return t*t*(3-2*t)};
function spr(o,t,w,dt){const e=Math.exp(-w*dt),d=o.x-t,k=(o.v+w*d)*dt;o.x=t+(d+k)*e;o.v=(o.v-w*k)*e;return o.x}
const S0=x=>({x,v:0});
// reposo del modelo (metros, s = 1; izquierda del personaje = x +, como en el resto de modelos humanos). Codos y rodillas: los de finishPose
const ik=(a,b,l,pole)=>{const d=sub(b,a),L=len(d),u=mul(d,1/L),h=Math.sqrt(l*l-L*L/4),p=nrm(sub(pole,mul(u,dot(pole,u))));return add(add(a,mul(d,.5)),mul(p,h))};
const pel=[0,.86,0],neck=[0,1.40,.10],head=[0,1.55,.16],hl=[.40,.98,.20],hr=[-.40,.98,.20],fl=[.25,0,.06],fr=[-.25,0,.06];
const RJ=[head,neck,mix3(neck,pel,.42),pel,ik(neck,hl,.3,[.7,-.3,-.6]),hl,ik(neck,hr,.3,[-.7,-.3,-.6]),hr,ik(pel,fl,.47,[0,0,1]),fl,ik(pel,fr,.47,[0,0,1]),fr,
 [0,1.55,.56],[0,1.40,-.17],[0,1.08,-.31],[0,.97,.34],[.17,.86,.25],[.20,.62,.31],[-.40,.98,1.45],[.42,.80,-.36],[-.42,1.22,-.36],[0,1.475,.13],[0,1.425,.36],[.21,.38,.30]];
const ROOT={'1-4':[.20,1.36,.08],'1-6':[-.20,1.36,.08],'3-8':[.12,.82,.02],'3-10':[-.12,.82,.02]};
// tramos: [a, b, tramo padre o null, fijación del giro o null]
const SEGS=[[3,2],[2,1],[1,0,null,[12,0]],[1,4,[2,1]],[4,5],[1,6,[2,1]],[6,7],[3,8,[3,2]],[8,9],[3,10,[3,2]],[10,11],[0,13],[13,14],[2,15],[16,17],[17,23],[7,18],[19,20],[21,22]];
const HEAD=len(sub(head,neck)),GL=len(sub(RJ[20],RJ[19])),CLUB=1.25,MOUTH=[0,1.465,.34];
// marcos: cuello→cabeza y pelvis→cuello con la mirada; pasan puntos de reposo al mundo
function frame(o,up,f){const u=nrm(up),a=sub(f,mul(u,dot(u,f))),F=len(a)>1e-4?nrm(a):nrm(cross([1,0,0],u));return {o,u,f:F,r:cross(u,F)}}
const H0=frame(head,sub(head,neck),[0,0,1]),T0=frame(pel,sub(neck,pel),[0,0,1]);
const loc=(F,v)=>[dot(v,F.r),dot(v,F.u),dot(v,F.f)],out=(F,c)=>add(add(mul(F.r,c[0]),mul(F.u,c[1])),mul(F.f,c[2]));
const at=(F0,F,s,p)=>add(F.o,mul(out(F,loc(F0,sub(p,F0.o))),s)),dirAt=(F0,F,v)=>out(F,loc(F0,v));
function state(){return {t:0,k:{d:S0(0),in:S0(0),bl:S0(0),jw:S0(0),g:S0(0)},W:NAMES.map(()=>[0,0,0]),sp:null,mouth:{p:[0,0,0],d:[0,0,1]},spout:{p:[0,0,0],d:[0,1,0]},gourdMid:[0,0,0],drink:0}}
const NO={},LB=(a,b,k)=>a?mix3(a,b,k):b;
// cabeza a HEAD del cuello, inclinada th (0 = vertical, + = hacia delante)
const headAt=(n,th,x)=>add(n,[x||0,HEAD*Math.cos(th),HEAD*Math.sin(th)]);
function pose(st,dt,w,o){
  o=o||NO;st.t+=dt;const K=st.k,d=C01(o.drink),f=C01(o.fire);
  const kd=spr(K.d,d>0&&d<1?ease(d/.25)*(1-ease((d-.8)/.2)):0,22,dt),ki=spr(K.in,f>0&&f<1?ease(f/.3)*(1-ease((f-.35)/.1)):0,22,dt),kb=spr(K.bl,f>0&&f<1?ease((f-.33)/.12)*(1-ease((f-.85)/.15)):0,24,dt);
  st.drink=kd;st.jaw=Math.max(kb,ki*.35,kd*.5);
  const q={pel:w.pel.slice(),neck:w.neck.slice(),head:w.head.slice(),hL:w.hL.slice(),hR:w.hR.slice(),fL:w.fL.slice(),fR:w.fR.slice(),club:(w.club||[.1,-.25,.95]).slice()};
  if(kd<1e-4&&ki<1e-4&&kb<1e-4)return q;
  const g=Math.sin(st.t*11),on=(N,k)=>{for(const n in N)q[n]=LB(q[n],N[n],k)};
  if(kd>1e-4){const n=[0,1.40,-.05+.012*g],hd=headAt(n,-.42+.05*g);on({pel:[0,.87,.05],neck:n,head:hd,hL:[-.07,1.80+.015*g,.34],hR:[.44,.95,.06],club:[.35,-.6,.72]},kd)}
  if(ki>1e-4){const n=[0,1.42,-.10];on({pel:[0,.88,.04],neck:n,head:headAt(n,-.22),hL:[-.46,1.16,-.16],hR:[.47,1.14,-.14],club:[.5,.5,-.7]},ki)}
  if(kb>1e-4){const j=.010*Math.sin(st.t*47),n=[j,1.23,.32];on({pel:[0,.80,-.10],neck:n,head:headAt(n,.62,j),hL:[-.47,.92,.10],hR:[.47,.98,-.02],club:[.55,-.25,-.8]},kb)}
  return q}
function chain(sp,k,anchor,target,L,w,z,dt,fix){const p=sp[k]||(sp[k]={p:target.slice(),v:[0,0,0]});for(let i=0;i<3;i++){p.v[i]+=((target[i]-p.p[i])*w*w-p.v[i]*2*z*w)*dt;p.p[i]+=p.v[i]*dt}
  let q=p.p;if(fix)q=fix(q);let d=sub(q,anchor);if(len(d)<1e-6)d=sub(target,anchor);q=add(anchor,mul(nrm(d),L));p.p=q.slice();return q}
// gira la dirección a hacia b como mucho m radianes, por el arco (si son opuestas, por el lado de fuera): la maza nunca cambia de lado de golpe
function swing(a,b,m){if(!a)return b;const c=Math.max(-1,Math.min(1,dot(a,b))),g=Math.acos(c);if(g<=m)return b;let t=sub(b,mul(a,c));if(len(t)<.05)t=sub([1,0,0],mul(a,a[0]));t=nrm(t);return nrm(add(mul(a,Math.cos(m)),mul(t,Math.sin(m))))}
function rig(st,dt,J,yaw,s,o){
  o=o||NO;s=s||1;dt=Math.min(dt,1/30);const W=st.W,c=Math.cos(yaw||0),n=Math.sin(yaw||0),F=[n,0,c],K=st.k;
  for(let i=0;i<12;i++)W[i]=J[i];
  const H=frame(J[0],sub(J[0],J[1]),F),T=frame(J[3],sub(J[1],J[3]),F),R=i=>RJ[i],Lw=(a,b)=>len(sub(RJ[a],RJ[b]))*s,h=p=>at(H0,H,s,p),t=p=>at(T0,T,s,p);
  // si el cuerpo salta de sitio (aparición, teletransporte), los muelles empiezan de nuevo
  if(!st.sp||len(sub(J[3],st.last))>2*s){st.sp={};st.gd=null}st.last=J[3].slice();const sp=st.sp;
  W[12]=h(R(12));
  // melena: sale de la cabeza y cae sobre la espalda sin meterse en ella
  const back=m=>q=>{const z=dot(sub(q,T.o),T.f)/s;return z>m?add(q,mul(T.f,(m-z)*s)):q};
  W[13]=chain(sp,'m1',J[0],mix3(h(R(13)),t(R(13)),.45),Lw(0,13),13,.45,dt,back(-.14));
  W[14]=chain(sp,'m2',W[13],mix3(t(R(14)),add(W[13],[0,-Lw(13,14),0]),.35),Lw(13,14),9,.35,dt,back(-.22));
  // barriga: bota con retraso; al beber se hincha a tragos
  {const b=t(R(15)),r=nrm(sub(b,J[2]));W[15]=chain(sp,'b',J[2],add(b,mul([0,1,0],.05*s*st.drink*Math.sin(st.t*11))),Lw(2,15),16,.22,dt,q=>{const d=nrm(sub(q,J[2])),a=dot(d,r);return a<.9?add(J[2],mul(nrm(add(mul(r,.9),mul(nrm(sub(d,mul(r,a))),.436))),Lw(2,15))):q})}
  // cinta de la faja: cuelga por delante del muslo
  const fr=q=>{const z=dot(sub(q,T.o),F)/s;return z<.2?add(q,mul(F,(.2-z)*s)):q};
  W[16]=t(R(16));W[17]=chain(sp,'f1',W[16],add(W[16],[F[0]*.06*s,-.24*s,F[2]*.06*s]),Lw(16,17),11,.3,dt,fr);W[23]=chain(sp,'f2',W[17],add(W[17],[0,-Lw(17,23),0]),Lw(17,23),9,.25,dt,fr);
  // maza: de la mano derecha hacia donde diga la pose (x de ykHum va al revés)
  {const a=st.club=swing(st.club,nrm(o.club||[.1,-.25,.95]),16*dt);W[18]=add(J[7],mul([-a[0]*c+a[2]*n,a[1],a[0]*n+a[2]*c],CLUB*s))}
  // mandíbula
  {const a=C01(spr(K.jw,C01(o.jaw==null?st.jaw||0:o.jaw),26,dt))*.75,v=sub(R(22),R(21)),cc=Math.cos(a),ss=Math.sin(a);W[21]=h(R(21));W[22]=add(W[21],mul(dirAt(H0,H,[v[0],v[1]*cc-v[2]*ss,v[1]*ss+v[2]*cc]),s))}
  const md=dirAt(H0,H,[0,0,1]),mp=h(MOUTH);st.mouth.p=mp;st.mouth.d=md;
  // calabaza: a la espalda (marco del tronco) o en la mano izquierda; al beber, la boca de la calabaza va a la suya
  {const g=ease(Math.max(spr(K.g,C01(o.gourd),9,dt),0)),k0=Math.max(g,ease(st.drink*2.2)),dr0=ease(C01(st.drink*1.6-.3)),b0=t(R(19)),b1=t(R(20)),hand=J[5],rt=T.r;
   /* cortar «beber» a medias no da tirones: las dos mezclas siguen a su objetivo con muelle */
   const k=C01(spr(K.gk||(K.gk=S0(k0)),k0,12,dt)),dr=C01(spr(K.gr||(K.gr=S0(dr0)),dr0,12,dt));
   const up=nrm(add([0,1,0],mul(F,.25))),toM=nrm(sub(mp,hand)),dBack=nrm(sub(b1,b0)),mid0=mix3(b0,b1,.55);
   let dv=nrm(mix3(up,toM,dr));if(len(mix3(up,toM,dr))<.15)dv=rt;                       // nunca pasa por el giro de 180° exacto
   let dd=mix3(dBack,dv,k);if(len(dd)<.1)dd=T.u;dd=st.gd=swing(st.gd,nrm(dd),12*dt);
   // por el camino rodea el cuerpo por el costado izquierdo en vez de atravesarlo
   const mid=add(mix3(mid0,add(hand,mul(F,.03*s)),k),mul(rt,.42*s*Math.sin(Math.PI*k)*(1-dr)));
   W[19]=add(mid,mul(dd,-.55*GL*s));W[20]=add(W[19],mul(dd,GL*s));st.gourdMid=mid;st.spout.p=W[20];st.spout.d=dd}
  return W}
const API={NAMES,RJ,I,ROOT,SEGS,HEAD,CLUB,GL,MOUTH,state,pose,rig};
root.SHUTEN=API;if(typeof module!=='undefined'&&module.exports)module.exports=API;
})(typeof window!=='undefined'?window:globalThis);
