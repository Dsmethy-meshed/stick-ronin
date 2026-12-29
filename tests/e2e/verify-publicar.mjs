/* Antes de publicar en main: el juego tal como lo verá un jugador en la web oficial. node tests/e2e/verify-publicar.mjs
   Mismo dominio (github.io) pero servido desde el disco, solo con los archivos que están en git (respeta mayúsculas, como Pages)
   e internet cortado: no llega nada al ranking ni a Sentry. SHOTS=carpeta guarda la portada y los cinco mapas. */
import { chromium } from 'playwright-core';
import { findChrome } from './chrome.mjs';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const WEB = 'https://dsmethy-meshed.github.io/stick-ronin/', SHOTS = process.env.SHOTS;
const MIME = { html: 'text/html; charset=utf-8', js: 'application/javascript', json: 'application/json', wasm: 'application/wasm', css: 'text/css', webp: 'image/webp', png: 'image/png' };
const git = new Set(execFileSync('git', ['-c', 'core.quotepath=off', 'ls-files'], { cwd: root, maxBuffer: 1e8 }).toString().split('\n'));
let bad = 0; const falta = [], fuera = new Set();
const ok = (c, m, x) => { if (!c) bad++; console.log((c ? '✓ ' : '✗ ') + m + (c ? '' : ' ' + JSON.stringify(x))); };

const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8'), v = JSON.parse(fs.readFileSync(path.join(root, 'version.json'), 'utf8'));
const [, ver, date, notes] = /GAME_VER='([^']+)',GAME_DATE='([^']+)',GAME_NOTES='([^']+)'/.exec(html);
ok(v.v === ver && v.date === date && v.notes === notes, `versión, fecha y notas iguales en el juego y en version.json (v${ver}, ${date})`, { ver, date, notes, v });
ok(JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).version.startsWith(ver), 'la misma en package.json');

const b = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--use-gl=angle', '--enable-webgl', '--ignore-gpu-blocklist'] });
const p = await (await b.newContext({ viewport: { width: 412, height: 860 } })).newPage();
await p.route('**/*', (r) => {
  const u = new URL(r.request().url());
  if (!/^https?:$/.test(u.protocol)) return r.continue();
  if (!u.href.startsWith(WEB)) { fuera.add(u.host); return r.abort(); }
  const f = decodeURIComponent(u.href.slice(WEB.length).split(/[?#]/)[0]) || 'index.html';
  if (!git.has(f)) { falta.push(f); return r.fulfill({ status: 404, body: '' }); }
  let d = fs.readFileSync(path.join(root, f));
  if (f === 'index.html') { const s = d.toString(), i = s.lastIndexOf('requestAnimationFrame(frame)'); d = s.slice(0, i) + 'window.__e=x=>eval(x);' + s.slice(i); }
  return r.fulfill({ status: 200, contentType: MIME[f.split('.').pop()] || 'application/octet-stream', body: d });
});
p.on('pageerror', (e) => ok(false, 'error de página: ' + e.message));
await p.addInitScript(() => { localStorage.setItem('stickronin_name', 'Prueba'); localStorage.setItem('stickronin_fjtip', '1'); if (!localStorage.getItem('stickronin_ver')) localStorage.setItem('stickronin_ver', '1.0'); });
await p.goto(WEB); await p.waitForFunction(() => window.__e, null, { timeout: 40000 });
const ev = (s) => p.evaluate((s) => window.__e(`(()=>{${s}})()`), s);
await p.waitForFunction(() => document.getElementById('verNew'), null, { timeout: 8000 }).catch(() => {});
const w = await p.evaluate(() => { const q = document.getElementById('verNew'), r = q && q.getBoundingClientRect(), bt = [...document.querySelectorAll('button')].filter((e) => /jugar|empezar|continuar/i.test(e.textContent) && e.offsetParent).map((e) => { const o = e.getBoundingClientRect(); return { t: e.textContent.trim().slice(0, 30), y0: o.top, y1: o.bottom }; }); return { txt: q && q.textContent, y0: r && r.top, y1: r && r.bottom, bt }; });
ok(w.txt && w.txt.includes('v' + ver), 'sale el aviso de versión nueva', w);
ok(w.bt.length && w.bt.every((o) => o.y1 <= w.y0 || o.y0 >= w.y1), 'el aviso no tapa el botón de jugar', w);
if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await p.screenshot({ path: path.join(SHOTS, 'web_portada.png') }); }
ok(await ev(`return KGFX.pmodel&&KGFX.mist&&KGFX.ink&&KGFX.eyes&&!KGFX.num`), 'de serie: tinta, protagonista 3D, niebla y ojos rojos, sí; números de daño, no');
/* quien ya jugaba con los ajustes de antes guardados: se le encienden una vez; si luego los apaga, se respeta */
const vuelve = async (fx) => { await p.evaluate((fx) => { delete window.__e; localStorage.setItem('stickronin_fx', JSON.stringify(fx)); }, fx); await p.reload(); await p.waitForFunction(() => window.__e, null, { timeout: 40000 }); return ev(`return{p:KGFX.pmodel,m:KGFX.mist,e:KGFX.eyes,s:KGFX.shake}`); };
const otra = async () => vuelve(await p.evaluate(() => JSON.parse(localStorage.getItem('stickronin_fx'))));/* recargar con lo que el propio juego ha guardado */
{ const a = await vuelve({ pmodel: false, mist: false, eyes: false, shake: false, inkV: 1 }); ok(a.p && a.m && a.e && a.s === false, 'a quien ya jugaba se le encienden, y conserva el resto de sus ajustes', a); }
{ const a = await vuelve({ pmodel: false, mist: false, eyes: false, defV: 1, inkV: 1 }); ok(!a.p && !a.m && a.e, 'a quien pasó por la v1.11 se le encienden solo los ojos; el 3D y la niebla que apagó siguen apagados', a); }
{ await vuelve({ pmodel: true, mist: true, eyes: false, defV: 1, inkV: 1 }); await ev(`KGFX.pmodel=KGFX.mist=KGFX.eyes=false;kgFxSave()`); const a = await otra(); ok(!a.p && !a.m && !a.e, 'si después los apaga, se quedan apagados', a); }
await vuelve({});

await ev(`startGame()`); await p.waitForTimeout(300);
for (let m = 0; m < 5; m++) {
  await ev(`kgHide();setMap(${m});state='play';RUN.kg=RUN.kg||{};refreshSM();wave=3;kgWaveStart()`);
  await p.waitForTimeout(3500);
  const r = await ev(`const n0=ERRS.n;let n=0;
   for(let i=0;i<500;i++){P.hp=P.hpMax;P.inv=1;if(state!=='play'){kgHide();state='play'}if(i%40===0)startAttack({x:0,z:1,m:0});step();n=Math.max(n,zs.length)}return{map:MAP,e:ERRS.n-n0,last:ERRS.last,zs:n}`);
  ok(r.map === m && !r.e && r.zs > 0, `mapa ${m}: 500 pasos de partida sin errores (${r.zs} enemigos a la vez)`, r);
  { const g = await ev(`for(const k of[-1,0,1])addZombie(P.x+k*1.3,P.y,P.z+4);for(let i=0;i<30;i++){P.hp=P.hpMax;P.inv=1;if(state!=='play'){kgHide();state='play'}step()}placeCamera();draw();const c=GLOW.mesh.geometry.attributes.iC.array;let n=0;for(let i=0;i<GLOW.n;i++)if(c[i*4+1]<.2&&c[i*4+3]>.5)n++;return{ron:!!ZMP.ready,mist:mistOn(),noche:nightOn(),ojos:n}`)/* tres zombis de cara a la cámara, ya fuera del suelo; solo cuentan los ojos encendidos */; ok(g.ojos >= 4, `mapa ${m}: los enemigos llevan los ojos rojos (${g.ojos} ojos)`, g); ok(g.ron && g.mist && g.noche === (m !== 1), `mapa ${m}: sale el rōnin 3D y ${m === 1 ? 'la niebla de día' : 'la noche de niebla'}`, g); }
  if (SHOTS) { await p.waitForTimeout(500); await p.screenshot({ path: path.join(SHOTS, `web_mapa${m}.png`) }); }
}
const e = await ev(`return{n:ERRS.n,l:ERRS.last}`); ok(!e.n, 'sin errores en el bucle del juego', e);
ok(!falta.length, 'no falta ningún archivo', [...new Set(falta)]);
console.log('  internet cortado: ' + ([...fuera].join(', ') || 'no pidió nada'));
await b.close(); console.log(bad ? `\n${bad} FALLOS` : '\nTodo bien'); process.exit(bad ? 1 : 0);
