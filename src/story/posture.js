/**
 * Stick Rōnin 3D (v2.0 · Modo Historia) — Motor de Postura, Parry, Mikiri y Ejecuciones.
 *
 * Lógica pura sin DOM, determinista y testeable para el combate estilo Sekiro
 * calibrado en pantalla táctil ("duro pero generoso").
 */
import { STORY_METRICS } from './metrics.js';

const C = STORY_METRICS.combat;

export function createCombatant(opts = {}) {
  const maxHp = opts.maxHp ?? C.playerMaxHp;
  const maxPosture = opts.maxPosture ?? C.playerMaxPosture;
  const seals = opts.deathblows ?? 1;
  return {
    id: opts.id ?? 'ronin',
    hp: maxHp,
    maxHp,
    posture: 0,
    maxPosture,
    seals,
    maxSeals: seals,
    alive: true,
    onGround: true,
    guarding: false,
    guardPressedAt: -999,
    dodgePressedAt: -999,
    lastPostureHitAt: -999,
    guardBrokenUntil: 0,
    deathblowReadyUntil: 0,
    alerted: Boolean(opts.alerted),
  };
}

export function pressGuard(c, now) {
  if (!c.alive || now < c.guardBrokenUntil) return false;
  c.guarding = true;
  c.guardPressedAt = now;
  return true;
}

export function releaseGuard(c) {
  c.guarding = false;
}

export function pressDodge(c, now) {
  if (!c.alive || now < c.guardBrokenUntil) return false;
  c.guarding = false;
  c.dodgePressedAt = now;
  return true;
}

export function isParryActive(c, now) {
  return c.guarding && now - c.guardPressedAt <= C.parryWindow && now >= c.guardBrokenUntil;
}

export function isMikiriActive(c, now) {
  return now - c.dodgePressedAt <= C.mikiriWindow && now >= c.guardBrokenUntil;
}

export function canCancelAttack(attackElapsed) {
  return attackElapsed >= 0 && attackElapsed <= C.attackCancelWindow;
}

export function isDeathblowReady(c, now) {
  return c.alive && c.deathblowReadyUntil > now;
}

export function addPosture(c, amount, now, allowBreak = true) {
  if (!c.alive || amount <= 0) return false;
  c.lastPostureHitAt = now;
  c.posture = Math.min(c.maxPosture, c.posture + amount);
  if (c.posture >= c.maxPosture) {
    if (allowBreak) {
      c.guarding = false;
      c.guardBrokenUntil = now + 0.9;
      c.deathblowReadyUntil = now + C.deathblowWindow;
      return true;
    }
    // En desvío perfecto nunca se rompe la postura del defensor (como Sekiro)
    c.posture = Math.max(0, c.maxPosture - 1);
  }
  return false;
}

export function stepCombatant(c, dt, now) {
  if (!c.alive) return;
  if (c.deathblowReadyUntil > 0 && now >= c.deathblowReadyUntil) {
    c.deathblowReadyUntil = 0;
    c.posture = Math.min(c.posture, c.maxPosture * 0.65);
  }
  if (c.posture > 0 && now - c.lastPostureHitAt >= C.postureRegenDelay && now >= c.guardBrokenUntil) {
    // Igual que Sekiro: menor vida = recuperación de postura más lenta; cubrirse acelera recuperación
    const hpRatio = Math.max(0.25, c.hp / c.maxHp);
    const baseRate = c.guarding ? C.postureRegenGuard : C.postureRegenIdle;
    c.posture = Math.max(0, c.posture - baseRate * hpRatio * dt);
  }
}

/**
 * Resuelve un ataque entrante (`normal` | `thrust` | `sweep` | `grab`).
 */
export function resolveIncomingAttack(defender, attacker, attack, now) {
  const kind = attack.kind ?? 'normal';
  const hpDmg = attack.hpDamage ?? 18;
  const posDmg = attack.postureDamage ?? 24;

  if (!defender.alive) {
    return { outcome: 'ignored', tier: null, postureBroken: false, attackerBroken: false };
  }

  // Ataques imparables (kanji rojo 危)
  if (kind === 'thrust') {
    if (isMikiriActive(defender, now)) {
      const attackerBroken = attacker
        ? addPosture(attacker, posDmg * 1.9, now, true)
        : false;
      return {
        outcome: 'mikiri_counter',
        tier: 'parry',
        hpDamage: 0,
        postureBroken: false,
        attackerBroken,
      };
    }
    // Un thrust imparable atraviesa guardia normal; solo un parry perfecto o Mikiri lo detiene
    if (isParryActive(defender, now)) {
      addPosture(defender, posDmg * 0.25, now, false);
      const attackerBroken = attacker
        ? addPosture(attacker, posDmg * 1.25, now, true)
        : false;
      return {
        outcome: 'perfect_parry',
        tier: 'parry',
        hpDamage: 0,
        postureBroken: false,
        attackerBroken,
      };
    }
  } else if (kind === 'sweep') {
    if (!defender.onGround) {
      return {
        outcome: 'sweep_evaded',
        tier: null,
        hpDamage: 0,
        postureBroken: false,
        attackerBroken: false,
        stompReady: true,
      };
    }
  } else if (kind === 'grab') {
    if (isMikiriActive(defender, now)) {
      return {
        outcome: 'evaded',
        tier: null,
        hpDamage: 0,
        postureBroken: false,
        attackerBroken: false,
      };
    }
  } else {
    // Ataque normal parreable/bloqueable
    if (isParryActive(defender, now)) {
      addPosture(defender, posDmg * 0.25, now, false);
      const attackerBroken = attacker
        ? addPosture(attacker, posDmg * 1.35, now, true)
        : false;
      return {
        outcome: 'perfect_parry',
        tier: 'parry',
        hpDamage: 0,
        postureBroken: false,
        attackerBroken,
      };
    }
    if (defender.guarding && now >= defender.guardBrokenUntil) {
      const broken = addPosture(defender, posDmg, now, true);
      return {
        outcome: broken ? 'guard_break' : 'block',
        tier: broken ? 'hit' : 'block',
        hpDamage: 0,
        postureBroken: broken,
        attackerBroken: false,
      };
    }
  }

  // Impacto limpio
  defender.hp = Math.max(0, defender.hp - hpDmg);
  const broken = addPosture(defender, posDmg * 0.85, now, true);
  if (defender.hp <= 0) {
    defender.seals = Math.max(0, defender.seals - 1);
    if (defender.seals <= 0) {
      defender.alive = false;
    } else {
      defender.hp = defender.maxHp;
      defender.posture = 0;
    }
  }
  return {
    outcome: 'hit',
    tier: 'hit',
    hpDamage: hpDmg,
    postureBroken: broken,
    attackerBroken: false,
  };
}

/**
 * Ejecución mortal (Shinobi Deathblow / sello bermellón).
 * Consume 1 sello rojo (fase). Si quedan más fases (ej. Jefe Samurái de 2 fases),
 * reinicia vida y postura para la siguiente fase.
 */
export function executeDeathblow(target) {
  if (!target.alive) {
    return { outcome: 'ignored', tier: null, remainingSeals: 0, killed: true };
  }
  target.seals = Math.max(0, target.seals - 1);
  target.posture = 0;
  target.deathblowReadyUntil = 0;
  target.guardBrokenUntil = 0;
  const killed = target.seals <= 0;
  if (killed) {
    target.hp = 0;
    target.alive = false;
  } else {
    target.hp = target.maxHp;
  }
  return {
    outcome: 'deathblow',
    tier: 'deathblow',
    remainingSeals: target.seals,
    killed,
  };
}
