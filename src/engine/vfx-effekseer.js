/* Stick Ronin 3D - Hero VFX con EffekseerForWebGL 1.80.8 (MIT) en estilo Sumi-e.
 *
 * window.SRVFX:
 *   init({renderer,camera,getQuality,isMobile,getFlash,base})  -> no carga nada todavía
 *   warm()                       -> carga perezosa del runtime (script + WASM) y de los efectos
 *   play(id,x,y,z,{yaw,scale,speed}) -> handle o null (si no toca dibujar, no hace nada)
 *   tick(dt)                     -> avanza los efectos (segundos de juego)
 *   draw()                       -> dibuja en el framebuffer activo (el WebGLRenderTarget de SUMIE)
 *
 * Efectos: assets/vfx/efk/<id>/<id>.efkefc, convertidos de los ejemplos CC0 del editor de
 * Effekseer con tools/vfx/efk_sumie.py (tinta #12100e, papel #efe9df, bermellón #c8102e, oro #c9a24a).
 * No sustituye a las partículas del juego (sangre, ceniza, brasas, pétalos): es una capa encima.
 */

export const VFX_IDS = ['zan', 'shinobi', 'taikan', 'hi', 'rai', 'tp', 'henge', 'chest', 'boss'];

/* escala base de cada efecto (los ejemplos vienen a tamaños distintos) */
export const VFX_SCALE = {
  zan: 1.6, shinobi: 1.2, taikan: 0.6, hi: 0.6, rai: 0.45,
  tp: 0.7, henge: 0.8, chest: 1.2, boss: 0.8,
};

/* vida máxima en segundos: al cumplirla deja de emitir (stopRoot) y VFX_FADE s después se corta.
   Hero VFX = un instante (Sekiro, Hades, LoL): nunca deben quedarse tapando la pelea */
export const VFX_LIFE = {
  zan: 0.5, shinobi: 0.7, taikan: 0.6, hi: 0.45, rai: 0.8,
  tp: 0.5, henge: 1.2, chest: 1.4, boss: 1.1,
};
export const VFX_FADE = 0.5;
/* giro base (x,y,z): el círculo mágico de los ejemplos está de pie; aquí se tumba en el suelo */
export const VFX_ROT = { henge: [-Math.PI / 2, 0, 0] };

export const VFX_CAP = { mobile: 4, pc: 8 };
/* peso de cada efecto en el tope (los pesados cuentan por más de uno) */
export const VFX_COST = { henge: 2, chest: 2, taikan: 2, boss: 2 };
export const vfxCost = (id) => VFX_COST[id] || 1;
/* móvil saturado: media de fotograma por encima de 1/38 s; vuelve por debajo de 1/48 s */
export const VFX_SAT = { on: 1 / 38, off: 1 / 48, k: 0.08 };

/** Cuántos efectos se pueden tener a la vez; 0 = no dibujar nada. */
export function vfxBudget(s) {
  if (!s || s.failed) return 0;
  if (s.quality === 0) return 0;
  if (s.flash === false) return 0;
  if (s.reduced) return 0;
  if (s.mobile && s.saturated) return 0;
  return s.mobile ? VFX_CAP.mobile : VFX_CAP.pc;
}

/** Media móvil del tiempo de fotograma con histéresis: devuelve {ema, sat}. */
export function satStep(st, dt) {
  const ema = st.ema == null ? dt : st.ema + (dt - st.ema) * VFX_SAT.k;
  let sat = !!st.sat;
  if (!sat && ema > VFX_SAT.on) sat = true;
  else if (sat && ema < VFX_SAT.off) sat = false;
  return { ema, sat };
}

export function createVFX(env = {}) {
  const G = env.global || globalThis;
  const S = {
    cfg: null,
    state: 'idle', /* idle | loading | ready | failed */
    ctx: null,
    fx: {}, /* id -> effect (cargado) | 'loading' | 'bad' */
    live: [], /* handles vivos, el más viejo primero */
    perf: { ema: null, sat: false },
    lastT: 0,
    plays: 0,
    drops: 0,
  };

  const reduced = () => {
    try {
      return !!(G.matchMedia && G.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch (_) {
      return false;
    }
  };

  function cap() {
    const c = S.cfg;
    if (!c) return 0;
    return vfxBudget({
      failed: S.state === 'failed',
      quality: c.getQuality ? c.getQuality() : 2,
      mobile: !!c.isMobile,
      saturated: S.perf.sat,
      flash: c.getFlash ? c.getFlash() : true,
      reduced: reduced(),
    });
  }

  function fail(why) {
    S.state = 'failed';
    S.why = String(why || '');
    S.live.length = 0;
    try {
      if (G.console) G.console.warn('[SRVFX] sin Hero VFX:', S.why);
    } catch (_) {}
  }

  function loadScript(src) {
    return new Promise((ok, ko) => {
      if (G.effekseer) return ok();
      const d = G.document;
      if (!d) return ko(new Error('sin document'));
      const sc = d.createElement('script');
      sc.src = src;
      sc.onload = () => ok();
      sc.onerror = () => ko(new Error('no carga ' + src));
      d.head.appendChild(sc);
    });
  }

  function loadFx(id) {
    if (!S.ctx || S.fx[id]) return;
    if (VFX_IDS.indexOf(id) < 0) {
      S.fx[id] = 'bad';
      return;
    }
    S.fx[id] = 'loading';
    const v = S.cfg.ver ? '?v=' + S.cfg.ver : '';
    const url = S.cfg.base + 'assets/vfx/efk/' + id + '/' + id + '.efkefc' + v;
    try {
      const e = S.ctx.loadEffect(
        url,
        1.0,
        () => {
          S.fx[id] = e;
        },
        (m, u) => {
          S.fx[id] = 'bad';
          try {
            if (G.console) G.console.warn('[SRVFX] efecto', id, m, u);
          } catch (_) {}
        },
        /* las texturas del efecto, con la misma versión para que githack no mezcle archivos */
        (path) => (v && path.indexOf('?') < 0 ? path + v : path)
      );
    } catch (err) {
      S.fx[id] = 'bad';
    }
  }

  const SRVFX = {
    ids: VFX_IDS,
    S,
    init(cfg) {
      S.cfg = Object.assign({ base: '', ver: '' }, cfg || {});
      return SRVFX;
    },
    budget: cap,
    /** Carga perezosa: solo la primera vez que hace falta y si toca dibujar. */
    warm() {
      if (S.state !== 'idle' || !S.cfg || cap() === 0) return;
      S.state = 'loading';
      const base = S.cfg.base + 'engine/effekseer/';
      const loader = env.loadScript || loadScript;
      loader(base + 'effekseer.min.js')
        .then(
          () =>
            new Promise((ok, ko) => {
              const E = G.effekseer;
              if (!E || !E.initRuntime) return ko(new Error('sin effekseer'));
              E.initRuntime(base + 'effekseer.wasm', ok, () => ko(new Error('WASM')));
            })
        )
        .then(() => {
          const E = G.effekseer;
          const r = S.cfg.renderer;
          const ctx = E.createContext();
          if (!ctx) throw new Error('contexto');
          ctx.init(r.getContext(), { instanceMaxCount: 2000, squareMaxCount: 4000 });
          ctx.setRestorationOfStatesFlag(false);
          S.ctx = ctx;
          S.state = 'ready';
          if (r.resetState) r.resetState();
          VFX_IDS.forEach(loadFx);
        })
        .catch(fail);
    },
    /** Lanza un efecto. Devuelve el handle o null si no toca dibujar. */
    play(id, x, y, z, o) {
      const n = cap();
      if (n === 0) return null;
      if (S.state === 'idle') SRVFX.warm();
      const e = S.fx[id];
      if (!S.ctx || !e || typeof e === 'string') {
        if (S.ctx && !e) loadFx(id);
        S.drops++;
        return null;
      }
      /* tope (en unidades de coste): se corta el más viejo */
      S.live = S.live.filter((h) => h && h.exists !== false);
      const c = Math.min(n, vfxCost(id));
      let used = S.live.reduce((a, h) => a + (h._c || 1), 0);
      while (S.live.length && used + c > n) {
        const old = S.live.shift();
        used -= old._c || 1;
        try {
          old.stop();
        } catch (_) {}
      }
      let h = null;
      try {
        h = S.ctx.play(e, x || 0, y || 0, z || 0);
      } catch (_) {
        h = null;
      }
      if (!h) return null;
      o = o || {};
      const sc = (VFX_SCALE[id] || 1) * (o.scale || 1);
      try {
        h.setScale(sc, sc, sc);
        const r0 = VFX_ROT[id] || [0, 0, 0];
        if (o.yaw || VFX_ROT[id]) h.setRotation(r0[0], r0[1] + (o.yaw || 0), r0[2]);
        if (o.speed) h.setSpeed(o.speed);
      } catch (_) {}
      h._c = c;
      h._t = 0;
      h._life = (VFX_LIFE[id] || 0.8) * (o.life || 1);
      S.live.push(h);
      S.plays++;
      return h;
    },
    /** Hay algo que dibujar. */
    active() {
      return S.state === 'ready' && S.live.length > 0;
    },
    tick(dt) {
      if (!S.cfg) return;
      /* tiempo real de fotograma para saber si el móvil va saturado */
      const now = G.performance ? G.performance.now() : 0;
      if (S.lastT) S.perf = satStep(S.perf, Math.min(0.25, (now - S.lastT) / 1000));
      S.lastT = now;
      if (!SRVFX.active()) return;
      if (cap() === 0) {
        SRVFX.stopAll();
        return;
      }
      try {
        S.ctx.update(Math.max(0, dt) * 60);
      } catch (err) {
        fail(err);
      }
      /* vida máxima: deja de emitir y, un poco después, se corta */
      for (const h of S.live) {
        h._t = (h._t || 0) + Math.max(0, dt);
        try {
          if (h._t >= h._life + VFX_FADE) h.stop();
          else if (h._t >= h._life && !h._root) {
            h._root = 1;
            h.stopRoot();
          }
        } catch (_) {}
      }
      S.live = S.live.filter((h) => h && h.exists !== false);
    },
    /** Dibuja con las matrices de la cámara de Three.js en el framebuffer que esté activo. */
    draw() {
      if (!SRVFX.active()) return;
      const c = S.cfg;
      const cam = c.camera;
      try {
        S.ctx.setProjectionMatrix(cam.projectionMatrix.elements);
        S.ctx.setCameraMatrix(cam.matrixWorldInverse.elements);
        S.ctx.draw();
      } catch (err) {
        fail(err);
      }
      if (c.renderer.resetState) c.renderer.resetState();
    },
    stopAll() {
      if (S.ctx) {
        try {
          S.ctx.stopAll();
        } catch (_) {}
      }
      S.live.length = 0;
    },
  };
  return SRVFX;
}

const SRVFX = createVFX();
globalThis.SRVFX = SRVFX;
export { SRVFX };
