import { describe, it, expect } from 'vitest';
import { ARC_DEF, PUNCH_DEF, TRAY_DEF, arcLayout, arcMenu, cardPose, punchStep, pickRect, gridNav, qrot, menuLayout } from '../../src/engine/xr-table.js';

const cards = (n) => Array.from({ length: n }, () => ({ kind: 'card' }));
const btns = (n) => Array.from({ length: n }, () => ({ kind: 'btn' }));
const HW = ARC_DEF.w / 2,
  HH = HW * 1.4;
/* mueve el puño en z (distancia del centro del puño a la carta) a v m/s y devuelve el primer impacto */
function swing(v, { from = 0.4, to = -0.2, x = 0, y = 0, dt = 1 / 72, st = {} } = {}) {
  for (let z = from; z > to; z -= v * dt) {
    const r = punchStep(st, [x, y, z], dt, HW, HH);
    if (r.hit) return r;
  }
  return null;
}

describe('cartas en arco', () => {
  it('3 cartas: centro delante, las otras a los lados, sin solaparse y a la misma distancia', () => {
    const L = arcLayout(3);
    expect(L[1].a).toBe(0);
    expect(L[0].a).toBeCloseTo(-L[2].a, 9);
    const P = L.map((c) => cardPose({ pos: [0, 1.4, 0], yaw: 0 }, c));
    for (const k of P) expect(Math.hypot(k.p[0], k.p[2])).toBeCloseTo(ARC_DEF.R, 9);
    expect(P[1].p[2]).toBeCloseTo(-ARC_DEF.R, 9);
    expect(P[2].p[0]).toBeGreaterThan(0.2); // la tercera, a tu derecha
    expect(Math.hypot(P[1].p[0] - P[0].p[0], P[1].p[2] - P[0].p[2])).toBeGreaterThan(ARC_DEF.w);
  });
  it('cada carta te mira, también con el tablero en otra dirección', () => {
    for (const yaw of [0, 1.2, -2.5])
      for (const c of arcLayout(5)) {
        const k = cardPose({ pos: [3, 1.4, -2], yaw }, c),
          n = qrot(k.q, [0, 0, 1]),
          d = [3 - k.p[0], -2 - k.p[2]],
          l = Math.hypot(...d);
        expect((n[0] * d[0] + n[2] * d[1]) / (l * Math.hypot(n[0], n[2]))).toBeCloseTo(1, 6);
        expect(n[1]).toBeGreaterThan(0); // algo hacia arriba, a los ojos
      }
  });
  it('los botones van en la bandeja; el láser de la bandeja no toca las cartas; sin cartas, el panel de siempre', () => {
    const items = [...btns(2), ...cards(3), ...btns(2)];
    const L = arcMenu(items);
    expect(L.arc).toBe(true);
    expect(L.W).toBe(TRAY_DEF.W);
    const c = L.rects[3];
    expect(pickRect(L.rects, c.x + c.w / 2, c.y + c.h / 2)).toBe(-1);
    expect(gridNav(L.rects, 2, 'r')).toBe(3); // stick: de carta en carta
    expect([0, 1]).toContain(gridNav(L.rects, 3, 'd')); // y abajo, a los botones
    expect(arcMenu(btns(4)).arc).toBeUndefined();
    expect(arcMenu(cards(6))).toEqual(menuLayout(cards(6)));
    expect(arcMenu(cards(3)).tray).toBe(false);
  });
});

describe('puñetazo', () => {
  it('rápido de frente elige, aunque cruce la carta entre dos fotogramas', () => {
    expect(swing(2.5).hit).toBe('punch');
    expect(swing(9).hit).toBe('punch');
    expect(swing(4, { dt: 1 / 20 }).hit).toBe('punch');
    expect(swing(2.5).v).toBeCloseTo(2.5, 1);
  });
  it('rozarla despacio no la elige; empujarla hasta el fondo sí', () => {
    expect(swing(0.3, { to: PUNCH_DEF.r - 0.05 })).toBe(null);
    expect(swing(0.3, { to: -0.2 }).hit).toBe('push');
    const st = {};
    punchStep(st, [0, 0, 0.1], 0.02, HW, HH);
    punchStep(st, [0, 0, 0.055], 0.1, HW, HH);
    expect(punchStep(st, [0, 0, 0.02], 0.1, HW, HH).push).toBeCloseTo(0.03, 9);
  });
  it('el temblor del seguimiento no convierte un roce en puñetazo', () => {
    const st = {};
    let z = 0.2,
      k = 0;
    for (; z > 0.02; z -= 0.3 / 72) expect(punchStep(st, [0, 0, z + (k++ % 2 ? 0.008 : 0)], 1 / 72, HW, HH).hit).toBe('');
  });
  it('no cuenta fuera de la carta, al retirar la mano ni con un salto del seguimiento', () => {
    expect(swing(2.5, { x: HW + 0.06 })).toBe(null);
    const st = {};
    for (let z = -0.3; z < 0.4; z += 0.03) expect(punchStep(st, [0, 0, z], 1 / 72, HW, HH).hit).toBe('');
    const s2 = {};
    punchStep(s2, [0, 0, 0.5], 1 / 72, HW, HH);
    expect(punchStep(s2, [0, 0, -0.1], 1 / 72, HW, HH).hit).toBe(''); // 43 m/s
  });
  it('un puñetazo, una carta: hay que retirar la mano para el siguiente', () => {
    const st = {};
    expect(swing(2.5, { st }).hit).toBe('punch');
    expect(punchStep(st, [0, 0, 0.06], 1 / 72, HW, HH).hit).toBe('');
    expect(punchStep(st, [0, 0, 0.0], 1 / 72, HW, HH).hit).toBe('');
    for (let z = 0; z < 0.3; z += 0.03) punchStep(st, [0, 0, z], 1 / 72, HW, HH);
    expect(swing(2.5, { st }).hit).toBe('punch');
  });
});
