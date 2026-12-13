import { describe, it, expect } from 'vitest';
import { BENCH_DEF, RUB_DEF, benchLayout, pickLayout, rubStep, hammerStep, menuPose, gridNav, pickRect } from '../../src/engine/xr-table.js';

const K = (...k) => k.map((kind) => ({ kind }));
const FULL = K('btn', 'tab', 'tab', 'blade', 'stone', 'stone', 'stone', 'stone', 'steel', 'merge', 'merge');
const apart = (R) => R.every((a, i) => R.every((b, j) => i >= j || a.x + a.w <= b.x + 1e-9 || b.x + b.w <= a.x + 1e-9 || a.y + a.h <= b.y + 1e-9 || b.y + b.h <= a.y + 1e-9));
const inside = (L) => L.rects.every((r) => r.x >= -L.W / 2 && r.x + r.w <= L.W / 2 + 1e-9 && r.y >= -L.H / 2 && r.y + r.h <= L.top + 1e-9);
const blade = { x: -0.25, y: 0, w: 0.5, h: 0.2 };

describe('banco de forja', () => {
  it('todo cabe, sin solaparse, y cada cosa se puede tocar', () => {
    for (const items of [FULL, K('btn', 'tab', 'blade', 'stone', 'stone', 'stone', 'stone')]) {
      const L = benchLayout(items);
      expect(apart(L.rects) && inside(L)).toBe(true);
      expect(Math.min(...L.rects.map((r) => Math.min(r.w, r.h)))).toBeGreaterThan(0.04); // dedo
      L.rects.forEach((r, i) => expect(pickRect(L.rects, r.x + r.w / 2, r.y + r.h / 2)).toBe(i));
    }
  });
  it('el banco mide igual con o sin piedras para juntar: nada salta de sitio', () => {
    const a = benchLayout(FULL),
      b = benchLayout(FULL.slice(0, 9));
    expect(a.H).toBe(b.H);
    expect(a.rects[4]).toEqual(b.rects[4]);
  });
  it('con el stick: de la piedra hacia arriba se llega a la hoja', () => {
    const L = benchLayout(FULL);
    expect(gridNav(L.rects, 6, 'u')).toBe(3);
  });
  it('la tarjeta del suelo cabe con 2 a 4 botones y sale a tu derecha', () => {
    for (let n = 2; n < 5; n++) {
      const L = pickLayout([{ kind: 'info' }, ...K(...Array(n).fill('btn'))]);
      expect(apart(L.rects) && inside(L)).toBe(true);
    }
    const p = menuPose([0, 1.6, 0], [0, 0.8, -1], { dist: 0.44, drop: 0.36, side: 0.62 });
    expect(p.pos[0]).toBeGreaterThan(0.2);
    expect(p.pos[2]).toBeLessThan(0);
  });
});

describe('frotar la piedra', () => {
  const rub = (st, cm, z = 0.02) => {
    let done = 0,
      x = -0.1,
      d = 0.01;
    for (let i = 0; i < cm; i++) {
      x += d;
      if (Math.abs(x) > 0.1) d = -d;
      if (rubStep(st, [x, 0.1, z], blade).done) done++;
    }
    return done;
  };
  it('un vaivén de unos 32 cm gasta una sola piedra, aunque sigas frotando', () => {
    expect(rub({}, 25)).toBe(0);
    expect(rub({}, 200)).toBe(1);
  });
  it('apartarla y volver permite otra', () => {
    const st = {};
    expect(rub(st, 60)).toBe(1);
    rubStep(st, [0, 0.1, 0.3], blade);
    expect(rub(st, 60)).toBe(1);
  });
  it('lejos de la hoja o quieta encima no gasta; un salto del seguimiento tampoco', () => {
    expect(rub({}, 200, RUB_DEF.z + 0.02)).toBe(0);
    const st = {};
    for (let i = 0; i < 300; i++) expect(rubStep(st, [0, 0.1, 0.01], blade).done).toBe(false);
    const s2 = {};
    rubStep(s2, [-0.2, 0.1, 0], blade);
    expect(rubStep(s2, [0.2, 0.1, 0], blade).k).toBe(0);
  });
});

describe('martillo', () => {
  const swing = (st, v, x = 0, from = 0.2, to = -0.02) => {
    let n = 0;
    for (let z = from; z > to; z -= v / 72) if (hammerStep(st, [x, 0.1, z], blade, 1 / 72)) n++;
    return n;
  };
  it('un golpe cuenta una vez y hay que levantarlo para volver a dar', () => {
    const st = {};
    expect(swing(st, 1.5)).toBe(1);
    expect(swing(st, 1.5, 0, 0.03)).toBe(0);
    expect(swing(st, 1.5)).toBe(1);
  });
  it('apoyarlo despacio o fuera de la hoja no golpea', () => {
    expect(swing({}, 0.15)).toBe(0);
    expect(swing({}, 1.5, 0.4)).toBe(0);
  });
});
void BENCH_DEF;
