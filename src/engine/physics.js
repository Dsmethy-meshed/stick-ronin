/**
 * Stick Rōnin 3D — Rewritten 3D Physics & Collision Engine
 *
 * Pure, zero-DOM, deterministic 3D AABB collision & spatial hash engine.
 * Preserves exact Stick Rōnin movement feel (DT = 1/60, G = 24, step-up 0.62m)
 * while eliminating:
 *  - High-speed tunneling through thin 0.3m–0.5m platforms/bridges and walls (adaptive CCD substeps)
 *  - X-before-Z corner snagging and wrong wall normals along multi-box seams (min-penetration solver)
 *  - Stale spatial grid bugs when switching between maps with identical BOXES.length
 *  - Discrete 12-sample LOS holes (exact Kay-Kajiya 3D slab ray-vs-AABB intersection)
 *  - Ragdoll corner jitter and thin-roof fall-through (sphere-vs-AABB closest-point + swept floor)
 *  - Flying corpses and severed limbs passing through solid Edo buildings / Sakura trunks
 */

const BC = 2.0;
const BM = 2.5;
const MAX_SUBSTEP_DISP = 0.2;
const MAX_SUBSTEPS = 6;
const STEP_UP_MARKED = 0.62;
const PUSH_MAX = 0.3; /* lo más que un choque puede apartar un cuerpo que estaba libre, además de lo andado */
const STEP_UP_SEAM = 0.05;
const EPS = 1e-5;
/* Camino de los enemigos: casillas de medio metro, lo que saben subir de un salto, lo que bajan sin caer rodando y hueco mínimo bajo techo */
const NAV_C = 0.5;
const NAV_UP = 1.2;
const NAV_DOWN = 0.55;
const NAV_DROP = 4.5;
const NAV_DROPC = 16;
const NAV_HEAD = 1.9;
const NAV_PAD = 0.25;
const NAV_MAX = 240;
const NAV_NONE = -1000;

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function cellKey(i, j) {
  return (i + 16384) * 32768 + (j + 16384);
}

/**
 * Exact Kay-Kajiya 3D segment-vs-AABB intersection test.
 * Returns true if segment `a -> b` (open ends t in (0.001, 0.999)) intersects box `b`.
 */
export function rayBoxIntersect(ax, ay, az, dx, dy, dz, b) {
  let tmin = 0.001;
  let tmax = 0.999;

  // X slab
  if (Math.abs(dx) < 1e-8) {
    if (ax <= b.x0 || ax >= b.x1) return false;
  } else {
    const inv = 1 / dx;
    let t1 = (b.x0 - ax) * inv;
    let t2 = (b.x1 - ax) * inv;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    if (t1 > tmin) tmin = t1;
    if (t2 < tmax) tmax = t2;
    if (tmin >= tmax) return false;
  }

  // Y slab
  if (Math.abs(dy) < 1e-8) {
    if (ay <= b.y0 || ay >= b.y1) return false;
  } else {
    const inv = 1 / dy;
    let t1 = (b.y0 - ay) * inv;
    let t2 = (b.y1 - ay) * inv;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    if (t1 > tmin) tmin = t1;
    if (t2 < tmax) tmax = t2;
    if (tmin >= tmax) return false;
  }

  // Z slab
  if (Math.abs(dz) < 1e-8) {
    if (az <= b.z0 || az >= b.z1) return false;
  } else {
    const inv = 1 / dz;
    let t1 = (b.z0 - az) * inv;
    let t2 = (b.z1 - az) * inv;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    if (t1 > tmin) tmin = t1;
    if (t2 < tmax) tmax = t2;
    if (tmin >= tmax) return false;
  }

  return tmin < tmax;
}

/**
 * True closest-point sphere-vs-AABB resolution for Verlet ragdoll joints.
 */
export function sphereBoxResolve(p, b) {
  const r = p.r;
  const vx = p.x - p.px;
  const vy = p.y - p.py;
  const vz = p.z - p.pz;

  // Swept downward roof capture: prevents fast-falling ragdoll joints from tunneling through thin 0.3–0.5m roofs
  if (
    p.py >= b.y1 - 0.04 &&
    p.y < b.y1 + r &&
    p.x > b.x0 - r &&
    p.x < b.x1 + r &&
    p.z > b.z0 - r &&
    p.z < b.z1 + r
  ) {
    p.y = b.y1 + r;
    p.py = p.y + vy * 0.3;
    p.px = p.x - vx * 0.72;
    p.pz = p.z - vz * 0.72;
    return true;
  }

  // Closest point on AABB to sphere center
  const cx = clamp(p.x, b.x0, b.x1);
  const cy = clamp(p.y, b.y0, b.y1);
  const cz = clamp(p.z, b.z0, b.z1);

  const dx = p.x - cx;
  const dy = p.y - cy;
  const dz = p.z - cz;
  const distSq = dx * dx + dy * dy + dz * dz;

  if (distSq >= r * r) return false;

  if (distSq > 1e-10) {
    const dist = Math.sqrt(distSq);
    const nx = dx / dist;
    const ny = dy / dist;
    const nz = dz / dist;
    const pen = r - dist;
    p.x += nx * pen;
    p.y += ny * pen;
    p.z += nz * pen;

    if (ny > 0.65) {
      p.py = p.y + vy * 0.3;
      p.px = p.x - vx * 0.72;
      p.pz = p.z - vz * 0.72;
    } else if (ny < -0.65) {
      p.py = p.y + vy * 0.3;
    } else {
      const vn = vx * nx + vy * ny + vz * nz;
      if (vn < 0) {
        p.px = p.x - (vx - 1.3 * vn * nx);
        p.pz = p.z - (vz - 1.3 * vn * nz);
      }
    }
    return true;
  }

  // Center is deeply inside box: push out along minimum face penetration
  const pL = p.x - (b.x0 - r);
  const pR = b.x1 + r - p.x;
  const pD = p.y - (b.y0 - r);
  const pU = b.y1 + r - p.y;
  const pB = p.z - (b.z0 - r);
  const pF = b.z1 + r - p.z;

  let minP = pU;
  let axis = 3;
  if (pD < minP) { minP = pD; axis = 2; }
  if (pL < minP) { minP = pL; axis = 0; }
  if (pR < minP) { minP = pR; axis = 1; }
  if (pB < minP) { minP = pB; axis = 4; }
  if (pF < minP) { minP = pF; axis = 5; }

  if (axis === 3) {
    p.y = b.y1 + r;
    p.py = p.y + vy * 0.3;
    p.px = p.x - vx * 0.72;
    p.pz = p.z - vz * 0.72;
  } else if (axis === 2) {
    p.y = b.y0 - r;
    p.py = p.y + vy * 0.3;
  } else if (axis === 0) {
    p.x = b.x0 - r;
    p.px = p.x + vx * 0.3;
  } else if (axis === 1) {
    p.x = b.x1 + r;
    p.px = p.x + vx * 0.3;
  } else if (axis === 4) {
    p.z = b.z0 - r;
    p.pz = p.z + vz * 0.3;
  } else {
    p.z = b.z1 + r;
    p.pz = p.z + vz * 0.3;
  }
  return true;
}

/**
 * Creates a self-contained physics world bound to dynamic getters for BOXES, GROUND, and BOUND.
 */
export function createWorld(getBoxes, getGround, getBound) {
  const cellCache = new Map();
  let cachedRef = null;
  let cachedLen = -1;
  let cachedFirst = null;
  let cachedLast = null;
  let dirty = true;
  let stampSeq = 0;
  let navH = null;
  let navD = null;
  let navQ = null;
  let navP = null;
  let navT = null; /* techo de cada casilla */
  let navN = 0;
  let navO = 0;
  let navS = -1;
  /* cálculo a medias (se reparte entre fotogramas) */
  let navJ = -1;
  let navJD = null;
  let navJP = null;
  let navHead = 0;
  let navTail = 0;
  let navDrop = false;
  let navSl = [];
  let navCur = 0;
  let navNb = null; /* por casilla: sus 8 vecinas (-1 = no se pasa, -2 = sin calcular) */
  let navDr = null; /* por casilla: las 8 a las que alguien se deja caer desde arriba */

  // Reusable scratch buffers to avoid GC pressure during 60Hz gameplay
  const scratchMove = [];
  const scratchQuery = [];
  const scratchLos = [];

  function ensureFresh() {
    const boxes = getBoxes();
    const len = boxes.length;
    const first = len > 0 ? boxes[0] : null;
    const last = len > 0 ? boxes[len - 1] : null;
    if (
      dirty ||
      boxes !== cachedRef ||
      len !== cachedLen ||
      first !== cachedFirst ||
      last !== cachedLast
    ) {
      cellCache.clear();
      navH = null;
      cachedRef = boxes;
      cachedLen = len;
      cachedFirst = first;
      cachedLast = last;
      dirty = false;
    }
    return boxes;
  }

  function invalidate() {
    dirty = true;
    navH = null;
    cellCache.clear();
  }

  /**
   * Returns cached list of boxes within BC + 2*BM around cell (x, z), in BOXES order.
   */
  function near(x, z) {
    const boxes = ensureFresh();
    if (!(x === x && z === z)) return boxes;
    const i = Math.floor(x / BC);
    const j = Math.floor(z / BC);
    if (i < -16000 || i > 16000 || j < -16000 || j > 16000) return boxes;
    const k = cellKey(i, j);
    let list = cellCache.get(k);
    if (!list) {
      const x0 = i * BC - BM;
      const x1 = x0 + BC + 2 * BM;
      const z0 = j * BC - BM;
      const z1 = z0 + BC + 2 * BM;
      list = [];
      for (let idx = 0; idx < boxes.length; idx++) {
        const b = boxes[idx];
        if (b.x1 > x0 && b.x0 < x1 && b.z1 > z0 && b.z0 < z1) {
          list.push(b);
        }
      }
      cellCache.set(k, list);
    }
    return list;
  }

  /**
   * Zero-alloc stamp-deduplicated spatial query over an arbitrary XZ rectangle.
   */
  function queryRegion(x0, z0, x1, z1, out) {
    const boxes = ensureFresh();
    out.length = 0;
    if (!(x0 === x0 && z0 === z0 && x1 === x1 && z1 === z1)) {
      for (let i = 0; i < boxes.length; i++) out.push(boxes[i]);
      return out;
    }
    const ix0 = Math.floor(x0 / BC);
    const ix1 = Math.floor(x1 / BC);
    const iz0 = Math.floor(z0 / BC);
    const iz1 = Math.floor(z1 / BC);

    // Fast path: single cell
    if (ix0 === ix1 && iz0 === iz1) {
      const list = near(x0, z0);
      for (let i = 0; i < list.length; i++) out.push(list[i]);
      return out;
    }

    // If region spans too many cells, linear scan is faster than hashing 100+ cells
    if ((ix1 - ix0 + 1) * (iz1 - iz0 + 1) > 36) {
      for (let i = 0; i < boxes.length; i++) {
        const b = boxes[i];
        if (b.x1 > x0 && b.x0 < x1 && b.z1 > z0 && b.z0 < z1) out.push(b);
      }
      return out;
    }

    const st = ++stampSeq;
    for (let ix = ix0; ix <= ix1; ix++) {
      for (let iz = iz0; iz <= iz1; iz++) {
        const list = near(ix * BC + 0.5, iz * BC + 0.5);
        for (let k = 0; k < list.length; k++) {
          const b = list[k];
          if (b._pSt !== st) {
            b._pSt = st;
            if (b.x1 > x0 && b.x0 < x1 && b.z1 > z0 && b.z0 < z1) {
              out.push(b);
            }
          }
        }
      }
    }
    return out;
  }

  function pointBox(x, y, z, ignoreBox) {
    const list = near(x, z);
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      if (b === ignoreBox) continue;
      if (x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1 && z > b.z0 && z < b.z1) {
        return b;
      }
    }
    return null;
  }

  function boxAt(x0, y0, z0, x1, y1, z1, ignoreBox) {
    const list = queryRegion(x0, z0, x1, z1, scratchQuery);
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      if (b === ignoreBox) continue;
      if (x1 > b.x0 && x0 < b.x1 && y1 > b.y0 && y0 < b.y1 && z1 > b.z0 && z0 < b.z1) {
        return b;
      }
    }
    return null;
  }

  function groundAt(x, y, z, maxUp = 0.55) {
    const ground = getGround ? getGround() : null;
    let best = 0;
    const list = near(x, z);
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      if (b === ground) continue;
      if (
        x > b.x0 - 0.1 &&
        x < b.x1 + 0.1 &&
        z > b.z0 - 0.1 &&
        z < b.z1 + 0.1 &&
        b.y1 <= y + maxUp &&
        b.y1 > best
      ) {
        best = b.y1;
      }
    }
    return best;
  }

  function losIgn(a, b, ignoreBox) {
    const ax = a[0], ay = a[1], az = a[2];
    const dx = b[0] - ax, dy = b[1] - ay, dz = b[2] - az;
    const minX = ax < b[0] ? ax : b[0];
    const maxX = ax > b[0] ? ax : b[0];
    const minZ = az < b[2] ? az : b[2];
    const maxZ = az > b[2] ? az : b[2];
    const minY = ay < b[1] ? ay : b[1];
    const maxY = ay > b[1] ? ay : b[1];
    const ground = getGround ? getGround() : null;

    const list = queryRegion(minX - 0.1, minZ - 0.1, maxX + 0.1, maxZ + 0.1, scratchLos);
    for (let i = 0; i < list.length; i++) {
      const box = list[i];
      if (box === ignoreBox || box === ground) continue;
      if (box.y1 < minY || box.y0 > maxY) continue;
      if (rayBoxIntersect(ax, ay, az, dx, dy, dz, box)) {
        return false;
      }
    }
    return true;
  }

  function losClear(a, b) {
    return losIgn(a, b, null);
  }

  function ov(o, b) {
    return (
      o.x + o.r > b.x0 &&
      o.x - o.r < b.x1 &&
      o.z + o.r > b.z0 &&
      o.z - o.r < b.z1 &&
      o.y + o.h > b.y0 &&
      o.y < b.y1
    );
  }

  /* ¿Cabe el cuerpo aquí? (con un pelín de margen para no contar los roces) */
  function bodyFree(o, x, y, z) {
    const r = o.r - 1e-3;
    return !boxAt(x - r, y + 1e-3, z - r, x + r, y + o.h - 1e-3, z + r, null);
  }

  /* Empujar hacia abajo solo vale si los pies no acaban bajo el suelo ni dentro de otra caja (una terraza) */
  function canPushDown(o, y, from) {
    const ground = getGround ? getGround() : null;
    if (y < (ground ? ground.y1 : 0) - EPS) return false;
    const r = o.r - 1e-3;
    return !boxAt(o.x - r, y + 1e-3, o.z - r, o.x + r, y + 0.05, o.z + r, from);
  }

  /* ¿Cabe ahí el cuerpo, perdonando 3 cm de roce? */
  function nearlyFree(o, x, y, z) {
    const r = o.r - 0.03;
    return !boxAt(x - r, y + 0.03, z - r, x + r, y + o.h - 0.03, z + r);
  }

  /* Paso vertical de moveBody. Devuelve false si la única salida era atravesar el suelo. */
  function moveVertical(o, NB, prevY, subDt) {
    o.y += o.vy * subDt;
    for (let i = 0; i < NB.length; i++) {
      const b = NB[i];
      const horizOv =
        o.x + o.r > b.x0 + EPS &&
        o.x - o.r < b.x1 - EPS &&
        o.z + o.r > b.z0 + EPS &&
        o.z - o.r < b.z1 - EPS;
      if (!horizOv) continue;

      // Swept downward landing across thin roof/bridge (even if o.y passed completely below b.y0!)
      if (o.vy <= 0 && prevY >= b.y1 - 0.04 && o.y <= b.y1) {
        o.y = b.y1;
        o.onGround = true;
        o.vy = 0;
        continue;
      }

      if (o.y + o.h > b.y0 && o.y < b.y1) {
        const pu = b.y1 - o.y;
        const pd = o.y + o.h - b.y0;
        if (pu <= pd) {
          o.y += pu;
          o.onGround = true;
          if (o.vy < 0) o.vy = 0;
        } else {
          if (!canPushDown(o, o.y - pd, b)) return false;
          o.y -= pd;
          if (o.vy > 0) o.vy = 0;
        }
      }
    }
    return true;
  }

  /**
   * Adaptive substepped CCD character movement solver.
   * Preserves exact `o.onGround`, `o.hitN`, `o.hitBox`, and step-up semantics.
   */
  function moveBody(o, dt = 1 / 60) {
    const bound = getBound ? getBound() : 28;
    o.onGround = false;
    o.hitN = null;
    o.hitBox = null;

    const totalDx = o.vx * dt;
    const totalDy = o.vy * dt;
    const totalDz = o.vz * dt;
    const maxDisp = Math.max(Math.abs(totalDx), Math.abs(totalDy), Math.abs(totalDz));
    const steps =
      maxDisp > MAX_SUBSTEP_DISP
        ? Math.min(MAX_SUBSTEPS, Math.ceil(maxDisp / MAX_SUBSTEP_DISP))
        : 1;
    const subDt = dt / steps;

    // Query swept XZ footprint once for the entire tick
    const minX = Math.min(o.x, o.x + totalDx) - o.r - 0.15;
    const maxX = Math.max(o.x, o.x + totalDx) + o.r + 0.15;
    const minZ = Math.min(o.z, o.z + totalDz) - o.r - 0.15;
    const maxZ = Math.max(o.z, o.z + totalDz) + o.r + 0.15;
    const NB = queryRegion(minX, minZ, maxX, maxZ, scratchMove);

    for (let s = 0; s < steps; s++) {
      const sx = o.x;
      const sz = o.z;

      const svx = o.vx;
      const svz = o.vz;

      // 1. Horizontal movement
      o.x += o.vx * subDt;
      o.z += o.vz * subDt;

      // Two-pass minimum-penetration horizontal resolution (prevents corner snagging on flush seams)
      for (let pass = 0; pass < 2; pass++) {
        let resolvedAny = false;
        for (let i = 0; i < NB.length; i++) {
          const b = NB[i];
          if (!ov(o, b)) continue;

          // Step-up check: marked forest steps (0.62m) or tiny seam lips (0.05m)
          const rise = b.y1 - o.y;
          const canStepMarked = b.st && rise > 0 && rise <= STEP_UP_MARKED && o.vy < 4;
          const canStepSeam = !b.st && rise > 0 && rise <= STEP_UP_SEAM && o.vy <= 0.5;
          if (canStepMarked || canStepSeam) {
            // Verify headroom above stepped surface before lifting
            const blocked = boxAt(
              o.x - o.r + 0.03,
              b.y1 + 0.02,
              o.z - o.r + 0.03,
              o.x + o.r - 0.03,
              b.y1 + o.h,
              o.z + o.r - 0.03,
              b
            );
            if (!blocked) {
              o.y = b.y1;
              if (o.vy < 0) o.vy = 0;
              o.onGround = true;
              continue;
            }
          }

          const penL = o.x + o.r - b.x0;
          const penR = b.x1 - (o.x - o.r);
          const penB = o.z + o.r - b.z0;
          const penF = b.z1 - (o.z - o.r);
          const minXPen = penL < penR ? penL : penR;
          const minZPen = penB < penF ? penB : penF;

          if (minXPen <= minZPen) {
            if (penL < penR) {
              o.x -= penL;
              if (o.vx > 0) o.vx = 0;
              o.hitN = [-1, 0, 0];
            } else {
              o.x += penR;
              if (o.vx < 0) o.vx = 0;
              o.hitN = [1, 0, 0];
            }
          } else {
            if (penB < penF) {
              o.z -= penB;
              if (o.vz > 0) o.vz = 0;
              o.hitN = [0, 0, -1];
            } else {
              o.z += penF;
              if (o.vz < 0) o.vz = 0;
              o.hitN = [0, 0, 1];
            }
          }
          o.hitBox = b;
          resolvedAny = true;
        }
        if (!resolvedAny) break;
      }

      // Un choque nunca aparta mucho más de lo andado: si lo hace, el cuerpo estaba a ras de un borde o entre cajas pegadas,
      // y la «salida más corta» cruzaba el muro entero (hasta 8,8 m en un paso). Si antes estaba libre, se queda donde estaba.
      const px = o.x - sx - svx * subDt;
      const pz = o.z - sz - svz * subDt;
      const lim = Math.hypot(svx, svz) * subDt + PUSH_MAX;
      if (px * px + pz * pz > lim * lim && nearlyFree(o, sx, o.y, sz)) {
        o.x = sx;
        o.z = sz;
        o.vx = 0;
        o.vz = 0;
      }

      // 2. Vertical movement with swept thin-platform floor capture
      const prevY = o.y;
      const prevVy = o.vy;
      if (!moveVertical(o, NB, prevY, subDt)) {
        // Encajado entre muros sin salida: vuelve a la posición válida de antes de moverse y cae desde ahí
        o.y = prevY;
        o.vy = prevVy;
        o.onGround = false;
        if (bodyFree(o, sx, prevY, sz)) {
          o.x = sx;
          o.z = sz;
          o.vx = 0;
          o.vz = 0;
        }
        if (!moveVertical(o, NB, prevY, subDt)) {
          // Ya empezó encajado: se queda a la misma altura, nunca más abajo
          o.y = prevY;
          o.vy = 0;
          o.onGround = true;
        }
      }

      // Arena boundary clamp
      if (Math.abs(o.x) > bound) {
        o.x = clamp(o.x, -bound, bound);
        o.vx = 0;
      }
      if (Math.abs(o.z) > bound) {
        o.z = clamp(o.z, -bound, bound);
        o.vz = 0;
      }
    }
  }

  /* Altura del suelo por casilla, en dos pisos: el suelo y, si hay sitio para pasar por debajo, lo de encima (puente, alero). */
  function navHeights() {
    const boxes = ensureFresh();
    const bound = getBound ? getBound() : 28;
    const n = Math.ceil((bound * 2) / NAV_C);
    if (navH && navN === n) return;
    const nn = n * n;
    navN = n;
    navO = -bound;
    navSl = []; navCur = 0; /* otro mapa: ningún camino guardado vale */
    navS = navJ = -1;
    navH = new Float32Array(nn * 2).fill(NAV_NONE, nn);
    navD = new Int16Array(nn * 2);
    navQ = new Int32Array(nn * 2);
    navP = new Int32Array(nn * 2);
    navT = new Float32Array(nn).fill(1e9);
    navJD = new Int16Array(nn * 2);
    navJP = new Int32Array(nn * 2);
    navNb = new Int32Array(nn * 16).fill(-2);
    navDr = new Int32Array(nn * 16).fill(-2);
    const near0 = new Float32Array(nn).fill(NAV_NONE); /* lo más alto a menos de medio cuerpo: ahí no cabe quien va por abajo */
    const cell = (v) => (v - navO) / NAV_C - 0.5;
    const sorted = boxes.filter((b) => b !== (getGround && getGround())).sort((p, q) => p.y1 - q.y1);
    for (const pad of [0, NAV_PAD]) {
      for (const b of sorted) {
        const i0 = Math.max(0, Math.ceil(cell(b.x0 - pad)));
        const i1 = Math.min(n - 1, Math.floor(cell(b.x1 + pad)));
        const j0 = Math.max(0, Math.ceil(cell(b.z0 - pad)));
        const j1 = Math.min(n - 1, Math.floor(cell(b.z1 + pad)));
        for (let i = i0; i <= i1; i++) {
          for (let j = j0; j <= j1; j++) {
            const k = i * n + j;
            /* junto a una barandilla con techo encima tampoco se cabe: no hay sitio para saltarla */
            const over = b.y0 > Math.max(navH[k], near0[k]) + NAV_HEAD;
            if (pad) { if (over) navT[k] = Math.min(navT[k], b.y0); else if (b.y1 > near0[k]) near0[k] = b.y1; }
            else if (!over) navH[k] = Math.max(navH[k], b.y1);
            else if (navH[k + nn] === NAV_NONE || b.y0 <= navH[k + nn] + NAV_HEAD) navH[k + nn] = Math.max(navH[k + nn], b.y1);
          }
        }
      }
    }
    for (let k = 0; k < nn; k++) if (near0[k] - navH[k] > NAV_UP) navH[k] = NAV_NONE;
  }

  /* Vecina q (0-7: cuatro lados por dos pisos) de la casilla c, o -1 en el borde */
  function navSide(c, q) {
    const nn = navN * navN;
    const k = c % nn;
    const j = k % navN;
    const w = q & 3;
    if ((w === 2 && j === 0) || (w === 3 && j === navN - 1)) return -1;
    const o = w === 0 ? k - navN : w === 1 ? k + navN : w === 2 ? k - 1 : k + 1;
    if (o < 0 || o >= nn) return -1;
    const m = q < 4 ? o : o + nn;
    return navH[m] === NAV_NONE ? -1 : m;
  }

  const navOk = (from, to) => navH[to] - navH[from] <= NAV_UP && navH[from] - navH[to] <= NAV_DOWN;

  /* Apunta desde qué vecinas se llega andando a k. Se busca al revés: el enemigo irá de o a k, así que cuenta lo que sube y baja él */
  function navSides(k) {
    for (let q = 0; q < 8; q++) {
      const o = navSide(k, q);
      navNb[k * 8 + q] = o >= 0 && navOk(o, k) ? o : -1;
    }
  }

  /* Apunta desde qué casillas de arriba se puede dejar caer alguien hasta k */
  function navDrops(k) {
    const nn = navN * navN;
    const i = Math.floor((k % nn) / navN);
    const j = k % navN;
    for (let q = 0; q < 8; q++) {
      navDr[k * 8 + q] = -1;
      /* al pie de un muro no cabe nadie: el borde queda a dos casillas */
      for (let l = 1; l <= 2; l++) {
        const oi = i + (q % 4 === 0 ? -l : q % 4 === 1 ? l : 0);
        const oj = j + (q % 4 === 2 ? -l : q % 4 === 3 ? l : 0);
        if (oi < 0 || oj < 0 || oi >= navN || oj >= navN) break;
        const o = oi * navN + oj + (q < 4 ? 0 : nn);
        if (navH[o] === NAV_NONE) continue;
        const fall = navH[o] - navH[k];
        /* desde ahí arriba no puede dar con la cabeza en un techo */
        if (!(k < nn && navT[k] < navH[o] + NAV_HEAD) && fall > NAV_DOWN && fall <= NAV_DROP) navDr[k * 8 + q] = o;
        break;
      }
    }
  }

  /* Casilla pisable más cercana a un punto (pegado a un muro, el centro de la suya cae dentro del margen) */
  function navCell(x, y, z, reached) {
    const nn = navN * navN;
    const ci = Math.floor((x - navO) / NAV_C);
    const cj = Math.floor((z - navO) / NAV_C);
    let best = -1;
    let bd = 1e9;
    for (let i = Math.max(0, ci - 2); i <= Math.min(navN - 1, ci + 2); i++) {
      for (let j = Math.max(0, cj - 2); j <= Math.min(navN - 1, cj + 2); j++) {
        for (let k = i * navN + j; k < nn * 2; k += nn) {
          const dy = Math.abs(navH[k] - y);
          if (dy > NAV_UP || (reached && navD[k] < 0)) continue;
          const d = Math.hypot(navO + (i + 0.5) * NAV_C - x, navO + (j + 0.5) * NAV_C - z) + dy * 0.3; /* el cuerpo asoma sobre el escalón de al lado: la altura manda poco */
          if (d < bd) { bd = d; best = k; }
        }
      }
    }
    return best;
  }

  /**
   * Calcula, desde (x, y, z) hacia fuera, cuántas casillas hay andando hasta cada sitio.
   * Con `max` solo mira ese número de casillas y sigue en la siguiente llamada (así no da tirones);
   * mientras tanto vale el cálculo anterior. Devuelve true si ya hay un cálculo que usar.
   */
  function navTo(x, y, z, max = Infinity) {
    navHeights();
    if (navJ < 0) {
      const s = navCell(x, y, z, false);
      if (s < 0 || s === navS) return navS >= 0; /* en el aire, o en la misma casilla: vale el de antes */
      navJ = s;
      navJD.fill(-1);
      navJD[s] = 0;
      navJP[s] = s;
      navQ[0] = s;
      navHead = 0;
      navTail = 1;
      navDrop = false;
    }
    const nn = navN * navN;
    /* dos vueltas: primero solo andando; después, quien esté subido a algo sin bajada (una caja, una terraza) puede dejarse caer */
    for (let left = max; left > 0; left--) {
      if (navHead >= navTail) {
        if (!navDrop) { navDrop = true; navHead = 0; continue; }
        [navD, navJD, navP, navJP] = [navJD, navD, navJP, navP];
        navS = navJ;
        navJ = -1;
        break;
      }
      const k = navQ[navHead++];
      if (navJD[k] >= NAV_MAX) continue;
      const c = k * 8;
      if (navNb[c] === -2) navSides(k);
      const d = navJD[k];
      for (let q = c; q < c + 8; q++) {
        const o = navNb[q];
        if (o < 0 || navJD[o] >= 0) continue;
        navJD[o] = d + 1;
        navJP[o] = k;
        navQ[navTail++] = o;
      }
      if (!navDrop) continue;
      if (navDr[c] === -2) navDrops(k);
      for (let q = c; q < c + 8; q++) {
        const o = navDr[q];
        if (o < 0 || navJD[o] >= 0) continue;
        navJD[o] = d + NAV_DROPC;
        navJP[o] = k;
        navQ[navTail++] = o;
      }
    }
    return navS >= 0;
  }

  /**
   * ¿Se puede ir andando en línea recta de un punto a otro, sin muros, saltos altos ni caídas?
   * null si uno de los dos no está sobre una casilla pisable (no se sabe).
   */
  function navLine(x, y, z, X, Y, Z) {
    navHeights();
    const nn = navN * navN;
    let k = navCell(x, y, z, false);
    const end = navCell(X, Y, Z, false);
    if (k < 0 || end < 0) return null;
    const i0 = Math.floor((k % nn) / navN);
    const j0 = k % navN;
    const di = Math.floor((end % nn) / navN) - i0;
    const dj = (end % navN) - j0;
    const steps = Math.max(Math.abs(di), Math.abs(dj)) * 2;
    for (let s = 1; s <= steps; s++) {
      const o = Math.round(i0 + (di * s) / steps) * navN + Math.round(j0 + (dj * s) / steps);
      if (o === k % nn) continue;
      if (navH[o] !== NAV_NONE && navOk(k, o)) k = o;
      else if (navH[o + nn] !== NAV_NONE && navOk(k, o + nn)) k = o + nn;
      else return false;
    }
    return k === end;
  }

  /**
   * Elige a quién se persigue (0, 1, 2…): cada uno conserva su propio camino. Con un solo jugador siempre es el 0.
   * Sin esto, con varios objetivos el camino se rehacía entero en cada paso y se seguía el del último.
   */
  function navSlot(i) {
    navHeights();
    if (i === navCur) return;
    navSl[navCur] = [navD, navP, navQ, navJD, navJP, navS, navJ, navHead, navTail, navDrop];
    const nn = navN * navN * 2;
    [navD, navP, navQ, navJD, navJP, navS, navJ, navHead, navTail, navDrop] = navSl[i]
      || [new Int16Array(nn), new Int32Array(nn), new Int32Array(nn), new Int16Array(nn), new Int32Array(nn), -1, -1, 0, 0, false];
    navCur = i;
  }

  /** Siguiente punto del camino calculado con navTo: [x, z, casillas que faltan], o null si no hay camino. */
  function navNext(x, y, z) {
    if (!navH || navS < 0) return null;
    let k = navCell(x, y, z, true);
    if (k < 0) return null;
    const left = navD[k];
    const p = navP[k];
    const p2 = navP[p];
    const nn = navN * navN;
    /* mira dos casillas adelante solo si van en línea: en las esquinas, atajar es chocar */
    const line = (((k % nn) / navN) | 0) === (((p2 % nn) / navN) | 0) || k % navN === p2 % navN;
    k = line ? p2 : p;
    k %= navN * navN;
    return [navO + (Math.floor(k / navN) + 0.5) * NAV_C, navO + ((k % navN) + 0.5) * NAV_C, left];
  }

  /**
   * Resolves a Verlet ragdoll point against all nearby boxes + arena bounds.
   */
  function collidePt(p) {
    const bound = (getBound ? getBound() : 28) + 0.3;
    const list = near(p.x, p.z);
    const r = p.r + 1e-6; /* con margen: un punto apoyado queda justo en el límite y sin él perdería el roce con el suelo */
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      /* la mayoría de cajas de la casilla quedan lejos: se descartan antes de hacer cuentas */
      if (p.x >= b.x1 + r || p.x <= b.x0 - r || p.z >= b.z1 + r || p.z <= b.z0 - r || p.y >= b.y1 + r) continue;
      sphereBoxResolve(p, b);
    }
    if (Math.abs(p.x) > bound) {
      p.x = clamp(p.x, -bound, bound);
      p.px = p.x;
    }
    if (Math.abs(p.z) > bound) {
      p.z = clamp(p.z, -bound, bound);
      p.pz = p.z;
    }
  }

  /**
   * Lightweight 3D wall bounce for flying corpses (`flyCorpse`) & severed limbs (`updDism`).
   * Mutates `pos` (array [x,y,z]) and `vel` (array [vx,vy,vz]) in place if hitting a solid wall.
   */
  function bounceDebrisXZ(pos, vel, radius, restitution = 0.45) {
    const ground = getGround ? getGround() : null;
    const list = near(pos[0], pos[2]);
    let hit = false;
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      if (b === ground) continue;
      if (pos[1] + radius <= b.y0 || pos[1] - radius >= b.y1) continue;
      if (
        pos[0] + radius > b.x0 &&
        pos[0] - radius < b.x1 &&
        pos[2] + radius > b.z0 &&
        pos[2] - radius < b.z1
      ) {
        const penL = pos[0] + radius - b.x0;
        const penR = b.x1 - (pos[0] - radius);
        const penB = pos[2] + radius - b.z0;
        const penF = b.z1 - (pos[2] - radius);
        const minX = penL < penR ? penL : penR;
        const minZ = penB < penF ? penB : penF;
        if (minX <= minZ) {
          pos[0] += penL < penR ? -penL : penR;
          vel[0] = -vel[0] * restitution;
        } else {
          pos[2] += penB < penF ? -penB : penF;
          vel[2] = -vel[2] * restitution;
        }
        hit = true;
      }
    }
    return hit;
  }

  return {
    invalidate,
    near,
    queryRegion,
    pointBox,
    boxAt,
    groundAt,
    losClear,
    losIgn,
    moveBody,
    navTo,
    navSlot,
    navNext,
    navLine,
    collidePt,
    bounceDebrisXZ,
  };
}

const SRPhysics = {
  createWorld,
  rayBoxIntersect,
  sphereBoxResolve,
};

globalThis.SRPhysics = SRPhysics;

export { SRPhysics };
