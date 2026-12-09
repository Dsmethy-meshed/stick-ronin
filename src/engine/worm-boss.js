/**
 * Stick Rōnin 3D — Ōmukade 大百足 Procedural Worm/Centipede Boss Engine (SRWorm)
 *
 * Combines:
 *  - Verlet / Distance-Constraint chain with max-bend angle limits (Hitman / neener technique)
 *  - Smooth obstacle sliding via SRPhysics AABB spatial grid + soft self-repulsion
 *  - Procedural 2-bone IK insect legs with world-space Foot Locking & metachronal wave stepping
 *  - Tail segment severing on 忍殺 executions
 *  - Ultra-fast Sumi-e InstancedMesh renderer (armored chitin + vermilion dorsal spines + 72 leg bones + horned head)
 */

import { solveTwoBoneIK } from './procedural-locomotion.js';

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a, b, t) => a + (b - a) * t;

function makeLeg(wx, wy, wz) {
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
    dur: 0.16,
    stepping: false,
    knee: [wx, wy + 0.4, wz],
  };
}

/**
 * Create a pure-JS Ōmukade worm chain state.
 */
export function createWorm({
  x = 0,
  y = 0,
  z = -12,
  yaw = 0,
  segCount = 18,
  segDist = 0.72,
  scale = 1,
} = {}) {
  const segs = [];
  const fx = Math.sin(yaw);
  const fz = Math.cos(yaw);
  const rx = fz;
  const rz = -fx;

  for (let i = 0; i < segCount; i++) {
    const u = i / Math.max(1, segCount - 1);
    // Radius profile: armored head -> broad thorax -> tapering spiked tail
    const r =
      (i === 0
        ? 0.74
        : i === 1
          ? 0.64
          : lerp(0.6, 0.25, Math.pow(u, 1.35))) * scale;
    const sx = x - fx * segDist * scale * i;
    const sz = z - fz * segDist * scale * i;
    const sy = y + r * 0.72;
    const reach = (r + 0.72 * scale) * (1 - u * 0.22);

    segs.push({
      x: sx,
      y: sy,
      z: sz,
      px: sx,
      py: sy,
      pz: sz,
      yaw,
      pitch: 0,
      r,
      alive: true,
      legL: makeLeg(sx - rx * reach, y, sz - rz * reach),
      legR: makeLeg(sx + rx * reach, y, sz + rz * reach),
    });
  }

  return {
    segs,
    segDist: segDist * scale,
    scale,
    maxAngle: 0.48,
    rearK: 0,
    jawOpen: 0,
    slitherPh: 0,
    severedCount: 0,
    aliveCount: segCount,
  };
}

/**
 * Push a circle (x, z, radius) smoothly out of non-ground AABB boxes.
 */
function resolveSegmentObstacles(seg, nearBoxesFn, groundBox, bound) {
  if (nearBoxesFn) {
    const boxes = nearBoxesFn(seg.x, seg.z);
    if (boxes && boxes.length) {
      const rad = seg.r * 0.92;
      for (let i = 0; i < boxes.length; i++) {
        const b = boxes[i];
        if (!b || b === groundBox) continue;
        // Only collide with boxes overlapping vertically with this segment
        if (seg.y + seg.r < b.y0 || seg.y - seg.r > b.y1) continue;
        const cx = clamp(seg.x, b.x0, b.x1);
        const cz = clamp(seg.z, b.z0, b.z1);
        const dx = seg.x - cx;
        const dz = seg.z - cz;
        const d2 = dx * dx + dz * dz;
        if (d2 < rad * rad) {
          if (d2 > 1e-6) {
            const d = Math.sqrt(d2);
            const push = rad - d;
            seg.x += (dx / d) * push;
            seg.z += (dz / d) * push;
          } else {
            // Center inside AABB: push along shortest axis
            const dl = Math.abs(seg.x - b.x0);
            const dr = Math.abs(b.x1 - seg.x);
            const dt = Math.abs(seg.z - b.z0);
            const db = Math.abs(b.z1 - seg.z);
            const m = Math.min(dl, dr, dt, db);
            if (m === dl) seg.x = b.x0 - rad;
            else if (m === dr) seg.x = b.x1 + rad;
            else if (m === dt) seg.z = b.z0 - rad;
            else seg.z = b.z1 + rad;
          }
        }
      }
    }
  }
  if (bound) {
    const lim = bound - seg.r;
    seg.x = clamp(seg.x, -lim, lim);
    seg.z = clamp(seg.z, -lim, lim);
  }
}

/**
 * Step the Ōmukade Verlet distance-constraint chain, obstacle sliding,
 * self-repulsion, terrain conforming, and 36 procedural IK legs.
 */
export function stepWorm(
  worm,
  headPos,
  headYaw,
  dt,
  time,
  {
    groundAtFn = null,
    nearBoxesFn = null,
    groundBox = null,
    bound = 19.5,
    rearTarget = 0,
    jawTarget = 0,
    slitherAmp = 0.22,
    slitherFreq = 6.5,
  } = {}
) {
  const segs = worm.segs;
  const n = worm.aliveCount;
  if (!n) return;

  const stepDt = clamp(dt || 1 / 60, 0.004, 0.05);
  const gFn = groundAtFn || (() => 0);

  worm.rearK = lerp(worm.rearK, clamp(rearTarget, 0, 1), clamp(stepDt * 8, 0, 1));
  worm.jawOpen = lerp(worm.jawOpen, clamp(jawTarget, 0, 1), clamp(stepDt * 12, 0, 1));

  // Pin head to boss entity position + rear-up elevation
  const head = segs[0];
  const headMove = Math.hypot(headPos[0] - head.x, headPos[2] - head.z);
  worm.slitherPh += stepDt * (2.5 + (headMove / stepDt) * 0.65);

  head.px = head.x;
  head.py = head.y;
  head.pz = head.z;
  head.x = headPos[0];
  head.z = headPos[2];
  const headGround = gFn(head.x, headPos[1] + 1.5, head.z);
  const headBaseY = Math.max(headPos[1], headGround) + head.r * 0.78 + worm.rearK * 1.85 * worm.scale;
  head.y = lerp(head.y, headBaseY, clamp(stepDt * 14, 0, 1));
  head.yaw = headYaw;
  head.pitch = -worm.rearK * 0.45;

  resolveSegmentObstacles(head, nearBoxesFn, groundBox, bound);

  // Subtle Verlet inertia on trailing segments so the tail whips organically on fast turns
  const damping = 0.86;
  for (let i = 1; i < n; i++) {
    const s = segs[i];
    const vx = (s.x - s.px) * damping;
    const vz = (s.z - s.pz) * damping;
    s.px = s.x;
    s.py = s.y;
    s.pz = s.z;
    s.x += vx;
    s.z += vz;

    // Gentle traveling lateral undulation when moving
    if (slitherAmp > 0.001 && headMove > 0.005) {
      const wave = Math.sin(worm.slitherPh * (slitherFreq / 6.5) - i * 0.58) * slitherAmp * stepDt * 3.2;
      const rx = Math.cos(s.yaw);
      const rz = -Math.sin(s.yaw);
      s.x += rx * wave;
      s.z += rz * wave;
    }
  }

  // Distance + Max-Angle constraint passes (2 iterations for crisp, zero-stretch smoothness)
  const d0 = worm.segDist;
  const maxAng = worm.maxAngle;
  const cosMax = Math.cos(maxAng);

  for (let iter = 0; iter < 2; iter++) {
    for (let i = 1; i < n; i++) {
      const prev = segs[i - 1];
      const cur = segs[i];

      let dx = cur.x - prev.x;
      let dz = cur.z - prev.z;
      let dist = Math.hypot(dx, dz);
      if (dist < 1e-5) {
        dx = -Math.sin(prev.yaw);
        dz = -Math.cos(prev.yaw);
        dist = 1;
      }
      let ux = dx / dist;
      let uz = dz / dist;

      // Enforce max bend angle relative to parent tangent (prevents kinking)
      let ptx;
      let ptz;
      if (i === 1) {
        ptx = -Math.sin(head.yaw);
        ptz = -Math.cos(head.yaw);
      } else {
        const pp = segs[i - 2];
        const pdx = prev.x - pp.x;
        const pdz = prev.z - pp.z;
        const pdl = Math.hypot(pdx, pdz) || 1;
        ptx = pdx / pdl;
        ptz = pdz / pdl;
      }

      const dot = ux * ptx + uz * ptz;
      if (dot < cosMax) {
        // Clamp direction onto the allowed angle cone
        const cross = ptx * uz - ptz * ux;
        const sign = cross >= 0 ? 1 : -1;
        const sinM = Math.sin(maxAng) * sign;
        ux = ptx * cosMax - ptz * sinM;
        uz = ptx * sinM + ptz * cosMax;
      }

      cur.x = prev.x + ux * d0;
      cur.z = prev.z + uz * d0;

      resolveSegmentObstacles(cur, nearBoxesFn, groundBox, bound);
    }

    // Soft self-repulsion so coils never collapse into a single point
    if (iter === 0) {
      for (let i = 0; i < n; i++) {
        const a = segs[i];
        for (let j = i + 3; j < n; j++) {
          const b = segs[j];
          const dx = b.x - a.x;
          const dz = b.z - a.z;
          const minD = (a.r + b.r) * 0.92;
          const d2 = dx * dx + dz * dz;
          if (d2 < minD * minD && d2 > 1e-6) {
            const d = Math.sqrt(d2);
            const push = (minD - d) * 0.35;
            const nx = dx / d;
            const nz = dz / d;
            if (i > 0) {
              a.x -= nx * push;
              a.z -= nz * push;
            }
            b.x += nx * push;
            b.z += nz * push;
          }
        }
      }
    }
  }

  // Final pass: orient each segment + conform Y to terrain + update procedural IK legs
  const legStepDist = 0.62 * worm.scale;
  const legLiftH = 0.34 * worm.scale;
  const l1 = 0.56 * worm.scale;
  const l2 = 0.66 * worm.scale;

  for (let i = 1; i < n; i++) {
    const prev = segs[i - 1];
    const cur = segs[i];
    const dx = prev.x - cur.x;
    const dz = prev.z - cur.z;
    cur.yaw = Math.atan2(dx, dz);

    const gy = gFn(cur.x, cur.y + 1.5, cur.z);
    // Neck segments (1..3) lift smoothly with head rear-up
    const neckLift = i <= 3 ? worm.rearK * (1 - i / 4) * 1.45 * worm.scale : 0;
    const targetY = gy + cur.r * 0.72 + neckLift;
    cur.y = lerp(cur.y, targetY, clamp(stepDt * 16, 0, 1));
    cur.pitch = clamp(Math.atan2(prev.y - cur.y, Math.hypot(dx, dz) || 1), -0.65, 0.65);

    // Procedural centipede legs for body segments (1 .. n - 2)
    if (i < n - 1) {
      const u = i / Math.max(1, n - 1);
      const reach = (cur.r + 0.7 * worm.scale) * (1 - u * 0.24);
      const rx = Math.cos(cur.yaw);
      const rz = -Math.sin(cur.yaw);
      const fx = Math.sin(cur.yaw);
      const fz = Math.cos(cur.yaw);
      const segVx = (cur.x - cur.px) / stepDt;
      const segVz = (cur.z - cur.pz) / stepDt;
      const leadX = clamp(segVx * 0.12, -0.45, 0.45);
      const leadZ = clamp(segVz * 0.12, -0.45, 0.45);

      // Metachronal wave bias: alternate left/right and ripple along body
      const waveBias = Math.sin(worm.slitherPh * 1.4 - i * 0.75);

      const updateLeg = (leg, other, sideSign, bias) => {
        const ix = cur.x + rx * reach * sideSign + fx * 0.1 * worm.scale + leadX;
        const iz = cur.z + rz * reach * sideSign + fz * 0.1 * worm.scale + leadZ;
        const iy = gFn(ix, cur.y + 1.2, iz);
        const err = Math.hypot(ix - leg.wx, iz - leg.wz);

        if (err > 2.4 * worm.scale) {
          leg.wx = leg.sx = leg.tx = ix;
          leg.wy = leg.sy = leg.ty = iy;
          leg.wz = leg.sz = leg.tz = iz;
          leg.stepping = false;
          leg.t = 0;
        } else if (!leg.stepping) {
          const trig = legStepDist * (0.85 + 0.25 * bias);
          if (err > trig && (!other.stepping || other.t > other.dur * 0.45)) {
            leg.stepping = true;
            leg.t = 0;
            leg.dur = 0.15;
            leg.sx = leg.wx;
            leg.sy = leg.wy;
            leg.sz = leg.wz;
            leg.tx = ix;
            leg.ty = iy;
            leg.tz = iz;
          }
        }

        if (leg.stepping) {
          leg.t += stepDt;
          const p = clamp(leg.t / leg.dur, 0, 1);
          const su = p * p * (3 - 2 * p);
          leg.wx = lerp(leg.sx, leg.tx, su);
          leg.wz = lerp(leg.sz, leg.tz, su);
          leg.wy = lerp(leg.sy, leg.ty, su) + Math.sin(p * Math.PI) * legLiftH;
          if (p >= 1) {
            leg.stepping = false;
            leg.wx = leg.tx;
            leg.wy = leg.ty;
            leg.wz = leg.tz;
          }
        }

        // Solve 2-bone analytical IK for insect leg (knee arches outward & upward)
        const hip = [cur.x + rx * cur.r * 0.75 * sideSign, cur.y - cur.r * 0.12, cur.z + rz * cur.r * 0.75 * sideSign];
        const foot = [leg.wx, leg.wy, leg.wz];
        const pole = [rx * sideSign * 0.55, 0.92, rz * sideSign * 0.55];
        leg.hip = hip;
        leg.knee = solveTwoBoneIK(hip, foot, l1, l2, pole);
      };

      updateLeg(cur.legL, cur.legR, -1, waveBias);
      updateLeg(cur.legR, cur.legL, 1, -waveBias);
    }
  }
}

/**
 * Multi-segment hit test for melee attacks, slashes, and projectiles.
 */
export function hitTestWorm(worm, px, py, pz, radius = 0.9) {
  let bestIdx = -1;
  let bestDist = 1e9;
  for (let i = 0; i < worm.aliveCount; i++) {
    const s = worm.segs[i];
    const dy = Math.abs(py - s.y);
    if (dy > s.r + 1.5) continue;
    const d = Math.hypot(px - s.x, pz - s.z);
    if (d < s.r + radius && d < bestDist) {
      bestDist = d;
      bestIdx = i;
    }
  }
  if (bestIdx < 0) return null;
  const isHead = bestIdx <= 1;
  const isTail = bestIdx >= worm.aliveCount - 3;
  return {
    hit: true,
    segIdx: bestIdx,
    seg: worm.segs[bestIdx],
    dist: bestDist,
    isHead,
    mult: isHead ? 1.25 : isTail ? 1.1 : 1.0,
  };
}

/**
 * Sever `count` tail segments (e.g. on 忍殺 execution), keeping at least 8 segments alive.
 * Returns array of severed world positions [x, y, z] for VFX/debris.
 */
export function severTail(worm, count = 2) {
  const severed = [];
  const minAlive = 8;
  for (let k = 0; k < count && worm.aliveCount > minAlive; k++) {
    worm.aliveCount--;
    const s = worm.segs[worm.aliveCount];
    s.alive = false;
    worm.severedCount++;
    severed.push([s.x, s.y, s.z, s.r]);
  }
  return severed;
}

/**
 * Three.js Sumi-e InstancedMesh renderer for the Ōmukade boss.
 * Uses only 4 InstancedMeshes (+ BackSide ink outline) + 1 small demon head group.
 */
export function createRenderer({ THREE, scene, maxSegments = 22 } = {}) {
  const root = new THREE.Group();
  root.visible = false;
  scene.add(root);

  const maxLegs = maxSegments * 4; // 2 sides × 2 bones (femur + tibia)
  const dummy = new THREE.Object3D();
  const vA = new THREE.Vector3();
  const vB = new THREE.Vector3();
  const vMid = new THREE.Vector3();
  const vDir = new THREE.Vector3();
  const vUp = new THREE.Vector3(0, 1, 0);
  const qTmp = new THREE.Quaternion();
  const colInk = new THREE.Color(0x181316);
  const colInkHurt = new THREE.Color(0xc8102e);
  const colSpine = new THREE.Color(0xc8102e);
  const colSpineStun = new THREE.Color(0xe2c275);
  const colSpinePeril = new THREE.Color(0xff3824);
  const colLeg = new THREE.Color(0x1f171a);
  const colClaw = new THREE.Color(0x8e0e19);

  // 1. Armored carapace segments (flattened octagonal prism / shell)
  const segGeo = new THREE.SphereGeometry(1, 10, 7);
  segGeo.scale(1.12, 0.72, 1.05);
  const segMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  const segMesh = new THREE.InstancedMesh(segGeo, segMat, maxSegments);
  segMesh.frustumCulled = false;
  segMesh.castShadow = true;
  segMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  root.add(segMesh);

  // Sumi-e BackSide outline for carapace
  const outMat = new THREE.MeshBasicMaterial({ color: 0x0b090a, side: THREE.BackSide });
  const segOut = new THREE.InstancedMesh(segGeo, outMat, maxSegments);
  segOut.frustumCulled = false;
  segOut.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  root.add(segOut);

  // 2. Vermilion dorsal ridge spines (iconic Japanese centipede silhouette)
  const spineGeo = new THREE.ConeGeometry(0.32, 0.95, 5);
  spineGeo.rotateX(-0.35);
  const spineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const spineMesh = new THREE.InstancedMesh(spineGeo, spineMat, maxSegments);
  spineMesh.frustumCulled = false;
  spineMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  root.add(spineMesh);

  // 3. Articulated centipede legs (femur + tibia in 1 InstancedMesh)
  const legGeo = new THREE.CylinderGeometry(0.045, 0.085, 1, 5, 1);
  const legMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  const legMesh = new THREE.InstancedMesh(legGeo, legMat, maxLegs);
  legMesh.frustumCulled = false;
  legMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  root.add(legMesh);

  // 4. Horned Demon Centipede Head (mandibles + glowing eyes + antennae)
  const headGroup = new THREE.Group();
  const skullMat = new THREE.MeshLambertMaterial({ color: 0x161114 });
  const redGlowMat = new THREE.MeshBasicMaterial({ color: 0xff2430 });
  const goldMat = new THREE.MeshBasicMaterial({ color: 0xe2c275 });

  const skull = new THREE.Mesh(new THREE.DodecahedronGeometry(0.82, 0), skullMat);
  skull.scale.set(1.08, 0.72, 1.28);
  headGroup.add(skull);

  // Glowing vermilion eyes (2 pairs for insect horror look)
  for (const sx of [-1, 1]) {
    const e1 = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 5), redGlowMat);
    e1.position.set(sx * 0.48, 0.18, 0.58);
    headGroup.add(e1);
    const e2 = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 5), goldMat);
    e2.position.set(sx * 0.62, 0.08, 0.34);
    headGroup.add(e2);
    // Swept demon horns
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.95, 5), redGlowMat);
    horn.position.set(sx * 0.52, 0.48, -0.18);
    horn.rotation.set(-0.7, 0, -sx * 0.45);
    headGroup.add(horn);
  }

  // Animated snapping mandibles
  const jawL = new THREE.Group();
  jawL.position.set(-0.36, -0.12, 0.78);
  const mL = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.95, 5), redGlowMat);
  mL.rotation.set(Math.PI * 0.5, 0, -0.35);
  mL.position.set(0.08, 0, 0.42);
  jawL.add(mL);
  headGroup.add(jawL);

  const jawR = new THREE.Group();
  jawR.position.set(0.36, -0.12, 0.78);
  const mR = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.95, 5), redGlowMat);
  mR.rotation.set(Math.PI * 0.5, 0, 0.35);
  mR.position.set(-0.08, 0, 0.42);
  jawR.add(mR);
  headGroup.add(jawR);

  root.add(headGroup);

  function setBone(idx, a, b, rad, col) {
    vA.set(a[0], a[1], a[2]);
    vB.set(b[0], b[1], b[2]);
    const len = vA.distanceTo(vB);
    if (len < 1e-4) return;
    vMid.addVectors(vA, vB).multiplyScalar(0.5);
    vDir.subVectors(vB, vA).divideScalar(len);
    qTmp.setFromUnitVectors(vUp, vDir);
    dummy.position.copy(vMid);
    dummy.quaternion.copy(qTmp);
    dummy.scale.set(rad, len, rad);
    dummy.updateMatrix();
    legMesh.setMatrixAt(idx, dummy.matrix);
    legMesh.setColorAt(idx, col);
  }

  function sync(worm, { hurt = false, stunned = false, peril = false, ink = true, time = 0 } = {}) {
    if (!worm || worm.aliveCount <= 0) {
      root.visible = false;
      return;
    }
    root.visible = true;
    const segs = worm.segs;
    const n = Math.min(worm.aliveCount, maxSegments);

    // Update head group
    const h = segs[0];
    headGroup.position.set(h.x, h.y, h.z);
    headGroup.rotation.set(h.pitch, h.yaw, 0, 'YXZ');
    headGroup.scale.setScalar(worm.scale);
    const snap = worm.jawOpen * 0.55 + Math.sin(time * 9) * 0.08;
    jawL.rotation.y = -snap;
    jawR.rotation.y = snap;

    const bodyCol = hurt ? colInkHurt : colInk;
    const spCol = stunned ? colSpineStun : peril ? colSpinePeril : colSpine;

    let legIdx = 0;
    for (let i = 0; i < n; i++) {
      const s = segs[i];
      // Carapace segment
      dummy.position.set(s.x, s.y, s.z);
      dummy.rotation.set(s.pitch, s.yaw, Math.sin(worm.slitherPh - i * 0.5) * 0.08, 'YXZ');
      dummy.scale.setScalar(s.r);
      dummy.updateMatrix();
      segMesh.setMatrixAt(i, dummy.matrix);
      segMesh.setColorAt(i, bodyCol);

      // Slightly inflated BackSide outline
      dummy.scale.setScalar(s.r * 1.075);
      dummy.updateMatrix();
      segOut.setMatrixAt(i, dummy.matrix);

      // Dorsal crimson spine plate
      const pulse = peril ? 1.18 + Math.sin(time * 24 + i) * 0.15 : 1;
      dummy.position.set(s.x, s.y + s.r * 0.65, s.z);
      dummy.rotation.set(s.pitch, s.yaw, 0, 'YXZ');
      dummy.scale.set(s.r * 0.85, s.r * 1.15 * pulse, s.r * 0.9);
      dummy.updateMatrix();
      spineMesh.setMatrixAt(i, dummy.matrix);
      spineMesh.setColorAt(i, spCol);

      // 2-bone IK insect legs (femur + tibia)
      if (i > 0 && i < n - 1 && legIdx + 4 <= maxLegs) {
        const rad = 0.72 * worm.scale;
        const lL = s.legL;
        const lR = s.legR;
        if (lL && lL.hip && lL.knee) {
          setBone(legIdx++, lL.hip, lL.knee, rad, colLeg);
          setBone(legIdx++, lL.knee, [lL.wx, lL.wy, lL.wz], rad * 0.78, colClaw);
        }
        if (lR && lR.hip && lR.knee) {
          setBone(legIdx++, lR.hip, lR.knee, rad, colLeg);
          setBone(legIdx++, lR.knee, [lR.wx, lR.wy, lR.wz], rad * 0.78, colClaw);
        }
      }
    }

    segMesh.count = n;
    segOut.count = n;
    segOut.visible = !!ink;
    spineMesh.count = n;
    legMesh.count = legIdx;

    segMesh.instanceMatrix.needsUpdate = true;
    if (segMesh.instanceColor) segMesh.instanceColor.needsUpdate = true;
    segOut.instanceMatrix.needsUpdate = true;
    spineMesh.instanceMatrix.needsUpdate = true;
    if (spineMesh.instanceColor) spineMesh.instanceColor.needsUpdate = true;
    legMesh.instanceMatrix.needsUpdate = true;
    if (legMesh.instanceColor) legMesh.instanceColor.needsUpdate = true;
  }

  function hide() {
    root.visible = false;
  }

  return { root, sync, hide };
}

if (typeof globalThis !== 'undefined') {
  globalThis.SRWorm = {
    createWorm,
    stepWorm,
    hitTestWorm,
    severTail,
    createRenderer,
  };
}
