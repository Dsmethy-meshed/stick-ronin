import { describe, it, expect, vi } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { sellar, sello } from '../../scripts/sellar.mjs';
import { wanted, mixed, hack, at, start, LIM } from '../../src/engine/sello.js';

const SHA = 'a'.repeat(40), PAGES = ['index.html', 'editor.html', 'editor-arcos.html', 'editor-cascadeur.html', 'modelo.html', 'shaders.html'];

describe('archivos sellados', () => {
  it('cada archivo lleva la huella de su contenido y las páginas piden esa (si falla: npm run sellar)', () => { expect(sellar(process.cwd(), { write: false })).toEqual([]); });
  it('todas las páginas lo comprueban al final y se paran si faltan archivos', () => {
    for (const p of PAGES) {
      const s = fs.readFileSync(p, 'utf8'), src = [...s.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]);
      expect(src.at(-1).startsWith('engine/sello.js?v='), p).toBe(true); expect(s, p).toMatch(/<script>\r?\njuego:\{if\(window\.SRPARA\)break juego;/); expect(wanted(src).length, p).toBe(src.filter((u) => !/^https:/.test(u)).length);
    }
  });
  it('Sentry recibe la versión del juego antes de que cargue', () => { const s = fs.readFileSync('index.html', 'utf8'), v = /const GAME_VER='([^']+)'/.exec(s)[1]; expect(s).toContain(`window.GAME_VER_TAG='${v}'`); expect(s.indexOf('window.GAME_VER_TAG=')).toBeLessThan(s.indexOf('Sentry.init')); });
  it('al cambiar un archivo cambia su huella en todas las páginas, y los finales de línea de Windows no cuentan', () => {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'sello-')), w = (f, s) => fs.writeFileSync(path.join(d, f), s), r = (f) => fs.readFileSync(path.join(d, f), 'utf8');
    try {
      for (const f of ['models', 'engine']) fs.mkdirSync(path.join(d, f));
      w('index.html', `<script>window.GAME_VER_TAG='0'</script><script src="engine/a.js?v=1"></script><script src="models/zmodel.js?v=1"></script>const GAME_VER='9.1'`); w('editor.html', '<script src="engine/a.js?v=7"></script>');
      w('engine/a.js', 'uno();\ndos();\n'); w('models/zmodel.js', "const AV='x';\n"); w('models/b.glb', 'malla'); w('models/b_rig.json', '{\n}');
      expect(sellar(d, { write: false }).length).toBeGreaterThan(3); expect(r('editor.html')).toContain('?v=7');/* mirar no escribe */
      sellar(d); expect(sellar(d)).toEqual([]);
      const v = /a\.js\?v=([0-9a-f]{8})/.exec(r('index.html'))[1], av = /AV='(\w+)'/.exec(r('models/zmodel.js'))[1];
      expect(r('editor.html')).toContain(`a.js?v=${v}`); expect(r('engine/a.js').split('\n')[0]).toContain(`["engine/a.js"]="${v}"`); expect(r('index.html')).toContain("GAME_VER_TAG='9.1'");
      w('engine/a.js', r('engine/a.js').replace(/\n/g, '\r\n')); expect(sellar(d, { write: false })).toEqual([]); expect(sello('a\r\nb')).toBe(sello('a\nb'));
      w('engine/a.js', r('engine/a.js').replace('dos', 'tres')); expect(sellar(d, { write: false }).length).toBe(3);/* él y las dos páginas */ sellar(d); expect(r('editor.html')).not.toContain(v); expect(r('engine/a.js')).toMatch(/\r\n/);
      w('models/b.glb', 'otra malla'); sellar(d); expect(r('models/zmodel.js')).not.toContain(av);/* un modelo nuevo cambia zmodel.js y con él las páginas */
      expect(sellar(d)).toEqual([]); expect(r('engine/a.js').match(/globalThis\.SRV\|\|/g).length).toBe(1);
    } finally { fs.rmSync(d, { recursive: true, force: true }); }
  });
});

/* una página de mentira: qué archivos pide, cuáles han llegado y dónde está */
function page(url, { have = {}, store = new Map(), noStore = false, sha = SHA } = {}) {
  const u = new URL(url), log = [], el = () => ({ style: {}, children: [{}, {}, {}], setAttribute() {}, append() {} });
  const W = { SRV: have, log, document: { scripts: ['https://js-de.sentry-cdn.com/x.min.js', 'engine/a.js?v=11111111', 'engine/b.js?v=22222222', null].map((s) => ({ getAttribute: () => s })), getElementById: () => null, createElement: el, body: { appendChild() { log.push('aviso'); } } },
    location: { hostname: u.hostname, pathname: u.pathname, search: u.search, hash: u.hash, href: u.href, replace: (x) => log.push('ir ' + x), reload: () => log.push('recarga') },
    setTimeout: (f, t) => { log.push('espera ' + t); if (t < 8000 || t > 8000) f(); return 1; }, clearTimeout() {},
    fetch: (x) => (/api\.github/.test(x) ? (sha ? Promise.resolve({ text: async () => sha + '\n' }) : Promise.reject(new Error('sin red'))) : (log.push('pide ' + x), Promise.resolve({ arrayBuffer: async () => null }))) };
  Object.defineProperty(W, 'sessionStorage', { get() { if (noStore) throw new Error('prohibido'); return { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: (k) => store.delete(k) }; } });
  return W;
}
const good = { 'engine/a.js': '11111111', 'engine/b.js': '22222222' }, half = { 'engine/a.js': '11111111', 'engine/b.js': '99999999' }, tick = () => new Promise((r) => setTimeout(r, 0));
const WEB = 'https://dsmethy-meshed.github.io/stick-ronin/', HACK = 'https://raw.githack.com/u/r/dev/index.html';

describe('al arrancar', () => {
  it('compara lo que pide la página con lo que declara cada archivo', () => {
    const w = wanted(['engine/a.js?v=11111111', 'https://x.com/b.js?v=22222222', 'engine/c.js', null]); expect(w).toEqual([['engine/a.js', '11111111']]);
    expect(mixed(w, good)).toEqual([]); expect(mixed(w, {}).length).toBe(1); expect(mixed(w, undefined).length).toBe(1);/* un archivo de antes del sello no declara nada */
  });
  it('githack: entiende la dirección y cambia solo la rama', () => {
    const h = hack('raw.githack.com', '/u/r/dev/index.html'); expect(h).toEqual({ user: 'u', repo: 'r', ref: 'dev', file: 'index.html', pinned: false }); expect(hack('x.github.io', '/r/index.html')).toBe(null); expect(hack('malgithack.com', '/u/r/dev/index.html')).toBe(null);
    expect(at(h, SHA, '?bc=1', '#z', 'dev')).toBe(`/u/r/${SHA}/index.html?bc=1&rama=dev#z`); expect(at(h, 'dev', '?rama=dev', '')).toBe('/u/r/dev/index.html');
  });
  it('con todo igual arranca sin más', () => { for (const u of [WEB, HACK]) { const W = page(u, { have: good }); expect(start(W)).toBe('ok'); expect(W.SRPARA).toBe(undefined); expect(W.log).toEqual([]); } });
  it('en local nunca se para: solo lo dice por consola', () => { const q = vi.spyOn(console, 'warn').mockImplementation(() => {}), W = page('http://127.0.0.1:8000/index.html', { have: half }); expect(start(W)).toBe('local'); expect(W.SRPARA).toBe(undefined); expect(q.mock.calls[0][0]).toContain('engine/b.js'); q.mockRestore(); });
  it('githack a medias: salta a la confirmación, y ahí arranca; al recargarla vuelve a la rama', async () => {
    const store = new Map(), W = page(HACK, { have: half, store }); expect(start(W)).toBe('salto'); expect(W.SRPARA).toBe('engine/b.js'); await tick(); expect(W.log).toContain(`ir /u/r/${SHA}/index.html?rama=dev`);
    const to = `https://raw.githack.com/u/r/${SHA}/index.html?rama=dev`, X = page(to, { have: good, store }); expect(start(X)).toBe('ok'); expect(X.SRPARA).toBe(undefined);
    const Y = page(to, { have: good, store }); expect(start(Y)).toBe('rama'); expect(Y.log).toEqual(['ir /u/r/dev/index.html']); expect(Y.SRPARA).toBeTruthy();
    const Z = page(`https://raw.githack.com/u/r/${SHA}/index.html`, { have: good }); expect(start(Z)).toBe('ok');/* un enlace a una confirmación, puesto a mano, se respeta */
  });
  it('si GitHub no contesta, o en la web oficial, pide los archivos sin caché y recarga', async () => {
    for (const u of [WEB, HACK]) { const W = page(u, { have: half, sha: '' }); start(W); await tick(); await tick(); expect(W.log).toContain('aviso'); expect(W.log).toContain('pide engine/b.js?v=22222222'); expect(W.log).toContain('pide ' + u); expect(W.log.at(-1)).toBe('recarga'); }
  });
  it('no recarga sin fin: a las LIM veces arranca con lo que hay y lo deja apuntado para Sentry', () => {
    const q = vi.spyOn(console, 'warn').mockImplementation(() => {}), store = new Map(), r = []; for (let i = 0; i <= LIM; i++) { const W = page(WEB, { have: half, store }); r.push(start(W)); if (i === LIM) { expect(W.SRPARA).toBe(undefined); expect(W.SRMAL).toBe('engine/b.js'); } } expect(r).toEqual([...Array(LIM).fill('recarga'), 'tope']);
    const W = page(WEB, { have: half, noStore: true }); expect(start(W)).toBe('tope'); expect(W.SRPARA).toBe(undefined); q.mockRestore();
  });
});
