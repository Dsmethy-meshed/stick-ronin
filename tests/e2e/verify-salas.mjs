/* Salas online en el juego real, con dos móviles simulados. node tests/e2e/verify-salas.mjs
   Por defecto el relevo es de mentira (sin internet). REAL=1 usa los servidores de relevo de verdad y mide el retraso.
   SHOTS=carpeta guarda capturas */
import { chromium } from 'playwright-core';
import { findChrome, noNet } from './chrome.mjs';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), REAL = !!process.env.REAL, SHOTS = process.env.SHOTS;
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
const b = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--use-gl=angle', '--enable-webgl', '--ignore-gpu-blocklist', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
let bad = 0;
const ok = (c, m, x) => { if (!c) bad++; console.log((c ? '✓ ' : '✗ ') + m + (c ? '' : ' ' + JSON.stringify(x))); };
const kill = setTimeout(() => { console.log('✗ la prueba no acaba'); process.exit(1); }, 150000);
/* servidor de relevo de mentira entre pestañas: reparte por BroadcastChannel; window.__cut corta la cobertura */
const fake = () => {
  const bc = new BroadcastChannel('relevo-falso'), socks = new Set();
  bc.onmessage = (e) => { for (const s of socks) s.push(e.data); };
  window.WebSocket = class {
    constructor(u) { this.u = u; this.readyState = 0; this.bufferedAmount = 0; this.subs = []; setTimeout(() => { if (window.__cut) { this.close(); return; } this.readyState = 1; socks.add(this); this.onopen && this.onopen(); }, 5); }
    out(a) { setTimeout(() => this.readyState === 1 && this.onmessage({ data: new Uint8Array(a).buffer }), 1); }
    push(d) { if (d.u === this.u && this.subs.includes(d.t) && !window.__cut) this.out(d.b); }
    send(x) { const v = new Uint8Array(x); let i = 1; while (v[i] & 128) i++; i++; const T = v[0] & 0xf0;
      if (T === 0x10) this.out([0x20, 2, 0, 0]);
      else if (T === 0x80) { const n = (v[i + 2] << 8) | v[i + 3]; this.subs.push(new TextDecoder().decode(v.subarray(i + 4, i + 4 + n))); this.out([0x90, 3, 0, 1, 0]); }
      else if (T === 0x30 && !window.__cut) { const n = (v[i] << 8) | v[i + 1]; bc.postMessage({ u: this.u, t: new TextDecoder().decode(v.subarray(i + 2, i + 2 + n)), b: v.slice() }); } }
    close() { if (this.readyState === 3) return; this.readyState = 3; socks.delete(this); setTimeout(() => this.onclose && this.onclose(), 1); }
  };
};
const ctx = await b.newContext({ viewport: { width: 412, height: 915 } });
const open = async (name) => {
  const p = await ctx.newPage(); if (!REAL) await noNet(p);
  p.on('pageerror', (e) => ok(false, name + ', error de página: ' + e.message)); if (!REAL) await p.addInitScript(fake);
  await p.addInitScript(() => { localStorage.setItem('stickronin_fjtip', '1'); });
  await p.goto(`http://127.0.0.1:${srv.address().port}/index.html?relevo=1`); await p.waitForFunction(() => window.__e, null, { timeout: 30000 });
  p.ev = (s) => p.evaluate((s) => window.__e(`(()=>{${s}})()`), s);
  p.till = async (s, ms = 12000) => { try { await p.waitForFunction((s) => window.__e(`!!(${s})`), s, { timeout: ms, polling: 50 }); return true; } catch (_) { return false; } };
  await p.ev(`playerName='${name}';quality=0`); return p;
};
const [A, B] = await Promise.all([open('Ana'), open('Beto')]);
await A.ev(`mpStart(true)`); ok(await A.till(`NET.ent&&TRAIN&&TRAIN.mp`), 'se crea la sala por el relevo', await A.ev(`return{on:NET.on,st:state}`));
const code = await A.ev(`return NET.code`); let t = Date.now(); await B.ev(`mpStart(false,'${code}')`);
ok(await B.till(`NET.joined`), 'el segundo móvil entra con el código', await B.ev(`return document.getElementById('ov').innerText.slice(0,200)`)); console.log('  tarda en entrar', Date.now() - t, 'ms');
ok(await A.till(`Object.values(NET.peers).some(p=>p.name==='Beto'&&p.J)`) && await B.till(`Object.values(NET.peers).some(p=>p.name==='Ana'&&p.J)`), 'los dos se ven', 0);
await A.ev(`P.x=5;P.z=-6`); ok(await B.till(`Object.values(NET.peers).some(p=>p.J&&Math.hypot(p.J[3][0]-5,p.J[3][2]+6)<1.2)`), 'si uno se mueve, el otro lo ve moverse');
if (REAL) {
  for (const p of [A, B]) await p.ev(`const f=mpOnMsg;mpOnMsg=function(m,c){if(m.t==='pi'){c.send({t:'po',n:m.n,from:NET.id});return}if(m.t==='po'){window.__rtt.push(performance.now()-m.n);return}return f(m,c)};window.__rtt=[]`);
  for (let i = 0; i < 30; i++) { await B.ev(`NET.conns.host.send({t:'pi',n:performance.now(),from:NET.id})`); await B.waitForTimeout(120); }
  await B.waitForTimeout(800); const r = (await B.ev(`return window.__rtt`)).sort((a, b) => a - b); console.log('  ida y vuelta (ms): mediana', Math.round(r[r.length >> 1]), 'peor', Math.round(r.at(-1)), 'llegan', r.length, 'de 30');
}
/* partida */
await A.ev(`mpStartHunt()`); ok(await B.till(`mpHunt()&&state==='play'`), 'la Cacería empieza en los dos');
await B.ev(`P.inv=0;P.hp=100;P.yaw=0;P.parryT=0`); await A.ev(`const id=Object.keys(NET.peers)[0];mpSend(id,{t:'hit',tg:id,by:NET.id,dmg:20,v:[0,3,1]})`);
ok(await B.till(`P.hp<100`), 'un golpe llega al otro y le quita vida', await B.ev(`return P.hp`));
await B.ev(`P.inv=0;mpDie(NET.lastBy||Object.keys(NET.peers)[0])`); ok(await A.till(`NET.match.score[NET.id].k===1`), 'la baja suma en el marcador del anfitrión');
if (!REAL) {
  /* corte de cobertura de 6 s: nadie sale y al volver sigue todo */
  await B.evaluate(() => { window.__cut = true; }); await B.waitForTimeout(6000);
  ok(await B.ev(`return NET.on&&NET.quiet>4`) && await A.ev(`return Object.keys(NET.peers).length===1`), 'un corte de 6 s no echa a nadie', await B.ev(`return NET.quiet`));
  await B.evaluate(() => { window.__cut = false; }); ok(await B.till(`NET.quiet<1`, 6000), 'al volver la cobertura sigue la partida');
}
if (SHOTS) { await A.screenshot({ path: SHOTS + '/sala-a.png' }); await B.screenshot({ path: SHOTS + '/sala-b.png' }); }
await A.ev(`goMenu()`); ok(await B.till(`!NET.on`, 8000), 'si el anfitrión cierra la sala, el otro vuelve al menú');
clearTimeout(kill); await b.close(); srv.close(); console.log(bad ? `\n${bad} fallos` : '\nTodo bien'); process.exit(bad ? 1 : 0);
