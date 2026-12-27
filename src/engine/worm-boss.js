/**
 * Stick Rōnin 3D — Ōmukade 大百足 Procedural Centipede Boss Engine (SRWorm)
 *
 * v2 (9 dic 2026):
 *  - Cadena Verlet en 3D con límite de ángulo 3D, gravedad y «agarre» a paredes:
 *    los segmentos que tocan una pared no caen, así el cuerpo sube y baja las terrazas
 *    pegado a la roca en vez de atravesarla o quedarse abajo.
 *  - Colisión segmento-caja en 3D por mínima penetración (sale por arriba o por el lado).
 *  - `crawlHead`: la cabeza anda, se desliza por las paredes y TREPA las que bloquean
 *    su camino (no las cajas `edge` del borde del mapa); al llegar arriba se sube.
 *  - Marco de cuerpo por segmento (adelante F, dorso U, derecha Rt) en vez de yaw/pitch:
 *    sirve igual en el suelo que en vertical.
 *  - Patas de 2 huesos + uña con IK analítico, polo dorsal y hacia fuera (rodilla arriba,
 *    nunca al revés), pies clavados en el suelo o en la pared, onda metacrónica y patas
 *    que pataleean en el aire cuando no alcanzan superficie.
 *  - Renderizador Sumi-e: placas acorazadas facetadas con labio trasero que se solapa,
 *    quilla roja lacada, pinchos laterales, cabeza roja con ocelos, antenas segmentadas
 *    que ondean, forcípulas (colmillos de veneno) que se abren y patas de la cola largas.
 *    5 InstancedMesh + 3 mallas de cabeza = 8 llamadas de dibujo.
 */

import { solveTwoBoneIK } from './procedural-locomotion.js';

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a, b, t) => a + (b - a) * t;

function makeLeg(wx, wy, wz) {
  return {
    wx, wy, wz,
    sx: wx, sy: wy, sz: wz,
    tx: wx, ty: wy, tz: wz,
    t: 0,
    dur: 0.16,
    stepping: false,
    air: false,
    hip: [wx, wy + 0.5, wz],
    knee: [wx, wy + 0.4, wz],
    ankle: [wx, wy + 0.1, wz],
  };
}

/** Create a pure-JS Ōmukade worm chain state. */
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
    // Perfil: cabeza acorazada -> tórax ancho -> cola que se afila
    const r = (i === 0 ? 0.7 : i === 1 ? 0.62 : lerp(0.6, 0.3, Math.pow(u, 1.5))) * scale;
    const sx = x - fx * segDist * scale * i;
    const sz = z - fz * segDist * scale * i;
    const sy = y + r * 0.72;
    const reach = (r + 0.72 * scale) * (1 - u * 0.22);

    segs.push({
      x: sx, y: sy, z: sz,
      px: sx, py: sy, pz: sz,
      yaw,
      pitch: 0,
      F: [fx, 0, fz],
      U: [0, 1, 0],
      Rt: [rx, 0, rz],
      r,
      alive: true,
      cling: false,
      wallN: null,
      wallB: null,
      grounded: true,
      legL: makeLeg(sx - rx * reach, y, sz - rz * reach),
      legR: makeLeg(sx + rx * reach, y, sz + rz * reach),
    });
  }

  // Rastro de la cabeza (puntos de apoyo, el más reciente primero): el cuerpo pasa por donde
  // pasó la cabeza, también pared arriba y sobre el borde
  const trail = [];
  for (let k = 0; k <= Math.ceil((segCount * segDist * scale + 2) / 0.25); k++) {
    trail.push([x - fx * 0.25 * k, y, z - fz * 0.25 * k]);
  }

  return {
    segs,
    trail,
    segDist: segDist * scale,
    scale,
    maxAngle: 0.5,
    rearK: 0,
    jawOpen: 0,
    slitherPh: 0,
    severedCount: 0,
    aliveCount: segCount,
    headClimb: 0,
  };
}

/* ------------------------------------------------------------------ */
/* Geometría de colisión                                              */
/* ------------------------------------------------------------------ */

/** Saca el punto (x,z) del rectángulo de la caja inflado R por el eje de menor penetración. */
function pushOutRect(x, z, b, R) {
  const p0 = x - (b.x0 - R);
  const p1 = b.x1 + R - x;
  const q0 = z - (b.z0 - R);
  const q1 = b.z1 + R - z;
  const m = Math.min(p0, p1, q0, q1);
  if (m === p0) return { x: b.x0 - R, z, nx: -1, nz: 0, pen: m };
  if (m === p1) return { x: b.x1 + R, z, nx: 1, nz: 0, pen: m };
  if (m === q0) return { x, z: b.z0 - R, nx: 0, nz: -1, pen: m };
  return { x, z: b.z1 + R, nx: 0, nz: 1, pen: m };
}

/**
 * Colisión 3D de un segmento (esfera achatada) contra las cajas cercanas.
 * Sale por arriba (se apoya) o por un lado (toca pared → se agarra).
 */
function collideSegment(seg, nearBoxesFn, groundBox) {
  seg.wallN = null;
  seg.wallB = null;
  if (!nearBoxesFn) return;
  const boxes = nearBoxesFn(seg.x, seg.z);
  if (!boxes || !boxes.length) return;
  const rad = seg.r * 0.9;
  const hb = seg.r * 0.72;
  for (let i = 0; i < boxes.length; i++) {
    const b = boxes[i];
    if (!b || b === groundBox) continue;
    if (seg.y < b.y0 - rad || seg.y > b.y1 + hb) continue;
    if (seg.x <= b.x0 - rad || seg.x >= b.x1 + rad || seg.z <= b.z0 - rad || seg.z >= b.z1 + rad) {
      // Fuera pero rozando: cuenta como pared para el agarre
      const cx = clamp(seg.x, b.x0, b.x1);
      const cz = clamp(seg.z, b.z0, b.z1);
      const dx = seg.x - cx;
      const dz = seg.z - cz;
      const d = Math.hypot(dx, dz);
      if (!b.edge && d > 1e-4 && d < rad * 1.25 && seg.y < b.y1 + hb * 0.5 && seg.y > b.y0) {
        seg.wallN = Math.abs(dx) >= Math.abs(dz) ? [Math.sign(dx), 0, 0] : [0, 0, Math.sign(dz)];
        seg.wallB = b;
      }
      continue;
    }
    const up = b.y1 + hb - seg.y;
    const o = pushOutRect(seg.x, seg.z, b, rad);
    // Los empujones mueven también la posición anterior: proyección sin inercia
    // (si no, Verlet convierte un empujón de 4 m en un salto que lanza el cuerpo al aire)
    // Sale por arriba solo si ya venía de encima (o es un escalón): así los que cuelgan
    // junto a la arista no «saltan» al borde y arrastran a los demás como un trinquete
    const fromAbove = seg.py >= b.y1 + hb * 0.3 || up < 0.25;
    if (up <= o.pen && fromAbove && !b.edge) {
      seg.py += up;
      seg.y = b.y1 + hb;
    } else {
      seg.px += o.x - seg.x;
      seg.pz += o.z - seg.z;
      seg.x = o.x;
      seg.z = o.z;
      if (!b.edge) {
        // Las vallas invisibles del borde empujan, pero no son pared a la que agarrarse
        seg.wallN = [o.nx, 0, o.nz];
        seg.wallB = b;
      }
    }
  }
}

/**
 * Movimiento de la cabeza (la entidad del jefe): anda con vx/vz, se desliza por las paredes,
 * trepa las que bloquean el avance (si `wantClimb`) y cae con gravedad.
 * `h` = { x, y, z, vx, vz, vy } con y = altura de apoyo (vientre).
 * Devuelve { blocked, climbing, wall, nx, nz }.
 */
export function crawlHead(h, dt, {
  nearBoxesFn = null,
  groundAtFn = null,
  groundBox = null,
  bound = 39,
  inBoundsFn = null,
  slideBounds = false,
  wantClimb = true,
  radius = 0.7,
  climbSpeed = 5.5,
  maxClimb = 10,
  gravity = 28,
  stepUp = 0.6,
} = {}) {
  const gFn = groundAtFn || (() => 0);
  const out = { blocked: false, climbing: false, wall: null, nx: 0, nz: 0 };
  let nx = h.x + (h.vx || 0) * dt;
  let nz = h.z + (h.vz || 0) * dt;
  if (inBoundsFn && !inBoundsFn(nx, nz)) {
    // slideBounds: resbala por el borde (puentes estrechos); sin él, o si no puede, se para
    const zFirst = Math.abs(h.vz || 0) >= Math.abs(h.vx || 0);
    const okX = slideBounds && nx !== h.x && inBoundsFn(nx, h.z);
    const okZ = slideBounds && nz !== h.z && inBoundsFn(h.x, nz);
    if (okZ && (zFirst || !okX)) nx = h.x;
    else if (okX) nz = h.z;
    else {
      nx = h.x;
      nz = h.z;
      out.blocked = true;
    }
  }

  // Remate de la trepada: a menos de un escalón del borde, se sube encima
  const cb = h.clB;
  if (h.climbing && cb && h.clN && h.y + stepUp >= cb.y1) {
    h.y = cb.y1;
    h.vy = 0;
    h.x -= h.clN[0] * (radius + 0.2);
    h.z -= h.clN[1] * (radius + 0.2);
    h.climbing = false;
    h.clN = null;
    h.clB = null;
    nx = h.x;
    nz = h.z;
  }

  // Cajas que la cabeza tocaría en (nx, nz): paredes (ni suelo/escalón ni techo)
  const hits = crawlHead._hits || (crawlHead._hits = []);
  hits.length = 0;
  if (nearBoxesFn) {
    const boxes = nearBoxesFn(nx, nz) || [];
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i];
      if (!b || b === groundBox) continue;
      if (b.y1 <= h.y + stepUp) continue; // suelo o escalón: se pisa
      if (b.y0 >= h.y + 1.3) continue; // por encima de la cabeza
      if (nx > b.x0 - radius && nx < b.x1 + radius && nz > b.z0 - radius && nz < b.z1 + radius) hits.push(b);
    }
  }

  // Pared principal: la que está trepando (si sigue ahí) o contra la que avanza más de frente
  const sp = Math.hypot(h.vx || 0, h.vz || 0);
  let wall = null;
  let wo = null;
  let into = -2;
  for (let i = 0; i < hits.length; i++) {
    const b = hits[i];
    const o = pushOutRect(nx, nz, b, radius);
    const k = sp > 1e-3 ? -((h.vx || 0) * o.nx + (h.vz || 0) * o.nz) / sp : 0;
    if (b === h.clB) {
      wall = b;
      wo = o;
      into = Math.max(k, 0.5);
      break;
    }
    if (k > into) {
      into = k;
      wall = b;
      wo = o;
    }
  }

  // Sale de todas las cajas que solapa (la principal primero)
  let px = nx;
  let pz = nz;
  if (wall) {
    px = wo.x;
    pz = wo.z;
  }
  for (let i = 0; i < hits.length; i++) {
    const b = hits[i];
    if (b === wall) continue;
    if (px > b.x0 - radius && px < b.x1 + radius && pz > b.z0 - radius && pz < b.z1 + radius) {
      const o = pushOutRect(px, pz, b, radius);
      px = o.x;
      pz = o.z;
    }
  }
  h.x = px;
  h.z = pz;

  if (wall) {
    out.wall = wall;
    out.nx = wo.nx;
    out.nz = wo.nz;
    if (into > 0.35) out.blocked = true;
    const climbable = !wall.edge && !wall.noClimb && wall.y1 - h.y <= maxClimb;
    if (wantClimb && climbable && into > 0.35) {
      out.climbing = true;
      h.vy = 0;
      h.y += climbSpeed * dt;
    }
  }

  if (!out.climbing) {
    const g = gFn(h.x, h.y + 0.05, h.z);
    if (h.y > g + 0.01) {
      h.vy = Math.max(-16, (h.vy || 0) - gravity * dt);
      h.y += h.vy * dt;
      if (h.y <= g) {
        h.y = g;
        h.vy = 0;
      }
    } else {
      h.y = g;
      h.vy = 0;
    }
  }

  if (bound) {
    const lim = bound - radius;
    h.x = clamp(h.x, -lim, lim);
    h.z = clamp(h.z, -lim, lim);
  }
  h.climbing = out.climbing;
  h.clN = out.climbing ? [out.nx, out.nz] : null;
  h.clB = out.climbing ? out.wall : null;
  return out;
}

/* ------------------------------------------------------------------ */
/* Marco del cuerpo                                                   */
/* ------------------------------------------------------------------ */

/** Calcula F (adelante), U (dorso) y Rt (derecha) de un segmento a partir de su dirección. */
function setFrame(s, fx, fy, fz, upX, upY, upZ) {
  let l = Math.hypot(fx, fy, fz);
  if (l < 1e-5) return;
  fx /= l; fy /= l; fz /= l;
  // U = candidato ortogonalizado contra F
  let d = upX * fx + upY * fy + upZ * fz;
  let ux = upX - fx * d;
  let uy = upY - fy * d;
  let uz = upZ - fz * d;
  l = Math.hypot(ux, uy, uz);
  if (l < 1e-3) {
    // F casi paralelo al candidato: usa el dorso anterior
    ux = s.U[0]; uy = s.U[1]; uz = s.U[2];
    d = ux * fx + uy * fy + uz * fz;
    ux -= fx * d; uy -= fy * d; uz -= fz * d;
    l = Math.hypot(ux, uy, uz) || 1;
  }
  ux /= l; uy /= l; uz /= l;
  // Rt = U × F
  const rx = uy * fz - uz * fy;
  const ry = uz * fx - ux * fz;
  const rz = ux * fy - uy * fx;
  s.F[0] = fx; s.F[1] = fy; s.F[2] = fz;
  s.U[0] = ux; s.U[1] = uy; s.U[2] = uz;
  s.Rt[0] = rx; s.Rt[1] = ry; s.Rt[2] = rz;
  const hz = Math.hypot(fx, fz);
  if (hz > 0.2) s.yaw = Math.atan2(fx, fz);
  s.pitch = Math.atan2(fy, hz); // positivo = morro arriba
}

/** Candidato de dorso: arriba en el suelo; hacia fuera de la pared al trepar. */
function upCandidate(s) {
  if (s.cling && s.wallN && !s.grounded) {
    return [s.wallN[0] * 0.85, 0.5, s.wallN[2] * 0.85];
  }
  return [0, 1, 0];
}

/* ------------------------------------------------------------------ */
/* Paso de simulación                                                 */
/* ------------------------------------------------------------------ */

/**
 * Busca dónde apoyar un pie: suelo bajo el punto (dorso hacia arriba) o la cara de la pared
 * en la que se agarra el segmento. Devuelve [x,y,z] o null (pata en el aire).
 */
function probeFoot(s, px, py, pz, gFn, maxDepth) {
  if (s.U[1] > 0.55 || !s.wallB) {
    const g = gFn(px, py, pz);
    if (py - g <= maxDepth) return [px, g, pz];
    return null;
  }
  const b = s.wallB;
  const n = s.wallN;
  if (!n) return null;
  if (n[0] !== 0) {
    const fx = n[0] > 0 ? b.x1 : b.x0;
    if (Math.abs(px - fx) > maxDepth + 0.3) return null;
    if (py < b.y0 || py > b.y1 + 0.05 || pz < b.z0 - 0.1 || pz > b.z1 + 0.1) return null;
    return [fx, py, pz];
  }
  const fz = n[2] > 0 ? b.z1 : b.z0;
  if (Math.abs(pz - fz) > maxDepth + 0.3) return null;
  if (py < b.y0 || py > b.y1 + 0.05 || px < b.x0 - 0.1 || px > b.x1 + 0.1) return null;
  return [px, py, fz];
}

/**
 * Step the Ōmukade chain: head pin, 3D Verlet + distance/angle constraints, 3D obstacle
 * collision with wall clinging, gravity sag, self-repulsion and 2-bone IK legs.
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
    climbN = null, // [nx, nz] normal de la pared que trepa la cabeza
    gravity = 34,
  } = {}
) {
  const segs = worm.segs;
  const n = worm.aliveCount;
  if (!n) return;

  const stepDt = clamp(dt || 1 / 60, 0.004, 0.05);
  const gFn = groundAtFn || (() => 0);
  const sc = worm.scale;

  worm.rearK = lerp(worm.rearK, clamp(climbN ? 0 : rearTarget, 0, 1), clamp(stepDt * 8, 0, 1));
  worm.jawOpen = lerp(worm.jawOpen, clamp(jawTarget, 0, 1), clamp(stepDt * 12, 0, 1));
  worm.headClimb = lerp(worm.headClimb, climbN ? 1 : 0, clamp(stepDt * 10, 0, 1));

  // --- Cabeza: clavada a la entidad del jefe ---
  const head = segs[0];
  const headMove = Math.hypot(headPos[0] - head.x, headPos[2] - head.z, (headPos[1] - head.y) * 0.5);
  worm.slitherPh += stepDt * (2.5 + Math.min(12, headMove / stepDt) * 0.65);

  head.px = head.x;
  head.py = head.y;
  head.pz = head.z;
  head.x = headPos[0];
  head.z = headPos[2];
  const headGround = gFn(head.x, headPos[1] + 0.05, head.z);
  const hc = worm.headClimb;
  const headBaseY = Math.max(headPos[1], headGround) + lerp(head.r * 0.72, 0.15, hc) + worm.rearK * 1.85 * sc;
  head.y = lerp(head.y, headBaseY, clamp(stepDt * 16, 0, 1));
  head.cling = !!climbN;
  head.grounded = !climbN;
  if (climbN) head.wallN = [climbN[0], 0, climbN[1]];
  {
    // Morro: hacia el yaw, levantado al encabritarse o al trepar
    const p = lerp(worm.rearK * 0.5, 1.35, hc);
    const cp = Math.cos(p);
    const sp = Math.sin(p);
    const cand = climbN ? [climbN[0] * 0.8, 0.6, climbN[1] * 0.8] : [0, 1, 0];
    setFrame(head, Math.sin(headYaw) * cp, sp, Math.cos(headYaw) * cp, cand[0], cand[1], cand[2]);
    head.yaw = headYaw;
  }

  // --- Rastro: añade el apoyo actual de la cabeza y calcula el punto de cada segmento ---
  const tr = worm.trail || (worm.trail = []);
  const hpx = headPos[0];
  const hpy = Math.max(headPos[1], headGround);
  const hpz = headPos[2];
  if (!tr.length || Math.hypot(hpx - tr[0][0], hpy - tr[0][1], hpz - tr[0][2]) > 0.2) {
    tr.unshift([hpx, hpy, hpz]);
    const maxLen = n * worm.segDist + 3;
    let acc = 0;
    for (let k = 1; k < tr.length; k++) {
      acc += Math.hypot(tr[k][0] - tr[k - 1][0], tr[k][1] - tr[k - 1][1], tr[k][2] - tr[k - 1][2]);
      if (acc > maxLen) {
        tr.length = k + 1;
        break;
      }
    }
  }
  const tgt = worm._tgt || (worm._tgt = []);
  {
    let k = 0;
    let ax = hpx;
    let ay = hpy;
    let az = hpz;
    let acc = 0;
    for (let i = 1; i < n; i++) {
      const want = i * worm.segDist;
      let got = null;
      while (k < tr.length) {
        const b = tr[k];
        const L = Math.hypot(b[0] - ax, b[1] - ay, b[2] - az);
        if (acc + L >= want && L > 1e-6) {
          const t = (want - acc) / L;
          got = [ax + (b[0] - ax) * t, ay + (b[1] - ay) * t, az + (b[2] - az) * t];
          break;
        }
        acc += L;
        ax = b[0];
        ay = b[1];
        az = b[2];
        k++;
      }
      tgt[i] = got;
      if (!got) {
        for (let j = i + 1; j < n; j++) tgt[j] = null;
        break;
      }
    }
  }

  // --- Verlet: inercia, ondulación lateral y gravedad ---
  const damping = 0.86;
  const g2 = gravity * stepDt * stepDt;
  for (let i = 1; i < n; i++) {
    const s = segs[i];
    const vx = (s.x - s.px) * damping;
    // En vertical: no conserva nada al subir (al coronar una pared no sale volando) y poco al
    // caer (si no, la velocidad máxima de caída se queda en 1 m/s y el cuerpo no cuelga)
    const vy0 = s.y - s.py;
    const vy = vy0 > 0 ? 0 : vy0 * 0.96; // sin inercia hacia arriba: solo sube si la cadena tira
    const vz = (s.z - s.pz) * damping;
    s.px = s.x;
    s.py = s.y;
    s.pz = s.z;
    s.x += vx;
    s.y += vy;
    s.z += vz;
    // Agarrado a la pared o al cuello encabritado: no cae. Agarrado tampoco conserva
    // la velocidad vertical (si no, la inercia lo haría subir flotando por la pared)
    const neck = i <= 3 && worm.rearK > 0.05;
    // Solo se sostiene si el segmento de delante está más arriba (de verdad va subiendo);
    // si cuelga por encima del camino, cae
    const hold = s.cling && !s.grounded && segs[i - 1].y > s.y + 0.15;
    if (hold) s.y -= vy + g2 * 0.2; // agarrado: sin inercia vertical y casi sin peso
    else if (!neck) s.y -= g2;

    // Tirón suave hacia el rastro: en altura manda bastante (sube por donde subió la cabeza,
    // no en diagonal por el aire); en planta poco, para que siga el látigo orgánico
    const tg = tgt[i];
    if (tg && !neck) {
      const ty = tg[1] + s.r * 0.72;
      const wv = 0.45;
      const wh = 0.1;
      const ddx = (tg[0] - s.x) * wh;
      const ddy = (ty - s.y) * wv;
      const ddz = (tg[2] - s.z) * wh;
      s.x += ddx;
      s.y += ddy;
      s.z += ddz;
      s.px += ddx;
      s.py += ddy;
      s.pz += ddz;
    }

    if (slitherAmp > 0.001 && headMove > 0.005 && s.grounded) {
      const wave = Math.sin(worm.slitherPh * (slitherFreq / 6.5) - i * 0.58) * slitherAmp * stepDt * 3.2;
      // Desplazamiento sin inercia (también la posición anterior): si entrara en la
      // velocidad Verlet se amplificaría cada fotograma hasta enroscar el cuerpo
      s.x += s.Rt[0] * wave;
      s.z += s.Rt[2] * wave;
      s.px += s.Rt[0] * wave;
      s.pz += s.Rt[2] * wave;
    }
  }

  // --- Restricciones de distancia y ángulo 3D + colisión ---
  const d0 = worm.segDist;
  const maxAng = worm.maxAngle;
  const cosMax = Math.cos(maxAng);
  const sinMax = Math.sin(maxAng);

  for (let iter = 0; iter < 2; iter++) {
    for (let i = 1; i < n; i++) {
      const prev = segs[i - 1];
      const cur = segs[i];
      let dx = cur.x - prev.x;
      let dy = cur.y - prev.y;
      let dz = cur.z - prev.z;
      let dist = Math.hypot(dx, dy, dz);
      if (dist < 1e-5) {
        dx = -prev.F[0];
        dy = -prev.F[1];
        dz = -prev.F[2];
        dist = 1;
      }
      let ux = dx / dist;
      let uy = dy / dist;
      let uz = dz / dist;

      // Tangente del padre (hacia atrás)
      let tx;
      let ty;
      let tz;
      if (i === 1) {
        tx = -head.F[0];
        ty = -head.F[1];
        tz = -head.F[2];
      } else {
        const pp = segs[i - 2];
        tx = prev.x - pp.x;
        ty = prev.y - pp.y;
        tz = prev.z - pp.z;
        const tl = Math.hypot(tx, ty, tz) || 1;
        tx /= tl;
        ty /= tl;
        tz /= tl;
      }
      // Tope de doblez LATERAL (en planta): hacia arriba o abajo se dobla libre sobre los
      // bordes, como un ciempiés de verdad; con tope 3D el cuello salía rígido del borde
      // y levantaba todo el cuerpo como una vara
      const uh = Math.hypot(ux, uz);
      const th = Math.hypot(tx, tz);
      if (uh > 0.3 && th > 0.3) {
        const ax = ux / uh;
        const az = uz / uh;
        const bx = tx / th;
        const bz = tz / th;
        const dot = ax * bx + az * bz;
        if (dot < cosMax) {
          const cross = bx * az - bz * ax;
          const sgn = cross >= 0 ? 1 : -1;
          const sm = sinMax * sgn;
          ux = (bx * cosMax - bz * sm) * uh;
          uz = (bx * sm + bz * cosMax) * uh;
        }
      }

      cur.x = prev.x + ux * d0;
      cur.y = prev.y + uy * d0;
      cur.z = prev.z + uz * d0;

      collideSegment(cur, nearBoxesFn, groundBox);
      // Suelo (incluye escalones y la base del mapa)
      const hb = cur.r * 0.72;
      const g = gFn(cur.x, cur.y - hb + 0.05, cur.z);
      if (cur.y < g + hb) {
        cur.py += g + hb - cur.y;
        cur.y = g + hb;
      }
      cur.grounded = cur.y <= g + hb + 0.12;
      cur.cling = !!cur.wallN && prev.y > cur.y + 0.15;
    }

    // Auto-repulsión suave: los anillos no se aplastan en un punto
    if (iter === 0) {
      for (let i = 0; i < n; i++) {
        const a = segs[i];
        for (let j = i + 3; j < n; j++) {
          const b = segs[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dz = b.z - a.z;
          const minD = (a.r + b.r) * 0.92;
          const dd = dx * dx + dy * dy + dz * dz;
          if (dd < minD * minD && dd > 1e-6) {
            const d = Math.sqrt(dd);
            const push = (minD - d) * 0.35;
            const nx = dx / d;
            const ny = dy / d;
            const nz = dz / d;
            if (i > 0) {
              a.x -= nx * push;
              a.y -= ny * push * 0.3;
              a.z -= nz * push;
            }
            b.x += nx * push;
            b.y += ny * push * 0.3;
            b.z += nz * push;
          }
        }
      }
    }
  }

  // Bordes del mapa
  if (bound) {
    for (let i = 0; i < n; i++) {
      const s = segs[i];
      const lim = bound - s.r;
      s.x = clamp(s.x, -lim, lim);
      s.z = clamp(s.z, -lim, lim);
    }
  }

  // Cuello encabritado: sube suave con la cabeza
  if (worm.rearK > 0.02) {
    for (let i = 1; i <= Math.min(3, n - 1); i++) {
      const s = segs[i];
      const g = gFn(s.x, s.y + 0.5, s.z);
      const lift = g + s.r * 0.72 + worm.rearK * (1 - i / 4) * 1.45 * sc;
      if (s.y < lift) s.y = lerp(s.y, lift, clamp(stepDt * 10, 0, 1));
    }
  }

  // --- Orientación + patas ---
  const legStep = 0.6 * sc;
  const legLift = 0.36 * sc;
  const l1 = 0.6 * sc;
  const l2 = 0.62 * sc;
  const footDrop = 0.16 * sc; // largo de la uña (tobillo -> punta)
  const maxDepth = 1.35 * sc;

  for (let i = 1; i < n; i++) {
    const prev = segs[i - 1];
    const cur = segs[i];
    const c = upCandidate(cur);
    setFrame(cur, prev.x - cur.x, prev.y - cur.y, prev.z - cur.z, c[0], c[1], c[2]);

    if (i >= n - 1) continue; // la cola lleva patas largas propias (las dibuja el renderizador)
    const u = i / Math.max(1, n - 1);
    const reach = (cur.r + 0.72 * sc) * (1 - u * 0.24);
    const F = cur.F;
    const U = cur.U;
    const R = cur.Rt;
    const svx = (cur.x - cur.px) / stepDt;
    const svy = (cur.y - cur.py) / stepDt;
    const svz = (cur.z - cur.pz) / stepDt;
    const lead = 0.12;
    const waveBias = Math.sin(worm.slitherPh * 1.4 - i * 0.75);

    const updateLeg = (leg, other, side, bias) => {
      // Punto ideal: al lado, un poco adelantado y con la velocidad del cuerpo
      const ox = cur.x + R[0] * reach * side + F[0] * 0.1 * sc + clamp(svx * lead, -0.45, 0.45);
      const oy = cur.y + R[1] * reach * side + F[1] * 0.1 * sc + clamp(svy * lead, -0.45, 0.45);
      const oz = cur.z + R[2] * reach * side + F[2] * 0.1 * sc + clamp(svz * lead, -0.45, 0.45);
      const foot = probeFoot(cur, ox + U[0] * 0.3, oy + U[1] * 0.3, oz + U[2] * 0.3, gFn, maxDepth);

      if (!foot) {
        // Sin superficie: patalea en el aire
        leg.air = true;
        leg.stepping = false;
        const fl = Math.sin(time * 15 + i * 1.3 + side) * 0.22 * sc;
        const ax = cur.x + R[0] * side * reach * 0.85 - U[0] * 0.45 * sc + F[0] * fl;
        const ay = cur.y + R[1] * side * reach * 0.85 - U[1] * 0.45 * sc + F[1] * fl;
        const az = cur.z + R[2] * side * reach * 0.85 - U[2] * 0.45 * sc + F[2] * fl;
        const k = clamp(stepDt * 14, 0, 1);
        leg.wx = lerp(leg.wx, ax, k);
        leg.wy = lerp(leg.wy, ay, k);
        leg.wz = lerp(leg.wz, az, k);
      } else {
        const ix = foot[0];
        const iy = foot[1];
        const iz = foot[2];
        const err = Math.hypot(ix - leg.wx, iy - leg.wy, iz - leg.wz);
        if (leg.air || err > 2.4 * sc) {
          // Vuelve a tocar superficie: planta directa
          leg.air = false;
          leg.wx = leg.sx = leg.tx = ix;
          leg.wy = leg.sy = leg.ty = iy;
          leg.wz = leg.sz = leg.tz = iz;
          leg.stepping = false;
          leg.t = 0;
        } else if (!leg.stepping) {
          const trig = legStep * (0.85 + 0.25 * bias);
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
          const arc = Math.sin(p * Math.PI) * legLift;
          leg.wx = lerp(leg.sx, leg.tx, su) + U[0] * arc;
          leg.wy = lerp(leg.sy, leg.ty, su) + U[1] * arc;
          leg.wz = lerp(leg.sz, leg.tz, su) + U[2] * arc;
          if (p >= 1) {
            leg.stepping = false;
            leg.wx = leg.tx;
            leg.wy = leg.ty;
            leg.wz = leg.tz;
          }
        }
      }

      // IK de 2 huesos hasta el tobillo; la uña baja del tobillo a la punta clavada
      const hip = leg.hip;
      hip[0] = cur.x + R[0] * cur.r * 0.78 * side - U[0] * cur.r * 0.15;
      hip[1] = cur.y + R[1] * cur.r * 0.78 * side - U[1] * cur.r * 0.15;
      hip[2] = cur.z + R[2] * cur.r * 0.78 * side - U[2] * cur.r * 0.15;
      const ank = leg.ankle;
      ank[0] = leg.wx + U[0] * footDrop + R[0] * side * 0.05 * sc;
      ank[1] = leg.wy + U[1] * footDrop + R[1] * side * 0.05 * sc;
      ank[2] = leg.wz + U[2] * footDrop + R[2] * side * 0.05 * sc;
      // Polo: rodilla hacia el dorso y hacia fuera (pata de insecto, nunca doblada al revés)
      const pole = [U[0] * 0.92 + R[0] * side * 0.55, U[1] * 0.92 + R[1] * side * 0.55, U[2] * 0.92 + R[2] * side * 0.55];
      leg.knee = solveTwoBoneIK(hip, ank, l1, l2, pole);
      // Hueso de largo fijo: si el tobillo no se alcanza, la tibia apunta hacia él sin estirarse
      const kx = ank[0] - leg.knee[0];
      const ky = ank[1] - leg.knee[1];
      const kz = ank[2] - leg.knee[2];
      const kl = Math.hypot(kx, ky, kz) || 1;
      ank[0] = leg.knee[0] + (kx / kl) * l2;
      ank[1] = leg.knee[1] + (ky / kl) * l2;
      ank[2] = leg.knee[2] + (kz / kl) * l2;
    };

    updateLeg(cur.legL, cur.legR, -1, waveBias);
    updateLeg(cur.legR, cur.legL, 1, -waveBias);
  }
}

/** Multi-segment hit test for melee attacks, slashes, and projectiles. */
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
 * Returns array of severed world positions [x, y, z, r] for VFX/debris.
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
 * Puntos de antenas, forcípulas y patas de la cola (en mundo). Sin estado: lo usan el
 * renderizador y las pruebas. Devuelve listas de huesos [a, b, radio, tipo].
 */
export function wormExtras(worm, time = 0) {
  const out = [];
  const n = worm.aliveCount;
  if (!n) return out;
  const sc = worm.scale;
  const h = worm.segs[0];
  const F = h.F;
  const U = h.U;
  const R = h.Rt;
  const at = (o, f, u, r) => [o[0] + F[0] * f + U[0] * u + R[0] * r, o[1] + F[1] * f + U[1] * u + R[1] * r, o[2] + F[2] * f + U[2] * u + R[2] * r];
  const ho = [h.x, h.y, h.z];
  const hr = h.r;

  for (const side of [-1, 1]) {
    // Antenas: 6 artejos que se curvan hacia fuera y atrás y ondean
    let p = at(ho, hr * 0.8, hr * 0.12, side * hr * 0.3);
    let ang = 0.35;
    for (let k = 0; k < 6; k++) {
      ang += 0.13 + Math.sin(time * 3.1 + k * 0.8 + side * 1.7) * 0.09;
      const len = (0.34 - k * 0.025) * sc;
      const f = Math.cos(ang);
      const u = Math.sin(ang) * 0.55;
      const r = side * (0.42 + k * 0.05);
      const l = Math.hypot(f, u, r);
      const q = [p[0] + (F[0] * f + U[0] * u + R[0] * r) / l * len, p[1] + (F[1] * f + U[1] * u + R[1] * r) / l * len, p[2] + (F[2] * f + U[2] * u + R[2] * r) / l * len];
      out.push([p, q, (0.065 - k * 0.008) * sc, 'ant']);
      p = q;
    }
    // Forcípulas: base roja gruesa y garfio negro que se cierra hacia dentro
    const op = worm.jawOpen;
    const b0 = at(ho, hr * 0.45, -hr * 0.22, side * hr * 0.42);
    const b1 = at(ho, hr * 1.2, -hr * 0.3, side * hr * (0.62 + op * 0.45));
    const b2 = at(ho, hr * 1.85, -hr * 0.22, side * hr * (0.1 + op * 0.65));
    out.push([b0, b1, 0.15 * sc, 'fang']);
    out.push([b1, b2, 0.12 * sc, 'claw']);
  }

  // Patas de la cola: largas, hacia atrás y abiertas
  const t = worm.segs[n - 1];
  const TF = t.F;
  const TU = t.U;
  const TR = t.Rt;
  const ta = (f, u, r) => [t.x + TF[0] * f + TU[0] * u + TR[0] * r, t.y + TF[1] * f + TU[1] * u + TR[1] * r, t.z + TF[2] * f + TU[2] * u + TR[2] * r];
  for (const side of [-1, 1]) {
    const sw = Math.sin(time * 4 + side) * 0.08;
    const a = ta(-t.r * 0.4, 0, side * t.r * 0.6);
    const b = ta(-t.r * 0.4 - 0.75 * sc, 0.18 * sc, side * (t.r * 0.9 + 0.2 * sc + sw));
    const c = ta(-t.r * 0.4 - 1.45 * sc, 0.05 * sc, side * (t.r * 1.1 + 0.35 * sc + sw));
    out.push([a, b, 0.075 * sc, 'leg']);
    out.push([b, c, 0.06 * sc, 'claw']);
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Renderizador Sumi-e                                                */
/* ------------------------------------------------------------------ */

/** Placa dorsal acorazada: esfera deformada, facetada, con labio trasero y pestaña lateral. */
function plateGeometry(THREE) {
  const g = new THREE.SphereGeometry(1, 12, 8).toNonIndexed();
  const P = g.attributes.position;
  const col = new Float32Array(P.count * 3);
  const ink = [0.075, 0.065, 0.075];
  const rim = [0.42, 0.07, 0.07];
  const belly = [0.32, 0.2, 0.15];
  for (let i = 0; i < P.count; i++) {
    let x = P.getX(i);
    let y = P.getY(i);
    let z = P.getZ(i);
    const top = y > 0;
    // Más cuadrada que un óvalo: las placas encajan como una armadura, sin huecos
    x = Math.sign(x) * Math.pow(Math.abs(x), 0.72) * 1.3;
    z = Math.sign(z) * Math.pow(Math.abs(z), 0.8);
    y *= top ? 0.52 : 0.38;
    z *= z < 0 ? 0.98 : 0.62; // labio trasero más largo: las placas se solapan
    const e = Math.exp(-(y * y) / 0.012);
    x *= 1 + 0.16 * e; // pestaña lateral (paranoto)
    if (top) y += 0.1 * Math.max(0, 1 - Math.abs(x) / 0.55); // quilla
    if (top && z < -0.45) y += 0.07; // el borde trasero se levanta sobre la siguiente placa
    P.setXYZ(i, x, y, z);
    let c = ink;
    if (!top) c = belly;
    else if (z < -0.6 || Math.abs(x) > 1.2) c = rim;
    col[i * 3] = c[0];
    col[i * 3 + 1] = c[1];
    col[i * 3 + 2] = c[2];
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

/** Cabeza: escudo cefálico rojo, achatado y algo más ancho delante. */
function headGeometry(THREE) {
  const g = new THREE.SphereGeometry(1, 12, 8).toNonIndexed();
  const P = g.attributes.position;
  for (let i = 0; i < P.count; i++) {
    let x = P.getX(i);
    let y = P.getY(i);
    let z = P.getZ(i);
    // Escudo cefálico plano y ancho, algo más estrecho delante
    x = Math.sign(x) * Math.pow(Math.abs(x), 0.8) * (1.08 - Math.max(0, z) * 0.22);
    y *= y > 0 ? 0.36 : 0.26;
    z *= 1.0;
    if (y > 0 && z > 0.55) y -= (z - 0.55) * 0.2; // frente inclinada
    P.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  return g;
}

/** Racimo de ocelos (4 por lado) como una sola geometría. */
function eyesGeometry(THREE) {
  const parts = [];
  for (const sx of [-1, 1]) {
    for (let k = 0; k < 4; k++) {
      const s = new THREE.SphereGeometry(0.075 - k * 0.008, 6, 4);
      s.translate(sx * (0.5 + (k % 2) * 0.1), 0.26 - Math.floor(k / 2) * 0.08, 0.62 - k * 0.07);
      parts.push(s.toNonIndexed());
    }
  }
  let total = 0;
  for (const p of parts) total += p.attributes.position.count;
  const pos = new Float32Array(total * 3);
  const nor = new Float32Array(total * 3);
  let o = 0;
  for (const p of parts) {
    pos.set(p.attributes.position.array, o * 3);
    nor.set(p.attributes.normal.array, o * 3);
    o += p.attributes.position.count;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  return g;
}

/** Three.js Sumi-e renderer for the Ōmukade: 5 InstancedMesh + cabeza (3 mallas). */
export function createRenderer({ THREE, scene, maxSegments = 22 } = {}) {
  const root = new THREE.Group();
  root.visible = false;
  scene.add(root);

  const maxBones = maxSegments * 4 + 32;
  const maxClaws = maxSegments * 4 + 16;
  const mat4 = new THREE.Matrix4();
  const vX = new THREE.Vector3();
  const vY = new THREE.Vector3();
  const vZ = new THREE.Vector3();
  const vA = new THREE.Vector3();
  const vB = new THREE.Vector3();
  const vDir = new THREE.Vector3();
  const vUp = new THREE.Vector3(0, 1, 0);
  const vS = new THREE.Vector3();
  const qTmp = new THREE.Quaternion();
  const C = (h) => new THREE.Color(h);
  const colWhite = C(0xffffff);
  const colHurt = new THREE.Color(1.7, 1.05, 1.05);
  const colRidge = C(0xc8102e);
  const colRidgeStun = C(0xe2c275);
  const colRidgePeril = C(0xff4a2a);
  const colLeg = C(0xb3261e);
  const colLegDark = C(0x5e1412);
  const colClaw = C(0x120d0f);
  const colAnt = C(0x7a1712);
  const colFang = C(0x8e1418);

  // 1. Placas acorazadas (color por vértice × color por instancia)
  const plateGeo = plateGeometry(THREE);
  const plateMat = new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true, flatShading: true });
  const plates = new THREE.InstancedMesh(plateGeo, plateMat, maxSegments);
  plates.frustumCulled = false;
  plates.castShadow = true;
  plates.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  root.add(plates);

  // Contorno de tinta (casco invertido)
  const outMat = new THREE.MeshBasicMaterial({ color: 0x0b090a, side: THREE.BackSide });
  const platesOut = new THREE.InstancedMesh(plateGeo, outMat, maxSegments);
  platesOut.frustumCulled = false;
  platesOut.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  root.add(platesOut);

  // 2. Quilla roja lacada sobre cada placa (también es la señal de aviso/aturdido)
  const ridgeGeo = new THREE.OctahedronGeometry(1, 0);
  const ridgeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const ridges = new THREE.InstancedMesh(ridgeGeo, ridgeMat, maxSegments);
  ridges.frustumCulled = false;
  ridges.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  root.add(ridges);

  // 3. Huesos (patas, antenas, forcípulas, patas de la cola): cilindro que se afila, base en 0
  const boneGeo = new THREE.CylinderGeometry(0.62, 1, 1, 6, 1);
  boneGeo.translate(0, 0.5, 0);
  const boneMat = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true });
  const bones = new THREE.InstancedMesh(boneGeo, boneMat, maxBones);
  bones.frustumCulled = false;
  bones.castShadow = true;
  bones.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  root.add(bones);

  // 4. Uñas, garfios y pinchos: cono con la base en 0 y la punta en +1
  const clawGeo = new THREE.ConeGeometry(1, 1, 5, 1);
  clawGeo.translate(0, 0.5, 0);
  const clawMat = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true });
  const claws = new THREE.InstancedMesh(clawGeo, clawMat, maxClaws);
  claws.frustumCulled = false;
  claws.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  root.add(claws);

  // 5. Cabeza: escudo rojo + contorno + ocelos
  const headGroup = new THREE.Group();
  const hGeo = headGeometry(THREE);
  const headMat = new THREE.MeshLambertMaterial({ color: 0x9e1a16, flatShading: true });
  const headMesh = new THREE.Mesh(hGeo, headMat);
  headMesh.castShadow = true;
  headGroup.add(headMesh);
  const headOut = new THREE.Mesh(hGeo, outMat);
  headOut.scale.setScalar(1.07);
  headGroup.add(headOut);
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0a0809 });
  const eyes = new THREE.Mesh(eyesGeometry(THREE), eyeMat);
  headGroup.add(eyes);
  headGroup.matrixAutoUpdate = false;
  root.add(headGroup);

  let nb = 0;
  let nc = 0;
  function seg(mesh, idx, a, b, rad, col) {
    vA.set(a[0], a[1], a[2]);
    vB.set(b[0], b[1], b[2]);
    vDir.subVectors(vB, vA);
    const len = vDir.length();
    if (len < 1e-4) return false;
    vDir.divideScalar(len);
    qTmp.setFromUnitVectors(vUp, vDir);
    vS.set(rad, len, rad);
    mat4.compose(vA, qTmp, vS);
    mesh.setMatrixAt(idx, mat4);
    mesh.setColorAt(idx, col);
    return true;
  }
  const bone = (a, b, rad, col) => {
    if (nb < maxBones && seg(bones, nb, a, b, rad, col)) nb++;
  };
  const claw = (a, b, rad, col) => {
    if (nc < maxClaws && seg(claws, nc, a, b, rad, col)) nc++;
  };
  function basis(s, sx, sy, sz, ox, oy, oz) {
    vX.set(s.Rt[0], s.Rt[1], s.Rt[2]).multiplyScalar(sx);
    vY.set(s.U[0], s.U[1], s.U[2]).multiplyScalar(sy);
    vZ.set(s.F[0], s.F[1], s.F[2]).multiplyScalar(sz);
    mat4.makeBasis(vX, vY, vZ);
    mat4.setPosition(ox, oy, oz);
    return mat4;
  }

  function sync(worm, { hurt = false, stunned = false, peril = false, ink = true, time = 0 } = {}) {
    if (!worm || worm.aliveCount <= 0) {
      root.visible = false;
      return;
    }
    root.visible = true;
    const segs = worm.segs;
    const n = Math.min(worm.aliveCount, maxSegments);
    const sc = worm.scale;
    nb = 0;
    nc = 0;

    // Cabeza
    const h = segs[0];
    headGroup.matrix.copy(basis(h, h.r * 0.9, h.r * 0.9, h.r * 0.9, h.x, h.y, h.z));
    headGroup.matrixWorldNeedsUpdate = true;
    headMat.color.setHex(hurt ? 0xff5a4a : 0x9e1a16);
    headOut.visible = !!ink;

    const plateCol = hurt ? colHurt : colWhite;
    const ridgeCol = stunned ? colRidgeStun : peril ? colRidgePeril : colRidge;
    const legCol = hurt ? colWhite : colLeg;

    for (let i = 1; i < n; i++) {
      const s = segs[i];
      const k = i - 1;
      const roll = Math.sin(worm.slitherPh - i * 0.5) * 0.06;
      // Placa
      plates.setMatrixAt(k, basis(s, s.r, s.r, s.r, s.x + s.U[0] * roll * s.r, s.y + s.U[1] * roll * s.r, s.z + s.U[2] * roll * s.r));
      plates.setColorAt(k, plateCol);
      platesOut.setMatrixAt(k, basis(s, s.r * 1.07, s.r * 1.1, s.r * 1.05, s.x, s.y, s.z));
      // Quilla
      const pulse = peril ? 1.25 + Math.sin(time * 24 + i) * 0.2 : 1;
      const ry = s.r * 0.62;
      ridges.setMatrixAt(k, basis(s, s.r * 0.12 * pulse, s.r * 0.14 * pulse, s.r * 0.55, s.x + s.U[0] * ry, s.y + s.U[1] * ry, s.z + s.U[2] * ry));
      ridges.setColorAt(k, ridgeCol);

      // Pinchos laterales hacia fuera y atrás
      for (const side of [-1, 1]) {
        const ox = s.x + s.Rt[0] * side * s.r * 1.3 + s.U[0] * s.r * 0.05 - s.F[0] * s.r * 0.25;
        const oy = s.y + s.Rt[1] * side * s.r * 1.3 + s.U[1] * s.r * 0.05 - s.F[1] * s.r * 0.25;
        const oz = s.z + s.Rt[2] * side * s.r * 1.3 + s.U[2] * s.r * 0.05 - s.F[2] * s.r * 0.25;
        const L = s.r * 0.42;
        claw([ox, oy, oz], [ox + (s.Rt[0] * side * 0.8 - s.F[0] * 0.6 + s.U[0] * 0.25) * L, oy + (s.Rt[1] * side * 0.8 - s.F[1] * 0.6 + s.U[1] * 0.25) * L, oz + (s.Rt[2] * side * 0.8 - s.F[2] * 0.6 + s.U[2] * 0.25) * L], s.r * 0.09, colClaw);
      }

      // Patas: fémur (rojo), tibia (rojo oscuro) y uña negra
      if (i < n - 1) {
        for (const lg of [s.legL, s.legR]) {
          if (!lg || !lg.knee) continue;
          bone(lg.hip, lg.knee, 0.085 * sc, legCol);
          bone(lg.knee, lg.ankle, 0.065 * sc, hurt ? colWhite : colLegDark);
          {
            const a = lg.ankle;
            const dx = lg.wx - a[0];
            const dy = lg.wy - a[1];
            const dz = lg.wz - a[2];
            const d = Math.hypot(dx, dy, dz) || 1;
            const L = 0.2 * sc; // uña de largo fijo hacia el pie clavado
            claw(a, [a[0] + (dx / d) * L, a[1] + (dy / d) * L, a[2] + (dz / d) * L], 0.05 * sc, colClaw);
          }
        }
      }
    }

    // Antenas, forcípulas y patas de la cola
    const ex = wormExtras(worm, time);
    for (const e of ex) {
      if (e[3] === 'claw') claw(e[0], e[1], e[2], colClaw);
      else bone(e[0], e[1], e[2], e[3] === 'ant' ? colAnt : e[3] === 'fang' ? colFang : legCol);
    }

    plates.count = n - 1;
    platesOut.count = n - 1;
    platesOut.visible = !!ink;
    ridges.count = n - 1;
    bones.count = nb;
    claws.count = nc;
    for (const m of [plates, platesOut, ridges, bones, claws]) {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }

  function hide() {
    root.visible = false;
  }

  return { root, sync, hide };
}

/* ------------------------------------------------------------------ */
/* Hidra de ocho cabezas (Yamata-no-Orochi, c2-9)                      */
/* ------------------------------------------------------------------ */

/*
 * Cada cuello es una cadena de eslabones de LARGO FIJO anclada al cuerpo (como el cuerpo del Ōmukade, pero en el aire):
 *  1. la cabeza es un punto con muelle y amortiguación (inercia) que persigue su objetivo, sin pasar del alcance del cuello;
 *  2. de ahí sale una curva de Bézier cúbica (tangente de arranque hacia arriba y afuera, tangente de llegada = hacia donde mira la cabeza)
 *     cuyo largo de arco se ajusta al largo del cuello: nunca se estira, se arquea en S cuando la cabeza está cerca;
 *  3. los nodos siguen esa curva con retraso (más en la punta) y un pase desde el ancla recompone los eslabones: largo fijo,
 *     ángulo máximo entre eslabones (nada de dobleces imposibles), nunca bajo el suelo y fuera del cuerpo.
 */
export const HYDRA = {
  heads: 8,
  links: 9,
  link: 0.82, // largo de cada eslabón (m)
  bodyR: 2.5,
  anchorR: 1.55, // radio del anillo de anclajes alrededor del cuerpo
  anchorY: 1.7,
  maxBend: 0.62, // rad entre eslabones seguidos (~35°)
  baseBend: 0.5, // el primer eslabón sale de la tangente del ancla
  k: 46, // rigidez del muelle de la cabeza
  zeta: 0.85, // amortiguación (1 = crítica)
  minReach: 1.8,
  maxReach: 0.985, // fracción del largo del cuello
  lag: [30, 12], // seguimiento de los nodos: base y punta (1/s)
};

const v3 = {
  len: (a) => Math.hypot(a[0], a[1], a[2]),
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  norm(a, f = [0, 1, 0]) {
    const l = Math.hypot(a[0], a[1], a[2]);
    return l < 1e-9 ? f.slice() : [a[0] / l, a[1] / l, a[2] / l];
  },
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
};

function bez(P0, P1, P2, P3, t) {
  const u = 1 - t;
  const a = u * u * u;
  const b = 3 * u * u * t;
  const c = 3 * u * t * t;
  const d = t * t * t;
  return [a * P0[0] + b * P1[0] + c * P2[0] + d * P3[0], a * P0[1] + b * P1[1] + c * P2[1] + d * P3[1], a * P0[2] + b * P1[2] + c * P2[2] + d * P3[2]];
}
const BZN = 20;
function bezLen(P0, P1, P2, P3) {
  let L = 0;
  let o = P0;
  for (let i = 1; i <= BZN; i++) {
    const p = bez(P0, P1, P2, P3, i / BZN);
    L += Math.hypot(p[0] - o[0], p[1] - o[1], p[2] - o[2]);
    o = p;
  }
  return L;
}
/** Gira `dir` hacia `prev` lo justo para que el ángulo entre los dos no pase de `max`. */
function limitBend(dir, prev, max) {
  const c = Math.max(-1, Math.min(1, v3.dot(dir, prev)));
  const ang = Math.acos(c);
  if (ang <= max) return dir;
  const s = Math.sin(ang);
  if (s < 1e-6) return dir; // opuestos exactos: no hay un lado mejor que otro, se queda (no ocurre con el muelle)
  const t = max / ang;
  const a = Math.sin((1 - t) * ang) / s;
  const b = Math.sin(t * ang) / s;
  return v3.norm([prev[0] * a + dir[0] * b, prev[1] * a + dir[1] * b, prev[2] * a + dir[2] * b], prev);
}

/** Estado de la hidra: cuerpo en (x,y,z) mirando a `yaw` y `heads` cuellos repartidos en un anillo. */
export function createHydra({ x = 0, y = 0, z = 0, yaw = 0, heads = HYDRA.heads, links = HYDRA.links, link = HYDRA.link, scale = 1 } = {}) {
  const H = { x, y, z, yaw, scale, links, link: link * scale, t: 0, bodyR: HYDRA.bodyR * scale, heads: [], reach: links * link * scale };
  for (let i = 0; i < heads; i++) {
    const a = (i / heads) * Math.PI * 2 + Math.PI / heads;
    const h = { i, a, dead: false, cut: 0, fall: null, jaw: 0, k: HYDRA.k, tgt: null, face: null, limp: 0, nodes: [], tip: [0, 0, 0], vel: [0, 0, 0], dir: [0, 0, 1], seed: i * 1.7 + 0.3 };
    for (let k = 0; k <= links; k++) h.nodes.push([x, y, z]);
    H.heads.push(h);
  }
  placeHydra(H);
  return H;
}
/** Anclaje del cuello i en el mundo y su tangente de salida (arriba y afuera). */
export function hydraAnchor(H, i) {
  const h = H.heads[i];
  const a = h.a + H.yaw;
  const r = HYDRA.anchorR * H.scale;
  const ox = Math.sin(a);
  const oz = Math.cos(a);
  return { p: [H.x + ox * r, H.y + HYDRA.anchorY * H.scale, H.z + oz * r], d: v3.norm([ox * 0.55, 0.85, oz * 0.55]), out: [ox, 0, oz] };
}
/** Pone todos los cuellos en su reposo (cabeza a media altura, hacia fuera) sin animar. */
function placeHydra(H) {
  for (const h of H.heads) {
    const an = hydraAnchor(H, h.i);
    h.tip = [an.p[0] + an.out[0] * 4.4, H.y + 3.2 * H.scale, an.p[2] + an.out[2] * 4.4];
    h.vel = [0, 0, 0];
    h.dir = v3.norm([an.out[0], 0.1, an.out[2]]);
    buildNeck(H, h, 1, true);
  }
}
/** Objetivo de reposo de una cabeza: se mece en un arco delante de su ancla. */
export function hydraIdleTarget(H, i, time) {
  const h = H.heads[i];
  const an = hydraAnchor(H, i);
  const s = H.scale;
  const sw = Math.sin(time * 0.7 + h.seed);
  const r = (5.0 + 1.1 * Math.sin(time * 0.53 + h.seed * 1.3)) * s;
  const ang = Math.atan2(an.out[0], an.out[2]) + 0.22 * sw;
  return [H.x + Math.sin(ang) * (r + HYDRA.anchorR * s), H.y + (2.3 + 0.6 * Math.sin(time * 0.9 + h.seed * 2.1)) * s, H.z + Math.cos(ang) * (r + HYDRA.anchorR * s)];
}
/** Objetivo con el cuello sin fuerzas (aturdido o muerto): la cabeza descansa en el suelo alrededor del cuerpo. */
export function hydraLimpTarget(H, i, groundY = 0) {
  const an = hydraAnchor(H, i);
  const s = H.scale;
  return [H.x + an.out[0] * (4.3 + (i % 3) * 0.55) * s, groundY + 0.55 * s, H.z + an.out[2] * (4.3 + (i % 3) * 0.55) * s];
}

/** Recompone los nodos del cuello a partir de la curva ideal. `snap` = sin retraso. */
function buildNeck(H, h, dt, snap, gFn) {
  const n = H.links;
  const L = H.reach;
  const an = hydraAnchor(H, h.i);
  const P0 = an.p;
  const P3 = h.tip;
  const d0 = an.d;
  const d3 = h.face ? v3.norm(h.face, h.dir) : v3.norm(v3.sub(P3, P0), h.dir);
  // asa de la Bézier para que el largo de arco sea el del cuello
  const D = v3.len(v3.sub(P3, P0));
  let lo = 0.02 * L;
  let hi = 1.7 * L;
  let s = lo;
  if (bezLen(P0, [P0[0] + d0[0] * hi, P0[1] + d0[1] * hi, P0[2] + d0[2] * hi], [P3[0] - d3[0] * hi, P3[1] - d3[1] * hi, P3[2] - d3[2] * hi], P3) < L) s = hi;
  else {
    for (let it = 0; it < 14; it++) {
      s = (lo + hi) / 2;
      const l = bezLen(P0, [P0[0] + d0[0] * s, P0[1] + d0[1] * s, P0[2] + d0[2] * s], [P3[0] - d3[0] * s, P3[1] - d3[1] * s, P3[2] - d3[2] * s], P3);
      if (l < L) lo = s;
      else hi = s;
    }
  }
  const P1 = [P0[0] + d0[0] * s, P0[1] + d0[1] * s, P0[2] + d0[2] * s];
  const P2 = [P3[0] - d3[0] * s, P3[1] - d3[1] * s, P3[2] - d3[2] * s];
  // muestras equiespaciadas por arco
  const M = 48;
  const pts = [P0];
  const cum = [0];
  for (let i = 1; i <= M; i++) {
    const p = bez(P0, P1, P2, P3, i / M);
    pts.push(p);
    cum.push(cum[i - 1] + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1], p[2] - pts[i - 1][2]));
  }
  const total = cum[M];
  const ideal = [P0];
  let j = 1;
  for (let k = 1; k <= n; k++) {
    const want = (total * k) / n;
    while (j < M && cum[j] < want) j++;
    const f = (want - cum[j - 1]) / Math.max(1e-9, cum[j] - cum[j - 1]);
    const a = pts[j - 1];
    const b = pts[j];
    ideal.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]);
  }
  // los nodos siguen la curva con retraso y un pase desde el ancla fija largo y ángulo
  const N = h.nodes;
  N[0] = P0.slice();
  let prev = d0;
  const ln = H.link;
  const cx = H.x;
  const cy = H.y + 1.4 * H.scale;
  const cz = H.z;
  const br = H.bodyR;
  for (let k = 1; k <= n; k++) {
    const u = (k - 1) / Math.max(1, n - 1);
    const lam = HYDRA.lag[0] + (HYDRA.lag[1] - HYDRA.lag[0]) * u;
    const f = snap ? 1 : Math.min(1, dt * lam);
    const cur = N[k];
    const q = [cur[0] + (ideal[k][0] - cur[0]) * f, cur[1] + (ideal[k][1] - cur[1]) * f, cur[2] + (ideal[k][2] - cur[2]) * f];
    let dir = v3.norm(v3.sub(q, N[k - 1]), prev);
    dir = limitBend(dir, prev, k === 1 ? HYDRA.baseBend : HYDRA.maxBend);
    let p = [N[k - 1][0] + dir[0] * ln, N[k - 1][1] + dir[1] * ln, N[k - 1][2] + dir[2] * ln];
    if (gFn) {
      const g = gFn(p[0], p[2]) + 0.38 * H.scale;
      if (p[1] < g) {
        // sube el eslabón al suelo sin estirarlo: se levanta el rumbo y se reescribe el largo
        const dy = g - N[k - 1][1];
        const hy = Math.max(-0.98, Math.min(0.98, dy / ln));
        const hz = Math.hypot(dir[0], dir[2]) || 1;
        const sc = Math.sqrt(1 - hy * hy) / hz;
        dir = limitBend([dir[0] * sc, hy, dir[2] * sc], prev, k === 1 ? HYDRA.baseBend : HYDRA.maxBend);
        p = [N[k - 1][0] + dir[0] * ln, N[k - 1][1] + dir[1] * ln, N[k - 1][2] + dir[2] * ln];
      }
    }
    if (k >= 2) {
      // fuera del cuerpo (elipsoide aplastado)
      const ex = p[0] - cx;
      const ey = (p[1] - cy) * 1.5;
      const ez = p[2] - cz;
      const dd = Math.hypot(ex, ey, ez);
      if (dd < br * 0.92 && dd > 1e-6) {
        const kk = (br * 0.92) / dd;
        const np = [cx + ex * kk, cy + (ey * kk) / 1.5, cz + ez * kk];
        dir = limitBend(v3.norm(v3.sub(np, N[k - 1]), prev), prev, HYDRA.maxBend);
        p = [N[k - 1][0] + dir[0] * ln, N[k - 1][1] + dir[1] * ln, N[k - 1][2] + dir[2] * ln];
      }
    }
    N[k] = p;
    prev = dir;
  }
  h.dir = prev;
}

/**
 * Avanza la hidra un paso. opts: tips[i] = [x,y,z] objetivo de la cabeza i (si falta, reposo), faces[i] = hacia dónde mira,
 * k[i] = rigidez, limp = todas sin fuerzas (aturdida o muerta), groundAtFn(x,z), groundY.
 */
export function stepHydra(H, dt, time, { tips = null, faces = null, ks = null, jaws = null, limp = false, groundAtFn = null, groundY = 0, pos = null } = {}) {
  const d = Math.min(0.05, Math.max(0.001, dt));
  H.t += d;
  if (pos) {
    H.x = pos[0];
    H.y = pos[1];
    H.z = pos[2];
    if (pos[3] != null) H.yaw = pos[3];
  }
  for (const h of H.heads) {
    if (h.fall) stepFall(H, h, d, groundAtFn, groundY);
    if (h.dead && !h.cut) continue;
    const an = hydraAnchor(H, h.i);
    let T = tips && tips[h.i] ? tips[h.i] : limp || h.limp > 0 ? hydraLimpTarget(H, h.i, groundAtFn ? groundAtFn(H.x, H.z) : groundY) : hydraIdleTarget(H, h.i, time);
    if (h.dead) T = [an.p[0] + an.out[0] * 1.3, an.p[1] + 1.1, an.p[2] + an.out[2] * 1.3]; // muñón
    h.tgt = T;
    h.face = faces && faces[h.i] ? faces[h.i] : null;
    const reach = (h.dead ? H.link * h.cut : H.reach) * HYDRA.maxReach;
    // clamp de alcance
    let dx = T[0] - an.p[0];
    let dy = T[1] - an.p[1];
    let dz = T[2] - an.p[2];
    let dl = Math.hypot(dx, dy, dz);
    if (dl > reach) {
      const k = reach / dl;
      T = [an.p[0] + dx * k, an.p[1] + dy * k, an.p[2] + dz * k];
    } else if (dl < HYDRA.minReach * H.scale && !h.dead) {
      const k = (HYDRA.minReach * H.scale) / Math.max(dl, 1e-6);
      T = [an.p[0] + dx * k, an.p[1] + dy * k, an.p[2] + dz * k];
    }
    // muelle amortiguado
    const k = (ks && ks[h.i] != null ? ks[h.i] : h.k) * (limp || h.limp > 0 ? 0.18 : 1);
    const c = 2 * Math.sqrt(k) * HYDRA.zeta;
    for (let q = 0; q < 3; q++) {
      h.vel[q] += ((T[q] - h.tip[q]) * k - h.vel[q] * c) * d;
      h.tip[q] += h.vel[q] * d;
    }
    // el muelle no puede sacar la cabeza del alcance
    dx = h.tip[0] - an.p[0];
    dy = h.tip[1] - an.p[1];
    dz = h.tip[2] - an.p[2];
    dl = Math.hypot(dx, dy, dz);
    if (dl > reach) {
      const kk = reach / dl;
      h.tip = [an.p[0] + dx * kk, an.p[1] + dy * kk, an.p[2] + dz * kk];
      const vr = (h.vel[0] * dx + h.vel[1] * dy + h.vel[2] * dz) / dl;
      if (vr > 0) for (let q = 0; q < 3; q++) h.vel[q] -= (vr * [dx, dy, dz][q]) / dl;
    }
    if (groundAtFn) {
      const g = groundAtFn(h.tip[0], h.tip[2]) + 0.45 * H.scale;
      if (h.tip[1] < g) {
        h.tip[1] = g;
        if (h.vel[1] < 0) h.vel[1] = 0;
      }
    }
    if (jaws && jaws[h.i] != null) h.jaw += (jaws[h.i] - h.jaw) * Math.min(1, d * 14);
    else h.jaw += ((limp ? 0.5 : 0.08 + 0.05 * Math.sin(time * 2 + h.seed)) - h.jaw) * Math.min(1, d * 6);
    if (h.limp > 0) h.limp = Math.max(0, h.limp - d);
    buildNeck(H, h, d, false, groundAtFn ? (x, z) => groundAtFn(x, z) : null);
  }
}
function stepFall(H, h, d, gFn, groundY) {
  const f = h.fall;
  f.t += d;
  f.v[1] -= 24 * d;
  for (let q = 0; q < 3; q++) f.p[q] += f.v[q] * d;
  const g = (gFn ? gFn(f.p[0], f.p[2]) : groundY) + 0.4;
  if (f.p[1] < g) {
    f.p[1] = g;
    f.v[1] = Math.abs(f.v[1]) > 3 ? -f.v[1] * 0.3 : 0;
    f.v[0] *= 0.7;
    f.v[2] *= 0.7;
  }
  if (f.t > 3.2) h.fall = null;
}
/** Hacia dónde mira y a qué altura está la cabeza i (para el hit test y las pruebas). */
export function hydraHead(H, i) {
  const h = H.heads[i];
  return { p: h.tip, dir: h.dir, jaw: h.jaw };
}
/** Largo real de cada eslabón de un cuello (todos deben dar `link`). */
export function hydraLinks(H, i) {
  const N = H.heads[i].nodes;
  const out = [];
  for (let k = 1; k < N.length; k++) out.push(Math.hypot(N[k][0] - N[k - 1][0], N[k][1] - N[k - 1][1], N[k][2] - N[k - 1][2]));
  return out;
}
/** Ángulo (rad) entre eslabones seguidos de un cuello; el primero se mide contra la tangente del ancla. */
export function hydraBends(H, i) {
  const N = H.heads[i].nodes;
  const an = hydraAnchor(H, i);
  const out = [];
  let prev = an.d;
  for (let k = 1; k < N.length; k++) {
    const d = v3.norm(v3.sub(N[k], N[k - 1]), prev);
    out.push(Math.acos(Math.max(-1, Math.min(1, v3.dot(d, prev)))));
    prev = d;
  }
  return out;
}
/** ¿Qué cabeza (o cuello) está en (px,py,pz)? Cabezas primero. */
export function hitTestHydra(H, px, py, pz, radius = 0.9) {
  let best = null;
  let bd = 1e9;
  for (const h of H.heads) {
    if (h.dead && !h.fall) continue;
    const p = h.dead ? h.fall.p : h.tip;
    const d = Math.hypot(px - p[0], py - p[1], pz - p[2]);
    const lim = 0.95 * H.scale + radius;
    if (d < lim && d < bd) {
      bd = d;
      best = { head: h.i, part: 'head', dist: d };
    }
  }
  if (best) return best;
  for (const h of H.heads) {
    if (h.dead) continue;
    for (let k = 2; k < H.links; k++) {
      const q = h.nodes[k];
      const d = Math.hypot(px - q[0], py - q[1], pz - q[2]);
      if (d < 0.5 * H.scale + radius && d < bd) {
        bd = d;
        best = { head: h.i, part: 'neck', dist: d };
      }
    }
  }
  return best;
}
/** Corta la cabeza i: el cuello queda en un muñón de 2 eslabones y la cabeza sale despedida. Devuelve la posición (para los efectos) o null. */
export function severHead(H, i, vel = null) {
  const h = H.heads[i];
  if (!h || h.dead) return null;
  h.dead = true;
  h.cut = 2;
  h.fall = { p: h.tip.slice(), v: vel ? vel.slice() : [h.vel[0] * 0.5, 4, h.vel[2] * 0.5], t: 0, dir: h.dir.slice() };
  return { p: h.tip.slice(), stump: h.nodes[2].slice(), dir: h.dir.slice() };
}
export function hydraAlive(H) {
  return H.heads.filter((h) => !h.dead).length;
}
/** Puntos de las bocas y los ojos de cada cabeza para las pruebas y los efectos (en el mundo). */
export function hydraMouth(H, i) {
  const h = H.heads[i];
  const f = h.dir;
  const s = H.scale;
  return [h.tip[0] + f[0] * 0.95 * s, h.tip[1] + f[1] * 0.95 * s - 0.12 * s, h.tip[2] + f[2] * 0.95 * s];
}

function snakeHeadGeometry(THREE) {
  const g = new THREE.SphereGeometry(1, 10, 6).toNonIndexed();
  const P = g.attributes.position;
  const col = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) {
    let x = P.getX(i);
    let y = P.getY(i);
    let z = P.getZ(i);
    const f = Math.max(0, z); // hocico: se afila hacia delante
    x *= 0.78 * (1 - 0.42 * f);
    y *= 0.5 * (1 - 0.3 * f);
    z *= 1.45;
    if (y > 0 && z > -0.2 && z < 0.7) y += 0.08 * (1 - Math.abs(x) / 0.8); // frente
    P.setXYZ(i, x, y, z);
    const c = y > 0.12 ? [0.075, 0.065, 0.075] : [0.3, 0.06, 0.07];
    col[i * 3] = c[0];
    col[i * 3 + 1] = c[1];
    col[i * 3 + 2] = c[2];
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}
function jawGeometry(THREE) {
  const g = new THREE.SphereGeometry(1, 8, 5).toNonIndexed();
  const P = g.attributes.position;
  for (let i = 0; i < P.count; i++) {
    let x = P.getX(i);
    let y = P.getY(i);
    let z = P.getZ(i);
    const f = Math.max(0, z);
    x *= 0.6 * (1 - 0.4 * f);
    y *= 0.2;
    z *= 1.2;
    P.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  return g;
}

/** Renderizador Sumi-e de la hidra: cuerpo, plazas de cuello, cabezas, mandíbulas, ojos y colmillos en pocas llamadas de dibujo. */
export function createHydraRenderer({ THREE, scene, maxHeads = HYDRA.heads, links = HYDRA.links } = {}) {
  const root = new THREE.Group();
  root.visible = false;
  scene.add(root);
  const C = (h) => new THREE.Color(h);
  const mat4 = new THREE.Matrix4();
  const vX = new THREE.Vector3();
  const vY = new THREE.Vector3();
  const vZ = new THREE.Vector3();
  const colWhite = C(0xffffff);
  const colHurt = new THREE.Color(1.7, 1.05, 1.05);
  const colRidge = C(0xc8102e);
  const colRidgeStun = C(0xe2c275);
  const colPeril = C(0xff4a2a);
  const outMat = new THREE.MeshBasicMaterial({ color: 0x0b090a, side: THREE.BackSide });

  // cuerpo: elipsoide aplastado con el lomo negro y la barriga clara, más 9 pinchos rojos en el lomo
  const bodyGeo = new THREE.SphereGeometry(1, 14, 9).toNonIndexed();
  {
    const P = bodyGeo.attributes.position;
    const col = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) {
      const y = P.getY(i);
      const c = y > -0.1 ? [0.08, 0.07, 0.085] : [0.42, 0.34, 0.3];
      col[i * 3] = c[0];
      col[i * 3 + 1] = c[1];
      col[i * 3 + 2] = c[2];
    }
    bodyGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    bodyGeo.computeVertexNormals();
  }
  const bodyMat = new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true, flatShading: true });
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.castShadow = true;
  body.matrixAutoUpdate = false;
  root.add(body);
  const bodyOut = new THREE.Mesh(bodyGeo, outMat);
  bodyOut.matrixAutoUpdate = false;
  root.add(bodyOut);
  const spikeGeo = new THREE.ConeGeometry(1, 1, 5, 1);
  spikeGeo.translate(0, 0.5, 0);
  const spikeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const spikes = new THREE.InstancedMesh(spikeGeo, spikeMat, 14);
  spikes.frustumCulled = false;
  spikes.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  root.add(spikes);

  // placas de cuello (reutilizan la placa del Ōmukade)
  const nPl = maxHeads * links;
  const plateGeo = plateGeometry(THREE);
  const plateMat = new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true, flatShading: true });
  const plates = new THREE.InstancedMesh(plateGeo, plateMat, nPl);
  const platesOut = new THREE.InstancedMesh(plateGeo, outMat, nPl);
  const ridges = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }), nPl);
  for (const m of [plates, platesOut, ridges]) {
    m.frustumCulled = false;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    root.add(m);
  }
  plates.castShadow = true;

  // cabezas, mandíbulas, ojos y colmillos
  const hGeo = snakeHeadGeometry(THREE);
  const headMat = new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true, flatShading: true });
  const heads = new THREE.InstancedMesh(hGeo, headMat, maxHeads);
  const headsOut = new THREE.InstancedMesh(hGeo, outMat, maxHeads);
  const jawMesh = new THREE.InstancedMesh(jawGeometry(THREE), new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true }), maxHeads);
  const eyes = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffffff }), maxHeads * 2);
  const fangGeo = new THREE.ConeGeometry(1, 1, 4, 1);
  fangGeo.translate(0, -0.5, 0); // la punta hacia abajo
  const fangs = new THREE.InstancedMesh(fangGeo, new THREE.MeshBasicMaterial({ color: 0xf2eee4 }), maxHeads * 2);
  for (const m of [heads, headsOut, jawMesh, eyes, fangs]) {
    m.frustumCulled = false;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    root.add(m);
  }
  heads.castShadow = true;
  const up = new THREE.Vector3(0, 1, 0);
  const tmpF = new THREE.Vector3();
  const tmpR = new THREE.Vector3();
  const tmpU = new THREE.Vector3();
  const tmpP = new THREE.Vector3();
  const tmpQ = new THREE.Quaternion();
  const sc = new THREE.Vector3();
  /** matriz con base (F delante, U arriba aproximado) y escala (sx,sy,sz) en la posición p */
  function frame(out, p, f, sx, sy, sz, rollUp = up) {
    tmpF.set(f[0], f[1], f[2]).normalize();
    tmpR.crossVectors(rollUp, tmpF);
    if (tmpR.lengthSq() < 1e-6) tmpR.set(1, 0, 0);
    tmpR.normalize();
    tmpU.crossVectors(tmpF, tmpR);
    vX.copy(tmpR).multiplyScalar(sx);
    vY.copy(tmpU).multiplyScalar(sy);
    vZ.copy(tmpF).multiplyScalar(sz);
    out.makeBasis(vX, vY, vZ);
    out.setPosition(p[0], p[1], p[2]);
    return out;
  }
  function offs(p, f, u, fw, uu, rr) {
    // punto a fw delante, uu arriba y rr a la derecha de una cabeza en p mirando a f
    tmpF.set(f[0], f[1], f[2]).normalize();
    tmpR.crossVectors(up, tmpF);
    if (tmpR.lengthSq() < 1e-6) tmpR.set(1, 0, 0);
    tmpR.normalize();
    tmpU.crossVectors(tmpF, tmpR);
    return [p[0] + tmpF.x * fw + tmpU.x * uu + tmpR.x * rr, p[1] + tmpF.y * fw + tmpU.y * uu + tmpR.y * rr, p[2] + tmpF.z * fw + tmpU.z * uu + tmpR.z * rr];
  }
  let np = 0;

  /**
   * hd: [{col: 0xrrggbb de los ojos y la boca, tel: bool (aviso)}] por cabeza. opts: hurt, stunned, ink, time, fade (0-1, encoge al morir).
   */
  function sync(H, hd = [], { hurt = false, stunned = false, ink = true, time = 0, fade = 0, redEyes = false } = {}) {
    if (!H) {
      root.visible = false;
      return;
    }
    root.visible = true;
    const s = H.scale * (1 - fade * 0.85);
    // cuerpo
    {
      const by = H.y + 1.4 * H.scale;
      const cy = Math.cos(H.yaw);
      const sy = Math.sin(H.yaw);
      mat4.makeBasis(vX.set(cy * 2.5 * s, 0, -sy * 2.5 * s), vY.set(0, 1.55 * s, 0), vZ.set(sy * 3.0 * s, 0, cy * 3.0 * s));
      mat4.setPosition(H.x, by, H.z);
      body.matrix.copy(mat4);
      body.matrixWorldNeedsUpdate = true;
      mat4.makeBasis(vX.set(cy * 2.5 * s * 1.05, 0, -sy * 2.5 * s * 1.05), vY.set(0, 1.55 * s * 1.08, 0), vZ.set(sy * 3.0 * s * 1.04, 0, cy * 3.0 * s * 1.04));
      mat4.setPosition(H.x, by, H.z);
      bodyOut.matrix.copy(mat4);
      bodyOut.matrixWorldNeedsUpdate = true;
      bodyOut.visible = !!ink;
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        const rx = Math.sin(a) * 2.3 * s;
        const rz = Math.cos(a) * 2.8 * s;
        const hh = (0.55 + 0.25 * Math.sin(i * 1.7)) * s;
        const p = [H.x + rx * Math.cos(H.yaw) + rz * Math.sin(H.yaw), by + 1.2 * s, H.z - rx * Math.sin(H.yaw) + rz * Math.cos(H.yaw)];
        mat4.compose(tmpP.set(p[0], p[1] - 0.15, p[2]), tmpQ.identity(), sc.set(0.3 * s, hh, 0.3 * s));
        spikes.setMatrixAt(i, mat4);
        spikes.setColorAt(i, stunned ? colRidgeStun : colRidge);
      }
      spikes.instanceMatrix.needsUpdate = true;
      if (spikes.instanceColor) spikes.instanceColor.needsUpdate = true;
    }
    np = 0;
    let nh = 0;
    let ne = 0;
    let nf = 0;
    const plateCol = hurt ? colHurt : colWhite;
    for (const h of H.heads) {
      const info = hd[h.i] || {};
      const nlink = h.dead ? h.cut : H.links;
      // plazas del cuello: de la base (grande) a la punta (más fina)
      for (let k = 1; k <= nlink; k++) {
        const a = h.nodes[k - 1];
        const b = h.nodes[Math.min(H.links, k)];
        const c = h.nodes[Math.min(H.links, k + 1)];
        const dirv = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
        const u = (k - 1) / Math.max(1, H.links - 1);
        const r = (0.62 - 0.26 * u) * s;
        if (np < nPl) {
          const wob = Math.sin(time * 2.4 + h.seed + k * 0.6) * 0.04 * s;
          frame(mat4, [b[0], b[1] + wob, b[2]], dirv, r, r, r);
          plates.setMatrixAt(np, mat4);
          plates.setColorAt(np, plateCol);
          frame(mat4, b, dirv, r * 1.07, r * 1.1, r * 1.05);
          platesOut.setMatrixAt(np, mat4);
          const ry = r * 0.62;
          frame(mat4, [b[0], b[1] + ry, b[2]], dirv, r * 0.12, r * 0.14, r * 0.55);
          ridges.setMatrixAt(np, mat4);
          ridges.setColorAt(np, info.tel ? colPeril : stunned ? colRidgeStun : colRidge);
          np++;
        }
      }
      // cabeza (o la que cayó)
      const live = !h.dead;
      const fall = h.dead && h.fall;
      if ((live || fall) && nh < maxHeads) {
        const p = live ? h.tip : h.fall.p;
        const f = live ? h.dir : h.fall.dir;
        const hs = s * (fall ? Math.max(0.1, 1 - Math.max(0, h.fall.t - 2.2)) : 1);
        const hw = 0.62 * hs;
        const roll = live ? 0 : h.fall.t * 3;
        const U = roll ? tmpU.set(Math.sin(roll), Math.cos(roll), 0) : up;
        frame(mat4, p, f, hw, hw, hw, U);
        heads.setMatrixAt(nh, mat4);
        heads.setColorAt(nh, hurt || info.hit ? colHurt : colWhite);
        frame(mat4, p, f, hw * 1.08, hw * 1.12, hw * 1.06, U);
        headsOut.setMatrixAt(nh, mat4);
        // mandíbula: gira hacia abajo con la boca abierta
        const jw = live ? h.jaw : 0.6;
        const jd = [f[0], f[1] - jw * 0.9, f[2]];
        const jp = offs(p, f, up, 0.08 * hs, -0.3 * hs, 0);
        frame(mat4, jp, jd, 0.62 * hs, 0.62 * hs, 0.62 * hs, U);
        jawMesh.setMatrixAt(nh, mat4);
        jawMesh.setColorAt(nh, info.tel ? colPeril : hurt ? colHurt : colRidge);
        // ojos y colmillos
        for (const sd of [-1, 1]) {
          const ep = offs(p, f, up, 0.35 * hs, 0.28 * hs, sd * 0.42 * hs);
          mat4.compose(tmpP.set(ep[0], ep[1], ep[2]), tmpQ.identity(), sc.set(0.14 * hs, 0.14 * hs, 0.14 * hs));
          eyes.setMatrixAt(ne, mat4);
          eyes.setColorAt(ne, C(redEyes ? 0xff2a1c : info.col || 0xff2a2a));
          ne++;
          const fp = offs(p, f, up, 0.95 * hs, -0.12 * hs, sd * 0.22 * hs);
          mat4.compose(tmpP.set(fp[0], fp[1], fp[2]), tmpQ.identity(), sc.set(0.07 * hs, 0.34 * hs, 0.07 * hs));
          fangs.setMatrixAt(nf, mat4);
          nf++;
        }
        nh++;
      }
    }
    plates.count = np;
    platesOut.count = np;
    ridges.count = np;
    platesOut.visible = !!ink;
    heads.count = nh;
    headsOut.count = nh;
    headsOut.visible = !!ink;
    jawMesh.count = nh;
    eyes.count = ne;
    fangs.count = nf;
    for (const m of [plates, platesOut, ridges, heads, headsOut, jawMesh, eyes, fangs]) {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }
  function hide() {
    root.visible = false;
  }
  return { root, sync, hide, meshes: [body, bodyOut, spikes, plates, platesOut, ridges, heads, headsOut, jawMesh, eyes, fangs] };
}

if (typeof globalThis !== 'undefined') {
  globalThis.SRWorm = {
    createWorm,
    stepWorm,
    crawlHead,
    hitTestWorm,
    severTail,
    wormExtras,
    createRenderer,
    HYDRA,
    createHydra,
    stepHydra,
    hydraAnchor,
    hydraIdleTarget,
    hydraLimpTarget,
    hydraHead,
    hydraLinks,
    hydraBends,
    hitTestHydra,
    severHead,
    hydraAlive,
    hydraMouth,
    createHydraRenderer,
  };
}
