/* Salas online en el juego real, con dos móviles simulados. node tests/e2e/verify-salas.mjs
   Por defecto el relevo es de mentira (sin internet). REAL=1 usa los servidores de relevo de verdad y mide el retraso.
   SHOTS=carpeta guarda capturas; MAPS=012 solo esos mapas */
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
ok(await A.till(`Object.values(NET.peers).every(p=>p.ms!=null)`) && await B.till(`/ms/.test((document.querySelector('.lb small[id]:not(:empty)')||{}).textContent||'')`), 'la sala enseña los milisegundos de cada uno');
/* la sala: el anfitrión elige y el otro lo ve */
const shot = async (n) => { if (SHOTS) await A.waitForTimeout(700); if (SHOTS) for (const [p, k] of [[A, 'a'], [B, 'b']]) await p.screenshot({ path: `${SHOTS}/${n}-${k}.png` }); };
const errs = (p) => p.ev(`const q=window.__errs,l=[...new Set(q.last)].map(x=>x.slice(0,150)),n=q.n;q.n=0;q.last.length=0;return n?[n,l]:[]`);
ok(await B.till(`NET.lob&&document.querySelector('.lb')`), 'al entrar se ve la pantalla de la sala');
await A.ev(`mpAct('c:mode:duel');mpAct('c:map:2')`); ok(await B.till(`CFGN.mode==='duel'&&CFGN.map===2&&document.querySelector('.lb [data-mp="c:map:2"]').classList.contains('on')`), 'lo que elige el anfitrión sale en el otro móvil');
await B.ev(`mpAct('c:map:3')`); ok(await B.ev(`return CFGN.map===2`), 'el invitado no puede cambiarlo'); await shot('sala');
if (SHOTS) { await A.setViewportSize({ width: 740, height: 340 }); await A.waitForTimeout(500); await A.screenshot({ path: SHOTS + '/sala-tumbado.png' }); await A.setViewportSize({ width: 412, height: 915 }); }
/* todos contra todos y 1 contra 1, en los cinco mapas */
for (const [map, mode] of [[0, 'ffa'], [1, 'duel'], [2, 'ffa'], [3, 'duel'], [4, 'duel']].filter((q) => !process.env.MAPS || process.env.MAPS.includes(q[0]))) {
  await A.ev(`mpAct('c:mode:${mode}');mpAct('c:map:${map}');mpAct('go')`);
  const on = await B.till(`mpHunt()&&state==='play'&&MAP===${map}&&!!NET.match.duel===${mode === 'duel'}`, 20000) && await A.till(`mpHunt()&&state==='play'&&MAP===${map}`); await A.waitForTimeout(900);
  const q = []; for (const p of [A, B]) q.push(await p.ev(`return{x:P.x,z:P.z,y:P.y,d:P.dead,g:Math.abs(groundAt(P.x,P.y+.5,P.z)-P.y),i:mapIn(P.x,P.z,.5),b:!!pointBox(P.x,P.y+.9,P.z),n:mpSpots().all.length}`));
  const far = Math.hypot(q[0].x - q[1].x, q[0].z - q[1].z);
  ok(on && q.every((w) => !w.d && w.i && !w.b && w.g < .6 && w.n > 25) && far > 6, `mapa ${map}, ${mode === 'duel' ? '1 contra 1' : 'todos contra todos'}: los dos en suelo libre, a ${far.toFixed(0)} m`, q);
  if (map === 0) {
    await B.ev(`P.inv=0;P.hp=100;P.yaw=0;P.parryT=0`); await A.ev(`const id=Object.keys(NET.peers)[0];mpSend(id,{t:'hit',tg:id,by:NET.id,dmg:20,v:[0,3,1]})`);
    ok(await B.till(`P.hp<100`), 'un golpe llega al otro y le quita vida', await B.ev(`return P.hp`));
    await A.ev(`mpPickSpawn()`); ok(await B.till(`Object.keys(NET.picks).length>0`), 'las armas del suelo salen en los dos');
  }
  await B.ev(`P.inv=0;mpDie(Object.keys(NET.peers)[0])`); ok(await A.till(`NET.match.score[NET.id].k===1`), '  la baja suma en el marcador');
  if (mode === 'duel') ok(await A.till(`NET.roundT>0`, 3000) && await A.till(`!NET.roundT&&Math.hypot(P.x-mpSpots().duel[0][0],P.z-mpSpots().duel[0][1])<1.5`, 20000) && await B.till(`!P.dead&&Math.hypot(P.x-mpSpots().duel[1][0],P.z-mpSpots().duel[1][1])<1.5`, 20000), '  tras la baja los dos vuelven a su sitio', await Promise.all([A, B].map((p) => p.ev(`return{r:NET.roundT,x:P.x,z:P.z,y:P.y,d:P.dead,s:mpSpots().duel,on:mpHunt(),du:mpDuel(),hp:P.hp}`))));
  if (map === 3) await shot('duelo');
  if (map === 4) { await A.ev(`NET.match.score[NET.id].k=4`); await B.till(`!P.dead`); await B.ev(`P.inv=0;mpDie(Object.keys(NET.peers)[0])`); ok(await B.till(`!NET.match.on&&/Fin del 1 contra 1/.test(document.getElementById('ov').innerText)`), 'a 5 bajas se acaba el 1 contra 1'); await shot('fin'); }
  else await A.ev(`mpEnd()`);
  await A.ev(`mpAct('free')`); ok(await B.till(`NET.lob&&!NET.match.on&&!!document.querySelector('.lb')`), '  y se vuelve a la sala');
  for (const p of [A, B]) { const e = await errs(p); if (e.length) ok(false, 'errores en el juego, mapa ' + map, e); }
}
await A.ev(`mpAct('walk')`); await B.ev(`mpAct('walk')`); ok(await A.ev(`return state==='play'&&TRAIN.god===true`), 'se puede practicar mientras se espera');
if (!REAL) {
  /* corte de cobertura de 6 s: nadie sale y al volver sigue todo */
  await B.evaluate(() => { window.__cut = true; }); await B.waitForTimeout(6000);
  ok(await B.ev(`return NET.on&&NET.quiet>4`) && await A.ev(`return Object.keys(NET.peers).length===1`), 'un corte de 6 s no echa a nadie', await B.ev(`return NET.quiet`));
  await B.evaluate(() => { window.__cut = false; }); ok(await B.till(`NET.quiet<1`, 6000), 'al volver la cobertura sigue la partida');
}
await A.ev(`goMenu()`); ok(await B.till(`!NET.on`, 8000), 'si el anfitrión cierra la sala, el otro vuelve al menú');
clearTimeout(kill); await b.close(); srv.close(); console.log(bad ? `\n${bad} fallos` : '\nTodo bien'); process.exit(bad ? 1 : 0);
