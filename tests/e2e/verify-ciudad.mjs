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

if (ONLY) { await b.close(); srv.close(); process.exit(bad ? 1 : 0); }
let next = SEED; const hits = [];
await Promise.all(pages.map(async (ev) => { while (next < SEED + RUNS) { const A = next, B = Math.min(SEED + RUNS, A + 5); next = B; hits.push(...await ev(`const A=${A},B=${B};${WALK}`)); } }));
const under = hits.filter((h) => h.low), stuck = hits.filter((h) => h.emb > 30);
ok(!under.length, `${RUNS} recorridos al azar por la ciudad sin acabar bajo el suelo (${((Date.now() - t0) / 1000).toFixed(0)} s)`, under);
ok(!stuck.length, 'nadie se queda medio segundo metido en un muro', stuck);

await b.close(); srv.close();
console.log(bad ? `${bad} FALLO(S)` : 'CIUDAD OK'); process.exit(bad ? 1 : 0);
