/* Campaña 2, fallos c2-1: prueba en el juego real (Chrome) que cada uno está arreglado. node tests/e2e/verify-c2.mjs */
import { chromium } from 'playwright-core';
import { findChrome, noNet } from './chrome.mjs';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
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
const p = await (await b.newContext({ viewport: { width: 412, height: 915 } })).newPage(); await noNet(p);
let bad = 0;
const ok = (c, m, x) => { if (!c) bad++; console.log((c ? '✓ ' : '✗ ') + m + (c ? '' : ' ' + JSON.stringify(x))); };
p.on('pageerror', (e) => ok(false, 'error de página: ' + e.message));
await p.addInitScript(() => { localStorage.setItem('stickronin_name', 'Prueba'); localStorage.setItem('stickronin_fjtip', '1'); });
await p.goto(`http://127.0.0.1:${srv.address().port}/index.html`);
await p.waitForFunction(() => window.__e, null, { timeout: 30000 });
const ev = (s) => p.evaluate((s) => window.__e(`(()=>{${s}})()`), s);
await p.waitForTimeout(2500);
await ev(`window.__g=()=>{startGame()};__g()`); await p.waitForTimeout(400);
/* partida de verdad sin pasar por la armería: se congela el bucle y se avanza a mano */
await ev(`kgHide();RUN.kg=RUN.kg||{};refreshSM();state='play';kgWaveStart();window.__run=n=>{for(let i=0;i<n;i++){P.hp=P.hpMax;P.inv=1;step()}}`);

let r = await ev(`wave=15;const S=spawnYokai('omukade');const a=S.yrMax,t0=RUN.tama,sty=weapon().id;delete RYUM.u[sty];META.s.komu=0;const k0=LOOT.length;S.yr=0;S.hp=.01;S.hurtT=0;yokaiHit(S,{vel:[0,1,0]},5);return{a,al:S.alive,dt:RUN.tama-t0,want:KG.tama.boss,u:!!RYUM.u[sty],loot:LOOT.slice(k0).some(L=>L.item&&L.item.kid),boss:isBoss(S),lg:!!LGS.komu}`);
ok(r.a > 0 && !r.al, 'B-06 el ciempiés tiene armadura de jefe', r); ok(r.dt >= r.want * .9, 'B-02 da las almas de un jefe', r); ok(r.u, 'B-01 desbloquea el estilo', r); ok(r.lg, 'B-04 tiene logro', r);
r = await ev(`zs.length=0;const S=spawnYokai('omukade');S.yr=0;S.hp=S.maxHp*.15;KS.ham.shini=1;const h=S.hp;hamHit(S,{vel:[0,0,0]},1);DELAY.forEach(d=>{});for(let i=0;i<20;i++)step();const al=S.alive;KS.ham.shini=0;zs.length=0;return{al}`);
ok(r.al, 'B-03 la guadaña no ejecuta al ciempiés', r);

r = await ev(`state='forge';wave=5;RUN.kg.hurtBoss=false;kgOni();const h0=RUN.kg.hpPen||0;let n=0;const q=kgEndQueue;for(let i=0;i<5;i++)kgPickOni(0,[200,400]);return{pen:(RUN.kg.hpPen||0)-h0,w:wave}`);
await p.waitForTimeout(2200);
const w1 = await ev(`kgHide();state='play';const w=wave;kgEndQueue();return{w,w2:wave,st:state}`);
ok(r.pen <= 25 && w1.w2 === 5 && w1.st === 'play', 'B-08 cinco toques cuentan como uno y no saltan oleadas', { r, w1 });

r = await ev(`const out=[];for(const m of [0,1]){setMap(m);P.x=0;P.z=m?2:-2;P.y=groundAt(P.x,9,P.z);for(let i=0;i<220;i++){zs.length=0;const k=['oni','kappa','okami','ooni','omukade'][i%5];const S=spawnYokai(k,i*.37);const f=floorAt(S.x,S.z);if(Math.abs(S.y-f)>.1||!mapIn(S.x,S.z,.5))out.push([m,k,+S.x.toFixed(1),+S.y.toFixed(1),+S.z.toFixed(1)])}}zs.length=0;setMap(0);return out`);
ok(r.length === 0, 'B-14 los monstruos de tierra salen siempre en el suelo (440 apariciones, dos mapas)', r.slice(0, 6));
r = await ev(`setMap(0);const c=BOXES.filter(roofOK),bad=c.filter(b=>!b.ter&&b.y1-tH((b.x0+b.x1)/2,(b.z0+b.z1)/2)>5.3);return{n:c.length,bad:bad.length,all:BOXES.length}`);
ok(r.n > 20 && r.bad === 0 && r.n < r.all, 'B-10 los zombis no salen en lo alto de la pagoda', r);

/* B-07: un zombi al otro lado de una manzana de casas llega hasta ti */
r = await ev(`window.__slide=(zx,zz,px,pz)=>{zs.length=0;waveQueue=5;wave=1;waveSpawnT=1e9;yokaiT=spiderT=1e9;P.x=px;P.z=pz;P.y=groundAt(px,1,pz);P.vx=P.vz=0;addZombie(zx,0,zz,false);const e=zs[0];e.spawnT=0;e.speed=2.6;let m=1e9,k=0;for(;k<60*30;k++){P.hp=P.hpMax;P.inv=1;P.x=px;P.z=pz;e.skT=0;step();if(!e.alive)break;m=Math.min(m,Math.hypot(e.x-P.x,e.z-P.z));if(m<1.6)break}return{s:+(k/60).toFixed(1),m:+m.toFixed(1),at:[+e.x.toFixed(1),+e.z.toFixed(1)]}};
 const row=TOWN.P.filter(p=>/machiya/.test(p.n)&&p.y<1);const L=[];for(const h of row){const q=[[h.x,h.z-4.2],[h.x,h.z+4.2]].map(([x,z])=>{for(let d=0;d<7;d+=.5){const Z=z+Math.sign(z-h.z)*d;if(!boxAt(x-.4,.1,Z-.4,x+.4,1.9,Z+.4))return[x,Z]}return[99,99]});if(q.every(([x,z])=>mapIn(x,z,1.5)&&floorAt(x,z)===0&&!boxAt(x-.4,.1,z-.4,x+.4,1.9,z+.4)))L.push([q[0][0],q[0][1],q[1][0],q[1][1]]);if(L.length>=8)break}return L.map(a=>__slide(...a))`);
ok(r.length >= 3 && r.filter((q) => q.m < 1.7).length >= r.length * .8, 'B-07 los zombis rodean las casas', r);
/* B-19/B-14: subido a un tejado y quieto, vuelve al suelo */
r = await ev(`kgHide();state='play';zs.length=0;waveQueue=0;oniLeft=0;waveBreak=0;wave=2;P.x=0;P.z=-2;P.y=0;const b=BOXES.find(b=>!b.ter&&!b.edge&&b.y1>3.5&&b.y1<9&&b.x1-b.x0>2&&b.z1-b.z0>2&&Math.hypot((b.x0+b.x1)/2-P.x,(b.z0+b.z1)/2-P.z)>6);addZombie((b.x0+b.x1)/2,b.y1,(b.z0+b.z1)/2,false);const e=zs[0];e.spawnT=0;e.speed=0;const y0=e.y;let k=0;for(;k<60*12&&e.alive&&e.y>=2;k++){P.hp=P.hpMax;P.inv=1;step()}return{y0,y:e.y,s:k/60,skT:e.skT,sk:e.skX,pk:[P.fly,P.grap,P.dead,state,waveBreak,waveQueue,tick],px:P.x,ex:e.x,z:e.z,pz:P.z}`);
ok(r.y0 > 3 && r.y < 2, 'B-19 el rezagado del tejado vuelve al suelo', r);
r = await ev(`kgHide();state='play';zs.length=0;waveBreak=0;addZombie(6,0,-2,false);zs[0].speed=0;waveQueue=0;oniLeft=0;wave=6;yokaiT=spiderT=.1;EV.last=-99;for(let i=0;i<60*20;i++){if(zs[0])zs[0].skT=0;P.hp=P.hpMax;P.inv=1;P.atk=null;step()}return{n:zs.filter(z=>z.alive).length}`);
ok(r.n <= 1, 'B-09 no entran monstruos nuevos cuando ya no queda oleada', r);
r = await ev(`kgHide();state='play';waveBreak=0;zs.length=0;waveQueue=1;waveSpawnT=1e9;P.dead=false;P.hp=3;P.inv=0;P.psT=0;SM.def=1;EZ.length=0;psApply(3,4);for(let i=0;i<60*4;i++){zs.length=0;step()}const hp=P.hp,al=!P.dead;P.hp=50;SM.def=.5;psApply(1,10);psTick();const d=50-P.hp;P.psT=2;P.dashT=.1;P.psDs=false;psTick();const t=P.psT;P.dashT=0;P.psT=0;SM.def=1;return{hp,al,d,t}`);
ok(r.al && r.hp >= .99, 'B-12 el veneno no mata', r); ok(Math.abs(r.d - 10 * .5 / 60) < .02, 'B-12 respeta la defensa', r); ok(r.t < 1.25, 'B-12 el dash lo sacude', r);
r = await ev(`const o=[];for(const S of [5,10,15,20]){RUN.kg.ham=[];RUN.kg.hamQ=0;RUN.kg.dogu={};RUN.kg.hgI={};RUN.kg.done={cards:S-1,afi:S-1};RUN.sw=S;RUN.swDone=0;state='play';mtSkip();let n=0;for(let k=0;k<8&&KGO&&KGO.dataset.mode==='tsuchi'&&KHAM&&state==='forge';k++){kgPickHam(0,[0,0]);n++;KGO.dataset.done='0';kgEndQueue()}o.push([S,RUN.kg.ham.length,Object.values(RUN.kg.dogu).reduce((a,b)=>a+b,0)])}RUN.sw=1;kgHide();state='play';return o`);
ok(r.every(([S, h, d]) => h === S / 5 && d >= 1), 'B-15 la salida alta trae sus martillos y objetos', r);
await p.waitForTimeout(2500);
r = await ev(`state='play';zs.length=0;LOOT.push({x:P.x,y:P.y,z:P.z,item:{uid:1,kind:'arma',type:'kama',rar:1},t:9});fjNear(LOOT[LOOT.length-1]);const a=!!FJN;RUN.kg.done={};openForge();return{a,b:!!FJN}`);
ok(r.a && !r.b, 'B-16 la tarjeta del arma se cierra al acabar la oleada', r);
/* c2-6: objetivos */
await ev(`kgHide();state='play';waveBreak=0;zs.length=0;wave=6;obW=6;obT=0;waveQueue=9;waveSpawnT=1e9;raidT=yokaiT=spiderT=1e9;P.x=0;P.z=-2;P.y=0;P.psT=0;LOOT.length=0;RUN.wpn[0]=RUN.wpn[0]||genWeapon('katana')`);
r = await ev(`const c0=CHESTS.length+(RUN.kg.chQ||[]).length,ok=obStart('bell');const g=OB&&OB.g&&OB.g.parent===scene;obBellHit();obBellHit();obBellHit();const n=OB.L.length,ch=OB.L.every(e=>e.champ);for(const e of OB.L)e.alive=false;objStep();return{ok,g,n,ch,end:OB===null,c:CHESTS.length+(RUN.kg.chQ||[]).length-c0}`);
ok(r.ok && r.g && r.n >= 2 && r.ch && r.end && r.c >= 1, 'c2-6 campana: campeones y cofre', r);
r = await ev(`zs.length=0;RUN.kg.slots.kiri={ka:'raijin',lv:1};refreshSM();const ok=obStart('ring');P.x=OB.x;P.z=OB.z;P.y=OB.y;const l0=kgBlessList().reduce((a,b)=>a+(b.c.lv||1),0);let k=0;for(;k<60*12&&OB;k++){objStep()}return{ok,s:k/60,up:kgBlessList().reduce((a,b)=>a+(b.c.lv||1),0)-l0}`);
ok(r.ok && r.s > 7.5 && r.s < 8.6 && r.up === 1, 'c2-6 círculo: 8 s dentro suben una bendición', r);
r = await ev(`zs.length=0;const ok=obStart('fox'),g0=RUN.gold||0;const y=ok&&OB.S.y;amjHooked(OB.S);objStep();return{ok,y,g:(RUN.gold||0)-g0,end:OB===null}`);
ok(r.ok && r.y > 2 && r.g > 30 && r.end, 'c2-6 zorro: en el tejado y da oro con el gancho', r);
await ev(`zs.length=0;P.x=0;P.z=-2;P.y=0;obStart('bell');OB.t=99;P.x=OB.x+Math.sin(OB.g.rotation.y)*3;P.z=OB.z+Math.cos(OB.g.rotation.y)*3;state='play'`); await p.waitForTimeout(900); if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/campana.png' });
await ev(`obStart('ring');OB.fill=5;P.x=OB.x;P.z=OB.z;P.y=OB.y`); await p.waitForTimeout(900); if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/circulo.png' });
const errs = await p.evaluate(() => window.__errs || {});
ok(!(errs.n || errs.length), 'sin errores en el juego', errs);
await b.close(); srv.close();
console.log(bad ? `${bad} FALLO(S)` : 'C2 OK'); process.exit(bad ? 1 : 0);
