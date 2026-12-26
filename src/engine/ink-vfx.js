/* Efectos de tinta (25 dic 2026, ficha 02-DOCS/wiki/ftd/vfx-tinta.md): el pincel que comparten el juego y el editor.
   Dos imágenes hechas con tools/vfx/tinta.py: el trazo (se repite a lo largo) y la hoja de manchas (4 × 8 dibujos).
   Canales: R = tinta que queda (al secarse se borra primero lo que tiene poca) · G = negro · B = tono (0 carmesí, 1 bermellón).
   ribbon(): la estela del arma · stamps(): dibujos sueltos (impactos, ondas, poderes), todos en una llamada de dibujo · points(): partículas. */
export const CELL = { burst: 0, burst2: 1, fan: 2, fan2: 3, lance: 4, cut: 5, lines: 6, aro: 7, aro2: 8, nube: 9, nube2: 10, grieta: 11, gota: 12, cola: 13, lasca: 14, destello: 15,
  rayo: 16, llama: 17, hielo: 18, remolino: 19, luna: 20, petalos: 21, corazon: 22, media: 23, charco: 24, charco2: 25, estrella: 26, nube3: 27, burbujas: 28, rayo2: 29, fino: 30, puas: 31 };
export const COLS = 4, ROWS = 8;
/* tip/tail: cuánto se afina la pincelada por la punta y por la cola (1 = 40° de giro de la hoja); out: hebras sueltas por fuera del filo (la zona de daño no cambia) */
export const TRAIL = { life: 0.3, tip: 0.55, tail: 2.2, out: 0.13, rep: 0.24, dry: 0.3 };
/* transparencia de los efectos (Daniel, 26 dic 2026: tapaban la pelea). 1 = opaco. Los avisos de peligro y las señales pequeñas llevan full:1 y no se aclaran.
   crowd: con más de `from` dibujos a la vez se aclaran poco a poco, hasta `min` */
export const OPA = { trail: 0.5, stamp: 0.5, points: 0.65, ground: 0.8, crowd: { from: 16, per: 90, min: 0.6 } };
export const RED = [0.863, 0.125, 0.137], INK = [0.067, 0.06, 0.07];
/* destellos del arma (Daniel, 26 dic 2026). n = por metro que recorre la punta: común nada, rara muy pocos, épica más, legendaria más aún. afi = cuánto los multiplica cada afilado
   (Mala, Normal, Buena, Afilada, Letal, Terrorífica, Divina). shot = lo que cuenta un metro de un disparo. max = tope de vivos a la vez (maxM en móvil) */
export const GLINT = { n: [0, 0.22, 0.5, 0.75], afi: [0.5, 1, 1.25, 1.5, 1.8, 1.7, 2.2], shot: 0.35, max: 22, maxM: 14,
  c: [[], [[0.2, 0.55, 1], [0.35, 0.7, 1]], [[0.62, 0.2, 1], [0.75, 0.4, 1]], [[1, 0.74, 0.12], [1, 0.86, 0.42]]], eat: [[0.5, 0.05, 1], [0.22, 0.02, 0.42]] };
/** Qué suelta un arma: rar 0-3, afi 0-6, bl = color de su bendición. mode: fall (caen), rise (legendaria Divina: suben al cielo), eat (legendaria Terrorífica: vuelven al arma) */
export function glint(rar, afi, bl) {
  const mode = rar === 3 && afi === 6 ? 'rise' : rar === 3 && afi === 5 ? 'eat' : 'fall', c = mode === 'eat' ? GLINT.eat : GLINT.c[rar] || [];
  return { n: (GLINT.n[rar] || 0) * (GLINT.afi[afi] ?? 1), c: rar === 3 && bl ? [...c, bl] : c, mode };
}
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

let TEX = null;
/** Las dos imágenes, una sola vez. Mientras llegan (o si se abre el juego como archivo) se dibuja con unas de repuesto muy sencillas. */
export function textures(THREE, base = 'assets/vfx/tinta/', v = '') {
  if (TEX) return TEX;
  const mk = (w, h, f) => { const d = new Uint8Array(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const q = f(x, y), i = (y * w + x) * 4; d[i] = q[0] * 255; d[i + 1] = q[1] * 255; d[i + 2] = q[2] * 255; d[i + 3] = 255; } const t = new THREE.DataTexture(d, w, h); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
  const s = (y) => { const q = Math.sin(y * 12.99) * 43758.5; return q - Math.floor(q); };
  TEX = { trazo: { value: mk(4, 64, (x, y) => [0.35 + 0.65 * s(y), y > 54 && y < 60 ? 1 : 0, s(y + 9)]) }, manchas: { value: mk(COLS * 16, ROWS * 16, (x, y) => [clamp(1.3 - Math.hypot((x % 16) - 7.5, (y % 16) - 7.5) / 5, 0, 1), 0, 0.7]) }, ready: false };
  TEX.trazo.value.wrapS = THREE.RepeatWrapping;
  if (THREE.TextureLoader && typeof document !== 'undefined') {
    const L = new THREE.TextureLoader(), load = (k, fix) => new Promise((ok) => L.load(base + k + '.webp' + (v ? '?v=' + v : ''), (t) => { t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; if (fix) fix(t); t.needsUpdate = true; TEX[k].value = t; ok(1); }, undefined, () => ok(0)));
    TEX.load = Promise.all([load('trazo', (t) => { t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; }), load('manchas')]).then((r) => (TEX.ready = r[0] + r[1] === 2));
  }
  return TEX;
}

/* del tono carmesí (0) al bermellón (1), para cualquier color */
const HUE = 'vec3 tinta(vec3 c,float k){return mix(c*vec3(.42,.32,.4),c+(1.-c)*vec3(.14,.1,.0),smoothstep(.12,.85,k));}';
const NOISE = 'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h(i),h(i+vec2(1.0,0.0)),f.x),mix(h(i+vec2(0.0,1.0)),h(i+vec2(1.0,1.0)),f.x),f.y);}';
/* rareza y afilado se siguen reconociendo por la estela: épica y legendaria más cerdas; legendaria, vetas de oro; Terrorífica, filo negro-violeta que late; Divina, filo blanco con ribete de oro */
const FORGE = [
  'float bd=smoothstep(.5,.66,x)*(1.-smoothstep(.8,.9,x))*in1;',
  'if(uRarity>1.5)a=max(a,smoothstep(.62,.86,n(vec2(x*17.,vT.y*3.)+7.))*in1*(1.-age)*(uRarity>2.5?.45:.4));',
  'if(uAfi>4.5&&uAfi<5.5){float pu=.55+.45*sin(uT*11.+vT.y*4.);col=mix(col,mix(vec3(.05,.0,.1),vec3(.42,.0,1.),pu*smoothstep(.3,.6,ink)),bd);a=max(a,bd*(1.-age)*(.8+.2*pu));}',
  'if(uAfi>5.5){float rm=smoothstep(.9,.95,x)*in1;col=mix(col,vec3(1.,.97,.88),bd);col=mix(col,vec3(1.,.85,.0),rm);a=max(a,max(bd*.95,rm)*smoothstep(age-.3,age+.1,ink));}',
  /* legendaria: el filo es luz dorada teñida del color de la bendición */
  'if(uRarity>2.5&&(uAfi<4.5||uAfi>5.5))col=mix(col,mix(uE,vec3(1.,.84,.3),.5),smoothstep(.45,1.,x)*in1*.8*(1.-smoothstep(.35,.7,s.g)));',
  'if(uRarity>2.5){float kv=abs(n(vec2(x*5.5,vT.y*2.6)+3.)-.5),kg=(1.-smoothstep(.02,.06,kv))*in1*(1.-age);col=mix(col,vec3(1.,.8,.1),kg);a=max(a,kg*.65)*.78;/* algo más transparente: así los destellos no suman tapado */}',
  /* legendaria Divina, «Amanecer»: una luz corre por el filo y, al secarse la tinta, queda un hilo de oro */
  'if(uRarity>2.5&&uAfi>5.5){a*=.68;/* es de luz: se ve más a través que las demás */float ru=fract(vT.y*1.6-uT*2.6),sh=smoothstep(.55,.98,ru)*(1.-smoothstep(.98,1.,ru))*smoothstep(.35,.9,x)*in1;col=mix(col,vec3(1.,.95,.72),sh);a=max(a,sh*(1.-age)*.7);float hi=smoothstep(.93,.965,x)*in1*smoothstep(.15,.45,age)*(1.-smoothstep(.8,1.,age));col=mix(col,vec3(1.,.72,.1),hi);a=max(a,hi*.7);}',
  /* legendaria Terrorífica, «Hambre»: ojos que se abren dentro de la estela y la siguen mirando hasta que se seca */
  'if(uRarity>2.5&&uAfi>4.5&&uAfi<5.5){float ey=vT.y*5.,id=floor(ey);vec2 q=vec2((fract(ey)-.5)*1.05,x-.52-.12*h(vec2(id,3.)));float op=smoothstep(.0,.2,age)*(1.-smoothstep(.7,.95,age))*step(.22,h(vec2(id,9.))),r=q.x/.36,ld=.15*op*max(0.,1.-r*r),in2=step(abs(q.y),ld)*in1,rim=step(abs(q.y),ld+.035*op)*step(abs(r),1.)*in1;'
    + 'float ir=length(q*vec2(1.,1.15)),pu2=step(abs(q.x)*(1.+abs(q.y)*5.),.022);vec3 ec=mix(vec3(.93,.86,1.),vec3(.55,.05,1.),smoothstep(.15,.1,ir));ec=mix(ec,vec3(.04,.0,.08),pu2);col=mix(col,vec3(.05,.0,.09),rim);col=mix(col,ec,in2);a=max(a,rim*1.3);}'].join('');
/** La estela del arma: una pincelada con la punta afilada, la cola deshecha en hebras, cuerpo rojo y vetas negras. trail = [{a:mano, b:filo, t, id, u?, w}] */
export function ribbon(THREE, max, o = {}) {
  const T = textures(THREE, o.base, o.v), V = max * 6, pos = new Float32Array(V * 3), age = new Float32Array(V), trv = new Float32Array(V * 2), trk = new Float32Array(V * 3), g = new THREE.BufferGeometry();
  const at = (n, a, k) => g.setAttribute(n, new THREE.BufferAttribute(a, k).setUsage(THREE.DynamicDrawUsage)); at('position', pos, 3); at('alpha', age, 1); at('trv', trv, 2); at('trk', trk, 3);
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { uTex: T.trazo, uC: { value: new THREE.Color(...INK) }, uE: { value: new THREE.Color(...RED) }, uBl: { value: 0 }, uRarity: { value: 0 }, uAfi: { value: 1 }, uT: { value: 0 }, uOp: { value: OPA.trail } },
    vertexShader: 'attribute float alpha;attribute vec2 trv;attribute vec3 trk;varying float vA;varying vec2 vT;varying vec3 vK;void main(){vA=alpha;vT=trv;vK=trk;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader: 'uniform sampler2D uTex;uniform vec3 uC,uE;uniform float uBl,uRarity,uAfi,uT,uOp;varying float vA;varying vec2 vT;varying vec3 vK;' + NOISE + HUE + 'void main(){'
      + 'float x=vT.x,age=smoothstep(.12,1.,1.-vA),tip=clamp(vK.x,0.,1.),tail=clamp(vK.y,0.,1.);'
      + 'float w=max(.02,min(1.-(1.-tip)*(1.-tip),pow(tail,.7))*(1.-.3*age));'                      /* ancho de la media luna: se pega al filo */
      + 'float t=(1.-x)/w,in1=step(0.,t)*step(t,1.);'
      + 'vec4 s=texture2D(uTex,vec2(vT.y,clamp(1.-t*mix(1.,w,.55),.01,.99)));'
      + 'vec4 z=texture2D(uTex,vec2(vT.y*.7+.41,fract(x*2.3+.13)));'                               /* hebras sueltas por fuera del filo y por dentro */
      + 'float ink=s.r,dry=.1+.8*age+.5*smoothstep(.4,1.,t)+.5*(1.-smoothstep(0.,.7,tail))+.5*(1.-vK.z)-.1*uBl;'
      + 'float a=smoothstep(dry-.1,dry+.08,ink+.1)*in1;'
      + 'float over=max(smoothstep(0.,.03,-t)*smoothstep(-.17/w,-.02,t),smoothstep(1.,1.05,t)*smoothstep(1.7,1.1,t)*.9),hb=smoothstep(.8+.2*age,.93+.1*age,z.r+.12*z.g)*over*smoothstep(.1,.5,min(tip,tail));'
      + 'vec3 col=mix(tinta(uE,s.b),uC,smoothstep(.35,.7,s.g));'
      + 'col=mix(col,mix(uE*.7,uC,step(.45,z.b+z.g)),step(a,hb)*step(.01,hb));a=max(a,hb);'
      + FORGE + 'a*=uOp;if(a<.02)discard;gl_FragColor=vec4(col,clamp(a,0.,1.));}' });
  const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.renderOrder = o.order ?? 3;
  /** now/life en segundos; k: anchura según la rareza del arma; in: parte que crece hacia la mano. Devuelve los puntos dibujados */
  function write(trail, now, life, k = 1, kin = 0.6) {
    const n = trail.length, U = new Float32Array(n), tot = new Map(); let v = 0, last = null;
    for (let i = 0; i < n; i++) { const s = trail[i], S = tot.get(s.id); if (s.u != null) U[i] = s.u; else U[i] = S ? U[S.i] + dist(s.b, trail[S.i].b) / 1.2 : 0; if (S) { S.hi = U[i]; S.i = i; } else tot.set(s.id, { lo: U[i], hi: U[i], i }); }
    const wK = k - 1, wI = -wK * kin - 0.04, wO = 1 + wK * (1 - kin), mix = (s, q) => [s.a[0] + (s.b[0] - s.a[0]) * q, s.a[1] + (s.b[1] - s.a[1]) * q, s.a[2] + (s.b[2] - s.a[2]) * q], span = wO + TRAIL.out - wI, x0 = 1 - (wO - wI) / (wO - wI), x1 = 1 + TRAIL.out / (wO - wI);
    for (let i = 1; i < n && v < V; i++) { const p = trail[i - 1], q = trail[i]; if (p.id !== q.id) continue; if (!span) break;
      const S = tot.get(p.id), L = Math.max(1e-3, S.hi - S.lo), tp = Math.min(TRAIL.tip, L * 0.3), tl = Math.min(TRAIL.tail, L * 0.72);
      const e = (s, j) => ({ i: mix(s, wI), o: mix(s, wO + TRAIL.out), a: 1 - (now - s.t) / life, u: U[j] * TRAIL.rep + (+s.id % 97 || String(s.id).length) * 0.37, h: (S.hi - U[j]) / tp, k: (U[j] - S.lo) / tl, w: s.w ?? 1 }), A = e(p, i - 1), B = e(q, i);
      for (const [E, P, tx] of [[A, A.i, x0], [A, A.o, x1], [B, B.o, x1], [A, A.i, x0], [B, B.o, x1], [B, B.i, x0]]) { pos.set(P, v * 3); age[v] = E.a; trv[v * 2] = tx; trv[v * 2 + 1] = E.u; trk[v * 3] = E.h; trk[v * 3 + 1] = E.k; trk[v * 3 + 2] = E.w; v++; } last = q; }
    g.setDrawRange(0, v); for (const a of ['position', 'alpha', 'trv', 'trk']) g.attributes[a].needsUpdate = true; return last ? v / 6 : 0;
  }
  return { mesh, mat, write };
}

/* modos de aparecer: 1 de izquierda a derecha · 2 girando (anillos) · 3 del centro hacia fuera; +4 aguada (transparente, para humo y polvo) */
export const WIPE = { none: 0, x: 1, turn: 2, out: 3 };
/** Dibujos sueltos. add() los deja vivir y secarse; put() dura solo este fotograma (zonas y estados). */
export function stamps(THREE, o = {}) {
  const T = textures(THREE, o.base, o.v), max = o.max || 220, g = new THREE.InstancedBufferGeometry(), A = {};
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  for (const k of ['iP', 'iX', 'iY', 'iR', 'iK']) { A[k] = new Float32Array(max * 4); g.setAttribute(k, new THREE.InstancedBufferAttribute(A[k], 4).setUsage(THREE.DynamicDrawUsage)); }
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTex: T.manchas, uWin: o.uWin || { value: new THREE.Vector4(0, 0, 1e6, 1e6) }, uRot: o.uRot || { value: new THREE.Vector2(1, 0) } },
    vertexShader: 'attribute vec4 iP,iX,iY,iR,iK;uniform vec4 uWin;uniform vec2 uRot;varying vec2 vU;varying vec4 vR,vK;varying vec3 vD;void main(){vU=position.xy;vR=iR;vK=iK;vD=vec3(iP.w,iX.w,iY.w);vec3 p=iP.xyz+iX.xyz*position.x+iY.xyz*position.y;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);/* Mesa AR: solo dentro de la ventana */vec2 w=p.xz-uWin.xy;if(abs(uRot.x*w.x-uRot.y*w.y)>uWin.z||abs(uRot.y*w.x+uRot.x*w.y)>uWin.w)gl_Position=vec4(2.,2.,2.,1.);}',
    fragmentShader: 'uniform sampler2D uTex;varying vec2 vU;varying vec4 vR,vK;varying vec3 vD;' + HUE + 'void main(){float cell=floor(vD.x+.5),row=floor(cell/' + COLS + '.),cl=cell-row*' + COLS + '.;vec2 uv=clamp(vU*.5+.5,.004,.996);vec4 s=texture2D(uTex,vec2((cl+uv.x)/' + COLS + '.,1.-(row+1.-uv.y)/' + ROWS + '.));'
      + 'float md=floor(vK.w+.5),soft=step(4.,md);md-=4.*soft;float rv=vD.z,q=md<.5?0.:md<1.5?uv.x:md<2.5?atan(vU.y,vU.x)/6.2832+.5:length(vU);float show=md<.5?1.:1.-smoothstep(rv-.04,rv+.02,q-.06*s.r);'
      + 'float th=vD.y,hard=smoothstep(th-.14,th+.05,s.r)*smoothstep(.03,.3,s.r),a=mix(hard,s.r*smoothstep(th-.5,th+.1,s.r),soft)*vR.w*show;if(a<.015)discard;'
      + 'gl_FragColor=vec4(mix(mix(tinta(vR.rgb,s.b),vR.rgb,soft*.8),vK.rgb,s.g*mix(1.,.5,soft)),a);}' });
  const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.renderOrder = o.order ?? 4;
  const S = { mesh, mat, max, list: [], now: [], n: 0, level: 2, op: o.op ?? OPA.stamp, crowd: 1 };
  S.add = (e) => { if (S.list.length >= max * 0.8) { if (!e.pri) return null; let j = S.list.findIndex((q) => !q.pri); S.list.splice(j < 0 ? 0 : j, 1); } e.t = -(e.wait || 0); e.life = e.life || 0.35; if (e.rot == null) e.rot = 0; S.list.push(e); return e; };
  S.put = (e) => { if (S.now.length < max * (e.pri ? 0.95 : 0.7)) S.now.push(e); };
  S.step = (dt) => { for (let i = S.list.length - 1; i >= 0; i--) { const e = S.list[i]; e.t += dt; if (e.t >= e.life) { S.list[i] = S.list[S.list.length - 1]; S.list.pop(); continue; } if (e.t < 0) continue; if (e.v) { const p = e.p; p[0] += e.v[0] * dt; p[1] += e.v[1] * dt; p[2] += e.v[2] * dt; if (e.g) e.v[1] -= e.g * dt; if (e.drag) { const k = Math.exp(-e.drag * dt); e.v[0] *= k; e.v[1] *= k; e.v[2] *= k; } } if (e.spin) e.rot += e.spin * dt; } };
  S.clear = () => { S.list.length = S.now.length = 0; };
  const X = [0, 0, 0], Y = [0, 0, 0];
  function one(e, i, m, k) {
    /* tamaño: s → s1 con salida rápida; un dibujo «dir» va de a hacia dir y se orienta a la cámara girando sobre ese eje */
    const f = 1 - (1 - k) * (1 - k) * (1 - k), s = e.s1 != null ? e.s + (e.s1 - e.s) * f : e.s, sx = s * (e.sx || 1), sy = s * (e.sy || 1), c = Math.cos(e.rot || 0), n = Math.sin(e.rot || 0); let p = e.p;
    if (e.face === 'ground') { X[0] = c; X[1] = 0; X[2] = n; Y[0] = -n; Y[1] = 0; Y[2] = c; }
    else if (e.face === 'dir') { const d = e.dir, l = Math.hypot(d[0], d[1], d[2]) || 1, cx = m[12] - p[0], cy = m[13] - p[1], cz = m[14] - p[2]; X[0] = d[0] / l; X[1] = d[1] / l; X[2] = d[2] / l; Y[0] = cy * X[2] - cz * X[1]; Y[1] = cz * X[0] - cx * X[2]; Y[2] = cx * X[1] - cy * X[0]; const q = Math.hypot(Y[0], Y[1], Y[2]) || 1; Y[0] /= q; Y[1] /= q; Y[2] /= q; if (e.from) p = [p[0] + X[0] * sx, p[1] + X[1] * sx, p[2] + X[2] * sx]; }
    else if (e.face === 'plane') for (let j = 0; j < 3; j++) { X[j] = e.x[j] * c + e.y[j] * n; Y[j] = e.y[j] * c - e.x[j] * n; }
    else if (e.face === 'up') { const l = Math.hypot(m[0], m[2]) || 1; X[0] = m[0] / l; X[1] = 0; X[2] = m[2] / l; Y[0] = 0; Y[1] = 1; Y[2] = 0; }
    else for (let j = 0; j < 3; j++) { X[j] = m[j] * c + m[4 + j] * n; Y[j] = m[4 + j] * c - m[j] * n; }
    const fl = e.flip ? -1 : 1, dz = e.dz ?? 0.4, th = e.th ?? (k <= dz ? 0 : (k - dz) / (1 - dz)) * 1.12, R = e.r || RED, K = e.k || INK; i *= 4;
    A.iP[i] = p[0]; A.iP[i + 1] = p[1]; A.iP[i + 2] = p[2]; A.iP[i + 3] = e.c; A.iX[i] = X[0] * sx; A.iX[i + 1] = X[1] * sx; A.iX[i + 2] = X[2] * sx; A.iX[i + 3] = th; A.iY[i] = Y[0] * sy * fl; A.iY[i + 1] = Y[1] * sy * fl; A.iY[i + 2] = Y[2] * sy * fl; A.iY[i + 3] = e.rv ? Math.min(1.5, (k / e.rv) * 1.5) : 9;
    A.iR[i] = R[0] ?? R.r; A.iR[i + 1] = R[1] ?? R.g; A.iR[i + 2] = R[2] ?? R.b; A.iR[i + 3] = (e.a ?? 1) * (e.full ? 1 : S.op * S.crowd) * (e.soft ? 1 - Math.max(0, (k - 0.5) * 2) ** 2 : 1); A.iK[i] = K[0] ?? K.r; A.iK[i + 1] = K[1] ?? K.g; A.iK[i + 2] = K[2] ?? K.b; A.iK[i + 3] = (e.wipe || 0) + (e.soft ? 4 : 0);
  }
  /** vuelca todo; m = camera.matrixWorld.elements */
  S.draw = (m) => { let n = 0; const c = OPA.crowd; S.crowd = Math.max(c.min, 1 - Math.max(0, S.list.length + S.now.length - c.from) / c.per); for (const e of S.now) if (n < max) one(e, n++, m, e.q ?? 0); for (const e of S.list) if (n < max && e.t >= 0) one(e, n++, m, clamp(e.t / e.life, 0, 1)); S.now.length = 0; S.n = g.instanceCount = n; mesh.visible = n > 0; if (n) for (const k in A) g.attributes[k].needsUpdate = true; };
  return S;
}

/** Material de las partículas: cada punto es un dibujo de la hoja (ptype.x), girado (ptype.y: 0 = hacia arriba de la pantalla, en sentido horario). Desde el 100 no es un dibujo sino una brasa, que suma luz. */
export function points(THREE, u) {
  const T = textures(THREE);
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, premultipliedAlpha: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    uniforms: { uOp: { value: OPA.points }, ...u, uTex: T.manchas },
    vertexShader: 'attribute vec3 pcol;attribute float palpha;attribute float psize;attribute vec2 ptype;uniform float uScale;uniform vec4 uWin;uniform vec2 uRot;varying vec3 vC;varying float vA;varying vec2 vT;void main(){vC=pcol;vA=palpha;vT=ptype;vec4 mv=modelViewMatrix*vec4(position,1.0);gl_PointSize=clamp(psize*uScale/max(0.1,-mv.z),1.5,120.0);gl_Position=projectionMatrix*mv;/* Mesa AR: solo dentro de la ventana */vec2 w=position.xz-uWin.xy;if(abs(uRot.x*w.x-uRot.y*w.y)>uWin.z||abs(uRot.y*w.x+uRot.x*w.y)>uWin.w)gl_Position=vec4(2.,2.,2.,1.);}',
    fragmentShader: 'uniform sampler2D uTex;uniform float uOp;varying vec3 vC;varying float vA;varying vec2 vT;void main(){vec2 c=vec2(gl_PointCoord.x-.5,.5-gl_PointCoord.y);float sa=sin(vT.y),ca=cos(vT.y);vec2 r=vec2(c.x*sa+c.y*ca,c.y*sa-c.x*ca);if(max(abs(r.x),abs(r.y))>.497)discard;float cell=floor(vT.x+.5);'
      + 'if(cell>=100.){float g=1.-length(c)*2.;if(g<=0.)discard;gl_FragColor=vec4(vC*(g*g*.85+pow(g,6.)*2.)*vA,vA*g*g*.3);return;}'
      + 'float row=floor(cell/' + COLS + '.),cl=cell-row*' + COLS + '.;vec4 s=texture2D(uTex,vec2((cl+.5+r.x)/' + COLS + '.,1.-(row+.5-r.y)/' + ROWS + '.));float wash=step(8.5,cell)*step(cell,10.5)+step(26.5,cell)*step(cell,27.5);'
      + 'float a=mix(smoothstep(.2,.45,s.r)*vA,s.r*vA*.6,wash)*uOp;if(a<.015)discard;vec3 col=mix(vC*mix(.55,1.12,s.b),vC*.18,s.g*mix(1.,.35,wash));/* destello del arma: corazón blanco y sin aclarar, que es pequeño */if(abs(cell-15.)<.5){a=min(.7,a/uOp);col=mix(vC,vec3(1.),smoothstep(.13,.02,length(c)));}gl_FragColor=vec4(col*a,a);}' });
}
/** Qué dibujo pide un golpe, por cómo se mueve la hoja: L = [[mano, dirección de la hoja, punta], …] en orden.
    thrust = estocada · spin = torbellino · rise = de abajo arriba · fall = de arriba abajo · cut = tajo */
export function kind(L) {
  if (L.length < 2) return 'cut'; let rot = 0, yaw = 0; const A = L[0], B = L[L.length - 1];
  for (let i = 1; i < L.length; i++) { const u = L[i - 1][1], v = L[i][1]; rot += Math.acos(clamp(u[0] * v[0] + u[1] * v[1] + u[2] * v[2], -1, 1)); if (Math.hypot(u[0], u[2]) > 0.25 && Math.hypot(v[0], v[2]) > 0.25) { let d = Math.atan2(v[0], v[2]) - Math.atan2(u[0], u[2]); while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; yaw += d; } }
  const m = [B[2][0] - A[2][0], B[2][1] - A[2][1], B[2][2] - A[2][2]], l = Math.hypot(...m), along = m[0] * B[1][0] + m[1] * B[1][1] + m[2] * B[1][2];
  if (Math.abs(yaw) > 4.7) return 'spin'; if (rot < 0.9 && along > 0.35 && along > l * 0.7) return 'thrust'; if (m[1] > 0.95 && m[1] > l * 0.6) return 'rise'; if (m[1] < -1.1 && -m[1] > l * 0.62) return 'fall'; return 'cut';
}

/** Todo lo que necesita stroke() de un golpe: L = 11 muestras [mano, dirección de la hoja, punta] de principio a fin, en el sistema del cuerpo. */
export function hitKind(L, punch) {
  const a = L[6][2], b = L[9][2]; let turn = Math.atan2(L[6][1][0], L[6][1][2]) - Math.atan2(L[4][1][0], L[4][1][2]); while (turn > Math.PI) turn -= 2 * Math.PI; while (turn < -Math.PI) turn += 2 * Math.PI;
  return { k: punch ? 'punch' : kind(L), dir: unit([b[0] - a[0] || 0.01, b[1] - a[1], b[2] - a[2]]), turn };
}
/** Segundo de la animación en el que sale el dibujo (h: golpe con principio s y final e) */
export const hitAt = (k, h) => h.s + (h.e - h.s) * (k === 'cut' || k === 'fall' ? 0.72 : k === 'punch' ? 0.5 : 0);

/* azar propio: un dibujo no gasta el de la partida (si no, cambiaría a quién alcanza un golpe) */
let sd = 7;
const random = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
export const rnd = (a, b) => a + random() * (b - a), pick = (...a) => a[(random() * a.length) | 0], unit = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }, at = (p, d, k) => [p[0] + d[0] * k, p[1] + d[1] * k, p[2] + d[2] * k];
/** Recetas hechas con los dibujos sueltos. S.r = color de la tinta de color; S.k = tinta negra; S.level 0-2 = calidad (0: solo lo principal). */
export function recipes(S) {
  const C = CELL, col = (o) => ({ r: (o && o.r) || S.r || RED, k: (o && o.k) || S.k || INK });
  /* salpicadura hacia una dirección */
  S.fan = (p, d, k, o) => S.add({ c: pick(C.fan, C.fan2), p: p.slice(), dir: unit(d), face: 'dir', from: 1, s: 0.32 + 0.3 * k, s1: 0.55 + 0.62 * k, sy: 0.85, flip: random() < 0.5, life: 0.26 + 0.14 * k, dz: 0.22, rv: 0.22, wipe: 1, ...col(o), ...o });
  /* estallido */
  S.burst = (p, k, o) => S.add({ c: pick(C.burst, C.burst2), p: p.slice(), s: 0.16 + 0.2 * k, s1: 0.36 + 0.55 * k, rot: rnd(0, 6.3), life: 0.2 + 0.16 * k, dz: 0.18, ...col(o), ...o });
  /* onda en el suelo */
  S.ring = (p, r, dur, o) => { S.add({ c: pick(C.aro2, C.fino), p: [p[0], p[1] + 0.06, p[2]], face: 'ground', s: r * 0.35, s1: r * 1.24, rot: rnd(0, 6.3), life: dur * 1.05, dz: 0.12, rv: 0.4, wipe: 2, ...col(o), ...o }); };
  /* corte recto de a hasta b */
  S.line = (a, b, dur, o) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d); if (l < 0.05) return; S.add({ c: C.cut, p: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], dir: d, face: 'dir', s: 1, sx: l * 0.56, sy: clamp(l * 0.2, 0.25, 0.6), life: dur * 1.25, dz: 0.3, rv: 0.28, wipe: 1, pri: 1, ...col(o), ...o }); };
  /* rayo de a hasta b */
  S.bolt = (a, b, dur, o) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d); S.add({ c: pick(C.rayo, C.rayo2), p: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], dir: d, face: 'dir', flip: random() < 0.5, s: 1, sx: l * 0.53, sy: clamp(l * 0.3, 0.35, 0.85), life: dur, dz: 0.35, rv: 0.2, wipe: 1, ...col(o), ...o }); };
  /* humo o polvo de tinta aguada */
  S.wash = (p, s, dur, o) => S.add({ c: pick(C.nube, C.nube2, C.nube3), p: p.slice(), soft: 1, s: s * 0.5, s1: s, rot: rnd(0, 6.3), spin: rnd(-0.5, 0.5), life: dur, dz: 0.35, a: 0.6, v: [rnd(-0.3, 0.3), rnd(0.3, 0.8), rnd(-0.3, 0.3)], drag: 1.5, r: [0.55, 0.5, 0.47], k: [0.2, 0.18, 0.18], ...o });
  /* mazazo: grieta de tinta en el suelo, onda, corona de salpicaduras y polvo */
  S.slam = (p, R, k, o) => { const g = [p[0], p[1] + 0.05, p[2]];
    S.add({ c: C.grieta, p: g, face: 'ground', s: R * 0.35, s1: R * 0.95, rot: rnd(0, 6.3), life: 0.75 + 0.35 * k, dz: 0.45, rv: 0.16, wipe: 3, pri: 1, ...col(o) }); S.ring(p, R, 0.42, { pri: 1, ...o }); if (k > 0.6) S.ring(p, R * 0.62, 0.32, o);
    const n = S.level > 1 ? 8 : S.level ? 5 : 0, a0 = rnd(0, 6.3); for (let i = 0; i < n; i++) { const a = a0 + (i / n) * 6.283 + rnd(-0.2, 0.2); S.fan(at(g, [Math.sin(a), 0, Math.cos(a)], R * 0.04), [Math.sin(a), rnd(0.55, 1.3), Math.cos(a)], 0.35 + 0.65 * Math.min(1.4, k), { s1: 0.3 * R * rnd(0.7, 1.05), life: 0.36 }); }
    if (S.level) for (let i = 0; i < 3 + 3 * k; i++) { const a = rnd(0, 6.3); S.wash([p[0] + Math.sin(a) * R * 0.5, p[1] + 0.25, p[2] + Math.cos(a) * R * 0.5], 0.5 + 0.45 * k, rnd(0.5, 0.8), { v: [Math.sin(a) * 2.4, rnd(0.4, 1.1), Math.cos(a) * 2.4], drag: 4 }); } };
  /* lo que acompaña a la pincelada del arma. q: { p: pies, hand, tip, dir: hacia dónde va la punta, bd: dirección de la hoja, fwd: hacia dónde mira, reach, pow: 0-1,5, blunt } */
  S.stroke = (kd, q, o) => { const pw = q.pow || 0, big = Math.min(1.4, 0.35 + pw), c = col(o), mid = [q.p[0], q.p[1] + 1, q.p[2]];
    if (kd === 'thrust') { const d = unit(q.bd), L = q.reach + 0.5 + 0.5 * pw, h = at(q.hand, d, -0.5);
      S.add({ c: C.lance, p: h, dir: d, face: 'dir', from: 1, s: 1, sx: L * 0.56, sy: 0.72 + 0.3 * pw, life: 0.3, dz: 0.35, rv: 0.22, wipe: 1, pri: 1, ...c });
      const x = unit(Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [d[2], 0, -d[0]]), y = [d[1] * x[2] - d[2] * x[1], d[2] * x[0] - d[0] * x[2], d[0] * x[1] - d[1] * x[0]]; [0.42, 0.72].forEach((f, i) => S.add({ c: C.fino, p: at(h, d, L * f), face: 'plane', x, y, s: 0.12, s1: 0.52 - 0.17 * i + 0.2 * pw, rot: rnd(0, 6), life: 0.28, dz: 0.3, rv: 0.4, wipe: 2, ...c }));
      if (S.level) S.add({ c: C.lines, p: at(mid, d, -0.7), dir: d, face: 'dir', s: 1, sx: 1.25, sy: 0.75, life: 0.26, dz: 0.2, ...c }); }
    else if (kd === 'spin') { const R = q.reach * 1.02, y = mid[1] + 0.05, s = q.turn < 0 ? -1 : 1; [[C.aro2, R * 1.12, 0.12, 1], [C.fino, R * 1.45, -0.18, 1], [C.fino, R * 0.78, 0.3, S.level]].forEach(([cell, r, dy, on], i) => { if (on) S.add({ c: cell, p: [q.p[0], y + dy, q.p[2]], face: 'ground', s: r * 0.72, s1: r, rot: rnd(0, 6.3), spin: s * (11 - 2.5 * i), life: 0.42 + 0.05 * i, dz: 0.3, rv: 0.35, wipe: 2, pri: !i, ...c }); }); if (S.level) S.add({ c: C.puas, p: [q.p[0], y, q.p[2]], face: 'ground', s: R * 0.7, s1: R * 1.75, spin: s * 4, life: 0.5, dz: 0.2, ...c }); }
    else if (kd === 'rise') { const f = unit([q.fwd[0], 0, q.fwd[2]]); S.add({ c: C.media, p: [q.p[0] + f[0] * 0.55, q.p[1] + 1.35, q.p[2] + f[2] * 0.55], face: 'plane', x: f, y: [0, 1, 0], s: 0.9, s1: 1.45 + 0.35 * pw, rot: 0.25, spin: 0.9, life: 0.34, dz: 0.35, pri: 1, ...c }); S.fan(q.tip, [f[0] * 0.3, 1, f[2] * 0.3], big, c); S.add({ c: C.burst2, p: [q.p[0] + f[0] * 0.5, q.p[1] + 0.06, q.p[2] + f[2] * 0.5], face: 'ground', s: 0.35, s1: 1.05 + 0.4 * pw, rot: rnd(0, 6), life: 0.42, dz: 0.3, rv: 0.2, wipe: 3, ...c }); if (S.level) for (const g of [-0.5, 0.5]) S.fan([q.p[0], q.p[1] + 0.1, q.p[2]], [f[0] * 0.4 + f[2] * g, 0.7, f[2] * 0.4 - f[0] * g], big * 0.7, c); }
    else if (kd === 'punch') { const d = unit(q.dir); S.burst(q.tip, 0.35 + 0.5 * pw, c); S.add({ c: C.lance, p: at(q.tip, d, -0.75), dir: d, face: 'dir', from: 1, s: 1, sx: 0.55 + 0.25 * pw, sy: 0.42 + 0.2 * pw, life: 0.2, dz: 0.3, rv: 0.25, wipe: 1, ...c }); }
    else { S.fan(q.tip, q.dir, big * (kd === 'fall' ? 1.1 : 0.85), c); if (pw > 0.5 || q.blunt) { S.fan(q.tip, at(q.dir, q.bd, 0.8), big, c); if (S.level) S.burst(q.tip, big * 0.7, c); } } };
  /* remate de las dos legendarias especiales, en el golpe final. rise = una corona de rayos de sol a tu alrededor; eat = un zarpazo de tres garras */
  S.finish = (m, q) => { const d = unit(q.dir), t = q.tip, f = unit([q.fwd[0], 0, q.fwd[2]]), R = Math.min(1.7, 0.7 + 0.5 * q.reach);
    if (m === 'rise') { const g = { r: [1, 0.8, 0.2], k: [0.8, 0.45, 0.04] }, n = S.level ? 9 : 5, a0 = rnd(0, 6.3), o = [q.p[0], q.p[1] + 0.15, q.p[2]];
      for (let i = 0; i < n; i++) { const w = a0 + (i / n) * 6.283, v = [Math.sin(w), 0, Math.cos(w)], l = i % 2 ? 0.75 : 1; S.line(at(o, v, R * 0.55), [o[0] + v[0] * R * (0.55 + 0.6 * l), o[1] + 2.1 * l, o[2] + v[2] * R * (0.55 + 0.6 * l)], 0.17, { wait: 0.012 * i, pri: 0, life: 0.42, ...g }); }
      S.add({ c: C.destello, p: [t[0], t[1], t[2]], s: 0.35, s1: 1.1, spin: 0.8, life: 0.4, dz: 0.4, ...g }); }
    else { const c = { r: [0.45, 0.04, 0.95], k: [0.05, 0, 0.09] }, up = unit([d[1] * f[2] - d[2] * f[1], d[2] * f[0] - d[0] * f[2], d[0] * f[1] - d[1] * f[0]]), o = [q.p[0] + f[0] * 1.15, q.p[1] + 1.15, q.p[2] + f[2] * 1.15], w = R * 0.85;
      for (let i = -1; i < 2; i++) { const p = at(o, up, i * 0.3); S.line(at(p, d, -w), at(at(p, d, w), up, -0.22), 0.36, { wait: 0.07 + 0.045 * (i + 1), pri: 0, ...c }); } } };
  /* tajo que vuela, en su sitio de este fotograma: F = hacia dónde, w = medio ancho, d = recorrido, max = alcance, tilt = inclinación */
  S.wave = (q) => { const f = q.d / q.max, x = q.F, y = [-x[2], q.tilt || 0, x[0]], s = q.w * (1.18 + 0.3 * f), g = 0.5 + 0.5 * Math.min(1, q.d / 1.6), th = f < 0.55 ? 0 : ((f - 0.55) / 0.45) * 1.05, c = col();
    S.put({ c: C.luna, p: at(q.p, x, -s * 0.72), face: 'plane', x, y, s: s * g, pri: 1, ...c, th }); if (S.level) S.put({ c: C.media, p: at([q.p[0], q.p[1] + 0.03, q.p[2]], x, -s * 1.02), face: 'plane', x, y, s: s * 1.16 * g, ...c, th: Math.min(1, 0.34 + th) }); };
  /* embestida o dash: líneas de velocidad y aguada a los pies */
  S.dash = (p, d, k, o) => { const u = unit(d), m = [p[0], p[1] + 0.95, p[2]]; S.add({ c: C.lines, p: at(m, u, -0.5), dir: u, face: 'dir', s: 1, sx: 1.5 * k, sy: 0.95, life: 0.32, dz: 0.2, rv: 0.25, wipe: 1, ...col(o) }); if (S.level) for (let i = 0; i < 2; i++) S.wash([p[0] + rnd(-0.2, 0.2), p[1] + 0.22, p[2] + rnd(-0.2, 0.2)], 0.55, 0.5, { v: [-u[0] * 1.6, 0.5, -u[2] * 1.6], drag: 3 }); };
  const G = 'ground', UP = 'up', CRIM = [0.78, 0.07, 0.13], WASHI = [0.95, 0.93, 0.88];
  /* llama de tinta que tiembla sola; p = base */
  S.flame = (p, s, t, sd, o) => S.put({ c: C.llama, p: [p[0], p[1] + s * 0.8, p[2]], face: UP, s, sx: (1.05 + 0.1 * Math.sin(t * 9 + sd)) * (Math.sin(t * 7 + sd) > 0 ? -1 : 1), sy: 1.05 + 0.14 * Math.sin(t * 13 + sd * 2), th: 0.08 + 0.12 * Math.sin(t * 17 + sd), r: [1, 0.42, 0.08], k: [0.45, 0.04, 0.05], ...o });
  /* zonas que duran: se dibujan cada fotograma. r = radio real, f = 0-1 (al nacer y al acabar), c = color, t = segundos */
  S.zone = (k, p, r, t, f = 1, c) => { const sd = p[0] * 3 + p[2], y = p[1], g = (h) => [p[0], y + h, p[2]], th = (1 - f) * 0.7, lv = S.level;
    if (k === 'fire') { S.put({ c: C.charco2, p: g(0.05), face: G, s: (r * f) / 0.6, rot: sd, r: [0.5, 0.1, 0.03], k: [0.1, 0.05, 0.05], a: 0.8 }); const n = lv > 1 ? 4 : lv ? 3 : 2; for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + sd, q = r * f * (i % 2 ? 0.3 : 0.6); S.flame([p[0] + Math.cos(a) * q, y, p[2] + Math.sin(a) * q], (0.3 + 0.13 * r) * (0.8 + 0.3 * ((i * 7) % 3) / 2) * f, t, sd + i * 2.3); } }
    else if (k === 'poison') { S.put({ c: C.charco2, p: g(0.05), face: G, s: (r * f) / 0.6, rot: sd, r: [0.33, 0.78, 0.2], k: [0.05, 0.16, 0.06], a: 0.92 }); S.put({ c: C.burbujas, p: g(0.08), face: G, s: r * f * 0.95, rot: sd + t * 0.35, r: [0.78, 1, 0.5], k: [0.1, 0.3, 0.1], th: 0.2 + 0.15 * Math.sin(t * 3 + sd) }); if (lv) S.put({ c: C.burbujas, p: g(0.4 + 0.08 * Math.sin(t * 2 + sd)), s: r * f * 0.5, r: [0.6, 1, 0.35], k: [0.1, 0.3, 0.1], a: 0.7, th: 0.3 + 0.25 * Math.sin(t * 2.6 + sd) }); }
    else if (k === 'cloud') { for (let i = 0; i < (lv ? 2 : 1); i++) S.put({ c: i ? C.nube2 : C.nube, soft: 1, p: [p[0] + (i ? 0.35 : -0.15), y + 1.85 + i * 0.12, p[2]], s: r * (0.95 - i * 0.2), rot: sd + t * (i ? -0.3 : 0.25), r: [0.42, 0.4, 0.46], k: [0.1, 0.09, 0.13], a: 0.9 * f }); const n = (t * 7) | 0, h = Math.sin(n * 91.7) * 0.5, w = Math.cos(n * 37.1) * 0.5; S.put({ c: n % 2 ? C.rayo : C.rayo2, p: [p[0] + h * r * 0.5, y + 0.9, p[2] + w * r * 0.5], dir: [h * r, -1.8, w * r], face: 'dir', s: 0.95, sy: 0.55, flip: n % 3 === 0, th: ((t * 7) % 1) * 0.9, r: [1, 0.9, 0.35], k: [0.55, 0.4, 0.05] }); }
    else if (k === 'bliz') { S.put({ c: C.remolino, p: g(0.07), face: G, s: r * 1.25, rot: -t * 2.2, r: [0.72, 0.92, 1], k: [0.2, 0.36, 0.5], a: 0.85, th }); S.put({ c: C.remolino, p: g(0.85), face: G, s: r * 0.95, rot: -t * 3.4 + 2, r: WASHI, k: [0.3, 0.6, 0.8], a: 0.75, th: th + 0.12 }); if (lv) for (let i = 0; i < 3; i++) { const a = -t * 1.6 + i * 2.094; S.put({ c: C.lasca, p: [p[0] + Math.cos(a) * r * 0.7, y + 0.5 + 0.35 * i, p[2] + Math.sin(a) * r * 0.7], s: 0.22, rot: t * 4 + i, r: [0.82, 0.96, 1], k: [0.3, 0.55, 0.7] }); } }
    else if (k === 'tornado' || k === 'whirl') { const n = k === 'whirl' ? 2 : lv ? 4 : 3, q = c || [0.82, 0.94, 0.9]; for (let i = 0; i < n; i++) { const u = i / Math.max(1, n - 1); S.put({ c: i % 2 ? C.aro2 : C.remolino, p: g(0.08 + u * (k === 'whirl' ? 0.7 : 2.4)), face: G, s: r * (0.55 + 0.7 * u) * (k === 'whirl' ? 1.1 : 1), rot: -t * (9 - 1.6 * i) + i * 1.9, r: q, k: S.k || INK, a: 0.85 - 0.2 * u, th }); } if (lv) S.put({ c: C.puas, p: g(0.5), face: G, s: r * 1.1, rot: -t * 5, r: q, k: S.k || INK, th: 0.15 + th }); }
    else if (k === 'star') { S.put({ c: C.estrella, p: g(0.06), face: G, s: r * 1.08 * f, rot: t * 0.5, r: [0.98, 0.8, 0.45], k: CRIM }); S.put({ c: C.aro2, p: g(0.05), face: G, s: (r / 0.75) * f, rot: -t * 0.4, r: CRIM }); }
    else if (k === 'petal') { S.put({ c: C.petalos, p: g(0.08), face: G, s: r * 1.1, rot: t * 1.6, r: [1, 0.52, 0.72], k: CRIM, th }); S.put({ c: C.petalos, p: g(0.6 + 0.15 * Math.sin(t * 2)), s: r * 0.62, rot: -t * 1.1, r: [1, 0.68, 0.82], k: CRIM, th: th + 0.1 }); }
    else if (k === 'smoke') { for (let i = 0; i < 3; i++) { const a = i * 2.09 + t * 0.5; S.put({ c: [C.nube, C.nube2, C.nube3][i], soft: 1, p: [p[0] + Math.cos(a) * r * 0.35, y + 0.6 + 0.25 * i, p[2] + Math.sin(a) * r * 0.35], s: r * 0.62, rot: a, r: [0.45, 0.43, 0.46], k: [0.12, 0.11, 0.13], a: 0.8 * f }); } }
    else { S.put({ c: C.remolino, p: g(0.07), face: G, s: r * 1.2, rot: -t * 1.8, r: c, a: 0.85, th }); if (lv) S.put({ c: C.nube3, soft: 1, p: g(0.55), s: r * 0.6, rot: t * 0.6, r: c, k: S.k || INK, a: 0.55 * f }); if (lv) S.put({ c: C.puas, p: g(0.4 + 0.1 * Math.sin(t * 4)), face: G, s: r * 0.95, rot: t * 1.4, r: c, th: 0.2 + th }); } };
  /* estados de un enemigo: UN dibujo por estado, reconocible sin leer. p = pies, h = alto, s = tamaño, n = fuerza (0-1 en la herida: lo cerca que está de estallar) */
  S.state = (k, p, h, s, t, sd, n = 1) => { const at2 = (y) => [p[0], p[1] + y, p[2]], top = h + 0.42;
    if (k === 'burn') { const m = Math.min(S.level > 1 ? 3 : 2, n | 0 || 1); for (let i = 0; i < m; i++) { const a = sd + i * 2.4 + t * 1.2; S.flame([p[0] + Math.cos(a) * 0.2 * s, p[1] + h * (0.18 + 0.27 * i), p[2] + Math.sin(a) * 0.2 * s], (0.4 - 0.06 * i) * s, t, sd + i * 1.7); } }
    else if (k === 'frozen') S.put({ c: C.hielo, p: at2(h * 0.55), face: UP, s: h * 0.72, sx: 0.8, r: [0.72, 0.93, 1], k: [0.12, 0.34, 0.5], a: 0.88 });
    else if (k === 'frost') S.put({ c: C.hielo, p: at2(0.24 * s), face: UP, s: (0.3 + 0.05 * Math.min(4, n)) * s, r: [0.74, 0.94, 1], k: [0.2, 0.45, 0.6], a: 0.95 });
    else if (k === 'shock') { const q = (t * 12 + sd) | 0, a = Math.sin(q * 57.3) * 2; S.put({ c: q % 2 ? C.rayo : C.rayo2, p: at2(h * (0.5 + 0.12 * Math.sin(q))), rot: 1.2 + a * 0.5, s: 0.62 * s, sy: 0.55, flip: q % 3 === 0, r: [1, 0.92, 0.35], k: [0.5, 0.36, 0.02] }); }
    else if (k === 'wound') { S.put({ c: C.fino, p: at2(h * 0.55), s: (1.15 - 0.6 * n) * s, rot: t * 3, r: CRIM, th: 0.1 }); S.put({ c: C.gota, full: 1, p: at2(top), rot: -1.571, s: (0.16 + 0.14 * n) * (0.9 + 0.15 * Math.sin(t * (10 + n * 20))), r: [0.9, 0.08, 0.14] }); }
    else if (k === 'mark') S.put({ c: C.luna, full: 1, p: at2(top + 0.1 + 0.06 * Math.sin(t * 3 + sd)), s: 0.36, rot: 0.5 + 0.12 * Math.sin(t * 2), r: [0.76, 0.6, 1], k: [0.16, 0.1, 0.28] });
    else if (k === 'charm' || k === 'ally') { S.put({ c: C.corazon, full: 1, p: at2(top + 0.08 + 0.06 * Math.sin(t * 4)), s: 0.3 * (1 + 0.1 * Math.sin(t * 6)), r: [1, 0.42, 0.66], k: CRIM }); if (k === 'ally') S.put({ c: C.aro2, p: at2(0.05), face: G, s: 0.8 * s, rot: t, r: [1, 0.42, 0.66], k: CRIM }); }
    else if (k === 'push') S.put({ c: C.remolino, p: at2(h * 0.4), face: G, s: 0.85 * s, rot: -t * 14, r: [0.85, 0.96, 0.92], a: 0.9 }); };
  /* avisos de peligro: borde nítido lo pone el juego; esto es la tinta que lo va llenando. x = 0-1 */
  S.peril = (k, p, x, o) => { const e = { face: G, pri: 1, full: 1, r: [0.9, 0.14, 0.16], k: [0.5, 0.02, 0.06], ...o.c };
    if (k === 'circle') { S.put({ ...e, c: C.charco, p, s: (o.r * x) / 0.6, rot: 0.7, a: 0.3 }); S.put({ ...e, c: C.aro2, p, s: (o.r * x) / 0.75, rot: x * 2, a: 0.95 }); }
    else { const f = [Math.sin(o.yaw), 0, Math.cos(o.yaw)], sd = [f[2], 0, -f[0]], L = Math.max(0.05, o.len * x), w = k === 'cone' ? L * Math.sin(Math.min(1.4, o.half)) : o.w; S.put({ ...e, c: k === 'cone' ? C.fan2 : C.lines, p: at(p, f, L * (k === 'cone' ? 0.62 : 0.5)), face: 'plane', x: f, y: sd, s: 1, sx: L * (k === 'cone' ? 0.68 : 0.54), sy: w * (k === 'cone' ? 1.75 : 1.15), a: 0.7 }); } };
  /* columna de tinta que señala algo desde lejos (cofre, campana, zorro) */
  S.beam = (p, y0, y1, t, o) => S.put({ c: C.cut, full: 1, p: [p[0], p[1] + (y0 + y1) / 2, p[2]], dir: [0, 1, 0], face: 'dir', s: 1, sx: (y1 - y0) * 0.55, sy: 0.2 + 0.04 * Math.sin(t * 5 + p[0]), a: 0.9, ...o });
  /* momentos grandes y raros. o: { yaw, scale }; soft = sin destellos (Destellos apagado o movimiento reducido) */
  S.hero = (id, p, o = {}) => { const q = o.scale || 1, lv = o.soft ? 0 : S.level, y = o.yaw || 0, f = [Math.sin(y), 0, Math.cos(y)], sd = [f[2], 0, -f[0]], P = { pri: 1 }, gold = { r: [1, 0.78, 0.2], k: [0.5, 0.28, 0.03] }, big = (c, s, s1, life, e) => S.add({ c, p: p.slice(), s: s * q, s1: s1 * q, rot: rnd(0, 6.3), life, dz: 0.25, ...P, ...col(o), ...e }), flat = (c, s, s1, life, e) => big(c, s, s1, life, { p: [p[0], p[1] + 0.07, p[2]], face: G, ...e });
    const fans = (n, k, up, e) => { for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + rnd(-0.3, 0.3); S.fan(p, [Math.sin(a), rnd(up * 0.6, up * 1.4), Math.cos(a)], k * q, e); } }, smoke = (n, s, e) => { if (lv) for (let i = 0; i < n; i++) S.wash([p[0] + rnd(-0.5, 0.5) * q, p[1] + rnd(0.1, 1), p[2] + rnd(-0.5, 0.5) * q], s * q, rnd(0.5, 0.9), e); };
    if (id === 'zan') { const m = at(p, f, 0.9 * q); S.add({ c: C.luna, p: m, face: 'plane', x: f, y: sd, s: 0.9 * q, s1: 2 * q, life: 0.34, dz: 0.25, ...P, ...col(o) }); S.add({ c: C.lines, p: at(p, f, 0.6), dir: f, face: 'dir', s: 1, sx: 2.2 * q, sy: 1, life: 0.3, dz: 0.2, rv: 0.25, wipe: 1, ...col(o) }); for (const g of [-0.5, 0.5]) S.fan(m, at(f, sd, g), q, col(o)); }
    else if (id === 'tp') { big(C.burst2, 0.3, 1.1, 0.34); flat(C.remolino, 0.6, 1.7, 0.45, { spin: -7 }); S.add({ c: C.lines, p: [p[0], p[1] + 1.1, p[2]], dir: [0, -1, 0], face: 'dir', s: 1, sx: 1.6, sy: 0.7, life: 0.3, dz: 0.2, rv: 0.25, wipe: 1, ...col(o) }); smoke(4, 0.7); }
    else if (id === 'boss') { S.slam(p, 4 * q, 1.4); flat(C.puas, 1.5, 5.5, 0.95, { spin: 1.6 }); for (let i = 0; i < 3; i++) S.add({ c: i % 2 ? C.burst : C.burst2, p: [p[0] + rnd(-0.7, 0.7), p[1] + 0.9 + i * 0.7, p[2] + rnd(-0.7, 0.7)], wait: i * 0.13, s: 0.4, s1: 1.9 * q, rot: rnd(0, 6), life: 0.5, dz: 0.2, ...P, ...col(o) }); smoke(7, 1.3, { r: [0.25, 0.22, 0.23], k: [0.06, 0.05, 0.06] }); }
    else if (id === 'shinobi') { for (const g of [1, -1]) S.line([p[0] - sd[0] * 1.7 * q, p[1] + 1.1 * g * q, p[2] - sd[2] * 1.7 * q], [p[0] + sd[0] * 1.7 * q, p[1] - 1.1 * g * q, p[2] + sd[2] * 1.7 * q], 0.42, { wait: g < 0 ? 0.08 : 0 }); big(C.burst, 0.4, 1.5, 0.4); fans(lv > 1 ? 5 : 3, 1.1, 0.5); }
    else if (id === 'taikan') { S.ring(p, 2.6 * q, 0.5, { ...P, ...gold }); flat(C.grieta, 0.8, 2.6, 0.9, { wipe: 3, rv: 0.2, dz: 0.45 }); big(C.burst2, 0.4, 1.5, 0.4, { p: [p[0], p[1] + 1.3 * q, p[2]], ...gold }); big(C.puas, 0.6, 2, 0.5, { p: [p[0], p[1] + 1.3 * q, p[2]], spin: 3 }); smoke(3, 0.9); }
    else if (id === 'hi') { S.add({ c: C.aro, p: p.slice(), s: 0.5, s1: 1.7 * q, rot: rnd(0, 6), spin: 5, life: 0.42, dz: 0.25, rv: 0.35, wipe: 2, ...P, ...col(o) }); flat(C.remolino, 0.8, 2, 0.5, { spin: -8, p: [p[0], p[1] - 0.9, p[2]] }); if (lv) big(C.petalos, 0.5, 1.6, 0.7, { spin: 2, r: [1, 0.45, 0.55], k: CRIM }); }
    else if (id === 'rai') { const c = { r: [1, 0.88, 0.3], k: [0.45, 0.32, 0.02] }; for (let i = 0; i < (lv > 1 ? 5 : 3); i++) { const a = i * 1.257 + rnd(-0.3, 0.3), x = p[0] + Math.sin(a) * 1.9, z = p[2] + Math.cos(a) * 1.9; S.bolt([x + rnd(-0.6, 0.6), p[1] + 6, z + rnd(-0.6, 0.6)], [x, p[1] + 0.05, z], 0.3, { wait: i * 0.05, ...P, ...c }); } flat(C.grieta, 0.8, 2.6, 0.8, { wipe: 3, rv: 0.2, ...c }); S.ring(p, 2.8 * q, 0.4, c); }
    else if (id === 'henge') { flat(C.estrella, 1, 4.2, 0.9, { spin: 1.2, ...gold }); flat(C.aro, 0.8, 2.4, 0.8, { spin: -2, rv: 0.4, wipe: 2 }); S.add({ c: C.remolino, p: [p[0], p[1] + 0.9, p[2]], face: G, s: 0.7, s1: 2 * q, spin: -9, v: [0, 1.4, 0], life: 0.7, dz: 0.3, ...P, ...col(o) }); big(C.petalos, 0.6, 2, 0.9, { p: [p[0], p[1] + 1.2, p[2]], spin: 1.6, ...gold }); }
    else if (id === 'chest') { S.ring(p, 1.9 * q, 0.5, { ...P, ...gold }); big(C.destello, 0.3, 1.1, 0.34, { p: [p[0], p[1] + 0.7, p[2]], ...gold }); fans(lv ? 5 : 3, 0.75, 1.6, gold); if (lv) big(C.petalos, 0.4, 1.4, 0.8, { p: [p[0], p[1] + 1, p[2]], spin: 1.5 }); } };
  return S;
}
if (typeof window !== 'undefined') window.SRINK = { CELL, COLS, ROWS, TRAIL, OPA, RED, INK, WIPE, textures, ribbon, stamps, points, kind, hitKind, hitAt, rnd, recipes, GLINT, glint };
