/* Monturas de papel de la ofuda (27 dic 2026, 02-DOCS/wiki/ftd/monturas-papel.md): el animal del dios del especial, el rōnin sentado, y el mismo vuelo y el mismo golpe de siempre. */
import { open, checker } from './editor-page.mjs';
const T = checker(), O = await open(), p = await O.page('index.html', { viewport: { width: 700, height: 560 } });
await p.ev(`window.requestAnimationFrame=()=>0;startGame();return SRINK.textures().load`);
await p.ev(`kgHide();window.__calm=()=>{waveQueue=1;waveBreak=0;waveSpawnT=yokaiT=spiderT=raidT=1e9;state='play';P.inv=9;P.hp=P.hpMax;LOOT.length=MENAS.length=0};
window.__set=(ka,r=3,q='waza')=>{resetGame();state='play';NET.on=false;RUN.wpn=[genWeapon('ofuda',r),genWeapon('yumi')];wIdx=0;RUN.kg.slots=ka?{[q]:{ka,lv:1}}:{};RUN.kg.fus={};refreshSM();P.x=0;P.z=-4;P.y=groundAt(0,30,-4);P.yaw=P.ryaw=P.heading=0;pad.lx=pad.ly=0;BIRD=null;for(let i=0;i<10;i++){__calm();step()}zs.length=0;PROJ.length=0;parts.length=0;INKV.clear()};
window.__z=(x,z)=>{addZombie(P.x+x,P.y,P.z+z);const e=zs[zs.length-1];e.rise=e.spawnT=0;e.hp=e.maxhp=1e4;e.__p=[e.x,e.z];return e};
window.__run=(n,f)=>{for(let i=0;i<n;i++){__calm();hitstop=slowT=0;if(f)f(i);step();for(const e of zs)if(e.__p){e.x=e.__p[0];e.z=e.__p[1];e.vx=e.vz=0}}};
window.__ride=(ka,r,q)=>{__set(ka,r,q);craneStart(0);__run(45);placeCamera();draw()}`);
const GO = ['raijin', 'fujin', 'kagu', 'yuki', 'hachi', 'tsuku', 'benzai', 'inari'];

const G = await p.ev(`return [null].concat(${JSON.stringify(GO)}).map(k=>{__ride(k);const L=P.crane&&P.crane.lk;return{k,n:L&&L.name,ink:L&&L.ink,vis:MNT.mesh.visible&&MNT.hull.visible}})`);
T.ok(G.map((g) => g.n).join() === 'grulla,dragon,corcel,leon,ciervo,jabali,conejo,carpa,zorro', 'cada dios del especial trae su animal; sin dios, la grulla', G);
T.ok(G.every((g) => g.vis), 'todas se dibujan');
const Q = await p.ev(`__ride('raijin',3,'kiri');return P.crane.lk.name`); T.ok(Q === 'grulla', 'manda la bendición del especial, no la del ataque', Q);

/* sentado: cadera sobre el lomo, una pierna a cada lado, rodillas delante y manos por delante; también disparando hacia los lados y hacia atrás */
const SIT = `const q=l=>{const w=toW(P,P.ryaw,l),dx=w[0]-P.x,dz=w[2]-P.z,h=P.crane.yaw,c=Math.cos(h),s=Math.sin(h);return[dx*c-dz*s,w[1]-P.y,dx*s+dz*c]},J=P.J.map(q);return{pel:J[3],kL:J[8],fL:J[9],kR:J[10],fR:J[11],hd:J[0],nk:J[1],hL:J[5],hR:J[7],sad:RIDE.y,tw:angDiff(P.yaw,P.crane.yaw)}`;
for (const k of [null, 'raijin', 'benzai']) { const s = await p.ev(`__ride(${JSON.stringify(k)});${SIT}`), d = s.pel[1] - s.sad, sd = (a) => Math.sign(a[0]);
  T.ok(d > 0.02 && d < 0.2 && Math.abs(s.pel[0]) < 0.06, 'cadera apoyada en el lomo: ' + k, s); T.ok(sd(s.fL) !== sd(s.fR) && Math.abs(s.fL[0]) > 0.22 && Math.abs(s.fR[0]) > 0.22 && s.fL[1] < s.sad && s.fR[1] < s.sad, 'una pierna a cada lado: ' + k, s);
  T.ok(s.kL[2] > s.pel[2] + 0.1 && s.kR[2] > s.pel[2] + 0.1 && s.kL[1] > s.fL[1] && s.kR[1] > s.fR[1], 'rodillas delante y por encima del pie: ' + k, s); T.ok(s.hd[1] > s.nk[1] && s.nk[1] > s.pel[1] + 0.35, 'tronco erguido: ' + k, s); }
const B = await p.ev(`const o=[];for(const a of[1.5,3,-1.5]){__ride('kagu');__z(Math.sin(a)*6,Math.cos(a)*6);let sh=0;__run(40,i=>{P.shotCd=0;if(i===0||i===12)press('atk');sh=Math.max(sh,PROJ.length)});P.shotT=.2;__run(1);const r=(()=>{${SIT}})();r.sh=sh;o.push(r)}return o`);
T.ok(B.every((s) => s.sh > 0 && Math.sign(s.fL[0]) !== Math.sign(s.fR[0]) && s.kL[2] > 0.05 && s.kR[2] > 0.05), 'dispara a los lados y atrás sin girar las piernas sobre la montura', B);

/* el dibujo no toca la partida: mismo vuelo, mismo golpe y ni un número al azar */
const S = await p.ev(`const o=[mntStep,craneDraw],R0=Math.random;let inside=0,used=0,calls=0;const w=f=>(...a)=>{inside++;calls++;try{return f(...a)}finally{inside--}};
 const run=off=>{[mntStep,craneDraw]=off?[()=>{},()=>{}]:o.map(w);let s=7;Math.random=()=>{if(inside)used++;return(s=(s*16807)%2147483647)/2147483647};__set('kagu',1);const L=[__z(1,7),__z(-1,8),__z(0,9)],W=[];craneStart(0);let n=0;while(P.crane&&n++<400){__run(1,()=>{pad.ly=n>90?1:0});if(n%3===0)draw();if(n%30===0)W.push([P.x,P.y,P.z].map(v=>+v.toFixed(5)).join())}pad.ly=0;let g=0;while(BIRD&&g++<200){__run(1);draw()}const r=[n,g,L.map(e=>+e.hp.toFixed(5)).join(),W.join('|')].join(' ');[mntStep,craneDraw]=o;Math.random=R0;return r};const a=run(0),b=run(1);return{a,b,used,calls}`);
T.ok(S.a === S.b && !/10000,10000,10000/.test(S.a), 'mismo vuelo, misma duración y mismo daño con el dibujo y sin él', S); T.ok(S.calls > 100 && S.used === 0, 'el dibujo no gasta el azar de la partida', S.used);

/* suelta, explota y no se queda nada colgado */
const E = await p.ev(`__ride('yuki');__z(0,9);craneEnd(true);__run(3);draw();const a=[!!BIRD,MNT.mesh.visible,BIRD&&BIRD.lk.name,!!P.crane];let g=0;while(BIRD&&g++<200)__run(1);draw();return{a,g,vis:MNT.mesh.visible||MNT.hull.visible}`);
T.ok(E.a[0] && E.a[1] && E.a[2] === 'ciervo' && !E.a[3] && E.g < 200 && !E.vis, 'suelta es el mismo animal, y al explotar desaparece', E);
const X = await p.ev(`const v=()=>{draw();return MNT.mesh.visible};__ride('hachi');const a=v();resetGame();state='play';const b=v();__ride('hachi');wIdx=1;__run(2);let g=0;while(BIRD&&g++<250)__run(1);const c=v();__ride('hachi');fjReset();P.crane=null;return{a,b,c,d:v()}`);
T.ok(X.a && !X.b && !X.c && !X.d, 'partida nueva, cambio de arma y limpieza la quitan', X);
const N = await p.ev(`const r=[];for(const q of[0,1,2]){quality=q;KGFX.flash=q>0;__ride('tsuku');__run(30);draw();r.push([MNT.mesh.visible,INKV.list.length])}quality=2;KGFX.flash=true;return r`);
T.ok(N.every((q) => q[0]) && N[0][1] === 0 && N[2][1] > 0 && N[2][1] < 14, 'se ve en las tres calidades; el aura solo si el móvil puede', N);
const H = await p.ev(`__ride('fujin');P.crane.yaw=.7;const st=mntNet();P.crane=null;const J=P.J.map(l=>toW(P,P.ryaw,l));const pr={J,st:{mt:st}};mntPeer(pr);const a=pr.mnt.mesh.visible;pr.st.mt=0;mntPeer(pr);return{st,a,b:pr.mnt.mesh.visible}`);
T.ok(H.a && !H.b && H.st[0] === 'fujin', 'los demás jugadores de la sala también la ven', H);

/* color y Mesa AR */
const px = (js) => p.ev(`${js};const g=renderer.getContext(),w=renderer.domElement.width,h=renderer.domElement.height,shot=()=>{renderer.setRenderTarget(null);if(SUMIE.on)SUMIE.render();else renderer.render(scene,camera);const b=new Uint8Array(w*h*4);g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,b);return b};INKV.mesh.visible=false;MNT.mesh.castShadow=false;/* en la mesa no hay sombras */renderer.shadowMap.needsUpdate=true;const A=shot();MNT.mesh.visible=MNT.hull.visible=false;const B=shot();MNT.mesh.castShadow=true;let n=0,c=[0,0,0];for(let i=0;i<A.length;i+=4){const d=Math.abs(A[i]-B[i])+Math.abs(A[i+1]-B[i+1])+Math.abs(A[i+2]-B[i+2]);if(d>60){n++;for(let k=0;k<3;k++)c[k]+=A[i+k]}}return{f:n/w/h,c:c.map(v=>v/Math.max(1,n)|0),on:SUMIE.on}`);
const cy = await px(`quality=2;__ride('yuki')`), go = await px(`__ride('raijin')`); T.ok(cy.f > 0.004 && cy.c[2] > cy.c[0] + 15 && go.c[0] > go.c[2] + 40, 'azul y oro siguen vivos con el filtro de papel', { cy, go }); T.ok(cy.f < 0.09 && go.f < 0.09, 'no tapa la pantalla', { cy, go });
const W = await px(`__ride('fujin');MNT.mesh.material.uniforms.uWin.value.set(60,60,1,1)`); await p.ev(`MNT.mesh.material.uniforms.uWin.value.set(0,0,1e6,1e6)`); T.ok(W.f < 0.004, 'Mesa AR: fuera de la ventana no se dibuja', W);
const V = await p.ev(`const x=ZMP.parts.map(q=>q.xray&&q.xray.renderOrder);__ride('yuki');const a=ZMP.parts.every(q=>!q.xray||q.xray.renderOrder<MNT.mesh.renderOrder);P.crane=null;draw();return{n:ZMP.parts.length,a,b:ZMP.parts.every(q=>!q.xray||q.xray.renderOrder===20)}`); T.ok(V.a && V.b, 'la silueta roja del rōnin no se pinta sobre su montura, y a pie sigue igual', V);
const er = await p.ev('return window.__errs.n'); T.ok(!er && !O.errs.length, 'sin errores', [er, O.errs]);
await O.close(); T.end();
