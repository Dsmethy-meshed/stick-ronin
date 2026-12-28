/* Talismanes de papel de la ofuda (26 dic 2026, 02-DOCS/wiki/ftd/talismanes-papel.md): forma por dios, borde por rareza, y ni un punto de daño distinto. */
import { open, checker } from './editor-page.mjs';
const T = checker(), O = await open(), p = await O.page('index.html', { viewport: { width: 700, height: 560 } });
await p.ev(`window.requestAnimationFrame=()=>0;startGame();return SRINK.textures().load`);
await p.ev(`kgHide();window.__calm=()=>{waveQueue=1;waveBreak=0;waveSpawnT=yokaiT=spiderT=raidT=1e9;state='play';P.inv=9;P.hp=P.hpMax;LOOT.length=MENAS.length=0};
window.__set=(ka,r=0,a=1,kb)=>{resetGame();state='play';const it=genWeapon('ofuda',r);it.afi=a;if(a===5)it.tx={up:'dmg',dn:'spd'};RUN.wpn=[it,genWeapon('yumi')];wIdx=0;RUN.kg.slots=ka?{kiri:{ka,lv:1}}:{};RUN.kg.fus={};refreshSM();P.x=0;P.z=-2;P.y=groundAt(0,30,-2);P.yaw=P.ryaw=P.heading=1.6;pad.lx=pad.ly=0;for(let i=0;i<10;i++){__calm();step()}zs.length=0;PROJ.length=0;parts.length=0;INKV.clear()};
window.__z=(x,z)=>{addZombie(P.x+x,P.y,P.z+z);const e=zs[zs.length-1];e.rise=e.spawnT=0;e.hp=e.maxhp=1e4;e.__p=[e.x,e.z];return e};
window.__run=n=>{for(let i=0;i<n;i++){__calm();hitstop=slowT=0;step();for(const e of zs)if(e.__p){e.x=e.__p[0];e.z=e.__p[1];e.vx=e.vz=0}}};
window.__tap=()=>{P.shotCd=0;press('atk');let g=0;const n=PROJ.length;while(PROJ.length===n&&g++<20)__run(1)}`);
const GO = ['raijin', 'fujin', 'kagu', 'yuki', 'hachi', 'tsuku', 'benzai', 'inari'];

const G = await p.ev(`return ${JSON.stringify(GO)}.map(k=>{__set(k);__z(5,0);__tap();const q=PROJ.find(p=>p.k==='ofuda'),L=q&&q.lk;draw();return{k,s:L&&L.shape,h:L&&L.h,c:KAMI[k].c,n:PAP.n,v:PAP.mesh.visible&&PAP.trail.visible}})`);
T.ok(new Set(G.map((g) => g.s)).size === 8 && G.every((g) => g.s), 'cada dios lanza su figura', G);
T.ok(G.every((g) => g.h === g.c), 'la estela lleva el color de la bendición', G);
T.ok(G.every((g) => g.n >= 1 && g.v), 'figura y estela se dibujan', G);

const R = await p.ev(`return [[0,1],[1,1],[2,1],[3,1],[3,6],[3,5]].map(([r,a])=>{__set(null,r,a);__z(5,0);__tap();const L=PROJ[0].lk;return[L.shape,L.k,L.edge.join()]})`);
T.ok(R.map((r) => r[0]).join() === 'avion,grulla,grulla,fenix,fenix,cuervo', 'sin dios, la forma la da la rareza', R);
T.ok(new Set(R.slice(0, 4).map((r) => r[2])).size === 4, 'cada rareza, su borde', R);

/* sin números rotos y vuelto a vaciar: la estela se seca */
const D = await p.ev(`__set('hachi',2);__z(5,0);__tap();__run(1);const a=OFG.length;let g=0;while(PROJ.length&&g++<90)__run(1);const b=OFG.length,h=PROJ.length;__run(20);draw();return{a,b,h,c:OFG.length,vis:PAP.trail.visible,n:PAP.n,left:P.ofB.filter(s=>s.s===0||s.s===2).length}`);
T.ok(D.a >= 1 && D.b >= 1 && D.h === 0 && D.c === 0 && !D.vis && D.n === D.left, 'al dar, la figura desaparece, la estela se seca y solo quedan los que giran', D);

/* mismo golpe con y sin dibujo: el dibujo no toca la partida. El azar se cuenta dentro de las tres funciones de dibujo (el total de la partida cambia solo de una vez a otra) */
const S = await p.ev(`const o=[ofuStep,ofuDraw,ofuHit],R0=Math.random;let inside=0,calls=0,used=0;const w=f=>(...a)=>{inside++;calls++;try{return f(...a)}finally{inside--}};
 const run=off=>{[ofuStep,ofuDraw,ofuHit]=off?[()=>{},()=>{},()=>{}]:o.map(w);let s=7;Math.random=()=>{if(inside)used++;return(s=(s*16807)%2147483647)/2147483647};__set('kagu',2);const L=[__z(4,0),__z(4.6,.7),__z(5,-.6)];P.ofC=2;P.ofT=time;s=99;__tap();for(let i=0;i<30;i++){__run(2);draw()}const r=L.map(e=>+e.hp.toFixed(6)).join();[ofuStep,ofuDraw,ofuHit]=o;Math.random=R0;return r};const a=run(0),b=run(1);return{a,b,calls,used}`);
T.ok(S.a === S.b && !/^10000,10000,10000/.test(S.a), 'el mismo daño con el dibujo y sin él', S);
T.ok(S.calls > 90 && S.used === 0, 'el dibujo no gasta el azar de la partida', S);

/* con el filtro de papel el color sigue vivo, y con mucha gente no tapa */
const px = (js, only) => p.ev(`${js};const g=renderer.getContext(),w=renderer.domElement.width,h=renderer.domElement.height,shot=()=>{renderer.setRenderTarget(null);if(SUMIE.on)SUMIE.render();else renderer.render(scene,camera);const b=new Uint8Array(w*h*4);g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,b);return b};placeCamera();draw();INKV.mesh.visible=false;${only?'PAP.mesh.visible=false;':''}const A=shot();PAP.mesh.visible=PAP.trail.visible=false;const B=shot();let n=0,s=[0,0,0];for(let i=0;i<A.length;i+=4)if(Math.abs(A[i]-B[i])+Math.abs(A[i+1]-B[i+1])+Math.abs(A[i+2]-B[i+2])>24){n++;for(let j=0;j<3;j++)s[j]+=A[i+j]}INKV.mesh.visible=true;return{f:n/(w*h),c:s.map(v=>Math.round(v/(n||1))),on:SUMIE.on}`);
const cy = await px(`quality=2;__set('yuki');__z(6,0);P.ofC=2;P.ofT=time;__tap();__run(5)`, 1), ge = await px(`__set('fujin');__z(6,0);P.ofC=2;P.ofT=time;__tap();__run(5)`, 1);
T.ok(cy.on && cy.f > 0.0005 && cy.c[2] > cy.c[0] + 15, 'el azul se ve azul con el filtro de papel', cy);
T.ok(ge.c[1] > ge.c[0] + 15, 'el verde se ve verde con el filtro de papel', ge);
const m = await px(`__set('hachi',3,6);for(let i=0;i<20;i++)__z(3+i%5,(i/5|0)*1.2-2);for(let i=0;i<4;i++){P.ofC=2;P.ofT=time;__tap();__run(2)}`);
T.ok(m.f < 0.05, 'cuatro ráfagas de la mejor arma tapan menos del 5 % de la pantalla', m);

const E = await p.ev(`const n=[];for(const q of[0,1,2]){quality=q;KGFX.flash=q>0;__set('benzai',3,6);__z(5,0);__tap();__run(6);draw();n.push(PAP.n)}quality=2;KGFX.flash=true;return n`);
T.ok(E.every((n) => n > 0), 'se ve en las tres calidades y con los destellos apagados', E);
/* los de otro jugador de la sala, y el de aparecer en el suelo desde el aire */
const M = await p.ev(`__set(null);PAP.begin(camera.matrixWorld.elements);const pe=NET.peers,on=NET.on,q={st:{lk:[2,1,'#ffd23a','raijin']},J:P.J.map(v=>v.slice()),th:new Map([[1,{c:'p',k:'ofuda',x:0,y:3,z:0,vx:10,vy:0,vz:0,l:1,ag:.1,e:[]}]])};NET.peers={a:q};NET.on=true;try{mfxShots()}finally{NET.on=on;NET.peers=pe}const n=PAP.n,l=q.th.size;P.otp={t:.05,T:.16};PAP.begin(camera.matrixWorld.elements);otpDraw();const o=PAP.n;P.otp=null;PAP.end();return{n,l,o}`);
T.ok(M.n === 1 && M.l === 1 && M.o === 1, 'también los de otros jugadores y el de aparecer en el suelo', M);
/* Mesa AR: fuera de la ventana de la mesa no se dibuja nada */
const W = await px(`quality=2;__set('fujin');__z(6,0);P.ofC=2;P.ofT=time;__tap();__run(5);PAP.mesh.material.uniforms.uWin.value.set(60,60,1,1)`); await p.ev(`PAP.mesh.material.uniforms.uWin.value.set(0,0,1e6,1e6)`);
T.ok(W.f === 0, 'en la Mesa AR no se sale de la ventana', W);
const X = await p.ev(`return window.__errs.n`);
T.ok(X === 0 && !O.errs.length, 'sin errores', [X, O.errs]);
await O.close(); T.end();
