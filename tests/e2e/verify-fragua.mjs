/* Campaña 2, c2-8: la Fragua volcánica (mapa 3) y el jefe Shuten-dōji en el juego real (Chrome). node tests/e2e/verify-fragua.mjs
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
 window.__ok=(x,y,z,r)=>{r=r||.3;const g=groundAt(x,y+.3,z);return mapIn(x,z,.2)&&Math.abs(g-y)<.16&&!boxAt(x-r,y+.06,z-r,x+r,y+1.6,z+r)&&y>-.05&&!FRA.L.slag(x,y,z)};
 window.__at=q=>{P.x=q[0];P.z=q[1];P.y=groundAt(q[0],1,q[1]);P.vx=P.vy=P.vz=0;P.fly=null;P.grap=null;P.onGround=true};
 /* waveQueue=1: con la oleada vacía el juego la da por ganada y a los pocos segundos abre la forja; con un menú abierto nada quita vida (r0-4) */
 window.__calm=()=>{waveQueue=1;waveBreak=0;waveSpawnT=1e9;yokaiT=spiderT=raidT=1e9;oniLeft=0;EV.last=time};
 setMap(3);P.x=0;P.y=0;P.z=2;kgWaveStart();`);
await p.waitForFunction(() => window.__e('FRA.ready'), null, { timeout: 30000 }).catch(() => {});

/* 1 · carga */
let r = await ev(`return{map:MAP,ready:FRA.ready,inst:FRA.inst.length,boxes:BOXES.length,vis:FRAGUA.visible,start:__ok(0,groundAt(0,1,2),2),safe:FRA.L.safe.length,bound:BOUND,mh:MH().hp,mena:!!FRA.menaG}`);
ok(r.map === 3 && r.ready && r.inst > 10 && r.vis && r.start && r.safe > 100 && r.bound === 32 && r.mh > 1.8, 'la fragua carga: piezas, cajas, salida válida y dificultad propia', r);
await ev(`__run(120)`);

if (SHOTS) {
  fs.mkdirSync(SHOTS, { recursive: true });
  const shot = async (n, js, w = 900) => { await ev(js); await p.waitForTimeout(w); await p.screenshot({ path: path.join(SHOTS, n) }); };
  await ev(`kgHide();setMap(3);zs.length=0;for(const c of CHESTS)scene.remove(c.g);CHESTS.length=0;RUN.kg.chQ=[];for(const m of MENAS)if(m.g)scene.remove(m.g);MENAS.length=0;LOOT.length=0;RUN.kg.hok=null;fjNear(null);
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
      await shot(`${pre}centro-${k}-${s}.png`, `__at([0,2])`);
      await shot(`${pre}canal-este-${k}-${s}.png`, `__at([13,-8])`);
      await shot(`${pre}canal-oeste-${k}-${s}.png`, `__at([-12,-8])`);
      await shot(`${pre}terraza-${k}-${s}.png`, `__top(0,16.4,2.4)`);
      await shot(`${pre}horno-${k}-${s}.png`, `__at([-20,4])`);
      await shot(`${pre}puente-${k}-${s}.png`, `__top(17.5,-12,1)`);
    }
  }
  await ev(`KGFX.ink=true;inkApply();wave=1`);
  await p.setViewportSize({ width: 412, height: 915 });
}


/* desde aquí el juego solo avanza cuando la prueba da pasos: antes seguía corriendo entre comprobaciones y el resultado dependía de la carga del equipo (r0-4) */
if (!process.env.FPS) await ev(`window.requestAnimationFrame=()=>0`);

/* 2 · escoria: mata al zombi empujado dentro, el jefe solo recibe un mordisco, el rōnin se quema y sale despedido */
r = await ev(`zs.length=0;state='play';__calm();const q=FRA.L.zones[0],cx=(q.x0+q.x1)/2,cz=(q.z0+q.z1)/2;
 const ent=FRA.L.safe.filter(s=>Math.hypot(s[0]-cx,s[1]-cz)<12).sort((a,b)=>Math.hypot(a[0]-cx,a[1]-cz)-Math.hypot(b[0]-cx,b[1]-cz))[0];
 __at([ent[0],ent[1]]);addZombie(ent[0]+2,0,ent[1],false);const z=zs[zs.length-1];z.spawnT=0;z.speed=0;z.hp=1e6;z.shp=99;const k0=kills;
 z.x=cx;z.z=cz;z.y=q.y1;__run(6);const dead=!z.alive,inK=kills>k0;
 zs.length=0;spawnYokai('oni',0);const o=zs[zs.length-1];o.spawnT=0;o.x=cx;o.z=cz;o.y=q.y1;__run(4);const oniDead=!o.alive;
 zs.length=0;spawnYokai('shuten',0);const B=zs[zs.length-1];B.spawnT=0;B.x=cx;B.z=cz;B.y=q.y1;B.vx=B.vz=0;const h0=B.hp;__run(70);const dmg=(h0-B.hp)/B.maxHp;const bAlive=B.alive;zs.length=0;
 const hp0=P.hp;P.x=cx;P.z=cz;P.y=q.y1+.02;P.inv=0;P.hp=P.hpMax;P.dashT=0;FRA.pT=0;fraStep();
 return{dead,inK,oniDead,dmg:+dmg.toFixed(3),bAlive,hurt:P.hpMax-P.hp,kn:P.knockT>0,vy:P.vy}`);
ok(r.dead && r.inK && r.oniDead, 'la escoria mata al zombi y al oni que caen dentro (cuenta como baja)', r);
ok(r.bAlive && r.dmg > .02 && r.dmg < .3, 'el jefe solo recibe un mordisco de la escoria', r);
ok(r.hurt >= 10 && r.kn && r.vy > 3, 'el rōnin se quema y sale despedido', r);
r = await ev(`P.hp=P.hpMax;P.inv=0;const s=FRA.L.zones[0];__at([(s.x0+s.x1)/2,(s.z0+s.z1)/2]);P.y=s.y1+.02;P.dashT=.2;FRA.pT=0;fraStep();const a=P.hp;P.dashT=0;P.fly=1;fraStep();const b=P.hp;P.fly=null;return{a:a===P.hpMax,b:b===P.hpMax}`);
ok(r.a && r.b, 'el dash y el vuelo cruzan la escoria sin quemarse', r);

/* 3 · mena volcánica: onda de fuego y doble de acero */
r = await ev(`kgHide();zs.length=0;for(const m of MENAS)if(m.g)scene.remove(m.g);MENAS.length=0;state='play';wave=3;__calm();__at([0,2]);
 menaSpawn(1);const M=MENAS[0];if(!M)return{none:1};const s0=RUN.kg.steel||0,vol=M.vol;
 addZombie(M.x+1.2,M.y,M.z,false);const z=zs[zs.length-1];z.spawnT=0;z.speed=0;z.zt=undefined;z.yr=z.yrMax=0;z.hp=1;const n0=zs.length;
 fraMenaBlast(M);__run(2);const killed=!z.alive;
 let stl=0;for(let i=0;i<80;i++){RUN.kg.steel=0;menaLoot(M);stl=Math.max(stl,RUN.kg.steel||0)}
 return{vol,killed,steel:stl,pos:!!M,slagFree:!FRA.L.slag(M.x,M.y,M.z,.9)}`);
ok(r.vol === 1 && r.killed && r.steel === 2 && r.slagFree, 'la mena volcánica estalla (daña en área), da 2 de acero y no sale en la escoria', r);

/* 4 · Shuten-dōji */
r = await ev(`zs.length=0;state='play';__calm();__at([0,2]);spawnYokai('shuten',0);const B=zs[zs.length-1];return{ok:!!B,kind:B&&B.kind,boss:isBoss(B),hp:B.maxHp,fz:B.fz,st:B.st,club:!!B.club,us:!!B.us,y:B.y,in:mapIn(B.x,B.z,.2)}`);
ok(r.ok && r.boss && r.fz === 0 && r.us && r.in, 'Shuten-dōji aparece como jefe, en fase 1 y dentro del mapa', r);
r = await ev(`const B=zs.find(z=>z.kind==='shuten');B.spawnT=0;B.x=0;B.z=-6;B.y=0;__at([0,2]);B.atkCd=0;B.slamCd=99;B.fireCd=99;
 let seen={},per=0;for(let i=0;i<260;i++){P.hp=P.hpMax;P.inv=1;P.x=0;P.z=B.z+3.4;P.y=0;step();seen[B.st]=1;if(PERIL&&B.peril)per++;if(B.st==='sweep')break}
 return{seen:Object.keys(seen),per}`);
ok(r.seen.includes('sweepW') && r.seen.includes('sweep'), 'barrido con aviso 危 en cono', r);
r = await ev(`const B=zs.find(z=>z.kind==='shuten');B.st='walk';B.atkCd=99;B.slamCd=0;B.fireCd=99;B.x=0;B.z=-6;B.y=0;
 let seen={};const hp0=P.hp;P.hp=P.hpMax;for(let i=0;i<260;i++){P.hp=P.hpMax;P.inv=1;P.x=0;P.z=B.z+6;P.y=0;step();seen[B.st]=1;if(B.st==='slam')break}
 return{seen:Object.keys(seen)}`);
ok(r.seen.includes('slamW') && r.seen.includes('slam'), 'mazazo con aviso 危 en círculo', r);
/* fase 2 al 50 %: bebe, cura y escupe fuego con charcos */
r = await ev(`const B=zs.find(z=>z.kind==='shuten');B.st='walk';B.atkCd=99;B.slamCd=99;B.fireCd=99;B.x=0;B.z=-6;B.y=0;B.hp=B.maxHp*.49;P.hp=P.hpMax;P.inv=1;
 let seen={};const hb=B.hp;for(let i=0;i<260&&!B.fz;i++){P.hp=P.hpMax;P.inv=1;P.x=0;P.z=B.z+14;P.y=0;step();seen[B.st]=1}
 const f=B.fz,healed=B.hp>hb;
 B.atkCd=99;B.fireCd=0;B.slamCd=99;B.x=0;B.z=-6;FIRP.length=0;
 for(let i=0;i<300;i++){P.hp=P.hpMax;P.inv=1;P.x=0;P.z=B.z+6;P.y=0;step();seen[B.st]=1;if(B.st==='fire'&&FIRP.length>2)break}
 return{seen:Object.keys(seen),fz:f,healed,pools:FIRP.length,spd:SHU.spd}`);
ok(r.seen.includes('drink') && r.fz === 1 && r.healed, 'al 50 % bebe de la calabaza, se cura y pasa a la fase de fuego', r);
ok(r.seen.includes('fireW') && r.seen.includes('fire') && r.pools > 2, 'escupe fuego con aviso 危 y deja charcos', r);
r = await ev(`const hp=P.hp;P.hp=P.hpMax;P.inv=0;const F=FIRP[0];P.x=F.x;P.z=F.z;P.y=F.y;P.dashT=0;FRA.fT=0;fraStep();const hit=P.hpMax-P.hp;P.hp=P.hpMax;P.inv=0;P.x=F.x+30;fraStep();return{hit,out:P.hpMax-P.hp,n:FIRP.length}`);
ok(r.hit > 5 && r.out === 0, 'el charco de fuego quema solo a quien está dentro', r);
/* postura → ejecución */
r = await ev(`const B=zs.find(z=>z.kind==='shuten');FIRP.length=0;B.st='walk';B.hp=B.maxHp;const hp0=B.hp;bpoBreak(B);const st=B.stunT>0||B.bpoStun>0||B.st==='stun';bpoExec&&bpoExec(B);return{st,hp:+(B.hp/hp0).toFixed(2),stun:B.stunT,bpo:B.bpo}`);
ok(r.hp < .95, 'la postura rota permite la ejecución (pierde vida de golpe)', r);
/* muerte y fin de oleada */
r = await ev(`const B=zs.find(z=>z.kind==='shuten');B.hp=1;B.yr=0;const rg=rags.length;kgDeal(B,1e6,{vel:[0,3,0]});__run(2);const dead=!B.alive,shd=SHD.length,noRag=rags.length===rg;
 __run(60*4);const gone=SHD.length===0;zs.length=0;return{dead,shd,noRag,gone}`);
ok(r.dead && r.shd === 1 && r.noRag && r.gone, 'muere arrodillado sin ragdoll y se deshace en ceniza', r);
r = await ev(`zs.length=0;wave=5;RUN.kg.hok=null;waveQueue=0;waveSpawnT=1e9;spBoss();const B=zs.find(z=>z.kind==='shuten');const ok1=!!B;if(B){B.hp=1;B.yr=0;kgDeal(B,1e6,{vel:[0,3,0]})}__run(30);return{boss:ok1,alive:zs.filter(z=>z.alive&&!z.spider).length}`);
ok(r.boss && r.alive === 0, 'spBoss saca a Shuten en la fragua y la oleada puede acabar', r);

/* 5 · desbloqueo, ciclo de mapas y dojo */
r = await ev(`const m=MH();return{h:m.hp,po:PTOH.hp,mn:MAPN.length,ok0:mapOK(3)}`);
ok(r.h > r.po && r.mn === 5, 'dificultad propia FRAH por encima de PTOH', r);
r = await ev(`clearSave();setMap(2);META.pt20=0;META.f20=1;mtSave();zs.length=0;state='play';wave=20;__calm();forOn&&0;mtWave&&mtWave();const a=!!META.pt20;const s=JSON.parse(localStorage.getItem(MT.key));return{a,s:s.pt20}`);
ok(r.a === true && r.s === 1, 'superar la oleada 20 en el puerto abre la fragua y se guarda en META', r);
r = await ev(`const o=JSON.parse(localStorage.getItem(MT.key));delete o.pt20;localStorage.setItem(MT.key,JSON.stringify(o));return 1`);
await p.reload(); await p.waitForFunction(() => window.__e, null, { timeout: 30000 }); await p.waitForTimeout(1500);
r = await ev(`return{pt:!!META.pt20,ok3:mapOK(3)}`);
ok(!r.pt && !r.ok3, 'las partidas antiguas no traen la fragua abierta', r);
await ev(`META.f20=1;META.p20=1;META.pt20=1;mtSave();startGame()`); await p.waitForTimeout(500);
r = await ev(`kgHide();state='play';const o=[];KARM.map=0;for(let i=0;i<5;i++){KGH.mapT&&KGH.mapT();o.push(KARM.map|0)}return o.join(',')`);
ok(/^1,2,3,0,1$/.test(r), 'el botón de mapa de la armería recorre los cuatro', r);
r = await ev(`kgHide();startDojo();setMap(0);openDojo();const m=[];const btn=d=>({target:{closest:()=>({dataset:{d}})}});for(let i=0;i<4;i++){dojoAct(btn('map'));m.push(MAP)}return m.join()`);
ok(r === '1,2,3,4', 'el dojo recorre los mapas (con el eclipse como quinto)', r);
r = await ev(`META.pt20=0;setMap(3);zs.length=0;dojoSpawn('shuten',1);const B=zs.find(z=>z.kind==='shuten');const t=!!B&&B.alive;zs.length=0;return t`);
ok(r === true, 'el dojo saca a Shuten-dōji en la fragua', r);

const errs = await p.evaluate(() => window.__errs || {});
ok(!(errs.n || errs.length), 'sin errores en el juego', errs);
await b.close(); srv.close();
console.log(bad ? `${bad} FALLO(S)` : 'FRAGUA OK'); process.exit(bad ? 1 : 0);
