/* Stick Rōnin 3D — Foot IK, pelvis compensada, manos en el borde y aterrizaje reactivo del protagonista (SRPIK).
 * Lógica pura (sin globales del juego): index.html le pasa el muestreo del suelo y las conversiones local<->mundo.
 * Espacio local de P: x derecha, y arriba (0 = P.y), z delante. Huesos fijos: pierna 0,47+0,47, brazo 0,3+0,3.
 * Spec y plan: 02-DOCS/wiki/sdd/specs/ronin-foot-ik.md, 02-DOCS/wiki/sdd/plans/ronin-foot-ik.md */
import { solveTwoBoneIK } from './procedural-locomotion.js';

export const LEG = 0.47, ARM = 0.3;
const MAX_REACH = 0.45, PEL_CAP = 0.32, PEL_UP = 0.25, PEL_LOW = 0.5, PEL_K = 600, PEL_STEP = 0.035, STEP_MIN = 0.03; /* salto de P.y por frame que cuenta como escalón */
const PLANT_Y = 0.04, RELEASE_Y = 0.06, RELEASE_D = 0.22, LIFT_T = 0.16, LIFT_H = 0.07, PLANT_FAST = 4;
const LAND_K = 260, LAND_Z = 0.6, LAND_V = 14.5, LAND_CAP = 0.3, LAND_V0 = 5, LAND_VR = 8.8;
const ELBOW_L = [-0.7, -0.3, -0.6], ELBOW_R = [0.7, -0.3, -0.6], REACH = 2 * ARM - 0.02, HAND_STEP = 0.15, BOW_MAX = 0.8, LEAN_STEP = 0.1;

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

export function createState() {
  return { pelOff: 0, pelVel: 0, baseY: null, w: 0, plantL: null, plantR: null, liftL: 0, liftR: 0, landOff: 0, landVel: 0 };
}

/* altura del suelo bajo un pie, relativa a P.y; null si queda fuera de alcance (borde, aire) */
function footGround(ctx, f) {
  const w = ctx.toWorld(f), top = ctx.baseY + MAX_REACH + 0.05;
  const g = ctx.ground(w[0], top, w[2]) - ctx.baseY;
  return Math.abs(g) > MAX_REACH ? null : g;
}

/* un pie: altura del suelo, clavado en el mundo y pasito al soltarse */
function onePlant(st, side, anim, g, ctx, can) {
  /* ctx.stance: con animación se sabe qué pie apoya de verdad (al andar, el que pasa rozando el suelo no se clava) */
  const con = ctx.stance ? ctx.stance[side] : anim[1] < PLANT_Y;
  const pk = side ? 'plantR' : 'plantL', lk = side ? 'liftR' : 'liftL';
  let f = [anim[0], anim[1] + (g ?? 0) * st.w, anim[2]];
  st[lk] = Math.max(0, st[lk] - ctx.dt);
  if (st[lk] > 0) { f[1] += Math.sin(Math.PI * (1 - st[lk] / LIFT_T)) * LIFT_H * st.w * (ctx.legW ?? 1); st[pk] = null; return { f, snap: false }; }
  const stance = can && g != null && con;
  if (!stance) { if (st[pk] && (ctx.stance || anim[1] > RELEASE_Y)) st[pk] = null; if (!can || g == null) st[pk] = null; return { f, snap: false }; }
  f[1] = g * st.w; /* apoyado: en el suelo, sin la holgura de la animación */
  if (!st[pk]) { st['g' + pk] = 0; st[pk] = ctx.toWorld(f); return { f, snap: true }; }
  const l = ctx.toLocal(st[pk]);
  if (Math.hypot(l[0] - f[0], l[2] - f[2]) > RELEASE_D || Math.abs(l[1] - f[1]) > 0.5) { st[pk] = null; st[lk] = LIFT_T; return { f, snap: false }; }
  /* corriendo rápido el ciclo ya cuadra con el avance: solo se fija la altura */
  /* en curva no cuadra: el cuerpo gira y arrastraría el pie. grip (0..1) = cuánto se agarra al sitio donde pisó */
  if ((ctx.speed || 0) > PLANT_FAST) { const q = st['g' + pk] = Math.max(st['g' + pk] || 0, clamp(ctx.grip || 0, 0, 1)); /* dura toda la pisada: soltarlo a medias haría saltar el pie */ if (q) f = [f[0] + (l[0] - f[0]) * q, f[1], f[2] + (l[2] - f[2]) * q]; st[pk] = ctx.toWorld(f); return { f, snap: true }; } /* altura del suelo bajo el pie animado, sin muelle */
  return { f: l, snap: true };
}

/* Foot IK + pelvis. pose: {pel,fL,fR,...} local. Devuelve pies, altura de pelvis, rodillas y qué pies van clavados. */
export function feet(st, pose, ctx) {
  const dt = ctx.dt, on = !!ctx.onGround;
  st.w = on ? Math.min(1, st.w + dt / 0.12) : Math.max(0, st.w - dt / 0.12);
  /* P.y cambió de golpe (escalón): se conserva la pelvis en el mundo y vuelve con el muelle */
  if (st.baseY != null && on) { const dy = ctx.baseY - st.baseY; if (Math.abs(dy) > STEP_MIN && Math.abs(dy) < 0.6) st.pelOff = clamp(st.pelOff - dy, -PEL_LOW, PEL_UP); }
  st.baseY = ctx.baseY;
  const w = st.w, can = on && (ctx.legW ?? 1) > 0.5;
  const gL = w > 0.001 ? footGround(ctx, pose.fL) : null, gR = w > 0.001 ? footGround(ctx, pose.fR) : null;
  const L = onePlant(st, 0, pose.fL, gL, ctx, can), R = onePlant(st, 1, pose.fR, gR, ctx, can);
  if (w <= 0.001) { st.plantL = st.plantR = null; }
  /* pelvis: baja hacia el pie más bajo (nunca sube el objetivo), muelle crítico con tope de paso */
  const tgt = clamp(Math.min(gL ?? 0, gR ?? 0, 0), -PEL_CAP, 0) * w; st.pelTgt = tgt;
  const c = 2 * Math.sqrt(PEL_K), prev = st.pelOff;
  st.pelVel += ((tgt - st.pelOff) * PEL_K - st.pelVel * c) * dt;
  let nx = st.pelOff + st.pelVel * dt;
  nx = clamp(nx, prev - PEL_STEP, prev + PEL_STEP);
  st.pelVel = (nx - prev) / dt; st.pelOff = clamp(nx, -PEL_LOW, PEL_UP); /* el tope de 0,32 limita el objetivo; esto solo es la transición de un escalón */
  const pelY = pose.pel[1] + st.pelOff, pel = [pose.pel[0], pelY, pose.pel[2]];
  /* rodillas: hacia delante, girando con el pie; si la pose trae rodilla (ext), su dirección manda */
  const knee = (f, hint) => {
    const pole = hint ? [hint[0] - pel[0], hint[1] - pel[1], hint[2] - pel[2]] : [(f[0] - pel[0]) * 0.3, 0, 1];
    return solveTwoBoneIK(pel, f, LEG, LEG, pole);
  };
  return { fL: L.f, fR: R.f, pelOff: st.pelOff, pelY, kL: knee(L.f, ctx.kL), kR: knee(R.f, ctx.kR), snapL: L.snap, snapR: R.snap };
}

/* aterrizaje: impactVy (m/s hacia abajo) da un golpe al muelle; devuelve cuánto baja la pelvis (≥ 0) */
export function land(st, dt, impactVy) {
  if (impactVy > 0) { const s = clamp((impactVy - LAND_V0) / LAND_VR, 0, 1); if (s > 0) st.landVel -= LAND_V * s; }
  const c = 2 * LAND_Z * Math.sqrt(LAND_K);
  st.landVel += ((0 - st.landOff) * LAND_K - st.landVel * c) * dt;
  st.landOff += st.landVel * dt;
  if (st.landOff < -LAND_CAP) { st.landOff = -LAND_CAP; st.landVel = Math.max(0, st.landVel); }
  if (st.landOff > 0) { st.landOff = 0; st.landVel = 0; }
  return st.landOff < 0 ? -st.landOff : 0;
}

/* punto del borde superior por el que se entra a la caja (mundo) */
export function edgeOf(box, dir, px, pz) {
  const [dx, dz] = dir;
  if (dx !== 0) return [dx > 0 ? box.x0 : box.x1, box.y1, clamp(pz, box.z0 + 0.05, box.z1 - 0.05)];
  return [clamp(px, box.x0 + 0.05, box.x1 - 0.05), box.y1, dz > 0 ? box.z0 : box.z1];
}

/* manos al borde durante el parkour. V: {kind,t,dur,edge}. ctx: {toLocal, curL, curR (mano dibujada el frame anterior, local)}.
 * st (opcional, IKState): guarda el desfase de cada mano respecto al borde; se reduce como mucho HAND_STEP por frame,
 * así la mano llega al borde sin saltos y después queda clavada en el mundo. Devuelve manos, codos y si van clavadas, o null. */
export function hands(V, pose, ctx, st) {
  st = st || {};
  /* el tronco se inclina hacia el borde si el brazo no llega (lean), y vuelve a su sitio sin saltos */
  const leanTo = (tg) => { const c = st.lean || [0, 0, 0], dx = tg[0] - c[0], dy = tg[1] - c[1], dz = tg[2] - c[2], dl = Math.hypot(dx, dy, dz), k = dl > LEAN_STEP ? LEAN_STEP / dl : 1; st.lean = [c[0] + dx * k, c[1] + dy * k, c[2] + dz * k]; return st.lean; };
  const idle = () => { st.hoL = st.hoR = null; const l = leanTo([0, 0, 0]); return Math.hypot(l[0], l[1], l[2]) > 1e-4 ? { lean: l } : (st.lean = null, null); };
  if (!V || !V.edge || V.kind === 'step') return idle();
  const u = V.D ? V.cu : V.t / V.dur, end = V.kind === 'climb' ? 0.9 : 0.65;
  if (u >= end) return idle();
  const e = ctx.toLocal(V.edge), sh0 = pose.neck;
  /* al trepar, cuando el borde baja de la cadera ya no hace falta agarrarse: el tronco se endereza y las manos se sueltan (antes acababa doblado cabeza abajo, 24 dic 2026) */
  const hold = V.kind === 'climb' ? clamp((e[1] - 0.5) / 0.45, 0, 1) : 1;
  if (hold <= 0) return idle();
  { /* doblar el tronco desde la pelvis (largo fijo) lo justo para que el brazo llegue al borde */
    const t = [e[0] + (V.kind === 'climb' ? 0 : -0.18), e[1] + 0.02, e[2]], p = pose.pel || [sh0[0], sh0[1] - 0.5, sh0[2]];
    const ux = sh0[0] - p[0], uy = sh0[1] - p[1], uz = sh0[2] - p[2], L = Math.hypot(ux, uy, uz) || 1e-6;
    const tx = t[0] - p[0], ty = t[1] - p[1], tz = t[2] - p[2], tl = Math.hypot(tx, ty, tz) || 1e-6;
    let off = [0, 0, 0];
    for (let a = 0; a <= BOW_MAX + 1e-9; a += 0.05) {
      let dx = ux / L * (1 - a) + tx / tl * a, dy = uy / L * (1 - a) + ty / tl * a, dz = uz / L * (1 - a) + tz / tl * a; const dl = Math.hypot(dx, dy, dz) || 1e-6;
      const n = [p[0] + dx / dl * L, p[1] + dy / dl * L, p[2] + dz / dl * L]; off = [n[0] - sh0[0], n[1] - sh0[1], n[2] - sh0[2]];
      if (Math.hypot(t[0] - n[0], t[1] - n[1], t[2] - n[2]) <= REACH - 0.02) break;
    }
    leanTo(off.map((v) => v * hold));
  }
  const sh = [sh0[0] + st.lean[0], sh0[1] + st.lean[1], sh0[2] + st.lean[2]];
  const pin = (off, cur, key, pole) => {
    let t = [e[0] + off, e[1] + 0.02, e[2]];
    const dx = t[0] - sh[0], dy = t[1] - sh[1], dz = t[2] - sh[2], d = Math.hypot(dx, dy, dz);
    /* fuera de alcance (el cuerpo ya pasó por encima): la mano se suelta y vuelve a la animación con el muelle */
    if (d > REACH + 0.03) { st[key] = null; return { h: null, released: true }; }
    if (d > REACH) { const k = REACH / d; t = [sh[0] + dx * k, sh[1] + dy * k, sh[2] + dz * k]; }
    let o = st[key];
    if (!o) o = cur ? [cur[0] - t[0], cur[1] - t[1], cur[2] - t[2]] : [0, 0, 0];
    const ol = Math.hypot(o[0], o[1], o[2]);
    if (ol > HAND_STEP) { const k = (ol - HAND_STEP) / ol; o = [o[0] * k, o[1] * k, o[2] * k]; } else o = [0, 0, 0];
    st[key] = o;
    let h = [t[0] + o[0], t[1] + o[1], t[2] + o[2]];
    { const hx = h[0] - sh[0], hy = h[1] - sh[1], hz = h[2] - sh[2], hd = Math.hypot(hx, hy, hz); if (hd > REACH) { const k = REACH / hd; h = [sh[0] + hx * k, sh[1] + hy * k, sh[2] + hz * k]; } }
    return { h, e: solveTwoBoneIK(sh, h, ARM, ARM, pole), pinned: ol <= HAND_STEP };
  };
  const out = { snapL: true, snapR: false, lean: st.lean };
  const l = pin(V.kind === 'climb' ? -0.2 : -0.18, ctx.curL || pose.hL, 'hoL', ELBOW_L);
  if (l.h) { out.hL = l.h; out.eL = l.e; out.pinL = l.pinned; } else out.snapL = false;
  if (V.kind === 'climb') { const r = pin(0.2, ctx.curR || pose.hR, 'hoR', ELBOW_R); if (r.h) { out.hR = r.h; out.eR = r.e; out.pinR = r.pinned; out.snapR = true; } } else st.hoR = null;
  return out;
}

if (typeof window !== 'undefined') window.SRPIK = { LEG, ARM, createState, feet, land, edgeOf, hands };
