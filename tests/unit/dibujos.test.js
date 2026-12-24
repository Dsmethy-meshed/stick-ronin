import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { parseAst } from 'rollup/parseAst';
import { treeLayout, treeAt, TREE_DEF, tileLayout, shopLayout, chestLayout, pokeStep } from '../../src/engine/xr-table.js';

const K = /[\u3040-\u30ff\u3400-\u9fff\u3005]/g;
const html = fs.readFileSync('index.html', 'utf8');
const have = new Set([...fs.readFileSync('tools/iconos/dibujos.py', 'utf8').matchAll(/\bD\('(.)'/g)].map((m) => m[1]));
let js = '';
for (const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) if (m[1].length > js.length) js = m[1];

/* cmap de la fuente: qué caracteres trae de verdad */
function glyphs(file) {
  const b = fs.readFileSync(file), n = b.readUInt16BE(4), out = new Set();
  for (let i = 0; i < n; i++) {
    const p = 12 + i * 16;
    if (b.toString('latin1', p, p + 4) !== 'cmap') continue;
    const c = b.readUInt32BE(p + 8) + 12, k = b.readUInt16BE(c + 6) / 2;
    for (let j = 0; j < k; j++) out.add(String.fromCharCode(b.readUInt16BE(c + 14 + j * 2)));
  }
  return out;
}

describe('la interfaz no enseña kanji: cada uno es un dibujo', () => {
  it('todo kanji de los textos tiene su dibujo', () => {
    const miss = new Set();
    (function w(n) {
      if (!n || typeof n !== 'object') return;
      if (Array.isArray(n)) return n.forEach(w);
      const v = n.type === 'Literal' && typeof n.value === 'string' ? n.value : n.type === 'TemplateElement' ? n.value.raw : '';
      for (const c of v.match(K) || []) if (!have.has(c)) miss.add(c);
      for (const k in n) if (k !== 'start' && k !== 'end') w(n[k]);
    })(parseAst(js));
    const page = html.replace(js, '').replace(/<!--[\s\S]*?-->|\/\*[\s\S]*?\*\//g, '');
    for (const c of page.match(K) || []) if (!have.has(c)) miss.add(c);
    expect([...miss]).toEqual([]);
  });
  it('los términos del juego van en español (armas, dioses y jefes conservan su nombre)', () => {
    const bad = /\b(Shinpō|SHINPŌ|Kihon|Henge|HENGE|Omiki|OMIKI|Kamon|kamon|kami|KAMI|toishi|Toishi|Musubi|MUSUBI|tatari|yokai|Yokai|Shinigami)\b| tama\b/, out = [];
    (function w(n) {
      if (!n || typeof n !== 'object') return;
      if (Array.isArray(n)) return n.forEach(w);
      const v = n.type === 'Literal' && typeof n.value === 'string' ? n.value : n.type === 'TemplateElement' ? n.value.raw : '';
      const u = v.replace(/<[^>]*>|^[^<]*">/g, ' ');
      if (/[^\w-]/.test(v.trim()) || /^[A-Z]/.test(v)) if (bad.test(u)) out.push(u.match(new RegExp('.{0,30}(?:' + bad.source + ')'))[0]);
      for (const k in n) if (k !== 'start' && k !== 'end') w(n[k]);
    })(parseAst(js));
    expect(out).toEqual([]);
  });
  it('la fuente publicada está al día con los dibujos', () => {
    const g = glyphs('assets/fonts/sr-dibujos.ttf');
    expect([...have].filter((c) => !g.has(c))).toEqual([]);
  });
});

const hit = (a, b) => a.x < b.x + b.w - 1e-6 && b.x < a.x + a.w - 1e-6 && a.y < b.y + b.h - 1e-6 && b.y < a.y + a.h - 1e-6;
const inside = (r, L) => r.x >= -L.W / 2 && r.x + r.w <= L.W / 2 && r.y >= -L.H / 2 && r.y + r.h <= L.H / 2;
function clean(L) {
  const R = L.rects.filter((r) => r && r.vis);
  for (const r of R) expect(inside(r, L), JSON.stringify(r)).toBe(true);
  for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) expect(hit(R[i], R[j]), i + '×' + j).toBe(false);
  return R.length;
}

describe('árbol de la Mesa AR', () => {
  const nodes = [...js.matchAll(/N_\('(.)',(\d),(\d),'(\w+)'/g)].map((m) => ({ kind: 'node', b: 'fvltkbc'.indexOf(m[1]), r: +m[2], c: +m[3] }));
  it('las 62 habilidades y los botones caben sin pisarse', () => {
    expect(nodes.length).toBe(62);
    const L = treeLayout([...nodes, { slot: 'back' }, { slot: 'logros' }, { slot: 'off' }, { slot: 'leaf' }, { slot: 'buy' }]);
    expect(L.rects.every(Boolean)).toBe(true);
    const c = L.rects.slice(0, 62).map((r) => [r.x + r.w / 2, r.y + r.h / 2, r.w / 2]);
    for (let i = 0; i < 62; i++) for (let j = i + 1; j < 62; j++) expect(Math.hypot(c[i][0] - c[j][0], c[i][1] - c[j][1])).toBeGreaterThan((c[i][2] + c[j][2]) * 0.86);
    for (const r of L.rects) expect(inside(r, L)).toBe(true);
    for (const r of L.rects.slice(0, 62)) for (const q of L.rects.slice(62)) expect(hit(r, q)).toBe(false);
    clean({ ...L, rects: L.rects.slice(62) });
  });
  it('crece desde el tronco: cada fila más lejos del pie', () => {
    const y0 = -TREE_DEF.H / 2 + TREE_DEF.base;
    for (let b = 0; b < 7; b++) for (let r = 1; r < 5; r++) {
      const d = (q) => Math.hypot(q.x, q.y - y0);
      expect(d(treeAt(b, r, 1))).toBeGreaterThan(d(treeAt(b, r - 1, 1)));
    }
  });
});

describe('menús de la Mesa AR: nada se pisa ni se sale', () => {
  it('casillas, también desplazadas, con el botón fijo a la vista', () => {
    const items = [...Array(18)].map(() => ({ kind: 'tile', r: 'a', per: 6 })).concat([...Array(7)].map(() => ({ kind: 'btn' })), [{ kind: 'btn', primary: true, pin: true }]);
    for (const s of [0, 0.1, 9]) {
      const L = tileLayout(items, s);
      clean(L);
      expect(L.rects[items.length - 1].vis).toBe(true);
    }
  });
  it('un panel que se abre encima de la mano no se pulsa solo; hay que apartarla y volver por delante', () => {
    const st = { armed: false };
    expect(pokeStep(st, 0, true)).toBe(false);
    expect(pokeStep(st, -0.1, true)).toBe(false);
    expect(pokeStep(st, 0, true)).toBe(false);
    expect(pokeStep(st, 0.05, true)).toBe(false);
    expect(pokeStep(st, 0, true)).toBe(true);
  });
});
