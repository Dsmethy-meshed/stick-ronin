/* r0-1 y r0-2: la ciudad no atasca al jugador ni a los enemigos, en el juego real.
   node tests/e2e/verify-ciudad.mjs    RUNS=300 recorridos de 25 s · SWEEPS=300000 dashes sueltos · PAGES=6 en paralelo · SEED=1 primera semilla */
import { chromium } from 'playwright-core';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { findChrome, noNet } from './chrome.mjs';

const root = process.env.ROOT || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'); /* ROOT: otra copia del juego, para comparar */
const RUNS = +(process.env.RUNS || 300), PAGES = +(process.env.PAGES || 6), SEED = +(process.env.SEED || 1), SWEEPS = +(process.env.SWEEPS || 300000);
const MIME = { html: 'text/html; charset=utf-8', js: 'application/javascript', json: 'application/json', wasm: 'application/wasm' };
const srv = http.createServer((q, r) => {
  const p = decodeURIComponent(q.url.split('?')[0]), f = path.join(root, p === '/' ? 'index.html' : p);
  fs.readFile(f, (e, d) => {
    if (e) { r.writeHead(404); r.end(); return; }
    if (f.endsWith('index.html')) { const s = d.toString(), i = s.lastIndexOf('requestAnimationFrame(frame)'); d = s.slice(0, i) + 'window.__e=x=>eval(x);' + s.slice(i); }
    r.writeHead(200, { 'content-type': MIME[f.split('.').pop()] || 'application/octet-stream' }); r.end(d);
  });
});
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const b = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--use-gl=angle', '--enable-webgl', '--ignore-gpu-blocklist'] });
let bad = 0;
const ok = (c, m, x) => { if (!c) bad++; console.log((c ? '✓ ' : '✗ ') + m + (c ? '' : ' ' + JSON.stringify(x))); };

/* juego parado: solo avanza cuando la prueba da pasos, así la misma semilla da siempre lo mismo */
async function open() {
  const p = await (await b.newContext({ viewport: { width: 412, height: 915 } })).newPage();
  await noNet(p);
  p.on('pageerror', (e) => ok(false, 'error de página: ' + e.message));
  await p.addInitScript(() => { localStorage.setItem('stickronin_name', 'Prueba'); localStorage.setItem('stickronin_fjtip', '1'); });
  await p.goto(`http://127.0.0.1:${srv.address().port}/index.html`);
  await p.waitForFunction(() => window.__e, null, { timeout: 60000 });
  const ev = (s) => p.evaluate((s) => window.__e(`(()=>{${s}})()`), s);
  await ev(`window.requestAnimationFrame=()=>0;startGame()`);
  await p.waitForTimeout(400);
  await ev(`kgHide();refreshSM();state='play';wave=1;
   window.__seed=s=>{resetGame();state='play';time=100;tick=6000;camYaw=0;parts.length=LOOT.length=CHESTS.length=MENAS.length=rags.length=DELAY.length=0;slowT=hitstop=0;hookTarget=null;NAV.want=-9;let a=s>>>0;Math.random=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
   window.__calm=()=>{zs.length=0;waveQueue=0;waveBreak=0;waveSpawnT=yokaiT=spiderT=raidT=1e9;oniLeft=0;state='play'};
   window.__put=(x,y,z)=>{P.x=x;P.z=z;P.y=y??groundAt(x,30,z);P.vx=P.vy=P.vz=0;P.speed=0;P.fly=P.grap=P.wall=P.vault=P.atk=P.charge=P.onHead=null;P.dashT=0;P.knockT=0;P.onGround=true}`);
  return ev;
}

/* r0-1: un recorrido de 25 s corriendo, saltando y con dash al azar; no hay enemigos, solo el mapa */
const WALK = `const out=[];for(let s=A;s<B;s++){__seed(s);__calm();
  let q;for(let k=0;k<200;k++){q=mapPull(rand(-38,38),rand(-38,38),1);const y=groundAt(q[0],30,q[1]);if(!boxAt(q[0]-.3,y+.05,q[1]-.3,q[0]+.3,y+1.8,q[1]+.3))break}
  __put(q[0],undefined,q[1]);let lx=0,ly=0,low=0,back=0,emb=0,run=0,at=null;const S0=P.safe=[P.x,P.y,P.z];void S0;const b0=window.__back|0;
  for(let i=0;i<1500;i++){__calm();P.hp=P.hpMax;P.inv=1;P.dch=2;
   if(i%25===0){const a=Math.random()*6.283;lx=Math.cos(a);ly=Math.sin(a)}pad.lx=lx;pad.ly=ly;
   const r=Math.random();if(r<.03)press('dash');else if(r<.05)press('jump');
   step();if(P.y<-.05){low++;if(!at)at=[s,i,+P.x.toFixed(2),+P.y.toFixed(2),+P.z.toFixed(2)]}
   /* trepar un borde (vault) sí pasa por dentro de la caja: es la animación */
   run=!P.vault&&boxAt(P.x-P.r+.05,P.y+.05,P.z-P.r+.05,P.x+P.r-.05,P.y+P.h-.05,P.z+P.r-.05)?run+1:0;emb=Math.max(emb,run)}
  back=(window.__back|0)-b0;if(low||emb>30)out.push({s,low,emb,back,at,end:[+P.x.toFixed(1),+P.y.toFixed(1),+P.z.toFixed(1)]})}
 pad.lx=pad.ly=0;return out`;

/* r0-1: barrido de dashes desde toda la ciudad con el motor del juego: cuerpo del jugador, 5 velocidades y dirección al azar, 30 pasos con gravedad */
const SWEEP = `const out=[];let n=0;for(let s=A;s<B;s++){__seed(s*7919);for(let i=0;i<SW;i++){const q=mapPull(rand(-38,38),rand(-38,38),.4),r=.28,h=1.8;
  /* a ras de suelo, sobre un escalón o en el aire, siempre desde un sitio libre */
  const x=q[0],z=q[1],y=Math.random()<.75?groundAt(x,rand(0,9),z):rand(0,9);if(boxAt(x-r,y+1e-4,z-r,x+r,y+h,z+r))continue;n++;
  const a=Math.random()*6.283,v=[6.8,13.5,15,20,28][(Math.random()*5)|0],o={x,y,z,vx:0,vy:0,vz:0,r,h};let py=y;
  for(let t=0;t<30;t++){o.vx=Math.sin(a)*v;o.vz=Math.cos(a)*v;o.vy=Math.max(o.vy-G*DT,-30);moveBody(o);if(o.y<-.05){out.push({s,t,x:+x.toFixed(3),y:+y.toFixed(3),z:+z.toFixed(3),a:+a.toFixed(4),v,at:[+o.x.toFixed(2),+o.y.toFixed(2),+o.z.toFixed(2)]});break}py=o.y}}}
 return{n,out}`;

const t0 = Date.now(), n = Math.min(PAGES, RUNS);
const pages = await Promise.all(Array.from({ length: n }, open));
const ONLY = process.env.ONLY; /* ONLY=caidas o ONLY=camino: solo esa parte */
if (ONLY !== 'camino') {
const sw = await Promise.all(pages.map((ev, i) => ev(`const A=${i + 1},B=${i + 2},SW=${Math.ceil(SWEEPS / n)};${SWEEP}`)));
const fall = sw.flatMap((r) => r.out);
ok(!fall.length, `${sw.reduce((a, r) => a + r.n, 0)} dashes por toda la ciudad sin atravesar el suelo`, { n: fall.length, ej: fall.slice(0, 6) });
/* los especiales que te cambian de sitio (kama, shuriken, katana) no te dejan dentro de un muro ni fuera del mapa, y desde donde caes se puede andar */
const TP = `const bad=[];let n=0;for(const t of ['kama','shuriken','katana'])for(let s=A;s<B;s++){__seed(s+1);__calm();const w=RUN.wpn[wIdx];RUN.wpn[wIdx]=genWeapon(t,0);
  const q=mapPull(rand(-38.5,38.5),rand(-38.5,38.5),.6),y=groundAt(q[0],30,q[1]);if(!boxAt(q[0]-.28,y+.05,q[1]-.28,q[0]+.28,y+1.8,q[1]+.28)){n++;
   __put(q[0],y+(s%2?rand(0,4):0),q[1]);const a=rand(0,6.283);P.yaw=a;pad.lx=Math.cos(a);pad.ly=Math.sin(a);P.spCd=P.dashCd=0;const f=[P.x,P.y,P.z];press('dash');let run=0,emb=0;
   for(let i=0;i<90;i++){__calm();P.hp=P.hpMax;P.dch=2;step();run=!P.vault&&boxAt(P.x-P.r+.05,P.y+.05,P.z-P.r+.05,P.x+P.r-.05,P.y+P.h-.05,P.z+P.r-.05)?run+1:0;emb=Math.max(emb,run)}pad.lx=pad.ly=0;
   if(emb>30||P.y<-.05)bad.push([t,s,...f.map(v=>+v.toFixed(1)),'acaba en',+P.x.toFixed(1),+P.y.toFixed(1),+P.z.toFixed(1)].join())}
  RUN.wpn[wIdx]=w}return{n,bad}`;
const tp = []; let tn = 0; /* en trozos cortos: una llamada de medio minuto con el equipo cargado llegaba a tumbar la página */
await Promise.all(pages.map(async (ev) => { while (tn < 540) { const A = tn; tn += 15; tp.push(await ev(`const A=${A},B=${A + 15};${TP}`)); } }));
ok(!tp.some((r) => r.bad.length), `${tp.reduce((a, r) => a + r.n, 0)} especiales de teletransporte sin acabar dentro de un muro`, tp.flatMap((r) => r.bad).slice(0, 8));
/* r2: un choque no te lanza al otro lado del muro (a ras de una terraza y subiendo, el motor te sacaba hasta 8,8 m más allá), y aparecer donde la espada (katana) siempre es en un sitio libre, también pegado al borde del mapa */
const PUSH = `__seed(A*31+5);__calm();const free=(x,y,z,k)=>!boxAt(x-.28+k,y+k,z-.28+k,x+.28-k,y+1.8-k,z+.28-k),far=[],tele=[];let n=0,m=0;
 for(let i=0;i<40000;i++){const g=rand(0,6.283),R=tRad(mapR(),g)-rand(0,i%2?2:30),x=Math.cos(g)*R,z=Math.sin(g)*R,y=Math.random()<.5?groundAt(x,rand(0,9),z):rand(0,9);if(!free(x,y,z,.03))continue;n++;
  const a=rand(0,6.283),v=[2,6.8,13.5,28][i%4],o={x,y,z,vx:Math.sin(a)*v,vy:rand(-4,4),vz:Math.cos(a)*v,r:.28,h:1.8};moveBody(o);const d=Math.hypot(o.x-x,o.z-z);if(d>v/60+.8)far.push([x,y,z,'->',o.x,o.y,o.z].map(q=>q.toFixed?+q.toFixed(2):q).join(' '))}
 for(let i=0;i<1500;i++){const g=rand(0,6.283),R=tRad(mapR(),g)-rand(.3,i%2?2:30),x=Math.cos(g)*R,z=Math.sin(g)*R,y=groundAt(x,rand(0,9),z);if(!free(x,y,z,.02))continue;m++;__put(x,y,z);const a=rand(0,6.283),L=rand(.3,6),d=[Math.sin(a),Math.cos(a)];
  P.throwK={p:[x+d[0]*L,y+1.1,z+d[1]*L],d,t:.2,wall:null};teleportToSword();if(!free(P.x,P.y,P.z,.05)||!mapIn(P.x,P.z,-.4))tele.push([x,y,z,'->',P.x,P.y,P.z].map(q=>q.toFixed?+q.toFixed(2):q).join(' '))}
 ghostsArr.length=0;__calm();return{n,m,far,tele}`;
const push = await Promise.all(pages.map((ev, i) => ev(`const A=${i};${PUSH}`))), pf = push.flatMap((r) => r.far), pt = push.flatMap((r) => r.tele);
ok(!pf.length, `${push.reduce((a, r) => a + r.n, 0)} choques sin salir lanzado a través de un muro`, { n: pf.length, ej: pf.slice(0, 4) });
ok(!pt.length, `${push.reduce((a, r) => a + r.m, 0)} apariciones donde la espada, siempre en un sitio libre`, { n: pt.length, ej: pt.slice(0, 4) });
/* tú al pie de un tejado o una terraza y el enemigo arriba, justo encima: tiene que bajar (r0: el Ō-oni se quedaba golpeando al aire desde un alero de 2,4 m) */
const ROOF = `const no=[];let n=0;const R=BOXES.filter(b=>!b.edge&&b.y1>2&&b.y1<9.5&&b.x1-b.x0>1.6&&b.z1-b.z0>1.6&&b.x1-b.x0<14&&b.z1-b.z0<14&&mapIn((b.x0+b.x1)/2,(b.z0+b.z1)/2,2));
 for(let s=A;s<B;s++){__seed(s+400);__calm();wave=5;RUN.nan=0;let q=null,r=null;for(let k=0;k<200&&!q;k++){const b=R[(Math.random()*R.length)|0],sd=(Math.random()*4)|0,t=rand(.15,.85),x=sd<2?(sd?b.x1+.6:b.x0-.6):lerp(b.x0,b.x1,t),z=sd<2?lerp(b.z0,b.z1,t):(sd>2?b.z1+.6:b.z0-.6),y=groundAt(x,b.y1-1.8,z);if(!mapIn(x,z,1)||b.y1-y<2||boxAt(x-.3,y+.05,z-.3,x+.3,y+1.85,z+.3))continue;
   const X=clamp(x,b.x0+.5,b.x1-.5),Z=clamp(z,b.z0+.5,b.z1-.5);if(boxAt(X-.4,b.y1+.05,Z-.4,X+.4,b.y1+1.9,Z+.4))continue;q=[x,y,z];r=[X,b.y1,Z]}
  if(!q)continue;for(const k of ['zombi','mini','oni','ooni']){__calm();zs.length=0;__put(...q);if(k==='zombi')addZombie(...r,false);else if(k==='mini')addZombie(...r,true);else{const S=spawnYokai(k,0);S.x=r[0];S.y=r[1];S.z=r[2];S.raid=1}
   const e=zs[0];if(!e)continue;e.spawnT=0;n++;let t=null;const L=[];for(let i=0;i<1500;i++){waveQueue=1;waveSpawnT=yokaiT=spiderT=raidT=1e9;state='play';P.hp=P.hpMax;P.inv=1;P.x=q[0];P.y=q[1];P.z=q[2];P.vx=P.vy=P.vz=0;P.held=null;step();e.hp=1e6;e.shp=99;if(i%300===299)L.push([e.x,e.y,e.z].map(v=>+v.toFixed(1)).join('/'));if(Math.hypot(e.x-P.x,e.z-P.z)<(k==='ooni'?4.5:2.2)&&Math.abs(e.y-P.y)<1.5){t=i/60;break}}
   if(t===null)no.push(k+' s'+s+' jugador '+q.map(v=>v.toFixed(1)).join()+' tejado '+r.map(v=>v.toFixed(1)).join()+' -> '+L.join(' ')+(e.navT>time?' camino '+e.navL:'')+' st '+(e.st||''))}}zs.length=0;return{no,n}`;
const roofs = await Promise.all(Array.from({ length: 24 }, (_, i) => pages[i % n](`const A=${i * 2},B=${i * 2 + 2};${ROOF}`)));
const up = roofs.flatMap((r) => r.no), upN = roofs.reduce((a, r) => a + r.n, 0);
ok(upN > 150 && !up.some((l) => l.startsWith('ooni')) && up.length <= upN * 0.02, `quien está en el tejado de encima baja hasta ti (${upN - up.length} de ${upN})`, up.slice(0, 8));
/* un zombi solo, al otro lado de una casa del pueblo (r0: 1 de cada 10 se quedaba dando saltitos contra el zócalo de 67 cm) */
const HOUSE = `const no=[];let n=0;const L=[];for(const h of TOWN.P.filter(p=>/machiya/.test(p.n)&&p.y<1)){const q=[-4.2,4.2].map(o=>{for(let d=0;d<7;d+=.5){const Z=h.z+o+Math.sign(o)*d;if(!boxAt(h.x-.4,.1,Z-.4,h.x+.4,1.9,Z+.4))return[h.x,Z]}return[99,99]});if(q.every(([x,z])=>mapIn(x,z,1.5)&&groundAt(x,1,z)===0))L.push([q[0],q[1]])}
 for(let s=A;s<B;s++)for(const [a,b] of L.slice(0,8)){__seed(s*31+n+1);__calm();wave=1;zs.length=0;__put(b[0],0,b[1]);addZombie(a[0],0,a[1],false);const e=zs[0];e.spawnT=0;e.speed=2.6;n++;let ok=0;for(let k=0;k<1800&&!ok;k++){waveQueue=5;waveSpawnT=yokaiT=spiderT=raidT=1e9;state='play';P.hp=P.hpMax;P.inv=1;P.x=b[0];P.y=0;P.z=b[1];P.vx=P.vy=P.vz=0;e.skT=0;/* sin la red que recoloca atascados */step();ok=Math.hypot(e.x-P.x,e.z-P.z)<1.7}
  if(!ok)no.push([a.map(v=>v.toFixed(1)).join('/'),'a',b.map(v=>v.toFixed(1)).join('/'),'sigue en',e.x.toFixed(1),e.y.toFixed(1),e.z.toFixed(1)].join(' '))}zs.length=0;return{no,n}`;
const house = await Promise.all(Array.from({ length: 10 }, (_, i) => pages[i % n](`const A=${i},B=${i + 1};${HOUSE}`)));
const hNo = house.flatMap((r) => r.no), hN = house.reduce((a, r) => a + r.n, 0);
ok(hN >= 40 && !hNo.length, `rodean las casas del pueblo por su camino (${hN - hNo.length} de ${hN})`, hNo.slice(0, 8));
/* lanzado por los aires y caído en el canto de un escalón (r0: aterrizaba una y otra vez y quedaba aturdido para siempre) */
const STUN = `const no=[];let n=0;for(let k=0;k<60;k++){__seed(A*60+k+1);__calm();wave=11;zs.length=0;P.x=-25.6;P.y=4;P.z=8.5;addZombie(-4.4+rand(-.06,.06),rand(4.4,4.5),14.2+rand(-.02,.02),false);const e=zs[0];e.spawnT=0;e.r=rand(.24,.47);e.stun=1.7;e.grounded=e.onGround=false;e.tumble=.1;e.tumbleV=8;e.vx=e.vy=e.vz=0;n++;let fr=0;
 for(let i=0;i<600&&!fr;i++){waveQueue=1;waveSpawnT=yokaiT=spiderT=raidT=1e9;state='play';P.hp=P.hpMax;P.inv=1;step();e.hp=1e6;e.shp=99;fr=!(e.stun>0)}
 if(!fr)no.push('aturdido en '+[e.x,e.y,e.z].map(v=>v.toFixed(2)).join())}zs.length=0;return{no,n}`;
const stun = await Promise.all(Array.from({ length: 12 }, (_, i) => pages[i % n](`const A=${i};${STUN}`)));
const sNo = stun.flatMap((r) => r.no), sN = stun.reduce((a, r) => a + r.n, 0);
ok(!sNo.length, `el zombi lanzado a un escalón se levanta (${sN - sNo.length} de ${sN})`, sNo.slice(0, 6));
/* en la pared de una terraza con el Ō-oni justo encima (r0: esperaba arriba para siempre); vale que baje o que te golpee desde arriba si trepas hasta su alcance */
const hang = await pages[0](`const no=[];for(const x of[-9.1,-5,-8.5,-7])for(let s=0;s<3;s++){__seed(s+1);__calm();wave=5;zs.length=0;const p=[x,.6+s*.5,5.7];__put(...p);const S=spawnYokai('ooni',0);S.x=x;S.y=4;S.z=5.7;let t=null;
 for(let i=0;i<1200;i++){waveQueue=1;waveSpawnT=yokaiT=spiderT=raidT=1e9;state='play';P.hp=P.hpMax;P.inv=1;P.held=null;P.x=p[0];P.y=p[1];P.z=p[2];P.vx=P.vy=P.vz=0;P.onGround=false;P.wall=true;P.wallN=[0,0,-1];P.wst=0;if(P.wr)P.wr.slip=0;/* sin cansarse: en el juego ya no puede colgarse para siempre */step();S.hp=1e6;if(S.y<2&&Math.hypot(S.x-P.x,S.z-P.z)<4.8||S.st==='sweep'&&Math.abs(P.y-S.y)<2.4){t=i/60;break}}
 if(t===null)no.push([x,p[1],'sigue en',S.x.toFixed(1),S.y.toFixed(1),S.z.toFixed(1),S.st].join())}P.wall=null;zs.length=0;return no`);
ok(!hang.length, `el Ō-oni baja o te golpea si estás en la pared debajo de él (${12 - hang.length} de 12)`, hang.slice(0, 6));
/* el ciempiés de la oleada 15 no usa el camino de los demás: anda y trepa a su manera (r0: se quedaba para siempre entre una casa y sus escaleras) */
const WALKER = `const no=[];let n=0;const spot=()=>{for(let k=0;k<300;k++){const x=rand(-36,36),z=rand(-36,36),y=groundAt(x,30,z);if(mapIn(x,z,1.5)&&y<9&&!boxAt(x-.75,y+.65,z-.75,x+.75,y+1.3,z+.75))return[x,y,z]}};
 for(let s=A;s<B;s++){__seed(s+900);__calm();wave=15;RUN.nan=0;const q=s?spot():K==='karura'?[-22.6,8,16.3]:[-31.5,0,-18.2],r=s?spot():K==='karura'?[7.8,4,5]:[-28.1,8,1.6];if(!q||!r||Math.hypot(q[0]-r[0],q[2]-r[2])<6)continue;zs.length=0;__put(...q);const S=spawnYokai(K,0);S.x=r[0];S.y=r[1];S.z=r[2];n++;let t=null;const L=[];
  for(let i=0;i<2400;i++){waveQueue=1;waveSpawnT=yokaiT=spiderT=raidT=1e9;state='play';P.hp=P.hpMax;P.inv=1;P.x=q[0];P.y=q[1];P.z=q[2];P.vx=P.vy=P.vz=0;P.held=P.carried=null;step();S.hp=1e6;if(i%480===479)L.push([S.x,S.y,S.z].map(v=>+v.toFixed(1)).join('/'));if(Math.hypot(S.x-P.x,S.z-P.z)<(K==='karura'?6.5:3.2)&&Math.abs(S.y-P.y)<1.8||K==='karura'&&S.st==='plume'&&Math.hypot(S.x-P.x,S.z-P.z)<10/* te ataca con las plumas */){t=i/60;break}}
  if(t===null)no.push('s'+s+' jugador '+q.map(v=>v.toFixed(1)).join()+' sale de '+r.map(v=>v.toFixed(1)).join()+' -> '+L.join(' '))}zs.length=0;return{no,n}`;
for (const [k, name] of [['omukade', 'el ciempiés'], ['karura', 'Karura']]) {
  const w = await Promise.all(Array.from({ length: 24 }, (_, i) => pages[i % n](`const K='${k}',A=${i * 5},B=${i * 5 + 5};${WALKER}`)));
  const no = w.flatMap((r) => r.no), all = w.reduce((a, r) => a + r.n, 0);
  ok(all > 90 && !no.length, `${name} llega hasta ti desde cualquier sitio (${all - no.length} de ${all})`, no.slice(0, 12));
}
/* quien cae por fuera del borde vuelve dentro y encima de lo que haya, no metido en la terraza (el muro lo expulsaba y vuelta a empezar) */
const EDGE = `const bad=[];for(let k=A;k<B;k++){__seed(k+1);__calm();const a=k/360*6.283,y=1+(k*7%9),r=tRad(mapR(),a)+.9,x=clamp(Math.cos(a)*r,-39,39),z=clamp(Math.sin(a)*r,-39,39);__put(x,y,z);P.onGround=false;let run=0,emb=0,out=0;
 for(let i=0;i<90;i++){__calm();P.hp=P.hpMax;step();run=!P.vault&&boxAt(P.x-P.r+.05,P.y+.05,P.z-P.r+.05,P.x+P.r-.05,P.y+P.h-.05,P.z+P.r-.05)?run+1:0;emb=Math.max(emb,run)}/* 0,75 s de margen: el juego lo mira cada 1/3 s y espera a la segunda vez */
 out=!mapIn(P.x,P.z,-.4);if(emb>45||run||out)bad.push([k,x.toFixed(1),y,z.toFixed(1),'acaba en',P.x.toFixed(1),P.y.toFixed(1),P.z.toFixed(1)].join())}return bad`;
const edge = (await Promise.all(Array.from({ length: 24 }, (_, i) => pages[i % n](`const A=${i * 15},B=${i * 15 + 15};${EDGE}`)))).flat();
ok(!edge.length, `360 caídas por fuera del borde: vuelve dentro y libre (${360 - edge.length})`, edge.slice(0, 8));
/* los otros mapas usan el mismo motor: un barrido más corto en cada uno, y ninguno tiene suelo por debajo de 0 */
for (const m of [1, 2, 3, 4]) {
  await Promise.all(pages.map((ev) => ev(`setMap(${m});__calm()`)));
  const q = await Promise.all(pages.map((ev, i) => ev(`const A=${50 + i},B=${51 + i},SW=${Math.ceil(SWEEPS / 6 / n)};${SWEEP}`)));
  const f = q.flatMap((r) => r.out), low = await pages[0](`return Math.min(...BOXES.map(b=>b.y1))`);
  ok(!f.length && low >= 0, `mapa ${m}: ${q.reduce((a, r) => a + r.n, 0)} dashes sin atravesar el suelo`, { n: f.length, low, ej: f.slice(0, 3) });
}
await Promise.all(pages.map((ev) => ev(`setMap(0);__calm()`)));

/* red de seguridad del juego: si algo lo deja bajo el suelo, vuelve al último sitio bueno en el siguiente paso */
const net = await pages[0](`__calm();__put(0,0,-2);step();P.safe=[0,0,-2];P.x=5;P.z=5;P.y=-1.8;P.vy=0;P.inv=1;step();return{x:P.x,y:P.y,z:P.z}`);
ok(net.y > -.05 && Math.hypot(net.x, net.z + 2) < .5, 'si aparece bajo el suelo vuelve al último sitio bueno', net);
}

/* r0-2: en una oleada real, el que está al otro lado de la escalinata del castillo llega hasta ti aunque no te muevas */
const REACH = `__seed(SD);__calm();RUN.nan=0;wave=W;waveQueue=Q;EV.last=time;
 const put=(x,y,z)=>{addZombie(x,y,z,false);const e=zs[zs.length-1];e.spawnT=0;e.hp=1e6;e.shp=99;return e};
 __put(PX,0,PZ);const L=E.map(q=>put(q[0],0,q[1])).filter(e=>e.zt!=='tanuki'),t=L.map(()=>null),tele=[];const wm=L.map(e=>[e.x,e.z]);
 for(let i=0;i<60*T;i++){waveSpawnT=yokaiT=spiderT=raidT=1e9;P.hp=P.hpMax;P.inv=1;P.x=PX;P.z=PZ;P.y=0;P.vx=P.vz=0;step();
  L.forEach((e,k)=>{if(Math.hypot(e.x-wm[k][0],e.z-wm[k][1])>1.5)tele.push([k,+(i/60).toFixed(1)]);wm[k]=[e.x,e.z];
   if(t[k]===null&&Math.hypot(e.x-P.x,e.z-P.z)<R&&Math.abs(e.y-P.y)<2)t[k]=+(i/60).toFixed(1)});if(t.every(x=>x!==null))break}
 const end=L.map(e=>[+e.x.toFixed(1),+e.y.toFixed(1),+e.z.toFixed(1)]),spd=L.map(e=>+e.speed.toFixed(2));zs.length=0;return{t,tele,end,spd}`;
const reach = (o, sd, ev) => ev(`const SD=${sd},R=${o.r || 1.3},W=${o.w || 3},Q=${o.q ?? 0},T=${o.T || 30},PX=${o.p[0]},PZ=${o.p[1]},E=${JSON.stringify(o.e)};${REACH}`);
if (ONLY !== 'caidas') {
  const o = { p: [-28.5, -9.3], e: [[-31.4, -8.2]] };
  const rs = await Promise.all(Array.from({ length: 48 }, (_, i) => reach(o, i + 1, pages[i % n])));
  const late = rs.filter((r) => r.t[0] === null || r.t[0] > 10);
  ok(!late.length, `48 partidas: rodea la escalinata y llega en menos de 10 s (peor ${Math.max(...rs.map((r) => r.t[0] ?? 99))} s)`, late.slice(0, 5));
  /* un grupo entero encajado ahí, con la oleada aún sacando enemigos */
  const g = { p: [-28.5, -9.3], e: [[-31.4, -8.3], [-31.9, -8.4], [-31.5, -9], [-32, -9.1], [-31.6, -9.7]], q: 5, T: 25, r: 2 }; /* son cinco alrededor: el último se queda detrás de los otros */
  const gs = await Promise.all(Array.from({ length: 12 }, (_, i) => reach(g, i + 100, pages[i % n])));
  const left = gs.filter((r) => r.t.some((t) => t === null));
  ok(!left.length, `12 grupos de 5 en la esquina: llegan todos (peor ${Math.max(...gs.flatMap((r) => r.t.map((t) => t ?? 99)))} s)`, left.slice(0, 4));
}
/* jugador quieto en 48 sitios de la ciudad; 6 zombis salen donde los saca el juego y tienen 40 s para llegar (los hay que salen a 90 m de camino). El tanuki no cuenta: es un ladrón que huye */
if (ONLY !== 'caidas') {
  const spot = `const out=[];for(let s=A;s<B;s++){__seed(s+500);__calm();RUN.nan=0;wave=3;let q,y;for(let k=0;k<300;k++){q=mapPull(rand(-36,36),rand(-36,36),1.5);y=floorAt(q[0],q[1]);if(!boxAt(q[0]-.6,y+.05,q[1]-.6,q[0]+.6,y+1.9,q[1]+.6))break}
   __put(q[0],y,q[1]);for(let i=0;i<6;i++)spawnZombie();const L=zs.filter(e=>e.zt!=='tanuki'),t=L.map(()=>null);for(const e of L){e.hp=1e6;e.shp=99}
   for(let i=0;i<2400;i++){waveSpawnT=yokaiT=spiderT=raidT=1e9;P.hp=P.hpMax;P.inv=1;P.x=q[0];P.y=y;P.z=q[1];P.vx=P.vy=P.vz=0;step();L.forEach((e,k)=>{if(t[k]===null&&Math.hypot(e.x-P.x,e.z-P.z)<1.6&&Math.abs(e.y-P.y)<2)t[k]=i/60});if(t.every(x=>x!==null))break}
   const no=L.filter((e,k)=>t[k]===null);if(no.length)out.push({s,p:[+q[0].toFixed(1),+y.toFixed(1),+q[1].toFixed(1)],no:no.map(e=>[+e.x.toFixed(1),+e.y.toFixed(1),+e.z.toFixed(1),+(e.navL||0)].join())});for(const v of t)TT.push(v??40)}zs.length=0;return{out,TT}`;
  const rs = await Promise.all(Array.from({ length: 48 }, (_, i) => pages[i % n](`const TT=[],A=${i},B=${i + 1};${spot}`)));
  const no = rs.flatMap((r) => r.out), T = rs.flatMap((r) => r.TT), miss = no.reduce((a, r) => a + r.no.length, 0);
  ok(miss <= T.length * 0.02, `48 sitios al azar: ${T.length - miss} de ${T.length} zombis llegan en 40 s (media ${(T.reduce((a, x) => a + x, 0) / T.length).toFixed(1)} s)`, no);
}

/* r0-3: el robot encontró oleadas colgadas por un oni parado de frente contra un poste. Lo mismo que los zombis, con los monstruos que andan.
   waveQueue=1: con la oleada vacía el juego la da por acabada y borra a los monstruos */
if (ONLY !== 'caidas') {
  const post = await pages[0](`__seed(3);__calm();RUN.nan=0;wave=8;__put(-14,.1,31.3);spawnYokai('oni',0);const e=zs[zs.length-1];e.x=-14;e.z=35.1;e.y=0;
   for(let i=0;i<600;i++){waveQueue=1;waveSpawnT=yokaiT=spiderT=raidT=1e9;P.x=-14;P.z=31.3;P.y=.1;P.vx=P.vy=P.vz=0;P.hp=P.hpMax;P.inv=1;step();if(Math.hypot(e.x-P.x,e.z-P.z)<2.9){zs.length=0;return i/60}}zs.length=0;return[e.x,e.z]`);
  ok(typeof post === 'number', 'un oni de frente contra un poste lo rodea', post);
  const back = await pages[0](`const no=[];for(let s=0;s<12;s++){__seed(s+1);__calm();RUN.nan=0;wave=8;__put(17.2,1.7,5.7);addZombie(29.8,0,5.8,false);const e=zs[0];e.spawnT=0;let t=null;
   for(let i=0;i<360;i++){waveQueue=0;waveBreak=0;waveSpawnT=yokaiT=spiderT=raidT=1e9;P.x=17.2;P.z=5.7;P.y=1.7;P.vx=P.vy=P.vz=0;P.hp=P.hpMax;P.inv=1;e.hp=1e6;e.shp=99;e.skT=0;step();if(e.x<27.5){t=i/60;break}}
   if(t===null)no.push([s,e.zt,e.x.toFixed(1),e.z.toFixed(1)].join())}zs.length=0;return no`);
  ok(!back.length, 'un zombi con un muro a la espalda no se queda empujándolo', back);
  /* arqueros a 5-8 m con una casa o un muro en medio: tienen 20 s para buscar un sitio desde el que te vean */
  const bow = `const no=[];let n=0;for(let s=A;s<B;s++){__seed(s+1700);__calm();RUN.nan=0;wave=8;let q,y,z=null;
   for(let k=0;k<600&&!z;k++){q=mapPull(rand(-36,36),rand(-36,36),1.5);y=floorAt(q[0],q[1]);if(boxAt(q[0]-.6,y+.05,q[1]-.6,q[0]+.6,y+1.9,q[1]+.6))continue;
    const a=rand(0,6.28),d=rand(5,8),w=[q[0]+Math.sin(a)*d,q[1]+Math.cos(a)*d],wy=groundAt(w[0],y+.5,w[1]);if(mapIn(w[0],w[1],1)&&Math.abs(wy-y)<.3&&!boxAt(w[0]-.5,wy+.05,w[1]-.5,w[0]+.5,wy+1.9,w[1]+.5)&&!losClear([w[0],wy+1.4,w[1]],[q[0],y+1.4,q[1]]))z=[w[0],wy,w[1]]}
   if(!z)continue;n++;__put(q[0],y,q[1]);addZombie(...z,false);const e=zs[0];e.spawnT=0;e.zt='yumi';e.arT=1;let t=null;
   for(let i=0;i<1200;i++){waveQueue=1;waveSpawnT=yokaiT=spiderT=raidT=1e9;P.hp=P.hpMax;P.inv=1;P.x=q[0];P.y=y;P.z=q[1];P.vx=P.vy=P.vz=0;e.hp=1e6;e.shp=99;step();if(losClear([e.x,e.y+1.4,e.z],[P.x,P.y+1.4,P.z])){t=i/60;break}}
   if(t===null)no.push([s,q[0].toFixed(1),y.toFixed(1),q[1].toFixed(1),'arquero',e.x.toFixed(1),e.y.toFixed(1),e.z.toFixed(1)].join())}zs.length=0;return{no,n}`;
  const bw = await Promise.all(Array.from({ length: 36 }, (_, i) => pages[i % n](`const A=${i},B=${i + 1};${bow}`))), bn = bw.flatMap((r) => r.no), bN = bw.reduce((a, r) => a + r.n, 0);
  ok(bN > 20 && bn.length <= 1, `arqueros tapados por una casa: ${bN - bn.length} de ${bN} buscan sitio en 20 s`, bn);
  const boss = `const out=[];for(let s=A;s<B;s++){__seed(s+1300);__calm();RUN.nan=0;wave=5;let q,y;for(let k=0;k<300;k++){q=mapPull(rand(-36,36),rand(-36,36),1.5);y=floorAt(q[0],q[1]);if(!boxAt(q[0]-.6,y+.05,q[1]-.6,q[0]+.6,y+1.9,q[1]+.6))break}
   __put(q[0],y,q[1]);const e=spawnYokai('ooni',rand(0,6.28));let t=null;
   for(let i=0;i<2400;i++){waveQueue=1;waveSpawnT=yokaiT=spiderT=raidT=1e9;P.hp=P.hpMax;P.inv=1;P.x=q[0];P.y=y;P.z=q[1];P.vx=P.vy=P.vz=0;P.held=null;step();e.hp=1e6;if(Math.hypot(e.x-P.x,e.z-P.z)<4.8&&Math.abs(e.y-P.y)<2&&e.onGround){t=i/60;break}}
   if(t===null)out.push([s,q[0].toFixed(1),y.toFixed(1),q[1].toFixed(1),'jefe',e.st,e.x.toFixed(1),e.y.toFixed(1),e.z.toFixed(1)].join())}zs.length=0;return out`;
  const bs = (await Promise.all(Array.from({ length: 36 }, (_, i) => pages[i % n](`const A=${i},B=${i + 1};${boss}`)))).flat();
  ok(bs.length <= 1, `36 sitios al azar: el Ō-oni llega en 40 s a ${36 - bs.length}`, bs);
  const mon = `const out=[];let n=0;for(let s=A;s<B;s++){__seed(s+900);__calm();RUN.nan=0;wave=8;let q,y;for(let k=0;k<300;k++){q=mapPull(rand(-36,36),rand(-36,36),1.5);y=floorAt(q[0],q[1]);if(!boxAt(q[0]-.6,y+.05,q[1]-.6,q[0]+.6,y+1.9,q[1]+.6))break}
   __put(q[0],y,q[1]);for(const k of ['oni','oni','kappa','rokuro'])spawnYokai(k,rand(0,6.28)).raid=1;const L=zs.slice(),t=L.map(()=>null);
   for(let i=0;i<2400;i++){waveQueue=1;waveSpawnT=yokaiT=spiderT=raidT=1e9;P.hp=P.hpMax;P.inv=1;P.x=q[0];P.y=y;P.z=q[1];P.vx=P.vy=P.vz=0;step();L.forEach((e,k)=>{e.hp=1e6;if(t[k]===null&&Math.hypot(e.x-P.x,e.z-P.z)<3.2&&Math.abs(e.y-P.y)<2)t[k]=i});if(t.every(x=>x!==null))break}
   n+=L.length;const no=L.filter((e,k)=>t[k]===null);if(no.length)out.push({s,p:[+q[0].toFixed(1),+y.toFixed(1),+q[1].toFixed(1)],no:no.map(e=>[e.kind,e.st,+e.x.toFixed(1),+e.y.toFixed(1),+e.z.toFixed(1),+(e.navL||0)].join())})}zs.length=0;return{out,n}`;
  const rs = await Promise.all(Array.from({ length: 36 }, (_, i) => pages[i % n](`const A=${i},B=${i + 1};${mon}`)));
  const no = rs.flatMap((r) => r.out), N = rs.reduce((a, r) => a + r.n, 0), miss = no.reduce((a, r) => a + r.no.length, 0);
  ok(miss <= N * 0.03, `36 sitios al azar: ${N - miss} de ${N} monstruos de incursión llegan en 40 s`, no);
}

if (ONLY) { await b.close(); srv.close(); process.exit(bad ? 1 : 0); }
let next = SEED; const hits = [];
await Promise.all(pages.map(async (ev) => { while (next < SEED + RUNS) { const A = next, B = Math.min(SEED + RUNS, A + 5); next = B; hits.push(...await ev(`const A=${A},B=${B};${WALK}`)); } }));
const under = hits.filter((h) => h.low), stuck = hits.filter((h) => h.emb > 30);
ok(!under.length, `${RUNS} recorridos al azar por la ciudad sin acabar bajo el suelo (${((Date.now() - t0) / 1000).toFixed(0)} s)`, under);
ok(!stuck.length, 'nadie se queda medio segundo metido en un muro', stuck);

await b.close(); srv.close();
console.log(bad ? `${bad} FALLO(S)` : 'CIUDAD OK'); process.exit(bad ? 1 : 0);
