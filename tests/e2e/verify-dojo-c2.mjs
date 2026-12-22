/* Campaña 2, dojo: todo lo de la Campaña 2 se puede probar desde el dojo. node tests/e2e/verify-dojo-c2.mjs */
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
await ev(`startDojo()`); await p.waitForTimeout(400);
const click = (sel) => ev(`const b=document.querySelector('#dojo ${sel}');if(!b)return 'no';b.click();return 'ok'`);
let r = await ev(`return{btn:[...document.querySelectorAll('#dojo button')].map(b=>b.dataset.d+':'+(b.dataset.v||'')).join(' ')}`);
for (const k of ['sp:heikegani', 'sp:umibozu', 'sp:shuten', 'sp:orochi', 'map:', 'rar:', 'afi:', 'shin:', 'ob:bell', 'ob:ring', 'ob:fox', 'forge:', 'chest:']) ok(r.btn.includes(k), 'el dojo tiene ' + k);
/* rareza y afilado */
await click('[data-d="rar"]'); await click('[data-d="rar"]'); await click('[data-d="rar"]');
r = await ev(`const it=RUN.wpn[TRAIN.slot];return{rar:it.rar,txt:document.querySelector('#dojo [data-d="rar"]').textContent}`);
ok(r.rar === 3 && /Legendaria/.test(r.txt), 'la rareza sube hasta Legendaria', r);
for (let i = 0; i < 4; i++) await click(`[data-d="afi"]`);
r = await ev(`return{afi:RUN.wpn[TRAIN.slot].afi}`);
ok(r.afi === 6, 'el afilado salta la Terrorífica y llega a Divina', r);
/* despertar */
await click('[data-d="shin"]'); await p.waitForTimeout(300);
r = await ev(`const it=RUN.wpn[TRAIN.slot];return{on:shinOn(it.type),txt:document.querySelector('#dojo [data-d="shin"]').textContent}`);
ok(r.on && /quitar/.test(r.txt), 'el botón despierta el arma de la mano', r);
r = await ev(`closeDojo();ZN.length=0;zs.length=0;addZombie(0,0,3,false);zs[0].hp=1e4;kgSwing(2,'katana');for(let i=0;i<60;i++)step();return{g:ZN.filter(z=>z.k==='crack'&&z.shin).length}`);
ok(r.g >= 1, 'en el dojo el último tajo deja la grieta', r);
/* objetivos */
for (const k of ['bell', 'ring', 'fox']) {
  await ev(`openDojo()`); await click(`[data-d="ob"][data-v="${k}"]`);
  for (let i = 0; i < 5; i++) await ev(`for(let i=0;i<20;i++)step()`);
  r = await ev(`return{k:OB&&OB.k,st:state}`);
  ok(r.k === k && r.st === 'play', 'el objetivo ' + k + ' sale y sigue vivo en el dojo', r);
}
/* mapas */
r = await ev(`const v=[];for(let i=0;i<5;i++){openDojo();document.querySelector('#dojo [data-d="map"]').click();v.push(MAP)}return v`);
ok(r.join() === '1,2,3,4,0', 'el dojo recorre los cinco mapas', r);
const errs = await p.evaluate(() => window.__errs || {});
ok(!(errs.n || errs.length), 'sin errores en el juego', errs);
await b.close(); srv.close();
if (bad) { console.log('DOJO-C2 FALLA'); process.exit(1); } else console.log('DOJO-C2 OK');
