import { describe, it, expect } from 'vitest';
import { ARM_DEFAULTS, roomStep, inPoly, polyYaw, fitZone, dragZone, zoneCorners, zoomRange, inWindow, followCenter, keepIn, edgeMargin, turnedHalf, SEE_DEF, EDGE_DEF, clipPlanes, shardCenters, punchStep } from '../../src/engine/xr-table.js';

const rect = (cx, cz, w, d, a) => zoneCorners({ x: cx, z: cz, yaw: a, w, d });

describe('sala', () => {
  it('con la habitación escaneada pasa directo', () => expect(roomStep({}, { t: 0.1, planes: 6, can: true })).toBe('lista'));
  it('sin planos espera 3 s y escanea una sola vez', () => {
    expect(roomStep({}, { t: 2, planes: 0, can: true })).toBe('esperar');
    expect(roomStep({}, { t: 3.1, planes: 0, can: true })).toBe('escanear');
    expect(roomStep({ asked: true, askT: 3, doneT: null }, { t: 5, planes: 0, can: false })).toBe('escaneando');
  });
  it('si no se puede escanear o se cancela, no bloquea', () => {
    expect(roomStep({}, { t: 3.1, planes: 0, can: false })).toBe('sin-sala');
    expect(roomStep({ asked: true, doneT: 10 }, { t: 12, planes: 0 })).toBe('esperar');
    expect(roomStep({ asked: true, doneT: 10 }, { t: 14.5, planes: 0 })).toBe('sin-sala');
    expect(roomStep({ asked: true, askT: 3, doneT: null }, { t: 24, planes: 0 })).toBe('sin-sala');
  });
});

describe('zona de juego', () => {
  it('una mesa rectangular girada se usa entera', () => {
    const poly = rect(1, -2, 1.4, 0.8, 0.6),
      yaw = polyYaw(poly, 0.5),
      Z = fitZone(poly, yaw);
    expect([Z.w, Z.d].sort()[0]).toBeCloseTo(0.8, 2);
    expect([Z.w, Z.d].sort()[1]).toBeCloseTo(1.4, 2);
    expect(Z.x).toBeCloseTo(1, 2);
    expect(Z.z).toBeCloseTo(-2, 2);
    expect(Math.abs(yaw - 0.5)).toBeLessThanOrEqual(Math.PI / 4 + 1e-6); // mira hacia donde miras tú
  });
  it('en una mesa redonda o en L la zona no se sale', () => {
    const round = Array.from({ length: 24 }, (_, i) => [0.6 * Math.cos((i / 24) * 6.2832), 0.6 * Math.sin((i / 24) * 6.2832)]);
    const L = [[0, 0], [2, 0], [2, 0.7], [0.7, 0.7], [0.7, 1.6], [0, 1.6]];
    for (const p of [round, L]) {
      const Z = fitZone(p, polyYaw(p, 0));
      const c = [Z.x, Z.z];
      for (const k of zoneCorners(Z)) expect(inPoly([k[0] + (c[0] - k[0]) * 0.01, k[1] + (c[1] - k[1]) * 0.01], p)).toBe(true);
      expect(Z.w * Z.d).toBeGreaterThan(0.6);
    }
  });
  it('una mesa enorme se queda en 2 m, cerca de donde apuntas', () => {
    const Z = fitZone(rect(0, 0, 5, 1, 0), 0, [2, 0]);
    expect(Z.w).toBeCloseTo(2);
    expect(Z.x).toBeCloseTo(1.5);
  });
  it('arrastrar dibuja de esquina a esquina y no se sale de la mesa', () => {
    const a = dragZone([0, 0], [0.9, 0.6], 0);
    expect([a.w, a.d, a.x, a.z].map((v) => +v.toFixed(3))).toEqual([0.9, 0.6, 0.45, 0.3]);
    const poly = rect(0, 0, 1.2, 1, 0),
      b = dragZone([-0.5, -0.45], [3, 3], 0, poly);
    for (const k of zoneCorners(b)) expect(inPoly([k[0] * 0.999, k[1] * 0.999], poly)).toBe(true);
    expect(dragZone([0, 0], [0.1, 0.5], 0)).toBe(null); // demasiado estrecha
  });
});

describe('zoom jugable', () => {
  it('de lejos no enseña fuera del mapa y de cerca deja 16 m, en cualquier mesa y mapa', () => {
    for (const bound of [39, 28])
      for (const [w, d] of [[1.2, 1.2], [0.4, 0.5], [2, 0.8], [2, 2], [2, 0.35]]) {
        const r = zoomRange({ w, d }, bound);
        expect(r.min).toBeGreaterThanOrEqual(ARM_DEFAULTS.minScale);
        // fuera del mapa solo asoma lo que ocupa el borde
        expect(Math.max(w, d) / r.min).toBeLessThanOrEqual(2 * (bound + edgeMargin([w / 2 / r.min, d / 2 / r.min])) + 1e-6);
        expect(r.max).toBeGreaterThanOrEqual(r.min);
        expect(r.max).toBeLessThanOrEqual(1 / 12 + 1e-9);
      }
    expect(1.2 / zoomRange({ w: 1.2, d: 1.2 }, 39).max).toBeCloseTo(16);
  });
});

describe('ventana rectangular', () => {
  it('sigue al rōnin por separado en ancho y fondo', () => {
    let c = [0, 0, 0];
    for (let i = 0; i < 900; i++) c = followCenter(c, [38, 0, 38], 1 / 60, 2.2, [30, 10], 39, true);
    expect(c[0]).toBeCloseTo(9, 1);
    expect(c[2]).toBeCloseTo(29, 1);
  });
  it('inWindow y los planos de recorte dicen lo mismo', () => {
    const c = [3, 0, -4],
      h = [12, 7],
      pl = clipPlanes(c, h, -3).slice(0, 5);
    for (const [x, z] of [[14, -4], [16, -4], [3, 2.9], [3, 3.2], [-9.2, 0]]) {
      const v = pl.every((q) => q.n[0] * x + q.n[2] * z + q.c >= (q.n[1] ? -1e9 : 0));
      expect(inWindow(c, h, x, z)).toBe(v);
    }
    expect(inWindow(c, h, 16, -4, 1.5)).toBe(true);
  });
});

describe('mapa girado dentro de la zona', () => {
  const h = [12, 7];
  it('la ventana y los planos siguen diciendo lo mismo con cualquier giro', () => {
    for (const rot of [0.3, 0.8, -1.2, 2.9]) {
      const c = [3, 0, -4],
        pl = clipPlanes(c, h, -3, c, rot).slice(0, 4);
      for (let i = 0; i < 200; i++) {
        const x = 3 + Math.sin(i * 1.7) * 16,
          z = -4 + Math.cos(i * 2.9) * 16;
        expect(inWindow(c, h, x, z, 0, rot)).toBe(pl.every((q) => q.n[0] * x + q.n[2] * z + q.c >= 0));
      }
    }
  });
  it('a un cuarto de vuelta, ancho y fondo se cambian', () => {
    const e = turnedHalf(h, Math.PI / 2);
    expect(e[0]).toBeCloseTo(7);
    expect(e[1]).toBeCloseTo(12);
    expect(inWindow([0, 0, 0], h, 0, 11, 0, Math.PI / 2)).toBe(true);
    expect(inWindow([0, 0, 0], h, 11, 0, 0, Math.PI / 2)).toBe(false);
  });
  it('en la esquina del mapa y girando, el rōnin nunca entra en el borde', () => {
    const b = 39,
      t = [b, 0, b],
      m = edgeMargin(h);
    let c = [0, 0, 0];
    for (let i = 0; i < 1500; i++) {
      const rot = i * 0.01;
      c = keepIn(followCenter(c, t, 1 / 72, 2.2, turnedHalf(h, rot), b, true, m), t, h, b, rot);
      expect(inWindow(c, [h[0] - m + 1e-6, h[1] - m + 1e-6], t[0], t[2], 0, rot)).toBe(true);
    }
  });
  it('los planos 7-9 llevan los pies, la escala y el radio del hueco', () => {
    const pl = clipPlanes([0, 0, 0], h, -3, [1, 5, 2], 0.4, 2.5);
    expect(pl.length).toBe(10);
    expect(pl[7].c).toBeCloseTo(-5 - SEE_DEF.feet);
    expect(pl[8].c - pl[7].c).toBeCloseTo(1);
    expect(pl[9].c - pl[7].c).toBeCloseTo(2.5);
  });
});

describe('límite del mapa', () => {
  it('al llegar al límite, el borde deshecho cae fuera de lo jugable', () => {
    const h = [11, 8],
      b = 39;
    let c = [0, 0, 0];
    for (let i = 0; i < 900; i++) c = keepIn(followCenter(c, [b, 0, b], 1 / 60, 2.2, h, b, true, edgeMargin(h)), [b, 0, b], h, b);
    const band = EDGE_DEF.band * 1.5 * 16; // la franja y su ondulación
    expect(c[0] + h[0] - b).toBeGreaterThanOrEqual(band - 1e-6);
    expect(c[2] + h[1] - b).toBeGreaterThanOrEqual(band - 1e-6);
  });
  it('corriendo o con el tablero fijo, el rōnin nunca entra en el borde', () => {
    const h = [8, 8];
    let c = [0, 0, 0];
    for (let x = 0; x < 30; x += 0.5) {
      c = keepIn(c, [x, 0, -x], h, 39);
      expect(h[0] - Math.abs(x - c[0])).toBeGreaterThanOrEqual(4 - 1e-6);
      expect(h[1] - Math.abs(-x - c[2])).toBeGreaterThanOrEqual(4 - 1e-6);
    }
    expect(keepIn([1, 0, 1], [2, 0, 0], h, 39)).toEqual([1, 0, 1]); // cerca del centro no mueve nada
  });
});

describe('pedazos del borde', () => {
  it('los tres vértices de un triángulo comparten centro, y los vecinos también', () => {
    const pos = new Float32Array([0, 0, 0, 0.2, 0, 0, 0, 0, 0.2, 0.2, 0, 0, 0.2, 0, 0.2, 0, 0, 0.2, 5, 0, 5, 5.2, 0, 5, 5, 0, 5.2]);
    const a = shardCenters(pos, 0.7),
      v = (i) => [...a.slice(i * 3, i * 3 + 3)];
    expect(v(0)).toEqual(v(1));
    expect(v(0)).toEqual(v(5));
    expect(v(6)).not.toEqual(v(0));
    expect(v(6)[0]).toBeCloseTo(5.0667, 3);
  });
});

describe('puñetazo con tirones', () => {
  it('si el PC o las gafas se comen fotogramas, cruzar la carta cuenta igual', () => {
    const st = {};
    for (let i = 0; i < 5; i++) punchStep(st, [0, 0, 0.3], 1 / 72, 0.12, 0.17);
    expect(punchStep(st, [0, 0, -0.12], 0.6, 0.12, 0.17).hit).not.toBe('');
  });
});
