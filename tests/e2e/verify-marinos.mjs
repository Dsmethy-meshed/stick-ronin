/* Campaña 2: cangrejo acorazado (heikegani) y Umibōzu, jefe del Puerto Fantasma, en el juego real (Chrome). node tests/e2e/verify-marinos.mjs
   SHOTS=carpeta guarda capturas 412×915 con tinta y sin ella. */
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
const SHOTS = process.env.SHOTS;
const b = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--use-gl=angle', '--enable-webgl', '--ignore-gpu-blocklist'] });
const p = await (await b.newContext({ viewport: { width: 412, height: 915 } })).newPage(); await noNet(p);
let bad = 0;
const ok = (c, m, x) => { if (!c) bad++; console.log((c ? '✓ ' : '✗ ') + m + (c ? '' : ' ' + JSON.stringify(x))); };
await p.goto(`http://127.0.0.1:${srv.address().port}/index.html`);
await p.waitForFunction(() => window.__e, null, { timeout: 30000 });
const ev = (s) => p.evaluate((s) => window.__e(`(()=>{${s}})()`), s);
await p.waitForTimeout(2500);
await ev(`startGame()`); await p.waitForTimeout(400);
await ev(`kgHide();RUN.kg=RUN.kg||{};refreshSM();state='play';wave=3;
 window.__run=n=>{for(let i=0;i<n;i++){P.hp=P.hpMax;P.inv=1;step()}};
 window.__ok=(x,y,z,r)=>{r=r||.3;const g=groundAt(x,y+.3,z);return mapIn(x,z,.2)&&Math.abs(g-y)<.16&&!boxAt(x-r,y+.06,z-r,x+r,y+1.6,z+r)&&y>-.05};
 window.__at=q=>{P.x=q[0];P.z=q[1];P.y=groundAt(q[0],1,q[1]);P.vx=P.vy=P.vz=0;P.fly=null;P.grap=null;P.onGround=true};
 window.__calm=()=>{waveQueue=0;waveSpawnT=1e9;yokaiT=spiderT=raidT=1e9;oniLeft=0;EV.last=time};
 setMap(2);__at([0,2]);__calm();`);
await p.waitForFunction(() => window.__e('PTO.ready'), null, { timeout: 30000 }).catch(() => {});

/* 1 · cangrejos: solo en el puerto y desde la oleada 3, siempre sobre suelo válido */
let r = await ev(`const out=[],n={p3:0,p2:0,c:0};const S=PTO.L.safe;
 for(let i=0;i<30;i++){__at(S[(i*41)%S.length]);zs.length=0;wave=3;ykWaveSpawn();for(const e of zs)if(e.kind==='heikegani'){n.p3++;if(!__ok(e.x,e.y,e.z,.5))out.push([+e.x.toFixed(1),+e.y.toFixed(2),+e.z.toFixed(1)])}
  zs.length=0;wave=2;ykWaveSpawn();n.p2+=zs.filter(e=>e.kind==='heikegani').length}
 setMap(0);__at([0,-2]);for(let i=0;i<30;i++){zs.length=0;wave=12;ykWaveSpawn();n.c+=zs.filter(e=>e.kind==='heikegani').length}
 setMap(1);for(let i=0;i<20;i++){zs.length=0;wave=12;ykWaveSpawn();n.c+=zs.filter(e=>e.kind==='heikegani').length}
 setMap(2);__at([0,2]);zs.length=0;__calm();return{out,n}`);
ok(r.n.p3 > 4 && r.out.length === 0, 'los cangrejos salen en grupo en el puerto desde la oleada 3, en suelo válido', r);
ok(r.n.p2 === 0 && r.n.c === 0, 'ni antes de la oleada 3 ni en la ciudad ni en el bosque', r.n);

/* coraza: de frente quita mucho menos que por detrás; un dash a través la abre */
r = await ev(`zs.length=0;__at([0,2]);const S=spawnYokai('heikegani',0);S.x=0;S.z=3.4;S.y=groundAt(0,1,3.4);S.atkCd=99;
 const hit=yw=>{S.yaw=yw;S.hp=S.maxHp=50;S.yr=0;S.hurtT=0;S.openT=0;S.st='walk';yokaiHit(S,{vel:[0,2,0]},1);return 50-S.hp};
 const f=hit(Math.PI),b=hit(0);S.hp=50;S.yaw=Math.PI;S.hurtT=0;P.dashT=.2;__at([0,2.6]);P.dashT=.2;updateYokai();const open=S.openT>time;S.hurtT=0;yokaiHit(S,{vel:[0,2,0]},1);const o=50-S.hp;P.dashT=0;
 return{f:+f.toFixed(3),b:+b.toFixed(3),o:+o.toFixed(3),open}`);
ok(r.f > 0 && r.f < r.b * .45 && r.open && r.o > r.b * .9, 'coraza: de frente ×0,3, por detrás entero y abierta tras un dash', r);

/* pinza: aviso 危 en cono antes del golpe y daño si sigues delante */
r = await ev(`zs.length=0;__at([0,2]);const S=spawnYokai('heikegani',0);S.x=0;S.z=3.3;S.y=groundAt(0,1,3.3);S.yaw=Math.PI;S.atkCd=0;S.spawnT=0;let warn=0,h0=P.hp=P.hpMax,hitAt=-1,warnAt=-1;
 for(let i=0;i<120;i++){P.x=0;P.z=2;P.vx=P.vz=0;P.inv=0;P.dashT=0;step();if(warnAt<0&&PERIL.some(q=>q.S===S&&q.k==='cone'))warnAt=i;if(hitAt<0&&P.hp<h0)hitAt=i}
 return{warnAt,hitAt,hp:P.hp,st:S.st}`);
ok(r.warnAt >= 0 && r.hitAt > r.warnAt + 30, 'la pinza avisa con 危 al menos 0,5 s antes de pegar', r);
r = await ev(`const S=zs.find(e=>e.kind==='heikegani');S.yr=0;S.hp=.001;S.hurtT=0;yokaiHit(S,{vel:[0,3,0]},5);__run(30);return{alive:S.alive,hkd:HKD.length}`);
ok(!r.alive && r.hkd > 0, 'muere y deja el caparazón que se deshace (sin ragdoll)', r);

/* 2 · Umibōzu: jefe de las oleadas de jefe del puerto, en el agua junto a la orilla */
r = await ev(`zs.length=0;PERIL.length=0;__at([0,2]);wave=5;PTO.w=5;__calm();bossDone=false;spBoss();const B=zs.find(e=>e.kind==='umibozu');
 return{has:!!B,boss:isBoss(B),n:zs.filter(isBoss).length,out:B?+(Math.hypot(B.x,B.z)-PTO.L.rad(B.ea)).toFixed(2):null,hands:zs.filter(e=>e.kind==='umite').length}`);
ok(r.has && r.boss && r.n === 1 && r.out > 2 && r.hands === 3, 'en la oleada 5 del puerto sale el Umibōzu (en BOSSK), fuera de la orilla, con 2 manos y cabeza', r);
r = await ev(`setMap(0);zs.length=0;wave=5;bossDone=false;spBoss();const k=zs.filter(isBoss).map(e=>e.kind);zs.length=0;setMap(2);__at([0,2]);wave=5;PTO.w=5;__calm();bossDone=false;spBoss();return k`);
ok(!r.includes('umibozu'), 'en la ciudad sigue la rotación de siempre', r);

/* golpe de mano: 危 en círculo, daño si te quedas, la mano se queda clavada y recibe más daño que el cuerpo */
r = await ev(`const B=zs.find(e=>e.kind==='umibozu');__run(60*3);const a=B.ea,R=PTO.L.rad(a)-4;const q=ykSpot(Math.cos(a)*R,Math.sin(a)*R,.4);B.st='idle';B.sl=null;B.wv=null;B.atkCd=0;B.atkN=0;let warn=-1,hit=-1,pin=0,minR=1e9;const h0=P.hp=P.hpMax;
 for(let i=0;i<200;i++){P.x=q[0];P.z=q[1];P.vx=P.vz=0;P.inv=0;P.dashT=0;step();minR=Math.min(minR,Math.hypot(B.x,B.z)-PTO.L.rad(B.ea));if(warn<0&&PERIL.some(z=>z.S&&z.S.umiB===B&&z.k==='circle'))warn=i;if(hit<0&&P.hp<h0)hit=i;
  if(B.sl&&Object.values(B.sl).some(s=>s.hit&&s.pin>.5)){pin=1;__run(20);break}}
 const k=Object.keys(B.sl||{}).find(k=>B.sl[k].hit),H=B.hands[k];if(!H)return{warn,hit,pin,st:B.st,stT:B.stT,atkN:B.atkN,cd:B.atkCd,sl:B.sl,d:Math.hypot(P.x-B.x,P.z-B.z),alive:B.alive,poT:B.poT-time};const hy=H?+(H.y-groundAt(H.x,H.y+1,H.z)).toFixed(2):null;
 B.yr=0;B.hp=B.maxHp=1000;B.hurtT=0;H.hurtT=0;yokaiHit(H,{vel:[0,2,0]},1);const dh=1000-B.hp;B.hp=1000;B.hurtT=0;yokaiHit(B,{vel:[0,2,0]},1);const db=1000-B.hp;
 return{warn,hit,pin,hy,dh:+dh.toFixed(3),db:+db.toFixed(3),minR:+minR.toFixed(2),st:B.st}`);
ok(r.warn >= 0 && r.hit > r.warn + 40 && r.pin, 'golpe de mano: 危 en círculo, ~1 s después pega y la mano queda clavada', r);
ok(Math.abs(r.hy) < 1 && r.dh > r.db * 3, 'la mano clavada está a ras del muelle y recibe más que el cuerpo', r);

/* ola: aviso 危 en cono; te da en el suelo y no con dash */
r = await ev(`const B=zs.find(e=>e.kind==='umibozu');__run(60*4);const run=dash=>{__at([0,2]);B.st='idle';B.sl=null;B.wv=null;B.atkCd=0;B.atkN=2;let warn=-1,wv=0;const h0=P.hp=P.hpMax;
  for(let i=0;i<60*7;i++){P.x=0;P.z=2;P.vx=P.vz=0;P.inv=0;P.dashT=dash?1:0;step();if(warn<0&&PERIL.some(z=>z.S===B&&z.k==='cone'))warn=i;if(B.wv)wv=1;if(wv&&!B.wv&&B.st==='idle')break}
  P.dashT=0;return{warn,wv,dmg:h0-P.hp}};const a=run(0),b=run(1);return{a,b}`);
ok(r.a.warn >= 0 && r.a.wv && r.a.dmg > 0, 'ola: aviso 危 en cono y te da si estás en el suelo', r);
ok(r.b.dmg === 0, 'la ola se esquiva con dash', r);

/* postura 幹 → la cabeza cae al muelle → 殺 */
r = await ev(`const B=zs.find(e=>e.kind==='umibozu');B.hp=B.maxHp=100;B.yr=0;B.st='idle';B.sl=null;B.wv=null;B.po=0;B.poCd=0;bpoAdd(B,1);const broke=B.poT>time;__run(60);
 const H=B.hands.cabeza,hy=+(H.y-groundAt(H.x,H.y+1,H.z)).toFixed(2),inMap=mapIn(H.x,H.z,-1);H.hurtT=0;B.hurtT=0;const h0=B.hp;yokaiHit(H,{vel:[0,2,0]},1);
 return{broke,hy,inMap,drop:+(h0-B.hp).toFixed(1),hx:+H.x.toFixed(1),hz:+H.z.toFixed(1)}`);
ok(r.broke && r.hy < 1.5 && r.inMap && r.drop >= 18, 'postura rota: la cabeza cae al muelle y la ejecución quita ≥18 %', r);

/* muerte: cae el botín dentro del mapa y la oleada acaba */
r = await ev(`const B=zs.find(e=>e.kind==='umibozu');__run(60*4);B.yr=0;B.hp=.01;B.hurtT=0;const H=B.hands.i;H.hurtT=0;yokaiHit(H,{vel:[0,2,0]},1);const dead=!B.alive,hands=zs.filter(e=>e.kind==='umite'&&e.alive).length;
 const ch=CHESTS.slice(-1)[0];__calm();zs=zs.filter(e=>e.kind==='umite'||e.kind==='umibozu');miniQueue.length=0;delayedMinis.length=0;let end=0;for(let i=0;i<60*4;i++){P.hp=P.hpMax;P.inv=1;step();if(waveBreak>0||state!=='play'){end=1;break}}
 return{dead,hands,chest:ch?mapIn(ch.x,ch.z,0):null,end,umd:UMD.length}`);
ok(r.dead && r.hands === 0 && r.chest !== false && r.end, 'muere, suelta botín dentro del mapa y la oleada acaba', r);

if (SHOTS) {
  fs.mkdirSync(SHOTS, { recursive: true });
  const shot = async (n, js, w = 700) => { await ev(`kgHide();state='play';waveBreak=0;` + js); await p.waitForTimeout(w); await p.screenshot({ path: path.join(SHOTS, n) }); };
  await ev(`kgHide();state='play';waveBreak=0;setMap(2);zs.length=0;for(const c of CHESTS)scene.remove(c.g);CHESTS.length=0;LOOT.length=0;fjNear(null);wave=5;PTO.w=5;PTO.lvl=SRPUERTO.TIDE.low;__calm();waveQueue=99;/* que la oleada no acabe */
   document.querySelectorAll('.fjp,#fjPick,#lgT,#kgo').forEach(d=>d.style.display='none')`);
  for (const ink of [1, 0]) {
    const k = ink ? 'tinta' : 'color';
    await ev(`KGFX.ink=${!!ink};inkApply();zs.length=0;PERIL.length=0;__at([0,2]);for(let i=0;i<3;i++){const S=spawnYokai('heikegani',i*.5+.3,{quiet:1});const q=ykSpot(1.2*i-1.2,4.2,.5);S.x=q[0];S.z=q[1];S.y=q[2];S.yaw=Math.PI;S.atkCd=i?9:0}`);
    await shot(`cangrejos-${k}.png`, `for(let i=0;i<20;i++){P.hp=P.hpMax;P.inv=1;P.x=0;P.z=2;step()}`, 300);
    await ev(`zs.length=0;PERIL.length=0;wave=5;PTO.w=5;bossDone=false;spBoss();const B=zs.find(e=>e.kind==='umibozu');B.ea=Math.PI/2;const R=PTO.L.rad(B.ea)-5;const q=ykSpot(0,R,.4);__at([q[0],q[1]]);__run(60*3);B.atkCd=0;B.atkN=0`);
    await shot(`umibozu-aviso-${k}.png`, `const B=zs.find(e=>e.kind==='umibozu');for(let i=0;i<70;i++){P.hp=P.hpMax;P.inv=1;step();if(B.st==='slam'&&B.stT>.7)break}`, 200);
    await shot(`umibozu-mano-${k}.png`, `const B=zs.find(e=>e.kind==='umibozu');for(let i=0;i<40;i++){P.hp=P.hpMax;P.inv=1;step()}`, 200);
    await shot(`umibozu-ola-${k}.png`, `const B=zs.find(e=>e.kind==='umibozu');B.st='idle';B.sl=null;B.atkCd=0;B.atkN=2;__at([0,4]);for(let i=0;i<60*1.7;i++){P.hp=P.hpMax;P.inv=1;P.x=0;P.z=4;step()}`, 200);
    await shot(`umibozu-roto-${k}.png`, `const B=zs.find(e=>e.kind==='umibozu');B.wv=null;B.st='idle';B.po=0;B.poCd=0;bpoAdd(B,1);const R=PTO.L.rad(B.ea)-4;__at([0,R]);__run(70)`, 200);
  }
  await ev(`KGFX.ink=true;inkApply()`);
}

const errs = await p.evaluate(() => window.__errs || {});
ok(!(errs.n || errs.length), 'sin errores en el juego', errs);
await b.close(); srv.close();
console.log(bad ? `${bad} FALLO(S)` : 'MARINOS OK'); process.exit(bad ? 1 : 0);
