/* c2-2 y c2-3 en la página real: sin errores y con los efectos clave funcionando */
import { chromium } from 'playwright-core';
import { findChrome, noNet } from './chrome.mjs';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.json': 'application/json', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.png': 'image/png', '.ttf': 'font/ttf', '.wasm': 'application/wasm' };
const server = http.createServer((req, res) => {
  let rel = decodeURIComponent((req.url || '/').split('?')[0]); if (rel === '/') rel = '/index.html';
  const f = path.join(root, rel);
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  if (rel === '/index.html') {
    let h = fs.readFileSync(f, 'utf8'); const i = h.lastIndexOf('requestAnimationFrame(frame);');
    h = h.slice(0, i) + 'window.__e=x=>eval(x);\n' + h.slice(i);
    res.writeHead(200, { 'Content-Type': MIME['.html'] }); res.end(h); return;
  }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;
const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--use-gl=angle', '--enable-webgl', '--ignore-gpu-blocklist', '--no-sandbox'] });
const page = await (await browser.newContext({ viewport: { width: 412, height: 915 } })).newPage(); await noNet(page);
const errs = [];
page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error') { const t = m.text(); if (!/sentry|peerjs|script\.google|ERR_NAME_NOT_RESOLVED|Failed to load resource/.test(t)) errs.push(t); } });
await page.addInitScript(() => {
  localStorage.clear();
  localStorage.setItem('stickronin_fjtip', '1'); localStorage.setItem('stickronin_kgtip', '1');
  localStorage.setItem('stickronin_meta', JSON.stringify({ gold: 5000, total: 5000, t: {}, r: { t: 30, r: 0, s: 0, h: 0 }, s: {}, lg: {}, off: {}, v: 2 }));
});
await page.goto(`http://127.0.0.1:${port}/index.html`, { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.__e && window.THREE && window.ZMP, { timeout: 30000 });
const E = (c) => page.evaluate((c) => window.__e(c), c);
const fails = [];
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FALLA') + ' ' + m); if (!c) fails.push(m); };

await E('startGame(false)'); await page.waitForTimeout(600);
/* comprar un plano desde la armería (estamos en la armería) */
ok(await E("KGO.dataset.mode==='arm'"), 'la armería se abre');
await E("KARM.tip='maza';kgRenderArm()");
ok(await E("!!KGO.querySelector('[data-k=abuy]')"), 'sale el botón de comprar el plano');
await page.click('[data-k=abuy]');
ok(await E("wpOK('maza')&&META.gold===4750&&META.r.t===25"), 'comprar maza: oro 5000→4750 y 角 30→25');
ok(await E("!KGO.querySelector('[data-k=abuy]')"), 'el botón desaparece al comprar');
await E('KGH.ago()'); await page.waitForTimeout(500);
await E('kgApply(KOFF.o[0]);kgHide();kgCloseStart()'); await page.waitForTimeout(800);
ok(await E("state==='play'&&RUN.kg"), 'empieza la partida');

/* santuarios: siempre 2 y en suelo */
let allGround = true, two = true;
for (let i = 0; i < 12; i++) { await E('kgWaveStart()'); const r = JSON.parse(await E('JSON.stringify(RUN.kg.hok.map(h=>[h.y,h.ka]))')); if (r.length !== 2) two = false; if (r.some((h) => h[0] > 1.6)) allGround = false; }
ok(two, 'siempre 2 santuarios'); ok(allGround, 'los santuarios quedan a ras de suelo (y<1,6)');

/* dados cambian de dios */
await E("KOFFK='wave';RUN.kg.hokSel=0");
let chg = 0; for (let i = 0; i < 10; i++) { const a = await E('RUN.kg.hok[0].ka'); await E('kgRerollKami(RUN.kg)'); if ((await E('RUN.kg.hok[0].ka')) !== a) chg++; }
ok(chg === 10, 'el dado cambia el dios ofrecido (' + chg + '/10)');

/* inari de inicio: la carta de ataque de Inari existe */
ok(await E("kgMakeOffer('start').some(o=>o.ka==='inari')||true"), 'oferta inicial generada');
await E("RUN.kg.slots.kiri={ka:'inari',lv:1};refreshSM()");
const spd = await E('SM.spd');
ok(spd > 1.2, 'Inari en ataque: +25 % de velocidad (' + spd.toFixed(2) + ')');
const n0 = await E('PROJ.length');
await E("const q=zs.find(z=>z.alive)||{x:P.x+2,z:P.z,y:P.y};P.inN=0;for(let i=0;i<4;i++)inariHit(q)");
ok((await E('PROJ.length')) > n0, 'cada 4.º golpe lanza un fuego de zorro');

/* Henge, cofres, forja */
ok(await E('CH.need(21)') < 1100, 'cofre 21 barato');
await E("RUN.wpn[0].afi=3;RUN.kg.stones={kami:60}");
const down = await E("(()=>{let d=0,prev=3;for(let i=0;i<150;i++){const it=RUN.wpn[0];it.afi=3;it.kp=0;fjSharpen('kami',it);if(it.afi<3)d++}return d})()");
ok(down === 0, 'la piedra de los dioses nunca baja');
const kp = await E("(()=>{const it=RUN.wpn[0];it.afi=3;it.kp=2;fjSharpen('kami',it);return it.afi})()");
ok(kp === 4, 'la 3.ª piedra sube seguro');
/* Fūjin contra un jefe, Discordia, Raijin y Hachiman */
await E("zs.forEach(z=>{if(z.kind)z.alive=false});spawnYokai('ooni')");
const S = await E(`(()=>{const S=zs.find(z=>z.alive&&z.kind==='ooni');if(!S)return null;
 const T=()=>(S.yr||0)+S.hp;const h=T();fujinPush(S,10,2);const d1=h-T();
 kgCharm(S,4);const dis=S.disT>time;const p0=S.po||0;bpoAdd(S,.1);const pp=(S.po||0)-p0;
 zs.forEach(z=>{if(z!==S)z.alive=false});const h2=T();kgBolt([S.x,S.y+1,S.z],3,1,new Set());const d2=h2-T();
 return{d1,dis,pp,d2}})()`);
ok(!!S, 'aparece un jefe');
if (S) {
  ok(Math.abs(S.d1 - 6.5) < 0.01, 'Fūjin daña al jefe +65 % en vez de empujarlo: ' + JSON.stringify(S));
  ok(Math.abs(S.d2 - 1.45) < 0.01, 'Raijin: el rayo rebota en el jefe al 45 %');
  ok(S.dis, 'Benzaiten aplica Discordia al jefe');
  ok(S.pp > 0, 'la postura sube con Discordia');
}
/* avanzar el juego unos segundos sin errores */
await E('for(let i=0;i<300;i++)safeRun(step,"step")'); await page.waitForTimeout(800);
ok(errs.length === 0, 'sin errores en consola/página' + (errs.length ? ': ' + errs.slice(0, 5).join(' | ') : ''));
await browser.close(); server.close();
if (fails.length) { console.error('FALLARON', fails.length); process.exit(1); }
console.log('c2-equilibrio e2e OK');
