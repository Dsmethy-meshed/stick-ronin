/* La bandada de la ofuda (27 dic 2026, 02-DOCS/wiki/ftd/ofuda-equilibrio.md): los talismanes giran a tu alrededor, el básico los lanza, el que acierta vuelve y el que falla tarda más. La rareza da más talismanes y más seguimiento. */
import { open, checker } from './editor-page.mjs';
const T = checker(), O = await open(), p = await O.page('index.html', { viewport: { width: 700, height: 560 } });
await p.ev(`window.requestAnimationFrame=()=>0;startGame();return SRINK.textures().load`);
await p.ev(`kgHide();window.__calm=()=>{waveQueue=1;waveBreak=0;waveSpawnT=yokaiT=spiderT=raidT=1e9;state='play';P.inv=9;P.hp=P.hpMax;LOOT.length=MENAS.length=0;if(window.EP)EP.length=0};
window.__set=(r=0,a=1,ka)=>{resetGame();state='play';const it=genWeapon('ofuda',r);it.afi=a;RUN.wpn=[it,genWeapon('yumi')];wIdx=0;RUN.kg.slots=ka?{kiri:{ka,lv:1}}:{};RUN.kg.fus={};refreshSM();P.x=0;P.z=-2;P.y=groundAt(0,30,-2);P.yaw=P.ryaw=P.heading=0;pad.lx=pad.ly=0;for(let i=0;i<10;i++){__calm();step()}zs.length=0;PROJ.length=0;parts.length=0;INKV.clear()};
window.__z=(x,z,vx=0)=>{addZombie(P.x+x,P.y,P.z+z);const e=zs[zs.length-1];e.rise=e.spawnT=0;e.zt=null;e.champ=null;e.yr=e.yrMax=0;e.hp=e.maxhp=1e6;e.__p=[e.x,e.z];e.__v=vx;return e};
window.__run=(n,f)=>{for(let i=0;i<n;i++){__calm();hitstop=slowT=0;step();for(const e of zs)if(e.__p){e.__p[0]+=e.__v*DT;e.x=e.__p[0];e.z=e.__p[1];e.vx=e.vz=0}if(f&&f(i))return i+1}return n};
window.__fly=()=>PROJ.filter(q=>q.k==='ofuda').length;window.__orb=()=>P.ofB?P.ofB.filter(s=>s.s===0).length:-1;
/* un toque; devuelve cuántos salen */
window.__tap=()=>{const a=new Set(PROJ);press('atk');let n=0;__run(20,()=>(n=PROJ.filter(q=>q.k==='ofuda'&&!a.has(q)).length)>0);return n};
window.__wait=()=>__run(120,()=>!(P.shotCd>0))`);

const N = await p.ev(`return[0,1,2,3].map(r=>{__set(r);__run(30);const L=P.ofB||[];draw();return{n:__orb(),d:L.map(s=>+Math.hypot(s.x-P.x,s.z-P.z).toFixed(2)),h:L.map(s=>+(s.y-P.y).toFixed(2)),v:PAP.n}})`);
T.ok(N.map((q) => q.n).join() === '3,4,5,6', 'la rareza da más talismanes: 3, 4, 5 y 6', N);
T.ok(N.every((q) => q.d.length && q.d.every((d) => d > 0.6 && d < 1.3) && q.h.every((h) => h > 0.6 && h < 2)), 'giran a tu alrededor, a la altura del pecho', N);
T.ok(N.every((q) => q.v === q.n), 'se ven los que te quedan', N);

const G = await p.ev(`return[0,3].map(r=>{__set(r);__z(0,5);const o=[];for(let i=0;i<3;i++){const b=__orb();const n=__tap();o.push([b,n,__orb()]);__wait()}return o})`);
T.ok(G.every((g) => g[0][1] === 1 && g[1][1] === 1), 'los toques 1 y 2 lanzan uno', G);
T.ok(G.every((g) => g[2][1] === g[2][0] && g[2][1] >= 2 && g[2][2] === 0), 'el toque 3 lanza todos los que tienes', G);
T.ok(G[1][2][1] > G[0][2][1], 'y con la Legendaria son más', G);

/* el que acierta vuelve; el que falla se quema y tarda más */
const B = await p.ev(`const f=(z,r=0)=>{__set(r);if(z)__z(0,z);__tap();let back=0;const n=__run(400,()=>{if(P.ofB.some(s=>s.s===2))back=1;return __orb()===P.ofB.length});return[+(n*DT).toFixed(2),back]};return{near:f(3),far:f(9),miss:f(0)}`);
T.ok(B.near[1] === 1 && B.far[1] === 1 && B.miss[1] === 0, 'el que acierta vuelve volando y el que falla no', B);
T.ok(B.near[0] < B.far[0] && B.near[0] < 0.6 && B.miss[0] > B.far[0] + 0.3 && B.miss[0] < 2.6, 'cuanto más cerca, antes vuelve; fallar es lo más lento', B);
const Z = await p.ev(`__set(0);const o=[];for(let i=0;i<3;i++){o.push(__tap());__wait()}o.push(__orb());press('atk');const n=__run(150,()=>__fly()>0&&P.ofB.filter(s=>s.s===1).length>0&&__orb()<3);o.push(+(n*DT).toFixed(2));__set(0);for(let i=0;i<240;i++){if(i%6===0)press('atk');__run(1)}o.push(PROJ.length,window.__errs.n);return o`);
T.ok(Z.slice(0, 3).join() === '1,1,1' && Z[3] === 0, 'fallando los tres te quedas sin talismanes un momento', Z);
const Q = await p.ev(`__set(0);__z(0,4);for(let i=0;i<3;i++){__tap();__wait()}for(const s of P.ofB){s.s=3;s.t=.5;s.p=null}PROJ.length=0;press('atk');let at=0;__run(60,i=>{if(__fly()){at=i*DT;return true}});return+at.toFixed(2)`);
T.ok(Q > 0.4 && Q < 0.62, 'si pulsas sin ninguno, el toque se guarda y sale en cuanto hay', Q);

/* seguimiento: apuntas al parado sin hacer nada; al que se cruza, según la rareza */
const S = await p.ev(`const hit=(r,x,z,v)=>{__set(r);const e=__z(x,z,v);__tap();__run(90,()=>!__fly());return e.hp<1e6?1:0};return[0,1,2,3].map(r=>({r,q:[[0,3],[3,5],[-6,3],[0,-6],[8,-5]].map(([x,z])=>hit(r,x,z,0)).join(''),v:[1,2,3,4,5,6,8].map(v=>hit(r,-v*.2,8,v)).join('')}))`);
T.ok(S.every((s) => s.q === '11111'), 'sin joystick, a un enemigo parado le da cualquiera, esté donde esté', S);
const sc = S.map((s) => [...s.v].reduce((a, b) => a + +b, 0));
T.ok(sc[0] <= 2 && sc[0] < sc[1] && sc[1] < sc[2] && sc[2] <= sc[3] && sc[3] === 7, 'al que se cruza corriendo: la común casi nunca, la Legendaria siempre', S);
const D = await p.ev(`return[2,3].map(r=>{__set(r);const a=__z(0,7),b=__z(3,9);__tap();__run(6);a.alive=false;zs=zs.filter(e=>e!==a);__run(90,()=>!__fly());return b.hp<1e6?1:0})`);
T.ok(D[0] === 0 && D[1] === 1, 'solo la Legendaria busca otro si su enemigo muere', D);
const A = await p.ev(`return[0,1,2,3].map(r=>[20,45,80,170].map(g=>{__set(r);const a=g*Math.PI/180,e=__z(Math.sin(a)*6,Math.cos(a)*6),q=ofuPick({m:1,x:0,z:1},14);return q===e?1:0}).join(''))`);
T.ok(A.join() === '1000,1100,1110,1111', 'corriendo hacia un lado: la común solo ve lo que tienes delante, la Legendaria también a tu espalda', A);
const M = await p.ev(`__set(3);const L=[__z(-1.5,6),__z(1.5,6),__z(0,7)];P.ofC=2;P.ofT=time;__tap();const t=new Set(PROJ.filter(q=>q.k==='ofuda').map(q=>q.tg));return[t.size,PROJ.length]`);
T.ok(M[0] === 3 && M[1] === 6, 'el toque 3 se reparte entre los enemigos que hay', M);

/* montura, cambio de arma y arma mejorada a media partida */
const C = await p.ev(`__set(0);for(let i=0;i<3;i++){__tap();__wait()}const a=__orb();press('dash');__run(2);const m=!!P.crane,b=__orb();__run(40);const L=P.ofB.map(s=>+Math.hypot(s.x-P.x,s.z-P.z).toFixed(2));return{a,m,b,L}`);
T.ok(C.a === 0 && C.m && C.b === 3 && C.L.every((d) => d > 0.8), 'al montar tienes la bandada entera y no se mete en el animal', C);
const W = await p.ev(`__set(0);for(let i=0;i<3;i++){__tap();__wait()}for(const s of P.ofB){s.s=3;s.t=.5;s.p=null}PROJ.length=0;const a=__orb();P.atk=null;switchWeapon();__run(2);draw();const v=PAP.n;P.atk=null;switchWeapon();__run(1);const b=__orb();__run(200);const c=__orb();RUN.wpn[0].rar=2;refreshSM();__run(3);const d=P.ofB.length;RUN.wpn[0].rar=0;refreshSM();__run(3);return{a,v,b,c,d,e:P.ofB.length}`);
T.ok(W.a === 0 && W.b === 0 && W.c === 3, 'cambiar de arma y volver no los rellena', W);
T.ok(W.d === 5 && W.e === 3, 'si el arma cambia de rareza, la bandada también', W);
const V = await p.ev(`__set(0);RUN.wpn[0].afi=1;switchWeapon();__run(3);const k=PROJ.length;PAP.begin(camera.matrixWorld.elements);ofuDraw();return[weapon().id,PAP.n,k]`);
T.ok(V[0] === 'yumi' && V[1] === 0, 'con otra arma en la mano no se ven', V);
/* jugador de otra sala: se ven los suyos */
const R = await p.ev(`__set(2);const o=mntNet===undefined?0:ofuNet();return o`);
T.ok(R === 5, 'a los demás de la sala les llega cuántos te quedan', R);
/* textos: lo que dice la forja es lo que hace el juego */
const F = await p.ev(`return[0,1,2,3].map(r=>{const it=genWeapon('ofuda',r);it.afi=1;const d=document.createElement('div');d.innerHTML=ofuChips(it);return d.textContent})`);
T.ok(F.every((t, i) => t.includes('×' + (3 + i))) && new Set(F).size === 4 && !/Explosión|Cadencia|Alcance/.test(F.join()), 'la forja dice cuántos talismanes y cuánto persiguen', F);
const FL = await p.ev(`return[0,1,2,3].map(r=>{__set(0);RUN.wpn[0]=genWeapon('katana');refreshSM();const L={x:P.x,y:P.y,z:P.z,t:9,item:{uid:99,kind:'arma',type:'ofuda',rar:r}};try{fjNear(null);fjNear(L);return document.getElementById('fjPick').textContent}catch(e){return String(e)}finally{FJN=null}})`);
T.ok(FL.every((t, i) => t.includes('×' + (3 + i) + ' ') && t.includes('Persigue')), 'la tarjeta de una ofuda del suelo dice lo mismo', FL);
const X = await p.ev(`return window.__errs.n`); T.ok(X === 0 && !O.errs.length, 'sin errores', [X, O.errs]);
await O.close(); T.end();
