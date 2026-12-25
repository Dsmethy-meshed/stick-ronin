/* Abre editor.html y/o index.html con un gancho para leer su estado (lo usan las pruebas del editor). */
import { chromium } from 'playwright-core';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { findChrome, noNet } from './chrome.mjs';

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const MIME = { html: 'text/html; charset=utf-8', js: 'application/javascript', json: 'application/json', wasm: 'application/wasm', css: 'text/css', mp3: 'audio/mpeg' };
const HOOK = { 'index.html': 'requestAnimationFrame(frame)', 'editor.html': 'requestAnimationFrame(loop);\n\n}', 'modelo.html': 'window.__S=S;' };

export async function open() {
  const srv = http.createServer((q, r) => {
    const p = decodeURIComponent(q.url.split('?')[0]), f = path.join(root, p === '/' ? 'index.html' : p), h = HOOK[path.basename(f)];
    fs.readFile(f, (e, d) => {
      if (e) { r.writeHead(404); r.end(); return; }
      if (h) { const s = d.toString().replace(/\r\n/g, '\n'), i = s.lastIndexOf(h); if (i < 0) throw Error('sin gancho en ' + f); d = s.slice(0, i) + 'window.__e=x=>eval(x);' + s.slice(i); }
      r.writeHead(200, { 'content-type': MIME[f.split('.').pop()] || 'application/octet-stream' }); r.end(d);
    });
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const b = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--use-gl=angle', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const errs = [];
  async function page(name, { store = {}, ...opt } = {}) {
    const c = await b.newContext({ viewport: { width: 412, height: 915 }, ...opt }), p = await c.newPage(); await noNet(p);
    p.on('pageerror', (e) => errs.push(name + ': ' + e.message));
    await p.addInitScript((s) => { if (!localStorage.getItem('__t')) { localStorage.setItem('__t', '1'); for (const k in s) localStorage.setItem(k, s[k]); } }, { stickronin_name: 'Prueba', stickronin_fjtip: '1', ...store });
    await p.goto(`http://127.0.0.1:${srv.address().port}/${name}`); await p.waitForFunction(() => window.__e, null, { timeout: 60000 });
    p.ev = (s) => p.evaluate((s) => window.__e(`(()=>{${s}})()`), s);
    return p;
  }
  return { page, errs, close: async () => { await b.close(); srv.close(); } };
}

export function checker() {
  let bad = 0;
  return { ok: (c, m, x) => { if (!c) bad++; console.log((c ? '✓ ' : '✗ ') + m + (c || x === undefined ? '' : ' ' + JSON.stringify(x))); }, end: () => { console.log(bad ? `\n${bad} fallo(s)` : '\nTodo bien'); process.exit(bad ? 1 : 0); } };
}
