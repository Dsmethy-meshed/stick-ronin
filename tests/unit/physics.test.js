import { describe, it, expect } from 'vitest';
import { createWorld, rayBoxIntersect, sphereBoxResolve } from '../../src/engine/physics.js';

describe('SRPhysics 3D Collision & Physics Engine', () => {
  it('invalidates spatial grid even when map switches to same BOXES.length', () => {
    const GROUND = { x0: -20, x1: 20, z0: -20, z1: 20, y0: -1, y1: 0 };
    let boxes = [GROUND, { x0: 2, x1: 4, z0: -1, z1: 1, y0: 0, y1: 5 }];
    const world = createWorld(
      () => boxes,
      () => GROUND,
      () => 20
    );

    expect(world.pointBox(3, 2, 0)).toBe(boxes[1]);

    // Replace array contents with SAME length (2) at a different position!
    const newWall = { x0: -6, x1: -4, z0: -1, z1: 1, y0: 0, y1: 5 };
    boxes.length = 0;
    boxes.push(GROUND, newWall);

    expect(world.pointBox(3, 2, 0)).toBeNull();
    expect(world.pointBox(-5, 2, 0)).toBe(newWall);
  });

  it('prevents high-speed plunge (-26 m/s) from tunneling through a 0.3m bridge', () => {
    const GROUND = { x0: -20, x1: 20, z0: -20, z1: 20, y0: -1, y1: 0 };
    const thinBridge = { x0: -2, x1: 2, z0: -2, z1: 2, y0: 3.7, y1: 4.0 };
    const boxes = [GROUND, thinBridge];
    const world = createWorld(
      () => boxes,
      () => GROUND,
      () => 20
    );

    const player = { x: 0, y: 4.05, z: 0, vx: 0, vy: -26, vz: 0, r: 0.28, h: 1.8 };
    world.moveBody(player, 1 / 60);

    expect(player.y).toBeCloseTo(4.0, 3);
    expect(player.onGround).toBe(true);
    expect(player.vy).toBe(0);
  });

  it('prevents high-speed dash (28 m/s) from tunneling through a 0.5m thin wall', () => {
    const GROUND = { x0: -20, x1: 20, z0: -20, z1: 20, y0: -1, y1: 0 };
    const thinWall = { x0: 2.0, x1: 2.5, z0: -3, z1: 3, y0: 0, y1: 4 };
    const boxes = [GROUND, thinWall];
    const world = createWorld(
      () => boxes,
      () => GROUND,
      () => 20
    );

    const player = { x: 1.68, y: 0, z: 0, vx: 28, vy: 0, vz: 0, r: 0.28, h: 1.8 };
    world.moveBody(player, 1 / 60);

    expect(player.x).toBeLessThanOrEqual(2.0 - 0.27);
    expect(player.vx).toBe(0);
    expect(player.hitN).toEqual([-1, 0, 0]);
    expect(player.hitBox).toBe(thinWall);
  });

  it('slides diagonally along flush multi-box walls without corner snagging', () => {
    const GROUND = { x0: -20, x1: 20, z0: -20, z1: 20, y0: -1, y1: 0 };
    const wallA = { x0: 2, x1: 4, z0: -4, z1: 0, y0: 0, y1: 4 };
    const wallB = { x0: 2, x1: 4, z0: 0, z1: 4, y0: 0, y1: 4 };
    const boxes = [GROUND, wallA, wallB];
    const world = createWorld(
      () => boxes,
      () => GROUND,
      () => 20
    );

    const player = { x: 1.72, y: 0, z: -0.2, vx: 2.5, vy: 0, vz: 8.0, r: 0.28, h: 1.8 };
    for (let i = 0; i < 6; i++) {
      player.vx = 2.5;
      player.vz = 8.0;
      world.moveBody(player, 1 / 60);
    }

    // Should smoothly slide past z = 0 seam with vz unblocked and x clamped to 1.72
    expect(player.z).toBeGreaterThan(0.4);
    expect(player.x).toBeCloseTo(1.72, 2);
    expect(player.hitN).toEqual([-1, 0, 0]);
  });

  it('steps smoothly up b.st forest steps when headroom is clear and refuses when blocked', () => {
    const GROUND = { x0: -20, x1: 20, z0: -20, z1: 20, y0: -1, y1: 0 };
    const step = { x0: 1.0, x1: 3.0, z0: -1, z1: 1, y0: 0, y1: 0.5, st: 1 };
    const lowCeil = { x0: 1.0, x1: 3.0, z0: 3, z1: 5, y0: 1.5, y1: 2.5 };
    const blockedStep = { x0: 1.0, x1: 3.0, z0: 3, z1: 5, y0: 0, y1: 0.5, st: 1 };
    const boxes = [GROUND, step, blockedStep, lowCeil];
    const world = createWorld(
      () => boxes,
      () => GROUND,
      () => 20
    );

    const pClear = { x: 0.7, y: 0, z: 0, vx: 5, vy: 0, vz: 0, r: 0.28, h: 1.8 };
    world.moveBody(pClear, 0.1);
    expect(pClear.y).toBeCloseTo(0.5, 2);

    const pBlocked = { x: 0.7, y: 0, z: 4, vx: 5, vy: 0, vz: 0, r: 0.28, h: 1.8 };
    world.moveBody(pBlocked, 0.1);
    expect(pBlocked.y).toBe(0);
    expect(pBlocked.hitBox).toBe(blockedStep);
  });

  it('performs exact 3D slab ray-vs-AABB LOS without skipping thin 0.4m walls over 18m', () => {
    const GROUND = { x0: -20, x1: 20, z0: -20, z1: 20, y0: -1, y1: 0 };
    const thinWall = { x0: -0.2, x1: 0.2, z0: -5, z1: 5, y0: 0, y1: 4 };
    const boxes = [GROUND, thinWall];
    const world = createWorld(
      () => boxes,
      () => GROUND,
      () => 20
    );

    expect(rayBoxIntersect(-9, 1.5, 0, 18, 0, 0, thinWall)).toBe(true);
    expect(world.losClear([-9, 1.5, 0], [9, 1.5, 0])).toBe(false);
    expect(world.losIgn([-9, 1.5, 0], [9, 1.5, 0], thinWall)).toBe(true);
    expect(world.losClear([-9, 5.0, 0], [9, 5.0, 0])).toBe(true);
  });

  it('keeps fast-falling ragdoll joints on top of thin roofs and bounces debris off walls', () => {
    const GROUND = { x0: -20, x1: 20, z0: -20, z1: 20, y0: -1, y1: 0 };
    const roof = { x0: -2, x1: 2, z0: -2, z1: 2, y0: 4.6, y1: 5.0 };
    const wall = { x0: 3, x1: 5, z0: -3, z1: 3, y0: 0, y1: 6 };
    const boxes = [GROUND, roof, wall];
    const world = createWorld(
      () => boxes,
      () => GROUND,
      () => 20
    );

    const pt = { x: 0, y: 4.45, z: 0, px: 0, py: 5.12, pz: 0, r: 0.08 };
    expect(sphereBoxResolve(pt, roof)).toBe(true);
    expect(pt.y).toBeCloseTo(5.08, 3);

    const pos = [2.95, 1.5, 0];
    const vel = [10, 2, 0];
    const bounced = world.bounceDebrisXZ(pos, vel, 0.2, 0.5);
    expect(bounced).toBe(true);
    expect(pos[0]).toBeLessThanOrEqual(2.81);
    expect(vel[0]).toBeLessThan(0);
  });

  /* r0-1: encajado entre muros altos, la salida más corta era hacia abajo y atravesaba el suelo */
  it('descartar las cajas lejanas no cambia ni una cifra, tampoco en un punto apoyado justo en el límite', () => {
    let sd = 5;
    const rnd = (a, b) => { sd = (sd * 16807) % 2147483647; return a + ((sd - 1) / 2147483646) * (b - a); };
    const GROUND = { x0: -20, x1: 20, z0: -20, z1: 20, y0: -1, y1: 0 };
    const boxes = [GROUND];
    for (let i = 0; i < 60; i++) { const x = rnd(-15, 15), z = rnd(-15, 15), y = rnd(0, 3); boxes.push({ x0: x, x1: x + rnd(0.3, 4), z0: z, z1: z + rnd(0.3, 4), y0: y, y1: y + rnd(0.2, 3) }); }
    const world = createWorld(() => boxes, () => GROUND, () => 20);
    let rest = 0;
    for (let i = 0; i < 20000; i++) {
      const b = boxes[Math.floor(rnd(0, boxes.length))], r = rnd(0.04, 0.16), on = i % 3 === 0;
      const x = rnd(b.x0, b.x1), z = rnd(b.z0, b.z1), y = on ? b.y1 + r : rnd(-0.2, 6);
      const p = { x, y, z, r, px: x + rnd(-0.1, 0.1), py: y + rnd(-0.2, 0.1), pz: z + rnd(-0.1, 0.1) }, q = { ...p };
      if (Math.abs(x) > 20 || Math.abs(z) > 20) continue;
      for (const o of world.near(p.x, p.z)) if (sphereBoxResolve(q, o) && on) rest++;
      world.collidePt(p);
      expect(p).toEqual(q);
    }
    expect(rest).toBeGreaterThan(100);
  });

  it('nunca empuja un cuerpo bajo el suelo entre dos muros altos', () => {
    const GROUND = { x0: -39, x1: 39, z0: -39, z1: 39, y0: -1, y1: 0 };
    const boxes = [GROUND, { x0: -9, x1: -0.2, z0: -5, z1: 5, y0: 0, y1: 8 }, { x0: 0.2, x1: 9, z0: -5, z1: 5, y0: 0, y1: 8 }];
    const world = createWorld(() => boxes, () => GROUND, () => 39);
    const o = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r: 0.28, h: 1.8 };
    for (let i = 0; i < 120; i++) {
      o.vy -= 24 / 60;
      world.moveBody(o, 1 / 60);
      expect(o.y).toBeGreaterThanOrEqual(0);
      expect(Math.abs(o.x)).toBeLessThan(0.6);
    }
  });

  it('tampoco lo mete dentro de la terraza que pisa', () => {
    const GROUND = { x0: -39, x1: 39, z0: -39, z1: 39, y0: -1, y1: 0 };
    const terrace = { x0: -10, x1: 10, z0: -10, z1: 10, y0: 0, y1: 4 };
    const wall = (x0, x1) => ({ x0, x1, z0: -5, z1: 5, y0: 4, y1: 12 });
    const boxes = [GROUND, terrace, wall(-9, -0.2), wall(0.2, 9)];
    const world = createWorld(() => boxes, () => GROUND, () => 39);
    const o = { x: 0, y: 4, z: 0, vx: 0, vy: 0, vz: 0, r: 0.28, h: 1.8 };
    for (let i = 0; i < 60; i++) {
      o.vy -= 24 / 60;
      world.moveBody(o, 1 / 60);
      expect(o.y).toBeGreaterThanOrEqual(4 - 1e-6);
    }
  });

  it('a medio centímetro del borde de una terraza y subiendo, sale arriba: no la cruza entera de un empujón', () => {
    // Caso real de la ciudad (r2): acababa 8,8 m más allá, al otro lado de la colina
    const G = { x0: -40.5, x1: 40.5, y0: -1, y1: 0, z0: -40.5, z1: 40.5 }, boxes = [G, { x0: -8, x1: 22.5, y0: 0, y1: 8, z0: 20, z1: 39 }], ph = createWorld(() => boxes, () => G, () => 39);
    const p = { x: 3.164, y: 7.994, z: 30.197, vx: -1.15, vy: 3.994, vz: -1.637, r: 0.28, h: 1.8 };
    ph.moveBody(p, 1 / 60);
    expect(Math.hypot(p.x - 3.164, p.z - 30.197)).toBeLessThan(0.1);
    expect(p.y).toBeGreaterThanOrEqual(7.99);
  });
  it('varias cajas pegadas no se lo pasan de una a otra hasta el otro lado del muro', () => {
    // vallas invisibles solapadas junto al borde, y un muro detrás: libre antes del paso, cerca después
    const fence = Array.from({ length: 6 }, (_, i) => ({ x0: 1 - i * 0.45, x1: 1.5 - i * 0.45, y0: 0, y1: 12, z0: -0.2 - i * 0.02, z1: 3, edge: true }));
    const G = { x0: -40.5, x1: 40.5, y0: -1, y1: 0, z0: -40.5, z1: 40.5 }, boxes = [G, ...fence], ph = createWorld(() => boxes, () => G, () => 39);
    for (let g = 0; g < 6.28; g += 0.1) {
      const p = { x: 1.79, y: 0, z: 1, vx: Math.sin(g) * 13.5, vy: 0, vz: Math.cos(g) * 13.5, r: 0.28, h: 1.8 };
      ph.moveBody(p, 1 / 60);
      expect(Math.hypot(p.x - 1.79, p.z - 1)).toBeLessThan(0.35);
    }
  });
  it('un techo sí puede empujar hacia abajo si debajo hay sitio', () => {
    const GROUND = { x0: -39, x1: 39, z0: -39, z1: 39, y0: -1, y1: 0 };
    const boxes = [GROUND, { x0: -3, x1: 3, z0: -3, z1: 3, y0: 3, y1: 3.4 }];
    const world = createWorld(() => boxes, () => GROUND, () => 39);
    const o = { x: 0, y: 1.15, z: 0, vx: 0, vy: 9, vz: 0, r: 0.28, h: 1.8 };
    world.moveBody(o, 1 / 60);
    expect(o.y).toBeCloseTo(1.2, 5);
    expect(o.vy).toBe(0);
  });

  /* r0-2: camino alrededor de los obstáculos */
  const walk = (world, from, to, steps = 200) => {
    let [x, y, z] = from;
    if (!world.navTo(...to)) return null;
    const path = [[x, z]];
    for (let i = 0; i < steps; i++) {
      const q = world.navNext(x, y, z);
      if (!q) return null;
      if (q[2] <= 1) return path;
      const d = Math.hypot(q[0] - x, q[1] - z) || 1, k = Math.min(d, 0.5);
      x += ((q[0] - x) / d) * k; z += ((q[1] - z) / d) * k; y = world.groundAt(x, y + 1.2, z);
      path.push([x, z]);
    }
    return null;
  };
  const NG = { x0: -20, x1: 20, z0: -20, z1: 20, y0: -1, y1: 0 };

  it('rodea un muro por el lado más corto y sin atravesarlo', () => {
    const wall = { x0: -0.15, x1: 0.15, z0: -8, z1: 3, y0: 0, y1: 5 };
    const world = createWorld(((L) => () => L)([NG, wall]), () => NG, () => 20);
    const p = walk(world, [-1, 0, 0], [1, 0, 0]);
    expect(p).not.toBeNull();
    expect(Math.max(...p.map((q) => q[1]))).toBeGreaterThan(3);
    expect(Math.min(...p.map((q) => q[1]))).toBeGreaterThan(-1);
    for (const q of p) expect(q[0] > -0.15 && q[0] < 0.15 && q[1] < 3).toBe(false);
  });

  it('sube escalones y pasa bajo un techo alto, pero no trepa un muro', () => {
    const steps = [0.5, 1, 1.5, 2].map((y1, i) => ({ x0: 2 + i, x1: 3 + i, z0: -1, z1: 1, y0: 0, y1, st: 1 }));
    const top = { x0: 6, x1: 12, z0: -6, z1: 6, y0: 0, y1: 2.5 };
    const roof = { x0: -4, x1: 1, z0: -3, z1: 3, y0: 3, y1: 3.4 };
    const world = createWorld(((L) => () => L)([NG, ...steps, top, roof]), () => NG, () => 20);
    expect(walk(world, [-6, 0, 0], [9, 2.5, 0])).not.toBeNull();
    const shut = createWorld(((L) => () => L)([NG, top]), () => NG, () => 20);
    expect(shut.navTo(9, 2.5, 0)).toBe(true);
    expect(shut.navNext(-6, 0, 0)).toBeNull();
  });

  it('cruza un puente por encima y pasa por debajo', () => {
    const hill = (x0, x1) => ({ x0, x1, z0: -6, z1: 6, y0: 0, y1: 4 });
    const L = [NG, hill(-14, -5), hill(5, 14), { x0: -5.2, x1: 5.2, z0: -1, z1: 1, y0: 3.7, y1: 4 }];
    const world = createWorld(() => L, () => NG, () => 20);
    expect(walk(world, [-10, 4, 3], [10, 4, 3])).not.toBeNull();
    const under = walk(world, [0, 0, -5], [0, 0, 5]);
    expect(under).not.toBeNull();
    expect(Math.max(...under.map((q) => Math.abs(q[0])))).toBeLessThan(2);
  });

  it('en línea recta: libre por el llano, cortada por un muro o por una caída', () => {
    const top = { x0: 6, x1: 12, z0: -6, z1: 6, y0: 0, y1: 2.5 };
    const L = [NG, { x0: -0.15, x1: 0.15, z0: -8, z1: 3, y0: 0, y1: 5 }, top];
    const world = createWorld(() => L, () => NG, () => 20);
    expect(world.navLine(-6, 0, 6, 4, 0, 6)).toBe(true);
    expect(world.navLine(-6, 0, 0, 4, 0, 0)).toBe(false);
    expect(world.navLine(9, 2.5, 0, 3, 0, 0)).toBe(false);
  });

  it('quien está subido a una terraza sin bajada se deja caer', () => {
    const top = { x0: 6, x1: 12, z0: -6, z1: 6, y0: 0, y1: 2.5 };
    const L = [NG, top];
    const world = createWorld(() => L, () => NG, () => 20);
    expect(world.navTo(-6, 0, 0)).toBe(true);
    expect(world.navNext(9, 2.5, 0)[0]).toBeLessThan(9);
    expect(world.navNext(6.3, 2.5, 0)[0]).toBeLessThan(6);
  });

  it('con dos jugadores cada uno conserva su camino, aunque se calculen por turnos y a trozos', () => {
    const L = [NG, { x0: -0.15, x1: 0.15, z0: -8, z1: 3, y0: 0, y1: 5 }], mk = () => createWorld(() => L, () => NG, () => 20);
    const both = mk(), T = [[6, 0, 0], [-6, 0, 9]], alone = T.map((t) => { const w = mk(); w.navTo(...t); return w; });
    let n = 0;
    for (const ok = [false, false]; !(ok[0] && ok[1]) && n < 500; n++) T.forEach((t, i) => { both.navSlot(i); ok[i] = both.navTo(...t, 500); });
    expect(n).toBeLessThan(500);
    for (const i of [0, 1, 0]) { both.navSlot(i); for (const [x, z] of [[-1, 0], [-9, -9], [15, 4]]) expect(both.navNext(x, 0, z)).toEqual(alone[i].navNext(x, 0, z)); }
  });
  it('calculado a trozos da lo mismo que de una vez', () => {
    const L = [NG, { x0: -0.15, x1: 0.15, z0: -8, z1: 3, y0: 0, y1: 5 }];
    const one = createWorld(() => L, () => NG, () => 20);
    const bit = createWorld(() => L, () => NG, () => 20);
    one.navTo(1, 0, 0);
    let n = 0;
    while (!bit.navTo(1, 0, 0, 500)) n++;
    expect(n).toBeGreaterThan(5);
    for (const [x, z] of [[-1, 0], [-9, -9], [15, 4], [-3, 7]]) expect(bit.navNext(x, 0, z)).toEqual(one.navNext(x, 0, z));
  });
});
