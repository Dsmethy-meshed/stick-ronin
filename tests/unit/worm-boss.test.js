import { describe, it, expect, vi } from 'vitest';
/* cuentan mucho: con el equipo cargado pasan de los 5 s que da vitest y fallaban a ratos (r0-4) */
vi.setConfig({ testTimeout: 60000 });
import {
  createWorm,
  stepWorm,
  crawlHead,
  hitTestWorm,
  severTail,
  wormExtras,
  HYDRA,
  createHydra,
  stepHydra,
  hydraAnchor,
  hydraLimpTarget,
  hydraLinks,
  hydraBends,
  hitTestHydra,
  severHead,
  hydraAlive,
  hydraHead,
  createHydraRenderer,
} from '../../src/engine/worm-boss.js';
import * as THREE from 'three';

/* Mundo mínimo: suelo en y=0 y cajas AABB como las de la ciudad. */
function world(boxes) {
  const groundAt = (x, y, z) => {
    let best = 0;
    for (const b of boxes) {
      if (x > b.x0 - 0.1 && x < b.x1 + 0.1 && z > b.z0 - 0.1 && z < b.z1 + 0.1 && b.y1 <= y + 0.55 && b.y1 > best) best = b.y1;
    }
    return best;
  };
  return { groundAt, near: () => boxes };
}

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const len = (a) => Math.hypot(a[0], a[1], a[2]);

/** Mueve la cabeza con crawlHead hacia (tx,tz) y avanza la cadena. */
function drive(worm, h, W, frames, tx, tz, wantClimb = true, t0 = 0) {
  const dt = 1 / 60;
  for (let f = 0; f < frames; f++) {
    const yaw = Math.atan2(tx - h.x, tz - h.z);
    h.vx = Math.sin(yaw) * 5.5;
    h.vz = Math.cos(yaw) * 5.5;
    crawlHead(h, dt, { nearBoxesFn: W.near, groundAtFn: W.groundAt, bound: 39, wantClimb, gravity: 24 });
    stepWorm(worm, [h.x, h.y, h.z], yaw, dt, t0 + f * dt, {
      groundAtFn: W.groundAt,
      nearBoxesFn: W.near,
      bound: 39,
      climbN: h.clN,
    });
  }
}

describe('SRWorm — Ōmukade 大百足 Procedural Boss', () => {
  it('maintains Verlet distance constraints and finite segment transforms while slithering', () => {
    const worm = createWorm({ x: 0, y: 0, z: -10, yaw: 0, segCount: 18, segDist: 0.72 });
    expect(worm.aliveCount).toBe(18);
    let hx = 0;
    let hz = -10;
    for (let i = 1; i <= 60; i++) {
      const t = i / 60;
      const yaw = Math.sin(t * 2.5) * 0.8;
      hx += Math.sin(yaw) * 6 * (1 / 60);
      hz += Math.cos(yaw) * 6 * (1 / 60);
      stepWorm(worm, [hx, 0, hz], yaw, 1 / 60, t, { groundAtFn: () => 0, bound: 19.5 });
    }
    for (let i = 1; i < worm.aliveCount; i++) {
      const prev = worm.segs[i - 1];
      const cur = worm.segs[i];
      expect(Number.isFinite(cur.x) && Number.isFinite(cur.y) && Number.isFinite(cur.z)).toBe(true);
      const dist = Math.hypot(cur.x - prev.x, cur.y - prev.y, cur.z - prev.z);
      expect(dist).toBeGreaterThan(0.6);
      expect(dist).toBeLessThan(0.85);
      // En terreno llano el cuerpo apoya en el suelo, ni hundido ni flotando
      expect(cur.y).toBeGreaterThan(cur.r * 0.6);
      expect(cur.y).toBeLessThan(cur.r * 0.72 + 0.2);
    }
    const mid = worm.segs[6];
    expect(mid.legL.knee.every(Number.isFinite)).toBe(true);
    expect(mid.legR.knee.every(Number.isFinite)).toBe(true);
  });

  it('crawlHead slides along the map edge only with slideBounds (narrow bridges), and never leaves it', () => {
    const go = (slideBounds) => {
      const h = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 };
      for (let i = 0; i < 60; i++) { h.vx = -0.6; h.vz = 5; crawlHead(h, 1 / 60, { inBoundsFn: (x) => x >= -0.1, slideBounds, wantClimb: false }); expect(h.x).toBeGreaterThanOrEqual(-0.1); }
      return h.z;
    };
    expect(go(true)).toBeGreaterThan(4.5);
    expect(go(false)).toBeLessThan(1.5);
  });

  it('crawlHead slides along a wall when it must not climb, and never enters the box', () => {
    const pillar = { x0: -1.5, x1: 1.5, z0: -1.5, z1: 1.5, y0: 0, y1: 6 };
    const W = world([pillar]);
    const h = { x: 0, y: 0, z: -4, vx: 0, vz: 0, vy: 0 };
    for (let f = 0; f < 90; f++) {
      h.vx = 0.8;
      h.vz = 5;
      const r = crawlHead(h, 1 / 60, { nearBoxesFn: W.near, groundAtFn: W.groundAt, wantClimb: false });
      const inside = h.x > pillar.x0 - 0.69 && h.x < pillar.x1 + 0.69 && h.z > pillar.z0 - 0.69 && h.z < pillar.z1 + 0.69;
      expect(inside).toBe(false);
      expect(r.climbing).toBe(false);
    }
    expect(h.y).toBe(0);
  });

  it('crawlHead refuses map-edge boxes and climbs normal terraces onto the top', () => {
    const edge = { x0: -10, x1: 10, z0: 3, z1: 3.6, y0: -0.5, y1: 9, edge: 1 };
    const We = world([edge]);
    const h1 = { x: 0, y: 0, z: 0, vx: 0, vz: 0, vy: 0 };
    for (let f = 0; f < 120; f++) {
      h1.vx = 0;
      h1.vz = 5;
      crawlHead(h1, 1 / 60, { nearBoxesFn: We.near, groundAtFn: We.groundAt, wantClimb: true });
    }
    expect(h1.y).toBe(0);

    const terrace = { x0: -10, x1: 10, z0: 3, z1: 14, y0: -1, y1: 4 };
    const W = world([terrace]);
    const h = { x: 0, y: 0, z: 0, vx: 0, vz: 0, vy: 0 };
    let climbed = false;
    for (let f = 0; f < 180; f++) {
      h.vx = 0;
      h.vz = 5;
      const r = crawlHead(h, 1 / 60, { nearBoxesFn: W.near, groundAtFn: W.groundAt, wantClimb: true });
      if (r.climbing) climbed = true;
      // Mientras trepa no se mete en la roca
      if (h.y < terrace.y1 - 0.65) expect(h.z).toBeLessThanOrEqual(terrace.z0 - 0.69);
    }
    expect(climbed).toBe(true);
    expect(h.y).toBeCloseTo(4, 3);
    expect(h.z).toBeGreaterThan(terrace.z0);
  });

  it('the body follows the head up a 4 m terrace without any segment going through the rock', () => {
    const terrace = { x0: -12, x1: 12, z0: 2, z1: 20, y0: -1, y1: 4 };
    const W = world([terrace]);
    const worm = createWorm({ x: 0, y: 0, z: -2, yaw: 0, segCount: 18, segDist: 0.72 });
    const h = { x: 0, y: 0, z: -2, vx: 0, vz: 0, vy: 0 };
    let sawCling = false;
    const dt = 1 / 60;
    for (let f = 0; f < 300; f++) {
      h.vx = 0;
      h.vz = 4.5;
      crawlHead(h, dt, { nearBoxesFn: W.near, groundAtFn: W.groundAt, wantClimb: true, gravity: 24 });
      stepWorm(worm, [h.x, h.y, h.z], 0, dt, f * dt, { groundAtFn: W.groundAt, nearBoxesFn: W.near, bound: 39, climbN: h.clN });
      for (let i = 0; i < worm.aliveCount; i++) {
        const s = worm.segs[i];
        const deep = 0.25; // tolerancia: la esfera achatada puede rozar la arista
        const inRock = s.x > terrace.x0 + deep && s.x < terrace.x1 - deep && s.z > terrace.z0 + deep && s.z < terrace.z1 - deep && s.y < terrace.y1 - deep;
        expect(inRock).toBe(false);
        if (s.cling && !s.grounded && s.y > 1 && s.y < 3.5) sawCling = true;
      }
    }
    expect(sawCling).toBe(true); // hubo segmentos pegados a la pared, no flotando
    // Al final todo el cuerpo está arriba, apoyado en la terraza
    for (let i = 0; i < worm.aliveCount; i++) {
      const s = worm.segs[i];
      expect(s.z).toBeGreaterThan(terrace.z0 - 0.8);
      if (s.z > terrace.z0 + 1) expect(s.y).toBeGreaterThan(4);
    }
  });

  it('legs keep fixed bone lengths and knees always bend toward the back (codos y rodillas con sentido)', () => {
    const terrace = { x0: -12, x1: 12, z0: 4, z1: 20, y0: -1, y1: 3 };
    const W = world([terrace]);
    const worm = createWorm({ x: 0, y: 0, z: -3, yaw: 0, segCount: 18, segDist: 0.72 });
    const h = { x: 0, y: 0, z: -3, vx: 0, vz: 0, vy: 0 };
    const l1 = 0.6;
    const l2 = 0.62;
    let checked = 0;
    let bent = 0;
    const dt = 1 / 60;
    for (let f = 0; f < 240; f++) {
      const tx = Math.sin(f * 0.03) * 4;
      drive(worm, h, W, 1, tx, 12, true, f * dt);
      if (f < 20) continue;
      for (let i = 1; i < worm.aliveCount - 1; i++) {
        const s = worm.segs[i];
        for (const [leg, side] of [[s.legL, -1], [s.legR, 1]]) {
          const a = len(sub(leg.knee, leg.hip));
          const b = len(sub(leg.ankle, leg.knee));
          expect(Math.abs(a - l1)).toBeLessThan(1e-3);
          expect(Math.abs(b - l2)).toBeLessThan(1e-3);
          // Si la pata está doblada (rodilla a más de 2 cm de la recta cadera→tobillo),
          // se dobla hacia su polo (dorso y hacia fuera), nunca al revés
          const ax = sub(leg.ankle, leg.hip);
          const al = len(ax);
          const kh = sub(leg.knee, leg.hip);
          const along = dot(kh, ax) / al;
          const perp = [0, 1, 2].map((k) => kh[k] - (ax[k] / al) * along);
          const pole = [0, 1, 2].map((k) => s.U[k] * 0.92 + s.Rt[k] * side * 0.55);
          if (len(perp) > 0.02) {
            expect(dot(perp, pole)).toBeGreaterThan(0);
            bent++;
          }
          checked++;
        }
      }
    }
    expect(checked).toBeGreaterThan(1000);
    expect(bent).toBeGreaterThan(checked * 0.5); // casi todas las patas van dobladas, no rectas
  });

  it('planted feet do not slide while the body walks (foot locking)', () => {
    const W = world([]);
    const worm = createWorm({ x: 0, y: 0, z: 0, yaw: 0, segCount: 18, segDist: 0.72 });
    const h = { x: 0, y: 0, z: 0, vx: 0, vz: 0, vy: 0 };
    drive(worm, h, W, 30, 0, 30);
    const leg = worm.segs[8].legL;
    let slide = 0;
    for (let f = 0; f < 60; f++) {
      const was = leg.stepping || leg.air;
      const p = [leg.wx, leg.wy, leg.wz];
      drive(worm, h, W, 1, 0, 30, true, 1 + f / 60);
      if (!was && !leg.stepping && !leg.air) slide = Math.max(slide, len(sub([leg.wx, leg.wy, leg.wz], p)));
    }
    expect(slide).toBeLessThan(1e-6);
  });

  it('exposes antennae, opening fangs and tail legs as finite bones', () => {
    const worm = createWorm({ x: 0, y: 0, z: 0, yaw: 0.4 });
    stepWorm(worm, [0, 0, 0], 0.4, 1 / 60, 0, { groundAtFn: () => 0, jawTarget: 0 });
    const shut = wormExtras(worm, 0);
    expect(shut.filter((e) => e[3] === 'ant').length).toBe(12);
    expect(shut.filter((e) => e[3] === 'fang').length).toBe(2);
    for (const e of shut) expect([...e[0], ...e[1], e[2]].every(Number.isFinite)).toBe(true);
    const tipGap = (ex) => {
      const t = ex.filter((e) => e[3] === 'claw').slice(0, 2).map((e) => e[1]);
      return len(sub(t[0], t[1]));
    };
    for (let i = 0; i < 40; i++) stepWorm(worm, [0, 0, 0], 0.4, 1 / 60, i / 60, { groundAtFn: () => 0, jawTarget: 1 });
    expect(tipGap(wormExtras(worm, 1))).toBeGreaterThan(tipGap(shut) + 0.3);
  });

  it('supports multi-segment hit testing and tail severing on 忍殺 executions', () => {
    const worm = createWorm({ x: 0, y: 0, z: 0, yaw: 0, segCount: 16, segDist: 0.7 });
    const headHit = hitTestWorm(worm, 0, 0.5, 0.1, 0.8);
    expect(headHit).not.toBeNull();
    expect(headHit.isHead).toBe(true);
    expect(headHit.mult).toBe(1.25);
    const mid = worm.segs[7];
    const bodyHit = hitTestWorm(worm, mid.x, mid.y, mid.z, 0.6);
    expect(bodyHit).not.toBeNull();
    expect(bodyHit.segIdx).toBe(7);
    const severed = severTail(worm, 3);
    expect(severed.length).toBe(3);
    expect(worm.aliveCount).toBe(13);
    expect(worm.severedCount).toBe(3);
    severTail(worm, 20);
    expect(worm.aliveCount).toBe(8);
  });
});

/* ---------------------------------------------------------------- */
/* Hidra de ocho cabezas (Yamata-no-Orochi)                          */
/* ---------------------------------------------------------------- */
describe('Hidra: cuellos de largo fijo, sin dobleces imposibles', () => {
  const dt = 1 / 60;
  const ground = () => 0;
  /** objetivos que saltan por todos lados: mordiscos, cabezas arriba, cabezas al suelo */
  function thrash(H, frames, seed = 5) {
    let r = seed;
    const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
    let tips = null;
    for (let f = 0; f < frames; f++) {
      if (f % 25 === 0) {
        tips = H.heads.map((h) => {
          const a = rnd() * 6.283;
          const d = 1 + rnd() * 12;
          return [H.x + Math.sin(a) * d, rnd() * 6, H.z + Math.cos(a) * d];
        });
      }
      stepHydra(H, dt, f * dt, { tips, groundAtFn: ground });
    }
  }
  it('crea 8 cabezas con 9 eslabones cada una, sin NaN, y es determinista', () => {
    const a = createHydra({ x: 1, z: -2 });
    const b = createHydra({ x: 1, z: -2 });
    expect(a.heads.length).toBe(8);
    for (const h of a.heads) expect(h.nodes.length).toBe(HYDRA.links + 1);
    thrash(a, 200);
    thrash(b, 200);
    expect(a.heads.map((h) => h.tip)).toEqual(b.heads.map((h) => h.tip));
    for (const h of a.heads) for (const n of h.nodes) for (const v of n) expect(Number.isFinite(v)).toBe(true);
  });
  it('el largo de cada eslabón es siempre el mismo (el cuello nunca se estira ni se encoge)', () => {
    const H = createHydra();
    for (let seed = 1; seed <= 3; seed++) {
      thrash(H, 400, seed);
      for (const h of H.heads) for (const l of hydraLinks(H, h.i)) expect(Math.abs(l - H.link)).toBeLessThan(1e-6);
    }
  });
  it('el ángulo entre eslabones no pasa del tope (ni en los latigazos ni contra el suelo)', () => {
    const H = createHydra();
    let worst = 0;
    for (let seed = 1; seed <= 3; seed++) {
      let r = seed * 77;
      const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
      for (let f = 0; f < 600; f++) {
        const tips = f % 20 === 0 ? H.heads.map(() => [H.x + (rnd() - 0.5) * 24, rnd() * 5, H.z + (rnd() - 0.5) * 24]) : null;
        stepHydra(H, dt, f * dt, { tips: tips || H.heads.map((h) => h.tgt), groundAtFn: ground });
        for (const h of H.heads) {
          const b = hydraBends(H, h.i);
          for (let k = 0; k < b.length; k++) worst = Math.max(worst, b[k] - (k === 0 ? HYDRA.baseBend : HYDRA.maxBend));
        }
      }
    }
    expect(worst).toBeLessThan(1e-6);
  });
  it('la cabeza llega a un objetivo dentro del alcance y no pasa del alcance si el objetivo está lejos', () => {
    const H = createHydra();
    const an = hydraAnchor(H, 0);
    const T = [an.p[0] + an.out[0] * 5, 3, an.p[2] + an.out[2] * 5];
    for (let f = 0; f < 120; f++) stepHydra(H, dt, f * dt, { tips: H.heads.map((h) => (h.i === 0 ? T : null)), groundAtFn: ground });
    expect(Math.hypot(...hydraHead(H, 0).p.map((v, i) => v - T[i]))).toBeLessThan(0.9);
    for (let f = 0; f < 240; f++) stepHydra(H, dt, f * dt, { tips: H.heads.map((h) => (h.i === 0 ? [an.p[0] + 80, 2, an.p[2]] : null)), groundAtFn: ground });
    const p = hydraHead(H, 0).p;
    expect(Math.hypot(p[0] - an.p[0], p[1] - an.p[1], p[2] - an.p[2])).toBeLessThanOrEqual(H.reach + 1e-6);
  });
  it('los nodos no se hunden en el suelo y las cabezas aturdidas descansan en él', () => {
    const H = createHydra();
    for (let f = 0; f < 400; f++) stepHydra(H, dt, f * dt, { limp: true, groundAtFn: ground });
    for (const h of H.heads) {
      for (const n of h.nodes) expect(n[1]).toBeGreaterThan(-0.05);
      const L = hydraLimpTarget(H, h.i, 0);
      expect(Math.hypot(h.tip[0] - L[0], h.tip[2] - L[2])).toBeLessThan(2.2);
      expect(h.tip[1]).toBeLessThan(1.8);
    }
  });
  it('un cuello en reposo no atraviesa el cuerpo', () => {
    const H = createHydra();
    for (let f = 0; f < 300; f++) stepHydra(H, dt, f * dt, { groundAtFn: ground });
    for (const h of H.heads) for (let k = 2; k < h.nodes.length; k++) {
      const n = h.nodes[k];
      const d = Math.hypot(n[0] - H.x, (n[1] - (H.y + 1.4)) * 1.5, n[2] - H.z);
      expect(d).toBeGreaterThan(H.bodyR * 0.9 - 0.05);
    }
  });
  it('cortar una cabeza deja el muñón de 2 eslabones, hace caer la cabeza y no se puede volver a cortar', () => {
    const H = createHydra();
    for (let f = 0; f < 60; f++) stepHydra(H, dt, f * dt, { groundAtFn: ground });
    expect(hydraAlive(H)).toBe(8);
    const r = severHead(H, 3);
    expect(r && r.p.length).toBe(3);
    expect(severHead(H, 3)).toBeNull();
    expect(hydraAlive(H)).toBe(7);
    expect(H.heads[3].cut).toBe(2);
    const y0 = H.heads[3].fall.p[1];
    for (let f = 0; f < 120; f++) stepHydra(H, dt, f * dt, { groundAtFn: ground });
    expect(H.heads[3].fall.p[1]).toBeLessThan(y0);
    expect(H.heads[3].fall.p[1]).toBeGreaterThanOrEqual(0.3);
    for (let f = 0; f < 240; f++) stepHydra(H, dt, f * dt, { groundAtFn: ground });
    expect(H.heads[3].fall).toBeNull();
    for (let i = 0; i < 8; i++) if (i !== 3) severHead(H, i);
    expect(hydraAlive(H)).toBe(0);
  });
  it('hitTestHydra encuentra la cabeza (y luego el cuello) y no responde lejos ni a una cabeza ya cortada', () => {
    const H = createHydra();
    for (let f = 0; f < 120; f++) stepHydra(H, dt, f * dt, { groundAtFn: ground });
    const h = H.heads[2];
    expect(hitTestHydra(H, h.tip[0], h.tip[1], h.tip[2], 0.3)).toMatchObject({ head: 2, part: 'head' });
    const n = h.nodes[5];
    const hit = hitTestHydra(H, n[0], n[1], n[2], 0.2);
    expect(hit && hit.part).toBeTruthy();
    expect(hitTestHydra(H, 99, 99, 99, 1)).toBeNull();
    severHead(H, 2);
    const p = [...h.tip];
    const after = hitTestHydra(H, p[0] + 40, p[1] + 40, p[2], 0.3);
    expect(after).toBeNull();
  });
  it('renderizador: dibuja 8 cabezas y sus cuellos en pocas llamadas, sin NaN, y esconde las cortadas', () => {
    const scene = new THREE.Scene();
    const R = createHydraRenderer({ THREE, scene });
    const H = createHydra();
    for (let f = 0; f < 60; f++) stepHydra(H, dt, f * dt, { groundAtFn: ground });
    R.sync(H, H.heads.map(() => ({ col: 0xff7a1a })), { time: 1, ink: true });
    const [, , , plates, , , heads, , , eyes] = R.meshes;
    expect(heads.count).toBe(8);
    expect(eyes.count).toBe(16);
    expect(plates.count).toBe(8 * HYDRA.links);
    expect(R.meshes.length).toBeLessThanOrEqual(12); /* llamadas de dibujo */
    for (const m of [plates, heads]) for (const v of m.instanceMatrix.array.slice(0, m.count * 16)) expect(Number.isFinite(v)).toBe(true);
    severHead(H, 0);
    R.sync(H, [], { time: 1, ink: false });
    expect(plates.count).toBe(7 * HYDRA.links + 2);
    expect(heads.count).toBe(8); /* la cabeza cortada rueda por el suelo */
    for (let f = 0; f < 300; f++) stepHydra(H, dt, f * dt, { groundAtFn: ground });
    R.sync(H, [], { time: 1 });
    expect(heads.count).toBe(7);
    R.hide();
    expect(R.root.visible).toBe(false);
  });
});
