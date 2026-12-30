/* Stick Rōnin 3D — Reproductor de animaciones por fotogramas clave (SRKF), el mismo para index.html y editor.html (r1-1, 23 dic 2026).
 * Antes cada página tenía el suyo: el editor dibujaba con curvas y pies clavados y el juego en línea recta (hasta 168 cm de diferencia en la punta del arma).
 * Lógica pura, sin globales. Local del muñeco: x derecha, y arriba, z delante; `root` (metros) y `ry` (grados) mueven el cuerpo entero.
 * En cada clave, `pin:{fL,fR}` = 'on' | 'off' (nada = automático). No hay más ajustes: lo que cambie la postura tiene que viajar en la animación.
 * En las claves la postura es exactamente la que se dibujó; las correcciones (manos fuera del cuerpo, giro del codo) solo actúan entre claves y son continuas. */
const D2R = Math.PI / 180, Z3 = [0, 0, 0];
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul3 = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const nrm3 = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const dist3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

export const JN = ['head', 'neck', 'pel', 'hL', 'hR', 'fL', 'fR'], JX = ['chest', 'eL', 'eR', 'kL', 'kR'];
export const EASE = {
  lin: (t) => t, in: (t) => t * t * t, out: (t) => 1 - Math.pow(1 - t, 3), inout: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  out4: (t) => 1 - Math.pow(1 - t, 4), step: (t) => (t < 1 ? 0 : 1),
};

/* pecho y polos por defecto: codos atrás, abajo y algo afuera; rodillas delante */
export function extDefaults(p) {
  return {
    chest: lerp3(p.neck, p.pel, 0.42),
    eL: add3(lerp3(p.neck, p.hL, 0.5), [-0.22, -0.09, -0.19]), eR: add3(lerp3(p.neck, p.hR, 0.5), [0.22, -0.09, -0.19]),
    kL: add3(lerp3(p.pel, p.fL, 0.5), [0, 0, 0.35]), kR: add3(lerp3(p.pel, p.fR, 0.5), [0, 0, 0.35]),
  };
}

/* ---- giros ---- */
export function rotOf(v, a, t) {
  const c = Math.cos(t), s = Math.sin(t), d = v[0] * a[0] + v[1] * a[1] + v[2] * a[2], cx = [a[1] * v[2] - a[2] * v[1], a[2] * v[0] - a[0] * v[2], a[0] * v[1] - a[1] * v[0]];
  return [v[0] * c + cx[0] * s + a[0] * d * (1 - c), v[1] * c + cx[1] * s + a[1] * d * (1 - c), v[2] * c + cx[2] * s + a[2] * d * (1 - c)];
}
const BC = [0, 0.95, 0]; /* centro del cuerpo para girar entero (voltereta) */
export function bodyRotD(d, rx, rz) { let v = d; if (rx) v = rotOf(v, [1, 0, 0], rx * D2R); if (rz) v = rotOf(v, [0, 0, 1], rz * D2R); return v; }
export function bodyInvD(d, rx, rz) { let v = d; if (rz) v = rotOf(v, [0, 0, 1], -rz * D2R); if (rx) v = rotOf(v, [1, 0, 0], -rx * D2R); return v; }
export function bodyRot(l, rx, rz) { return !rx && !rz ? l : add3(BC, bodyRotD(sub3(l, BC), rx, rz)); }
export function bodyInv(l, rx, rz) { return !rx && !rz ? l : add3(BC, bodyInvD(sub3(l, BC), rx, rz)); }
export function applyBody(s) {
  const rx = s.rx || 0, rz = s.rz || 0; if (!rx && !rz) return s;
  const d = extDefaults(s.p), p = {};
  for (const j of JN) p[j] = bodyRot(s.p[j], rx, rz);
  for (const j of JX) p[j] = bodyRot(s.p[j] || d[j], rx, rz);
  return { ...s, p, blade: bodyRotD(s.blade, rx, rz), ...(s.b2 ? { b2: bodyRotD(s.b2, rx, rz) } : null) };
}
/* local del muñeco <-> espacio de la animación (raíz y giro aplicados) */
export function toW(fr, l) { const r = (fr.ry || 0) * D2R, c = Math.cos(r), s = Math.sin(r), x = -l[0], z = l[2]; return [x * c + z * s + fr.root[0], l[1] + fr.root[1], -x * s + z * c + fr.root[2]]; }
export function dirToW(fr, l) { const r = (fr.ry || 0) * D2R, c = Math.cos(r), s = Math.sin(r), x = -l[0], z = l[2]; return [x * c + z * s, l[1], -x * s + z * c]; }
export function toL(fr, w, isDir) {
  const r = -(fr.ry || 0) * D2R, c = Math.cos(r), s = Math.sin(r), x = w[0] - (isDir ? 0 : fr.root[0]), y = w[1] - (isDir ? 0 : fr.root[1]), z = w[2] - (isDir ? 0 : fr.root[2]);
  return [-(x * c + z * s), y, -x * s + z * c];
}

/* ---- huesos: brazo 0,3+0,3 y pierna 0,47+0,47, nunca se estiran ---- */
export function ik3(a, b, l1, l2, pole) {
  let dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], d = Math.hypot(dx, dy, dz) || 1e-4; const mx = l1 + l2 - 1e-3;
  if (d > mx) { const k = mx / d; dx *= k; dy *= k; dz *= k; d = mx; b = [a[0] + dx, a[1] + dy, a[2] + dz]; }
  const ux = dx / d, uy = dy / d, uz = dz / d, x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  let px = pole[0], py = pole[1], pz = pole[2]; const dp = px * ux + py * uy + pz * uz; px -= ux * dp; py -= uy * dp; pz -= uz * dp; const pl = Math.hypot(px, py, pz) || 1;
  return [[a[0] + ux * x + px / pl * h, a[1] + uy * x + py / pl * h, a[2] + uz * x + pz / pl * h], b];
}
export function finishPose(p) {
  const d = extDefaults(p), g = (j) => p[j] || d[j];
  const kL = ik3(p.pel, p.fL, 0.47, 0.47, sub3(g('kL'), p.pel)), kR = ik3(p.pel, p.fR, 0.47, 0.47, sub3(g('kR'), p.pel));
  const eL = ik3(p.neck, p.hL, 0.3, 0.3, sub3(g('eL'), p.neck)), eR = ik3(p.neck, p.hR, 0.3, 0.3, sub3(g('eR'), p.neck));
  return [p.head, p.neck, g('chest'), p.pel, eL[0], eL[1], eR[0], eR[1], kL[0], kL[1], kR[0], kR[1]];
}

/* ---- curvas ---- */
/* dirección de la hoja: gira en arco, no cruza por el centro */
export function slerp3(a, b, t) {
  const v0 = nrm3(a), v1 = nrm3(b), dot = clamp(v0[0] * v1[0] + v0[1] * v1[1] + v0[2] * v1[2], -1, 1);
  if (dot > 0.9995) return nrm3(lerp3(v0, v1, t));
  if (dot < -0.9995) {
    const ax = Math.abs(v0[0]) < 0.8 ? [1, 0, 0] : [0, 1, 0], perp = nrm3([v0[1] * ax[2] - v0[2] * ax[1], v0[2] * ax[0] - v0[0] * ax[2], v0[0] * ax[1] - v0[1] * ax[0]]), th = Math.PI * t;
    return nrm3(add3(mul3(v0, Math.cos(th)), mul3(perp, Math.sin(th))));
  }
  const th0 = Math.acos(dot), th = th0 * t, s0 = Math.sin(th0), k0 = Math.sin(th0 - th) / s0, k1 = Math.sin(th) / s0;
  return nrm3([v0[0] * k0 + v1[0] * k1, v0[1] * k0 + v1[1] * k1, v0[2] * k0 + v1[2] * k1]);
}
/* Catmull-Rom centrípeta */
export function cr3(p0, p1, p2, p3, t) {
  const d12 = dist3(p1, p2); if (d12 < 1e-5) return p1.slice();
  const q0 = dist3(p0, p1) < 1e-5 ? [2 * p1[0] - p2[0], 2 * p1[1] - p2[1], 2 * p1[2] - p2[2]] : p0;
  const q3 = dist3(p2, p3) < 1e-5 ? [2 * p2[0] - p1[0], 2 * p2[1] - p1[1], 2 * p2[2] - p1[2]] : p3;
  const t1 = Math.sqrt(dist3(q0, p1)), k12 = Math.sqrt(d12), t2 = t1 + k12, t3 = t2 + Math.sqrt(dist3(p2, q3)), u = t1 + clamp(t, 0, 1) * k12;
  const seg = (a, b, ta, tb) => { const w = (u - ta) / Math.max(1e-6, tb - ta); return [a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w, a[2] + (b[2] - a[2]) * w]; };
  const A1 = seg(q0, p1, 0, t1), A2 = seg(p1, p2, t1, t2), A3 = seg(p2, q3, t2, t3);
  return seg(seg(A1, A2, 0, t2), seg(A2, A3, t1, t3), t1, t2);
}
/* la misma sin pasarse de las claves donde cambia de sentido: el avance del cuerpo nunca retrocede de más */
export function cr3Mono(p0, p1, p2, p3, t) {
  const r = cr3(p0, p1, p2, p3, t);
  for (let c = 0; c < 3; c++) { const d01 = p1[c] - p0[c], d12 = p2[c] - p1[c], d23 = p3[c] - p2[c]; if (d01 * d12 <= 0 || d23 * d12 <= 0) r[c] = clamp(r[c], Math.min(p1[c], p2[c]), Math.max(p1[c], p2[c])); }
  return r;
}

/* ---- manos, codos y cabeza no atraviesan el cuerpo ---- */
export function closestOnSeg(p, a, b) {
  const ab = sub3(b, a), l2 = ab[0] * ab[0] + ab[1] * ab[1] + ab[2] * ab[2]; if (l2 < 1e-8) return a.slice();
  const t = clamp(((p[0] - a[0]) * ab[0] + (p[1] - a[1]) * ab[1] + (p[2] - a[2]) * ab[2]) / l2, 0, 1);
  return [a[0] + ab[0] * t, a[1] + ab[1] * t, a[2] + ab[2] * t];
}
function pushOutCap(pt, a, b, rad, pref) {
  const c = closestOnSeg(pt, a, b), v = sub3(pt, c), d = Math.hypot(v[0], v[1], v[2]); if (d >= rad) return pt;
  let dir = d > 1e-4 ? [v[0] / d, v[1] / d, v[2] / d] : nrm3(pref);
  if (d < rad * 0.55 && pref[2] > 0 && dir[2] < 0.15) dir = nrm3([dir[0] * 0.6 + pref[0] * 0.4, dir[1] * 0.4, Math.abs(dir[2]) * 0.3 + pref[2] * 0.7]);
  return add3(c, mul3(dir, rad));
}
function pushOutSph(pt, ctr, rad, pref) {
  const v = sub3(pt, ctr), d = Math.hypot(v[0], v[1], v[2]); if (d >= rad) return pt;
  return add3(ctr, mul3(d > 1e-4 ? [v[0] / d, v[1] / d, v[2] / d] : nrm3(pref), rad));
}
export function avoidBodyCollisions(p, strict, onlyHand) {
  const rH = strict ? 0.20 : 0.17, rHead = strict ? 0.21 : 0.18, rE = 0.15;
  for (const [hk, ek, sg] of [['hL', 'eL', -1], ['hR', 'eR', 1]]) {
    if (onlyHand && onlyHand !== hk) continue;
    let h = pushOutSph(pushOutCap(p[hk], p.pel, p.neck, rH, [sg * 0.45, 0, 0.89]), p.head, rHead, [sg * 0.55, 0.15, 0.82]);
    const dh = sub3(h, p.neck), dl = Math.hypot(dh[0], dh[1], dh[2]); if (dl > 0.595) h = add3(p.neck, mul3(dh, 0.595 / dl));
    p[hk] = h;
    const pole = p[ek] || extDefaults(p)[ek], ePos = ik3(p.neck, p[hk], 0.3, 0.3, sub3(pole, p.neck))[0];
    const ve = sub3(ePos, closestOnSeg(ePos, p.pel, p.neck)), de = Math.hypot(ve[0], ve[1], ve[2]);
    if (de < rE) p[ek] = add3(lerp3(p.neck, p[hk], 0.5), mul3(de > 1e-4 ? nrm3([ve[0] + sg * 0.4, ve[1] * 0.3, ve[2] - 0.2]) : [sg * 0.85, -0.15, -0.5], 0.32));
  }
}

/* ---- pies clavados (automático, 'on' o 'off' en cada clave) ---- */
export const pinModeOf = (k, f) => (k && k.pin && k.pin[f]) || 'auto';
const MAX_LEG = 0.935;
/* pie dentro del alcance de la pierna, sin despegarlo del suelo */
function reach(pelW, q) {
  const dy = pelW[1] - q[1], maxR = Math.sqrt(Math.max(0.01, MAX_LEG * MAX_LEG - dy * dy)), dx = q[0] - pelW[0], dz = q[2] - pelW[2], hd = Math.hypot(dx, dz);
  return hd > maxR ? [pelW[0] + dx * maxR / hd, q[1], pelW[2] + dz * maxR / hd] : q;
}
const PINS = new WeakMap(); /* animación -> {sig, data}; sig null = preparada y fija (juego), no se vuelve a mirar */
function computePins(a) {
  const ks = a.keys, n = ks.length, out = { fL: [], fR: [] }; if (n < 2) return out;
  for (const f of ['fL', 'fR']) {
    const w = ks.map((k) => toW(k, bodyRot(k.p[f], k.rx || 0, k.rz || 0)));
    const grounded = (j) => w[j][1] <= 0.04 && w[j + 1][1] <= 0.04;
    const moves = (j) => dist3(ks[j].root, ks[j + 1].root) > 0.004 || Math.abs((ks[j].ry || 0) - (ks[j + 1].ry || 0)) > 0.4;
    const starts = (j) => { if (ks[j].ease === 'step') return false; const m = pinModeOf(ks[j], f); return m === 'off' ? false : m === 'on' ? true : grounded(j) && moves(j); };
    let i = 0;
    while (i < n - 1) {
      if (!starts(i)) { i++; continue; }
      const s = i; let e = i + 1;
      while (e < n - 1) {
        const m = pinModeOf(ks[e], f); if (ks[e].ease === 'step' || m === 'off') break;
        const same = Math.hypot(ks[e].p[f][0] - ks[e + 1].p[f][0], ks[e].p[f][2] - ks[e + 1].p[f][2]) < 0.03;
        if (m === 'on' || (grounded(e) && (moves(e) || same))) e++; else break;
      }
      /* si en la clave la pierna no llegaba, el pie estaba un poco en el aire: esa diferencia se cierra poco a poco (off), no de golpe */
      const k = ks[s], P = (j) => bodyRot(k.p[j], k.rx || 0, k.rz || 0), pel = P('pel'), pw = toW(k, pel), pin = [w[s][0], Math.max(0, w[s][1]), w[s][2]];
      const off = sub3(toW(k, ik3(pel, P(f), 0.47, 0.47, [0, 0, 1])[1]), reach(pw, pin));
      out[f].push({ s, e, off, t0: ks[s].t, t1: ks[e].t, pinW: w[s].slice(), endW: w[e].slice(), tOut: e < n - 1 ? ks[e + 1].t : ks[e].t });
      i = e;
    }
  }
  return out;
}
export function getFootPins(a) {
  const c = PINS.get(a); if (c && c.sig === null) return c.data;
  const sig = a.dur + '|' + (a.loop ? 1 : 0) + '|' + JSON.stringify(a.keys.map((k) => [k.t, k.ease, k.root, k.ry || 0, k.rx || 0, k.rz || 0, k.p.fL, k.p.fR, k.pin || null]));
  if (c && c.sig === sig) return c.data;
  const data = computePins(a); PINS.set(a, { sig, data }); return data;
}
/* para el juego, que no cambia la animación una vez cargada: deja hecho lo que no depende del instante */
export function prep(a) { PINS.set(a, { sig: null, data: computePins(a) }); return a; }
export function applyFootPin(a, t, fr) {
  const pins = getFootPins(a), pelW = toW(fr, fr.p.pel);
  fr._pinned = { fL: null, fR: null };
  for (const f of ['fL', 'fR']) {
    let active = null, weight = 0;
    for (const run of pins[f]) {
      if (t >= run.t0 - 1e-6 && t <= run.t1 + 1e-6) { active = run; weight = 1; break; }
      if (run.tOut > run.t1 && t > run.t1 && t < run.tOut) { active = run; weight = 1 - clamp((t - run.t1) / (run.tOut - run.t1), 0, 1); weight = weight * weight * (3 - 2 * weight); break; }
    }
    if (!active || weight <= 1e-4) continue;
    const rawW = toW(fr, fr.p[f]); let q = [lerp(rawW[0], active.pinW[0], weight), Math.max(0, lerp(rawW[1], active.pinW[1], weight)), lerp(rawW[2], active.pinW[2], weight)];
    q = reach(pelW, q); const r = clamp((t - active.t0) / 0.08, 0, 1); if (r < 1) q = add3(q, mul3(active.off, 1 - r * r * (3 - 2 * r)));
    const oldL = fr.p[f], newL = toL(fr, q); newL[1] = Math.max(0, newL[1]); fr.p[f] = newL;
    const pk = f === 'fL' ? 'kL' : 'kR'; if (fr.p[pk]) fr.p[pk] = add3(fr.p[pk], mul3(sub3(newL, oldL), 0.5));
    fr._pinned[f] = { w: q, weight };
  }
}

/* ---- la postura en el instante t ---- */
/* -- brazos entre dos claves: la mano rodea el cuerpo y el codo gira de una postura a la otra sin saltos -- */
const ARMS = [['hL', 'eL', -1], ['hR', 'eR', 1]], R_HAND = 0.17, R_HEAD = 0.18, R_ELB = 0.15;
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/* giro más corto que lleva la dirección a hasta b, aplicado a v */
function carry(v, a, b) {
  const x = cross(a, b), s = Math.hypot(x[0], x[1], x[2]), c = dot(a, b);
  if (s < 1e-6) return c > 0 ? v : rotOf(v, nrm3(cross(a, Math.abs(a[0]) < 0.8 ? [1, 0, 0] : [0, 1, 0])), Math.PI);
  return rotOf(v, [x[0] / s, x[1] / s, x[2] / s], Math.atan2(s, c));
}
/* empuje suave hacia fuera: en el borde no hace nada, dentro sale casi hasta el borde y por el centro pasa por delante; nunca salta */
function ease2out(v, R, pref) {
  const d = Math.hypot(v[0], v[1], v[2]); if (d >= R || R < 1e-3) return v;
  const q = 1 - d / R, k = d > 1e-5 ? R * (1 - q * q * q) / d : 3;
  return add3(mul3(v, k), mul3(pref, R * q * q));
}
/* lo que cada clave deja libre: entre dos claves no se exige más separación de la que ellas tienen */
function clearance(p) {
  const o = {};
  for (const [hk, ek] of ARMS) {
    const pole = p[ek] || extDefaults(p)[ek], arm = nrm3(sub3(p[hk], p.neck)), w = sub3(pole, p.neck), pp = sub3(w, mul3(arm, dot(w, arm)));
    const el = ik3(p.neck, p[hk], 0.3, 0.3, w)[0];
    o[hk] = { arm, pole: nrm3(pp), body: dist3(p[hk], closestOnSeg(p[hk], p.pel, p.neck)), head: dist3(p[hk], p.head), elb: dist3(el, closestOnSeg(el, p.pel, p.neck)) };
  }
  return o;
}
function handOut(p, hk, sg, c0, c1, e) {
  const lim = (R, q) => Math.min(R, lerp(c0[q], c1[q], e));
  const c = closestOnSeg(p[hk], p.pel, p.neck); let h = add3(c, ease2out(sub3(p[hk], c), lim(R_HAND, 'body'), nrm3([sg * 0.45, 0, 0.89])));
  return add3(p.head, ease2out(sub3(h, p.head), lim(R_HEAD, 'head'), nrm3([sg * 0.55, 0.15, 0.82])));
}
const SEG = new WeakMap(); /* clave -> tramo que empieza en ella (solo en animaciones preparadas) */
/* el tramo entre k0 y k1: separación de cada clave y cuánto gira el codo alrededor del brazo */
function segment(km, k0, k1, kp) {
  const S = { km, k0, k1, kp, dm: extDefaults(km.p), d0: extDefaults(k0.p), d1: extDefaults(k1.p), dp: extDefaults(kp.p) };
  S.c0 = clearance(k0.p); S.c1 = clearance(k1.p);
  const mid = curve(S, 0.5);
  for (const [hk, , sg] of ARMS) {
    const A = S.c0[hk], B = S.c1[hk]; mid[hk] = handOut(mid, hk, sg, A, B, 0.5);
    const m = nrm3(sub3(mid[hk], mid.neck)), pm = carry(A.pole, A.arm, m), end = carry(pm, m, B.arm);
    S[hk] = { m, pm, turn: Math.atan2(dot(cross(end, B.pole), B.arm), dot(end, B.pole)) };
  }
  return S;
}
function curve(S, e) {
  const { km, k0, k1, kp, dm, d0, d1, dp } = S, p = {};
  for (const j of JN) { const v = cr3(km.p[j], k0.p[j], k1.p[j], kp.p[j], e); if ((j === 'fL' || j === 'fR') && k0.p[j][1] >= 0 && k1.p[j][1] >= 0) v[1] = Math.max(0, v[1]); p[j] = v; }
  for (const j of ['chest', 'kL', 'kR']) if (k0.p[j] || k1.p[j]) p[j] = cr3(km.p[j] || dm[j], k0.p[j] || d0[j], k1.p[j] || d1[j], kp.p[j] || dp[j], e);
  return p;
}
function arms(S, p, e) {
  for (const [hk, ek, sg] of ARMS) {
    const A = S.c0[hk], B = S.c1[hk], T = S[hk]; p[hk] = handOut(p, hk, sg, A, B, e);
    const arm = nrm3(sub3(p[hk], p.neck)); let pole = rotOf(e < 0.5 ? carry(A.pole, A.arm, arm) : carry(T.pm, T.m, arm), arm, T.turn * e);
    const el = ik3(p.neck, p[hk], 0.3, 0.3, pole)[0], v = sub3(el, closestOnSeg(el, p.pel, p.neck)), d = Math.hypot(v[0], v[1], v[2]), R = Math.min(R_ELB, lerp(A.elb, B.elb, e));
    if (d < R) pole = add3(pole, mul3([sg * 0.9, -0.1, -0.4], (R - d) / R));
    p[ek] = add3(lerp3(p.neck, p[hk], 0.5), mul3(pole, 0.32));
  }
}

export function sampleRaw(a, t) {
  const ks = a.keys, n = ks.length;
  const still = (k) => ({ ...k, ry: k.ry || 0, rx: k.rx || 0, rz: k.rz || 0, we: k.we || 0, wo: k.wo || Z3 });
  if (n === 1) return still(ks[0]);
  const i = ks.findIndex((k) => k.t > t); let i0, i1, u;
  if (i === 0) return still(ks[0]);
  if (i === -1) { i0 = n - 1; if (!a.loop) return still(ks[i0]); i1 = 0; const span = a.dur - ks[i0].t + ks[0].t; u = span > 1e-4 ? (t - ks[i0].t) / span : 0; }
  else { i0 = i - 1; i1 = i; u = (t - ks[i0].t) / Math.max(1e-4, ks[i1].t - ks[i0].t); }
  const k0 = ks[i0], k1 = ks[i1], e = (EASE[k0.ease] || EASE.inout)(clamp(u, 0, 1));
  if (e <= 0) return still(k0);
  if (e >= 1) return still(k1);
  const fixed = (PINS.get(a) || {}).sig === null; let S = fixed ? SEG.get(k0) : null;
  if (!S) {
    const closed = a.loop && n >= 3 && Math.abs(ks[n - 1].t - a.dur) < 1e-3 && ks[0].t < 1e-3;
    S = segment(ks[i0 > 0 ? i0 - 1 : a.loop && n >= 3 ? (closed ? n - 2 : n - 1) : i0], k0, k1, ks[i1 < n - 1 ? i1 + 1 : a.loop && n >= 3 ? (closed ? 1 : 0) : i1]);
    if (fixed) SEG.set(k0, S);
  }
  const { km, kp } = S, p = curve(S, e), two = k0.b2 || k1.b2 ? { b2: slerp3(leftBlade(k0), leftBlade(k1), e) } : null, num = (q) => lerp(k0[q] || 0, k1[q] || 0, e); arms(S, p, e);
  return { p, blade: slerp3(k0.blade, k1.blade, e), root: cr3Mono(km.root, k0.root, k1.root, kp.root, e), ry: num('ry'), rx: num('rx'), rz: num('rz'), we: num('we'), wo: cr3(km.wo || Z3, k0.wo || Z3, k1.wo || Z3, kp.wo || Z3, e), ...two };
}
/* arma de la mano izquierda (dos espadas, puños y hoces): `b2` si la animación la mueve aparte; si no, el reflejo de la derecha */
export const leftBlade = (k) => k.b2 || [-k.blade[0], k.blade[1], k.blade[2]];
/* moving: el cuerpo lo lleva la carrera, así que los pies no se clavan (mandan sus piernas). Sin física. */
export function sampleBase(a, t, moving) {
  const s = applyBody(sampleRaw(a, t));
  s.p = { ...s.p }; /* en una clave exacta es la suya: no se toca */
  if (!moving) applyFootPin(a, t, s);
  return s;
}

/* ================= FÍSICA estilo Cascadeur (a.phys) =================
   Tus claves mandan: la física solo añade lo que hace el peso entre ellas. Un muelle amortiguado por parte del cuerpo recibe la ACELERACIÓN de la animación
   (al arrancar se queda atrás, al frenar se pasa y vuelve; a velocidad constante no hace nada, así que el golpe llega a su hora).
   - el avance del cuerpo (`root`) y los pies apoyados no cambian; empieza y acaba en la postura dibujada (en los ciclos, sin costura)
   - tronco, cuello y brazos conservan su largo; cada parte tiene un tope
   - en el aire, el centro de masas sigue una parábola entre el despegue y la caída, y el giro se acerca a un ritmo constante (solo un 30 %: el golpe tiene que llegar a su hora)
   Se calcula entera de una vez (120 posturas por segundo) y luego solo se lee. */
export const PHYS_DEF = { on: true, force: 1, body: 0.55, arm: 0.55, bounce: 0.45, balance: 0.4, gravity: 9.8 };
export const PHYS_PRE = {
  light: { body: 0.4, arm: 0.35, bounce: 0.35, balance: 0.3, gravity: 9.8 }, normal: { body: 0.55, arm: 0.55, bounce: 0.45, balance: 0.4, gravity: 9.8 }, heavy: { body: 0.9, arm: 0.9, bounce: 0.6, balance: 0.6, gravity: 12 },
};
export const physFor = (w) => ({ ...PHYS_DEF, ...PHYS_PRE[/^(maza|odachi)$/.test(w) ? 'heavy' : /^(kama|nito|tekko|kudaki|ofuda|shuriken|kusarigama)$/.test(w) ? 'light' : 'normal'] });
const COM_W = [0.08, 0.08, 0.22, 0.20, 0.03, 0.02, 0.03, 0.02, 0.10, 0.06, 0.10, 0.06];
export function centerOfMass(J) { const c = [0, 0, 0]; for (let i = 0; i < 12; i++) for (let k = 0; k < 3; k++) c[k] += J[i][k] * COM_W[i]; return c; }
const soft = (v, L) => { const l = Math.hypot(v[0], v[1], v[2]); return l < 1e-6 ? v : mul3(v, L * Math.tanh(l / L) / l); };
const smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
/* muelle empujado por la aceleración de P (lista de puntos); pasos exactos aunque la velocidad cambie de golpe */
function springOff(P, ts, w, z, loop, fall) { /* fall: velocidad de caída libre del cuerpo entero; en el aire todo cae a la vez y nada se queda atrás */
  const n = P.length, o = Array.from({ length: n }, () => [0, 0, 0]), x = [0, 0, 0], v = [0, 0, 0];
  for (let r = loop ? 0 : 1; r < 2; r++) for (let i = 1; i < n; i++) {
    const a = P[i - 1], b = P[i], c = i < n - 1 ? P[i + 1] : loop ? add3(b, sub3(P[1], P[0])) : b, dt = ts[i] - ts[i - 1], d2 = i < n - 1 ? ts[i + 1] - ts[i] : ts[1] - ts[0];
    for (let k = 0; k < 3; k++) {
      v[k] -= (c[k] - b[k]) / d2 - (b[k] - a[k]) / dt - (fall ? fall[i][k] : 0); /* cambio de velocidad de la animación */
      for (let s = 0; s < 2; s++) { v[k] += (-w * w * x[k] - 2 * z * w * v[k]) * dt / 2; x[k] += v[k] * dt / 2; }
    }
    o[i] = x.slice();
  }
  if (loop) o[0] = o[n - 1].slice();
  return o;
}
/* codos y rodillas escritos siempre igual (punto medio + 0,32 en perpendicular), para poder restar y sumar posturas */
const LIMB = [['eL', 'neck', 'hL'], ['eR', 'neck', 'hR'], ['kL', 'pel', 'fL'], ['kR', 'pel', 'fR']];
function canon(p0) {
  const x = extDefaults(p0), p = { ...p0, chest: p0.chest || x.chest };
  for (const [e, a0, a1] of LIMB) { const u = nrm3(sub3(p[a1], p[a0])), v = sub3(p0[e] || x[e], p[a0]); p[e] = add3(lerp3(p[a0], p[a1], 0.5), mul3(nrm3(sub3(v, mul3(u, dot(v, u)))), 0.32)); }
  return p;
}
export function physFrames(a, moving) {
  const g = { ...PHYS_DEF, ...a.phys }, n0 = clamp(Math.round(a.dur * 120), 12, 960), F = [], T = [];
  /* instantes: 120 por segundo más el de cada clave (ahí cambia la velocidad de golpe) */
  const ts = [...Array(n0 + 1).keys()].map((i) => i * a.dur / n0); for (const k of a.keys) if (k.t > 0 && k.t < a.dur) { const i = Math.round(k.t / a.dur * n0); if (i > 0 && i < n0) ts[i] = k.t; }
  ts.sort((x, y) => x - y); const N = n0;
  for (let i = 0; i <= N; i++) { const f = sampleBase(a, ts[i], moving); F.push(f); T.push(finishPose(f.p).map((l) => toW(f, l))); }
  const F0 = F.map((f) => ({ p: canon(f.p), blade: f.blade, ry: f.ry, rx: f.rx, rz: f.rz })); /* sin física */
  const com = T.map(centerOfMass), floor = (i, j) => T[i][j][1] <= 0.05, air = T.map(() => [0, 0, 0]);
  /* 1) vuelo: parábola y giro constante */
  if (g.gravity > 0.1) for (let i = 0; i <= N; i++) {
    if (floor(i, 9) || floor(i, 11)) continue;
    const s = Math.max(0, i - 1); let e = i; while (e < N && !floor(e, 9) && !floor(e, 11)) e++;
    const tt = ts[e] - ts[s];
    if (tt > 0.08 && s < i && e > i) for (let k = s + 1; k < e; k++) {
      const u = (ts[k] - ts[s]) / tt, q = lerp3(com[s], com[e], u); q[1] += 0.5 * g.gravity * tt * tt * u * (1 - u);
      air[k] = mul3(sub3(q, com[k]), g.force);
      const f = F[k], w = 0.3 * g.force, r = (n) => lerp(f[n] || 0, lerp(F[s][n] || 0, F[e][n] || 0, u), w), rx = r('rx'), rz = r('rz');
      if (f.rx || f.rz || rx || rz) for (const j in f.p) f.p[j] = bodyRot(bodyInv(f.p[j], f.rx || 0, f.rz || 0), rx, rz);
      f.blade = bodyRotD(bodyInvD(f.blade, f.rx || 0, f.rz || 0), rx, rz); f.ry = r('ry'); f.rx = rx; f.rz = rz;
    }
    i = e;
  }
  const W = F.map((f) => { const d = extDefaults(f.p), o = {}; for (const j of JN) o[j] = toW(f, f.p[j]); for (const j of JX) o[j] = toW(f, f.p[j] || d[j]); o.blade = dirToW(f, f.blade); return o; });
  /* 2) muelles */
  const fly = T.map((_, i) => (floor(i, 9) || floor(i, 11) ? 0 : 1)), cg = com.map((c, i) => add3(c, air[i])), fall = cg.map((c, i) => (fly[i] && i > 0 && i < N ? sub3(mul3(sub3(cg[i + 1], c), 1 / (ts[i + 1] - ts[i])), mul3(sub3(c, cg[i - 1]), 1 / (ts[i] - ts[i - 1]))) : [0, 0, 0]));
  const z = clamp(1.05 - 0.75 * g.bounce, 0.25, 1), col = (j) => W.map((q, i) => add3(q[j], air[i]));
  const oB = springOff(col('pel'), ts, 24 - 10 * g.body, z, a.loop, fall), oN = springOff(col('neck'), ts, 21 - 9 * g.body, z * 0.95, a.loop, fall), oH = springOff(col('head'), ts, 18 - 7 * g.body, z * 0.9, a.loop, fall);
  const oL = springOff(col('neck'), ts, 15 - 5 * g.arm, z * 0.85, a.loop, fall), oW = springOff(W.map((q) => q.blade), ts, 32 - 16 * g.arm, z, a.loop);
  /* 3) cuerpo entero */
  const bal = W.map((q, i) => {
    const l = floor(i, 9), r = floor(i, 11); if (!l && !r) return [0, 0, 0];
    const A = [T[i][9][0], 0, T[i][9][2]], B = [T[i][11][0], 0, T[i][11][2]], c = [com[i][0], 0, com[i][2]], s = l && r ? closestOnSeg(c, A, B) : l ? A : B, d = sub3(s, c), n = Math.hypot(d[0], d[2]);
    return n > 0.08 ? soft(mul3(d, g.balance * 0.6 * (n - 0.08) / n), 0.08) : [0, 0, 0];
  });
  const R = 7, balS = bal.map((_, i) => { const o = [0, 0, 0]; for (let k = -R; k <= R; k++) { let q = i + k; q = a.loop ? (q + N) % N : clamp(q, 0, N); for (let c = 0; c < 3; c++) o[c] += bal[q][c] / (2 * R + 1); } return o; });
  return { ts, N, com: [], frames: F.map((f, i) => {
    const t = ts[i], q = W[i], w = g.force * (a.loop ? 1 : smooth(t / 0.07) * smooth((a.dur - t) / 0.1)), A = air[i], n = {};
    const gl = 1 - smooth((T[i][9][1] - 0.03) / 0.1), gr = 1 - smooth((T[i][11][1] - 0.03) / 0.1), on = Math.max(gl, gr);
    const b = soft(add3(mul3(oB[i], g.body), balS[i]), 0.09); b[1] = -Math.min(0.07, Math.abs(b[1]) * 0.6 + Math.hypot(b[0], b[2]) * 0.25) * on + b[1] * (1 - on);
    const mv = (j, o) => add3(add3(q[j], A), mul3(o, w));
    n.pel = mv('pel', b);
    for (const [j, k] of [['fL', gl], ['fR', gr]]) { n[j] = add3(q[j], add3(mul3(A, 1 - k), mul3(b, w * (1 - k)))); }
    /* con un pie apoyado, la cadera baja lo justo para que la pierna llegue sin estirarse más que en la animación */
    for (const [j, k, ji] of [['fL', gl, 9], ['fR', gr, 11]]) { const L0 = Math.min(0.935, dist3(T[i][ji], T[i][3]) + 0.004), h = Math.hypot(n.pel[0] - n[j][0], n.pel[2] - n[j][2]), top = n[j][1] + Math.sqrt(Math.max(0, Math.max(L0, 0.9) ** 2 - h * h)); if (k > 0 && n.pel[1] > top) n.pel[1] -= (n.pel[1] - top) * k; }
    const tor = add3(b, soft(mul3(oN[i], g.body * 1.1), 0.11)); tor[1] = b[1] + (tor[1] - b[1]) * 0.4;
    const fix = (from, to, len) => add3(from, mul3(nrm3(sub3(to, from)), len));
    n.neck = fix(n.pel, mv('neck', tor), dist3(q.pel, q.neck));
    n.head = fix(n.neck, add3(add3(q.head, sub3(n.neck, q.neck)), mul3(soft(mul3(oH[i], g.body * 0.6), 0.05), w)), dist3(q.neck, q.head));
    const dn = sub3(n.neck, q.neck), dp = sub3(n.pel, q.pel);
    n.chest = add3(q.chest, add3(lerp3(dn, dp, 0.42), mul3(soft(mul3(oN[i], g.body * 0.5), 0.03), -w)));
    /* arma: la mano va con el cuerpo y la hoja pesa; a dos manos, la izquierda sigue agarrada al mango */
    n.blade = nrm3(add3(q.blade, mul3(soft(mul3(oW[i], g.arm * 0.8), 0.4), w)));
    n.hR = add3(q.hR, add3(dn, mul3(soft(mul3(oW[i], g.arm * 0.1), 0.05), w)));
    const gap = sub3(q.hL, q.hR), two = 1 - smooth((Math.hypot(gap[0], gap[1], gap[2]) - 0.3) / 0.15);
    const free = add3(q.hL, add3(dn, mul3(soft(mul3(oL[i], 0.5 + g.arm), 0.16), w)));
    n.hL = two > 0 ? lerp3(free, add3(n.hR, carry(gap, nrm3(q.blade), n.blade)), two) : free;
    const fr = { ...f, p: {} }; for (const j of ['pel', 'chest', 'neck', 'head', 'hL', 'hR', 'fL', 'fR']) fr.p[j] = toL(fr, n[j]);
    fr.blade = nrm3(toL(fr, n.blade, true)); for (const j of ['fL', 'fR']) fr.p[j][1] = Math.max(0, fr.p[j][1]);
    const c = clearance(f.p); for (const [hk, , sg] of ARMS) { fr.p[hk] = handOut(fr.p, hk, sg, c[hk], c[hk], 0); const d = sub3(fr.p[hk], fr.p.neck), l = Math.hypot(d[0], d[1], d[2]); if (l > 0.595) fr.p[hk] = add3(fr.p.neck, mul3(d, 0.595 / l)); }
    /* codos y rodillas: el mismo lado que en la animación, llevado con el miembro */
    const P0 = canon(f.p);
    for (const [e, a0, a1] of LIMB) {
      const u = nrm3(sub3(P0[a1], P0[a0])), pole = mul3(sub3(P0[e], lerp3(P0[a0], P0[a1], 0.5)), 1 / 0.32);
      fr.p[e] = add3(lerp3(fr.p[a0], fr.p[a1], 0.5), mul3(carry(pole, u, nrm3(sub3(fr.p[a1], fr.p[a0]))), 0.32));
    }
    if (on < 1) { /* en el aire, nada de esto puede mover el centro de masas: solo la parábola */
      const v = mul3(sub3(cg[i], centerOfMass(finishPose(fr.p).map((l) => toW(fr, l)))), 1 - on), m = toL(fr, v, true);
      for (const j in fr.p) { const k = j === 'fL' || j === 'kL' ? 1 - gl : j === 'fR' || j === 'kR' ? 1 - gr : 1; fr.p[j] = add3(fr.p[j], mul3(m, k)); }
    }
    const o = F0[i], d = { p: {}, blade: sub3(fr.blade, o.blade) }; for (const j in fr.p) d.p[j] = sub3(fr.p[j], o.p[j]); for (const k of ['ry', 'rx', 'rz']) d[k] = (fr[k] || 0) - (o[k] || 0);
    fr.d = d; return fr;
  }) };
}
const PHY = new WeakMap();
/* mientras se arrastra un punto en el editor, la física se rehace como mucho cada HOLD.ms (0 = siempre): la postura sigue al dedo exacta y solo lo que añade la física llega un instante después */
export const HOLD = { ms: 0 };
export function getPhys(a, moving) {
  const k = moving ? 'm' : 's', fixed = (PINS.get(a) || {}).sig === null; let c = PHY.get(a); if (!c) PHY.set(a, (c = {}));
  if (fixed && c[k]) return c[k];
  if (HOLD.ms && c[k] && performance.now() - c['t' + k] < HOLD.ms) return c[k];
  const sig = fixed ? 1 : JSON.stringify([a.dur, a.loop, a.phys, a.keys]); if (c[k] && c['q' + k] === sig) return c[k];
  c['q' + k] = sig; const P = physFrames(a, moving); c['t' + k] = performance.now(); P.com = P.frames.map((f) => centerOfMass(finishPose(f.p).map((l) => toW(f, l)))); return (c[k] = P);
}
export const hasPhys = (a) => !!(a.phys && a.phys.on);
export function samplePhys(a, t, moving) {
  const P = getPhys(a, moving), T = P.ts; let i = clamp(Math.floor(t / a.dur * P.N), 0, P.N - 1); while (i > 0 && T[i] > t) i--; while (i < P.N - 1 && T[i + 1] <= t) i++; const e = clamp((t - T[i]) / Math.max(1e-6, T[i + 1] - T[i]), 0, 1), A = P.frames[i], B = P.frames[i + 1], f = sampleBase(a, t, moving), x = canon(f.p), p = {};
  for (const j in A.d.p) p[j] = add3(x[j], lerp3(A.d.p[j], B.d.p[j], e)); /* la animación, exacta, más lo que añade la física */
  const n = (k) => f[k] + lerp(A.d[k], B.d[k], e);
  return { ...f, p, blade: nrm3(add3(f.blade, lerp3(A.d.blade, B.d.blade, e))), ry: n('ry'), rx: n('rx'), rz: n('rz') };
}
/* lo que se ve: la misma llamada en el juego y en el editor */
export function sample(a, t, moving) { return hasPhys(a) ? samplePhys(a, t, moving) : sampleBase(a, t, moving); }
/* estela de la hoja (r2-5): las posturas que hacen falta entre t0 y t1 para que de un punto al siguiente la hoja no gire más de TRAIL.deg ni la punta avance más de TRAIL.m.
   Parte por la mitad solo donde hace falta. Lo usan el juego y el editor; no tiene que ver con las zonas de daño. Devuelve [{ t, fr }] sin t0 y con t1 */
export const TRAIL = { deg: 4.8, m: 0.16, depth: 6, brush: 40 }; /* brush: grados de giro por cada tramo del dibujo del pincel (más = trazos más largos) */
/* cuánto avanza el dibujo del pincel al girar la hoja de u a v (direcciones) */
export const trailU = (u, v) => Math.acos(clamp(u[0] * v[0] + u[1] * v[1] + u[2] * v[2], -1, 1)) / D2R / TRAIL.brush;
const TR_COS = Math.cos(TRAIL.deg * D2R);
export function trailFrames(a, t0, t1, moving, of = sample, left = false) {
  const at = (t) => { const fr = of(a, t, moving), b = dirToW(fr, left ? leftBlade(fr) : fr.blade), h = left ? toW(fr, fr.p.hL) : add3(toW(fr, fr.p.hR), fr.wo ? dirToW(fr, fr.wo) : Z3); return { t, fr, b, h: add3(h, mul3(b, 1 + (fr.we || 0))) }; };
  const out = [], cut = (u, v, n) => { if (n < TRAIL.depth && (n < 1 || u.b[0] * v.b[0] + u.b[1] * v.b[1] + u.b[2] * v.b[2] < TR_COS || dist3(u.h, v.h) > TRAIL.m)) { const m = at((u.t + v.t) / 2); cut(u, m, n + 1); cut(m, v, n + 1); } else out.push(v); };
  if (t1 > t0) cut(at(t0), at(t1), 0); else out.push(at(t1)); return out;
}

/* cuánto manda el ataque sobre cada parte del cuerpo cuando corres; in/out = entrada y salida (s); move = cuánto sigues avanzando */
export const LAYER = { arms: 1, head: 0.8, chest: 0.7, pel: 0.35, legs: 0.1, in: 0.08, out: 0.18, move: 0.5 };
/* un solo mando para la mezcla: 0 = solo los brazos, 0,1 = lo de serie, 1 = el cuerpo entero */
export function layerAt(m) { const f = (o, d) => +(m < 0.1 ? o + (d - o) * m * 10 : d + (1 - d) * (m - 0.1) / 0.9).toFixed(3); return { legs: f(0, 0.1), pel: f(0, 0.35), chest: f(0.4, 0.7), head: f(0.5, 0.8) }; }
/* cuándo acaba el ataque de verdad: `layer.free`, o más tarde si queda algún golpe o efecto por salir. Lo que sobre de animación es solo postura */
export function freeAt(a) { const f = a.layer && a.layer.free; return f ? Math.min(a.dur, Math.max(f, ...(a.hits || []).map((h) => h.e), ...(Array.isArray(a.fx) ? a.fx : []).map((e) => e.t + (e.type === 'trail' ? e.dur || 0.1 : 0)))) : a.dur; }
/* ataque sobre la carrera: base y atk = { p, ext, blade }; w = cuánto ha entrado el ataque; k = cuánto corres (0 quieto, 1 corriendo) */
export function mix(base, atk, L, w, k) {
  const f = (m) => w * (1 + (m - 1) * k), W = { arms: f(L.arms), head: f(L.head), chest: f(L.chest), pel: f(L.pel), legs: f(L.legs) }, l3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const of = { head: W.head, neck: W.head, pel: W.pel, hL: W.arms, hR: W.arms, fL: W.legs, fR: W.legs }, p = {}; for (const j in of) p[j] = l3(base.p[j], atk.p[j], of[j]);
  const b = l3(base.blade, atk.blade, W.arms), n = Math.hypot(b[0], b[1], b[2]) || 1; let ext = null;
  if (atk.ext) { const d = extDefaults(p); ext = {}; for (const j in atk.ext) ext[j] = l3((base.ext && base.ext[j]) || d[j], atk.ext[j], j === 'chest' ? W.chest : j[0] === 'e' ? W.arms : W.legs); }
  return { ...W, p, ext, blade: [b[0] / n, b[1] / n, b[2] / n], ...(atk.b2 ? { b2: slerp3(leftBlade(base), atk.b2, Math.min(1, W.arms)) } : null) };
}

/* pasitos cuando el golpe te lleva más deprisa de lo que corres (slide, m/s; lx/lz = hacia dónde, en el cuerpo): así los pies no patinan */
export function steps(st, slide, lx, lz, dt) {
  st.slidePh = (st.slidePh || 0) + Math.min(slide, 8) * dt * 3.2; const q = st.slidePh, a = 0.16, h = 0.08, c = Math.PI;
  return { w: Math.max(0, Math.min(1, (slide - 1.2) / 2.5)), fL: [-0.13 + Math.sin(q) * a * lx, Math.max(0, Math.cos(q)) * h, Math.sin(q) * a * lz], fR: [0.13 + Math.sin(q + c) * a * lx, Math.max(0, Math.cos(q + c)) * h, Math.sin(q + c) * a * lz] };
}

if (typeof window !== 'undefined') window.SRKF = { leftBlade, freeAt, TRAIL, trailU, trailFrames, HOLD, LAYER, layerAt, mix, steps, JN, JX, EASE, extDefaults, rotOf, bodyRot, bodyInv, bodyRotD, bodyInvD, applyBody, toW, dirToW, toL, ik3, finishPose, slerp3, cr3, cr3Mono, closestOnSeg, avoidBodyCollisions, pinModeOf, getFootPins, applyFootPin, prep, sampleRaw, sampleBase, sample, PHYS_DEF, PHYS_PRE, physFor, hasPhys, getPhys, samplePhys, centerOfMass };
