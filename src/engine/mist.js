/**
 * Noche de niebla · ambientación alternativa de Stick Rōnin 3D (Three.js 0.172.0)
 *
 * Tres piezas, todas detrás de un interruptor (Ajustes → Gráficos) y sin tocar las luces ni los materiales del juego:
 *  - createNight: sustituye a la pasada de papel (SUMIE.render). La escena se dibuja igual y al final se oscurece,
 *    se llena de niebla con volumen (rayo por pasos, a poca resolución) y lo que brilla se desborda.
 *    · Qué brilla: los materiales de efectos dejan su huella en el alfa (la misma idea que fxMask de sumie-post.js),
 *      más lo que ya es fuego o farol por su color. No hace falta HDR: vale en móvil.
 *    · El desenfoque más ancho del brillo se usa también de luz: cada golpe alumbra el suelo y la niebla de alrededor.
 *  - createGlows: ojos (y llamas de los faroles) en una sola llamada de dibujo; también sirve con el estilo de papel.
 *  - EYES: dónde tiene los ojos cada modelo, en la pose de reposo del GLB. Un modelo nuevo necesita su fila.
 */

/** Ojos por modelo: seg = tramo de la cabeza en su _rig.json; p = [separación, alto, fondo] del ojo derecho (el otro se refleja); r = radio. */
export const EYES = {
  zombie: { seg: 2, p: [0.021, 0.857, 0.068], r: 0.0125 },
  oni: { seg: 2, p: [0.0225, 0.858, 0.113], r: 0.0135 },
  ooni: { seg: 2, p: [0.0225, 0.708, 0.154], r: 0.0135 },
  shuten: { seg: 2, p: [0.071, 1.567, 0.318], r: 0.034 },
  kappa: { seg: 2, p: [0.041, 0.653, 0.154], r: 0.012 },
  tengu: { seg: 2, p: [0.031, 0.838, 0.193], r: 0.0095 },
  karasu: { seg: 15, p: [0.052, 0.853, 0.156], r: 0.0135 },
  karura: { seg: 2, p: [0.0215, 0.462, 0.263], r: 0.0085 },
  okami: { seg: 2, p: [0.094, 1.062, 0.722], r: 0.03 },
  heikegani: { seg: 0, p: [0.182, 0.79, 0.665], r: 0.05 },
  umibozu: { seg: 2, p: [0.92, 7.5, 2.95], r: 0.25 },
};

const EYE_K = 1.3; // tamaño de todos los ojos a la vez

/** Aspecto de la noche en cada mapa: amb = luz de la noche, fog = color de la niebla, moon = luz de la luna en la niebla,
    dens = cuánta, h = cómo de deprisa se acaba hacia arriba, thin = bruma general.
    day = 1: niebla de día. No oscurece ni cambia la escena (amb no cuenta), solo pone la niebla encima, clara; la usan las islas de los cerezos.
    fall: la niebla rebosa por los bordes y se deshace hacia abajo, en vez de llenar el vacío (0 = lo llena). */
export const LOOKS = [
  { name: 'ciudad', amb: [0.2, 0.235, 0.33], fog: [0.34, 0.4, 0.52], moon: [0.26, 0.31, 0.42], dens: 0.3, h: 0.62, thin: 0.02 },
  { name: 'islas', day: 1, glow: 0.75, amb: [1, 1, 1], fog: [1.14, 0.94, 0.9], moon: [0.32, 0.18, 0.08], dens: 0.2, h: 0.6, thin: 0.008, fall: 1 }, // atardecer: niebla melocotón y faroles que ya se notan
  { name: 'puerto', amb: [0.2, 0.25, 0.31], fog: [0.3, 0.4, 0.46], moon: [0.2, 0.29, 0.33], dens: 0.32, h: 0.5, thin: 0.02 },
  { name: 'fragua', amb: [0.5, 0.41, 0.38], fog: [0.36, 0.22, 0.17], moon: [0.2, 0.1, 0.06], dens: 0.26, h: 0.6, thin: 0.02 },
  { name: 'eclipse', amb: [0.3, 0.25, 0.28], fog: [0.31, 0.25, 0.28], moon: [0.21, 0.13, 0.15], dens: 0.3, h: 0.58, thin: 0.02 },
];

/** Coste por calidad (0 baja, 1 media, 2 alta): fog = la niebla se calcula a 1/fog de la pantalla; steps = pasos del rayo;
    bloom = tamaños del brillo (0 = sin brillo); lamps = faroles que alumbran; shafts = la luna hace sombras en la niebla. */
export const LEVELS = [
  { fog: 4, steps: 4, bloom: 0, lamps: 1, shafts: 0 },
  { fog: 3, steps: 7, bloom: 3, lamps: 3, shafts: 0 },
  { fog: 2, steps: 10, bloom: 4, lamps: 5, shafts: 1 },
];
const DAY_GLOW = 0.4; // de día, lo que brilla apenas se nota (cada mapa puede dar el suyo en `glow`)
const glowOf = (A) => (A.day ? A.glow || DAY_GLOW : 1);
const MAX_L = 6; // faroles + la luz tenue del rōnin

/** Velo fino que queda alrededor cuando estás por encima de la capa de niebla (azoteas, copas del bosque): `up` = metros sobre su base.
    Sin él, en lo alto no quedaría niebla ninguna; con tope, para que el rōnin se siga viendo limpio. */
export const veilAt = (look, up) => look.thin * (1 + 2 * Math.min(1, Math.max(0, (up - 2.5) / 8)));

/** ¿Ese mapa lleva la niebla de día? */
export const isDay = (map) => !!(LOOKS[map] && LOOKS[map].day);

/** Cuánta tinta lleva la imagen de noche: trazo en los cantos, mancha de aguada, pincel seco en los medios tonos y grano de papel (0-1); day = cuánto de las tres últimas en las islas, que ya llevan mucha en sus materiales. */
export const INK_NIGHT = { line: 0.9, wash: 0.75, dry: 0.6, paper: 0.55, day: 0.3 };

export const MIST_CFG = { fog: 1, glow: 1 };
const num = (v, d, lo, hi) => (Number.isFinite(+v) && v !== null && v !== '' ? Math.min(hi, Math.max(lo, +v)) : d);
/** Ajustes del jugador (niebla y brillo, 0-2) siempre dentro de su margen. */
export function normalizeMist(c) {
  const o = c || {};
  return { fog: num(o.fog, MIST_CFG.fog, 0, 2), glow: num(o.glow, MIST_CFG.glow, 0, 2) };
}

/** Los n faroles más cercanos, con una intensidad que llega a 0 justo antes de que otro ocupe su sitio (así no hay saltos de luz). */
export function pickLamps(lamps, x, z, n, reach = 17) {
  const near = [];
  for (const L of lamps || []) {
    const d = Math.hypot(L[0] - x, L[2] - z);
    if (d < reach) near.push({ L, d });
  }
  near.sort((a, b) => a.d - b.d);
  const next = near.length > n ? near[n].d : reach;
  return near.slice(0, n).map(({ L, d }) => ({ L, k: Math.min(1, Math.max(0, (Math.min(reach, next) - d) / 2.5)) }));
}

/** Posición en el mundo, hacia dónde mira, su derecha y el tamaño de la cabeza a partir de la matriz 4×4 (por columnas) de un tramo del modelo.
    Devuelve null si ese tramo está cortado (la matriz de un corte lleva [15] = 0). */
export function eyeFrame(D, off, p, side, out) {
  if (!D || !(D[off + 15] > 0.5)) return null;
  const x = p[0] * side, y = p[1], z = p[2], o = out || {};
  o.x = D[off] * x + D[off + 4] * y + D[off + 8] * z + D[off + 12];
  o.y = D[off + 1] * x + D[off + 5] * y + D[off + 9] * z + D[off + 13];
  o.z = D[off + 2] * x + D[off + 6] * y + D[off + 10] * z + D[off + 14];
  const k = Math.hypot(D[off + 4], D[off + 5], D[off + 6]) || 1, kr = Math.hypot(D[off], D[off + 1], D[off + 2]) || 1, kf = Math.hypot(D[off + 8], D[off + 9], D[off + 10]) || 1;
  o.k = k;
  o.rx = (D[off] / kr) * side; o.ry = (D[off + 1] / kr) * side; o.rz = (D[off + 2] / kr) * side;
  o.ux = D[off + 4] / k; o.uy = D[off + 5] / k; o.uz = D[off + 6] / k;
  o.fx = D[off + 8] / kf; o.fy = D[off + 9] / kf; o.fz = D[off + 10] / kf;
  return o;
}

const GLOW_VS = `
attribute vec4 iP; attribute vec4 iR; attribute vec4 iC;
uniform float uMin; uniform vec4 uWin; uniform vec2 uRot;
varying vec2 vQ; varying vec4 vC;
void main(){
  vC = iC; vQ = position.xy * 2.0;
  /* en la Mesa AR la vista va en metros de verdad y el juego en miniatura: K es esa escala (1 en la pantalla) */
  float K = length(viewMatrix[0].xyz), R = iP.w * K;
  vec4 v = viewMatrix * vec4(iP.xyz, 1.0);
  float dist = max(0.1 * K, -v.z);
  v.xyz += normalize(-v.xyz) * min(0.16 * dist, R * 2.2); /* hacia la cámara: que no se lo coma la ceja */
  float s = max(R, uMin * dist);
  vec3 a = (viewMatrix * vec4(iR.xyz, 0.0)).xyz;
  float l = length(a.xy), w = iR.w;
  vec2 ax = l > 0.05 ? a.xy / l : vec2(1.0, 0.0);
  float asp = 1.0 + (w - 1.0) * min(1.0, l);
  v.xy += (ax * position.x * asp + vec2(-ax.y, ax.x) * position.y) * s * 6.0;
  gl_Position = projectionMatrix * v;
  vec2 q = iP.xz - uWin.xy; /* Mesa AR: solo dentro de la ventana */
  if (abs(uRot.x * q.x - uRot.y * q.y) > uWin.z || abs(uRot.y * q.x + uRot.x * q.y) > uWin.w) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`;
const GLOW_FS = `
uniform float uHalo; varying vec2 vQ; varying vec4 vC;
void main(){
  float d = length(vQ);
  if (d > 1.0) discard;
  float core = smoothstep(0.40, 0.20, d), hot = smoothstep(0.24, 0.05, d), halo = (1.0 - d) * (1.0 - d) * uHalo;
  /* el centro tapa lo que hay debajo (rojo también sobre un lobo blanco); el halo se suma y tapa a medias */
  vec3 c = mix(vC.rgb, mix(vC.rgb, vec3(1.0, 0.6, 0.42), 0.6), hot);
  gl_FragColor = vec4(c * min(1.0, core + halo), min(1.0, core + halo * 0.6)) * vC.a;
}`;

/** Ojos y llamas: un cuadro por luz mirando a la cámara, todos en una llamada de dibujo. */
export function createGlows(THREE, { max = 900, uWin, uRot } = {}) {
  const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1);
  g.index = q.index;
  g.setAttribute('position', q.attributes.position);
  const A = {};
  for (const k of ['iP', 'iR', 'iC']) {
    A[k] = new Float32Array(max * 4);
    g.setAttribute(k, new THREE.InstancedBufferAttribute(A[k], 4).setUsage(THREE.DynamicDrawUsage));
  }
  g.instanceCount = 0;
  const mat = new THREE.ShaderMaterial({
    vertexShader: GLOW_VS, fragmentShader: GLOW_FS, transparent: true, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    uniforms: { uMin: { value: 0.0016 }, uHalo: { value: 0.5 }, uWin: uWin || { value: new THREE.Vector4(0, 0, 1e6, 1e6) }, uRot: uRot || { value: new THREE.Vector2(1, 0) } },
  });
  const mesh = new THREE.Mesh(g, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  mesh.visible = false;
  const E = {}, G = { mesh, mat, max, n: 0, eyes: 0, cam: [0, 0, 0] };
  G.begin = (cam) => { G.n = G.eyes = 0; if (cam) { G.cam[0] = cam.x; G.cam[1] = cam.y; G.cam[2] = cam.z; } };
  G.put = (x, y, z, ax, ay, az, asp, r, cr, cg, cb, a) => {
    if (G.n >= max || !(a > 0.01) || !Number.isFinite(x + y + z)) return false;
    const o = G.n++ * 4, { iP, iR, iC } = A;
    iP[o] = x; iP[o + 1] = y; iP[o + 2] = z; iP[o + 3] = r;
    iR[o] = ax; iR[o + 1] = ay; iR[o + 2] = az; iR[o + 3] = asp;
    iC[o] = cr; iC[o + 1] = cg; iC[o + 2] = cb; iC[o + 3] = a;
    return true;
  };
  /* un ojo: se apaga cuando la cara mira hacia el otro lado. up inclina el ojo (mirada de enfado) */
  const eye = (e, r, a) => {
    const dx = G.cam[0] - e.x, dy = G.cam[1] - e.y, dz = G.cam[2] - e.z, d = Math.hypot(dx, dy, dz) || 1;
    const f = (e.fx * dx + e.fy * dy + e.fz * dz) / d, t = Math.min(1, Math.max(0, (f + 0.22) / 0.4));
    G.eyes++;
    G.put(e.x, e.y, e.z, e.rx + e.ux * 0.42, e.ry + e.uy * 0.42, e.rz + e.uz * 0.42, 1.55, r, 1, 0.07, 0.045, a * t * t * (3 - 2 * t));
  };
  /** Los dos ojos de una cabeza a partir de su matriz (16 números de D desde off). flare > 1: va a atacar. */
  G.at = (D, off, kind, a = 1, flare = 1) => {
    const K = EYES[kind];
    let n = 0;
    if (K) for (const sd of [-1, 1]) { const e = eyeFrame(D, off, K.p, sd, E); if (!e) return n; eye(e, K.r * EYE_K * e.k * flare, a); n++; }
    return n;
  };
  /** Lo mismo con el cuerpo de la fila row de un modelo (models/zmodel.js). */
  G.model = (M, row, kind, a = 1, flare = 1) => (M && M.data && row >= 0 && EYES[kind] ? G.at(M.data, (row * M.TW + EYES[kind].seg * 4) * 4, kind, a, flare) : 0);
  /** Los dos ojos de una cabeza suelta: c = centro, R/U/F = sus ejes, p = [separación, alto, fondo], r = radio. */
  G.head = (c, R, U, F, p, r, a = 1, flare = 1) => {
    for (const sd of [-1, 1]) {
      E.x = c[0] + R[0] * p[0] * sd + U[0] * p[1] + F[0] * p[2]; E.y = c[1] + R[1] * p[0] * sd + U[1] * p[1] + F[1] * p[2]; E.z = c[2] + R[2] * p[0] * sd + U[2] * p[1] + F[2] * p[2];
      E.fx = F[0]; E.fy = F[1]; E.fz = F[2]; E.rx = R[0] * sd; E.ry = R[1] * sd; E.rz = R[2] * sd; E.ux = U[0]; E.uy = U[1]; E.uz = U[2];
      eye(E, r * EYE_K * flare, a);
    }
  };
  /** Los dos ojos de un cuerpo dibujado con piezas: h = centro de la cabeza, yaw, fw/up/sep = dónde quedan, r = radio. */
  G.pair = (h, yaw, fw, up, sep, r, a = 1, flare = 1) => {
    const s = Math.sin(yaw), c = Math.cos(yaw);
    for (const sd of sep ? [-1, 1] : [1]) {
      E.x = h[0] + s * fw + c * sep * sd; E.y = h[1] + up; E.z = h[2] + c * fw - s * sep * sd;
      E.fx = s; E.fy = 0; E.fz = c; E.rx = c * sd; E.ry = 0; E.rz = -s * sd; E.ux = E.uz = 0; E.uy = sep ? 1 : 0;
      eye(E, r * EYE_K * flare, a);
    }
  };
  /** Ojo suelto que se ve desde cualquier lado (medusas, arañas). */
  G.dot = (x, y, z, r, a = 1) => { G.eyes++; return G.put(x, y, z, 0, 0, 0, 1, r, 1, 0.07, 0.045, a); };
  /** Llama de un farol. */
  G.lamp = (x, y, z, r, a = 1) => G.put(x, y, z, 0, 0, 0, 1, r, 1, 0.55, 0.2, a);
  G.end = (pxPerM) => {
    g.instanceCount = G.n;
    mesh.visible = G.n > 0;
    if (pxPerM) mat.uniforms.uMin.value = pxPerM;
    if (!G.n) return;
    for (const k in A) { const at = g.attributes[k]; if (at.clearUpdateRanges) { at.clearUpdateRanges(); at.addUpdateRange(0, G.n * 4); } at.needsUpdate = true; }
  };
  return G;
}

/* ---- la noche en la Mesa AR ---- */
const AR_L = 4; // la luz del rōnin, el último golpe y dos faroles
const AR_PARS = `
#if NUM_CLIPPING_PLANES > 6 && defined( LAMBERT )
uniform vec4 srN,srNw,srLP[${AR_L}];uniform vec3 srNa,srNf,srLC[${AR_L}];
#endif`;
const AR_FRAG = `
#if NUM_CLIPPING_PLANES > 6 && defined( LAMBERT )
if(srN.w>0.){
  vec3 w=((-vClipPosition-viewMatrix[3].xyz)*mat3(viewMatrix))/dot(viewMatrix[0].xyz,viewMatrix[0].xyz),li=srNa,lf=vec3(0.);
  for(int i=0;i<${AR_L};i++){vec3 q=w-srLP[i].xyz;float d=dot(q,q),a=max(0.,1.-d/(srLP[i].w*srLP[i].w));q=srLC[i]*(a*a/(1.+d*.3));li+=q;if(i>0)lf+=q;}
  vec3 c=gl_FragColor.rgb,al=mix(vec3(dot(c,vec3(.299,.587,.114))),c,.78);
  /* la sangre y el rojo de peligro no se pierden en la oscuridad */
  if(srN.w<1.5)c=mix(al*mix(vec3(1.),al,.22)*li*1.12,c*.62,clamp((c.r-max(c.g,c.b)*1.5)*3.,0.,1.)*.7);
  /* niebla: lo que atraviesa la mirada hasta este punto, en una sola cuenta (sin pasos ni pasadas), con manchas que se mueven */
  float up=max(.3,normalize(cameraPosition-w).y),n=sin(w.x*.42+srNw.x+1.6*sin(w.z*.31+srNw.y))*sin(w.z*.47-srNw.y+1.6*sin(w.x*.27-srNw.x));
  float fo=mix(.3,1.,smoothstep(1.,4.5,length(w.xz-srLP[0].xz))),F=1.-exp(-(srN.z*exp(-max(w.y-srN.x,0.)*srN.y+(srN.w>1.5?min(w.y-srN.x,0.):0.))*(.12+2.1*smoothstep(-.25,.8,n))*fo+srNw.z)/up);
  gl_FragColor.rgb=mix(c,srNf+lf*.35,F);
}
#endif`;
/** Noche de niebla para la Mesa AR. Allí no se puede copiar la pantalla para repintarla, así que cada material del mundo se pinta ya de noche y con su niebla.
    Se cuela en el trozo de three que pinta la niebla y solo existe con los planos de recorte de la mesa: en la pantalla no cambia nada. Los efectos no son Lambert: siguen a plena luz y por eso brillan. */
export function arNight(THREE) {
  const C = THREE.ShaderChunk, V = (x = 0, y = 0, z = 0, w = 0) => ({ value: { x, y, z, w } }); /* objetos sueltos: three copia los suyos en cada material, estos los comparten todos */
  if (C.__srNight) return C.__srNight;
  const u = { srN: V(), srNw: V(), srNa: V(), srNf: V(), srLP: { value: Array.from({ length: AR_L }, () => new THREE.Vector4(0, -999, 0, 1)) }, srLC: { value: Array.from({ length: AR_L }, () => new THREE.Vector3()) } };
  C.fog_pars_fragment += AR_PARS; C.fog_fragment += AR_FRAG; Object.assign(THREE.ShaderLib.lambert.uniforms, u);
  const rgb = (q, a, k = 1) => { q.x = a[0] * k; q.y = a[1] * k; q.z = a[2] * k; };
  /** q = { look (LOOKS), base (altura del suelo), focus, time, fog, glow, lamps, hit: { p, c, k } } o null para volver al papel */
  return (C.__srNight = { u, set(q) {
    const N = u.srN.value, W = u.srNw.value, P = u.srLP.value, K = u.srLC.value; if (!q) { N.w = 0; return; }
    const A = q.look, t = q.time || 0, [x, y, z] = q.focus; N.x = q.base; N.y = A.h; N.z = A.dens * q.fog * AR_NIGHT.fog * (A.day ? AR_NIGHT.day : 1); N.w = A.day ? 2 : 1; W.x = t * 0.16; W.y = t * 0.11; W.z = A.thin * q.fog * 2;
    rgb(u.srNa.value, A.amb, AR_NIGHT.amb); rgb(u.srNf.value, A.fog.map((v, i) => { const c = (q) => q[i] * 0.75 + (q[0] + q[1] + q[2]) / 12, m = c(A.fog) * 0.68 + c(A.moon) * 0.8; return m; })); /* algo menos azul que en la pantalla: aquí se ve junto a la habitación */ P[0].set(x, y + 1.5, z, 6.5); K[0].set(0.36, 0.35, 0.37);
    const h = q.hit, g = h ? h.k * q.glow * 1.6 : 0; if (g > 0.01) { P[1].set(h.p[0], h.p[1], h.p[2], 6); K[1].set(h.c[0] * g, h.c[1] * g, h.c[2] * g); } else K[1].set(0, 0, 0);
    const L = pickLamps(q.lamps, x, z, AR_L - 2); for (let i = 0; i < AR_L - 2; i++) { const l = L[i]; if (!l) { K[i + 2].set(0, 0, 0); continue; } const k = l.k * (l.L[3] || 1) * (1 + 0.07 * Math.sin(t * 7 + l.L[0] * 3)); P[i + 2].set(l.L[0], l.L[1], l.L[2], 8); K[i + 2].set(1.15 * k, 0.62 * k, 0.26 * k); }
  } });
}
/** amb: la habitación tiene luz, así que la noche de la mesa es algo más clara; fog: cuánta niebla; day: cuánta más de día (clara sobre suelo claro se ve menos) */
export const AR_NIGHT = { amb: 1.6, fog: 1.3, day: 1.6 };

const QUAD_VS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const COMMON = `
precision highp float;
varying vec2 vUv;
uniform mat4 uIPV;
vec3 wpos(vec2 uv, float d){ vec4 p = uIPV * vec4(vec3(uv, d) * 2.0 - 1.0, 1.0); return p.xyz / p.w; }
float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
`;
/* lo que da luz propia: la huella de los efectos en el alfa + fuego, faroles y grietas al rojo vivo por su color */
const EMIT = `
uniform float uHotR; /* 1 en el Eclipse: allí el rojo puro son grietas que brillan */
uniform float uDay; /* 1 = niebla de día: solo dan luz los efectos, no la madera ni las flores al sol */
float emit(vec4 s){
  float mx = max(s.r, max(s.g, s.b)), mn = min(s.r, min(s.g, s.b)), sat = (mx - mn) / max(mx, 0.02);
  float warm = smoothstep(0.16, 0.34, (s.g - s.b) / max(0.02, mx - mn)) * step(s.g, s.r);
  float fire = smoothstep(0.42, 0.72, sat) * mix(smoothstep(0.8, 0.93, s.r) * step(s.b * 4.0, s.r) * uHotR, smoothstep(0.62, 0.86, mx), warm);
  return clamp(max(smoothstep(0.03, 0.55, 1.0 - s.a), fire * mix(0.62, 1.0, warm) * (1.0 - uDay)), 0.0, 1.0);
}
/* lo que se ve del suelo a través de un efecto: es gris, y el alfa dice cuánto puede ser. Se separa para que un tajo rojo sobre suelo claro no brille rosa */
float under(vec4 s){ return min(min(s.r, min(s.g, s.b)), s.a * 0.8) * step(s.a, 0.985); }`;

const FOG_FS = `${COMMON}
precision highp sampler3D;
uniform sampler2D tDep; uniform sampler3D tN;
uniform vec3 uCam, uFoc, uFog, uMoon, uWind;
uniform float uBase, uH, uDens, uThin, uFall;
uniform vec4 uLP[${MAX_L}]; uniform vec3 uLC[${MAX_L}];
#ifdef SHAFTS
#include <packing>
uniform sampler2D tSh; uniform mat4 uShM; uniform float uShOn;
float moonlit(vec3 p){
  vec3 q = (uShM * vec4(p, 1.0)).xyz;
  if (q.x < 0.0 || q.x > 1.0 || q.y < 0.0 || q.y > 1.0 || q.z > 1.0) return 1.0;
  return unpackRGBAToDepth(texture2D(tSh, q.xy)) < q.z - 0.004 ? 0.0 : 1.0;
}
#endif
float dens(vec3 p){
  float up = p.y - uBase, g = exp(up > 0.0 ? -up * uH : up * uFall);
  float n = texture(tN, p * vec3(0.055, 0.1, 0.055) + uWind).r * 0.66 + texture(tN, p * vec3(0.15, 0.22, 0.15) - uWind * 1.9).r * 0.34;
  float c = length((p - uFoc) * vec3(1.0, 0.7, 1.0));
  return uDens * (g * (0.05 + 3.4 * smoothstep(0.43, 0.68, n)) * mix(0.1, 1.0, smoothstep(1.2, 6.0, c)) + uThin);
}
void main(){
  vec3 e = wpos(vUv, texture2D(tDep, vUv).x), r = e - uCam;
  float L = length(r); r /= L; L = min(L, 60.0);
  /* solo se recorre la capa donde hay niebla */
  float top = uBase + 5.2, t0 = 0.0, t1 = L;
  if (uCam.y > top) t0 = r.y < -0.001 ? min(L, (top - uCam.y) / r.y) : L; else if (r.y > 0.001) t1 = min(L, (top - uCam.y) / r.y);
  if (uFall > 0.0 && r.y < -0.001) t1 = max(t0, min(t1, (uBase - 3.0 / uFall - uCam.y) / r.y));
  float T = exp(-uDens * uThin * (L - (t1 - t0))), dt = (t1 - t0) / float(STEPS), j = ign(gl_FragCoord.xy);
  vec3 S = uFog * (1.0 - T);
  if (dt > 0.001) for (int i = 0; i < STEPS; i++) {
    vec3 p = uCam + r * (t0 + (float(i) + j) * dt);
    float a = exp(-dens(p) * dt);
    float lit = 0.72;
    #ifdef SHAFTS
    lit = mix(0.72, uFall > 0.0 ? 0.55 + 0.45 * moonlit(p) : moonlit(p), uShOn); /* de día la sombra dentro de la niebla es suave: entera parecía una mancha en el cielo */
    #endif
    vec3 li = uFog + uMoon * lit;
    for (int k = 0; k < ${MAX_L}; k++) { vec3 q = p - uLP[k].xyz; float d2 = dot(q, q), f = max(0.0, 1.0 - d2 / (uLP[k].w * uLP[k].w)); li += uLC[k] * (f * f / (1.0 + d2 * 0.4)); }
    S += T * (1.0 - a) * li;
    T *= a;
  }
  gl_FragColor = vec4(S + (j - 0.5) / 255.0, T);
}`;

/* la trama de puntos del muestreo se borra con un promedio de 3×3 (cuatro lecturas entre píxeles) */
const SOFT_FS = `precision highp float; varying vec2 vUv; uniform sampler2D tCol; uniform vec2 uPx;
void main(){ gl_FragColor = 0.25 * (texture2D(tCol, vUv + uPx * vec2(-0.62, -0.62)) + texture2D(tCol, vUv + uPx * vec2(0.62, -0.62)) + texture2D(tCol, vUv + uPx * vec2(-0.62, 0.62)) + texture2D(tCol, vUv + uPx * vec2(0.62, 0.62))); }`;

const BRIGHT_FS = `precision highp float; varying vec2 vUv; uniform sampler2D tCol; uniform vec2 uPx;
${EMIT}
void main(){
  vec3 c = vec3(0.0);
  for (int i = 0; i < 4; i++) { vec2 o = vec2(i == 0 || i == 2 ? -1.0 : 1.0, i < 2 ? -1.0 : 1.0); vec4 s = texture2D(tCol, vUv + o * uPx); float e = emit(s); c += (s.rgb - under(s)) * e; }
  gl_FragColor = vec4(c * 0.25, 1.0);
}`;
const DOWN_FS = `precision highp float; varying vec2 vUv; uniform sampler2D tCol; uniform vec2 uPx;
void main(){
  vec3 c = texture2D(tCol, vUv).rgb * 4.0;
  c += texture2D(tCol, vUv - uPx).rgb + texture2D(tCol, vUv + uPx).rgb + texture2D(tCol, vUv + vec2(uPx.x, -uPx.y)).rgb + texture2D(tCol, vUv + vec2(-uPx.x, uPx.y)).rgb;
  gl_FragColor = vec4(c / 8.0, 1.0);
}`;
const UP_FS = `precision highp float; varying vec2 vUv; uniform sampler2D tCol; uniform vec2 uPx; uniform float uK;
void main(){
  vec2 h = uPx;
  vec3 c = texture2D(tCol, vUv + vec2(-h.x * 2.0, 0.0)).rgb + texture2D(tCol, vUv + vec2(h.x * 2.0, 0.0)).rgb + texture2D(tCol, vUv + vec2(0.0, h.y * 2.0)).rgb + texture2D(tCol, vUv + vec2(0.0, -h.y * 2.0)).rgb;
  c += (texture2D(tCol, vUv + h).rgb + texture2D(tCol, vUv - h).rgb + texture2D(tCol, vUv + vec2(h.x, -h.y)).rgb + texture2D(tCol, vUv + vec2(-h.x, h.y)).rgb) * 2.0;
  gl_FragColor = vec4(c / 12.0 * uK, 1.0);
}`;

const FINAL_FS = `${COMMON}
uniform sampler2D tCol, tDep, tFog, tGlow, tWide;
uniform vec2 uFogPx; uniform vec3 uAmb, uFog, uCam;
uniform float uGlow, uBloom;
uniform sampler2D tInk; uniform vec2 uPx, uNF; uniform vec4 uInk; /* uInk: trazo, mancha, pincel seco, papel (0 = sin tinta); uNF: 1/cerca y 1/cerca − 1/lejos */
uniform vec4 uLP[${MAX_L}]; uniform vec3 uLC[${MAX_L}];
${EMIT}
void main(){
  vec4 s = texture2D(tCol, vUv);
  vec3 col = s.rgb;
  float d = texture2D(tDep, vUv).x, L = dot(col, vec3(0.299, 0.587, 0.114)), em = emit(s);
  vec3 p = wpos(vUv, d);
  float line = 0.0;
  if (uInk.x > 0.001 && d < 0.99999) {
    /* TINTA (31 dic 2026): sin esto, de noche solo la llevaban los materiales y la oscuridad se la comía. Todo va pegado al mundo, no a la pantalla */
    vec2 q = vec2(p.x + p.y * 0.55, p.z - p.y * 0.8);
    vec4 a = texture2D(tInk, q * 0.085), b = texture2D(tInk, q * 0.31 + 0.37);
    /* el suelo se lleva la mancha entera; lo que no mira hacia arriba (muros y, sobre todo, quien se mueve), poca: si no, la mancha les corre por encima al andar */
    vec3 nn = normalize(cross(dFdx(p), dFdy(p)) + 1e-9); float up = mix(0.3, 1.0, smoothstep(0.75, 0.95, abs(nn.y)));
    /* mancha de aguada: se moja el papel y el pigmento se queda en la orilla */
    float w = a.r * 0.6 + b.r * 0.4 - 0.52, shore = exp(-abs(w) * 38.0);
    col *= 1.0 - uInk.y * up * (0.42 * smoothstep(-0.05, 0.05, w) + 0.5 * shore * smoothstep(0.3, 0.6, b.g));
    /* pincel seco: en los medios tonos se ven los pelos del pincel (los zombis, casi negros, se quedan lisos) */
    float h = texture2D(tInk, vec2((q.y - q.x * 0.25) * 0.5, (q.x + q.y * 0.25) * 0.06)).b;
    col *= 1.0 - uInk.z * (1.3 - 1.1 * up) * smoothstep(0.46, 0.7, h) * smoothstep(0.1, 0.2, L) * (1.0 - smoothstep(0.3, 0.7, L));
    /* grano del papel, más en lo claro */
    col *= 1.0 + uInk.w * (texture2D(tInk, q * 1.7).a - 0.5) * (0.35 + L);
    /* trazo: 1/distancia es lineal en una cara plana, así que solo salta en los cantos; se pinta por dentro de lo que está delante. Grueso, fino y a ratos cortado */
    vec2 o = uPx * mix(0.8, 2.1, b.r);
    float z = 1.0 / (uNF.x - d * uNF.y), lap = texture2D(tDep, vUv + vec2(o.x, 0.0)).x + texture2D(tDep, vUv - vec2(o.x, 0.0)).x + texture2D(tDep, vUv + vec2(0.0, o.y)).x + texture2D(tDep, vUv - vec2(0.0, o.y)).x - 4.0 * d;
    line = smoothstep(0.1, 0.35, lap * uNF.y * z * z) * smoothstep(0.24, 0.4, b.b * 0.6 + a.g * 0.4) * uInk.x * (1.0 - em);
    col *= 1.0 - line; L = dot(col, vec3(0.299, 0.587, 0.114));
  }

  /* niebla: 4 muestras de la imagen pequeña; pesan más las que están a la misma distancia (sin halos en los bordes) */
  vec4 F = vec4(0.0); float W = 0.0, dl = distance(p, uCam);
  vec2 g = vUv / uFogPx - 0.5, b = floor(g), f = g - b;
  for (int i = 0; i < 4; i++) {
    vec2 o = vec2(float(i - (i / 2) * 2), float(i / 2)), uv = (b + o + 0.5) * uFogPx;
    float w = mix(1.0 - f.x, f.x, o.x) * mix(1.0 - f.y, f.y, o.y) + 0.02;
    #ifdef SHARP
    w /= 0.12 + abs(distance(wpos(uv, texture2D(tDep, uv).x), uCam) - dl);
    #endif
    F += texture2D(tFog, uv) * w; W += w;
  }
  F /= W;

  /* noche: la escena se queda con la luz de la luna, la de los faroles y la de lo que brilla cerca */
  vec3 wide = uBloom > 0.5 ? texture2D(tWide, vUv).rgb : vec3(0.0), glow = uBloom > 0.5 ? texture2D(tGlow, vUv).rgb : vec3(0.0);
  vec3 li = uAmb + wide / (1.0 + wide * 0.9) * 1.35 * uGlow;
  for (int k = 0; k < ${MAX_L}; k++) { vec3 q = p - uLP[k].xyz; float d2 = dot(q, q), a = max(0.0, 1.0 - d2 / (uLP[k].w * uLP[k].w)); li += uLC[k] * (a * a / (1.0 + d2 * 0.3)); }
  vec3 alb = mix(vec3(L), col, 0.78);
  vec3 c = alb * mix(vec3(1.0), alb, 0.22) * li * 1.12;
  /* la sangre, la bufanda y el rojo de peligro no se pierden en la oscuridad */
  float red = clamp((col.r - max(col.g, col.b) * 1.5) * 3.0, 0.0, 1.0);
  c = mix(c, col * 0.62, red * 0.7);
  float un = under(s);
  c = mix(c, vec3(un) * li * 0.6 + (col - un) * (1.0 + 0.3 * uGlow), em);
  if (d > 0.99999) c = mix(uFog * 0.7, c, em);
  c = mix(c, col, uDay);

  c = c * mix(F.a, 1.0, em * 0.72) + F.rgb * (1.0 - em * 0.86) + wide / (1.0 + wide * 1.4) * (1.0 - F.a) * 0.8 * uGlow;
  glow *= uGlow * 1.25; c += glow / (1.0 + glow * 1.15); /* lo pequeño (ojos, chispas) brilla entero; lo grande no se quema a blanco */
  vec2 v = vUv - 0.5;
  c *= 1.0 - 0.42 * smoothstep(0.34, 0.86, length(v * vec2(1.0, 1.12))) * (1.0 - uDay);
  c = mix(c, 1.0 - exp(-c), smoothstep(0.75, 1.4, max(c.r, max(c.g, c.b))) * 0.5 * (1.0 - uDay)); /* lo muy brillante no se quema de golpe */
  gl_FragColor = vec4(c + (ign(gl_FragCoord.xy) - 0.5) / 255.0, 1.0);
}`;

/** Ruido 3D que se repite sin costuras (N³, un byte): tres tamaños de mancha. */
export function noise3(N = 32, seed = 7) {
  const out = new Uint8Array(N * N * N), oct = [[4, 0.55], [8, 0.3], [16, 0.15]], acc = new Float32Array(N * N * N);
  let s = seed;
  for (const [c, w] of oct) {
    const g = new Float32Array(c * c * c);
    for (let i = 0; i < g.length; i++) { s = (s * 16807) % 2147483647; g[i] = s / 2147483647; }
    const at = (x, y, z) => g[(((z % c) + c) % c) * c * c + (((y % c) + c) % c) * c + (((x % c) + c) % c)], sm = (t) => t * t * (3 - 2 * t);
    for (let z = 0, i = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, i++) {
      const X = (x / N) * c, Y = (y / N) * c, Z = (z / N) * c, x0 = X | 0, y0 = Y | 0, z0 = Z | 0, a = sm(X - x0), b = sm(Y - y0), d = sm(Z - z0), l = (p, q, t) => p + (q - p) * t;
      acc[i] += w * l(l(l(at(x0, y0, z0), at(x0 + 1, y0, z0), a), l(at(x0, y0 + 1, z0), at(x0 + 1, y0 + 1, z0), a), b), l(l(at(x0, y0, z0 + 1), at(x0 + 1, y0, z0 + 1), a), l(at(x0, y0 + 1, z0 + 1), at(x0 + 1, y0 + 1, z0 + 1), a), b), d);
    }
  }
  for (let i = 0; i < acc.length; i++) out[i] = Math.min(255, Math.max(0, Math.round(acc[i] * 255)));
  return out;
}

/** La pasada de noche (o de niebla de día). o: { THREE, renderer, scene, camera, sun, fx: () => materiales de efectos, getQuality, getMap, paint: (rt) => profundidad o null }. */
export function createNight(o) {
  const { THREE, renderer: r, scene, camera } = o, V2 = (x = 1, y = 1) => new THREE.Vector2(x, y), V3 = () => new THREE.Vector3();
  const N = { ok: true, cfg: normalizeMist(null), level: -1, focus: [0, 0, 0], base: 0, lamps: [], time: 0, passes: 0, error: null };
  const lp = Array.from({ length: MAX_L }, () => new THREE.Vector4(0, -999, 0, 1)), lc = Array.from({ length: MAX_L }, V3), ipv = new THREE.Matrix4(), sz = V2(0, 0), cur = V2(0, 0);
  const hotR = { value: 0 }, day = { value: 0 };
  const inkV = new THREE.Vector4(), nf = V2(), px = V2(); let blank = null;
  let rt = null, fog = null, soft = null, chain = [], mats = null, noise = null, prevClear = true;
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), qs = new THREE.Scene(), qc = new THREE.Camera();
  quad.frustumCulled = false;
  qs.add(quad);
  const target = (w, h, type) => { const t = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, type: type || THREE.UnsignedByteType, depthBuffer: false }); t.texture.colorSpace = THREE.NoColorSpace; return t; };
  const mat = (fs, uniforms, defines) => new THREE.ShaderMaterial({ vertexShader: QUAD_VS, fragmentShader: fs, uniforms, defines: defines || {}, depthTest: false, depthWrite: false });

  function drop() {
    for (const t of [rt, fog, soft, ...chain]) if (t) { if (t.depthTexture) t.depthTexture.dispose(); t.dispose(); }
    if (mats) for (const k in mats) mats[k].dispose();
    rt = fog = soft = mats = null; chain = []; N.level = -1; sz.set(0, 0);
  }
  function build(w, h, q) {
    drop();
    const K = LEVELS[q], half = r.extensions.get('EXT_color_buffer_float') || r.extensions.get('EXT_color_buffer_half_float') ? THREE.HalfFloatType : THREE.UnsignedByteType;
    if (!noise) { noise = new THREE.Data3DTexture(noise3(32), 32, 32, 32); noise.format = THREE.RedFormat; noise.type = THREE.UnsignedByteType; noise.minFilter = noise.magFilter = THREE.LinearFilter; noise.wrapS = noise.wrapT = noise.wrapR = THREE.RepeatWrapping; noise.unpackAlignment = 1; noise.needsUpdate = true; }
    rt = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, depthBuffer: true });
    rt.texture.colorSpace = THREE.LinearSRGBColorSpace;
    rt.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
    const fw = Math.max(8, Math.ceil(w / K.fog)), fh = Math.max(8, Math.ceil(h / K.fog));
    fog = target(fw, fh, half); soft = target(fw, fh, half);
    for (let i = 0, a = 4; i < K.bloom; i++, a *= 2) chain.push(target(Math.max(2, Math.ceil(w / a)), Math.max(2, Math.ceil(h / a)), half));
    const U = { tCol: { value: rt.texture }, tDep: { value: rt.depthTexture }, uIPV: { value: ipv }, uCam: { value: V3() }, uFog: { value: V3() }, uLP: { value: lp }, uLC: { value: lc } };
    mats = {
      fog: mat(FOG_FS, { ...U, tN: { value: noise }, uFoc: { value: V3() }, uMoon: { value: V3() }, uWind: { value: V3() }, uBase: { value: 0 }, uH: { value: 1 }, uDens: { value: 0 }, uThin: { value: 0 }, uFall: { value: 0 }, tSh: { value: null }, uShM: { value: new THREE.Matrix4() }, uShOn: { value: 0 } }, { STEPS: K.steps, ...(K.shafts ? { SHAFTS: 1 } : {}) }),
      soft: mat(SOFT_FS, { tCol: { value: fog.texture }, uPx: { value: V2(1 / fw, 1 / fh) } }),
      bright: mat(BRIGHT_FS, { tCol: { value: rt.texture }, uHotR: hotR, uDay: day, uPx: { value: V2(1 / w, 1 / h) } }),
      down: mat(DOWN_FS, { tCol: { value: null }, uPx: { value: V2() } }),
      up: mat(UP_FS, { tCol: { value: null }, uPx: { value: V2() }, uK: { value: 1 } }),
      final: mat(FINAL_FS, { ...U, uHotR: hotR, uDay: day, tInk: { value: null }, uPx: { value: px }, uNF: { value: nf }, uInk: { value: inkV }, tFog: { value: soft.texture }, tGlow: { value: chain[0] ? chain[0].texture : null }, tWide: { value: chain.length ? chain[chain.length - 2].texture : null }, uFogPx: { value: V2(1 / fw, 1 / fh) }, uAmb: { value: V3() }, uGlow: { value: 1 }, uBloom: { value: chain.length ? 1 : 0 } }, q > 0 ? { SHARP: 1 } : {}),
    };
    mats.up.blending = THREE.CustomBlending; mats.up.blendSrc = mats.up.blendDst = THREE.OneFactor; mats.up.transparent = true;
    N.level = q; sz.set(w, h); px.set(1 / w, 1 / h);
  }

  /* los efectos restan en el alfa lo que cubren; al acabar cada material vuelve a estar como estaba (en la Mesa AR el alfa es la habitación) */
  const KEYS = ['blending', 'blendSrc', 'blendDst', 'blendSrcAlpha', 'blendDstAlpha'];
  let held = [];
  function mask(on) {
    if (!on) { for (const [m, v] of held) KEYS.forEach((k, i) => { m[k] = v[i]; }); held = []; return; }
    for (const m of new Set(o.fx ? o.fx() : [])) {
      if (!m || !m.transparent || (m.blending !== THREE.NormalBlending && m.blending !== THREE.AdditiveBlending && m.blending !== THREE.CustomBlending)) continue;
      held.push([m, KEYS.map((k) => m[k])]);
      if (m.blending !== THREE.CustomBlending) { m.blendSrc = THREE.SrcAlphaFactor; m.blendDst = m.blending === THREE.AdditiveBlending ? THREE.OneFactor : THREE.OneMinusSrcAlphaFactor; m.blending = THREE.CustomBlending; }
      m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneMinusSrcAlphaFactor;
    }
  }
  function pass(m, to, keep) { quad.material = m; r.setRenderTarget(to); r.autoClear = !keep; r.render(qs, qc); N.passes++; }

  function uniforms() {
    const K = LEVELS[N.level], A = LOOKS[o.getMap ? o.getMap() : 0] || LOOKS[0], f = mats.fog.uniforms, z = mats.final.uniforms, c = N.cfg, [x, y, w] = N.focus;
    ipv.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
    f.uCam.value.setFromMatrixPosition(camera.matrixWorld); z.uCam.value.copy(f.uCam.value);
    f.uFog.value.fromArray(A.fog).multiplyScalar(0.62); z.uFog.value.copy(f.uFog.value);
    f.uMoon.value.fromArray(A.moon); f.uFoc.value.set(x, y + 0.9, w); f.uBase.value = N.base; f.uH.value = A.h; f.uFall.value = A.fall || 0; f.uDens.value = A.dens * c.fog; f.uThin.value = veilAt(A, y - N.base);
    f.uWind.value.set(N.time * 0.011, N.time * 0.004, N.time * 0.007);
    z.uAmb.value.fromArray(A.amb); z.uGlow.value = c.glow * glowOf(A);
    hotR.value = A.name === 'eclipse' ? 1 : 0; day.value = A.day ? 1 : 0;
    const S = o.sun && o.sun.shadow, on = !!(K.shafts && S && S.map && o.sun.castShadow);
    f.uShOn.value = on ? 1 : 0; f.tSh.value = on ? S.map.texture : null; if (on) f.uShM.value.copy(S.matrix);
    const L = pickLamps(N.lamps, x, w, K.lamps);
    lp[0].set(x, y + 1.5, w, 6.5); lc[0].set(0.3, 0.29, 0.31).multiplyScalar(A.day ? 0 : 1); /* luz tenue que acompaña al rōnin: siempre se le ve */
    for (let i = 1; i < MAX_L; i++) { const q = L[i - 1]; if (!q) { lp[i].set(0, -999, 0, 1); lc[i].set(0, 0, 0); continue; } const k = q.k * (q.L[3] || 1) * (1 + 0.07 * Math.sin(N.time * 7 + q.L[0] * 3) + 0.05 * Math.sin(N.time * 13 + q.L[2])) * glowOf(A); lp[i].set(q.L[0], q.L[1], q.L[2], 8); lc[i].set(1.15 * k, 0.62 * k, 0.26 * k); }
  }

  /** Dibuja el fotograma. Devuelve false si la tarjeta no puede: el juego sigue con su estilo de siempre. */
  N.render = () => {
    if (!N.ok) return false;
    prevClear = r.autoClear;
    try {
      r.getDrawingBufferSize(cur);
      const q = Math.min(2, Math.max(0, o.getQuality ? o.getQuality() : 2));
      if (cur.x < 1 || cur.y < 1) return true;
      if (cur.x !== sz.x || cur.y !== sz.y || q !== N.level) build(cur.x, cur.y, q);
      N.passes = 0;
      /* de día la escena puede llegar ya pintada con el filtro de papel (o.paint la deja en rt y devuelve su profundidad) */
      const dep = isDay(o.getMap ? o.getMap() : 0) && o.paint ? o.paint(rt) : null;
      if (!dep) { mask(true); r.setRenderTarget(rt); r.render(scene, camera); mask(false); }
      mats.fog.uniforms.tDep.value = mats.final.uniforms.tDep.value = dep || rt.depthTexture;
      uniforms();
      { /* si la escena ya viene pintada con el papel (islas en calidad alta), no se pinta dos veces */
        const I = !dep && o.ink ? o.ink() : null, k = I && I.on ? 1 : 0, S = INK_NIGHT, e = k * (isDay(o.getMap ? o.getMap() : 0) ? S.day : 1), n = 1 / camera.near;
        if (I && I.tex) mats.final.uniforms.tInk.value = I.tex; else if (!mats.final.uniforms.tInk.value) mats.final.uniforms.tInk.value = blank || (blank = new THREE.DataTexture(new Uint8Array([128, 128, 128, 128]), 1, 1), blank.needsUpdate = true, blank);
        inkV.set(S.line * k, S.wash * e, S.dry * e, S.paper * e); nf.set(n, n - 1 / camera.far);
      }
      pass(mats.fog, fog); pass(mats.soft, soft);
      if (chain.length) {
        pass(mats.bright, chain[0]);
        for (let i = 1; i < chain.length; i++) { const a = chain[i - 1]; mats.down.uniforms.tCol.value = a.texture; mats.down.uniforms.uPx.value.set(1 / a.width, 1 / a.height); pass(mats.down, chain[i]); }
        for (let i = chain.length - 1; i > 0; i--) { const a = chain[i]; mats.up.uniforms.tCol.value = a.texture; mats.up.uniforms.uPx.value.set(0.5 / a.width, 0.5 / a.height); mats.up.uniforms.uK.value = 0.85; pass(mats.up, chain[i - 1], true); }
      }
      pass(mats.final, null);
      r.autoClear = prevClear;
      return true;
    } catch (e) {
      mask(false); N.ok = false; N.error = e; r.autoClear = prevClear;
      try { r.setRenderTarget(null); drop(); } catch (_) { /* la tarjeta ya no responde */ }
      console.error('[niebla]', e);
      return false;
    }
  };
  N.free = drop;
  N.info = () => ({ level: N.level, w: sz.x, h: sz.y, fog: fog ? [fog.width, fog.height] : null, bloom: chain.length, passes: N.passes });
  return N;
}

if (typeof window !== 'undefined') window.SRMIST = { EYES, LOOKS, LEVELS, INK_NIGHT, normalizeMist, pickLamps, eyeFrame, noise3, veilAt, isDay, createGlows, createNight, arNight, AR_NIGHT };
