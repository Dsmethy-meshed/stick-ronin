/* Asedio sin conexión: pantalla de elegir, de 1 a 4 jugadores, dificultad y los cinco mapas. node tests/e2e/verify-asedio.mjs
   MAPS=01 solo esos mapas; SHOTS=carpeta guarda capturas (móvil vertical y tumbado) */
import { chromium } from 'playwright-core';
import { findChrome, noNet } from './chrome.mjs';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), SHOTS = process.env.SHOTS, MAPS = process.env.MAPS || '01234';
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
let bad = 0; const ok = (c, m, x) => { if (!c) bad++; console.log((c ? '✓ ' : '✗ ') + m + (c ? '' : ' ' + JSON.stringify(x))); };
const kill = setTimeout(() => { console.log('✗ la prueba no acaba'); process.exit(1); }, 100000);
const p = await b.newPage({ viewport: { width: 412, height: 915 } }); await noNet(p);
p.on('pageerror', (e) => ok(false, 'error de página: ' + e.message));
await p.addInitScript(() => { localStorage.setItem('stickronin_fjtip', '1'); });
await p.goto(`http://127.0.0.1:${srv.address().port}/index.html`); await p.waitForFunction(() => window.__e, null, { timeout: 30000 });
const ev = (s) => p.evaluate((s) => window.__e(`(()=>{${s}})()`), s);
await ev(`quality=0;mpScreen();mpAct('siege')`);
const fit = `const o=document.getElementById('ov'),v=[...o.querySelectorAll('button')].map(b=>b.getBoundingClientRect());return v.every(r=>r.left>=0&&r.top>=0&&r.right<=innerWidth+.5&&r.bottom<=innerHeight+.5&&r.height>=40)`;
for (const [w, h, n] of [[412, 915, 'vertical'], [667, 320, 'tumbado'], [360, 560, 'pequeño']]) {
  await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(350); ok(await ev(fit), `la pantalla de elegir cabe entera en ${w}×${h}`);
  if (SHOTS) await p.screenshot({ path: `${SHOTS}/asedio-${n}.png` });
}
await p.setViewportSize({ width: 412, height: 915 });
ok(await ev(`return !document.querySelector('[data-mp="c:map:0"]').disabled&&document.querySelector('[data-mp="c:map:3"]').disabled`), 'los mapas sin abrir salen con candado');
await ev(`META.p20=META.f20=META.pt20=META.fr20=1;mpSolo()`);
/* el bucle se para y los pasos se dan a mano: no depende de lo cargado que esté el equipo */
await p.evaluate(() => { window.requestAnimationFrame = () => 0; window.__h = 0; });
await ev(`const f=procKill;procKill=function(){if(SIEGE.atkFrom)window.__h++;return f.apply(this,arguments)}`);
const CASES = [[0, 1, 1], [1, 4, 1], [2, 3, 0], [3, 4, 2], [4, 2, 3]];
for (const [map, n, dif] of CASES.filter((c) => MAPS.includes(c[0]))) {
  await ev(`mpAct('c:map:${map}');mpAct('c:n:${n}');mpAct('c:dif:${dif}');mpAct('siegeGo')`); await p.waitForTimeout(150);
  const arm = await ev(`return state==='forge'&&KGO.dataset.mode==='arm'`); await ev(`KGH.ago();kgHide();kgCloseStart()`);
  const s0 = await ev(`return{map:MAP,n:SIEGE.n,b:SIEGE.bots.length,bi:SIEGE.bots.every(b=>mapIn(b.x,b.z,.2)&&!pointBox(b.x,b.y+.9,b.z)),l:siegeWaveList(4).length,hp:siHp(),st:state,bx:!!pointBox(P.x,P.y+.9,P.z),txt:siegeLabel()}`);
  ok(arm && s0.map === map && s0.n === n && s0.b === n - 1 && s0.bi && !s0.bx && s0.st === 'play', `mapa ${map}, ${n} jugador${n > 1 ? 'es' : ''}, dificultad ${dif}: empieza bien (oleada 4: ${s0.l} enemigos, vida ×${s0.hp.toFixed(2)})`, s0);
  /* 40 s de oleada 3 (con jefe): los aliados pelean, siguen dentro del mapa y nada da error */
  const r = await ev(`window.__h=0;SIEGE.wave=2;SIEGE.breakT=.1;P.hpMax=P.hp=1e6;const hp0=P.hp;let out=0,vac=0,nan=0,mx=0,boss='';for(let i=0;i<2400;i++){step();P.hp=Math.max(P.hp,5e5);if(state!=='play')break;mx=Math.max(mx,siegeEnemies().length);const B=siegeAnyBoss();if(B)boss=B.kind;for(const b of SIEGE.bots){if(b.down||b.held||b.ride||b.carried||b.zip)continue;if(!mapIn(b.x,b.z,.1))out++;if(MAP===1&&b.y<CER.L.voidY+1)vac++;if(!isFinite(b.x+b.z+b.y))nan++}}return{g:window.__h,out,vac,nan,mx,boss,k:kills,st:state,w:SIEGE.wave,e:window.__errs.n,l:window.__errs.last.slice(0,3).map(x=>x.slice(0,200))}`);
  ok(r.out < 60 && !r.vac && !r.nan && r.mx > 0 && r.boss && !r.e, `  40 s con jefe (${r.boss}), ${r.mx} enemigos a la vez, ${r.k} bajas de los aliados`, r);
  if (n > 1) ok(r.k > 0 || r.g > 0, `  los aliados pelean (${r.g} golpes)`, r);
  if (map === 0) { await ev(`P.hpMax=P.hp=100;P.inv=0;SIEGE.over=false;for(let i=0;i<1800&&(P.carried||P.held||P.ride);i++){step();P.hp=100}/* si Karura lo lleva volando nadie puede dañarlo: se espera a que lo suelte */P.fly=null;P.dashT=0;P.inv=0;P.grap=null;hurtPlayer(9999,{x:P.x+1,z:P.z})`); const q = await ev(`for(let i=0;i<30;i++)step();return SIEGE.over`); ok(q, '  jugando solo, si caes se acaba', q); await p.waitForTimeout(1950); ok(await ev(`return /Has aguantado/.test(document.getElementById('ov').innerText)`), '  y sale el resumen'); }
  await ev(`window.__errs.n=0;window.__errs.last.length=0;goMenu()`);
}
/* lo elegido se recuerda, y la vida cambia con la dificultad */
const h = await ev(`const o=[];for(let d=0;d<4;d++){SIEGE.D=SRSALA.siege({n:4,dif:d},1);o.push(siHp())}return o`); ok(h.every((v, i) => !i || v > h[i - 1]), 'más dificultad, más vida', h);
ok(await ev(`return JSON.parse(localStorage.getItem('stickronin_sala')).mode==='siege'`), 'se recuerda lo elegido');
clearTimeout(kill); await b.close(); srv.close(); console.log(bad ? `\n${bad} fallos` : '\nTodo bien'); process.exit(bad ? 1 : 0);
