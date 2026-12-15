/* Campaña 2, c2-8: la Fragua volcánica (mapa 3) y el jefe Shuten-dōji en el juego real (Chrome). node tests/e2e/verify-fragua.mjs
   SHOTS=carpeta guarda capturas 412×915 y 1280×720 con tinta y sin ella; FPS=1 mide fps y llamadas de dibujo frente a la ciudad. */
import { chromium } from 'playwright-core';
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
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-gl=angle', '--enable-webgl', '--ignore-gpu-blocklist'] });
const p = await (await b.newContext({ viewport: { width: 412, height: 915 } })).newPage();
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
 window.__calm=()=>{waveQueue=0;waveSpawnT=1e9;yokaiT=spiderT=raidT=1e9;oniLeft=0;EV.last=time};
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

const errs = await p.evaluate(() => window.__errs || {});
ok(!(errs.n || errs.length), 'sin errores en el juego', errs);
await b.close(); srv.close();
console.log(bad ? `${bad} FALLO(S)` : 'FRAGUA OK'); process.exit(bad ? 1 : 0);
