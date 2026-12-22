/* Campaña 2, c2-5: Despertar de armas (真打) en el juego real (Chrome). node tests/e2e/verify-despertar.mjs */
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
await ev(`kgHide();RUN.kg=RUN.kg||{};refreshSM();state='play';kgWaveStart();window.__run=n=>{for(let i=0;i<n;i++){P.hp=P.hpMax;P.inv=1;step()}}`);
/* sin condición no sale */
let r = await ev(`const it=RUN.wpn[wIdx];it.rar=3;RUN.kg.ham=[];RUN.sty={};return{can:shinCan(it),type:it.type}`);
ok(r.can === false, 'sin martillos ni estilo no se despierta', r);
r = await ev(`const it=RUN.wpn[wIdx];it.rar=2;RUN.kg.ham=[{w:it.type,id:'a'},{w:it.type,id:'b'}];const c=shinCan(it);it.rar=3;return{c}`);
ok(r.c === false, 'sin ser Legendaria no se despierta', r);
r = await ev(`const it=RUN.wpn[wIdx];RUN.kg.ham=[{w:it.type,id:'a'},{w:'zzz',id:'b'}];const c=shinCan(it);RUN.sty[it.type]='x';RUN.kg.slots.kiri={ka:'raijin',kb:'fujin',fus:'arashi',lv:2};const d=shinCan(it);RUN.sty={};RUN.kg.slots={};RUN.kg.ham=[{w:it.type,id:'a'},{w:it.type,id:'b'}];return{c,d,e:shinCan(it)}`);
ok(r.c === false && r.d === true && r.e === true, 'martillos de otra arma no cuentan; estilo+fusión o 2 martillos sí', r);
/* final de oleada: sale la carta */
r = await ev(`wave=7;state='forge';RUN.kg.done={cards:7,afi:7};zs.length=0;kgEndQueue();return{mode:KGO&&KGO.dataset.mode,shown:KGO&&KGO.style.display,card:!!KGO.querySelector('.kcard.shin'),name:KGO.querySelector('.kname').textContent}`);
ok(r.mode === 'shin' && r.card, 'al acabar la oleada sale la carta de despertar', r);
await p.waitForTimeout(900); if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/despertar.png' });
r = await ev(`const c=KGO.querySelector('.kcard');c.click();return{ok:!!RUN.kg.shin.katana}`);
ok(r.ok, 'al tocarla se guarda en RUN.kg.shin', r);
await p.waitForTimeout(2200);
r = await ev(`const it=RUN.wpn[wIdx];return{on:shinOn(it.type),saved:JSON.parse(JSON.stringify(RUN)).kg.shin[it.type]===it.uid,mode:KGO&&KGO.dataset.mode,wpn:it.type,vein:WLKk.s}`);
ok(r.on && r.saved && r.vein === 1, 'queda activo, guardado y la hoja se tiñe', r);
r = await ev(`state='forge';kgHide();RUN.kg.done={cards:7,afi:7,shin:6};let n=0;const f=KGO;kgEndQueue();return{mode:KGO&&KGO.style.display==='flex'&&KGO.dataset.mode}`);
ok(r.mode !== 'shin', 'no vuelve a salir (una vez por arma)', r);
/* último golpe de la katana: grieta */
await ev(`kgHide();state='play';waveBreak=0;zs.length=0;waveQueue=99;waveSpawnT=1e9;wave=7;P.x=0;P.z=-2;P.y=0;P.yaw=0;ZN.length=0;refreshSM()`);
r = await ev(`const e=addZombie(0,0,3,false);zs[0].hp=1e4;zs[0].shp=99;ZN.length=0;kgSwing(0,'katana');for(let i=0;i<40;i++)step();const a=ZN.filter(z=>z.k==='crack'&&z.shin).length;ZN.length=0;kgSwing(2,'katana');const b0=ZN.length;for(let i=0;i<60;i++){P.hp=P.hpMax;P.inv=1;step()}return{primero:a,ultimo:ZN.filter(z=>z.k==='crack'&&z.shin).length}`);
ok(r.primero === 0 && r.ultimo >= 1, 'el 3.er tajo deja la grieta y el 1.º no', r);
r = await ev(`ZN.length=0;zs.length=0;addZombie(0.2,0,3,false);const z=zs[0];z.hp=1e5;z.shp=99;const h0=z.hp;shinFx('katana');for(let i=0;i<90;i++){P.hp=P.hpMax;P.inv=1;P.x=0;P.z=-2;step()}return{d:h0-z.hp,hp:z.hp}`);
ok(r.d > 0, 'la grieta daña a quien la pisa', r);
/* los 12 efectos corren sin error */
r = await ev(`const out=[];for(const t of Object.keys(SHIN.w)){zs.length=0;ZN.length=0;for(let i=0;i<4;i++){addZombie(rand(-3,3),0,rand(1,6),false);zs[i].hp=1e5;zs[i].shp=99}try{shinFx(t);for(let i=0;i<40;i++){P.hp=P.hpMax;P.inv=1;step()}out.push([t,1])}catch(e){out.push([t,0,String(e)])}}return out`);
ok(r.length === 12 && r.every((q) => q[1] === 1), 'los 12 despertares se ejecutan sin error', r.filter((q) => !q[1]));
const errs = await p.evaluate(() => window.__errs || {});
ok(!(errs.n || errs.length), 'sin errores en el juego', errs);
await b.close(); srv.close();
console.log(bad ? `${bad} FALLO(S)` : 'DESPERTAR OK'); process.exit(bad ? 1 : 0);
