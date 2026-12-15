import { describe, it, expect } from 'vitest';
import fs from 'node:fs';

/* La lógica pura de los sellos de calamidad y el altar vive en index.html entre CALAMIDAD:ini y CALAMIDAD:fin */
const html = fs.readFileSync('index.html', 'utf8');
const src = html.slice(html.indexOf('/* CALAMIDAD:ini'), html.indexOf('/* CALAMIDAD:fin */'));
const L = new Function(src + '\nreturn{CAL,CALX,CALI,ALT,calMulOf,calLevel,calAvailOf,calNeed,calSane,calWinOf,altCost,altDmg,altTier,altSane}')();
const ALLB = L.CAL.reduce((a, s) => a | s.b, 0);

describe('sellos de calamidad', () => {
  it('son 10, con bits distintos, y los 3 viejos conservan 1, 2 y 4', () => {
    expect(L.CAL.length).toBe(10);
    expect(new Set(L.CAL.map((s) => s.b)).size).toBe(10);
    expect(L.CAL.slice(0, 3).map((s) => [s.id, s.b])).toEqual([['viento', 1], ['hierro', 2], ['sangre', 4]]);
    expect(L.CAL.slice(0, 3).map((s) => s.m)).toEqual([.3, .4, .5]);
  });
  it('el botín sube con cada sello y tiene tope', () => {
    expect(L.calMulOf(0)).toBe(1);
    expect(L.calMulOf(1)).toBeCloseTo(1.3);
    expect(L.calMulOf(7)).toBeCloseTo(2.2);
    expect(L.calMulOf(ALLB)).toBe(L.CALX.cap);
    for (const s of L.CAL) expect(L.calMulOf(s.b)).toBeGreaterThan(1);
    expect(L.calLevel(ALLB)).toBe(10);
    expect(L.calLevel(5)).toBe(2);
  });
  it('sin nodos del árbol no hay tabla; con ellos se abren uno a uno al ganar', () => {
    expect(L.calAvailOf(() => false, 9)).toBe(0);
    const only1 = (id) => id === 'nan1';
    expect(L.calAvailOf(only1, 0)).toBe(1);
    expect(L.calAvailOf(only1, 1)).toBe(1 | 8);
    expect(L.calAvailOf(only1, 2)).toBe(1 | 8 | 16);
    const all = () => true;
    expect(L.calAvailOf(all, 0)).toBe(7);
    expect(L.calAvailOf(all, 7)).toBe(ALLB);
    expect(L.calAvailOf(all, 99)).toBe(ALLB);
    expect(L.calNeed(3)).toBe(1);
    expect(L.calNeed(9)).toBe(7);
  });
  it('ganar sube el nivel y el sello dorado de las armas, nunca los baja', () => {
    const c = L.calSane();
    expect(L.calWinOf(c, 0, ['katana'])).toBe(false);
    expect(L.calWinOf(c, 3, ['katana', 'yumi'])).toBe(true);
    expect(c).toEqual({ max: 3, w: { katana: 3, yumi: 3 } });
    expect(L.calWinOf(c, 2, ['katana'])).toBe(false);
    expect(L.calWinOf(c, 5, ['nito'])).toBe(true);
    expect(c.max).toBe(5);
    expect(c.w.katana).toBe(3);
  });
  it('las partidas viejas cargan: META sin cal, o con basura', () => {
    expect(L.calSane(undefined)).toEqual({ max: 0, w: {} });
    expect(L.calSane('x')).toEqual({ max: 0, w: {} });
    expect(L.calSane({ max: 99, w: { katana: 4, mal: -2, raro: 'z' } })).toEqual({ max: 10, w: { katana: 4 } });
    expect(L.altSane(null)).toEqual({ w: {}, om: null });
    expect(L.altSane({ w: { katana: 3.9, x: 0 }, om: 'raijin' })).toEqual({ w: { katana: 3 }, om: 'raijin' });
  });
  it('un RUN viejo con bits 1/2/4 sigue dando su botín de siempre', () => {
    expect(L.calMulOf(1 | 2 | 4)).toBeCloseTo(2.2);
  });
});

describe('altar de kintsugi', () => {
  it('el coste crece sin fin y pide 印 cada 5.º rango', () => {
    let prev = 0;
    for (let r = 0; r < 60; r++) { const c = L.altCost(r); expect(c.g).toBeGreaterThan(prev); prev = c.g; }
    expect(L.altCost(0)).toEqual({ g: 300, t: 6 });
    expect(Object.keys(L.altCost(1))).toContain('r');
    expect(Object.keys(L.altCost(2))).toContain('s');
    expect(L.altCost(4).h).toBe(2);
    expect(L.altCost(3).h).toBeUndefined();
  });
  it('el daño es +0,5 % por rango con tope de +10 %', () => {
    expect(L.altDmg(0)).toBe(0);
    expect(L.altDmg(1)).toBeCloseTo(.005);
    expect(L.altDmg(20)).toBeCloseTo(.1);
    expect(L.altDmg(500)).toBeCloseTo(.1);
  });
  it('la tinta cambia de oro a carmesí y a obsidiana', () => {
    expect([0, 2, 3, 9, 10, 24, 25, 99].map(L.altTier)).toEqual([0, 0, 1, 1, 2, 2, 3, 3]);
  });
  it('el omamori cuesta 15 角, 15 霊 o 10 桜', () => {
    expect(L.ALT.om).toEqual({ t: 15, r: 15, s: 10 });
  });
});
