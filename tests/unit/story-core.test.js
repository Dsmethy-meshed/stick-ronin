import { describe, it, expect } from 'vitest';
import { SRStory } from '../../src/story/index.js';

describe('SRStory · Fase 0 Modular Core', () => {
  it('bloquea métricas físicas y de combate en los rangos acordados en GDD v2.0', () => {
    const M = SRStory.METRICS;
    expect(M.sim.gravity).toBe(24.0);
    expect(M.player.stepUpHeight).toBe(0.62);
    expect(M.player.runSpeed).toBe(6.8);
    expect(M.player.jumpVy).toBe(10.5);
    expect(M.combat.parryWindow).toBeGreaterThanOrEqual(0.22);
    expect(M.combat.parryWindow).toBeLessThanOrEqual(0.25);
    expect(M.combat.attackCancelWindow).toBeGreaterThan(0.1);
    expect(SRStory.TOUCH_LAYOUT.primaryButtons).toHaveLength(4);
  });

  it('resuelve parry perfecto sin romper postura del defensor y castiga la del atacante', () => {
    const player = SRStory.createCombatant({ id: 'player', maxPosture: 100 });
    const enemy = SRStory.createCombatant({ id: 'samurai', maxPosture: 100, deathblows: 2 });
    player.posture = 95; // Casi llena: un parry perfecto nunca rompe la postura del jugador

    SRStory.pressGuard(player, 1.0);
    const res = SRStory.resolveIncomingAttack(
      player,
      enemy,
      { kind: 'normal', hpDamage: 25, postureDamage: 40 },
      1.15
    );
    expect(res.outcome).toBe('perfect_parry');
    expect(res.tier).toBe('parry');
    expect(res.hpDamage).toBe(0);
    expect(player.posture).toBeLessThan(100);
    expect(enemy.posture).toBeGreaterThan(40);
  });

  it('resuelve ataques 危 (Mikiri en estocada, salto en barrido) y ejecuciones en jefes de 2 fases', () => {
    const player = SRStory.createCombatant({ id: 'player' });
    const boss = SRStory.createCombatant({ id: 'boss', maxPosture: 60, deathblows: 2 });

    // Estocada imparable -> Mikiri rompe postura del jefe
    SRStory.pressDodge(player, 2.0);
    const mk = SRStory.resolveIncomingAttack(
      player,
      boss,
      { kind: 'thrust', hpDamage: 35, postureDamage: 40 },
      2.12
    );
    expect(mk.outcome).toBe('mikiri_counter');
    expect(mk.attackerBroken).toBe(true);
    expect(SRStory.isDeathblowReady(boss, 2.2)).toBe(true);

    // 1ª ejecución consume 1 sello pero el jefe entra en fase 2 vivo
    const db1 = SRStory.executeDeathblow(boss);
    expect(db1.outcome).toBe('deathblow');
    expect(db1.remainingSeals).toBe(1);
    expect(db1.killed).toBe(false);
    expect(boss.alive).toBe(true);

    // 2ª ejecución remata al jefe
    const db2 = SRStory.executeDeathblow(boss);
    expect(db2.remainingSeals).toBe(0);
    expect(db2.killed).toBe(true);
    expect(boss.alive).toBe(false);

    // Barrido imparable esquivado saltando
    player.onGround = false;
    const sw = SRStory.resolveIncomingAttack(
      player,
      boss,
      { kind: 'sweep', hpDamage: 30, postureDamage: 30 },
      3.0
    );
    expect(sw.outcome).toBe('sweep_evaded');
    expect(sw.stompReady).toBe(true);
  });

  it('permite cancelar arranque de golpe dentro de la ventana táctil', () => {
    expect(SRStory.canCancelAttack(0.05)).toBe(true);
    expect(SRStory.canCancelAttack(0.14)).toBe(true);
    expect(SRStory.canCancelAttack(0.25)).toBe(false);
  });

  it('prioriza asesinato aéreo sobre tejado y elige gancho híbrido contextual', () => {
    const playerHigh = { x: 0, y: 4.5, z: 0, yaw: 0 };
    const guardBelow = { id: 'g1', x: 0, y: 0, z: 2.5, alive: true, alerted: false };
    const anchor = { id: 'a1', x: 0, y: 8.5, z: 6 };

    const t1 = SRStory.findHybridTarget(playerHigh, [anchor], [guardBelow]);
    expect(t1?.type).toBe('air_assassinate');
    expect(t1?.target.id).toBe('g1');

    // Desde el suelo mirando hacia arriba/delante elige anclaje de tejado
    const playerLow = { x: 0, y: 0, z: 0, yaw: 0 };
    const t2 = SRStory.findHybridTarget(playerLow, [anchor], []);
    expect(t2?.type).toBe('anchor');

    // Enemigo lejano en frente -> gancho ofensivo
    const farEnemy = { id: 'e2', x: 0, y: 0.5, z: 10, alive: true, alerted: true };
    const t3 = SRStory.findHybridTarget(playerLow, [], [farEnemy]);
    expect(t3?.type).toBe('combat_hook');
    expect(t3?.target.id).toBe('e2');
  });

  it('decae el trauma de cámara en tiempo real durante hit-stop y respeta accesibilidad', () => {
    const cam = SRStory.createCameraJuice({ shakeStrength: 1, reduceFlash: false });
    cam.trigger('deathblow');
    const f1 = cam.step(0.03);
    expect(f1.frozen).toBe(true);
    expect(f1.simDt).toBe(0);
    expect(f1.negativeFlash).toBe(true);
    expect(f1.audioDuckGain).toBeLessThan(0.5);
    expect(cam.state.trauma).toBeLessThan(0.9); // Decae aunque sim esté congelada

    // Reduce flash apaga el negativo Sumi-e inmediatamente
    cam.setAccessibility({ reduceFlash: true, shakeStrength: 0 });
    const f2 = cam.step(0.03);
    expect(f2.negativeFlash).toBe(false);
    expect(f2.offsetX).toBe(0);

    // Tras pasar el hit-stop vuelve a simDt normal
    let out;
    for (let i = 0; i < 6; i++) out = cam.step(0.03);
    expect(out.frozen).toBe(false);
    expect(out.simDt).toBeGreaterThan(0);
  });

  it('gestiona sectores con histéresis sin parpadeo al cruzar fronteras', () => {
    const mgr = SRStory.createSectorManager(
      [
        { id: 'azoteas', bounds: { x0: -20, x1: 20, z0: -20, z1: 20 } },
        { id: 'bosque', bounds: { x0: 60, x1: 120, z0: -20, z1: 20 } },
      ],
      { activeRadius: 30, lodRadius: 55, hysteresis: 5 }
    );

    const s1 = mgr.update(0, 0);
    expect(s1.active).toEqual(['azoteas']);
    expect(s1.culled).toEqual(['bosque']);

    // Al acercarse al borde de bosque entra en LOD y luego active
    const s2 = mgr.update(20, 0);
    expect(s2.lod).toContain('bosque');

    const s3 = mgr.update(35, 0);
    expect(s3.active).toContain('bosque');

    // Retroceder 2 m dentro del margen de histéresis NO lo saca de active
    const s4 = mgr.update(28, 0);
    expect(s4.active).toContain('bosque');
  });

  it('mantiene un input buffer táctil limpio con expiración', () => {
    const buf = SRStory.createInputBuffer(0.14);
    buf.push('parry', 1.0);
    expect(buf.has('parry', 1.10)).toBe(true);
    expect(buf.consume('parry', 1.12)).toBe(true);
    expect(buf.consume('parry', 1.13)).toBe(false);

    buf.push('jump', 2.0);
    expect(buf.consume('jump', 2.20)).toBe(false);
  });
});
