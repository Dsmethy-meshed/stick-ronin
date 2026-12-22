/* Campaña 2, c2-9: el Eclipse del santuario roto (mapa 4), su clima y el jefe Yamata-no-Orochi en el juego real (Chrome). node tests/e2e/verify-eclipse.mjs
   SHOTS=carpeta guarda capturas 412×915 y 1280×720 con tinta y sin ella; FPS=1 mide fps y llamadas de dibujo frente a la ciudad. */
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
p.on('pageerror', (e) => ok(false, 'error de página: ' + e.message));
await p.addInitScript(() => { localStorage.setItem('stickronin_name', 'Prueba'); localStorage.setItem('stickronin_fjtip', '1'); });
await p.goto(`http://127.0.0.1:${srv.address().port}/index.html`);
await p.waitForFunction(() => window.__e, null, { timeout: 30000 });
const ev = (s) => p.evaluate((s) => window.__e(`(()=>{${s}})()`), s);
await p.waitForTimeout(2500);
await ev(`startGame()`); await p.waitForTimeout(400);
await ev(`kgHide();RUN.kg=RUN.kg||{};refreshSM();state='play';wave=1;
 window.__run=n=>{for(let i=0;i<n;i++){P.hp=P.hpMax;P.inv=1;step()}};
 /* suelo válido: dentro del borde, de pie sobre algo y sin estar dentro de una caja ni de la escoria */
 window.__ok=(x,y,z,r)=>{r=r||.3;const g=groundAt(x,y+.3,z);return mapIn(x,z,.2)&&Math.abs(g-y)<.16&&!boxAt(x-r,y+.06,z-r,x+r,y+1.6,z+r)&&y>-.05&&!0};
 window.__at=q=>{P.x=q[0];P.z=q[1];P.y=groundAt(q[0],1,q[1]);P.vx=P.vy=P.vz=0;P.fly=null;P.grap=null;P.onGround=true};
 window.__calm=()=>{waveQueue=0;waveSpawnT=1e9;yokaiT=spiderT=raidT=1e9;oniLeft=0;EV.last=time;waveBreak=0};
 window.__heal=()=>{P.dead=false;if(state==='dead')state='play';P.hp=P.hpMax;P.psT=0;P.psFx=0;EZ.length=0};
 window.__dummy=()=>{const q=ykSpot(0,-15,.4);addZombie(q[0],q[2],q[1],false);const z=zs[zs.length-1];z.spawnT=0;z.speed=0;z.hp=1e9;z.shp=99;waveBreak=0};
 setMap(4);P.x=0;P.y=0;P.z=-2;kgWaveStart();`);
await p.waitForFunction(() => window.__e('ECL.ready'), null, { timeout: 30000 }).catch(() => {});

/* 1 · carga */
let r = await ev(`return{map:MAP,ready:ECL.ready,inst:ECL.inst.length,boxes:BOXES.length,vis:ECLIPSE.visible,start:__ok(0,groundAt(0,1,-2),-2),safe:ECL.L.safe.length,bound:BOUND,mh:MH().hp,sky:!!ECL.sky}`);
ok(r.map === 4 && r.ready && r.inst > 10 && r.vis && r.start && r.safe > 100 && r.bound === 32 && r.mh > 2.0 && r.sky, 'el eclipse carga: piezas, cajas, salida válida, cielo y dificultad propia', r);
await ev(`__run(120)`);
if (SHOTS) {
  fs.mkdirSync(SHOTS, { recursive: true });
  const shot = async (n, js, w = 900) => { await ev(js); await p.waitForTimeout(w); await p.screenshot({ path: path.join(SHOTS, n) }); };
  await ev(`kgHide();setMap(4);zs.length=0;for(const c of CHESTS)scene.remove(c.g);CHESTS.length=0;RUN.kg.chQ=[];for(const m of MENAS)if(m.g)scene.remove(m.g);MENAS.length=0;LOOT.length=0;RUN.kg.hok=null;fjNear(null);
    state='play';wave=3;waveQueue=0;waveSpawnT=1e9;yokaiT=spiderT=raidT=1e9;KGFX.ink=true;inkApply();
    window.__top=(x,z,y)=>{P.x=x;P.z=z;P.y=y;P.vx=P.vy=P.vz=0};
    for(let i=0;i<6;i++){const q=ykSpot(rand(-6,6),rand(-4,8),.3);addZombie(q[0],q[2],q[1],false)}for(const e of zs){e.speed=0;e.spawnT=0}`);
  await p.waitForTimeout(600);
  await ev(`document.querySelectorAll('.fjp,#fjPick,#lgT').forEach(d=>d.style.display='none')`);
  const pre = process.env.PRE || '';
  for (const [w, h] of [[412, 915], [1280, 720]]) {
    await p.setViewportSize({ width: w, height: h });
    const s = `${w}x${h}`;
    for (const ink of [1, 0]) {
      const k = ink ? 'tinta' : 'color';
      await ev(`KGFX.ink=${!!ink};inkApply();wave=3`);
      await shot(`${pre}centro-${k}-${s}.png`, `__at([0,-2])`);
      await shot(`${pre}norte-${k}-${s}.png`, `__at([0,8])`);
      await shot(`${pre}pabellon-${k}-${s}.png`, `__top(0,18,2.4)`);
      await shot(`${pre}este-${k}-${s}.png`, `__at([14,-3])`);
      await shot(`${pre}sur-${k}-${s}.png`, `__at([0,-14])`);
    }
  }
  await ev(`KGFX.ink=true;inkApply();wave=1`);
  await p.setViewportSize({ width: 412, height: 915 });
}

if (SHOTS) {
  /* clima y jefe: capturas con la cámara del juego */
  const shot = async (n, w = 900) => { await p.waitForTimeout(w); await p.screenshot({ path: path.join(SHOTS, n) }); };
  await ev(`__heal();setMap(4);zs.length=0;ORD.length=0;state='play';__calm();wave=3;KGFX.ink=true;inkApply();for(const e of document.querySelectorAll('.fjp,#fjPick,#lgT'))e.style.display='none';__dummy()`);
  for (const [w, h] of [[412, 915], [1280, 720]]) {
    await p.setViewportSize({ width: w, height: h });
    const s = `${w}x${h}`;
    await ev(`__heal();__at([0,-3]);eclWeather('storm');ECL.w.cd=0;for(let i=0;i<50;i++){P.inv=1;P.hp=P.hpMax;step()}`); await shot(`clima-tormenta-${s}.png`, 100);
    await ev(`eclWeather('ice');for(let i=0;i<240;i++){P.inv=1;P.hp=P.hpMax;step()}`); await shot(`clima-ventisca-${s}.png`);
    await ev(`eclWeather('petal');ECL.w.cd=0;for(let i=0;i<70;i++){P.inv=1;P.hp=P.hpMax;step()}`); await shot(`clima-petalos-${s}.png`, 100);
    await ev(`eclWeather(null);ECL.ice=0;zs.length=0;ORD.length=0;wave=25;__dummy();spawnYokai('orochi',0);const B=zs.find(z=>z.kind==='orochi');B.gCd=1e9;__at([B.x,B.z-9]);for(let i=0;i<120;i++){P.inv=1;P.hp=P.hpMax;P.x=B.x;P.z=B.z-9;step()}`); await shot(`orochi-reposo-${s}.png`);
    await ev(`const B=zs.find(z=>z.kind==='orochi');B.gCd=0;for(let i=0;i<50;i++){P.inv=1;P.hp=P.hpMax;P.x=B.x;P.z=B.z-6;step()}`); await shot(`orochi-aviso-${s}.png`, 50);
    await ev(`const B=zs.find(z=>z.kind==='orochi');B.gCd=1e9;for(let i=0;i<90;i++){P.inv=1;P.hp=P.hpMax;P.x=B.x;P.z=B.z-6;step()}oroSever(B,B.hd[1]);oroSever(B,B.hd[5]);for(let i=0;i<40;i++){P.inv=1;P.hp=P.hpMax;P.x=B.x;P.z=B.z-6;step()}`); await shot(`orochi-cortadas-${s}.png`, 50);
    await ev(`const B=zs.find(z=>z.kind==='orochi');B.gCd=0;for(let i=0;i<70;i++){P.inv=1;P.hp=P.hpMax;P.x=B.x;P.z=B.z-12.5;step()}`); await shot(`orochi-lejos-${s}.png`, 50);
    await ev(`zs.length=0;ORD.length=0;`);
  }
  await p.setViewportSize({ width: 412, height: 915 });
  await ev(`eclWeather(null);ECL.ice=0;ECL.wv=-1;zs.length=0;ORD.length=0;wave=1;PERIL.length=0;ORO.shots=[];FIRP.length=0;ICEP.length=0;__heal();state='play'`);
}

if (process.env.FPS) {
  /* fps y llamadas de dibujo con los mismos enemigos en la ciudad y en el eclipse (CPU ×4, 412×915) */
  const cdp = await p.context().newCDPSession(p);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const meas = async (m, boss) => {
    await ev(`__heal();kgHide();setMap(${m});zs.length=0;ORD.length=0;state='play';wave=6;__calm();__at(${m} ? [0,-3] : [0,-2]);P.inv=1e9;
      for(let i=0;i<60;i++){const a=i*2.4,d=3+i*.15,[x,z]=mapPull(P.x+Math.sin(a)*d,P.z+Math.cos(a)*d,1);const q=ykSpot(x,z,.3);addZombie(q[0],q[2],q[1],false)}for(const e of zs){e.spawnT=0;e.speed=0}${boss ? `;spawnYokai('orochi',0)` : ''}`);
    await p.waitForTimeout(2500);
    return ev(`renderer.info.autoReset=false;renderer.info.reset();return new Promise(res=>{let n=0,c=0,t=0;const t0=performance.now();const f=()=>{n++;c+=renderer.info.render.calls;t+=renderer.info.render.triangles;renderer.info.reset();P.hp=P.hpMax;if(performance.now()-t0<5000)requestAnimationFrame(f);else {renderer.info.autoReset=true;res({fps:+(n/5).toFixed(1),calls:Math.round(c/n),tris:Math.round(t/n),q:quality,zs:zs.length})}};requestAnimationFrame(f)})`);
  };
  const city = await meas(0), ecl = await meas(4); await meas(4, true); const boss = await meas(4, true);
  console.log('FPS ciudad', JSON.stringify(city)); console.log('FPS eclipse', JSON.stringify(ecl)); console.log('FPS eclipse+Orochi', JSON.stringify(boss));
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  await ev(`P.inv=0;eclReset();zs.length=0;ORD.length=0;wave=1;__heal()`);
}

/* 2 · clima: se elige por oleada (5 tormenta, 10 ventisca, 15 pétalos, 20 tormenta), sin pantallas que bloqueen */
r = await ev(`const o=[];for(const w of[4,5,10,15,20,25]){ECL.w=null;ECL.wv=-1;wave=w;eclStep();o.push(ECL.w?ECL.w.k:'-')}ECL.w=null;wave=3;return o.join()`);
ok(r === '-,storm,ice,petal,storm,ice', 'las oleadas 5, 10, 15, 20 y 25 traen su clima y las demás no', r);
/* tormenta: círculo rojo 危 que se llena, cae el rayo, daña al rōnin y a los enemigos del círculo */
r = await ev(`__heal();zs.length=0;__calm();__dummy();__at([0,-4]);state='play';eclWeather('storm');const w=ECL.w;w.cd=0;P.hp=P.hpMax;
 let m=null,per=0;for(let i=0;i<30&&!m;i++){P.inv=1;step();m=w.m[0]}
 per=PERIL.filter(q=>q.S.kind==='ecl').length;const dur=m.dur;
 addZombie(m.x+.5,m.y,m.z,false);const z=zs[zs.length-1];z.spawnT=0;z.speed=0;z.hp=.3;z.shp=0;z.yr=0;z.champ=0;
 __at([m.x,m.z]);P.y=m.y;w.cd=99;let hurt=false;const hp0=P.hp;for(let i=0;i<Math.ceil(dur*60)+20;i++){P.inv=0;P.dashT=0;P.vx=P.vz=0;step();if(P.hp<hp0){hurt=true;break}}
 return{found:!!m,per,dur:+dur.toFixed(2),hurt,dmg:hp0-P.hp,zDead:!z.alive}`);
ok(r.found && r.per >= 1 && r.dur > .8, 'la tormenta marca un círculo con aviso 危 antes del rayo', r);
ok(r.hurt && r.dmg >= 10 && r.zDead, 'el rayo daña al rōnin que no se aparta y mata al enemigo del círculo', r);
r = await ev(`__heal();zs.length=0;__calm();__dummy();state='play';eclWeather('storm');const w=ECL.w;w.cd=0;P.hp=P.hpMax;__at([0,-4]);let m=null;for(let i=0;i<30&&!m;i++){P.inv=1;step();m=w.m[0]}
 __at([m.x+8,m.z]);if(!mapIn(P.x,P.z,1))__at([m.x-8,m.z]);w.cd=99;const hp0=P.hp;for(let i=0;i<Math.ceil(m.dur*60)+20;i++){P.inv=0;P.dashT=0;step()}return{safe:P.hp===hp0}`);
ok(r.safe, 'apartándose del círculo no pasa nada', r);
r = await ev(`__heal();zs.length=0;__calm();__dummy();ECL.w=null;state='play';eclWeather('storm');const w=ECL.w;w.cd=0;__at([0,-4]);let m=null;for(let i=0;i<30&&!m;i++){P.inv=1;step();m=w.m[0]}__at([m.x,m.z]);P.y=m.y;w.cd=99;P.hp=P.hpMax;
 const k=Math.ceil(m.dur*60)-6;for(let i=0;i<k;i++){P.inv=0;P.dashT=0;P.vx=P.vz=0;step()}P.dashT=.4;const hp0=P.hp;for(let i=0;i<14;i++){P.inv=0;P.dashT=.4;P.vx=P.vz=0;step()}return{hp:P.hp===hp0}`);
ok(r.hp, 'el dash en el momento del rayo lo esquiva', r);
/* ventisca: el suelo resbala (frena menos) y los enemigos van más lentos */
r = await ev(`__heal();zs.length=0;state='play';__calm();__dummy();ECL.w=null;ECL.ice=0;__at([0,-4]);
 const stop=()=>{P.dashT=0;P.atk=null;P.speed=7;P.heading=0;P.vx=0;P.vz=7;P.onGround=true;for(let i=0;i<12;i++){P.hp=P.hpMax;P.inv=1;input.x=input.y=0;step()}return P.speed};
 stop();const dry=stop();eclWeather('ice');for(let i=0;i<260;i++){P.inv=1;step()}const ice=ECL.ice,f=eclIce();__at([0,-4]);const wet=stop();
 addZombie(4,0,4,false);const z=zs[zs.length-1];z.spawnT=0;z.speed=3;const sl=eclSlow(z);ECL.w=null;for(let i=0;i<400;i++)step();
 return{dry:+dry.toFixed(2),wet:+wet.toFixed(2),ice:+ice.toFixed(2),f:+f.toFixed(2),sl:+sl.toFixed(2),back:+ECL.ice.toFixed(2)}`);
ok(r.ice > .95 && r.f < .4 && r.sl < .8 && r.wet > r.dry + 1.5 && r.back < .05, 'la ventisca congela el suelo: resbalas, los enemigos van más lentos y se acaba con el clima', r);
/* pétalos: marcas que estallan */
r = await ev(`__heal();zs.length=0;state='play';__calm();__dummy();ECL.w=null;eclWeather('petal');const w=ECL.w;w.cd=0;__at([0,-4]);P.hp=P.hpMax;let m=null;for(let i=0;i<30&&!m;i++){P.inv=1;step();m=w.m[0]}
 addZombie(m.x+.4,m.y,m.z,false);const z=zs[zs.length-1];z.spawnT=0;z.speed=0;z.hp=.3;z.shp=0;z.yr=0;z.champ=0;__at([m.x,m.z]);P.y=m.y;w.cd=99;const hp0=P.hp;let hurt=false;
 for(let i=0;i<Math.ceil(m.dur*60)+20;i++){P.inv=0;P.dashT=0;P.vx=P.vz=0;step();if(P.hp<hp0)hurt=true}return{n:!!m,hurt,zDead:!z.alive,dur:+m.dur.toFixed(2)}`);
ok(r.n && r.hurt && r.zDead && r.dur > 1, 'las marcas de pétalos avisan y estallan: dañan al rōnin y a los enemigos', r);
await ev(`eclWeather(null);ECL.ice=0`);

/* 3 · Yamata-no-Orochi */
r = await ev(`__heal();zs.length=0;state='play';__calm();wave=25;eclReset();ECL.wv=25;__at([0,-8]);spawnYokai('orochi',0);const B=zs.find(z=>z.kind==='orochi');__run(2);
 return{ok:!!B,boss:isBoss(B),heads:B.hd.length,prox:zs.filter(z=>z.kind==='orohead'&&z.alive).length,hp:B.maxHp,hh:B.hd[0].max,rel:+(B.hd[0].max/B.maxHp).toFixed(3),inside:mapIn(B.x,B.z,.2),links:SRWorm.hydraLinks(B.hydra,0).length,el:B.hd.map(h=>h.el[0]).join('')}`);
ok(r.ok && r.boss && r.heads === 8 && r.prox === 8 && r.inside && r.links === 9, 'Orochi aparece como jefe con 8 cabezas objetivo y 9 eslabones por cuello', r);
ok(r.rel > .06 && r.rel < .09 && /f/.test(r.el) && /p/.test(r.el) && /i/.test(r.el), 'cada cabeza tiene su vida y su elemento (fuego, veneno, hielo)', r);
r = await ev(`__heal();const B=zs.find(z=>z.kind==='orochi');B.spawnT=0;let seen={},per=0,spit={},hits=0;__at([B.x,B.z-6.5]);
 for(let i=0;i<900;i++){P.hp=P.hpMax;P.inv=1;P.x=B.x;P.z=B.z-7;P.y=B.y;step();for(const h of B.hd){seen[h.st]=1;if(h.st==='spitW')spit[h.el]=1}if(PERIL.some(q=>q.k==='line'&&q.S.kind==='orohead'))per|=1;if(PERIL.some(q=>q.k==='circle'&&q.S.kind==='orohead'))per|=2}
 return{seen:Object.keys(seen),per,spit:Object.keys(spit)}`);
ok(r.seen.includes('tell') && r.seen.includes('bite') && r.seen.includes('rec') && (r.per & 1), 'las cabezas muerden con aviso 危 en línea y quedan en el suelo', r);
ok(r.seen.includes('spitW') && r.seen.includes('spit') && (r.per & 2), 'las cabezas escupen con aviso 危 en círculo', r);
/* mordisco: daña al rōnin que está en la línea; el dash lo esquiva */
r = await ev(`__heal();const B=zs.find(z=>z.kind==='orochi');for(const h of B.hd){h.st='idle';h.H.st='idle';h.cd=1e9}B.gCd=1e9;PERIL.length=0;const h=B.hd.find(h=>!h.dead);const an=SRWorm.hydraAnchor(B.hydra,h.i);
 __at([an.p[0]+an.out[0]*4.2,an.p[2]+an.out[2]*4.2]);P.y=groundAt(P.x,2,P.z);const run=dash=>{h.st='idle';h.H.st='idle';P.hp=P.hpMax;oroAttack(B,h,false);const hp0=P.hp;for(let i=0;i<120;i++){P.inv=0;P.dashT=dash&&i>40&&i<75?.4:0;P.vx=P.vz=0;step();__at([an.p[0]+an.out[0]*4.2,an.p[2]+an.out[2]*4.2])}return hp0-P.hp};
 const a=run(false),d=run(true);return{a,d}`);
ok(r.a >= 20 && r.d === 0, 'el mordisco quita ~26 al que está en la línea y el dash lo esquiva', r);
/* cabezas: vida propia, corte, bonus a la vida del jefe, cuerpo casi inmune */
r = await ev(`__heal();const B=zs.find(z=>z.kind==='orochi');for(const h of B.hd){h.st='idle';h.H.st='idle';h.cd=1e9}B.gCd=1e9;B.hurtT=0;B.po=0;B.poT=0;const H=B.hd[3].H,h=B.hd[3];
 const hit=(t,d)=>{t.hurtT=0;B.hurtT=0;const b=B.hp;yokaiHit(t,{proc:true,vel:[0,1,0]},d);return b-B.hp};
 B.yr=0;const body=hit(B,10),head=hit(H,10);const hp0=h.hp,b0=B.hp;
 let n=0;while(!h.dead&&n<500){H.hurtT=0;B.hurtT=0;B.po=0;yokaiHit(H,{proc:true,vel:[0,1,0]},10);n++}
 return{body:+body.toFixed(2),head:+head.toFixed(2),ratio:+(head/Math.max(body,1e-6)).toFixed(2),dead:h.dead,hpDrop:+((b0-B.hp)/B.maxHp).toFixed(3),proxy:H.alive,cut:B.hydra.heads[3].cut,alive:SRWorm.hydraAlive(B.hydra),n}`);
ok(r.ratio > 3 && r.ratio < 5.5, 'el cuerpo recibe ~×0,25 y la cabeza ×1', r);
ok(r.dead && !r.proxy && r.cut === 2 && r.alive === 7, 'al caer la vida de la cabeza se corta: cuello en muñón y deja de ser objetivo', r);
ok(r.hpDrop >= .07, 'cortar una cabeza baja la vida del jefe de golpe (más allá de los golpes)', r);
/* postura rota: aturdido, cuellos caen, recibe ×1; 忍殺 corta dos cabezas */
r = await ev(`__heal();const B=zs.find(z=>z.kind==='orochi');B.gCd=1e9;__run(3);B.hurtT=0;const al0=SRWorm.hydraAlive(B.hydra);bpoBreak(B);const t=B.poT>time;for(let i=0;i<150;i++){P.inv=1;step()}
 const lowest=Math.max(...B.hd.filter(h=>!h.dead).map(h=>B.hydra.heads[h.i].tip[1]));const stH=B.hd.every(h=>h.dead||h.st==='idle');
 const bb=B.hp;B.hurtT=0;yokaiHit(B,{proc:true,vel:[0,1,0]},10);const bodyBroken=bb-B.hp;
 B.hurtT=0;B.hp=B.maxHp;B.poT=time+3;const cut0=B.cut;bpoExec(B);return{t,lowest:+lowest.toFixed(2),stH,bodyBroken:+bodyBroken.toFixed(2),cut:B.cut-cut0,alive:SRWorm.hydraAlive(B.hydra),al0}`);
ok(r.t && r.lowest < 1.6 && r.stH, 'postura rota: aturdido, sin ataques y los cuellos caen', r);
ok(r.bodyBroken > 8 && r.cut === 2 && r.alive === r.al0 - 2, '忍殺 corta dos cabezas y el cuerpo roto recibe ×1', r);
/* escupitajos con el elemento de cada cabeza */
r = await ev(`__heal();const B=zs.find(z=>z.kind==='orochi');B.poT=0;B.po=0;B.gCd=1e9;FIRP.length=0;EZ.length=0;ICEP.length=0;const o={};
 for(const h of B.hd.filter(q=>!q.dead)){if(o[h.el])continue;o[h.el]=1;h.st='idle';h.H.st='idle';__at([B.x,B.z-6]);oroAttack(B,h,true);for(let i=0;i<100;i++){P.inv=1;step()}}
 return{fire:FIRP.length,poison:EZ.length,ice:ICEP.length,el:Object.keys(o).join(),al:B.alive,poT:B.poT-time,st:B.hd.map(h=>h.st).join(),sh:(ORO.shots||[]).length,wave,mp:MAP,state,tm:time}`);
ok(r.fire > 0 && r.poison > 0 && r.ice > 0, 'fuego deja charco, veneno deja charco tóxico y hielo una zona que frena', r);
r = await ev(`__heal();const F=ICEP[0];P.x=F.x;P.z=F.z;P.y=F.y;P.dashT=0;P.pvSlowT=0;oroStep();const k=P.pvSlowT>0&&P.pvSlowK<1;P.x=F.x+30;P.pvSlowT=0;oroStep();return{k,out:P.pvSlowT===0}`);
ok(r.k && r.out, 'la zona de hielo frena solo a quien está dentro', r);
/* muerte: se corta la última cabeza o vida 0; sin ragdoll; la oleada puede acabar */
r = await ev(`__heal();zs.length=0;PERIL.length=0;wave=25;spBoss();const B=zs.find(z=>z.kind==='orochi');const rg=rags.length;let n=0;for(const h of B.hd){if(!B.alive)break;oroSever(B,h);n++}
 __run(2);const dead=!B.alive,ord=ORD.length,noRag=rags.length===rg,kn=zs.filter(z=>z.kind==='orohead'&&z.alive).length;__run(60*5);const gone=ORD.length===0;
 const alive=zs.filter(z=>z.alive&&!z.spider).length;return{boss:!!B,dead,ord,noRag,gone,kn,n,alive}`);
ok(r.boss && r.dead && r.ord === 1 && r.noRag && r.kn === 0 && r.gone, 'al cortar la última cabeza muere sin ragdoll, se deshace y las cabezas dejan de ser objetivo', r);
r = await ev(`__heal();zs.length=0;wave=25;spBoss();const B=zs.find(z=>z.kind==='orochi');B.hp=1;B.yr=0;B.hurtT=0;kgDeal(B,1e6,{vel:[0,3,0]});__run(2);const d1=!B.alive;zs.length=0;ORD.length=0;
 wave=20;spBoss();const k=zs.filter(z=>z.alive&&isBoss(z)).map(z=>z.kind).sort().join();zs.length=0;return{d1,k}`);
ok(r.d1 && !/orochi/.test(r.k) && /ooni/.test(r.k), 'vida 0 también lo mata; en la oleada 20 siguen los jefes de siempre', r);

/* 4 · desbloqueo (bosque + puerto + fragua), ciclo de cinco mapas y dojo */
r = await ev(`clearSave();META.f20=1;META.pt20=1;META.fr20=0;META.p20=1;const a=mapOK(4);setMap(3);wave=20;zs.length=0;state='play';mtWave();const b=!!META.fr20,c=mapOK(4);const s=JSON.parse(localStorage.getItem(MT.key));
 META.f20=0;META.fr20=1;const d=mapOK(4);META.f20=1;META.pt20=0;const e=mapOK(4);META.pt20=1;return{a,b,c,s:s.fr20,d,e,h:ECLH.hp,fh:FRAH.hp}`);
ok(r.a === false && r.b === true && r.c === true && r.s === 1 && r.d === false && r.e === false, 'el eclipse pide el bosque, el puerto y la fragua; superar la 20 en la fragua guarda fr20', r);
ok(r.h > r.fh, 'dificultad ECLH por encima de FRAH', r);
r = await ev(`const o=JSON.parse(localStorage.getItem(MT.key));delete o.fr20;localStorage.setItem(MT.key,JSON.stringify(o));return 1`);
await p.reload(); await p.waitForFunction(() => window.__e, null, { timeout: 30000 }); await p.waitForTimeout(1500);
r = await ev(`return{fr:!!META.fr20,ok4:mapOK(4)}`);
ok(!r.fr && !r.ok4, 'las partidas antiguas no traen el eclipse abierto', r);
await ev(`META.f20=1;META.p20=1;META.pt20=1;META.fr20=1;mtSave();startGame()`); await p.waitForTimeout(500);
r = await ev(`kgHide();state='play';const o=[];KARM.map=0;for(let i=0;i<6;i++){KGH.mapT&&KGH.mapT();o.push(KARM.map|0)}return o.join(',')`);
ok(r === '1,2,3,4,0,1', 'el botón de mapa de la armería recorre los cinco', r);
r = await ev(`kgHide();startDojo();setMap(0);openDojo();const m=[];const btn=d=>({target:{closest:()=>({dataset:{d}})}});for(let i=0;i<5;i++){dojoAct(btn('map'));m.push(MAP)}return m.join()`);
ok(r === '1,2,3,4,0', 'el dojo recorre los cinco mapas', r);
r = await ev(`setMap(4);zs.length=0;dojoSpawn('orochi',1);const B=zs.find(z=>z.kind==='orochi');const t=!!B&&B.alive&&B.hd.length===8;zs.length=0;const btn=d=>({target:{closest:()=>({dataset:{d}})}});ECL.w=null;dojoAct(btn('clima'));const w1=ECL.w&&ECL.w.k;openDojo();dojoAct(btn('clima'));const w2=ECL.w&&ECL.w.k;return{t,w1,w2}`);
ok(r.t && r.w1 === 'storm' && r.w2 === 'ice', 'el dojo saca a Orochi y deja cambiar el clima', r);



const errs = await p.evaluate(() => window.__errs || {});
ok(!(errs.n || errs.length), 'sin errores en el juego', errs);
await b.close(); srv.close();
console.log(bad ? `${bad} FALLO(S)` : 'ECLIPSE OK'); process.exit(bad ? 1 : 0);
