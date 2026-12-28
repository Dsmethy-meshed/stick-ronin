/* Lo común de las pruebas de salas: servidor del juego, relevo de mentira y móviles simulados. REAL=1 usa los servidores de relevo de verdad */
import { chromium } from 'playwright-core';
import { findChrome, noNet } from './chrome.mjs';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), REAL = !!process.env.REAL, SHOTS = process.env.SHOTS;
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
const b = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--use-gl=angle', '--enable-webgl', '--ignore-gpu-blocklist', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
let bad = 0; const pe = new Set();
export const ok = (c, m, x) => { if (!c) bad++; console.log((c ? '✓ ' : '✗ ') + m + ' · ' + Math.round(performance.now() / 1000) + ' s' + (c ? '' : ' ' + JSON.stringify(x))); };
const kill = setTimeout(() => { console.log('✗ la prueba no acaba'); process.exit(1); }, 150000);
/* servidor de relevo de mentira entre pestañas: reparte por BroadcastChannel; window.__cut corta la cobertura y window.__loss (0-1) pierde mensajes;
   window.__net = { lag, jit, stall } en ms imita los datos móviles (RED); window.__ms = ms por imagen */
const fake = () => {
  const bc = new BroadcastChannel('relevo-falso'), socks = new Set();
  bc.onmessage = (e) => { for (const s of socks) s.push(e.data); };
  window.WebSocket = class {
    constructor(u) { this.u = u; this.readyState = 0; this.bufferedAmount = 0; this.subs = []; setTimeout(() => { if (window.__cut || window.__no && this.u.includes(window.__no)) { this.close(); return; } this.readyState = 1; socks.add(this); this.onopen && this.onopen(); }, 5); }
    out(a) { setTimeout(() => this.readyState === 1 && this.onmessage({ data: new Uint8Array(a).buffer }), 1); }
    push(d) { if (d.u === this.u && this.subs.includes(d.t) && !window.__cut) this.out(d.b); }
    send(x) { const v = new Uint8Array(x); let i = 1; while (v[i] & 128) i++; i++; const T = v[0] & 0xf0;
      if (T === 0x10) this.out([0x20, 2, 0, 0]);
      else if (T === 0x80) { const n = (v[i + 2] << 8) | v[i + 3]; this.subs.push(new TextDecoder().decode(v.subarray(i + 4, i + 4 + n))); this.out([0x90, 3, 0, 1, 0]); }
      else if (T === 0x30 && !window.__cut && !(Math.random() < (window.__loss || 0))) { const n = (v[i] << 8) | v[i + 1]; const d = { u: this.u, t: new TextDecoder().decode(v.subarray(i + 2, i + 2 + n)), b: v.slice() }, N = window.__net; if (!N) { bc.postMessage(d); return; }
        /* datos móviles: retraso, variación y atascos; por TCP nada se adelanta, así que tras un atasco llega todo junto */
        const now = performance.now(); if (now > (this.nx || 0)) { this.nx = now + 900 + Math.random() * 1600; this.sl = now + N.stall * (0.5 + Math.random()); }
        this.due = Math.max(this.due || 0, now + N.lag + Math.random() * N.jit, this.sl || 0); setTimeout(() => bc.postMessage(d), this.due - now); } }
    close() { if (this.readyState === 3) return; this.readyState = 3; socks.delete(this); setTimeout(() => this.onclose && this.onclose(), 1); }
  };
};
/* lo medido el 28 dic 2026 entre dos móviles con datos: 170-200 ms de ida y vuelta, con tirones */
export const RED = { lag: 80, jit: 45, stall: 260 };
const ctx = await b.newContext({ viewport: { width: 412, height: 915 } });
export const open = async (name) => {
  const p = await ctx.newPage(); if (!REAL) await noNet(p);
  p.on('pageerror', (e) => pe.has(e.message) || (pe.add(e.message), ok(false, name + ', error de página: ' + e.message))); if (!REAL) await p.addInitScript(fake);
  await p.addInitScript(() => { localStorage.setItem('stickronin_fjtip', '1'); window.requestAnimationFrame = (f) => setTimeout(() => f(performance.now()), window.__ms || 16); });/* el navegador frena a 2 imágenes por segundo la pestaña que queda tapada */
  await p.goto(`http://127.0.0.1:${srv.address().port}/index.html?relevo=1`); await p.waitForFunction(() => window.__e, null, { timeout: 30000 });
  p.ev = (s) => p.evaluate((s) => window.__e(`(()=>{${s}})()`), s);
  p.till = async (s, ms = 12000) => { try { await p.waitForFunction((s) => window.__e(`!!(${s})`), s, { timeout: ms, polling: 50 }); return true; } catch (_) { return false; } };
  await p.ev(`playerName='${name}';quality=0;${SHOTS ? '' : 'renderer.setPixelRatio(.2);renderer.setPixelRatio=()=>{};'}`);/* sin capturas se dibuja pequeño: la prueba no depende de lo rápido que sea el equipo */
  p.game = async (s) => { const t = await p.ev(`return time`); return p.till(`time>${t + s}`, s * 1000 + 25000); }; return p;
};
export const errs = (p) => p.ev(`const q=window.__errs,l=[...new Set(q.last)].map(x=>x.slice(0,220)),n=q.n;q.n=0;q.last.length=0;return n?[n,l]:[]`);
export const end = async () => { clearTimeout(kill); await b.close(); srv.close(); console.log(bad ? `\n${bad} fallos` : '\nTodo bien'); process.exit(bad ? 1 : 0); };
