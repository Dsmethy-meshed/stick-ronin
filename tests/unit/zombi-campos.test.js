import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/* Todos los zombis nacen con los mismos campos y en el mismo orden (Z0): así el navegador los lee por la vía rápida (27 dic 2026). */
const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const z0 = html.match(/^const Z0=\{(.*)\};$/m);
const fields = z0 ? z0[1].split(',').map((f) => f.split(':')) : [];
const cut = (a, b) => { const i = html.indexOf(a); return html.slice(i, html.indexOf(b, i)); };

describe('campos de los zombis', () => {
  it('Z0 va lo primero al crear un zombi, sin repetir campos y todos vacíos', () => {
    expect(fields.length).toBeGreaterThan(60);
    expect(new Set(fields.map((f) => f[0])).size).toBe(fields.length);
    expect(fields.every((f) => f[1] === 'undefined')).toBe(true);
    expect(html).toContain('zs.push({...Z0,...mkVariety(mini),zid:ZID');
  });
  it('ninguna función del movimiento de los zombis les añade un campo que no tengan desde que nacen', () => {
    const born = cut('function addZombie(', '\n}') + cut('function mkVariety(', '\n}');
    const has = new Set([...fields.map((f) => f[0]), ...[...born.matchAll(/[{,]([a-zA-Z_]\w*)(?=[:,}])/g)].map((m) => m[1])]);
    const code = cut('function forZ(e){', '\n/* ') + cut('function forEdge(e)', '\n/* pared') + cut('function wSlide(', '\n/* (22 dic') + cut('function navStep(', '\n/* ') + cut('function updateZombies(){', '\n}\n');
    const set = new Set([...code.matchAll(/\be\.([a-zA-Z_]\w*)\s*(?:[-+*/]?=(?!=)|\+\+|--)/g)].map((m) => m[1]));
    expect(set.size).toBeGreaterThan(40);
    expect([...set].filter((k) => !has.has(k))).toEqual([]);
  });
});
