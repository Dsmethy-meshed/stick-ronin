/**
 * Stick Rōnin 3D — GPU Bone Animation Texture (BAT) Crowd Renderer
 *
 * Pre-bakes procedural zombie walk/run cycles (11 rigid bone matrices × N frames × V variants)
 * into a tiny RGBA Float DataTexture (~45 KB VRAM), allowing 200–320 distant or horde zombies
 * to render in 1 single InstancedMesh draw call on LOD2 (396 verts) with ZERO per-zombie CPU
 * skeleton or IK math.
 */

export const SEGS = [
  [3, 2],
  [2, 1],
  [1, 0],
  [1, 4, [2, 1]],
  [4, 5],
  [1, 6, [2, 1]],
  [6, 7],
  [3, 8, [3, 2]],
  [8, 9],
  [3, 10, [3, 2]],
  [10, 11],
];

const NS = SEGS.length;
export const TEX_WIDTH = NS * 4; // 44 texels wide (4 RGBA columns per 4x4 matrix × 11 segments)

const POLE_LIMB = {
  3: [0, 4, 5, 0, 0, -1],
  4: [0, 4, 5, 0, 0, -1],
  5: [1, 6, 7, 0, 0, -1],
  6: [1, 6, 7, 0, 0, -1],
  7: [2, 8, 9, 0, 0, 1],
  8: [2, 8, 9, 0, 0, 1],
  9: [3, 10, 11, 0, 0, 1],
  10: [3, 10, 11, 0, 0, 1],
};

function segKey(a, b) {
  return a < b ? `${a}-${b}` : `${b}-${a}`;
}

// Minimal pure-JS 3D math so baking is deterministic and unit-testable without DOM/WebGL
function vSub(a, b) {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}
function vLen(v) {
  return Math.hypot(v[0], v[1], v[2]);
}
function vDot(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}
function vCross(a, b) {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}
function qFromUnitVectors(a, b) {
  let r = vDot(a, b) + 1;
  let x, y, z, w;
  if (r < 1e-6) {
    r = 0;
    if (Math.abs(a[0]) > Math.abs(a[2])) {
      x = -a[1];
      y = a[0];
      z = 0;
    } else {
      x = 0;
      y = -a[2];
      z = a[1];
    }
    w = 0;
  } else {
    x = a[1] * b[2] - a[2] * b[1];
    y = a[2] * b[0] - a[0] * b[2];
    z = a[0] * b[1] - a[1] * b[0];
    w = r;
  }
  const l = Math.hypot(x, y, z, w) || 1;
  return [x / l, y / l, z / l, w / l];
}
function qFromAxisAngle(ax, ang) {
  const half = ang * 0.5;
  const s = Math.sin(half);
  return [ax[0] * s, ax[1] * s, ax[2] * s, Math.cos(half)];
}
function qMul(a, b) {
  const ax = a[0], ay = a[1], az = a[2], aw = a[3];
  const bx = b[0], by = b[1], bz = b[2], bw = b[3];
  return [
    aw * bx + ax * bw + ay * bz - az * by,
    aw * by - ax * bz + ay * bw + az * bx,
    aw * bz + ax * by - ay * bx + az * bw,
    aw * bw - ax * bx - ay * by - az * bz,
  ];
}
function qRot(q, v) {
  const qx = q[0], qy = q[1], qz = q[2], qw = q[3];
  const vx = v[0], vy = v[1], vz = v[2];
  const tx = 2 * (qy * vz - qz * vy);
  const ty = 2 * (qz * vx - qx * vz);
  const tz = 2 * (qx * vy - qy * vx);
  return [
    vx + qw * tx + (qy * tz - qz * ty),
    vy + qw * ty + (qz * tx - qx * tz),
    vz + qw * tz + (qx * ty - qy * tx),
  ];
}
function qToMat3(q) {
  const x = q[0], y = q[1], z = q[2], w = q[3];
  const x2 = x + x, y2 = y + y, z2 = z + z;
  const xx = x * x2, xy = x * y2, xz = x * z2;
  const yy = y * y2, yz = y * z2, zz = z * z2;
  const wx = w * x2, wy = w * y2, wz = w * z2;
  // column-major 3x3: [m00,m10,m20, m01,m11,m21, m02,m12,m22]
  return [
    1 - (yy + zz), xy + wz, xz - wy,
    xy - wz, 1 - (xx + zz), yz + wx,
    xz + wy, yz - wx, 1 - (xx + yy),
  ];
}

function toVec3Arr(v) {
  return Array.isArray(v) ? v : [v.x, v.y, v.z];
}

/**
 * Bake the 11 rigid bone 4x4 matrices for a single local-space pose J[0..11]
 * into `out` starting at float index `rowFloatOffset` (row * 44 * 4).
 */
export function bakeFrameMatrices({ RJ, roots, K = 1.96, smin = 0.65, smax = 1.6 }, J, out, rowFloatOffset) {
  const rjArr = RJ.map(toVec3Arr);
  const rootMap = {};
  if (Array.isArray(roots)) {
    for (let si = 0; si < NS; si++) {
      if (roots[si]) rootMap[si] = toVec3Arr(roots[si]);
    }
  } else if (roots) {
    for (let si = 0; si < NS; si++) {
      const [a, b, par] = SEGS[si];
      if (par && roots[segKey(a, b)]) rootMap[si] = toVec3Arr(roots[segKey(a, b)]);
    }
  }

  const limAnchors = [null, null, null, null];

  for (let si = 0; si < NS; si++) {
    const [a, b, par] = SEGS[si];
    const off = rowFloatOffset + si * 16;
    let ra;
    let anchor;

    if (par && rootMap[si]) {
      const pa = rjArr[par[0]];
      const pb = rjArr[par[1]];
      const ja = J[par[0]];
      const jb = J[par[1]];
      const d0 = vSub(pb, pa);
      const l0p = vLen(d0) || 1e-4;
      const d1 = vSub(jb, ja);
      const l1p = vLen(d1) || 1e-4;
      const pq = qFromUnitVectors(
        [d0[0] / l0p, d0[1] / l0p, d0[2] / l0p],
        [d1[0] / l1p, d1[1] / l1p, d1[2] / l1p]
      );
      ra = rootMap[si];
      const rel = qRot(pq, vSub(ra, pa));
      anchor = [ja[0] + rel[0] * K, ja[1] + rel[1] * K, ja[2] + rel[2] * K];
    } else {
      ra = rjArr[a];
      anchor = [J[a][0], J[a][1], J[a][2]];
    }

    if (si === 3 || si === 5 || si === 7 || si === 9) {
      limAnchors[(si - 3) >> 1] = anchor;
    }

    const da = vSub(rjArr[b], ra);
    const l0 = vLen(da) || 1e-4;
    const ua = [da[0] / l0, da[1] / l0, da[2] / l0];
    const dd = vSub(J[b], anchor);
    const l1 = vLen(dd) || 1e-4;
    const ud = [dd[0] / l1, dd[1] / l1, dd[2] / l1];

    let q = qFromUnitVectors(ua, ud);

    const pl = POLE_LIMB[si];
    if (pl && limAnchors[pl[0]]) {
      const j0 = limAnchors[pl[0]];
      const j1 = J[pl[1]];
      const j2 = J[pl[2]];
      const u = [
        j1[0] - (j0[0] + j2[0]) * 0.5,
        j1[1] - (j0[1] + j2[1]) * 0.5,
        j1[2] - (j0[2] + j2[2]) * 0.5,
      ];
      const bend = vLen(u);
      if (bend > 0.025) {
        const udot = vDot(u, ud);
        const up = [u[0] - ud[0] * udot, u[1] - ud[1] * udot, u[2] - ud[2] * udot];
        const ul = vLen(up);
        if (ul > 0.02) {
          const un = [up[0] / ul, up[1] / ul, up[2] / ul];
          const rv = qRot(q, [pl[3], pl[4], pl[5]]);
          const vdot = vDot(rv, ud);
          const vp = [rv[0] - ud[0] * vdot, rv[1] - ud[1] * vdot, rv[2] - ud[2] * vdot];
          const vl = vLen(vp);
          if (vl > 0.02) {
            const vn = [vp[0] / vl, vp[1] / vl, vp[2] / vl];
            const wv = vCross(vn, un);
            const ang = Math.atan2(vDot(wv, ud), Math.max(-1, Math.min(1, vDot(vn, un))));
            const blend = Math.min(1, (bend - 0.025) / 0.12) * 0.88;
            q = qMul(qFromAxisAngle(ud, ang * blend), q);
          }
        }
      }
    }

    const f = Math.min(smax, Math.max(smin, l1 / (l0 * K)));
    const r3 = qToMat3(q);
    // Apply uniform scale K
    let m00 = r3[0] * K, m10 = r3[1] * K, m20 = r3[2] * K;
    let m01 = r3[3] * K, m11 = r3[4] * K, m21 = r3[5] * K;
    let m02 = r3[6] * K, m12 = r3[7] * K, m22 = r3[8] * K;

    // Pre-multiply stretch along bone axis ud if needed
    if (Math.abs(f - 1) > 0.02) {
      const g = f - 1;
      const ux = ud[0], uy = ud[1], uz = ud[2];
      const s00 = 1 + g * ux * ux, s01 = g * ux * uy, s02 = g * ux * uz;
      const s10 = g * uy * ux,     s11 = 1 + g * uy * uy, s12 = g * uy * uz;
      const s20 = g * uz * ux,     s21 = g * uz * uy,     s22 = 1 + g * uz * uz;
      const n00 = s00 * m00 + s01 * m10 + s02 * m20;
      const n10 = s10 * m00 + s11 * m10 + s12 * m20;
      const n20 = s20 * m00 + s21 * m10 + s22 * m20;
      const n01 = s00 * m01 + s01 * m11 + s02 * m21;
      const n11 = s10 * m01 + s11 * m11 + s12 * m21;
      const n21 = s20 * m01 + s21 * m11 + s22 * m21;
      const n02 = s00 * m02 + s01 * m12 + s02 * m22;
      const n12 = s10 * m02 + s11 * m12 + s12 * m22;
      const n22 = s20 * m02 + s21 * m12 + s22 * m22;
      m00 = n00; m10 = n10; m20 = n20;
      m01 = n01; m11 = n11; m21 = n21;
      m02 = n02; m12 = n12; m22 = n22;
    }

    // Translation: anchor - M * ra
    const tx = anchor[0] - (m00 * ra[0] + m01 * ra[1] + m02 * ra[2]);
    const ty = anchor[1] - (m10 * ra[0] + m11 * ra[1] + m12 * ra[2]);
    const tz = anchor[2] - (m20 * ra[0] + m21 * ra[1] + m22 * ra[2]);

    out[off + 0] = m00; out[off + 1] = m10; out[off + 2] = m20; out[off + 3] = 0;
    out[off + 4] = m01; out[off + 5] = m11; out[off + 6] = m21; out[off + 7] = 0;
    out[off + 8] = m02; out[off + 9] = m12; out[off + 10] = m22; out[off + 11] = 0;
    out[off + 12] = tx; out[off + 13] = ty; out[off + 14] = tz; out[off + 15] = 1;
  }
}

/**
 * Bake `variants × frames` rows of zombie walk/run poses into a flat Float32Array
 * suitable for a `44 × (variants * frames)` RGBA Float DataTexture.
 */
export function buildCrowdAtlas(rigInfo, samplePoseFn, frames = 32, variants = 2) {
  const totalRows = frames * variants;
  const data = new Float32Array(TEX_WIDTH * totalRows * 4);
  for (let v = 0; v < variants; v++) {
    for (let f = 0; f < frames; f++) {
      const phase = (f / frames) * Math.PI * 2;
      const J = samplePoseFn(phase, v);
      const row = v * frames + f;
      bakeFrameMatrices(rigInfo, J, data, row * TEX_WIDTH * 4);
    }
  }
  return { data, width: TEX_WIDTH, height: totalRows, frames, variants };
}

/**
 * Runtime GPU BAT Crowd Renderer bound to Three.js + ZM.
 */
export function createCrowd({
  THREE,
  scene,
  ZM,
  frames = 32,
  variants = 2,
  maxInstances = 320,
} = {}) {
  let ready = false;
  let lodLevel = -1;
  let mesh = null;
  let outline = null;
  let animAttr = null;
  let batTex = null;
  let batData = null;
  let mat = null;
  let omat = null;
  let count = 0;
  let inkOn = false;
  const uTime = { value: 0 };
  const totalRows = frames * variants;

  function disposeMeshes() {
    if (mesh) {
      scene.remove(mesh);
      mesh.geometry.dispose();
      mesh = null;
    }
    if (outline) {
      scene.remove(outline);
      outline = null;
    }
  }

  function buildGeometry(srcGeo) {
    const g = srcGeo.clone();
    // Strip ZM-specific per-instance attributes if present
    if (g.getAttribute('zmBody')) g.deleteAttribute('zmBody');
    if (g.getAttribute('zmDis')) g.deleteAttribute('zmDis');
    animAttr = new THREE.InstancedBufferAttribute(new Float32Array(maxInstances * 3), 3);
    animAttr.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('zcAnim', animAttr);
    return g;
  }

  function ensureMaterials() {
    if (mat) return;
    const iu = typeof window !== 'undefined' && window.INKS
      ? window.INKS.u
      : {
          wModel: { value: 0.028 },
          outCol: { value: new THREE.Color(0x0e0c0b) },
        };

    const patchVS = (vs) =>
      vs
        .replace(
          '#include <common>',
          `#include <common>
uniform sampler2D zcBat;
uniform float zcTime;
uniform float zcRows;
uniform float zcFrames;
attribute vec3 zmSeg;
attribute vec3 zcAnim;
mat4 zcM(float seg, float row){
  float y = (row + 0.5) / zcRows;
  float x = seg * 4.0;
  return mat4(
    texture2D(zcBat, vec2((x + 0.5) / ${TEX_WIDTH}.0, y)),
    texture2D(zcBat, vec2((x + 1.5) / ${TEX_WIDTH}.0, y)),
    texture2D(zcBat, vec2((x + 2.5) / ${TEX_WIDTH}.0, y)),
    texture2D(zcBat, vec2((x + 3.5) / ${TEX_WIDTH}.0, y))
  );
}`
        )
        .replace(
          '#include <beginnormal_vertex>',
          `float zcF = mod(zcTime * zcAnim.y + zcAnim.x, zcFrames);
float zcRow = zcAnim.z + floor(zcF);
mat4 zcBM = zcM(zmSeg.x, zcRow);
vec3 objectNormal = normalize(mat3(zcBM) * normal + 1e-6);
#ifdef USE_TANGENT
vec3 objectTangent = vec3(tangent.xyz);
#endif`
        )
        .replace(
          '#include <begin_vertex>',
          `vec3 transformed = (zcBM * vec4(position, 1.0)).xyz;`
        );

    mat = new THREE.MeshLambertMaterial({
      color: 0xffffff,
      emissive: new THREE.Color(0.08, 0.08, 0.08),
      side: THREE.DoubleSide,
    });
    mat.customProgramCacheKey = () => 'srCrowdBat' + totalRows;
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.zcBat = { value: batTex };
      sh.uniforms.zcTime = uTime;
      sh.uniforms.zcRows = { value: totalRows };
      sh.uniforms.zcFrames = { value: frames };
      sh.vertexShader = patchVS(sh.vertexShader);
    };

    omat = new THREE.MeshLambertMaterial({
      color: 0x000000,
      side: THREE.BackSide,
    });
    omat.customProgramCacheKey = () => 'srCrowdBatOut' + totalRows;
    omat.onBeforeCompile = (sh) => {
      sh.uniforms.zcBat = { value: batTex };
      sh.uniforms.zcTime = uTime;
      sh.uniforms.zcRows = { value: totalRows };
      sh.uniforms.zcFrames = { value: frames };
      sh.uniforms.zcOW = iu.wModel;
      sh.uniforms.zcOC = iu.outCol;
      sh.vertexShader = patchVS(sh.vertexShader)
        .replace('#include <common>', '#include <common>\nuniform float zcOW;')
        .replace(
          '#include <morphtarget_vertex>',
          'transformed += objectNormal * zcOW;\n#include <morphtarget_vertex>'
        );
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform vec3 zcOC;')
        .replace('#include <fog_fragment>', 'gl_FragColor.rgb = zcOC;\n#include <fog_fragment>');
    };
  }

  function tryInit(samplePoseFn) {
    if (!ZM || !ZM.ready || !ZM.parts || !ZM.parts.length) return false;
    const targetLod = ZM.parts.length - 1;
    if (ready && lodLevel === targetLod) return true;

    if (!batTex) {
      const atlas = buildCrowdAtlas(
        { RJ: ZM.RJ, roots: ZM.roots, K: ZM.K, smin: ZM.smin, smax: ZM.smax },
        samplePoseFn,
        frames,
        variants
      );
      batData = atlas.data;
      batTex = new THREE.DataTexture(
        atlas.data,
        atlas.width,
        atlas.height,
        THREE.RGBAFormat,
        THREE.FloatType
      );
      batTex.colorSpace = THREE.NoColorSpace;
      batTex.magFilter = THREE.NearestFilter;
      batTex.minFilter = THREE.NearestFilter;
      batTex.needsUpdate = true;
    }

    ensureMaterials();
    disposeMeshes();

    const g = buildGeometry(ZM.parts[targetLod].g);
    mesh = new THREE.InstancedMesh(g, mat, maxInstances);
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.instanceColor = new THREE.InstancedBufferAttribute(
      new Float32Array(maxInstances * 3),
      3
    );
    mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
    mesh.count = 0;
    mesh.visible = false;
    scene.add(mesh);

    outline = new THREE.InstancedMesh(g, omat, maxInstances);
    outline.frustumCulled = false;
    outline.instanceMatrix = mesh.instanceMatrix; // share transforms directly (zero extra copy!)
    outline.count = 0;
    outline.visible = false;
    scene.add(outline);

    lodLevel = targetLod;
    ready = true;
    return true;
  }

  function begin(timeSec, inkActive) {
    count = 0;
    uTime.value = timeSec || 0;
    inkOn = !!inkActive;
  }

  function add(x, y, z, yaw, scale, phaseRad, speedFps, variantIdx, col) {
    if (!ready || count >= maxInstances) return false;
    const i = count++;
    const s = scale || 1;
    const c = Math.cos(yaw || 0) * s;
    const sn = Math.sin(yaw || 0) * s;

    // Column-major 4x4: T(x,y,z) * Ry(yaw) * S(s)
    const M = mesh.instanceMatrix.array;
    const o = i * 16;
    M[o + 0] = c;   M[o + 1] = 0; M[o + 2] = -sn; M[o + 3] = 0;
    M[o + 4] = 0;   M[o + 5] = s; M[o + 6] = 0;   M[o + 7] = 0;
    M[o + 8] = sn;  M[o + 9] = 0; M[o + 10] = c;  M[o + 11] = 0;
    M[o + 12] = x;  M[o + 13] = y; M[o + 14] = z; M[o + 15] = 1;

    const A = animAttr.array;
    const ao = i * 3;
    // phaseRad in radians -> frame offset in [0, frames)
    const fOff = (((phaseRad || 0) / (Math.PI * 2)) * frames) % frames;
    A[ao + 0] = fOff < 0 ? fOff + frames : fOff;
    A[ao + 1] = speedFps == null ? frames * 1.15 : speedFps;
    A[ao + 2] = ((variantIdx || 0) % variants) * frames;

    const C = mesh.instanceColor.array;
    const cr = col ? col.r : 0.49;
    const cg = col ? col.g : 0.55;
    const cb = col ? col.b : 0.42;
    C[ao + 0] = cr;
    C[ao + 1] = cg;
    C[ao + 2] = cb;
    return true;
  }

  /** Matriz 4×4 (por columnas) de un tramo del último zombi añadido: la misma cuenta que hace el sombreador. La usan los ojos (mist.js). */
  const segM = new Float32Array(16);
  function segMatrix(seg) {
    if (!count || !batData) return null;
    const i = count - 1, a = animAttr.array, f = ((uTime.value * a[i * 3 + 1] + a[i * 3]) % frames + frames) % frames;
    const b = ((a[i * 3 + 2] + Math.floor(f)) * TEX_WIDTH + seg * 4) * 4, M = mesh.instanceMatrix.array, m = i * 16;
    for (let c = 0; c < 4; c++)
      for (let r = 0; r < 4; r++) segM[c * 4 + r] = M[m + r] * batData[b + c * 4] + M[m + 4 + r] * batData[b + c * 4 + 1] + M[m + 8 + r] * batData[b + c * 4 + 2] + M[m + 12 + r] * batData[b + c * 4 + 3];
    return segM;
  }

  function end() {
    if (!ready || !mesh) return;
    const gl = inkOn
      ? (typeof window !== 'undefined' && window.INKS ? window.INKS.v.eGlow : 0.015)
      : 0.1;
    mat.emissive.setScalar(gl);
    mesh.count = count;
    mesh.visible = count > 0;
    // Disable outline on massive crowds (> 140) to halve mobile GPU fill-rate
    outline.count = count;
    outline.visible = inkOn && count > 0 && count <= 140;
    if (count > 0) {
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor.needsUpdate = true;
      animAttr.needsUpdate = true;
    }
  }

  function stats() {
    return {
      ready,
      count,
      maxInstances,
      lodLevel,
      frames,
      variants,
      texBytes: TEX_WIDTH * totalRows * 16,
    };
  }

  return {
    get ready() {
      return ready;
    },
    get count() {
      return count;
    },
    tryInit,
    begin,
    add,
    segMatrix,
    end,
    stats,
  };
}

export const DEFAULT_GAIT_COUNT = 6;

/**
 * 6 distinct procedural zombie/horde walk & chase gaits (local 7-target pose -> 12 joints).
 * Returns raw 7 targets { head, neck, pel, hL, hR, fL, fR } for a given cycle phase (0..2π)
 * and gait variant (0..5):
 *   0: Shambler clásico (encorvado, brazos adelantados, balanceo lateral)
 *   1: Runner agresivo (sprint inclinado hacia delante, zancada larga)
 *   2: Cojera izquierda (asimetría, cadera cae en apoyo izq., brazo dcho. caído)
 *   3: Cojera derecha (asimetría inversa, cabeza ladeada)
 *   4: Pesado / Oni-like (paso ancho, rebote marcado, brazos en garra)
 *   5: Frenético / Berserk (pasos rápidos, cabeza adelantada, brazos buscando agarrar)
 */
export function sampleProceduralGaitTargets(ph, variant = 0) {
  const v = ((variant | 0) % DEFAULT_GAIT_COUNT + DEFAULT_GAIT_COUNT) % DEFAULT_GAIT_COUNT;
  const s = Math.sin(ph);
  const c = Math.cos(ph);
  const s2 = Math.sin(ph + Math.PI);
  const c2 = Math.cos(ph + Math.PI);
  const liftL = Math.max(0, c);
  const liftR = Math.max(0, c2);

  if (v === 1) {
    // Runner agresivo: inclinado hacia delante, zancada amplia, brazos bombeando
    const bob = Math.abs(s) * 0.065;
    const sw = Math.sin(ph * 0.5) * 0.04;
    return {
      pel: [sw * 0.3, 0.84 - bob, 0.06],
      neck: [sw, 1.31 - bob, 0.36],
      head: [sw * 1.1, 1.42 - bob, 0.49],
      fL: [-0.14, liftL * 0.19, s * 0.42 + 0.04],
      fR: [0.14, liftR * 0.19, s2 * 0.42 + 0.04],
      hL: [-0.24, 1.02 + Math.max(0, s2) * 0.14, s2 * 0.34 + 0.12],
      hR: [0.24, 1.02 + Math.max(0, s) * 0.14, s * 0.34 + 0.12],
    };
  }
  if (v === 2) {
    // Cojera izquierda: arrastra pierna izquierda, cadera cae en cada paso
    const limp = Math.max(0, s);
    const bob = limp * 0.1;
    const tilt = 0.08 + limp * 0.08;
    return {
      pel: [tilt * 0.4, 0.86 - bob, 0],
      neck: [tilt * 1.2, 1.36 - bob, 0.24],
      head: [tilt * 1.6, 1.47 - bob, 0.34],
      fL: [-0.18, liftL * 0.05, s * 0.16 - 0.08],
      fR: [0.15, liftR * 0.18, s2 * 0.36 + 0.06],
      hL: [-0.22, 1.32 + s * 0.06, 0.58],
      hR: [0.28, 0.78 - limp * 0.06, 0.14 + s * 0.12],
    };
  }
  if (v === 3) {
    // Cojera derecha: asimetría inversa con cabeza ladeada
    const limp = Math.max(0, s2);
    const bob = limp * 0.095;
    const tilt = -(0.08 + limp * 0.08);
    return {
      pel: [tilt * 0.4, 0.86 - bob, 0],
      neck: [tilt * 1.2, 1.36 - bob, 0.22],
      head: [tilt * 1.7, 1.46 - bob, 0.33],
      fL: [-0.15, liftL * 0.18, s * 0.36 + 0.06],
      fR: [0.18, liftR * 0.05, s2 * 0.16 - 0.08],
      hL: [-0.28, 0.8 - limp * 0.05, 0.14 + s2 * 0.12],
      hR: [0.22, 1.34 + s2 * 0.06, 0.58],
    };
  }
  if (v === 4) {
    // Pesado / Oni-like: paso ancho y contundente, brazos abiertos en garra
    const bob = Math.abs(s) * 0.075;
    const sw = s * 0.09;
    return {
      pel: [sw * 0.45, 0.87 - bob, -0.02],
      neck: [sw * 0.9, 1.38 - bob, 0.2],
      head: [sw, 1.5 - bob, 0.28],
      fL: [-0.21, liftL * 0.15, s * 0.28],
      fR: [0.21, liftR * 0.15, s2 * 0.28],
      hL: [-0.34, 1.18 + s2 * 0.1, 0.44 + s2 * 0.12],
      hR: [0.34, 1.18 + s * 0.1, 0.44 + s * 0.12],
    };
  }
  if (v === 5) {
    // Frenético / Berserk: cabeza adelantada, brazos altos buscando agarrar
    const bob = Math.abs(s) * 0.05;
    const j = Math.sin(ph * 2) * 0.03;
    return {
      pel: [j, 0.85 - bob, 0.04],
      neck: [j * 1.5, 1.34 - bob, 0.32],
      head: [j * 2, 1.45 - bob, 0.44],
      fL: [-0.15, liftL * 0.17, s * 0.34],
      fR: [0.15, liftR * 0.17, s2 * 0.34],
      hL: [-0.22, 1.52 + s * 0.16, 0.56 + c * 0.08],
      hR: [0.22, 1.52 + s2 * 0.16, 0.56 + c2 * 0.08],
    };
  }
  // 0: Shambler clásico
  const bob = Math.abs(s) * 0.05;
  const sw = Math.sin(ph * 0.5) * 0.055;
  return {
    pel: [sw * 0.3, 0.9 - bob, 0],
    neck: [sw, 1.36 - bob, 0.32],
    head: [sw * 1.2, 1.45 - bob, 0.45],
    fL: [-0.15, liftL * 0.13, s * 0.32],
    fR: [0.15, liftR * 0.13, s2 * 0.32],
    hL: [-0.17, 1.34 + s * 0.05, 0.6],
    hR: [0.17, 1.3 - s * 0.05, 0.62],
  };
}

if (typeof globalThis !== 'undefined') {
  globalThis.SRCrowd = {
    SEGS,
    TEX_WIDTH,
    DEFAULT_GAIT_COUNT,
    sampleProceduralGaitTargets,
    bakeFrameMatrices,
    buildCrowdAtlas,
    createCrowd,
  };
}
