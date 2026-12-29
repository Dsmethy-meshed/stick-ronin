/**
 * Stick Rōnin 3D — Full-Body Biomechanical AutoPose & Center-of-Mass Engine (SRAutoPose)
 *
 * Cascadeur-inspired AutoPosing built natively for Stick Rōnin's 12-joint + blade rig:
 * - Drag 1 primary effector (hR, blade, hL, pel, head, fL, fR) and the whole body
 *   adjusts organically: spine curve, hip drop, torso counter-twist, 2-handed hilt grip
 *   or 1-handed counter-balance, anatomical elbow/knee poles, and grounded CoM balance.
 * - Zero external dependencies, 100% deterministic, runs smoothly on mobile Android & PC.
 */

export const L_HEAD = 0.15;
export const L_TORSO = 0.55;
export const CHEST_K = 0.58;
export const L_ARM = 0.30;
export const L_LEG = 0.47;

export const TWO_HANDED_WEAPONS = new Set(['katana', 'ryusui', 'odachi', 'maza', 'naginata']);

// Weighted anatomical mass distribution (pelvis + chest + head + limbs = 1.00)
const MASS_WEIGHTS = {
  pel: 0.34,
  chest: 0.24,
  neck: 0.06,
  head: 0.08,
  hL: 0.05,
  hR: 0.05,
  fL: 0.09,
  fR: 0.09,
};

function clamp(v, a, b) {
  return v < a ? a : v > b ? b : v;
}
function lerp(a, b, t) {
  return a + (b - a) * t;
}
function add3(a, b) {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}
function sub3(a, b) {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}
function mul3(a, k) {
  return [a[0] * k, a[1] * k, a[2] * k];
}
function lerp3(a, b, t) {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}
function len3(v) {
  return Math.hypot(v[0], v[1], v[2]);
}
function nrm3(v, fallback = [0, 1, 0]) {
  const l = len3(v);
  return l > 1e-6 ? [v[0] / l, v[1] / l, v[2] / l] : fallback.slice();
}
function r3(v) {
  return [+v[0].toFixed(3), +v[1].toFixed(3), +v[2].toFixed(3)];
}

/**
 * Compute weighted 3D Center of Mass (CoM), floor projection, and balance metrics
 * relative to the support segment between fL and fR.
 */
export function computeCoM(pose, root = [0, 0, 0]) {
  const p = pose || {};
  const chest = p.chest || lerp3(p.neck || [0, 1.45, 0], p.pel || [0, 0.9, 0], 0.42);
  const pts = {
    pel: p.pel || [0, 0.9, 0],
    chest,
    neck: p.neck || [0, 1.45, 0],
    head: p.head || [0, 1.6, 0.05],
    hL: p.hL || [-0.2, 1.1, 0.2],
    hR: p.hR || [0.2, 1.1, 0.2],
    fL: p.fL || [-0.16, 0, 0.14],
    fR: p.fR || [0.16, 0, -0.12],
  };

  let cx = 0, cy = 0, cz = 0;
  for (const k in MASS_WEIGHTS) {
    const w = MASS_WEIGHTS[k];
    const v = pts[k];
    cx += v[0] * w;
    cy += v[1] * w;
    cz += v[2] * w;
  }

  const rx = root[0] || 0, ry = root[1] || 0, rz = root[2] || 0;
  const com = [+(cx + rx).toFixed(4), +(cy + ry).toFixed(4), +(cz + rz).toFixed(4)];
  const floor = [com[0], 0, com[2]];

  const fL = [pts.fL[0] + rx, 0, pts.fL[2] + rz];
  const fR = [pts.fR[0] + rx, 0, pts.fR[2] + rz];
  const supCenter = [(fL[0] + fR[0]) * 0.5, 0, (fL[2] + fR[2]) * 0.5];

  // Distance from CoM floor projection to the segment [fL, fR]
  const sx = fR[0] - fL[0];
  const sz = fR[2] - fL[2];
  const segLen2 = sx * sx + sz * sz;
  let t = 0.5;
  if (segLen2 > 1e-6) {
    t = clamp(((floor[0] - fL[0]) * sx + (floor[2] - fL[2]) * sz) / segLen2, 0, 1);
  }
  const closest = [fL[0] + sx * t, 0, fL[2] + sz * t];
  const distToSupport = Math.hypot(floor[0] - closest[0], floor[2] - closest[2]);
  const grounded = Math.min(pts.fL[1], pts.fR[1]) <= 0.06;
  const balanced = grounded && distToSupport <= 0.16;

  return {
    com,
    floor,
    supportCenter: supCenter,
    closestSupport: closest,
    distToSupport: +distToSupport.toFixed(4),
    grounded,
    balanced,
  };
}

/**
 * Compute anatomical elbow and knee pole vectors so limbs bend naturally without
 * hyper-extension or twist flips.
 */
export function computeAnatomicalPoles(p) {
  const neck = p.neck;
  const pel = p.pel;
  const chest = p.chest || lerp3(neck, pel, 0.42);
  // Left arm elbow points outward-left (-X), slightly down (-Y), and back (-Z)
  const midL = lerp3(neck, p.hL, 0.5);
  const eL = r3(add3(midL, [-0.18, -0.10, -0.18]));
  // Right arm elbow points outward-right (+X), slightly down (-Y), and back (-Z)
  const midR = lerp3(neck, p.hR, 0.5);
  const eR = r3(add3(midR, [0.18, -0.10, -0.18]));
  // Knees track forward (+Z) and slightly outward over the feet
  const kL = r3(add3(lerp3(pel, p.fL, 0.5), [-0.04, 0.02, 0.28]));
  const kR = r3(add3(lerp3(pel, p.fR, 0.5), [0.04, 0.02, 0.28]));
  return { chest: r3(chest), eL, eR, kL, kR };
}

/**
 * Clamp a hand/foot effector within natural max reach of its root (shoulder or hip)
 * so AutoPose never stretches limbs past anatomical bone length.
 */
function clampReach(origin, target, maxLen) {
  const d = sub3(target, origin);
  const l = len3(d);
  if (l <= maxLen || l < 1e-6) return target.slice();
  return add3(origin, mul3(d, maxLen / l));
}

/**
 * Cascadeur-style Full-Body Biomechanical AutoPose Solver.
 * Mutates a cloned copy (or returns updated keyframe data) cleanly and deterministically.
 *
 * @param {object} key - Keyframe `{ p, blade, root, ry }`
 * @param {string} movedJoint - Handle just dragged by user ('hR'|'hL'|'blade'|'pel'|'head'|'fL'|'fR')
 * @param {object} [opts] - `{ weapon, twoHanded, autoBalance, strength }`
 */
export function solveAutoPose(key, movedJoint, opts = {}) {
  const weapon = opts.weapon || 'katana';
  const twoHanded = opts.twoHanded != null ? !!opts.twoHanded : TWO_HANDED_WEAPONS.has(weapon);
  const autoBalance = opts.autoBalance !== false;
  const strength = clamp(opts.strength == null ? 0.85 : opts.strength, 0.1, 1.0);

  const p = {
    head: key.p.head.slice(),
    neck: key.p.neck.slice(),
    pel: key.p.pel.slice(),
    hL: key.p.hL.slice(),
    hR: key.p.hR.slice(),
    fL: key.p.fL.slice(),
    fR: key.p.fR.slice(),
  };
  let blade = key.blade ? nrm3(key.blade, [0.12, -0.38, 0.92]) : [0.12, -0.38, 0.92];
  let ry = typeof key.ry === 'number' ? key.ry : 0;

  // 1) Dominant hand (hR) or weapon direction (blade) drives spine lean, hip drop, twist, and off-hand
  if (movedJoint === 'hR' || movedJoint === 'blade') {
    const hR = p.hR;
    const reachZ = hR[2] - p.pel[2];
    const reachX = hR[0] - p.pel[0];
    const reachY = hR[1];

    // Pelvis drops into a lower, athletic stance when hand reaches far forward or low
    const loadFactor = clamp(Math.abs(reachZ) * 0.55 + Math.abs(reachX) * 0.35 + Math.max(0, 1.15 - reachY) * 0.45, 0, 1);
    const targetPelY = clamp(lerp(0.90, 0.72, loadFactor), 0.64, 0.94);
    const targetPelZ = clamp(reachZ * 0.22, -0.10, 0.18);
    const targetPelX = clamp(reachX * 0.14, -0.14, 0.14);
    p.pel = r3(lerp3(p.pel, [targetPelX, targetPelY, targetPelZ], strength * 0.65));

    // Spine leans toward the strike while maintaining exact L_TORSO length (0.55m)
    const leanZ = clamp(0.06 + reachZ * 0.36, -0.16, 0.34);
    const leanX = clamp(reachX * 0.24, -0.22, 0.22);
    const spineDir = nrm3([leanX, 0.50, leanZ], [0, 1, 0]);
    const targetNeck = add3(p.pel, mul3(spineDir, L_TORSO));
    p.neck = r3(lerp3(p.neck, targetNeck, strength));

    // Head stays focused forward (+Z) toward target with natural subtle counter-tilt
    const headDir = nrm3([leanX * 0.45, 0.92, clamp(0.28 + leanZ * 0.35, 0.08, 0.52)], [0, 1, 0]);
    p.head = r3(add3(p.neck, mul3(headDir, L_HEAD)));

    // Keep hR within realistic arm + slight shoulder reach (0.64m from neck)
    p.hR = r3(clampReach(p.neck, p.hR, L_ARM * 2 + 0.06));

    // Off-hand coupling: 2-handed pommel grip vs 1-handed martial-arts counter-balance
    if (twoHanded) {
      const pommel = sub3(p.hR, mul3(blade, 0.21));
      const clampedPommel = clampReach(p.neck, pommel, L_ARM * 2 + 0.04);
      p.hL = r3(lerp3(p.hL, clampedPommel, strength * 0.92));
    } else {
      // Counter-balance: pull left hand opposite to right hand's reach for athletic silhouette
      const cbTarget = [
        clamp(-0.24 - reachX * 0.32, -0.48, 0.12),
        clamp(1.08 + (1.15 - reachY) * 0.25, 0.78, 1.48),
        clamp(0.18 - reachZ * 0.42, -0.32, 0.42),
      ];
      p.hL = r3(lerp3(p.hL, clampReach(p.neck, cbTarget, L_ARM * 2), strength * 0.78));
    }

    // Suggest natural torso yaw twist into the strike (gentle coupling if user is dragging hR)
    if (movedJoint === 'hR') {
      const idealRy = clamp(-reachX * 55, -45, 45);
      ry = Math.round(lerp(ry, idealRy, strength * 0.25));
    }
  } else if (movedJoint === 'hL') {
    // Moving off-hand pulls chest/neck subtly toward it while preserving torso length
    const reachX = p.hL[0] - p.pel[0];
    const reachZ = p.hL[2] - p.pel[2];
    const spineDir = nrm3([clamp(reachX * 0.20, -0.18, 0.18), 0.52, clamp(0.06 + reachZ * 0.28, -0.14, 0.28)], [0, 1, 0]);
    p.neck = r3(lerp3(p.neck, add3(p.pel, mul3(spineDir, L_TORSO)), strength * 0.6));
    p.head = r3(add3(p.neck, mul3(nrm3([0, 0.92, 0.32]), L_HEAD)));
    p.hL = r3(clampReach(p.neck, p.hL, L_ARM * 2 + 0.05));
  } else if (movedJoint === 'pel') {
    // Moving pelvis carries spine naturally while keeping grounded feet planted on y=0
    p.pel[1] = clamp(p.pel[1], 0.48, 1.25);
    const curSpine = sub3(p.neck, key.p.pel);
    const spineDir = nrm3(curSpine, [0, 1, 0]);
    p.neck = r3(add3(p.pel, mul3(spineDir, L_TORSO)));
    const headDir = nrm3(sub3(p.head, key.p.neck), [0, 0.92, 0.32]);
    p.head = r3(add3(p.neck, mul3(headDir, L_HEAD)));
  } else if (movedJoint === 'head') {
    // Keep head anchored at L_HEAD from neck
    const hd = nrm3(sub3(p.head, p.neck), [0, 1, 0]);
    p.head = r3(add3(p.neck, mul3(hd, L_HEAD)));
  }

  // 2) Auto-balance stance under CoM if grounded and enabled
  if (autoBalance && movedJoint !== 'fL' && movedJoint !== 'fR') {
    const info = computeCoM(p);
    if (info.grounded && !info.balanced) {
      const dx = (info.floor[0] - info.supportCenter[0]) * 0.55;
      const dz = (info.floor[2] - info.supportCenter[2]) * 0.55;
      // Keep lead foot forward and rear foot braced behind to frame the CoM
      p.fL = r3([clamp(p.fL[0] + dx, -0.45, 0.15), 0, clamp(p.fL[2] + dz, -0.45, 0.55)]);
      p.fR = r3([clamp(p.fR[0] + dx, -0.15, 0.45), 0, clamp(p.fR[2] + dz, -0.55, 0.45)]);
    }
  }

  // 3) Recompute exact anatomical chest, elbows, and knees
  const poles = computeAnatomicalPoles(p);
  p.chest = poles.chest;
  p.eL = poles.eL;
  p.eR = poles.eR;
  p.kL = poles.kL;
  p.kR = poles.kR;

  return {
    p,
    blade: r3(blade),
    ry,
    com: computeCoM(p, key.root || [0, 0, 0]),
  };
}

/**
 * Explicitly rebalance a pose's stance so CoM sits solidly inside the support polygon
 * and all feet/limbs obey exact Stick Rōnin bone lengths.
 */
export function balanceStance(key) {
  const p = {
    head: key.p.head.slice(),
    neck: key.p.neck.slice(),
    pel: key.p.pel.slice(),
    hL: key.p.hL.slice(),
    hR: key.p.hR.slice(),
    fL: key.p.fL.slice(),
    fR: key.p.fR.slice(),
  };
  const info = computeCoM(p);
  const stanceW = clamp(0.20 + Math.max(0, 0.90 - p.pel[1]) * 0.55, 0.18, 0.34);
  const stanceD = clamp(0.24 + Math.max(0, 0.90 - p.pel[1]) * 0.80, 0.22, 0.44);
  p.fL = r3([info.floor[0] - stanceW, 0, info.floor[2] + stanceD]);
  p.fR = r3([info.floor[0] + stanceW, 0, info.floor[2] - stanceD * 0.85]);

  // Ensure pelvis height is reachable from both planted feet (max leg reach ~0.92m)
  const dL = Math.hypot(p.pel[0] - p.fL[0], p.pel[2] - p.fL[2]);
  const dR = Math.hypot(p.pel[0] - p.fR[0], p.pel[2] - p.fR[2]);
  const maxReachY = Math.sqrt(Math.max(0.25, (L_LEG * 2 - 0.02) ** 2 - Math.max(dL, dR) ** 2));
  if (p.pel[1] > maxReachY) {
    const dy = maxReachY - p.pel[1];
    for (const j of ['pel', 'neck', 'head', 'hL', 'hR']) p[j] = r3([p[j][0], p[j][1] + dy, p[j][2]]);
  }
  const poles = computeAnatomicalPoles(p);
  Object.assign(p, poles);
  return { p, com: computeCoM(p, key.root || [0, 0, 0]) };
}

/**
 * Researched Martial-Arts & Game Combat Archetype Pose Presets
 * (Kenjutsu kamae + Sekiro / Ghost of Tsushima / Nioh weight-shifted stances).
 */
export const COMBAT_POSES = {
  chudan: {
    label: 'Chūdan (Guardia)',
    p: {
      head: [0, 1.56, 0.12], neck: [0, 1.41, 0.08], chest: [0, 1.19, 0.05], pel: [0, 0.86, 0.01],
      hL: [-0.04, 1.04, 0.28], hR: [0.06, 1.08, 0.44],
      fL: [-0.20, 0, 0.28], fR: [0.22, 0, -0.24],
      eL: [-0.24, 1.12, 0.06], eR: [0.28, 1.12, 0.14], kL: [-0.20, 0.45, 0.46], kR: [0.22, 0.44, 0.04],
    },
    blade: [0.08, 0.22, 0.97],
    ry: -12,
  },
  jodan: {
    label: 'Jōdan (Alto)',
    p: {
      head: [0, 1.58, 0.04], neck: [0, 1.43, 0.01], chest: [0, 1.20, 0.01], pel: [0, 0.88, 0.0],
      hL: [-0.05, 1.66, 0.06], hR: [0.06, 1.72, 0.18],
      fL: [-0.21, 0, 0.30], fR: [0.22, 0, -0.28],
      eL: [-0.26, 1.48, 0.18], eR: [0.30, 1.50, 0.22], kL: [-0.21, 0.46, 0.48], kR: [0.22, 0.45, 0.02],
    },
    blade: [0.04, 0.45, -0.89],
    ry: -18,
  },
  hasso: {
    label: 'Hassō (Carga lat.)',
    p: {
      head: [0.04, 1.54, 0.08], neck: [0.03, 1.39, 0.04], chest: [0.02, 1.17, 0.03], pel: [0.01, 0.83, 0.02],
      hL: [0.16, 1.22, 0.12], hR: [0.34, 1.38, -0.02],
      fL: [-0.22, 0, 0.34], fR: [0.24, 0, -0.30],
      eL: [-0.14, 1.18, 0.12], eR: [0.48, 1.24, -0.22], kL: [-0.22, 0.44, 0.52], kR: [0.24, 0.43, 0.0],
    },
    blade: [0.68, 0.62, -0.39],
    ry: -32,
  },
  lunge_hit: {
    label: 'Impacto (Corte)',
    p: {
      head: [-0.04, 1.42, 0.24], neck: [-0.03, 1.28, 0.18], chest: [-0.02, 1.07, 0.12], pel: [0, 0.74, 0.06],
      hL: [-0.16, 1.00, 0.44], hR: [-0.08, 1.04, 0.58],
      fL: [-0.22, 0, 0.44], fR: [0.24, 0, -0.36],
      eL: [-0.34, 1.06, 0.18], eR: [0.32, 1.02, 0.36], kL: [-0.22, 0.41, 0.62], kR: [0.24, 0.39, -0.04],
    },
    blade: [-0.28, 0.08, 0.96],
    ry: 24,
  },
  follow_low: {
    label: 'Remate bajo',
    p: {
      head: [-0.05, 1.40, 0.20], neck: [-0.04, 1.26, 0.14], chest: [-0.02, 1.05, 0.10], pel: [0, 0.73, 0.06],
      hL: [-0.26, 0.86, 0.22], hR: [-0.28, 0.88, 0.36],
      fL: [-0.22, 0, 0.44], fR: [0.24, 0, -0.34],
      eL: [-0.38, 1.04, -0.04], eR: [0.22, 0.98, 0.38], kL: [-0.22, 0.40, 0.60], kR: [0.24, 0.38, -0.02],
    },
    blade: [-0.82, -0.32, -0.47],
    ry: 42,
  },
  kanabo_wind: {
    label: 'Kanabō (Carga)',
    p: {
      head: [0.06, 1.48, -0.04], neck: [0.04, 1.34, -0.05], chest: [0.02, 1.12, -0.02], pel: [0, 0.78, 0.02],
      hL: [0.22, 1.32, 0.14], hR: [0.46, 1.38, -0.28],
      fL: [-0.24, 0, 0.38], fR: [0.26, 0, -0.34],
      eL: [-0.08, 1.28, 0.28], eR: [0.58, 1.22, -0.46], kL: [-0.24, 0.42, 0.56], kR: [0.26, 0.40, -0.04],
    },
    blade: [0.24, 0.28, -0.93],
    ry: -38,
  },
  kanabo_slam: {
    label: 'Kanabō (Aplastar)',
    p: {
      head: [-0.06, 1.32, 0.28], neck: [-0.04, 1.18, 0.20], chest: [-0.02, 0.98, 0.13], pel: [0, 0.66, 0.06],
      hL: [-0.22, 0.84, 0.48], hR: [-0.08, 0.80, 0.58],
      fL: [-0.26, 0, 0.44], fR: [0.26, 0, -0.36],
      eL: [-0.42, 0.96, 0.20], eR: [0.28, 0.92, 0.34], kL: [-0.26, 0.36, 0.62], kR: [0.26, 0.36, -0.04],
    },
    blade: [-0.36, -0.68, 0.64],
    ry: 32,
  },
  air_slash: {
    label: 'Tajo aéreo',
    p: {
      head: [-0.04, 1.48, 0.16], neck: [-0.03, 1.34, 0.11], chest: [-0.02, 1.13, 0.07], pel: [0, 0.82, 0.04],
      hL: [-0.14, 1.06, 0.42], hR: [-0.06, 1.02, 0.56],
      fL: [-0.22, 0.28, 0.32], fR: [0.22, 0.14, -0.26],
      eL: [-0.32, 1.14, 0.14], eR: [0.28, 1.08, 0.32], kL: [-0.22, 0.62, 0.54], kR: [0.22, 0.50, 0.08],
    },
    blade: [-0.34, -0.58, 0.74],
    ry: 18,
  },
};

if (typeof globalThis !== 'undefined') {
  globalThis.SRAutoPose = {
    L_HEAD,
    L_TORSO,
    CHEST_K,
    L_ARM,
    L_LEG,
    TWO_HANDED_WEAPONS,
    COMBAT_POSES,
    computeCoM,
    computeAnatomicalPoles,
    solveAutoPose,
    balanceStance,
  };
}
