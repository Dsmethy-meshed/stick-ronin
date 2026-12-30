import { describe, it, expect } from 'vitest';
import fs from 'node:fs';

const head = fs.readFileSync('index.html', 'utf8').split('</title>')[1].split('<style>')[0], U = 'https://dsmethy-meshed.github.io/stick-ronin/';
const meta = (k) => (head.match(new RegExp(`<meta (?:name|property)="${k}" content="([^"]*)"`)) || [])[1];
const png = (f) => { const b = fs.readFileSync(f); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
/* tamaño de un JPG: se salta bloques hasta el que trae alto y ancho */
const jpg = (f) => { const b = fs.readFileSync(f); for (let i = 2; i < b.length;) { const m = b[i + 1], l = b.readUInt16BE(i + 2); if (m >= 0xc0 && m <= 0xc3) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)]; i += 2 + l; } };

describe('el enlace al compartirlo', () => {
  it('tiene título, frase corta e imagen con dirección completa', () => {
    for (const k of ['og:title', 'og:description', 'og:url', 'og:image', 'og:image:alt', 'twitter:card']) expect(meta(k), k).toBeTruthy();
    expect(meta('description').length).toBeLessThan(160); expect(meta('og:title').length).toBeLessThan(65); expect(meta('og:url')).toBe(U); expect(meta('og:image').startsWith(U)).toBe(true);
  });
  it('la imagen existe, mide 1200 × 630 y pesa menos de 300 KB', () => { const f = meta('og:image').slice(U.length); expect(jpg(f)).toEqual([+meta('og:image:width'), +meta('og:image:height')]); expect(fs.statSync(f).size).toBeLessThan(300e3); });
  it('los iconos existen y son cuadrados', () => { for (const [, f] of head.matchAll(/<link rel="(?:icon|apple-touch-icon)"[^>]*href="([^"]+)"/g)) { const [w, h] = png(f); expect(w).toBe(h); expect(f).toContain(String(w)); expect(fs.statSync(f).size).toBeLessThan(60e3); } });
});
