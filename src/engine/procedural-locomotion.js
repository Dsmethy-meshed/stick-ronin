/**
 * Stick Rōnin 3D — Procedural Enemy Locomotion Engine (SRLoco)
 *
 * Brings organic, zero-foot-sliding chase animation to nearby enemies on CPU:
 *  1. Analytical 3D 2-bone IK (law of cosines, zero iterations, <0.002 ms/limb).
 *  2. World-space Foot Locking + Step Triggering with velocity lead & parabolic arc.
 *  3. Critically damped springs for pelvis bob, forward acceleration lean, cornering bank,
 *     and additive hit-react impulses.
 *  4. Reactive reaching arms when closing in on the player, cleanly yielding to attack/stun states.
 *
 * Pure JS (no Three.js dependency) so it is deterministic and unit-testable in Vitest.
 */

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a, b, t) => a + (b - a) * t;

function angDiff(a, b) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/**
 * Analytical 3D 2-bone IK solver.
 * Given root A, target C, bone lengths l1 & l2, and preferred bend direction poleDir,
 * returns the mid-joint B = [x, y, z] (knee or elbow).
 */
export function solveTwoBoneIK(root, target, l1, l2, poleDir) {
  const dx = target[0] - root[0];
  const dy = target[1] - root[1];
  const dz = target[2] - root[2];
  const rawD = Math.hypot(dx, dy, dz);
  const eps = 1e-4;
  const minD = Math.abs(l1 - l2) + 0.005;
  const maxD = l1 + l2 - 0.005;

  if (rawD < eps) {
    return [root[0] + poleDir[0] * l1, root[1] + poleDir[1] * l1, root[2] + poleDir[2] * l1];
  }

  const d = clamp(rawD, minD, maxD);
  const ux = dx / rawD;
  const uy = dy / rawD;
  const uz = dz / rawD;

  // Law of cosines: distance along root->target axis (a) and perpendicular bend (h)
  const a = clamp((l1 * l1 - l2 * l2 + d * d) / (2 * d), -l1, l1);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));

  // Orthonormalize poleDir against unit axis u
  const pd = poleDir[0] * ux + poleDir[1] * uy + poleDir[2] * uz;
  let px = poleDir[0] - ux * pd;
  let py = poleDir[1] - uy * pd;
  let pz = poleDir[2] - uz * pd;
  let pl = Math.hypot(px, py, pz);
  if (pl < 1e-4) {
    // Fallback perpendicular vector if pole is collinear with limb axis
    if (Math.abs(uy) < 0.9) {
      px = -uz;
      py = 0;
      pz = ux;
    } else {
      px = 0;
      py = -uz;
      pz = uy;
    }
    pl = Math.hypot(px, py, pz) || 1;
  }
  px /= pl;
  py /= pl;
  pz /= pl;

  return [
    root[0] + ux * a + px * h,
    root[1] + uy * a + py * h,
    root[2] + uz * a + pz * h,
  ];
}

// Convert local enemy offset (lx, ly, lz) -> world [x, y, z] matching index.html's toW(e, yaw, l)
function toWorld(e, lx, ly, lz) {
  const c = Math.cos(e.yaw);
  const s = Math.sin(e.yaw);
  const sc = e.s || 1;
  const sx = lx * sc;
  const sy = ly * sc;
  const sz = lz * sc;
  return [e.x - c * sx + s * sz, e.y + sy, e.z + s * sx + c * sz];
}

// Convert world [wx, wy, wz] -> enemy local [lx, ly, lz] (unscaled)
function toLocal(e, wx, wy, wz) {
  const c = Math.cos(e.yaw);
  const s = Math.sin(e.yaw);
  const invS = 1 / (e.s || 1);
  const dx = wx - e.x;
  const dy = wy - e.y;
  const dz = wz - e.z;
  return [
    (-c * dx + s * dz) * invS,
    dy * invS,
    (s * dx + c * dz) * invS,
  ];
}

function stepSpring(val, vel, target, stiffness, damping, dt) {
  const acc = (target - val) * stiffness - vel * damping;
  const nv = vel + acc * dt;
  const nx = val + nv * dt;
  return [nx, nv];
}

function makeFoot(wx, wy, wz) {
  return {
    wx,
    wy,
    wz,
    sx: wx,
    sy: wy,
    sz: wz,
    tx: wx,
    ty: wy,
    tz: wz,
    t: 0,
    dur: 0.22,
    stepping: false,
  };
}

export function createState(e, groundAtFn) {
  const gFn = groundAtFn || ((_x, y, _z) => y);
  const gait = ((e.zid || 0) % 6 + 6) % 6;
  const stanceW = gait === 4 ? 0.2 : 0.15;
  const wL = toWorld(e, -stanceW, 0, 0.08);
  const wR = toWorld(e, stanceW, 0, -0.06);
  wL[1] = gFn(wL[0], e.y + 0.5, wL[2]);
  wR[1] = gFn(wR[0], e.y + 0.5, wR[2]);

  return {
    gait,
    fl: makeFoot(wL[0], wL[1], wL[2]),
    fr: makeFoot(wR[0], wR[1], wR[2]),
    leanF: 0,
    leanFV: 0,
    bank: 0,
    bankV: 0,
    bob: 0,
    bobV: 0,
    hitX: 0,
    hitZ: 0,
    hitXV: 0,
    hitZV: 0,
    pvx: e.vx || 0,
    pvz: e.vz || 0,
    pyaw: e.yaw || 0,
    lastTime: -1,
  };
}

/**
 * Add an additive hit-react torso spring impulse when an enemy is hit (non-lethal).
 */
export function applyHitImpulse(e, vx, vz, mag = 1) {
  if (!e || !e._loco) return;
  const l = Math.hypot(vx, vz) || 1;
  const c = Math.cos(e.yaw || 0);
  const s = Math.sin(e.yaw || 0);
  // Project world knockback into enemy local X/Z
  const nx = vx / l;
  const nz = vz / l;
  const lx = -c * nx + s * nz;
  const lz = s * nx + c * nz;
  e._loco.hitXV += lx * 3.8 * mag;
  e._loco.hitZV += lz * 4.4 * mag;
}

/**
 * Step procedural Foot-IK + Torso Springs for a single near enemy.
 * Returns local-space 7 targets + analytical knees { head, neck, pel, hL, hR, fL, fR, kL, kR }
 * or null if the enemy is in an override state (stun, climbing, airborne, lunge, attack).
 */
export function stepEnemy(e, dt, time, groundAtFn, playerPos) {
  if (
    !e ||
    !e.alive ||
    !e.grounded ||
    e.climbing ||
    e.wc ||
    e.stun > 0 ||
    e.lungeW > 0 ||
    e.parried > 0 ||
    e.spawnT > 0 ||
    e.inRag
  ) {
    return null;
  }

  const gFn = groundAtFn || ((_x, _y, _z) => e.y || 0);
  const sc = e.s || 1;
  if (!e._loco) {
    e._loco = createState(e, gFn);
  }
  const st = e._loco;

  // Guard against double-stepping within the same simulation timestamp
  const shouldSim = st.lastTime < 0 || time - st.lastTime > dt * 0.25;
  const stepDt = clamp(dt || 1 / 60, 0.004, 0.05);

  const vx = e.vx || 0;
  const vz = e.vz || 0;
  const speed = Math.hypot(vx, vz);
  const g = st.gait;
  const stanceW = g === 4 ? 0.2 : 0.15;
  const leadScale = g === 1 ? 0.26 : g === 2 || g === 3 ? 0.18 : 0.22;
  const stepDist = (g === 1 ? 0.44 : g === 4 ? 0.34 : 0.38) * sc;
  const stepHeight = (g === 1 ? 0.21 : g === 5 ? 0.18 : 0.15) * sc;
  const baseDur = clamp(0.27 - speed * 0.025, 0.13, 0.26);

  if (shouldSim) {
    st.lastTime = time;

    // Ideal world rest positions with velocity lead
    const leadX = vx * leadScale;
    const leadZ = vz * leadScale;
    const baseL = toWorld(e, -stanceW, 0, 0.04);
    const baseR = toWorld(e, stanceW, 0, 0.04);
    const idealL = [baseL[0] + leadX, gFn(baseL[0] + leadX, e.y + 0.55, baseL[2] + leadZ), baseL[2] + leadZ];
    const idealR = [baseR[0] + leadX, gFn(baseR[0] + leadX, e.y + 0.55, baseR[2] + leadZ), baseR[2] + leadZ];

    // Clamp ground delta so cliffs don't stretch legs infinitely
    idealL[1] = clamp(idealL[1], e.y - 0.32 * sc, e.y + 0.55 * sc);
    idealR[1] = clamp(idealR[1], e.y - 0.32 * sc, e.y + 0.55 * sc);

    const updateFoot = (f, other, ideal, limpFactor) => {
      const err = Math.hypot(ideal[0] - f.wx, ideal[2] - f.wz);
      // Emergency snap if enemy was teleported or knocked far
      if (err > 2.2 * sc) {
        f.wx = f.sx = f.tx = ideal[0];
        f.wy = f.sy = f.ty = ideal[1];
        f.wz = f.sz = f.tz = ideal[2];
        f.stepping = false;
        f.t = 0;
        return;
      }

      if (!f.stepping) {
        const otherReady = !other.stepping || other.t >= other.dur * 0.52;
        const trig = stepDist * limpFactor;
        if (err > trig && otherReady) {
          f.stepping = true;
          f.t = 0;
          f.dur = baseDur * (limpFactor < 0.9 ? 1.18 : 1);
          f.sx = f.wx;
          f.sy = f.wy;
          f.sz = f.wz;
          f.tx = ideal[0];
          f.ty = ideal[1];
          f.tz = ideal[2];
        }
      }

      if (f.stepping) {
        f.t += stepDt;
        // Gently track moving target during first half of step so landings stay accurate
        if (f.t < f.dur * 0.6) {
          f.tx = lerp(f.tx, ideal[0], 0.35);
          f.tz = lerp(f.tz, ideal[2], 0.35);
          f.ty = lerp(f.ty, ideal[1], 0.35);
        }
        const u = clamp(f.t / Math.max(0.05, f.dur), 0, 1);
        const sU = u * u * (3 - 2 * u);
        f.wx = lerp(f.sx, f.tx, sU);
        f.wz = lerp(f.sz, f.tz, sU);
        const arcH = Math.sin(u * Math.PI) * stepHeight * (limpFactor < 0.9 ? 0.55 : 1);
        f.wy = lerp(f.sy, f.ty, sU) + arcH;
        if (u >= 1) {
          f.stepping = false;
          f.wx = f.tx;
          f.wy = f.ty;
          f.wz = f.tz;
        }
      }
    };

    const limpL = g === 2 ? 0.72 : 1;
    const limpR = g === 3 ? 0.72 : 1;
    updateFoot(st.fl, st.fr, idealL, limpL);
    updateFoot(st.fr, st.fl, idealR, limpR);

    // Acceleration & turn-rate -> spring targets for torso lean & cornering bank
    const ax = (vx - st.pvx) / stepDt;
    const az = (vz - st.pvz) / stepDt;
    st.pvx = vx;
    st.pvz = vz;

    const sinY = Math.sin(e.yaw);
    const cosY = Math.cos(e.yaw);
    const fwdAcc = ax * sinY + az * cosY;
    const yawRate = clamp(angDiff(st.pyaw, e.yaw) / stepDt, -8, 8);
    st.pyaw = e.yaw;

    const baseLean = g === 1 ? 0.22 : g === 5 ? 0.18 : 0.1;
    const targetLean = clamp(baseLean + speed * 0.032 + fwdAcc * 0.012, -0.14, 0.34);
    const targetBank = clamp(-yawRate * 0.045 * clamp(speed / 2.2, 0.2, 1.2), -0.22, 0.22);

    // Pelvis bob reacts to actual foot lift + speed
    const stepLift =
      (st.fl.stepping ? Math.sin(clamp(st.fl.t / st.fl.dur, 0, 1) * Math.PI) : 0) +
      (st.fr.stepping ? Math.sin(clamp(st.fr.t / st.fr.dur, 0, 1) * Math.PI) : 0);
    const footAvgDy = ((st.fl.wy + st.fr.wy) * 0.5 - e.y) / sc;
    const targetBob = clamp(footAvgDy * 0.45 - 0.045 * clamp(speed / 3, 0, 1) + stepLift * 0.038, -0.14, 0.16);

    [st.leanF, st.leanFV] = stepSpring(st.leanF, st.leanFV, targetLean, 95, 16, stepDt);
    [st.bank, st.bankV] = stepSpring(st.bank, st.bankV, targetBank, 110, 17, stepDt);
    [st.bob, st.bobV] = stepSpring(st.bob, st.bobV, targetBob, 140, 18, stepDt);
    [st.hitX, st.hitXV] = stepSpring(st.hitX, st.hitXV, 0, 160, 16, stepDt);
    [st.hitZ, st.hitZV] = stepSpring(st.hitZ, st.hitZV, 0, 160, 16, stepDt);
  }

  // Convert locked world feet back into enemy local space
  const fL = toLocal(e, st.fl.wx, st.fl.wy, st.fl.wz);
  const fR = toLocal(e, st.fr.wx, st.fr.wy, st.fr.wz);
  // Clamp local foot bounds so extreme slopes/pushes never tear the mesh
  fL[0] = clamp(fL[0], -0.48, 0.18);
  fL[1] = clamp(fL[1], -0.25, 0.65);
  fL[2] = clamp(fL[2], -0.58, 0.62);
  fR[0] = clamp(fR[0], -0.18, 0.48);
  fR[1] = clamp(fR[1], -0.25, 0.65);
  fR[2] = clamp(fR[2], -0.58, 0.62);

  // Pelvis, neck, head with spring lean/bank/bob/hit-react + gait asymmetry
  const ph = e.walkT || 0;
  const gaitTilt = g === 2 ? 0.08 : g === 3 ? -0.08 : 0;
  const sw = Math.sin(ph * 0.5 + (e.seed || 0)) * (g === 4 ? 0.07 : 0.045) + st.bank + gaitTilt;
  const ln = st.leanF + (e.lean || 0) * 0.5;

  const pel = [sw * 0.35 + st.hitX * 0.35, 0.89 + st.bob, st.hitZ * 0.25];
  const neck = [sw + st.hitX * 0.85, 1.39 + st.bob - ln * 0.28, 0.16 + ln + st.hitZ * 0.85];
  const head = [
    sw * 1.25 + 0.04 * Math.sin(e.seed || 0) + st.hitX,
    1.51 + st.bob - ln * 0.35,
    0.26 + ln * 1.25 + st.hitZ,
  ];

  // Analytical 2-bone IK knees (anatomical thigh/shin lengths for stickman rig)
  const hipL = [pel[0] - 0.1, pel[1] - 0.03, pel[2]];
  const hipR = [pel[0] + 0.1, pel[1] - 0.03, pel[2]];
  const kL = solveTwoBoneIK(hipL, fL, 0.46, 0.46, [-0.12, 0.15, 0.98]);
  const kR = solveTwoBoneIK(hipR, fR, 0.46, 0.46, [0.12, 0.15, 0.98]);

  // Arms: counter-swing + personality, blending toward reaching player when close
  let hL;
  let hR;
  const strideDiff = clamp(fL[2] - fR[2], -0.6, 0.6);
  if (e.reachUp) {
    const w = Math.sin(time * 7 + ph) * 0.06;
    hL = [-0.15, 2.02 + w, 0.25];
    hR = [0.15, 1.97 - w, 0.3];
  } else if (g === 1) {
    // Runner: counter-pumping arms
    hL = [-0.24, 1.02 + Math.max(0, -strideDiff) * 0.22, -strideDiff * 0.55 + 0.14];
    hR = [0.24, 1.02 + Math.max(0, strideDiff) * 0.22, strideDiff * 0.55 + 0.14];
  } else if (g === 2) {
    hL = [-0.2, 1.32 + Math.sin(ph) * 0.05, 0.56];
    hR = [0.28, 0.82, 0.12 + strideDiff * 0.25];
  } else if (g === 3) {
    hL = [-0.28, 0.82, 0.12 - strideDiff * 0.25];
    hR = [0.2, 1.32 + Math.cos(ph) * 0.05, 0.56];
  } else if (g === 4) {
    hL = [-0.34, 1.18 - strideDiff * 0.18, 0.42 - strideDiff * 0.2];
    hR = [0.34, 1.18 + strideDiff * 0.18, 0.42 + strideDiff * 0.2];
  } else if (g === 5) {
    hL = [-0.22, 1.5 + Math.sin(ph) * 0.14, 0.54];
    hR = [0.22, 1.5 - Math.sin(ph) * 0.14, 0.54];
  } else {
    hL = [-0.18, 1.32 + Math.sin(ph) * 0.05, 0.58];
    hR = [0.18, 1.28 - Math.sin(ph) * 0.05, 0.6];
  }

  // Reactive reach toward player when close (< 3.2 m) and not mid-attack
  if (playerPos && !(e.atkWind > 0) && !(e.atkAnim > 0) && !e.reachUp) {
    const pdx = playerPos[0] - e.x;
    const pdz = playerPos[2] - e.z;
    const pdist = Math.hypot(pdx, pdz);
    if (pdist < 3.2 && pdist > 0.35) {
      const reachK = clamp((3.2 - pdist) / 2.0, 0, 1) * 0.72;
      const reachY = clamp((playerPos[1] + 1.15 - e.y) / sc, 0.85, 1.65);
      hL = [lerp(hL[0], -0.18, reachK), lerp(hL[1], reachY + 0.04 * Math.sin(time * 8 + (e.seed || 0)), reachK), lerp(hL[2], 0.68, reachK)];
      hR = [lerp(hR[0], 0.18, reachK), lerp(hR[1], reachY - 0.04 * Math.sin(time * 8 + (e.seed || 0)), reachK), lerp(hR[2], 0.68, reachK)];
    }
  }

  // Attack windup & swing overlay (preserves readable telegraph)
  if (e.atkWind > 0) {
    const k = 1 - e.atkWind / (e.mini ? 0.25 : 0.35);
    hR = [0.25, 1.4 + k * 0.4, 0.3 - k * 0.35];
    hL = [-0.25, 1.4 + k * 0.35, 0.3 - k * 0.3];
    neck[2] -= k * 0.08;
  } else if (e.atkAnim > 0) {
    const k = e.atkAnim / 0.25;
    hR = [0.05, 1.1, 0.75 * k + 0.2];
    hL = [-0.1, 1.15, 0.7 * k + 0.2];
    neck[2] += 0.1 * k;
    head[2] += 0.14 * k;
  }

  return { head, neck, pel, hL, hR, fL, fR, kL, kR };
}

if (typeof globalThis !== 'undefined') {
  globalThis.SRLoco = {
    solveTwoBoneIK,
    createState,
    applyHitImpulse,
    stepEnemy,
  };
}
