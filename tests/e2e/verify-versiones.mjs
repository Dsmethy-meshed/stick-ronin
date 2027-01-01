/* El juego nunca arranca con archivos de versiones distintas (Sentry, 1 ene 2027): githack y las cachés renuevan cada archivo por su cuenta.
   Se sirve desde el disco haciéndose pasar por githack o github.io, con un motor viejo (sin el arma kudaki) entre los nuevos, e internet cortado.
   También: navegador sin gráficos 3D y la versión que se manda a Sentry. node tests/e2e/verify-versiones.mjs   (ONLY=nombre, una sola) */
import { chromium } from 'playwright-core';
import { findChrome } from './chrome.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), SHA = 'a'.repeat(40);
const HACK = 'https://raw.githack.com/Dsmethy-meshed/stick-ronin/', WEB = 'https://dsmethy-meshed.github.io/stick-ronin/';
const MIME = { html: 'text/html; charset=utf-8', js: 'application/javascript', json: 'application/json', webp: 'image/webp', png: 'image/png' };
const VER = /GAME_VER='([^']+)'/.exec(fs.readFileSync(path.join(root, 'index.html'), 'utf8'))[1];
let bad = 0;
const ok = (c, m, x) => { if (!c) bad++; console.log((c ? '✓ ' : '✗ ') + m + (c ? '' : ' ' + JSON.stringify(x))); };
/* un archivo viejo: dice ser de otra versión y le falta lo último */
const old = { 'engine/armas.js': (s) => s.replace(/(\["engine\/armas\.js"\]=")[0-9a-f]{8}/, '$100000000').replaceAll('kudaki', 'kudakX') };

const b = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--use-gl=angle', '--enable-webgl', '--ignore-gpu-blocklist'] });
/* stale(archivo, cuántas veces se ha pedido, dirección) = función que lo estropea, o nada si va bien */
async function open(url, { stale = () => null, api = true, init = '' } = {}) {
  const ctx = await b.newContext({ viewport: { width: 412, height: 860 } }), p = await ctx.newPage(), R = { p, ctx, errs: [], went: [], n: {}, sentry: [] };
  p.on('pageerror', (e) => R.errs.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error' && /StickRonin/.test(m.text())) R.errs.push(m.text().slice(0, 200)); });
  await ctx.route('**/*', (r) => {
    const u = new URL(r.request().url()), h = u.hostname, t = r.request().resourceType();
    if (!/^https?:$/.test(u.protocol)) return r.continue();
    if (h === 'api.github.com' && /\/commits\/dev$/.test(u.pathname)) { R.api = (R.api || 0) + 1; return api ? r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*' }, contentType: 'text/plain', body: SHA }) : r.abort(); }
    if (h === 'js-de.sentry-cdn.com') return r.fulfill({ status: 200, contentType: MIME.js, body: 'window.__si=null;window.Sentry={init(o){window.__si=o},captureException(){},withScope(f){}};window.sentryOnLoad&&sentryOnLoad();' });
    const base = u.href.startsWith(WEB) ? WEB : u.href.startsWith(HACK) ? HACK + u.pathname.split('/')[3] + '/' : null;
    if (!base) return t === 'script' ? r.fulfill({ status: 200, contentType: MIME.js, body: '' }) : r.abort();
    const f = decodeURIComponent(u.href.slice(base.length).split(/[?#]/)[0]) || 'index.html', abs = path.join(root, f);
    if (t === 'document') R.went.push(u.pathname.split('/').slice(-2).join('/') + u.search);
    if (!fs.existsSync(abs)) return r.fulfill({ status: 404, body: '' });
    R.n[f] = (R.n[f] || 0) + 1;
    let d = fs.readFileSync(abs); const q = stale(f, R.n[f], u.href);
    if (q === 404) return r.fulfill({ status: 404, body: '' });
    if (q) d = q(d.toString());
    if (f === 'index.html') { const s = d.toString(), i = s.lastIndexOf('requestAnimationFrame(frame)'); d = s.slice(0, i) + 'window.__e=x=>eval(x);' + s.slice(i); }
    return r.fulfill({ status: 200, contentType: MIME[f.split('.').pop()] || 'application/octet-stream', headers: { 'cache-control': 'max-age=600' }, body: d });
  });
  /* las esperas entre intentos son de segundos: aquí van 20 veces más deprisa. Los 8 s que se le dan a GitHub para contestar, no: con el equipo cargado 0,4 s no bastan y saltaba un fallo falso */
  await p.addInitScript({ content: `localStorage.setItem('stickronin_name','Prueba');localStorage.setItem('stickronin_fjtip','1');{const st=window.setTimeout;window.setTimeout=(f,t,...a)=>st(f,t>=1000&&t!==8000?t/20:t,...a)}${init}` });
  await p.goto(url, { waitUntil: 'commit' });
  R.boot = (ms = 60000) => p.waitForFunction(() => window.__e, null, { timeout: ms }).then(() => true, () => false);
  R.ev = (s) => p.evaluate((s) => window.__e(`(()=>{${s}})()`), s);
  return R;
}
const only = process.env.ONLY, todo = [];
const test = (name, f) => { if (!only || name === only) todo.push(() => f().catch((e) => ok(false, name + ': ' + e.message.split('\n')[0]))); };

test('githack', async () => {
  const R = await open(HACK + 'dev/index.html?bc=1', { stale: (f, n, u) => (u.includes('/dev/') ? old[f] : null) }), up = await R.boot();
  ok(up && R.p.url().includes('/' + SHA + '/') && R.p.url().includes('bc=1'), 'githack con un motor viejo: salta a la última confirmación, con todos los archivos iguales, y conserva la dirección', { up, u: R.p.url(), e: R.errs });
  ok(!R.errs.length && up && (await R.ev(`return !!SRARMAS.make(THREE,'kudaki')&&!document.getElementById('srAviso')`)), 'y el juego arranca sin errores ni avisos', R.errs);
  /* al recargar o volver a abrir ese enlace se pasa otra vez por dev: si no, se quedaría para siempre en esa versión */
  R.went.length = 0; await R.p.reload({ waitUntil: 'commit' }); await R.p.waitForFunction(() => window.__e, null, { timeout: 30000 }).catch(() => {});
  ok(R.went.some((w) => w.startsWith('dev/index.html')), 'al recargar vuelve a mirar dev', R.went);
  await R.ctx.close();
});
test('sinapi', async () => {
  const R = await open(HACK + 'dev/index.html', { api: false, stale: (f, n) => (n <= 2 ? old[f] : null) }), up = await R.boot();
  ok(up && !R.errs.length && R.p.url().includes('/dev/'), 'sin la ayuda de GitHub: espera, recarga sola y arranca cuando llega el archivo bueno', { up, u: R.p.url(), e: R.errs, w: R.went }); await R.ctx.close();
});
test('web', async () => {
  const R = await open(WEB, { stale: (f, n) => (n <= 1 ? old[f] : null) }), up = await R.boot();
  ok(up && !R.errs.length && !R.api, 'en la web oficial, igual y sin preguntar a GitHub', { up, e: R.errs, w: R.went, api: R.api }); await R.ctx.close();
});
test('perdido', async () => {
  const R = await open(WEB, { stale: (f, n) => (f === 'engine/sala.js' && n <= 1 ? 404 : null) }), up = await R.boot();
  ok(up && !R.errs.length, 'un archivo que no llegó por la red: lo vuelve a pedir', { up, e: R.errs, w: R.went }); await R.ctx.close();
});
test('tope', async () => {
  /* los dos últimos intentos; la cuenta entera está en tests/unit/sello.test.js */
  const R = await open(WEB, { init: `if(!sessionStorage.visto){sessionStorage.visto=1;sessionStorage.sr_mezcla=JSON.stringify({n:4,t:Date.now()})}`, stale: (f) => (f === 'engine/mist.js' ? (s) => s.replace(/(\["engine\/mist\.js"\]=")[0-9a-f]{8}/, '$100000000') : null) }), up = await R.boot(60000), n = R.went.length; await R.p.waitForTimeout(1500);
  ok(up && n === 2 && R.went.length === n && !R.errs.length, 'si nunca llega, deja de recargar y arranca con lo que hay', { up, w: R.went, e: R.errs });
  const ev = up && (await R.p.evaluate(() => { const o = window.__si.beforeSend({ tags: { a: 1 } }); return o && o.tags; }));
  ok(ev && ev.a === 1 && /mist/.test(ev.mezcla || ''), 'y lo que se mande a Sentry dice qué archivo estaba mezclado', ev); await R.ctx.close();
});
test('limpio', async () => {
  const R = await open(WEB), up = await R.boot();
  ok(up && R.went.length === 1 && !R.errs.length, 'con todo igual no recarga ni avisa', { up, w: R.went, e: R.errs });
  const si = await R.p.evaluate(() => window.__si && { r: window.__si.release, e: window.__si.environment });
  ok(si && si.r === 'stick-ronin@' + VER, 'Sentry recibe la versión del juego desde el primer momento', si); await R.ctx.close();
});
/* los huesos de un modelo de una versión y la malla o el código de otra */
const rig31 = (s) => { const r = JSON.parse(s); r.segs = r.segs.slice(0, 31); return JSON.stringify(r); };
const jugar = async (R) => { await R.boot(); await R.ev(`startGame();kgHide();state='play'`); await R.p.waitForFunction(() => window.ZMP.ready || window.ZMP.failed, null, { timeout: 20000 }).catch(() => {}); return R.ev(`const n=ERRS.n;let q=0;for(let i=0;i<30;i++){if(state!=='play'){kgHide();state='play'}P.inv=1;step();draw()}return{e:ERRS.n-n,l:ERRS.last,ready:ZMP.ready,failed:ZMP.failed}`); };
test('modelo', async () => {
  const R = await open(WEB, { stale: (f, n) => (f === 'models/ronin_rig.json' && n <= 1 ? rig31 : null) }), r = await jugar(R);
  ok(r.ready && !r.failed && !r.e, 'huesos del rōnin de otra versión: los vuelve a pedir y sale el modelo', r); await R.ctx.close();
});
test('modelomal', async () => {
  const R = await open(WEB, { stale: (f) => (f === 'models/ronin_rig.json' ? rig31 : null) }), r = await jugar(R);
  ok(!r.ready && r.failed && !r.e, 'si nunca casan, se juega con el muñeco de palos y sin errores', r); await R.ctx.close();
});
test('singl', async () => {
  const R = await open(WEB, { init: `{const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...a){return /webgl/.test(k)?null:g.call(this,k,...a)}}` });
  await R.p.waitForFunction(() => document.getElementById('srAviso'), null, { timeout: 12000 }).catch(() => {});
  const t = await R.p.evaluate(() => { const e = document.getElementById('srAviso'), r = e && e.getBoundingClientRect(); return e && { t: e.textContent, w: r.width, h: r.height, top: document.elementFromPoint(innerWidth / 2, innerHeight / 2) && e.contains(document.elementFromPoint(innerWidth / 2, innerHeight / 2)) }; });
  ok(t && /gráficos 3D/.test(t.t) && t.w >= 412 && t.h >= 860 && t.top && !R.errs.length, 'sin gráficos 3D sale un aviso claro en vez de la pantalla negra, y sin error', { t, e: R.errs }); if (process.env.SHOTS) await R.p.screenshot({ path: path.join(process.env.SHOTS, 'sin-graficos.png') }); await R.ctx.close();
});
/* de tres en tres: cada página es el juego entero */
await Promise.all([0, 1, 2].map(async () => { for (let f; (f = todo.shift());) await f(); })); await b.close();
console.log(bad ? `\n${bad} FALLO(S)` : '\nTODO BIEN'); process.exit(bad ? 1 : 0);
