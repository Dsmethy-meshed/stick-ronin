import { describe, it, expect } from 'vitest';
import { MENU_DEF, menuLayout, scrollToShow, qrot, toPanel, rayPanel, pickRect, gridNav, pokeStep, menuPose } from '../../src/engine/xr-table.js';

const cards = (n) => Array.from({ length: n }, () => ({ kind: 'card' }));
const btns = (n) => Array.from({ length: n }, () => ({ kind: 'btn' }));
const ctr = (r) => [r.x + r.w / 2, r.y + r.h / 2];
const qy = (a) => [0, Math.sin(a / 2), 0, Math.cos(a / 2)];

describe('menuLayout', () => {
  it('3 cartas de bendición en una fila, centradas, sin solaparse', () => {
    const L = menuLayout([...cards(3), ...btns(2)]);
    const [a, b, c] = L.rects;
    expect(a.y).toBeCloseTo(b.y, 9);
    expect(b.y).toBeCloseTo(c.y, 9);
    expect(a.x + a.w).toBeLessThan(b.x);
    expect(ctr(b)[0]).toBeCloseTo(0, 9);
    expect(a.h / a.w).toBeCloseTo(1.4, 6);
    // los botones van debajo de las cartas
    expect(L.rects[3].y + L.rects[3].h).toBeLessThan(a.y);
    expect(L.rects.every((r) => r.vis)).toBe(true);
  });
  it('lo visible cabe dentro del panel', () => {
    const L = menuLayout([...cards(4), ...btns(5)]);
    for (const r of L.rects.filter((q) => q.vis)) {
      expect(r.x).toBeGreaterThanOrEqual(-L.W / 2 - 1e-9);
      expect(r.x + r.w).toBeLessThanOrEqual(L.W / 2 + 1e-9);
      expect(r.y).toBeGreaterThanOrEqual(-L.H / 2 - 1e-9);
      expect(r.y + r.h).toBeLessThanOrEqual(L.H / 2 + 1e-9);
    }
  });
  it('muchos botones: columnas, tope de alto y desplazamiento', () => {
    const L = menuLayout(btns(30));
    expect(L.H).toBeLessThanOrEqual(MENU_DEF.maxH + 1e-9);
    expect(L.maxScroll).toBeGreaterThan(0);
    expect(L.rects[0].x).toBeLessThan(L.rects[1].x); // 3 columnas: 0 y 1 en la misma fila
    expect(L.rects[29].vis).toBe(false);
    const s = scrollToShow(L, 29);
    const L2 = menuLayout(btns(30), s);
    expect(L2.rects[29].vis).toBe(true);
    expect(L2.rects[0].vis).toBe(false);
  });
});

describe('rayo y toque', () => {
  it('qrot coincide con un giro de 90° sobre Y', () => {
    const v = qrot(qy(Math.PI / 2), [0, 0, 1]);
    expect(v[0]).toBeCloseTo(1, 9);
    expect(v[2]).toBeCloseTo(0, 9);
  });
  it('el láser da en el punto del panel al que apunta', () => {
    const pp = [0.2, 1.1, -0.5],
      pq = qy(0.6);
    // un punto del panel (local 0.05, -0.03) pasado a real
    const off = qrot(pq, [0.05, -0.03, 0]);
    const target = [pp[0] + off[0], pp[1] + off[1], pp[2] + off[2]];
    const front = qrot(pq, [0, 0, 1]);
    const o = [target[0] + front[0] * 0.6 + 0.1, target[1] + 0.2, target[2] + front[2] * 0.6];
    const d0 = [target[0] - o[0], target[1] - o[1], target[2] - o[2]];
    const n = Math.hypot(...d0);
    const h = rayPanel(o, d0.map((v) => v / n), pp, pq);
    expect(h.x).toBeCloseTo(0.05, 6);
    expect(h.y).toBeCloseTo(-0.03, 6);
    expect(h.t).toBeCloseTo(n, 6);
  });
  it('desde detrás o apuntando lejos no hay impacto', () => {
    const pp = [0, 1, -0.5],
      pq = [0, 0, 0, 1];
    expect(rayPanel([0, 1, -1], [0, 0, 1], pp, pq)).toBeNull();
    expect(rayPanel([0, 1, 0], [0, 0, 1], pp, pq)).toBeNull();
    expect(toPanel([0, 1, -0.4], pp, pq)[2]).toBeCloseTo(0.1, 9);
  });
  it('pickRect solo elige rects visibles', () => {
    const L = menuLayout(btns(3));
    const [cx, cy] = ctr(L.rects[1]);
    expect(pickRect(L.rects, cx, cy)).toBe(1);
    expect(pickRect(L.rects, 0, L.H)).toBe(-1);
    L.rects[1].vis = false;
    expect(pickRect(L.rects, cx, cy)).toBe(-1);
  });
  it('el toque pulsa una vez al cruzar y se rearma al apartarse', () => {
    const st = { armed: true };
    expect(pokeStep(st, 0.05, true)).toBe(false);
    expect(pokeStep(st, 0.004, true)).toBe(true);
    expect(pokeStep(st, -0.01, true)).toBe(false); // sigue dentro: no repite
    expect(pokeStep(st, 0.02, true)).toBe(false);
    expect(pokeStep(st, 0.04, true)).toBe(false); // se rearma
    expect(pokeStep(st, 0.0, true)).toBe(true);
    const s2 = { armed: true };
    expect(pokeStep(s2, 0.0, false)).toBe(false); // fuera de un botón no pulsa
  });
});

describe('stick en el panel', () => {
  it('abajo mueve un solo hueco (el de justo debajo) y al lado el de al lado', () => {
    const L = menuLayout(btns(10)); // 2 columnas
    expect(gridNav(L.rects, 0, 'd')).toBe(2);
    expect(gridNav(L.rects, 0, 'r')).toBe(1);
    expect(gridNav(L.rects, 3, 'u')).toBe(1);
    expect(gridNav(L.rects, 3, 'l')).toBe(2);
    expect(gridNav(L.rects, 9, 'd')).toBe(9); // borde: se queda
  });
  it('de una carta, abajo baja a los botones; las líneas info no se eligen', () => {
    const items = [...cards(3), { kind: 'btn' }, { kind: 'btn' }];
    const L = menuLayout(items);
    expect(gridNav(L.rects, 1, 'd')).toBe(3);
    expect(gridNav(L.rects, 0, 'r')).toBe(1);
    const it2 = [{ kind: 'info' }, { kind: 'btn' }];
    const L2 = menuLayout(it2);
    expect(gridNav(L2.rects, -1, 'd', (i) => it2[i].kind !== 'info')).toBe(1);
  });
});

describe('menuPose', () => {
  it('delante de la cabeza, hacia el tablero, y mirándote', () => {
    const p = menuPose([0, 1.6, 0], [0, 0.8, -1]);
    expect(p.pos[2]).toBeCloseTo(-MENU_DEF.dist, 9);
    expect(p.pos[1]).toBeCloseTo(1.6 - MENU_DEF.drop, 9);
    const f = qrot(qy(p.yaw), [0, 0, 1]); // la cara del panel
    expect(f[2]).toBeCloseTo(1, 9); // apunta a la cabeza (+z)
    expect(p.pitch).toBeLessThan(0); // inclinado hacia arriba, hacia tus ojos
  });
});
