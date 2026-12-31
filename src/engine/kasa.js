/* Sombrero de paja del rōnin (SRKASA, 31 dic 2026, Daniel: «ponle un gorro típico japonés de paja», «más grande, estilo Ghost of Tsushima»): cono ancho y viejo,
 * calado hasta las cejas, con la paja suelta por el borde. Solo dibujo. Va pegado al hueso de la cabeza con la misma matriz que dobla la malla (ZMP.data),
 * así que sigue volteretas, paredes, muerte, oni y mesa AR. Medidas en el espacio del modelo en reposo (1 = 1,8 m). 2 llamadas de dibujo para todos los que lo lleven.
 * Ficha: 02-DOCS/wiki/ftd/sombrero-hombros-y-tinta.md */
export const BONE = 5; /* Head */
export const HAT = { r: 0.185, h: 0.108, sag: 0.014, at: [0.002, 0.918, 0.02], tilt: 0.27, seg: 60, rings: 7, thick: 0.006, fray: 0.02, room: 0.022 };
export const COL = { straw: [0.5, 0.43, 0.28], pale: [0.66, 0.58, 0.4], seam: [0.27, 0.225, 0.14], knot: [0.2, 0.165, 0.105], under: [0.13, 0.11, 0.075], rim: [0.3, 0.25, 0.155], cord: [0.62, 0.04, 0.07] };
const rnd = (i, j) => { const h = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453; return h - Math.floor(h); };
/* altura del cono a la distancia u (0 = punta, 1 = ala): algo cóncavo, como la paja que cede con el peso */
export const prof = (u) => HAT.h * (1 - u) - HAT.sag * Math.sin(Math.PI * u);
/* un punto del sombrero (ejes propios) en el espacio del modelo: inclinado hacia delante y puesto en la cabeza; back() es la vuelta */
export function place(x, y, z) { const c = Math.cos(HAT.tilt), s = Math.sin(HAT.tilt); return [HAT.at[0] + x, HAT.at[1] + y * c - z * s, HAT.at[2] + y * s + z * c]; }
export function back(x, y, z) { const c = Math.cos(HAT.tilt), s = Math.sin(HAT.tilt), a = y - HAT.at[1], b = z - HAT.at[2]; return [x - HAT.at[0], a * c + b * s, -a * s + b * c]; }
/* la cabeza se amolda al sombrero: el pelo y la coronilla que no caben se aplastan poco a poco contra la paja, sin cortes. P = posiciones en reposo; devuelve otras */
export function fit(P) {
  const Q = P.slice();
  for (let i = 0; i < P.length; i += 3) {
    if (P[i + 1] < 0.87) continue; const [x, y, z] = back(P[i], P[i + 1], P[i + 2]), u = Math.hypot(x, z) / HAT.r; if (u >= 0.75) continue;
    const top = prof(u) - HAT.thick - 0.004, k = HAT.room, d = y - (top - k); if (d <= 0) continue;
    const q = place(x, top - k * Math.exp(-d / k), z); Q[i] = q[0]; Q[i + 1] = q[1]; Q[i + 2] = q[2];
  }
  return Q;
}
/* pone o quita ese amoldado en el modelo (ZMP): solo cuando cambia. La cara, además, queda en sombra (hatU) */
export function wear(M, on) {
  if (!M || !M.mesh) return; if (M.hatU) M.hatU.value = on ? 1 : 0; const a = M.mesh.geometry.attributes.position, d = a.userDataK || (a.userDataK = { on: false, no: a.array.slice(), yes: fit(a.array) });
  if (d.on === !!on) return; d.on = !!on; a.array.set(on ? d.yes : d.no); a.needsUpdate = true;
}
/* mundo → ejes del sombrero, con la matriz de la cabeza (M = ZMP.data, o = fila); down() es la vuelta */
export function local(M, o, w) { const k = o + BONE * 16, s = M[k] ** 2 + M[k + 1] ** 2 + M[k + 2] ** 2 || 1, x = w[0] - M[k + 12], y = w[1] - M[k + 13], z = w[2] - M[k + 14], c = (i) => (M[k + i] * x + M[k + i + 1] * y + M[k + i + 2] * z) / s; return back(c(0), c(4), c(8)); }
export function world(M, o, h) { const k = o + BONE * 16, q = place(h[0], h[1], h[2]), c = (i) => M[k + i] * q[0] + M[k + 4 + i] * q[1] + M[k + 8 + i] * q[2] + M[k + 12 + i]; return [c(0), c(1), c(2)]; }
/* la bufanda no cruza el ala: si un punto queda por encima, baja hasta quedar debajo (SRSCARF.push). Devuelve cuánto lo ha movido */
export const under = (M, o) => (M[o + BONE * 16 + 15] < 0.5 ? null : (p, gap) => {
  const s = Math.hypot(M[o + BONE * 16], M[o + BONE * 16 + 1], M[o + BONE * 16 + 2]) || 1, h = local(M, o, p), u = Math.hypot(h[0], h[2]) / HAT.r, top = prof(Math.min(1, u)) - HAT.thick - gap / s; if (u > 1.06 || h[1] <= top) return 0;
  const q = world(M, o, [h[0], top, h[2]]), m = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]); p[0] = q[0]; p[1] = q[1]; p[2] = q[2]; return m; });
/* el ala cede ante los brazos: cada uno es un tramo codo → puño [hueso, x, y, z] con su grosor. La paja se levanta por encima; el mismo cálculo va en el shader (YIELD) */
export const ARMS = [[[8, 0.1861, 0.6766, -0.0137], [9, 0.2798, 0.524, 0.018]], [[12, -0.1782, 0.6766, -0.0137], [13, -0.2738, 0.524, 0.018]]], PAD = [0.034, 0.05], SOFT = 0.05, MAX = 0.13;
export function arms(M, o, out, at = 0) {
  for (let a = 0; a < 2; a++) for (let e = 0; e < 2; e++) { const [b, x, y, z] = ARMS[a][e], k = o + b * 16, c = (i) => M[k + i] * x + M[k + 4 + i] * y + M[k + 8 + i] * z + M[k + 12 + i], h = M[k + 15] < 0.5 ? [0, -9, 0] : local(M, o, [c(0), c(1), c(2)]), j = at + (a * 2 + e) * 4; out[j] = h[0]; out[j + 1] = h[1]; out[j + 2] = h[2]; out[j + 3] = PAD[e]; }
  return out;
}
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function lift(x, z, A, at = 0) {
  const y = prof(Math.min(1, Math.hypot(x, z) / HAT.r)); let up = 0;
  for (let a = 0; a < 2; a++) { const i = at + a * 8, ex = A[i + 4] - A[i], ez = A[i + 6] - A[i + 2], t = Math.min(1, Math.max(0, ((x - A[i]) * ex + (z - A[i + 2]) * ez) / (ex * ex + ez * ez + 1e-6))), r = A[i + 3] + (A[i + 7] - A[i + 3]) * t, h = A[i + 1] + (A[i + 5] - A[i + 1]) * t, d = Math.max(0, Math.hypot(x - A[i] - ex * t, z - A[i + 2] - ez * t) - r); up = Math.max(up, Math.min(MAX, Math.max(0, h + r - y)) * Math.exp(-d * d / (2 * SOFT * SOFT)) * (1 - sm(0.1, 0.17, h - y))); }
  return up;
}
const f = (v) => v.toFixed(5);
const YIELD = `attribute vec4 kA0;attribute vec4 kA1;attribute vec4 kB0;attribute vec4 kB1;
float ksOne(vec2 p,float y,vec4 a,vec4 b){vec2 e=b.xz-a.xz;float t=clamp(dot(p-a.xz,e)/(dot(e,e)+1e-6),0.,1.),r=mix(a.w,b.w,t),h=mix(a.y,b.y,t),d=max(0.,length(p-a.xz-e*t)-r);return min(${f(MAX)},max(0.,h+r-y))*exp(-d*d/${f(2 * SOFT * SOFT)})*(1.-smoothstep(.1,.17,h-y));}
vec3 ksLift(vec3 q){vec3 o=q-vec3(${HAT.at.map(f)});float c=${f(Math.cos(HAT.tilt))},s=${f(Math.sin(HAT.tilt))};vec2 p=vec2(o.x,-o.y*s+o.z*c);float u=min(1.,length(p)/${f(HAT.r)}),y=${f(HAT.h)}*(1.-u)-${f(HAT.sag)}*sin(3.14159*u);if(o.y*c+o.z*s<y-.03)return q;return q+vec3(0.,c,s)*max(ksOne(p,y,kA0,kA1),ksOne(p,y,kB0,kB1));}
`;
/* triángulos sueltos: posición, normal y color */
export function build() {
  const pos = [], nor = [], col = [], hull = [], { seg: S, rings: R, r, thick } = HAT;
  const tri = (a, b, c, k, soft) => {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1;
    [a, b, c].forEach((p, i) => { pos.push(...p); nor.push(...(soft ? soft[i] : n.map((q) => q / l))); col.push(...(Array.isArray(k[0]) ? k[i] : k)); });
  };
  /* el ala no es un círculo perfecto: ondula un poco y está gastada */
  const P = (i, u, d, more = 0) => { i = ((i % S) + S) % S; const a = (i / S) * Math.PI * 2, w = r * u * (1 + 0.02 * Math.sin(a * 3 + 1) * u + 0.012 * Math.sin(a * 7) * u) + more; return place(Math.sin(a) * w, prof(u) - d - 0.004 * Math.sin(a * 5 + 0.6) * u * u - more * 0.75, Math.cos(a) * w); };
  const N = (i, u, up) => { const o = place(0, 0, 0), e = 1e-3; let q; if (u < e) q = place(0, up, 0); else { u = Math.min(0.999, u); const g = (prof(u + e) - prof(u - e)) / (2 * e * r), a = (i / S) * Math.PI * 2, l = Math.hypot(1, g); q = place(-Math.sin(a) * g / l * up, up / l, -Math.cos(a) * g / l * up); } return [q[0] - o[0], q[1] - o[1], q[2] - o[2]]; };
  const m = (c, k) => c.map((v) => v * k);
  for (let i = 0; i < S; i++) {
    /* manojos de paja de la punta al ala, cada uno con su tono; dos costuras alrededor y la punta atada */
    const str = (0.74 + 0.42 * rnd(i, 1)) * (rnd(i, 5) > 0.86 ? 0.62 : 1);
    for (let j = 0; j < R; j++) {
      const a = j / R, b = (j + 1) / R, k = str * (0.93 + 0.14 * rnd(i, j + 9)), top = m(j ? COL.pale : COL.knot, k), low = m(j === 0 ? COL.knot : j === 2 || j === 4 ? COL.seam : COL.straw, k), A = P(i, a, 0), B = P(i, b, 0), C = P(i + 1, b, 0), D = P(i + 1, a, 0), n = [N(i, a, 1), N(i, b, 1), N(i + 1, b, 1), N(i + 1, a, 1)], k0 = pos.length / 3;
      tri(A, B, C, [top, low, low], [n[0], n[1], n[2]]); if (j) tri(A, C, D, [top, low, top], [n[0], n[2], n[3]]); for (let q = k0; q < pos.length / 3; q++) hull.push(q);
    }
    /* por dentro, oscuro; con los mismos aros, para que al ceder no asome */
    for (let j = 0; j < R; j++) { const a = j / R, b = (j + 1) / R; const A = P(i, a, thick), B = P(i, b, thick), C = P(i + 1, b, thick), D = P(i + 1, a, thick), n = [N(i, a, -1), N(i, b, -1), N(i + 1, b, -1), N(i + 1, a, -1)]; tri(A, C, B, COL.under, [n[0], n[2], n[1]]); if (a) tri(A, D, C, COL.under, [n[0], n[3], n[2]]); }
    { const A = P(i, 1, 0), B = P(i, 1, thick), C = P(i + 1, 1, thick), D = P(i + 1, 1, 0); tri(A, B, C, COL.rim); tri(A, C, D, COL.rim); }
    /* puntas sueltas en el borde */
    { const f = HAT.fray * (0.15 + 0.85 * rnd(i, 3) ** 2), A = P(i, 0.985, 0.001), B = P(i + 1, 0.985, 0.001), T = P(i + (rnd(i, 4) > 0.5 ? 1 : 0), 1, 0.001, f), n = N(i, 1, 1); tri(A, T, B, [m(COL.straw, str), m(COL.pale, str * 0.8), m(COL.straw, str)], [n, n, n]); }
  }
  /* cordón rojo: baja por la mejilla y se ata debajo de la barbilla */
  for (const s of [1, -1]) { const L = [[0.066, 0.935, -0.006], [0.062, 0.905, 0.002], [0.046, 0.878, 0.02], [0, 0.864, 0.036]], w = 0.005; for (let i = 0; i < 3; i++) { const a = L[i], b = L[i + 1], q = (p, d) => [0.002 + s * p[0], p[1], p[2] + d]; tri(q(a, -w), q(a, w), q(b, w), COL.cord); tri(q(a, -w), q(b, w), q(b, -w), COL.cord); } }
  return { pos: new Float32Array(pos), nor: new Float32Array(nor), col: new Float32Array(col), hull };
}
/* put(datos, fila) lo pone en el cuerpo de esa fila de ZMP.data */
export function create(THREE, scene, cap = 8) {
  const B = build(), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(B.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(B.nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(B.col, 3));
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), K = window.INKS, Y = new Float32Array(cap * 16);
  mat.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + YIELD).replace('#include <begin_vertex>', 'vec3 transformed=ksLift(position);'); }; mat.customProgramCacheKey = () => 'kasa';
  /* contorno: el mismo cono, por detrás, inflado y a pincel como el del cuerpo */
  const om = new THREE.MeshBasicMaterial({ color: 0x0e0c0b, side: THREE.BackSide });
  om.onBeforeCompile = (sh) => { sh.uniforms.kW = K ? K.u.wModel : { value: 0.026 }; sh.uniforms.inkLn = K ? K.u.line : { value: new THREE.Vector3() };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + YIELD + 'uniform float kW;' + (K ? K.LINE_V : 'uniform vec3 inkLn;float inkW(vec3 p,float u){return 1.;}\n'))
      .replace('#include <begin_vertex>', 'vec3 transformed=ksLift(position)+normalize(normal+1e-6)*kW*.5*inkW(position*1.8,normal.y);')
      .replace('#include <project_vertex>', '#include <project_vertex>\n{vec4 q=projectionMatrix*vec4(mvPosition.xy,mvPosition.z-inkLn.z*.5,1.);gl_Position.z=q.z/q.w*gl_Position.w;}'); };
  om.customProgramCacheKey = () => 'kasaOut';
  const og = new THREE.BufferGeometry(); for (const k of ['position', 'normal']) og.setAttribute(k, g.attributes[k]);
  /* solo la cara de fuera hace de casco */
  og.setIndex(B.hull);
  const yb = new THREE.InstancedInterleavedBuffer(Y, 16, 1); yb.setUsage(THREE.DynamicDrawUsage); ['kA0', 'kA1', 'kB0', 'kB1'].forEach((n, i) => { const at = new THREE.InterleavedBufferAttribute(yb, 4, i * 4); g.setAttribute(n, at); og.setAttribute(n, at); });
  const mk = (G, M) => { const m = new THREE.InstancedMesh(G, M, cap); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.count = 0; m.visible = false; scene.add(m); return m; };
  const mesh = mk(g, mat), outline = mk(og, om); outline.instanceMatrix = mesh.instanceMatrix; mesh.castShadow = true;
  return { mesh, outline, yield: Y, n: 0,
    begin() { this.n = 0; },
    put(D, o) { if (this.n >= cap) return false; const k = o + BONE * 16; if (D[k + 15] < 0.5) return false; /* sin cabeza, sin sombrero */ const A = mesh.instanceMatrix.array, i = this.n++ * 16; for (let j = 0; j < 16; j++) A[i + j] = D[k + j]; A[i + 3] = A[i + 7] = A[i + 11] = 0; A[i + 15] = 1; arms(D, o, Y, i); return true; },
    end(ink) { mesh.count = outline.count = this.n; mesh.visible = this.n > 0; outline.visible = this.n > 0 && !!ink; if (this.n) mesh.instanceMatrix.needsUpdate = yb.needsUpdate = true; } };
}
if (typeof window !== 'undefined') window.SRKASA = { BONE, HAT, COL, prof, place, back, local, world, under, arms, lift, fit, wear, build, create };
