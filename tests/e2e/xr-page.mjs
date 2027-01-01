/* Abre el juego dentro de la Mesa AR (emulador de Quest 3 IWER + sala sintética), con el tablero ya puesto y una partida en marcha.
   ev(js) = código del juego; init = código que corre antes que el juego, con las gafas ya emuladas. Necesita `iwer` y `@iwer/sem` (IWER_DIR). Lo usa verify-xr-efectos.mjs */
import { chromium } from 'playwright-core';
import { findChrome } from './chrome.mjs';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.json': 'application/json', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ttf': 'font/ttf' };
export async function openAR({ root = path.resolve(here, '../..'), query = 'ar=1', viewport = { width: 1280, height: 720 }, init = '' } = {}) {
  const NM = path.join(process.env.IWER_DIR || root, 'node_modules'), read = (f) => fs.readFileSync(path.join(NM, f), 'utf8');
  const server = http.createServer((q, r) => {
    let rel = decodeURIComponent((q.url || '/').split('?')[0]); if (rel === '/') rel = '/index.html'; const f = path.join(root, rel);
    if (!f.startsWith(path.resolve(root)) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    let d = fs.readFileSync(f); if (rel === '/index.html') { const h = 'requestAnimationFrame(frame);', s = d.toString().replace(/\r\n/g, '\n'), i = s.lastIndexOf(h); if (i < 0) throw Error('sin gancho en index.html'); d = s.slice(0, i) + 'window.__e=x=>eval(x);' + s.slice(i); }
    r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(d);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--ignore-gpu-blocklist', '--enable-gpu'] }), p = await browser.newPage({ viewport }), errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/Sentry|favicon|peerjs|net::ERR|Failed to load resource|script\.google/i.test(m.text())) errs.push(m.text().slice(0, 300)); });
  await p.addInitScript({ content: read('iwer/build/iwer.min.js') + '\n' + read('@iwer/sem/build/iwer-sem.min.js') + `
    localStorage.setItem('stickronin_name','XR');localStorage.setItem('stickronin_fjtip','1');
    const d=new IWER.XRDevice(IWER.metaQuest3);d.installRuntime({forceInstall:true});d.ipd=0.063;window.__xrd=d;
    d.installSEM(IWER_SEM.SyntheticEnvironmentModule);d.sem.loadEnvironment(${read('@iwer/sem/captures/living_room.json')});
${init}` });
  await p.goto(`http://127.0.0.1:${server.address().port}/index.html?${query}`, { waitUntil: 'load' }); await p.waitForFunction(() => window.XRS && document.getElementById('bAR'), null, { timeout: 30000 }); await p.waitForTimeout(600);
  const ev = (s) => p.evaluate((s) => window.__e(`(()=>{${s}})()`), s);
  const frames = async (n) => { const f = await p.evaluate(() => XRS.frames || 0); await p.waitForFunction((t) => (XRS.frames || 0) >= t, f + n, { timeout: 60000 }); };
  const look = (q, at) => p.evaluate(([q, at]) => { const o = q === 'head' ? window.__xrd : window.__xrd.controllers.right, c = o.position, d = [at[0] - c.x, at[1] - c.y, at[2] - c.z], h = Math.hypot(d[0], d[2]), y = Math.atan2(-d[0], -d[2]) / 2, x = Math.atan2(d[1], h) / 2; o.quaternion.set(Math.sin(x) * Math.cos(y), Math.cos(x) * Math.sin(y), -Math.sin(x) * Math.sin(y), Math.cos(x) * Math.cos(y)); }, [q, at]);
  const trig = async (v) => { await p.evaluate((v) => window.__xrd.controllers.right.updateButtonValue('trigger', v), v); await frames(4); };
  await p.evaluate(() => { const d = window.__xrd; d.position.set(0, 1.6, 0); d.quaternion.set(-0.2588, 0, 0, 0.9659); d.controllers.right.position.set(0.2, 1.2, -0.3); d.controllers.left.position.set(-0.2, 1.2, -0.3); });
  await p.click('#bAR'); await p.waitForFunction(() => XRS.on && XRS.stage === 'aim', null, { timeout: 30000 }); await frames(6);
  const S = (await p.evaluate(() => { const z = XRS.rig.getObjectByName('XR_ZONE'); return z.position.toArray(); }));
  await look('hand', [S[0] - 0.4, S[1], S[2] - 0.3]); await frames(4); await trig(1); await look('hand', [S[0] + 0.5, S[1], S[2] + 0.45]); await frames(6); await trig(0);
  await p.waitForFunction(() => XRS.stage === 'confirm', null, { timeout: 20000 }); await frames(10);
  const m = await p.evaluate(() => XRS.menuPoint(0)); await p.evaluate((m) => window.__xrd.controllers.right.position.set(m.p[0] + m.n[0] * 0.38 + 0.12, m.p[1] - 0.12, m.p[2] + m.n[2] * 0.38), m); await look('hand', m.p); await frames(5); await trig(1); await trig(0);
  await p.waitForFunction(() => !XRS.placing, null, { timeout: 20000 });
  await ev(`updateWaves=()=>{};/* sin oleadas: al vaciar la calle saldrían las cartas y taparían la mesa */startGame();kgHide();state='play';waveQueue=0;waveBreak=0;P.inv=1e9`); await p.waitForTimeout(300); await ev(`kgHide();state='play';waveSpawnT=yokaiT=spiderT=raidT=1e9;P.inv=1e9`); await frames(20);
  /* la cabeza, a esta distancia del centro del tablero y mirándolo */
  const head = async (up = 0.5, back = 0.6) => { const b = await p.evaluate(() => XRS.board.pos); await p.evaluate(([b, up, back]) => window.__xrd.position.set(b[0], b[1] + up, b[2] + back), [b, up, back]); await look('head', b); await frames(4); };
  return { p, ev, frames, look, head, errs, close: async () => { await browser.close(); server.close(); } };
}
