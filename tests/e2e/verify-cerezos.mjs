/* Islas de los cerezos (mapa 1): carga, vacío, puentes, balcones, apariciones y jefes en el juego real (Chrome). node tests/e2e/verify-cerezos.mjs
   ONLY=vacio,camino,… solo esas partes (se pueden lanzar a la vez) · SHOTS=carpeta capturas · FPS=1 mide frente a la ciudad (CPU ×4, 412×915). */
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
const { SHOTS, FPS } = process.env;
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;
const part = (n) => !SHOTS && !FPS && (!ONLY || ONLY.includes(n));
const b = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--use-gl=angle', '--enable-webgl', '--ignore-gpu-blocklist'] });
const p = await (await b.newContext({ viewport: { width: 412, height: 915 } })).newPage(); await noNet(p);
let bad = 0;
const ok = (c, m, x) => { if (!c) bad++; console.log((c ? '✓ ' : '✗ ') + m + (c ? '' : ' ' + JSON.stringify(x))); };
p.on('pageerror', (e) => ok(false, 'error de página: ' + e.message));
await p.addInitScript(() => { localStorage.setItem('stickronin_name', 'Prueba'); localStorage.setItem('stickronin_fjtip', '1'); });
await p.goto(`http://127.0.0.1:${srv.address().port}/index.html`);
await p.waitForFunction(() => window.__e, null, { timeout: 30000 });
const ev = (s) => p.evaluate((s) => window.__e(`(()=>{${s}})()`), s);
await p.waitForTimeout(1200);
await ev(`startGame()`); await p.waitForTimeout(300);
await ev(`kgHide();RUN.kg=RUN.kg||{};refreshSM();state='play';wave=1;
 window.__run=(n,f)=>{for(let i=0;i<n;i++){P.hp=P.hpMax;P.inv=1;f&&f(i);step()}};
 window.__ok=(x,y,z,r)=>{r=r||.3;const g=groundAt(x,y+.3,z);return CER.L.inside(x,z,0)&&g>CER.L.voidY&&Math.abs(g-y)<.16&&!boxAt(x-r,y+.06,z-r,x+r,y+1.6,z+r)};
 window.__at=q=>{P.x=q[0];P.z=q[2];P.y=q[1];P.vx=P.vy=P.vz=P.speed=0;P.fly=P.grap=P.wall=P.vault=P.atk=P.charge=null;P.dashT=P.knockT=0;P.jumping=false;P.onGround=true;CER.last=null};
 window.__calm=()=>{waveQueue=1;waveSpawnT=1e9;yokaiT=spiderT=raidT=1e9;oniLeft=0;flyLeft=0;flyW=wave;EV.last=time;waveBreak=0};
 window.__heal=()=>{P.dead=false;if(state!=='play')state='play';P.hp=P.hpMax;P.psT=0;EZ.length=0;kgHide()};
 window.__edge=()=>{/* un sitio despejado con el vacío a un lado: [punto en tierra, dirección hacia fuera] */const L=CER.L;for(const s of L.safe)for(const[u,v]of[[1,0],[-1,0],[0,1],[0,-1]]){const at=k=>L.floorAt(s[0]+u*k,s[1]+v*k);let e=0;for(let k=.25;k<3.5;k+=.25)if(!at(k)){e=k;break}if(!e||e<1)continue;let free=true;for(let k=-1.5;k<e;k+=.25)if(boxAt(s[0]+u*k-.4,s[2]+.1,s[1]+v*k-.4,s[0]+u*k+.4,s[2]+1.9,s[1]+v*k+.4)||Math.abs(at(k)-s[2])>.05)free=false;for(let k=e;k<e+5;k+=.5)if(at(k))free=false;if(free)return{x:s[0],z:s[1],y:s[2],u,v,e}}return null};
 setMap(1);kgWaveStart();`);
await p.waitForFunction(() => window.__e('CER.ready'), null, { timeout: 30000 }).catch(() => {});
if (!SHOTS && !FPS) await ev(`window.requestAnimationFrame=()=>0`); // las pruebas van paso a paso; capturas y fps, con el juego en marcha

/* 1 · carga */
if (part('carga')) {
  let r = await ev(`const S=CER.L.start;return{map:MAP,ready:CER.ready,big:CER.big.length,boxes:BOXES.length,vis:CEREZOS.visible,start:__ok(S[0],S[1],S[2]),at:[P.x,P.y,P.z],S,safe:CER.L.safe.length,bound:BOUND,mh:MH().hp,name:MAPN[1],mist:nightOn(),day:SRMIST.isDay(MAP),errs:(window.__errs||{}).n||0}`);
  ok(r.map === 1 && r.ready && r.big > 20 && r.boxes > 400 && r.vis && r.start && Math.hypot(r.at[0] - r.S[0], r.at[2] - r.S[2]) < .5 && Math.abs(r.at[1] - r.S[1]) < .2 && r.safe > 200 && r.bound === 39 && r.mh > 2, 'las islas cargan: modelos, cajas, salida en tierra y dificultad propia', r);
  ok(r.mist === false && r.day === true, 'nunca es de noche: aquí la noche de niebla es solo niebla clara', r);
  r = await ev(`const miss=[...new Set(CER.L.P.map(q=>q.n))].filter(n=>!CER.names.has(n)&&!CER.names.has(n+'~copa'));return{miss,n:CER.names.size}`);
  ok(!r.miss.length && r.n > 40, 'todas las piezas del trazado están en el archivo de modelos', r);
}

/* 2 · vacío */
if (part('vacio')) {
  let r = await ev(`__calm();zs.length=0;const E=__edge();if(!E)return{no:1};const out=[];
   camYaw=0;const push=(m)=>{const c=Math.cos(camYaw),s=Math.sin(camYaw);/* inversa de moveDir */pad.lx=(-c*E.u+s*E.v)*m;pad.ly=-(s*E.u+c*E.v)*m};
   __at([E.x,E.y,E.z]);P.hp=P.hpMax;for(let i=0;i<120;i++){push(1);P.inv=0;step()}
   const walk={y:P.y,hp:P.hp,d:(P.x-E.x)*E.u+(P.z-E.z)*E.v};pad.lx=pad.ly=0;
   __at([E.x,E.y,E.z]);P.hp=P.hpMax=100;CER.last=[E.x,E.y,E.z];P.x+=E.u*(E.e+1.6);P.z+=E.v*(E.e+1.6);P.onGround=false;let low=99,n=0;for(;n<200;n++){step();low=Math.min(low,P.y);if(P.onGround)break}
   const fall={hp:P.hp,n,low,y:P.y,d:Math.hypot(P.x-E.x,P.z-E.z),ok:__ok(P.x,P.y,P.z,.2),dead:P.dead};
   P.hp=4;P.x=E.x+E.u*(E.e+1.6);P.z=E.z+E.v*(E.e+1.6);P.y=CER.L.voidY+.2;P.onGround=false;P.vy=-9;for(let i=0;i<30;i++)step();const low4={hp:P.hp,dead:P.dead};
   return{E,walk,fall,low4}`);
  ok(!r.no && r.walk.y > 9 && r.walk.hp === 100 && r.walk.d > r.E.e - .8 && r.walk.d < r.E.e + .5, 'andando hacia el vacío el rōnin se para en el borde', r);
  ok(r.fall && r.fall.hp === 90 && r.fall.low < 5 && r.fall.ok && r.fall.d < 3 && !r.fall.dead, 'al caer pierde un 10 % y vuelve al borde', r.fall);
  ok(r.low4 && r.low4.hp >= 1 && !r.low4.dead, 'caer nunca mata', r.low4);
  r = await ev(`__heal();__calm();const E=__edge();zs.length=0;const o={};
   /* enemigo que anda hacia ti al otro lado: no se tira */
   P.x=E.x+E.u*(E.e+3);P.z=E.z+E.v*(E.e+3);P.y=E.y;addZombie(E.x,E.y,E.z,false);const z=zs[0];z.spawnT=0;z.lunger=false;z.lungeCd=1e9;let low=99;for(let i=0;i<240;i++){P.x=E.x+E.u*(E.e+3);P.z=E.z+E.v*(E.e+3);P.y=E.y;P.vy=0;P.inv=1;P.hp=P.hpMax;step();if(z.alive)low=Math.min(low,z.y)}
   o.walk={alive:z.alive,low};
   /* despedido: muere, cuenta y no deja pequeños */
   __at([E.x-E.u*2,E.y,E.z-E.v*2]);zs.length=0;const k0=kills;for(let i=0;i<4;i++){addZombie(E.x+E.u*(E.e-.6),E.y,E.z+E.v*(E.e-.6)+i*.05,false);const q=zs[zs.length-1];q.spawnT=0;q.vx=E.u*9;q.vz=E.v*9;q.vy=4;q.stun=1.4;q.tumble=.001;q.tumbleV=5;q.onGround=q.grounded=false}
   let n=0;for(;n<400;n++){P.inv=1;P.hp=P.hpMax;step();if(!zs.some(q=>q.alive&&!q.spider))break}for(let i=0;i<240;i++){P.inv=1;step()}
   o.push={n,kills:kills-k0,left:zs.filter(q=>q.alive&&!q.spider).length,mini:miniQueue.length+delayedMinis.length};
   zs.length=0;const S=spawnYokai('ooni',0);S.x=E.x+E.u*(E.e+3);S.z=E.z+E.v*(E.e+3);S.y=E.y-3;S.vy=-5;S.onGround=S.grounded=false;for(let i=0;i<120;i++){P.inv=1;P.hp=P.hpMax;step()}o.boss={alive:S.alive,y:S.y,on:CER.L.inside(S.x,S.z,0)};zs.length=0;return o`);
  ok(r.walk.alive && r.walk.low > 9, 'un zombi que te busca no se tira al vacío', r.walk);
  ok(r.push.kills === 4 && !r.push.left && !r.push.mini, 'los zombis despedidos mueren, cuentan como baja y no dejan pequeños', r.push);
  ok(r.boss.alive && r.boss.y > 9 && r.boss.on, 'un jefe que cae vuelve a tierra', r.boss);
}

/* 2b · quien baja un escalón pegado al borde no resbala al vacío ni rueda fuera (visto al publicar la v1.10: caía 1 zombi de cada 280 al cruzar) */
if (part('escalon')) {
  const r = await ev(`__heal();__calm();const T=[[-7.42,14.45,21.59,.9,-4.5],[-7.29,17.95,23.7,-4.6,.3],[4.09,10.95,-2.53,-3.3,-1.5]],o=[];for(const[x,y,z,u,v]of T){let caen=0,firmes=0;
   for(let k=0;k<12;k++){zs.length=0;frags.length=0;P.x=x+u*2;P.z=z+v*2;P.y=y;addZombie(x,y,z,false);const e=zs[0];e.spawnT=0;e.lunger=false;e.lungeCd=1e9;e.zt='';e.yr=0;e.x=x;e.y=y;e.z=z;e.onGround=e.grounded=true;const a=(k-5.5)*.09,c=Math.cos(a),s=Math.sin(a);
    for(let i=0;i<150&&e.alive;i++){__calm();P.inv=1;P.hp=P.hpMax;P.y=y;P.vy=0;P.x=e.x+u*3;P.z=e.z+v*3;if(i<40){e.vx=u*c-v*s;e.vz=u*s+v*c}step()}if(e.alive){firmes++}else caen++}o.push([caen,firmes])}zs.length=0;return o`);
  ok(r.every((q) => !q[0]), 'bajando escalones junto al borde no se cae ningún zombi (36 bajadas)', r);
}

/* 3 · los enemigos cruzan los puentes y suben a los balcones */
if (part('camino')) {
  const L = await ev(`return CER.L.isles.map(I=>I.id)`);
  for (let i = 0; i < 4; i++) {
    const r = await ev(`__heal();__calm();zs.length=0;const L=CER.L,far=L.safe.filter(q=>L.isle(q[0],q[1])===${i}),to=L.safe.filter(q=>L.isle(q[0],q[1])===${(i + 1) % 4});const a=far[(far.length/2)|0],t=to[(to.length/2)|0];
     __at([t[0],t[2],t[1]]);for(let k=0;k<5;k++){const q=far[(k*7)%far.length];addZombie(q[0],q[2],q[1],false);const z=zs[k];z.spawnT=0;z.lunger=false;z.zt='';z.yr=0/* un arquero se planta a disparar a 8 m */}
     let n=0,got=0;for(;n<60*45;n++){P.x=t[0];P.z=t[1];P.y=t[2];P.vx=P.vz=P.vy=0;P.inv=1;P.hp=P.hpMax;for(const e of zs)e.skX=undefined;step();if(n%30===0){got=zs.filter(e=>e.alive&&Math.hypot(e.x-P.x,e.z-P.z)<4&&Math.abs(e.y-P.y)<2).length;if(got>=4)break}}
     return{got,s:+(n/60).toFixed(1),alive:zs.filter(e=>e.alive).length,low:zs.length,p:zs.map(e=>[e.x,e.y,e.z,e.navL].map(v=>+(v||0).toFixed(1)))}`);
    ok(r.got >= 4 && r.alive === 5, `de ${L[i]} a ${L[(i + 1) % 4]}: los zombis llegan andando y no se cae ninguno (${r.s} s)`, r);
  }
}
if (part('balcon')) {
  for (const [n, x, y, z] of [['balcón bajo', -34, 16, -20], ['balcón alto', -20, 22, -11], ['barco', -7, 9.7, -31.4]]) {
    const r = await ev(`__heal();__calm();zs.length=0;const L=CER.L,y0=groundAt(${x},${y}+.8,${z}),far=L.safe.filter(q=>L.isle(q[0],q[1])===3);__at([${x},y0,${z}]);for(let k=0;k<5;k++){const q=far[(k*11+3)%far.length];addZombie(q[0],q[2],q[1],false);const e=zs[k];e.spawnT=0;e.lunger=false;e.zt='';e.yr=0}
     let n=0,got=0;for(;n<60*30;n++){P.x=${x};P.z=${z};P.y=y0;P.vx=P.vz=P.vy=0;P.inv=1;P.hp=P.hpMax;for(const e of zs)e.skX=undefined;step();if(n%30===0){got=zs.filter(e=>e.alive&&Math.hypot(e.x-P.x,e.z-P.z)<4&&Math.abs(e.y-P.y)<2).length;if(got>=4)break}}
     return{y0,got,s:+(n/60).toFixed(1),p:zs.map(e=>[e.x,e.y,e.z,e.navL,e.wc?1:0].map(v=>+(v||0).toFixed(1)))}`);
    ok(Math.abs(r.y0 - y) < .4 && r.got >= 4, `${n}: los zombis suben hasta ti (${r.s} s)`, r);
  }
}

/* 4 · apariciones: todo nace en tierra firme y libre */
if (part('apariciones')) {
  const r = await ev(`__heal();__calm();const bad=[],n={};const L=CER.L;const chk=(k,x,y,z,r)=>{n[k]=(n[k]||0)+1;if(!__ok(x,y,z,r))bad.push([k,+x.toFixed(1),+y.toFixed(1),+z.toFixed(1)])};
   for(let i=0;i<24;i++){const q=L.safe[(i*37)%L.safe.length];__at([q[0],q[2],q[1]]);zs.length=0;for(let k=0;k<8;k++)spawnZombie();for(const e of zs)chk('zombi',e.x,e.y,e.z,.24);
    zs.length=0;for(const k of['oni','kappa','rokuro','okami','nureonna'])spawnYokai(k,i);spawnSpider();for(const e of zs)chk(e.kind||'araña',e.x,e.y,e.z,.25);
    zs.length=0;spBoss();for(const e of zs)if(isBoss(e)&&e.kind!=='omukade')chk(e.kind,e.x,e.y,e.z,.3);
    zs.length=0;for(const c of CHESTS)scene.remove(c.g);CHESTS.length=0;RUN.kg.chQ=[];chestSpawn();for(const c of CHESTS)chk('cofre',c.x,c.y,c.z,.4);const m=menaSpot();if(m)chk('mena',m.x,m.y,m.z,.3);
    kgWaveStart();for(const h of RUN.kg.hok||[])chk('santuario',h.x,h.y,h.z,.5);const o=obSpot(1.2);if(o)chk('objetivo',o.x,o.y,o.z,.6);const s=wMove({x:0,y:10,z:0,r:.3});}
   zs.length=0;__at(L.start);const R=amjRoofs().length;for(const f of['kurage','karasu','ittan','tengu','karura']){const S=spawnYokai(f,1);S.x=0;S.z=-20;for(let i=0;i<120;i++){P.inv=1;P.hp=P.hpMax;__at(L.start);step()}n[f]=1;if(S.alive&&S.y<9)bad.push([f,S.x,S.y,S.z]);if(!S.alive)bad.push([f,'muerto']);zs.length=0}
   return{bad:bad.slice(0,12),nb:bad.length,n,R}`);
  ok(!r.nb && r.n.zombi > 150 && r.n.cofre > 15 && r.n.santuario > 30 && r.n.mena > 15, 'zombis, monstruos, jefes, cofres, menas y santuarios salen en tierra y libres; los que vuelan, por encima', r);
  ok(r.R > 4, 'el arquero de los tejados tiene dónde ponerse', r.R);
}

/* 5 · jefes: te alcanzan aunque cambies de isla */
if (part('jefes')) {
  for (const k of ['ooni', 'karura', 'omukade']) {
    const r = await ev(`__heal();__calm();zs.length=0;const L=CER.L,t=L.safe.filter(q=>L.isle(q[0],q[1])===1)[20];__at(L.start);const S=spawnYokai('${k}',1);S.hp=S.maxHp=1e6;let n=0,m=1e9,low=99;for(;n<60*40;n++){P.x=t[0];P.z=t[1];P.y=t[2];P.vx=P.vz=P.vy=0;P.ride=null;P.carried=null;P.dead=false;P.inv=1;P.hp=P.hpMax;P.hpMax=100;step();const d=Math.hypot(S.x-P.x,S.z-P.z)+Math.abs(S.y-P.y);m=Math.min(m,d);low=Math.min(low,S.y);if(d<4.5)break}
     const o={d:+m.toFixed(1),s:+(n/60).toFixed(1),low:+low.toFixed(1),at:[S.x,S.y,S.z].map(v=>+v.toFixed(1)),alive:S.alive};zs.length=0;SIEGE.grabReq=SIEGE.held=null;return o`);
    ok(r.alive && r.d < 5, `${k}: de la aldea a la pagoda te alcanza (${r.s} s)`, r);
  }
  /* un empujón deja al ciempiés unos centímetros fuera del borde de un puente: tiene que volver y seguir */
  for (const x of [6.97, 6.6]) {
    const r = await ev(`__heal();__calm();zs.length=0;const L=CER.L,t=L.safe.filter(q=>L.isle(q[0],q[1])===1)[20];__at(L.start);const S=spawnYokai('omukade',1);S.hp=S.maxHp=1e6;let n=0,d=99;for(;n<60*15;n++){if(n===2){S.x=${x};S.z=10.4;S.y=10.97}P.x=t[0];P.z=t[1];P.y=t[2];P.vx=P.vz=P.vy=0;P.ride=null;P.carried=null;P.dead=false;P.inv=1;P.hp=P.hpMax=100;step();d=Math.hypot(S.x-P.x,S.z-P.z)+Math.abs(S.y-P.y);if(n>2&&d<5)break}zs.length=0;return{d:+d.toFixed(1),s:+(n/60).toFixed(1)}`);
    ok(r.d <= 5, `omukade fuera del borde del puente (${x}): vuelve y te alcanza (${r.s} s)`, r);
  }
}

/* 6 · oleadas enteras: nadie se queda colgado */
if (part('oleadas')) {
  const r = await ev(`__heal();zs.length=0;wave=3;waveQueue=14;waveSpawnT=.1;waveBreak=0;yokaiT=spiderT=raidT=1e9;flyW=0;flyLeft=0;const L=CER.L;let w=0,n=0,falls=0;__at(L.start);const res=[];
   for(const s of[L.start,...[1,2,3].map(i=>{const q=L.safe.filter(q=>L.isle(q[0],q[1])===i);const u=q[(q.length*.6)|0];return[u[0],u[2],u[1]]})]){zs.length=0;rags=[];CORPSES.length=0;miniQueue=[];delayedMinis=[];state='play';waveBreak=0;waveQueue=12;waveSpawnT=.1;flyW=0;__at(s);let i=0;for(;i<60*90;i++){P.hp=P.hpMax;P.inv=1;P.dead=false;P.x=s[0];P.z=s[2];P.y=s[1];P.vx=P.vz=P.vy=0;P.fly=P.grap=null;step();if(i%12===0)for(const e of zs)if(e.alive&&!e.inRag&&Math.hypot(e.x-P.x,e.z-P.z)<(e.zt==='yumi'||FLYK[e.kind]?13:3)&&Math.abs(e.y-P.y)<(FLYK[e.kind]?9:2.5))procKill(e,[0,3,0],false,true,1e6);if(waveBreak>0)break}res.push([+(i/60).toFixed(0),zs.filter(e=>e.alive).length]);kgHide();state='play'}return res`);
  ok(r.every((q) => q[0] < 80), 'las oleadas acaban en las cuatro islas (segundos): ' + r.map((q) => q[0]).join(' · '), r);
}

/* 7 · huertos: se rompen al pisarlos y con cualquier golpe tuyo; todos rotos = un cofre de oro, una vez por partida (29 dic 2026) */
if (part('cultivos')) {
  await ev(`__heal();__calm();zs.length=0;CHESTS.length=0;RUN.hu=null;huLoad();window.__hu=()=>{LOOT.length=0;/* un orbe de las oleadas de antes abre las cartas y para el juego */RUN.hu=null;huLoad();PROJ.length=0;parts.length=0};
   window.__crop=k=>CER.L.crops.findIndex((c,i)=>c.k===k&&!HU.dead[i]);window.__by=(i,d)=>{const c=CER.L.crops[i];__at([c.x,groundAt(c.x,c.y+1,c.z-d),c.z-d]);P.yaw=P.heading=0;return c}`);
  let r = await ev(`const L=CER.L;return{n:L.crops.length,left:HU.left,beds:L.beds,kinds:[...new Set(L.crops.map(c=>c.k))].sort().join(),mesh:Object.keys(HU.mesh).length,box:L.crops.every(c=>Math.abs(groundAt(c.x,c.y+.6,c.z)-c.y)<.2)}`);
  ok(r.n > 100 && r.left === r.n && r.beds === 8 && r.mesh === 5 && r.box, `${r.n} plantas de 5 clases en 8 bancales, todas sobre su tierra`, r);
  r = await ev(`__hu();const i=__crop('nabo'),c=__by(i,.9),a=HU.left;__run(3);const b=HU.left;P.x=c.x;P.z=c.z;__run(1);return{antes:a-b,rota:HU.dead[i],hojas:parts.filter(p=>p.k==='l').length,mata:(()=>{const m=new THREE.Matrix4(),e=HU.mesh.nabo;e[0].getMatrixAt(c.m,m);const v=m.elements[5];e[1].getMatrixAt(c.m,m);return[v,m.elements[5]]})()}`);
  ok(r.antes === 0 && r.rota === 1 && r.hojas >= 3 && r.mata[0] === 0 && r.mata[1] > 0.3, 'al pisarla se rompe, saltan hojas y queda la planta rota', r);
  r = await ev(`__hu();const i=__crop('maiz'),c=CER.L.crops[i],a=HU.left;__at([c.x,c.y+2.4,c.z]);P.onGround=false;P.jumping=true;P.vy=0;huStep();return a-HU.left`);
  ok(r === 0, 'pasar por encima saltando no rompe nada', r);
  r = await ev(`const o={};for(const w of['quieto','katana','maza','naginata','tekko','odachi','kama']){__hu();RUN.wpn=[genWeapon(w==='quieto'?'katana':w,0),genWeapon('yumi')];wIdx=0;refreshSM();const i=__crop('col'),c=__by(i,1.15);const a=HU.left;zs.length=0;if(w!=='quieto')startAttack({x:0,z:0,m:0});const x=P.x,z=P.z;for(let k=0;k<45;k++){__calm();P.hp=P.hpMax;step();P.x=x;P.z=z}o[w]=a-HU.left}return o`);
  ok(r.quieto === 0, 'quieto al lado, sin golpear, no se rompe ninguna', r); delete r.quieto;
  ok(Object.values(r).every((n) => n >= 1), 'un golpe con cada arma de filo o de peso rompe las de delante: ' + Object.entries(r).map((e) => e.join(' ')).join(' · '), r);
  r = await ev(`const o={};for(const w of['yumi','shuriken','tanegashima']){__hu();RUN.wpn=[genWeapon(w,0),genWeapon('katana')];wIdx=0;refreshSM();const c=__by(__crop('maiz'),1.6),a=HU.left;PROJ.length=0;addProj({k:w==='tanegashima'?'bullet':w==='yumi'?'arrow':'shuriken',x:c.x,y:c.y+.9,z:c.z-1.4,vx:0,vy:0,vz:20,life:.4,dmg:1,hit:new Set()});for(let k=0;k<12;k++){__calm();step()}o[w]=a-HU.left}PROJ.length=0;return o`);
  ok(Object.values(r).every((n) => n >= 1), 'los disparos también: ' + Object.entries(r).map((e) => e.join(' ')).join(' · '), r);
  r = await ev(`__hu();const c=CER.L.crops[__crop('calabaza')],a=HU.left;__at(CER.L.start);kgAoe([c.x,c.y,c.z],1.6,1);const b=HU.left;slam([c.x+2,c.y,c.z],1,true);return[a-b,b-HU.left]`);
  ok(r[0] >= 2 && r[1] >= 1, 'un estallido y un golpe al suelo se llevan varias', r);
  r = await ev(`__hu();const c=CER.L.crops[__crop('col')];__at(CER.L.start);zs.length=0;addZombie(c.x,c.z,c.y,false);const e=zs[0];e.spawnT=0;const a=HU.left;for(let k=0;k<90;k++){__calm();P.hp=P.hpMax;P.inv=1;e.x=c.x+Math.sin(k*.2);e.z=c.z;step()}zs.length=0;return state==='play'?a-HU.left:state`);
  ok(r === 0, 'los enemigos no las rompen', r);
  r = await ev(`__hu();CHESTS.length=0;RUN.kg.chQ=[];const q=CER.L.safe.find(s=>CER.L.isle(s[0],s[1])===CER.L.isle(CER.L.crops[0].x,CER.L.crops[0].z));__at([q[0],q[2],q[1]]);const n=CER.L.crops.length;for(let i=0;i<n-1;i++)huBreak(i,0,0);__run(3);const antes=CHESTS.length,brillo=(()=>{let g=0;for(let k=0;k<30;k++){__run(1);g=Math.max(g,parts.filter(p=>p.k==='g').length)}return g})();huBreak(n-1,0,0);__run(3);const c=CHESTS[0];const o={antes,brillo,n:CHESTS.length,oro:!!(c&&c.gold),tierra:!!c&&__ok(c.x,c.y,c.z,.3),cerca:c&&Math.hypot(c.x-P.x,c.z-P.z),fps:parts.filter(p=>p.k==='l').length};
   saveRun();const G=JSON.parse(JSON.stringify(RUN));o.b=G.hu.b;o.c=G.hu.c;const viejo=RUN;RUN=G;huLoad();o.left=HU.left;CHESTS.length=0;__run(40);o.otra=RUN.kg.chQ.length-1;/* el que no has abierto se guarda y vuelve a salir: se cuentan los ganados */RUN=viejo;huLoad();return o`);
  ok(r.antes === 0 && r.n === 1 && r.oro && r.tierra && r.cerca < 6, 'al romper la última sale un cofre de oro junto a ti, en tierra firme', r);
  ok(r.brillo > 0, 'cuando quedan pocas, las que faltan brillan', r);
  ok(r.c === 1 && r.left === 0 && r.otra === 0, 'se guarda con la partida y no da otro cofre', r);
  r = await ev(`__hu();const h=huHex();HU.dead[0]=HU.dead[5]=HU.dead[134]=1;const x=huHex();HU.dead.fill(0);huLoad();huNet({t:'hu',b:x});const a=[HU.dead[0],HU.dead[5],HU.dead[134],CER.L.crops.length-HU.left];huNet({t:'hu',b:'zz<'});huNet({t:'hu'});huNet({t:'hu',b:'f'.repeat(200)});return{h,a,fin:CER.L.crops.length-HU.left,sgm:SGM.has('hu')}`);
  ok(r.a.join() === '1,1,1,3' && r.fin === 3 && r.sgm && /^0+$/.test(r.h), 'entre amigos, lo que rompe uno se rompe a todos, y un mensaje raro no hace nada', r);
  r = await ev(`__hu();const m=MAP;RUN.hu=null;for(let i=0;i<9;i++)huBreak(i,0,0);__run(2);const b=RUN.hu&&RUN.hu.n;const w=CER.L.wheels.map(w=>[w.y-1.27-(w.y-.8),w.d]);return{b,w}`);
  ok(r.w.length === 2 && r.w.every((q) => q[0] < 0), 'las dos ruedas de molino meten las palas en el agua', r);
  r = await ev(`const viejo=RUN;startDojo();closeDojo();setMap(1);__at(CER.L.start);for(let k=0;k<3;k++)step();const n=HU.left;for(let i=0;i<CER.L.crops.length;i++)huBreak(i,0,0);for(let k=0;k<4;k++)step();const c=CHESTS[0],o={n,cofre:CHESTS.length,oro:!!(c&&c.gold),dojo:!!TRAIN};if(c){__at([c.x,c.y,c.z]);for(let k=0;k<4&&CHESTS.length;k++)step()}o.quedan=CHESTS.length;o.estado=state;kgHide();state='play';RUN.hu=null;HU.run=null;step();o.replantado=HU.left;return o`);
  ok(r.dojo && r.n > 100 && r.cofre === 1 && r.oro && r.quedan === 0 && r.estado === 'forge' && r.replantado === r.n, 'en el dojo también sale el cofre, se abre y se puede replantar', r);
}

/* 8 · luz: siempre atardece aquí y en los demás mapas la luz sigue neutra */
if (part('luz')) {
  const r = await ev(`const q=()=>({lo:INKS.u.lo.value.toArray(),hi:INKS.u.hi.value.toArray(),nb:sun.shadow.normalBias});const a=q();placeCamera();const h=Math.asin((sun.position.y-sun.target.position.y)/sun.position.distanceTo(sun.target.position))*57.3;setMap(0);const b=q();setMap(1);const c=q();return{a,b,c,h}`);
  ok(r.a.hi[0] > r.a.hi[2] + 0.2 && r.a.lo[2] > r.a.lo[0] + 0.1 && r.h > 20 && r.h < 38, `atardecer: sol a ${r.h.toFixed(0)}°, luz dorada y sombra lila`, r);
  ok(r.b.hi.join() === '1,1,1' && r.b.lo.join() === '1,1,1' && r.b.nb === 0 && r.c.hi.join() === r.a.hi.join(), 'la ciudad conserva su luz de siempre', r);
}

if (SHOTS) {
  fs.mkdirSync(SHOTS, { recursive: true });
  await ev(`__heal();__calm();zs.length=0;RUN.kg.hok=null;LOOT.length=0;for(const e of document.querySelectorAll('.fjp,#fjPick,#lgT'))e.style.display='none'`);
  for (const [w, h] of [[412, 915], [1280, 720]]) {
    await p.setViewportSize({ width: w, height: h });
    for (const [n, x, y, z] of [['aldea', 9.4, 10, -13.6], ['lago', 24, 12, -9], ['pagoda', 4.6, 13, 17], ['salones', 0, 17, 27], ['huertos', -22, 12, 13], ['arbol', -20, 10, -24], ['balcon', -34, 16, -20], ['alto', -20, 22, -11], ['barco', -7, 9.7, -31.4]]) {
      await ev(`__heal();__calm();P.inv=1e9;const y=groundAt(${x},${y}+.8,${z});__at([${x},y,${z}]);camTX=P.x;camTY=P.y+1.5;camTZ=P.z;camYaw=0;zs.length=0;for(let i=0;i<5;i++){const q=cerSpot(3,7,.3);if(q&&Math.abs(q[2]-y)<1){addZombie(q[0],q[2],q[1],false);const e=zs[zs.length-1];e.spawnT=0;e.speed=0}}`);
      await p.waitForTimeout(900); await p.screenshot({ path: path.join(SHOTS, `cer-${n}-${w}x${h}.png`) });
    }
  }
}

if (FPS) {
  const cdp = await p.context().newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const meas = async (m, at) => {
    await ev(`__heal();setMap(${m});zs.length=0;wave=6;__calm();${at ? `__at([${at}])` : 'mapStart()'};P.inv=1e9;for(let i=0;i<60;i++){const a=i*2.4,d=3+i*.15,q=ykSpot(...mapPull(P.x+Math.sin(a)*d,P.z+Math.cos(a)*d,1),.3);addZombie(q[0],q[2],q[1],false)}for(const e of zs){e.spawnT=0;e.speed=0;e.lunger=false}`);
    await p.waitForTimeout(3000);
    return p.evaluate(() => new Promise((res) => { const R = window.__e('renderer'); R.info.autoReset = false; R.info.reset(); let n = 0, c = 0, t = 0; const t0 = performance.now(); const f = () => { n++; c += R.info.render.calls; t += R.info.render.triangles; R.info.reset(); window.__e('P.hp=P.hpMax'); if (performance.now() - t0 < 5000) requestAnimationFrame(f); else { R.info.autoReset = true; res({ fps: +(n / 5).toFixed(1), calls: Math.round(c / n), tris: Math.round(t / n), q: window.__e('quality') }); } }; requestAnimationFrame(f); }));
  };
  console.log('FPS ciudad ', JSON.stringify(await meas(0)));
  console.log('FPS aldea  ', JSON.stringify(await meas(1)));
  console.log('FPS árbol  ', JSON.stringify(await meas(1, '-20,10,-24')));
  console.log('FPS huertos', JSON.stringify(await meas(1, '-26.5,12,10.5')));
}

const errs = await ev(`return window.__errs||null`);
ok(!errs || !errs.n, 'sin errores en el bucle del juego', errs);
await b.close(); srv.close();
console.log(bad ? `\n${bad} fallo(s)` : '\nTodo bien');
process.exit(bad ? 1 : 0);
