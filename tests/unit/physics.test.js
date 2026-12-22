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

  it('un techo sí puede empujar hacia abajo si debajo hay sitio', () => {
    const GROUND = { x0: -39, x1: 39, z0: -39, z1: 39, y0: -1, y1: 0 };
    const boxes = [GROUND, { x0: -3, x1: 3, z0: -3, z1: 3, y0: 3, y1: 3.4 }];
    const world = createWorld(() => boxes, () => GROUND, () => 39);
    const o = { x: 0, y: 1.15, z: 0, vx: 0, vy: 9, vz: 0, r: 0.28, h: 1.8 };
    world.moveBody(o, 1 / 60);
    expect(o.y).toBeCloseTo(1.2, 5);
    expect(o.vy).toBe(0);
  });
});
