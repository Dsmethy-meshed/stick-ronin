/* Andar por las paredes y subir solo a los bordes (24 dic 2026). Ficha: 02-DOCS/wiki/ftd/andar-por-paredes.md
   node tests/e2e/verify-paredes.mjs    VER=1 detalle */
import { open } from './editor-page.mjs';
const O = await open(), VER = process.env.VER; let bad = 0;
const ok = (c, m, x) => { if (!c) bad++; console.log((c ? '✓ ' : '✗ ') + m + (c && !VER ? '' : ' ' + JSON.stringify(x ?? ''))); };
const p = await O.page('index.html', { viewport: { width: 360, height: 360 } });
await p.ev('window.requestAnimationFrame=()=>0;startGame();KGFX.pmodel=true;zmpBoot()');
await p.waitForFunction(() => window.__e('(ZMP.ready||ZMP.failed)&&TOWN.ready'), null, { timeout: 60000 });
await p.ev(`kgHide();state='play';
 window.__calm=()=>{zs.length=0;waveQueue=0;waveBreak=0;waveSpawnT=yokaiT=spiderT=raidT=1e9;oniLeft=1;state='play';P.inv=9;P.hp=P.hpMax;LOOT.length=MENAS.length=0};
 window.__reset=()=>{resetGame();state='play';RUN.wpn=[genWeapon('katana',0),genWeapon('maza')];wIdx=0;refreshSM();pad.lx=pad.ly=0;input.atkH=false};
 /* con la cámara al frente, el joystick va al revés que el mundo */
 camYaw=0;window.__stick=(wx,wz)=>{camYaw=0;pad.lx=-wx;pad.ly=-wz};
 /* va contra una caja desde fuera, por el lado n y con desvío off, hasta pisar algo a la altura top */
 window.__up=(b,n,off,top,o)=>{o=o||{};__reset();const cx=(b.x0+b.x1)/2,cz=(b.z0+b.z1)/2,hx=(b.x1-b.x0)/2,hz=(b.z1-b.z0)/2,g=o.g??2.2;
  P.x=cx+n[0]*(hx+g)+(n[0]?0:off*hx);P.z=cz+n[1]*(hz+g)+(n[1]?0:off*hz);const fy=o.y??top-1;P.y=groundAt(P.x,fy,P.z,.01);P.yaw=P.heading=Math.atan2(-n[0],-n[1]);
  if(!mapIn(P.x,P.z,.4)||boxAt(P.x-.3,P.y+.03,P.z-.3,P.x+.3,P.y+1.8,P.z+.3))return null;const y0=P.y;if(top-y0<(o.min??1.4)||top-y0>(o.max??99))return null;
  /* camino libre: nada entre medias (rocas, farolas) ni encima (techo de la cueva, puente) */
  if(o.free){const fx=n[0]?cx+n[0]*(hx+.3):P.x,fz=n[1]?cz+n[1]*(hz+.3):P.z;if(boxAt(Math.min(fx,P.x)-.27,y0+.7,Math.min(fz,P.z)-.27,Math.max(fx,P.x)+.27,y0+1.8,Math.max(fz,P.z)+.27)||boxAt(fx-.27,y0+.7,fz-.27,fx+.27,top+1.8,fz+.27))return null}
  let anc=0,t=-1,wall=0,ymx=y0,fold=9,jmp=0,pv=null,af=0;for(let i=0;i<(o.n||240);i++){__calm();__stick(-n[0],-n[1]);if(af)__stick(n[0],n[1]);if(o.jump&&i===(o.at??10))press('jump');step();if(P.anchor)anc++;if(P.wall)wall++;ymx=Math.max(ymx,P.y);
   /* al trepar el tronco no se dobla cabeza abajo y ningún punto da un salto (ni en los 12 fotogramas de después, tirando hacia atrás) */
   {const J=P.Jdraw.map(l=>toW(P,P.ryaw,l));if(P.vault||af)fold=Math.min(fold,P.J[1][1]-P.J[3][1]);if(pv&&(P.vault?P.vault.kind==='climb':af))for(let k=0;k<12;k++)jmp=Math.max(jmp,Math.hypot(J[k][0]-pv[k][0],J[k][1]-pv[k][1],J[k][2]-pv[k][2]));pv=J}
   if(af&&P.vault&&P.vault.kind!=='climb')break;/* empieza otra cosa: saltar un obstáculo lo mide verify-vault */
   if(P.onGround&&!P.vault&&P.y>top-.06){if(t<0)t=i;if(++af>12)break;__stick(n[0],n[1])}}
  __stick(0,0);return{h:+(top-y0).toFixed(2),t,anc,wall,ymx:+(ymx-y0).toFixed(2),fold,jmp,en:[P.x,P.y,P.z].map(v=>+v.toFixed(1))}}`);
const D4 = '[[1,0],[-1,0],[0,1],[0,-1]]', ALL = [];

/* 1. los tejados de los puentes (el del vídeo) */
{
  const R = JSON.parse(await p.ev(`const o=[];for(const P0 of TOWN.P.filter(q=>q.n==='puente')){const b=P0.own[3];for(const n of ${D4})for(const f of[-.6,0,.6])for(const at of[4,12]){const r=__up(b,n,f,b.y1,{jump:1,at,g:1.6,max:3.5,min:1.5,n:200});if(r)o.push({...r,n,f,at})}}return JSON.stringify(o)`));
  ALL.push(...R); const no = R.filter((r) => r.t < 0); ok(R.length >= 8 && !no.length, `tejado del puente: sube con un salto en ${R.length - no.length} de ${R.length}`, no.slice(0, 4));
  ok(R.length && !R.some((r) => r.anc), 'la espada no se clava nunca', R.filter((r) => r.anc).length);
}
/* 2. edificios y terrazas, solo empujando el joystick */
for (const [k, name, min] of [['yagura', 'torre', 6], ['castillo', 'castillo', 4], ['machiya', 'casa', 8], ['machiya_b', 'casa baja', 6], ['kura', 'almacén', 4], ['pagoda', 'pagoda', 3]]) {
  const R = JSON.parse(await p.ev(`const o=[];for(const Q of TOWN.P.filter(q=>q.n==='${k}').slice(0,8)){const b=Q.own['${k}'==='pagoda'?1:0],top='${k}'==='pagoda'?Q.own[2].y1:b.y1;for(const n of ${D4})for(const f of[-.4,.3]){const r=__up(b,n,f,top,{n:260,max:8.3,g:${k === 'pagoda' ? 0.75 : 1.8}});if(r)o.push({...r,n,f,x:Q.x,z:Q.z})}}return JSON.stringify(o)`));
  ALL.push(...R); const no = R.filter((r) => r.t < 0); ok(R.length >= min && !no.length, `${name}: sube solo en ${R.length - no.length} de ${R.length}`, no.slice(0, 4));
}
{
  const R = JSON.parse(await p.ev(`const o=[];for(const b of TOWN.T.filter(b=>!b.cave&&b.x1-b.x0>3&&b.z1-b.z0>3))for(const n of ${D4})for(const f of[-.5,.1,.6]){const r=__up(b,n,f,b.y1,{n:260,min:3,max:8.3,free:1});if(r)o.push({...r,n,f,b:[b.x0,b.x1,b.z0,b.z1,b.y1]})}return JSON.stringify(o)`));
  ALL.push(...R); const no = R.filter((r) => r.t < 0); ok(R.length >= 12 && !no.length, `terrazas de 4 y 8 m: sube solo en ${R.length - no.length} de ${R.length}`, no.slice(0, 5));
}
{
  const f = ALL.reduce((a, r) => (r.fold < a.fold ? r : a)), j = ALL.reduce((a, r) => (r.jmp > a.jmp ? r : a));
  ok(f.fold > 0.1, 'al trepar, el tronco no se dobla cabeza abajo', f); ok(j.jmp < 0.5, 'al trepar y al acabar, sin saltos de postura', j);
}
/* 3. muro sin fin: sube, se cansa y cae */
const inf = (sx, sz, up, w) => p.ev(`BOXES.length=0;const W={x0:-60,x1:60,y0:0,y1:60,z0:2,z1:8${w || ''}};BOXES.push(GROUND,W);BGN=-1;PHYS.invalidate();__reset();P.x=0;P.z=0;P.y=0;P.yaw=P.heading=0;P.onGround=true;const K=ZMP.skel,D=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
 const R={top:0,wall:0,air:0,down:-1,dx:0,hang:0,sole:[],inw:0,bone:0,miss:0,jump:0,knee:9,elbow:9,head:9};let was=false,x0=0,prev=null,still=0,ly=0;
 for(let i=0;i<420;i++){zs.length=0;waveQueue=0;waveBreak=99;waveSpawnT=yokaiT=spiderT=raidT=1e9;state='play';P.inv=0;P.hp=P.hpMax;LOOT.length=0;if(P.wall)was=true;__stick(P.wall||P.onGround&&!was?${sx}:0,P.wall||P.onGround&&!was?${sz}:0);step();
  R.top=Math.max(R.top,P.y);if(P.wall){R.wall++;R.dx=Math.max(R.dx,Math.abs(P.x));}
  still=!P.onGround&&Math.abs(P.y-ly)<.004&&${up}?still+1:0;R.hang=Math.max(R.hang,still);ly=P.y;
  const J=P.Jdraw.map(l=>toW(P,P.ryaw,l));ZMP.begin();ZMP.add(J,P.ryaw,1,null,null,0,null,roninOpt());ZMP.end();const o=J[3],q0=ZMP.poseQ,S=ZMP.sol.pos.map(q=>q.slice());for(let k=1;k<22;k++)R.bone=Math.max(R.bone,Math.abs(D(S[k],S[K.par[k]])-Math.hypot(...K.off[k])));
  if(P.wall&&P.wk>.98&&R.wall>14){const d=[J[9],J[11]].map(f=>2-f[2]);R.sole.push(Math.min(...d.map(Math.abs)));R.inw=Math.max(R.inw,-Math.min(...d));R.head=Math.min(R.head,2-J[0][2]);R.miss=Math.max(R.miss,...ZMP.miss);
   const bend=(a,m,b,f)=>{const A=J[a],C=J[b],M=J[m],ab=[C[0]-A[0],C[1]-A[1],C[2]-A[2]],l=ab[0]**2+ab[1]**2+ab[2]**2,t=((M[0]-A[0])*ab[0]+(M[1]-A[1])*ab[1]+(M[2]-A[2])*ab[2])/l,q=[M[0]-A[0]-ab[0]*t,M[1]-A[1]-ab[1]*t,M[2]-A[2]-ab[2]*t];return Math.hypot(...q)>.05?q[0]*f[0]+q[1]*f[1]+q[2]*f[2]:9};
   const F=dirW(P.ryaw,wRot([0,0,1]));R.knee=Math.min(R.knee,bend(3,8,9,F),bend(3,10,11,F));}
  if(prev&&i>2)for(let k=0;k<12;k++)R.jump=Math.max(R.jump,D(J[k],prev[k]));prev=J.map(q=>q.slice());
  if(was&&!P.wall&&P.onGround){R.down=i;break}}
 R.sole.sort((a,b)=>a-b);R.sole=R.sole[R.sole.length*.5|0];return JSON.stringify(R)`).then(JSON.parse);
const has = await p.ev('return typeof wRot==="function"&&typeof WALL==="object"'); if (!has) { await p.ev('window.wRot=v=>v'); }
const U = await inf(0, 1, true), L = await inf(0.95, 0.3, false);
ok(has && U.top > 7 && U.top < 11, 'muro sin fin: sube entre 7 y 11 m', U.top); ok(U.down > 0, 'y al cansarse cae al suelo', U.down); ok(U.hang < 12, 'sin quedarse colgado en el aire', U.hang);
ok(has && L.dx > 7, 'corre de lado más de 7 m', L.dx);
for (const [n, r] of [['hacia arriba', U], ['de lado', L]]) {
  ok(r.sole < 0.12 && r.inw < 0.16, `${n}: los pies van en la pared`, [r.sole, r.inw]); ok(r.head > 0.7 && r.head < 1.35, `${n}: el cuerpo sale del muro, agachado (la cabeza, a ${r.head.toFixed(2)} m)`, r.head);
  ok(r.bone < 0.002 && r.miss < 0.05, `${n}: huesos de largo fijo`, [r.bone, r.miss]); ok(r.knee > -0.04, `${n}: rodillas hacia delante`, r.knee); ok(r.jump < 0.5, `${n}: sin saltos de postura`, r.jump);
}
/* 4. mejoras y borde del mapa */
if (has) {
  await p.ev('META.t.wall=5;mtCalc();refreshSM()'); const A = await inf(0, 1, true); ok(A.top > U.top * 1.4, 'Pies de gato al máximo: sube bastante más', [U.top, A.top]);
  await p.ev('META.t.wall=0;META.t.wallv=3;mtCalc();refreshSM()'); const B = await inf(0, 1, true); ok(B.top > U.top * 1.15, 'Paso de sombra: sube más deprisa', [U.top, B.top]); await p.ev('META.t.wallv=0;mtCalc();refreshSM()');
} else ok(false, 'mejoras del árbol');
{ const E = await inf(0, 1, true, ',edge:1'); ok(E.wall === 0, 'el borde invisible del mapa no se escala', E.wall); }
await p.close();

/* 5. la ventana bajo el alero, con la cámara del juego */
{
  const q = await O.page('index.html', { viewport: { width: 360, height: 360 } }); await q.ev('window.requestAnimationFrame=()=>0;startGame()'); await q.waitForFunction(() => window.__e('TOWN.ready'), null, { timeout: 60000 });
  const r = JSON.parse(await q.ev(`kgHide();resetGame();const go=(x,y,z,n)=>{P.x=x;P.z=z;P.y=y;P.vx=P.vz=P.vy=0;CUT.k=CUT.v=0;for(let i=0;i<n;i++){zs.length=0;waveQueue=0;waveBreak=99;state='play';P.inv=9;P.x=x;P.z=z;P.y=y;step();placeCamera()}return{k:+CUT.k.toFixed(2),ring:typeof cutRing!=='undefined'&&cutRing.visible}};
   const b=TOWN.P.find(q=>q.n==='puente').own[3],Y=TOWN.P.find(q=>q.n==='yagura').own[0],cz=(Y.z0+Y.z1)/2,cx=(Y.x0+Y.x1)/2;
   return JSON.stringify({bajo:go((b.x0+b.x1)/2,b.y0-2.4,(b.z0+b.z1)/2,60),alero:go(cx,groundAt(cx,Y.y0+.2,Y.z1+.35),Y.z1+.35,60),encima:go((b.x0+b.x1)/2,b.y1,(b.z0+b.z1)/2,60),claro:go(-9,groundAt(-9,30,11),11,60)})`));
  ok(r.bajo.k > 0.9 && r.bajo.ring, 'dentro del puente: ventana abierta y aro entero', r.bajo); ok(r.alero.k > 0.9, 'pegado a la torre, bajo el alero: ventana abierta', r.alero);
  ok(r.encima.k < 0.05 && !r.encima.ring, 'encima del tejado: cerrada', r.encima); ok(r.claro.k < 0.05, 'al aire libre: cerrada', r.claro); await q.close();
}
await O.close(); console.log(bad ? `✗ ${bad} fallos` : '✓ todo bien'); process.exit(bad ? 1 : 0);
