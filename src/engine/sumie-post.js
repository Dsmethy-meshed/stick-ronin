/**
 * 墨 SUMI-E · Postprocesado de tinta japonesa + panel 墨 en vivo para Stick Rōnin 3D (Three.js 0.172.0)
 *
 * - Pasada de pantalla completa sobre WebGL2 DepthTexture:
 *   - Aguada tonal con textura de pincel + mezcla controlada con color de escena (para Kago y Bosque de Sakura)
 *   - Contornos temblorosos por segunda derivada de profundidad (sin rayar suelos inclinados)
 *   - Preservación selectiva del rojo bermellón (bufanda, sangre, sol, sellos)
 *   - Papel washi con fibras horizontales, manchas y viñeta cálida
 * - Presets en 1 clic: Clásico, Puro B/N/R, Estampa Sakura, Sutil
 * - Compatible con models/inkstyle.js, models/zmodel.js, trMat y setMap(0|1)
 * - ?sumie=0 en la URL lo desactiva; en calidad 0 desactiva contornos automáticamente.
 */

export const SUMIE_LS_KEY = 'sumie_cfg_v2';
/* viveza final del color de los efectos (1 = la suya). «Puro B/N/R» (colorKeep 0) los deja sin color, como promete su nombre */
export const SUMIE_FX_KEEP = 1.5;
/* alfa con la que un material de hojas o flores se da a conocer: demasiado cerca de 1 para contar como efecto */
export const SUMIE_LEAF = 0.984;

export const SUMIE_DEFAULTS = {
  on: 1,
  preset: 'clasico',
  ink: '#16120f',
  paper: '#ece2cc',
  red: '#c8102e',
  contrast: 1.25,
  bands: 4,
  soft: 0.55,
  washMix: 0.88,
  colorKeep: 0.15,
  edge: 1.15,
  edgeTh: 0.045,
  wobble: 0.0014,
  grain: 0.2,
  fiber: 0.45,
  redK: 1.05,
  vign: 0.38,
  groundBrush: 0,
};

export const SUMIE_PRESETS = {
  clasico: {
    label: 'Clásico',
    ink: '#16120f',
    paper: '#ece2cc',
    red: '#c8102e',
    contrast: 1.25,
    bands: 4,
    soft: 0.55,
    washMix: 0.88,
    colorKeep: 0.15,
    edge: 1.15,
    edgeTh: 0.045,
    wobble: 0.0014,
    grain: 0.2,
    fiber: 0.45,
    redK: 1.05,
    vign: 0.38,
  },
  puro: {
    label: 'Puro B/N/R',
    ink: '#120f0d',
    paper: '#f0e6d2',
    red: '#c8102e',
    contrast: 1.45,
    bands: 4,
    soft: 0.42,
    washMix: 1.0,
    colorKeep: 0.0,
    edge: 1.35,
    edgeTh: 0.04,
    wobble: 0.002,
    grain: 0.24,
    fiber: 0.55,
    redK: 1.15,
    vign: 0.48,
  },
  estampa: {
    label: 'Estampa',
    ink: '#1a1216',
    paper: '#f1e7dc',
    red: '#c8102e',
    contrast: 1.12,
    bands: 5,
    soft: 0.65,
    washMix: 0.72,
    colorKeep: 0.68,
    edge: 1.05,
    edgeTh: 0.05,
    wobble: 0.0012,
    grain: 0.16,
    fiber: 0.4,
    redK: 1.0,
    vign: 0.32,
  },
  sutil: {
    label: 'Sutil',
    ink: '#16120f',
    paper: '#ece2cc',
    red: '#c8102e',
    contrast: 1.08,
    bands: 6,
    soft: 0.75,
    washMix: 0.28,
    colorKeep: 0.88,
    edge: 0.9,
    edgeTh: 0.055,
    wobble: 0.0008,
    grain: 0.12,
    fiber: 0.32,
    redK: 1.0,
    vign: 0.22,
  },
};

const CLAMP_RANGES = {
  contrast: [0.6, 2.5],
  bands: [2, 8],
  soft: [0, 1],
  washMix: [0, 1],
  colorKeep: [0, 1],
  edge: [0, 3],
  edgeTh: [0.01, 0.15],
  wobble: [0, 0.008],
  grain: [0, 0.8],
  fiber: [0, 1.5],
  redK: [0, 1.5],
  vign: [0, 1.2],
};

export function normalizeConfig(raw) {
  const out = Object.assign({}, SUMIE_DEFAULTS, raw || {});
  out.on = out.on ? 1 : 0;
  out.groundBrush = out.groundBrush ? 1 : 0;
  for (const ck of ['ink', 'paper', 'red']) {
    if (typeof out[ck] !== 'string' || !/^#[0-9a-f]{6}$/i.test(out[ck])) {
      out[ck] = SUMIE_DEFAULTS[ck];
    }
  }
  for (const k of Object.keys(CLAMP_RANGES)) {
    const [lo, hi] = CLAMP_RANGES[k];
    const v = Number(out[k]);
    out[k] = Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : SUMIE_DEFAULTS[k];
  }
  return out;
}

const POST_VS = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.0,1.0);}';

const POST_FS = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D tCol;
uniform sampler2D tDep;
uniform sampler2D tNoise;
uniform vec2 uRes;
uniform float uNear;
uniform float uFar;
uniform float uHasDepth;
uniform vec3 uInk;
uniform vec3 uPaper;
uniform vec3 uRed;
uniform float uContrast;
uniform float uBands;
uniform float uSoft;
uniform float uWashMix;
uniform float uColorKeep;
uniform float uSakuraMode;
uniform float uEdge;
uniform float uEdgeTh;
uniform float uWobble;
uniform float uGrain;
uniform float uFiber;
uniform float uRedK;
uniform float uVign;
uniform float uEdges;
uniform float uFxKeep;
uniform float uKeepA; // 1 = conserva la marca de los efectos (alfa) para quien pinte encima

float linD(vec2 uv){
  float d = texture2D(tDep, uv).x;
  float z = d * 2.0 - 1.0;
  return (2.0 * uNear * uFar) / max(0.0001, (uFar + uNear - z * (uFar - uNear)));
}
float lum(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }
float leafK(float a){ return step(0.008, 1.0 - a) * step(1.0 - a, 0.0195); }

void main(){
  vec2 px = 1.0 / max(vec2(1.0), uRes);
  vec2 nUv = gl_FragCoord.xy / 256.0;
  vec4 nz = texture2D(tNoise, nUv * 0.5);
  vec4 nzB = texture2D(tNoise, nUv * 0.17 + 0.3);

  // Hand-drawn brush wobble
  vec2 wob = (vec2(nzB.r, nzB.g) - 0.5) * uWobble * 2.0;
  vec2 uv = clamp(vUv + wob, vec2(0.001), vec2(0.999));
  vec4 src = texture2D(tCol, uv);
  vec3 col = src.rgb;
  float L = lum(col);

  // Tonal ink wash with dry-brush grain
  float t = clamp(L + (nz.g - 0.5) * uGrain * 0.48, 0.0, 1.0);
  float q = t * uBands;
  float fq = floor(q);
  float fr = q - fq;
  float tq = (fq + smoothstep(0.5 - uSoft * 0.5, 0.5 + uSoft * 0.5, fr)) / uBands;
  // Aguada (31 dic 2026): los escalones se deshacen con el papel mojado; en la frontera seca se queda el pigmento (borde oscuro por dentro)
  float wet = smoothstep(0.3, 0.72, nzB.r);
  float pool = (1.0 - wet) * exp(-abs(fr - 0.38) * 9.0) * step(fr, 0.5) * (1.0 - t);
  tq = clamp(mix(mix(mix(tq, t, 0.45), t, wet) - pool * 0.12, L, smoothstep(0.3, 0.12, L)), 0.0, 1.0); // la tinta plena es lisa: sin manchas en lo muy oscuro
  float a = clamp(1.0 - pow(tq, uContrast), 0.0, 1.0);
  a = clamp(a * (1.0 + (nz.g - 0.5) * 0.45 * smoothstep(0.05, 0.4, a) * (1.0 - smoothstep(0.5, 0.85, a))), 0.0, 1.0); // la tinta se queda en los valles del papel
  vec3 monoWash = mix(uPaper, uInk, a);

  // Preserve scene hue gently (higher automatically in Bosque de Sakura so pink blossoms & lanterns glow like an ukiyo-e print!)
  // Islas de los cerezos (27 dic 2026): acuarela clara, como la lámina; las flores (leafK) conservan todo su rosa
  float effKeep = max(uColorKeep, uSakuraMode * mix(0.86, 1.0, leafK(src.a)));
  vec3 tintedWash = mix(monoWash, col * mix(0.45 + 0.65 * tq, 0.8 + 0.3 * tq, uSakuraMode), effKeep);
  vec3 c = mix(col, tintedWash, uWashMix);

  // Efectos (26 dic 2026): el color de la bendición sobrevive al papel. Dejan su huella en el alfa (ver fxMask);
  // su color se suma a la aguada, y el naranja del fuego no se convierte en bermellón
  float fx = smoothstep(0.02, 0.22, 1.0 - src.a) * uFxKeep;
  float hi = max(col.r, max(col.g, col.b)), lo = min(col.r, min(col.g, col.b));
  float orange = smoothstep(0.08, 0.24, (col.g - col.b) / max(0.02, hi - lo));
  c += (col - vec3(L)) * step(0.001, fx) * max(0.0, fx - (1.0 - uWashMix + uWashMix * effKeep) * min(1.0, fx));

  // Hojas y flores (27 dic 2026): sus materiales dejan el alfa en 0,984 (SUMIE_LEAF); su contorno es de su propio color, no tinta negra
  // En las islas de los cerezos el umbral del rojo es más alto: los marrones de la madera y el rosa en sombra salían granates
  // Selective vermilion red preservation (scarf, blood, crimson sun, danger cues)
  float mx = max(col.g, col.b);
  float redness = clamp((col.r - mx * mix(1.22, 1.75, uSakuraMode)) * 3.2, 0.0, 1.0) * step(0.12, col.r) * (1.0 - min(1.0, fx) * orange);
  vec3 rc = mix(uRed, uRed * 0.45, clamp(1.0 - L * 1.6, 0.0, 1.0));
  c = mix(c, rc, redness * uRedK);

  // Los efectos se ven con SU color (28 dic 2026): el papel los volvía a todos del mismo rojo y les ponía borde negro dentado
  float cover = clamp((1.0 - src.a - 0.03) * 1.03, 0.0, 1.0) * step(0.001, uFxKeep);
  c = mix(c, col, smoothstep(0.05, 0.7, cover) * 0.92);

  // 2nd-derivative depth brush outlines (avoids false striping on slanted floors!)
  float dc = uHasDepth > 0.5 ? linD(uv) : 10.0;
  float sky = uHasDepth > 0.5 ? step(uFar * 0.98, dc) : 0.0;
  if (uEdges > 0.5 && uHasDepth > 0.5 && uEdge > 0.02) {
    float w = uEdge * (0.35 + 1.75 * smoothstep(0.25, 0.8, nzB.g)); // presión del pincel: fina y gruesa
    vec2 o = px * w;
    float dl = linD(uv - vec2(o.x, 0.0));
    float dr = linD(uv + vec2(o.x, 0.0));
    float du = linD(uv + vec2(0.0, o.y));
    float dd = linD(uv - vec2(0.0, o.y));
    float g = max(abs(dl + dr - 2.0 * dc), abs(du + dd - 2.0 * dc)) / max(dc, 0.001);
    float e = smoothstep(uEdgeTh, uEdgeTh * 2.2, g);
    vec4 cl = texture2D(tCol, uv - vec2(o.x, 0.0));
    vec4 cr = texture2D(tCol, uv + vec2(o.x, 0.0));
    float leaf = max(leafK(src.a), max(leafK(cl.a), leafK(cr.a)));
    e = max(e, smoothstep(0.24, 0.48, abs(lum(cl.rgb) - lum(cr.rgb))) * 0.55 * (1.0 - leaf));
    e *= 1.0 - smoothstep(45.0, 110.0, dc);
    e *= smoothstep(0.3, 0.52, texture2D(tNoise, vec2(nUv.x * 0.9 + nUv.y * 0.35, nUv.y * 0.9)).b + nzB.g * 0.45) * // trazo que se seca y se corta
       (1.0 - 0.95 * smoothstep(0.02, 0.3, cover));
    c = mix(c, mix(uInk, c * vec3(0.62, 0.46, 0.52), leaf), e * mix(0.88, 0.6, leaf));
  }

  // Clean paper sky (unless Sakura mode keeps its lila-paper sky)
  if (uSakuraMode < 0.5) {
    c = mix(c, uPaper, sky * (1.0 - redness) * uWashMix);
  }

  // Washi paper fibers, subtle stains & warm vignette
  float fib = texture2D(tNoise, vUv * vec2(3.0, 9.0)).b;
  float stain = texture2D(tNoise, vUv * 0.9 + 0.13).r;
  float paperK = 1.0 - uFiber * (0.09 * fib + 0.14 * smoothstep(0.45, 0.9, stain));
  c *= paperK;
  vec2 v = vUv - 0.5;
  float vig = smoothstep(0.36, 0.86, length(v * vec2(1.0, 1.15)));
  c = mix(c, c * vec3(0.76, 0.65, 0.54), vig * uVign);

  gl_FragColor = vec4(c, mix(1.0, src.a, uKeepA));
}
`;

function createRuntime() {
  let C = normalizeConfig(null);
  try {
    const saved = JSON.parse(localStorage.getItem(SUMIE_LS_KEY) || 'null');
    if (saved) C = normalizeConfig(saved);
  } catch (_) {}
  try {
    if (typeof location !== 'undefined') {
      const q = new URLSearchParams(location.search).get('sumie');
      if (q === '0') C.on = 0;
      if (q === '1') C.on = 1;
    }
  } catch (_) {}

  const save = () => {
    try {
      localStorage.setItem(SUMIE_LS_KEY, JSON.stringify(C));
    } catch (_) {}
  };

  let SR = null;
  let THREE = null;
  let rt = null;
  let postScene = null;
  let postCam = null;
  let postMat = null;
  let noiseTex = null;
  let groundTex = null;
  let ok = false;
  const orig = {};
  const sz = { w: 0, h: 0 };

  function makeNoise(N) {
    function layer(cells, seed) {
      const g = new Float32Array(cells * cells);
      let s = seed;
      for (let i = 0; i < g.length; i++) {
        s = (s * 16807) % 2147483647;
        g[i] = s / 2147483647;
      }
      const out = new Float32Array(N * N);
      for (let y = 0; y < N; y++) {
        for (let x = 0; x < N; x++) {
          const fx = (x / N) * cells;
          const fy = (y / N) * cells;
          const x0 = fx | 0;
          const y0 = fy | 0;
          const tx = fx - x0;
          const ty = fy - y0;
          const sx = tx * tx * (3 - 2 * tx);
          const sy = ty * ty * (3 - 2 * ty);
          const a = g[(y0 % cells) * cells + (x0 % cells)];
          const b = g[(y0 % cells) * cells + ((x0 + 1) % cells)];
          const c = g[((y0 + 1) % cells) * cells + (x0 % cells)];
          const d = g[((y0 + 1) % cells) * cells + ((x0 + 1) % cells)];
          out[y * N + x] = (a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy;
        }
      }
      return out;
    }
    const l4 = layer(4, 11);
    const l8 = layer(8, 23);
    const l16 = layer(16, 37);
    const l32 = layer(32, 51);
    const l64 = layer(64, 73);
    const l128 = layer(128, 97);
    const fib = layer(256, 131);
    const data = new Uint8Array(N * N * 4);
    for (let i = 0; i < N * N; i++) {
      const y = (i / N) | 0;
      const x = i % N;
      const lo = l4[i] * 0.5 + l8[i] * 0.3 + l16[i] * 0.2;
      const hi = l32[i] * 0.45 + l64[i] * 0.35 + l128[i] * 0.2;
      const fx = ((x * 0.25) | 0) % N;
      const f = fib[y * N + fx] * 0.6 + l128[i] * 0.4;
      data[i * 4] = lo * 255;
      data[i * 4 + 1] = hi * 255;
      data[i * 4 + 2] = f * 255;
      data[i * 4 + 3] = 255;
    }
    const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
    t.colorSpace = THREE.NoColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.minFilter = THREE.LinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.needsUpdate = true;
    return t;
  }

  function makeGroundTex() {
    const S = 1024;
    const cv = document.createElement('canvas');
    cv.width = cv.height = S;
    const g = cv.getContext('2d');
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, S, S);
    let seed = 7;
    const r = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    function dab(x, y, len, w, ang, al) {
      g.save();
      g.translate(x, y);
      g.rotate(ang);
      const steps = Math.max(4, (len / 3) | 0);
      for (let i = 0; i < steps; i++) {
        const t = i / (steps - 1);
        const tw = w * Math.sin(Math.PI * Math.min(1, t * 1.15)) * (0.7 + 0.3 * r());
        if (r() < 0.14) continue;
        g.globalAlpha = al * (0.5 + 0.5 * r());
        g.beginPath();
        g.ellipse(t * len - len / 2, (r() - 0.5) * w * 0.25, (len / steps) * 1.2, Math.max(0.6, tw), 0, 0, Math.PI * 2);
        g.fill();
      }
      g.restore();
    }
    g.fillStyle = '#3a342e';
    for (let c = 0; c < 55; c++) {
      const cx = r() * S;
      const cy = r() * S;
      const n = 4 + ((r() * 8) | 0);
      const base = r() * Math.PI;
      for (let i = 0; i < n; i++) {
        dab(cx + (r() - 0.5) * 68, cy + (r() - 0.5) * 38, 14 + r() * 24, 2 + r() * 3.5, base + (r() - 0.5) * 0.9, 0.22 + r() * 0.22);
      }
    }
    for (let i = 0; i < 20; i++) dab(r() * S, r() * S, 80 + r() * 140, 2.5 + r() * 4, (r() - 0.5) * 0.5, 0.1 + r() * 0.1);
    for (let i = 0; i < 320; i++) {
      g.globalAlpha = 0.06 + r() * 0.14;
      g.beginPath();
      g.arc(r() * S, r() * S, 0.6 + r() * 1.6, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.NoColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(2, 2);
    t.anisotropy = Math.min(4, SR.renderer.capabilities.getMaxAnisotropy());
    return t;
  }

  function hex(h) {
    return new THREE.Color(h);
  }

  function build() {
    const r = SR.renderer;
    noiseTex = makeNoise(256);
    const hasDepth = Boolean(r.capabilities.isWebGL2 || r.extensions.get('WEBGL_depth_texture'));
    rt = new THREE.WebGLRenderTarget(4, 4, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      depthBuffer: true,
    });
    rt.texture.colorSpace = THREE.LinearSRGBColorSpace;
    if (hasDepth) {
      rt.depthTexture = new THREE.DepthTexture(4, 4);
      rt.depthTexture.format = THREE.DepthFormat;
      rt.depthTexture.type = THREE.UnsignedIntType;
    }

    postMat = new THREE.ShaderMaterial({
      vertexShader: POST_VS,
      fragmentShader: POST_FS,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tCol: { value: rt.texture },
        tDep: { value: hasDepth ? rt.depthTexture : null },
        tNoise: { value: noiseTex },
        uRes: { value: new THREE.Vector2(4, 4) },
        uNear: { value: SR.camera.near },
        uFar: { value: SR.camera.far },
        uHasDepth: { value: hasDepth ? 1 : 0 },
        uInk: { value: hex(C.ink) },
        uPaper: { value: hex(C.paper) },
        uRed: { value: hex(C.red) },
        uContrast: { value: C.contrast },
        uBands: { value: C.bands },
        uSoft: { value: C.soft },
        uWashMix: { value: C.washMix },
        uColorKeep: { value: C.colorKeep },
        uSakuraMode: { value: 0 },
        uEdge: { value: C.edge },
        uEdgeTh: { value: C.edgeTh },
        uWobble: { value: C.wobble },
        uGrain: { value: C.grain },
        uFiber: { value: C.fiber },
        uRedK: { value: C.redK },
        uVign: { value: C.vign },
        uEdges: { value: 1 },
        uFxKeep: { value: 0 },
        uKeepA: { value: 0 },
      },
    });

    postScene = new THREE.Scene();
    postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), postMat);
    quad.frustumCulled = false;
    postScene.add(quad);

    groundTex = makeGroundTex();
    orig.groundMap = SR.matGround ? SR.matGround.map : null;
    orig.rings = (SR.rings || []).map((R) => R.m.material.color.clone());
    orig.flashes = (SR.flashes || []).map((F) => F.m.material.color.clone());
    ok = true;
  }

  function syncUniforms() {
    if (!postMat) return;
    const u = postMat.uniforms;
    u.uInk.value.set(C.ink);
    u.uPaper.value.set(C.paper);
    u.uRed.value.set(C.red);
    u.uContrast.value = C.contrast;
    u.uBands.value = C.bands;
    u.uSoft.value = C.soft;
    u.uWashMix.value = C.washMix;
    u.uColorKeep.value = C.colorKeep;
    u.uFxKeep.value = SR.fx && SR.fx.length && C.colorKeep > 0 ? SUMIE_FX_KEEP : 0;
    u.uEdge.value = C.edge;
    u.uEdgeTh.value = C.edgeTh;
    u.uWobble.value = C.wobble;
    u.uGrain.value = C.grain;
    u.uFiber.value = C.fiber;
    u.uRedK.value = C.redK;
    u.uVign.value = C.vign;
    const mapId = SR && SR.getMap ? SR.getMap() : 0;
    u.uSakuraMode.value = mapId === 1 ? 1.0 : 0.0;
  }

  function applyScene() {
    if (!ok || !SR) return;
    syncUniforms();
    const mapId = SR.getMap ? SR.getMap() : 0;
    if (SR.matGround) {
      const wantBrush = Boolean(C.on && C.groundBrush && mapId === 0);
      const nextMap = wantBrush ? groundTex : orig.groundMap;
      if (SR.matGround.map !== nextMap) {
        SR.matGround.map = nextMap;
        SR.matGround.needsUpdate = true;
      }
    }
    if (SR.rings) {
      for (let i = 0; i < SR.rings.length; i++) {
        if (C.on) SR.rings[i].m.material.color.set(C.ink);
        else if (orig.rings[i]) SR.rings[i].m.material.color.copy(orig.rings[i]);
      }
    }
    if (SR.flashes) {
      for (let i = 0; i < SR.flashes.length; i++) {
        if (C.on) SR.flashes[i].m.material.color.set(C.ink);
        else if (orig.flashes[i]) SR.flashes[i].m.material.color.copy(orig.flashes[i]);
      }
    }
  }

  /* Con el filtro puesto, los materiales de los efectos (SR.fx) restan en el alfa lo que cubren; todo lo demás lo deja en 1.
     Se quita al acabar: en la Mesa AR el alfa es la habitación de verdad */
  function fxMask(on) {
    for (const m of SR.fx || []) {
      if (m.blending !== THREE.CustomBlending) {
        m.blending = THREE.CustomBlending;
        m.blendSrc = THREE.SrcAlphaFactor;
        m.blendDst = THREE.OneMinusSrcAlphaFactor;
        m.blendDstAlpha = THREE.OneMinusSrcAlphaFactor;
      }
      m.blendSrcAlpha = on ? THREE.ZeroFactor : THREE.OneFactor;
    }
  }

  /* to: dónde deja la imagen (sin nada, la pantalla). Devuelve la profundidad de la escena, para poner niebla encima */
  function render(to) {
    if (!ok || !SR) return null;
    const r = SR.renderer;
    const s = SR.scene;
    const cam = SR.camera;
    try {
      const v = r.getDrawingBufferSize(SUMIE._v || (SUMIE._v = new THREE.Vector2()));
      if (v.x > 0 && v.y > 0 && (v.x !== sz.w || v.y !== sz.h)) {
        sz.w = v.x;
        sz.h = v.y;
        rt.setSize(v.x, v.y);
        postMat.uniforms.uRes.value.set(v.x, v.y);
      }
      const q = SR.getQuality ? SR.getQuality() : 2;
      const mapId = SR.getMap ? SR.getMap() : 0;
      postMat.uniforms.uEdges.value = q === 0 ? 0.0 : 1.0;
      postMat.uniforms.uSakuraMode.value = mapId === 1 ? 1.0 : 0.0;
      postMat.uniforms.uNear.value = cam.near;
      postMat.uniforms.uFar.value = cam.far;
      postMat.uniforms.uKeepA.value = to ? 1 : 0;

      r.setRenderTarget(rt);
      fxMask(true);
      r.render(s, cam);
      fxMask(false);
      r.setRenderTarget(to || null);
      r.render(postScene, postCam);
      return rt.depthTexture || null;
    } catch (e) {
      fxMask(false);
      console.error('[sumie]', e);
      SUMIE.on = false;
      C.on = 0;
      try {
        r.setRenderTarget(null);
      } catch (_) {}
      applyScene();
      if (!to) r.render(s, cam);
      return null;
    }
  }

  const SLIDERS = [
    ['washMix', 'Mezcla Sumi-e', 0, 1, 0.02],
    ['colorKeep', 'Color escena', 0, 1, 0.02],
    ['contrast', 'Tinta (contraste)', 0.6, 2.5, 0.05],
    ['bands', 'Tonos aguada', 2, 8, 1],
    ['soft', 'Suavidad', 0, 1, 0.05],
    ['edge', 'Contorno pincel', 0, 3, 0.05],
    ['edgeTh', 'Sensib. contorno', 0.01, 0.15, 0.005],
    ['wobble', 'Temblor trazo', 0, 0.008, 0.0002],
    ['grain', 'Grano pincel', 0, 0.8, 0.02],
    ['fiber', 'Papel washi', 0, 1.5, 0.05],
    ['redK', 'Rojo bermellón', 0, 1.5, 0.05],
    ['vign', 'Viñeta', 0, 1.2, 0.05],
  ];
  const COLORS = [
    ['ink', 'Tinta'],
    ['paper', 'Papel'],
    ['red', 'Rojo'],
  ];

  let syncPanelUI = null;
  let floatVisible = false;

  function buildPanel() {
    if (typeof document === 'undefined' || document.getElementById('smBtn')) return;
    const css = document.createElement('style');
    css.textContent = `
#smBtn{position:fixed;right:12px;top:40%;z-index:60;width:44px;height:44px;border-radius:50%;border:2px solid #16120f;background:#ece2cce8;color:#16120f;font:700 22px Georgia,serif;box-shadow:0 2px 6px rgba(0,0,0,.28);cursor:pointer;touch-action:manipulation}
#smBtn.off{opacity:.48}
#smP{position:fixed;right:64px;top:10px;bottom:10px;width:min(308px,80vw);z-index:61;overflow:auto;background:#ece2ccf5;color:#16120f;border:2px solid #16120f;border-radius:6px;padding:10px 12px;font:13px system-ui,sans-serif;display:none;-webkit-overflow-scrolling:touch;box-shadow:4px 6px 18px rgba(0,0,0,.35)}
#smP h3{margin:0 0 8px;font:700 16px Georgia,serif;display:flex;justify-content:space-between;align-items:center}
#smP .presets{display:grid;grid-template-columns:1fr 1fr;gap:5px;margin:6px 0 8px}
#smP .presets button{margin:0;padding:6px 4px;font-size:12px;background:#faf4e8;color:#16120f;border:1.5px solid #16120f;border-radius:4px;cursor:pointer;font-weight:700}
#smP .presets button.active{background:#c8102e;color:#fff;border-color:#c8102e}
#smP label{display:block;margin:6px 0 0}#smP input[type=range]{width:100%;height:24px;accent-color:#c8102e}
#smP .row{display:flex;gap:10px;flex-wrap:wrap;margin:6px 0}
#smP .row label{margin:0;display:flex;align-items:center;gap:4px;font-weight:600}
#smP input[type=color]{width:30px;height:24px;border:1px solid #16120f;padding:0;background:none;cursor:pointer}
#smP .foot{display:flex;gap:6px;margin-top:10px}
#smP .foot button{flex:1;font:600 12px system-ui;padding:7px 8px;border:1.5px solid #16120f;background:#16120f;color:#ece2cc;border-radius:4px;cursor:pointer}
#smP .v{float:right;opacity:.75;font-variant-numeric:tabular-nums}`;
    document.head.appendChild(css);

    const b = document.createElement('button');
    b.id = 'smBtn';
    b.type = 'button';
    b.textContent = '🖌';
    b.title = 'Posprocesado Sumi-e';
    b.style.display = floatVisible ? '' : 'none';

    const p = document.createElement('div');
    p.id = 'smP';

    let h =
      '<h3><span>🖌 Posprocesado Sumi-e</span><label style="margin:0;font:600 12px system-ui;cursor:pointer"><input type="checkbox" id="smOn"> activo</label></h3>';
    h +=
      '<div class="presets">' +
      Object.entries(SUMIE_PRESETS)
        .map(([id, pr]) => `<button type="button" data-pr="${id}">${pr.label}</button>`)
        .join('') +
      '</div>';
    h +=
      '<div class="row">' +
      COLORS.map(([k, n]) => `<label><input type="color" data-k="${k}"> ${n}</label>`).join('') +
      '</div>';
    h +=
      '<label style="margin:4px 0 6px;font-weight:600;cursor:pointer"><input type="checkbox" id="smGround"> Suelo con pinceladas (Azoteas)</label>';
    for (const [k, n, mi, ma, st] of SLIDERS) {
      h += `<label>${n} <span class="v" id="smv_${k}"></span><input type="range" data-k="${k}" min="${mi}" max="${ma}" step="${st}"></label>`;
    }
    h +=
      '<div class="foot"><button type="button" id="smCopy">📋 Copiar JSON</button><button type="button" id="smReset">↺ Defecto</button></div>';
    p.innerHTML = h;
    document.body.append(b, p);

    const syncUI = () => {
      b.classList.toggle('off', !C.on);
      p.querySelector('#smOn').checked = !!C.on;
      p.querySelector('#smGround').checked = !!C.groundBrush;
      p.querySelectorAll('[data-pr]').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.pr === C.preset);
      });
      p.querySelectorAll('input[data-k]').forEach((inp) => {
        const k = inp.dataset.k;
        inp.value = C[k];
        const vEl = p.querySelector('#smv_' + k);
        if (vEl) {
          const st = Number(inp.step);
          vEl.textContent = Number(C[k]).toFixed(st < 0.01 ? 4 : st < 1 ? 2 : 0);
        }
      });
    };

    b.addEventListener('click', (e) => {
      e.stopPropagation();
      p.style.display = p.style.display === 'block' ? 'none' : 'block';
      syncUI();
    });

    ['pointerdown', 'touchstart', 'mousedown'].forEach((ev) => {
      p.addEventListener(ev, (e) => e.stopPropagation(), { passive: true });
      b.addEventListener(ev, (e) => e.stopPropagation(), { passive: true });
    });

    p.querySelectorAll('[data-pr]').forEach((btn) => {
      btn.addEventListener('click', () => {
        SUMIE.applyPreset(btn.dataset.pr);
        syncUI();
      });
    });

    p.addEventListener('input', (e) => {
      const i = e.target;
      if (i.id === 'smOn') {
        C.on = i.checked ? 1 : 0;
        SUMIE.on = !!C.on;
        applyScene();
      } else if (i.id === 'smGround') {
        C.groundBrush = i.checked ? 1 : 0;
        applyScene();
      } else if (i.dataset.k) {
        const k = i.dataset.k;
        C[k] = i.type === 'color' ? i.value : Number(i.value);
        C.preset = 'custom';
        syncUniforms();
      }
      syncUI();
      save();
    });

    p.querySelector('#smCopy').addEventListener('click', () => {
      const txt = JSON.stringify(C, null, 2);
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).catch(() => {});
      }
      const btn = p.querySelector('#smCopy');
      btn.textContent = '✔ Copiado';
      setTimeout(() => (btn.textContent = '📋 Copiar JSON'), 1200);
    });

    p.querySelector('#smReset').addEventListener('click', () => {
      C = normalizeConfig(SUMIE_DEFAULTS);
      SUMIE.on = true;
      applyScene();
      syncUI();
      save();
    });

    syncPanelUI = syncUI;
    syncUI();
  }

  const SUMIE = {
    on: false,
    presets: SUMIE_PRESETS,
    defaults: SUMIE_DEFAULTS,
    sliders: SLIDERS,
    colors: COLORS,
    init(sr) {
      try {
        SR = sr;
        THREE = sr.THREE || globalThis.THREE;
        build();
        SUMIE.on = !!C.on;
        applyScene();
        buildPanel();
      } catch (e) {
        console.error('[sumie] init', e);
        SUMIE.on = false;
      }
    },
    render,
    onSceneSync() {
      applyScene();
    },
    applyPreset(id) {
      const pr = SUMIE_PRESETS[id];
      if (!pr) return;
      C = normalizeConfig(Object.assign({}, C, pr, { preset: id, on: 1 }));
      SUMIE.on = true;
      applyScene();
      save();
      if (syncPanelUI) syncPanelUI();
    },
    setEnabled(enabled) {
      C.on = enabled ? 1 : 0;
      SUMIE.on = !!C.on;
      applyScene();
      save();
      if (syncPanelUI) syncPanelUI();
    },
    setParam(k, val) {
      if (k === 'on') {
        SUMIE.setEnabled(!!val);
        return;
      }
      if (k === 'groundBrush') {
        C.groundBrush = val ? 1 : 0;
        applyScene();
        save();
        if (syncPanelUI) syncPanelUI();
        return;
      }
      if (Object.prototype.hasOwnProperty.call(SUMIE_DEFAULTS, k)) {
        C = normalizeConfig(Object.assign({}, C, { [k]: val, preset: 'custom' }));
        syncUniforms();
        applyScene();
        save();
        if (syncPanelUI) syncPanelUI();
      }
    },
    reset() {
      C = normalizeConfig(SUMIE_DEFAULTS);
      SUMIE.on = true;
      applyScene();
      save();
      if (syncPanelUI) syncPanelUI();
    },
    setFloatingVisible(show) {
      floatVisible = !!show;
      if (typeof document !== 'undefined') {
        const b = document.getElementById('smBtn');
        const p = document.getElementById('smP');
        if (b) b.style.display = floatVisible ? '' : 'none';
        if (!floatVisible && p) p.style.display = 'none';
      }
    },
    isFloatingVisible() {
      return floatVisible;
    },
    tintSlash(ms, k) {
      if (!SUMIE.on || !ms || !ms[0]) return;
      ms[0].color.set(C.ink);
      if (ms[1] && !(k > 0.85)) ms[1].color.set('#4a443e');
    },
    cfg: () => C,
  };

  return SUMIE;
}

const SUMIE = createRuntime();
globalThis.SUMIE = SUMIE;

export { SUMIE };
