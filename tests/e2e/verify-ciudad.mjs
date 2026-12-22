/* r0-1 y r0-2: la ciudad no atasca al jugador ni a los enemigos, en el juego real.
   node tests/e2e/verify-ciudad.mjs    RUNS=300 recorridos de 25 s · SWEEPS=300000 dashes sueltos · PAGES=6 en paralelo · SEED=1 primera semilla */
import { chromium } from 'playwright-core';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { findChrome } from './chrome.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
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
  p.on('pageerror', (e) => ok(false, 'error de página: ' + e.message));
  await p.addInitScript(() => { localStorage.setItem('stickronin_name', 'Prueba'); localStorage.setItem('stickronin_fjtip', '1'); });
  await p.goto(`http://127.0.0.1:${srv.address().port}/index.html`);
  await p.waitForFunction(() => window.__e, null, { timeout: 60000 });
  const ev = (s) => p.evaluate((s) => window.__e(`(()=>{${s}})()`), s);
  await ev(`window.requestAnimationFrame=()=>0;startGame()`);
  await p.waitForTimeout(400);
  await ev(`kgHide();refreshSM();state='play';wave=1;
   window.__seed=s=>{let a=s>>>0;Math.random=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
   window.__calm=()=>{zs.length=0;waveQueue=0;waveBreak=0;waveSpawnT=yokaiT=spiderT=raidT=1e9;oniLeft=0;state='play'};
   window.__put=(x,y,z)=>{P.x=x;P.z=z;P.y=y??groundAt(x,30,z);P.vx=P.vy=P.vz=0;P.speed=0;P.fly=P.grap=P.wall=P.vault=P.atk=P.charge=P.onHead=null;P.dashT=0;P.knockT=0;P.onGround=true}`);
  return ev;
}

/* r0-1: un recorrido de 25 s corriendo, saltando y con dash al azar; no hay enemigos, solo el mapa */
const WALK = `const out=[];for(let s=A;s<B;s++){__seed(s);__calm();
  let q;for(let k=0;k<200;k++){q=mapPull(rand(-38,38),rand(-38,38),1);const y=groundAt(q[0],30,q[1]);if(!boxAt(q[0]-.3,y+.05,q[1]-.3,q[0]+.3,y+1.8,q[1]+.3))break}
  __put(q[0],undefined,q[1]);let lx=0,ly=0,low=0,back=0,emb=0,at=null;const S0=P.safe=[P.x,P.y,P.z];void S0;const b0=window.__back|0;
  for(let i=0;i<1500;i++){__calm();P.hp=P.hpMax;P.inv=1;P.dch=2;
   if(i%25===0){const a=Math.random()*6.283;lx=Math.cos(a);ly=Math.sin(a)}pad.lx=lx;pad.ly=ly;
   const r=Math.random();if(r<.03)press('dash');else if(r<.05)press('jump');
   step();if(P.y<-.05){low++;if(!at)at=[s,i,+P.x.toFixed(2),+P.y.toFixed(2),+P.z.toFixed(2)]}
   if(boxAt(P.x-P.r+.05,P.y+.05,P.z-P.r+.05,P.x+P.r-.05,P.y+P.h-.05,P.z+P.r-.05))emb++}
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

let next = SEED; const hits = [];
await Promise.all(pages.map(async (ev) => { while (next < SEED + RUNS) { const A = next, B = Math.min(SEED + RUNS, A + 5); next = B; hits.push(...await ev(`const A=${A},B=${B};${WALK}`)); } }));
const under = hits.filter((h) => h.low), stuck = hits.filter((h) => h.emb > 30);
ok(!under.length, `${RUNS} recorridos al azar por la ciudad sin acabar bajo el suelo (${((Date.now() - t0) / 1000).toFixed(0)} s)`, under);
ok(!stuck.length, 'nadie se queda metido dentro de un muro', stuck);

await b.close(); srv.close();
console.log(bad ? `${bad} FALLO(S)` : 'CIUDAD OK'); process.exit(bad ? 1 : 0);
