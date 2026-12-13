import { describe, it, expect, vi } from 'vitest';
import { vfxBudget, satStep, createVFX, VFX_CAP, VFX_IDS } from '../../src/engine/vfx-effekseer.js';

const base = { quality: 2, mobile: false, saturated: false, flash: true, reduced: false, failed: false };

describe('vfxBudget (presupuesto)', () => {
  it('PC 8, móvil 4', () => {
    expect(vfxBudget(base)).toBe(VFX_CAP.pc);
    expect(VFX_CAP.pc).toBe(8);
    expect(vfxBudget({ ...base, mobile: true })).toBe(4);
  });
  it('no dibuja: calidad 0, destellos apagados, movimiento reducido, fallo, móvil saturado', () => {
    expect(vfxBudget({ ...base, quality: 0 })).toBe(0);
    expect(vfxBudget({ ...base, flash: false })).toBe(0);
    expect(vfxBudget({ ...base, reduced: true })).toBe(0);
    expect(vfxBudget({ ...base, failed: true })).toBe(0);
    expect(vfxBudget({ ...base, mobile: true, saturated: true })).toBe(0);
    expect(vfxBudget(null)).toBe(0);
  });
  it('un PC lento no se considera saturado (solo móvil)', () => {
    expect(vfxBudget({ ...base, saturated: true })).toBe(8);
  });
});

describe('satStep (móvil saturado con histéresis)', () => {
  it('entra por encima de 1/38 s y sale por debajo de 1/48 s', () => {
    let st = { ema: null, sat: false };
    for (let i = 0; i < 80; i++) st = satStep(st, 1 / 25);
    expect(st.sat).toBe(true);
    for (let i = 0; i < 5; i++) st = satStep(st, 1 / 45);
    expect(st.sat).toBe(true);
    for (let i = 0; i < 120; i++) st = satStep(st, 1 / 60);
    expect(st.sat).toBe(false);
  });
});

/* runtime de Effekseer falso: comprueba la integración sin WebGL */
function fakeEnv() {
  const handles = [];
  const ctx = {
    init: vi.fn(),
    setRestorationOfStatesFlag: vi.fn(),
    loadEffect: vi.fn((url, s, ok) => {
      const e = { url };
      setTimeout(ok, 0);
      return e;
    }),
    play: vi.fn(() => {
      const h = {
        exists: true,
        stop: vi.fn(function () {
          this.exists = false;
        }),
        stopRoot: vi.fn(),
        setScale: vi.fn(),
        setRotation: vi.fn(),
        setSpeed: vi.fn(),
      };
      handles.push(h);
      return h;
    }),
    update: vi.fn(),
    draw: vi.fn(),
    setProjectionMatrix: vi.fn(),
    setCameraMatrix: vi.fn(),
    stopAll: vi.fn(),
  };
  const global = {
    effekseer: { initRuntime: (p, ok) => ok(), createContext: () => ctx },
    performance: { now: () => 0 },
    matchMedia: () => ({ matches: false }),
    console: { warn() {} },
  };
  const renderer = { getContext: () => ({}), resetState: vi.fn() };
  const camera = { projectionMatrix: { elements: [] }, matrixWorldInverse: { elements: [] } };
  return { ctx, handles, global, renderer, camera };
}

/* espera a que acabe la carga (todo listo o fallido), no un tiempo fijo */
const settled = (V) =>
  vi.waitFor(() => {
    expect(['ready', 'failed']).toContain(V.S.state);
    expect(Object.values(V.S.fx)).not.toContain('loading');
  });

async function ready(cfg) {
  const F = fakeEnv();
  const V = createVFX({ global: F.global, loadScript: () => Promise.resolve() });
  V.init(Object.assign({ renderer: F.renderer, camera: F.camera, getQuality: () => 2, isMobile: false, getFlash: () => true }, cfg));
  V.warm();
  await settled(V);
  return { V, F };
}

describe('SRVFX', () => {
  it('sin init no hace nada ni lanza errores', () => {
    const V = createVFX({ global: {} });
    expect(V.play('zan', 0, 0, 0)).toBe(null);
    expect(() => V.tick(0.016)).not.toThrow();
    expect(() => V.draw()).not.toThrow();
  });

  it('carga los 10 efectos tras warm y dibuja con resetState', async () => {
    const { V, F } = await ready();
    expect(V.S.state).toBe('ready');
    expect(F.ctx.setRestorationOfStatesFlag).toHaveBeenCalledWith(false);
    expect(F.ctx.loadEffect).toHaveBeenCalledTimes(VFX_IDS.length);
    expect(V.play('zan', 1, 2, 3, { yaw: 1, scale: 2 })).not.toBe(null);
    V.tick(1 / 60);
    expect(F.ctx.update).toHaveBeenCalledWith(1);
    V.draw();
    expect(F.ctx.draw).toHaveBeenCalled();
    expect(F.renderer.resetState).toHaveBeenCalled();
  });

  it('respeta el tope: 8 en PC y corta el más viejo', async () => {
    const { V, F } = await ready();
    for (let i = 0; i < 12; i++) V.play('hi', 0, 0, 0);
    expect(V.S.live.length).toBe(8);
    expect(F.handles.filter((h) => h.exists).length).toBe(8);
    expect(F.handles[0].stop).toHaveBeenCalled();
  });

  it('tope de 4 en móvil', async () => {
    const { V } = await ready({ isMobile: true });
    for (let i = 0; i < 9; i++) V.play('rai', 0, 0, 0);
    expect(V.S.live.length).toBe(4);
  });

  it('caso de no dibujar: calidad 0 o destellos apagados = null y sin llamadas al runtime', async () => {
    let q = 2;
    let fl = true;
    const { V, F } = await ready({ getQuality: () => q, getFlash: () => fl });
    q = 0;
    expect(V.play('zan', 0, 0, 0)).toBe(null);
    q = 2;
    fl = false;
    expect(V.play('zan', 0, 0, 0)).toBe(null);
    expect(F.ctx.play).not.toHaveBeenCalled();
    V.draw();
    expect(F.ctx.draw).not.toHaveBeenCalled();
  });

  it('si falla el WASM no dibuja nunca y no lanza', async () => {
    const F = fakeEnv();
    F.global.effekseer.initRuntime = (p, ok, ko) => ko();
    const V = createVFX({ global: F.global, loadScript: () => Promise.resolve() });
    V.init({ renderer: F.renderer, camera: F.camera, getQuality: () => 2 });
    V.warm();
    await settled(V);
    expect(V.S.state).toBe('failed');
    expect(V.budget()).toBe(0);
    expect(V.play('zan', 0, 0, 0)).toBe(null);
  });

  it('si falla un .efkefc, ese efecto se omite y los demás siguen', async () => {
    const F = fakeEnv();
    F.ctx.loadEffect = vi.fn((url, s, ok, ko) => {
      setTimeout(() => (url.includes('/rai/') ? ko('404', url) : ok()), 0);
      return { url };
    });
    const V = createVFX({ global: F.global, loadScript: () => Promise.resolve() });
    V.init({ renderer: F.renderer, camera: F.camera, getQuality: () => 2 });
    V.warm();
    await settled(V);
    expect(V.play('rai', 0, 0, 0)).toBe(null);
    expect(V.play('zan', 0, 0, 0)).not.toBe(null);
  });

  it('los efectos pesados cuentan por 2 en el tope de 4 del móvil', async () => {
    const { V } = await ready({ isMobile: true });
    V.play('chest', 0, 0, 0);
    V.play('henge', 0, 0, 0);
    expect(V.S.live.reduce((a, h) => a + h._c, 0)).toBe(4);
    V.play('zan', 0, 0, 0);
    expect(V.S.live.length).toBe(2);
    expect(V.S.live.reduce((a, h) => a + h._c, 0)).toBeLessThanOrEqual(4);
  });

  it('ningún efecto dura para siempre: deja de emitir a su vida y se corta poco después', async () => {
    const { V, F } = await ready();
    const h = V.play('boss', 0, 0, 0);
    V.tick(0.5);
    expect(h.stopRoot).not.toHaveBeenCalled();
    V.tick(0.7);
    expect(h.stopRoot).toHaveBeenCalledTimes(1);
    expect(h.exists).toBe(true);
    V.tick(0.6);
    expect(h.stop).toHaveBeenCalled();
    expect(V.S.live.length).toBe(0);
  });

  it('el círculo de henge se tumba en el suelo y conserva el giro', async () => {
    const { V } = await ready();
    const h = V.play('henge', 0, 0, 0, { yaw: 1 });
    expect(h.setRotation).toHaveBeenCalledWith(-Math.PI / 2, 1, 0);
  });

  it('un id desconocido no rompe nada', async () => {
    const { V } = await ready();
    expect(V.play('nada', 0, 0, 0)).toBe(null);
  });
});
