/* Campaña 2, c2-7: el Puerto Fantasma (mapa 2) en el juego real (Chrome). node tests/e2e/verify-puerto.mjs
   SHOTS=carpeta guarda capturas desde la cámara del juego; FPS=1 mide fps y llamadas de dibujo frente a la ciudad. */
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
 /* suelo válido: dentro del borde, de pie sobre algo (playa, muelle, cubierta o azotea) y sin estar dentro de una caja */
 window.__ok=(x,y,z,r)=>{r=r||.3;const g=groundAt(x,y+.3,z);return mapIn(x,z,.2)&&Math.abs(g-y)<.16&&!boxAt(x-r,y+.06,z-r,x+r,y+1.6,z+r)&&y>-.05};
 window.__at=q=>{P.x=q[0];P.z=q[1];P.y=groundAt(q[0],1,q[1]);P.vx=P.vy=P.vz=0;P.fly=null;P.grap=null};
 setMap(2);P.x=0;P.y=0;P.z=2;kgWaveStart();`);
await p.waitForFunction(() => window.__e('PTO.ready'), null, { timeout: 30000 }).catch(() => {});
let r = await ev(`return{map:MAP,ready:PTO.ready,inst:PTO.inst.length,boxes:BOXES.length,vis:PUERTO.visible,start:__ok(0,groundAt(0,1,2),2),safe:PTO.L.safe.length}`);
ok(r.map === 2 && r.ready && r.inst > 10 && r.vis && r.start && r.safe > 50, 'el puerto carga: piezas, cajas y salida válida', r);
await ev(`__run(120)`);

/* 200 apariciones: zombis, monstruos, menas, cofres, santuarios y objetivos */
r = await ev(`const out=[],n={};const S=PTO.L.safe,K=['oni','kappa','okami','nureonna','tengu','kasa','rokuro','omukade'];
 const add=(k,x,y,z,r)=>{n[k]=(n[k]||0)+1;if(!__ok(x,y,z,r))out.push([k,+x.toFixed(1),+y.toFixed(2),+z.toFixed(1),+groundAt(x,y+.3,z).toFixed(2)])};
 for(let i=0;i<34;i++){__at(S[(i*37)%S.length]);
  zs.length=0;spawnZombie();const e=zs[0];if(e)add('zombi',e.x,e.y,e.z,.25);else out.push(['zombi','nada']);
  zs.length=0;const Y=spawnYokai(K[i%K.length],i*.71);if(FLYK[Y.kind]){n.vuela=(n.vuela||0)+1;if(!mapIn(Y.x,Y.z,.2)||pointBox(Y.x,Y.y,Y.z))out.push(['vuela',Y.kind,Y.x,Y.y,Y.z])}else add('yokai:'+Y.kind,Y.x,Y.y,Y.z,Math.min(.5,Y.r));zs.length=0;
  const m=menaSpot();if(m)add('mena',m.x,m.y,m.z,.25);else out.push(['mena','nada']);
  const c0=CHESTS.length;chestSpawn();const c=CHESTS[c0];if(c){add('cofre',c.x,c.y,c.z,.4);scene.remove(c.g);CHESTS.length=c0}else out.push(['cofre','nada']);
  RUN.kg.hok=null;kgWaveStart();for(const h of RUN.kg.hok||[])add('santuario',h.x,h.y,h.z,.4);
  const o=obSpot(.8);if(o)add('objetivo',o.x,o.y,o.z,.6);else out.push(['objetivo','nada'])}
 zs.length=0;return{out,n,tot:Object.values(n).reduce((a,b)=>a+b,0)}`);
ok(r.tot >= 200 && r.out.length === 0, `apariciones en suelo válido dentro del mapa (${r.tot})`, { n: r.n, bad: r.out.slice(0, 8), nb: r.out.length });

/* los zombis llegan hasta ti desde 8 puntos lejanos */
r = await ev(`const out=[];__at([0,2]);wave=1;RUN.kg.tanW=1;/* zombis normales: ni arqueros (se quedan a 8 m) ni tanuki (se van) */for(let k=0;k<8;k++){const a=k/8*6.283,R=PTO.L.rad(a)-2.5,[x,z]=mapPull(Math.cos(a)*R,Math.sin(a)*R,2);const q=ykSpot(x,z,.4);
  zs.length=0;waveQueue=5;waveSpawnT=1e9;yokaiT=spiderT=raidT=1e9;addZombie(q[0],q[2],q[1],false);const e=zs[0];e.zt=null;e.spawnT=0;e.speed=2.6;let m=1e9,i=0;const tr=[];
  for(;i<60*35;i++){P.hp=P.hpMax;P.inv=1;P.x=0;P.z=2;P.vx=P.vz=0;e.skT=0;step();if(!e.alive)break;m=Math.min(m,Math.hypot(e.x-P.x,e.z-P.z));if(i%60===0)tr.push([+e.x.toFixed(1),+e.y.toFixed(1),+e.z.toFixed(1)]);if(m<1.7)break}
  out.push({tr:m<1.8?0:tr,k,s:+(i/60).toFixed(1),m:+m.toFixed(1),from:[+q[0].toFixed(1),+q[1].toFixed(1)],at:[+e.x.toFixed(1),+e.y.toFixed(1),+e.z.toFixed(1)]})}zs.length=0;return out`);
ok(r.every((q) => q.m < 1.8 && q.s < 30), 'los zombis llegan desde 8 puntos lejanos en menos de 30 s', r);

/* 27 dic 2026: los corpulentos (28 cm de radio; el camino deja 25) se quedaban empujando la esquina del farol de piedra si llegaban parados */
r = await ev(`const out=[];__at([0,2]);for(const s of [1,1.06,1.12,1.18]){zs.length=0;waveQueue=5;waveSpawnT=1e9;yokaiT=spiderT=raidT=1e9;addZombie(-9.25,.3825,-9.7825-.25*s,false);const e=zs[0];e.zt=null;e.spawnT=0;e.speed=2.6;e.s=s;e.r=.25*s;e.h=1.8*s;
  const z0=e.z;for(let i=0;i<45;i++){e.x=-9.25;e.y=.3825;e.z=z0;e.vx=e.vy=e.vz=0;e.navT=time+3;P.inv=1;P.x=0;P.z=2;step()}/* parado, con el camino ya calculado */let i=0,m=1e9;for(;i<60*15;i++){P.hp=P.hpMax;P.inv=1;P.x=0;P.z=2;P.vx=P.vz=0;e.skT=0;step();m=Math.min(m,Math.hypot(e.x-P.x,e.z-P.z));if(m<1.7)break}out.push([s,+(i/60).toFixed(1),+m.toFixed(1)])}zs.length=0;return out`);
ok(r.every((q) => q[2] < 1.8), 'ninguno se queda empujando la esquina de un farol', r);

/* marea carmesí: sube en las oleadas múltiplo de 5 y frena a quien está dentro */
r = await ev(`zs.length=0;state='play';waveBreak=0;__at([0,2]);const lv=w=>{wave=w;PTO.w=-1;PTO.lvl=SRPUERTO.TIDE.low;waveQueue=50;waveSpawnT=1e9;yokaiT=spiderT=raidT=1e9;__run(60*9);zs.length=0;return+PTO.lvl.toFixed(2)};
 const l4=lv(4),l6=lv(6),l5=lv(5),l10=lv(10);
 const q=PTO.L.safe.filter(q=>{const d=Math.hypot(q[0],q[1]-2);return d>9&&d<14&&PTO.L.height(q[0],q[1])===0&&losClear([q[0],1,q[1]],[0,1,2])&&!boxAt(Math.min(q[0],0)-.3,.06,Math.min(q[1],2)-.3,Math.max(q[0],0)+.3,1.5,Math.max(q[1],2)+.3)})[0];
 const walk=()=>{zs.length=0;wave=PTO.lvl>0?10:4;PTO.w=wave;RUN.kg.tanW=wave;addZombie(q[0],0,q[1],false);const e=zs[0];e.zt=null;e.spawnT=0;e.speed=2;const x0=e.x,z0=e.z;for(let i=0;i<60;i++){P.hp=P.hpMax;P.inv=1;P.x=0;P.z=2;P.y=0;e.skT=0;PTO.wait=0;step()}const d=Math.hypot(e.x-x0,e.z-z0);zs.length=0;return d};
 const wet=walk(),ws=ptoSlow({y:0});const hold=PTO.lvl;PTO.lvl=SRPUERTO.TIDE.low;const dry=walk();
 return{l4,l6,l5,l10,wet:+wet.toFixed(2),dry:+dry.toFixed(2),ws,hold:+hold.toFixed(2),q,hi:SRPUERTO.TIDE.high}`);
ok(r.l4 < 0 && r.l6 < 0 && r.l5 > .45 && r.l10 > .45, 'la marea sube en las oleadas 5 y 10 y no en la 4 ni la 6', r);
ok(r.ws < 1 && r.wet < r.dry * .9, 'la marea frena a quien está dentro', r);

/* guardar y continuar una partida en el puerto */
r = await ev(`zs.length=0;PTO.lvl=SRPUERTO.TIDE.low;META.f20=1;mtSave();RUN.map=2;wave=7;state='play';saveRun();setMap(0);continueRun();kgHide();state='play';
 return{map:MAP,w:wave,ok:__ok(P.x,P.y,P.z,.3),rm:RUN.map,vis:PUERTO.visible}`);
ok(r.map === 2 && r.w === 7 && r.ok && r.vis, 'guardar y continuar en el puerto', r);
r = await ev(`const s=JSON.parse(localStorage.getItem(MT.key));return{f20:s.f20}`);
ok(r.f20 === 1, 'el desbloqueo del puerto se guarda en META', r);

/* cambiar 0→2→1→0 deja la ciudad y las islas como estaban */
r = await ev(`clearSave();const o=[];for(const m of [0,2,1,0,2,0]){setMap(m);__at(m===0?[0,-2]:m===1?[CER.L.start[0],CER.L.start[2]]:[0,2]);zs.length=0;waveQueue=4;waveSpawnT=0;yokaiT=spiderT=raidT=1e9;__run(90);
  const bx=BOXES.length===MAP_BOX[m].length&&MAP_BOX[m].every(b=>BOXES.includes(b));
  o.push({m,map:MAP,bx,n:zs.length,town:!!TOWN.g&&TOWN.g.visible===(m===0),forest:!CEREZOS||CEREZOS.visible===(m===1),pto:PUERTO.visible===(m===2),pl:__ok(P.x,P.y,P.z,.25),lv:+PTO.lvl.toFixed(2)})}
 zs.length=0;return o`);
ok(r.every((q) => q.map === q.m && q.bx && q.town && q.forest && q.pto && q.pl && q.lv < 0), 'cambiar de mapa 0→2→1→0→2→0 deja cada mapa bien', r);

/* armería: el botón recorre los mapas abiertos */
r = await ev(`META.p20=1;META.f20=0;KARM.map=0;const s=[];for(let i=0;i<3;i++){KGH.mapT();s.push(KARM.map)}META.f20=1;const t=[];for(let i=0;i<3;i++){KGH.mapT();t.push(KARM.map)}kgHide();state='play';return{s,t}`);
ok(r.s.join() === '1,0,1' && r.t.join() === '2,0,1', 'el botón del mapa recorre los mapas abiertos', r);

/* desbloqueo: superar la oleada 20 en las islas lo abre; en la ciudad no */
r = await ev(`META.f20=0;setMap(0);wave=20;mtWave();const c=META.f20|0;setMap(1);wave=20;mtWave();const f=META.f20|0;const s=JSON.parse(localStorage.getItem(MT.key));setMap(0);wave=1;return{c,f,saved:s.f20|0}`);
ok(r.c === 0 && r.f === 1 && r.saved === 1, 'la oleada 20 de las islas abre el puerto y se guarda', r);

/* dojo: deja mirar los tres mapas sin ganarlos y subir la marea a mano */
r = await ev(`META.f20=0;startDojo();setMap(0);openDojo();const m=[];const btn=d=>({target:{closest:()=>({dataset:{d}})}});for(let i=0;i<4;i++){dojoAct(btn('map'));m.push(MAP)}
 while(MAP!==2)dojoAct(btn('map'));openDojo();dojoAct(btn('tide'));for(let i=0;i<60*5;i++){P.hp=P.hpMax;step()}const lv=PTO.lvl;openDojo();dojoAct(btn('tide'));for(let i=0;i<60*5;i++)step();
 const lv2=PTO.lvl;TRAIN=null;META.f20=1;return{m,lv:+lv.toFixed(2),lv2:+lv2.toFixed(2)}`);
ok(r.m.join() === '1,2,3,4' && r.lv > .45 && r.lv2 < 0, 'el dojo enseña los mapas (cinco con el eclipse) y sube la marea', r);
await ev(`startGame()`); await p.waitForTimeout(400);
await ev(`kgHide();RUN.kg=RUN.kg||{};refreshSM();state='play';wave=1`);

if (SHOTS) {
  fs.mkdirSync(SHOTS, { recursive: true });
  const shot = async (n, js, w = 900) => { await ev(js); await p.waitForTimeout(w); await p.screenshot({ path: path.join(SHOTS, n) }); };
  /* limpia lo que dejaron las pruebas: cofres, menas, botín y tarjetas */
  await ev(`kgHide();setMap(2);zs.length=0;for(const c of CHESTS)scene.remove(c.g);CHESTS.length=0;RUN.kg.chQ=[];for(const m of MENAS)if(m.g)scene.remove(m.g);MENAS.length=0;if(typeof menaClear==='function')menaClear();LOOT.length=0;RUN.kg.hok=null;fjNear(null);
    state='play';wave=3;PTO.w=3;PTO.lvl=SRPUERTO.TIDE.low;waveQueue=0;waveSpawnT=1e9;yokaiT=spiderT=raidT=1e9;KGFX.ink=true;inkApply();
    window.__shore=a=>{const R=PTO.L.rad(a)-3,q=ykSpot(Math.cos(a)*R,Math.sin(a)*R,.4);__at([q[0],q[1]])};
    window.__deck=lo=>{const b=PTO.L.boxes.filter(b=>b.walk&&(lo?b.y1>.9&&b.y1<1.6:b.y1>2)).sort((a,c)=>(c.x1-c.x0)*(c.z1-c.z0)-(a.x1-a.x0)*(a.z1-a.z0))[0];P.x=(b.x0+b.x1)/2;P.z=(b.z0+b.z1)/2;P.y=b.y1};
    for(let i=0;i<6;i++){const q=ykSpot(rand(-6,6),rand(-4,8),.3);addZombie(q[0],q[2],q[1],false)}for(const e of zs){e.speed=0;e.spawnT=0}`);
  await p.waitForTimeout(600);
  await ev(`document.querySelectorAll('.fjp,#fjPick,#lgT').forEach(d=>d.style.display='none')`);
  const pre = process.env.PRE || '';
  for (const [w, h] of [[412, 915], [1280, 720]]) {
    await p.setViewportSize({ width: w, height: h });
    const s = `${w}x${h}`;
    for (const ink of [1, 0]) {
      const k = ink ? 'tinta' : 'color';
      await ev(`KGFX.ink=${!!ink};inkApply();PTO.lvl=SRPUERTO.TIDE.low;wave=3;PTO.w=3`);
      await shot(`${pre}centro-${k}-${s}.png`, `__at([0,2])`);
      await shot(`${pre}orilla-${k}-${s}.png`, `__shore(Math.PI/2)`);
      await shot(`${pre}muelle-${k}-${s}.png`, `__deck(1)`);
      await shot(`${pre}cubierta-${k}-${s}.png`, `__deck(0)`);
      await shot(`${pre}marea-${k}-${s}.png`, `__at([0,8]);PTO.lvl=SRPUERTO.TIDE.high;wave=5;PTO.w=5;PTO.wait=0`, 1200);
      await shot(`${pre}marea-orilla-${k}-${s}.png`, `__shore(Math.PI/2)`, 600);
    }
  }
  await ev(`KGFX.ink=true;inkApply();PTO.lvl=SRPUERTO.TIDE.low;wave=3;PTO.w=3`);
  await p.setViewportSize({ width: 412, height: 915 });
}

if (process.env.FPS) {
  /* fps y llamadas de dibujo con los mismos enemigos en la ciudad y en el puerto (CPU ×4, 412×915) */
  const cdp = await p.context().newCDPSession(p);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const meas = async (m) => {
    await ev(`kgHide();setMap(${m});__at(${m} ? [0,2] : [0,-2]);zs.length=0;state='play';wave=6;PTO.w=6;waveQueue=0;waveSpawnT=1e9;yokaiT=spiderT=raidT=1e9;P.inv=1e9;
      for(let i=0;i<60;i++){const a=i*2.4,d=3+i*.15,[x,z]=mapPull(P.x+Math.sin(a)*d,P.z+Math.cos(a)*d,1);const q=ykSpot(x,z,.3);addZombie(q[0],q[2],q[1],false)}for(const e of zs){e.spawnT=0;e.speed=0}`);
    await p.waitForTimeout(2500);
    return ev(`renderer.info.autoReset=false;renderer.info.reset();return new Promise(res=>{let n=0,c=0,t=0;const t0=performance.now();const f=()=>{n++;c+=renderer.info.render.calls;t+=renderer.info.render.triangles;renderer.info.reset();P.hp=P.hpMax;if(performance.now()-t0<5000)requestAnimationFrame(f);else {renderer.info.autoReset=true;res({fps:+(n/5).toFixed(1),calls:Math.round(c/n),tris:Math.round(t/n),q:quality,zs:zs.length})}};requestAnimationFrame(f)})`);
  };
  const city = await meas(0), port = await meas(2);
  console.log('FPS ciudad', JSON.stringify(city)); console.log('FPS puerto', JSON.stringify(port));
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
}

const errs = await p.evaluate(() => window.__errs || {});
ok(!(errs.n || errs.length), 'sin errores en el juego', errs);
await b.close(); srv.close();
console.log(bad ? `${bad} FALLO(S)` : 'PUERTO OK'); process.exit(bad ? 1 : 0);
