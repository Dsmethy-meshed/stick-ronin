/* Robot de pruebas: juega partidas enteras solo y cuenta qué pasó. Windows, Linux y macOS.
   node tests/e2e/playtest-bot.mjs [--opción valor …]
     --band fresh|early|mid|functional|max   cuenta nueva … árbol al máximo
     --skill high|medium|novice              novice = robot torpe: esquiva 1 de cada 5
     --move pelea|circulos|azar|quieto       los tres últimos ni atacan ni esquivan
     --test golpes --enemies 20 --seconds 60 golpes por minuto con N enemigos (usa --move)
     --draw 0                                no dibuja: mucho más rápido
     --runs 5 --jobs 3                       partidas, y cuántas a la vez
     --stallSec 150                          corta si la oleada dura más de eso sin enemigos por salir
     --maxWaves 10 --timeoutSec 180 --out archivo.json --brief 1 (solo el resumen)
   Navegador: variable CHROME_PATH, Chrome instalado o el Chromium de Playwright (tests/e2e/chrome.mjs).
   Sale con error si alguna partida se colgó o falló. */
import { chromium } from 'playwright-core';
import { findChrome, noNet } from './chrome.mjs';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '../..');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.glb': 'model/gltf-binary',
  '.mp3': 'audio/mpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
};

function parseArgs(argv) {
  const args = {
    w1: 'katana',
    w2: 'yumi',
    style1: false,
    style2: false,
    styleLv: 3,
    band: 'fresh', // fresh | early | mid | functional | max
    forceUnlock: true, // unlock requested w1/w2 so isolated weapon balance works on fresh band
    floorUnlockTest: false, // keep non-free locked & swap onto locked floor weapons
    strategy: 'smart', // smart | raijin | kagu | yuki | tsuku | hachi | benzai | fujin | inari | flat_ofr | random
    skill: 'high', // high | medium | novice
    map: 0, // 0 = ciudad, 1 = bosque
    pres: 0, // 0 | 1
    startWave: 1, // 1 | 5 | 10 | 15 | 20
    nan: 0, // bitmask 0..7 (1=viento, 2=hierro, 4=sangre)
    mode: 'normal', // normal | siege
    testContinue: false,
    continueAtWave: 4,
    maxWaves: 20,
    simSpeed: 12, // physics steps per RAF (1 = real-time 60fps)
    cpuThrottle: 1,
    viewportW: 412,
    viewportH: 915,
    runs: 1,
    timeoutSec: 180,
    move: 'pelea', // pelea | circulos | azar | quieto
    test: '', // golpes
    enemies: 20,
    seconds: 60,
    draw: true,
    stallSec: 150,
    jobs: 1,
    brief: false,
    out: '',
    radius: 4, // m, para --move circulos
    label: '',
  };
  for (let i = 2; i < argv.length; i++) {
    const k = argv[i];
    if (!k.startsWith('--')) continue;
    const key = k.slice(2);
    const val = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : '1';
    if (key in args) {
      if (typeof args[key] === 'boolean') args[key] = val === '1' || val === 'true';
      else if (typeof args[key] === 'number') args[key] = Number(val);
      else args[key] = val;
    }
  }
  return args;
}

// In-memory probe injected right before `requestAnimationFrame(frame);` in index.html
// Leaves index.html on disk 100% untouched while exposing full telemetry & 60Hz bot control!
const INJECTED_PROBE = `
/* === PLAYTEST BOT PROBE (DEV IN-MEMORY ONLY) === */
const __BOT = {
  cfg: window.__BOT_CFG__ || {},
  active: false,
  simSpeed: (window.__BOT_CFG__ && window.__BOT_CFG__.simSpeed) || 1,
  maxWaves: (window.__BOT_CFG__ && window.__BOT_CFG__.maxWaves) || 20,
  done: false,
  doneReason: '',
  waveStats: [],
  curWaveNum: 1,
  curWaveStartSimT: 0,
  curWaveStartHp: 100,
  curWaveHitsTaken: 0,
  curWaveDmgTaken: 0,
  hurtLog: [],
  anomalies: [],
  cardsPicked: [],
  chestsOpened: 0,
  menasBroken: 0,
  weaponsPickedFloor: 0,
  perfectDodges: 0,
  executions: 0,
  continueTested: false,
  continueDiff: null,
  enemyStuckMap: new WeakMap(),
  uiWaitSince: 0,
  lastOverlayAct: 0,
  frameCount: 0,
  fpsSamples: [],
  lastFpsWall: performance.now(),
  strafeSign: 1,
  strafeTimer: 0,
  chargeHold: 0,
  emptySince: -1,
  stall: null,
  walkA: 0,
  walkT: 0,
};
/* sin dibujar: el juego sigue igual, pero no se pinta nada */
/* sin dibujo: antes hay que dibujar hasta que carguen los modelos (zmBoot se llama desde draw) */
if (__BOT.cfg.draw === false) { const d0 = draw; draw = function () { if (!(window.ZMP && window.ZMP.ready)) d0.apply(this, arguments); }; }

// Wrap hurtPlayer to capture exact hit & death telemetry
const __origHurtPlayer = hurtPlayer;
hurtPlayer = function(dmg, from) {
  const hpBefore = P ? P.hp : 0;
  const invBefore = P ? P.inv : 0;
  const pdBefore = META && META.s ? (META.s.pd || 0) : 0;
  const res = __origHurtPlayer(dmg, from);
  const pdAfter = META && META.s ? (META.s.pd || 0) : 0;
  if (pdAfter > pdBefore) __BOT.perfectDodges += (pdAfter - pdBefore);
  if (P && P.hp < hpBefore) {
    const lost = +(hpBefore - P.hp).toFixed(2);
    __BOT.curWaveHitsTaken++;
    __BOT.curWaveDmgTaken += lost;
    const src = from ? (from.kind || (from.spider ? 'spider' : from.zt ? 'zombie:' + from.zt : from.mini ? 'mini' : 'zombie')) : 'unknown_or_env';
    __BOT.hurtLog.push({
      wave,
      t: +time.toFixed(2),
      src,
      champ: from && from.champ ? from.champ : null,
      st: from && from.st ? from.st : null,
      rawDmg: +Number(dmg || 0).toFixed(2),
      lost,
      hpBefore: +hpBefore.toFixed(1),
      hpAfter: +P.hp.toFixed(1),
      oneShotFromHalf: hpBefore >= (P.hpMax || 100) * 0.5 && P.dead,
      dead: !!P.dead,
    });
  }
  return res;
};

const __origBpoExec = bpoExec;
bpoExec = function(S) {
  __BOT.executions++;
  return __origBpoExec(S);
};

const __origMenaHit = menaHit;
menaHit = function(M) {
  const hp0 = M.hp;
  const r = __origMenaHit(M);
  if (hp0 > 0 && M.hp <= 0) __BOT.menasBroken++;
  return r;
};

function __botWorldToPad(wx, wz) {
  const len = Math.hypot(wx, wz);
  if (len < 1e-4) { pad.lx = 0; pad.ly = 0; return; }
  const nx = wx / len, nz = wz / len;
  const s = Math.sin(camYaw), c = Math.cos(camYaw);
  const iv = (P && P.pvCh > 0) ? -1 : 1;
  pad.lx = clamp((-c * nx + s * nz) * iv, -1, 1);
  pad.ly = clamp((-s * nx - c * nz) * iv, -1, 1);
}

function __botInPeril(px, pz) {
  for (const q of PERIL) {
    const [cx, cz] = perilAt(q);
    const dx = px - cx, dz = pz - cz, d = Math.hypot(dx, dz);
    if (q.k === 'circle' && d < (q.r || 3) + 0.7) return { q, cx, cz, urg: q.t / Math.max(0.1, q.dur) };
    if (q.k === 'cone' && d < (q.r || 4) + 0.7) {
      const a = Math.abs(angDiff(q.S.yaw, Math.atan2(dx, dz)));
      if (a < (q.half || 0.8) + 0.25) return { q, cx, cz, urg: q.t / Math.max(0.1, q.dur) };
    }
    if (q.k === 'line') {
      const yw = q.yaw ?? q.S.yaw, fx = Math.sin(yw), fz = Math.cos(yw);
      const along = dx * fx + dz * fz;
      const perp = Math.abs(dx * fz - dz * fx);
      if (along > -0.6 && along < (q.len || 8) + 0.8 && perp < (q.w || 1.2) + 0.7) {
        return { q, cx: cx + fx * Math.max(0, along), cz: cz + fz * Math.max(0, along), urg: q.t / Math.max(0.1, q.dur) };
      }
    }
  }
  return null;
}

function __botCheckAnomalies() {
  if (!P) return;
  if (!Number.isFinite(P.x) || !Number.isFinite(P.y) || !Number.isFinite(P.z) || !Number.isFinite(P.hp)) {
    __BOT.anomalies.push({ wave, t: +time.toFixed(2), kind: 'player_nan', P: { x: P.x, y: P.y, z: P.z, hp: P.hp } });
  }
  if (P.y < -8 || P.y > 45) {
    __BOT.anomalies.push({ wave, t: +time.toFixed(2), kind: 'player_oob_y', y: +P.y.toFixed(2) });
  }
  if (tick % 60 === 0 && state === 'play') {
    for (const e of zs) {
      if (!e.alive || e.spider) continue;
      if (!Number.isFinite(e.x) || !Number.isFinite(e.y) || !Number.isFinite(e.z) || !Number.isFinite(e.hp)) {
        __BOT.anomalies.push({ wave, t: +time.toFixed(2), kind: 'enemy_nan', enemy: e.kind || 'zombie' });
        continue;
      }
      const prev = __BOT.enemyStuckMap.get(e);
      if (!prev) {
        __BOT.enemyStuckMap.set(e, { x: e.x, z: e.z, since: time, flagged: false });
      } else {
        const moved = Math.hypot(e.x - prev.x, e.z - prev.z);
        if (moved > 0.6) {
          prev.x = e.x; prev.z = e.z; prev.since = time;
        } else if (!prev.flagged && time - prev.since > 12 && !(e.stun > 0)) {
          prev.flagged = true;
          __BOT.anomalies.push({
            wave, t: +time.toFixed(2), kind: 'enemy_stuck_12s',
            enemy: e.kind || e.zt || 'zombie', pos: [+e.x.toFixed(1), +e.y.toFixed(1), +e.z.toFixed(1)],
            st: e.st || null, waveQueue
          });
        }
      }
    }
    for (const c of CHESTS) {
      if (!mapIn(c.x, c.z, 0.2)) {
        __BOT.anomalies.push({ wave, t: +time.toFixed(2), kind: 'chest_outside_map', pos: [+c.x.toFixed(1), +c.z.toFixed(1)] });
      }
    }
  }
}

/* oleada colgada: ya han salido todos y sigue sin acabar */
function __botCheckStall() {
  if (SIEGE.on || __BOT.stall) return;
  if (waveQueue > 0 || waveBreak > 0 || oniLeft > 0 || P.dead) { __BOT.emptySince = -1; return; }
  if (__BOT.emptySince < 0 || time < __BOT.emptySince) { __BOT.emptySince = time; return; }
  const f = (v) => +v.toFixed(1);
  if (tick % 300 === 0) for (const e of zs) if (e.alive) (e.__tr = (e.__tr || []).slice(-9)).push([f(e.x), f(e.y), f(e.z)].join());
  if (tick % 600 === 0) (__BOT.track = __BOT.track || []).push([f(P.x), f(P.y), f(P.z)].join());
  if (time - __BOT.emptySince < __BOT.cfg.stallSec) return;
  __BOT.stall = {
    wave, t: f(time), kind: 'wave_stalled', sec: f(time - __BOT.emptySince),
    player: [f(P.x), f(P.y), f(P.z)],
    /* qué hacía el jugador: estado, y dónde estaba cada 10 s */
    doing: ['vault', 'wall', 'grap', 'fly', 'atk', 'charge', 'held', 'ride', 'onHead', 'onGround'].filter((k) => P[k]).concat(state, 'arma ' + ((weapon() || {}).id || '?'), pad.lx || pad.ly ? 'andando' : 'parado'),
    track: (__BOT.track || []).slice(-15),
    enemies: zs.filter((e) => e.alive).map((e) => ({ kind: e.kind || e.zt || (e.mini ? 'mini' : 'zombie'), pos: [f(e.x), f(e.y), f(e.z)], hp: f(e.hp || 0), st: e.st || null, tr: e.__tr || [],
      why: Object.entries({ camino: e.navT > time, largo: Math.round(e.navL || 0), skT: e.skT || 0, trepa: !!(e.wc || e.climbing), encima: !!e.standingOn, aturdido: f(e.stun || 0), parado: f(e.parried || 0), trapo: !!e.inRag, iai: f(e.iaiT || 0), nace: f(e.spawnT || 0), aliado: !!e.ally, est: Object.keys(e.ks || {}).join('/'), champ: e.champ, arq: e.arS, vel: f(e.speed || 0) }).filter(([, v]) => v).map(([k, v]) => k + '=' + v).join(' ') })),
  };
  __BOT.anomalies.push(__BOT.stall);
  __BOT.done = true;
  __BOT.doneReason = 'wave_stalled';
}

/* moverse sin pelear: para medir cuánto te alcanzan */
function __botWalk(mode) {
  held.atk = false;
  if (mode === 'quieto') { pad.lx = 0; pad.ly = 0; return; }
  if (mode === 'circulos') __BOT.walkA += DT * 6.8 / __BOT.cfg.radius;
  else if ((__BOT.walkT -= DT) <= 0 || (P.hitN && Math.abs(P.hitN[1]) < 0.2)) { __BOT.walkT = 0.8 + Math.random() * 1.6; __BOT.walkA = Math.random() * 6.283; }
  __botWorldToPad(Math.sin(__BOT.walkA), Math.cos(__BOT.walkA));
}

function __botCombatStep() {
  if (!__BOT.active || state !== 'play' || !P || P.dead) {
    pad.lx = 0; pad.ly = 0; held.atk = false;
    return;
  }
  __botCheckAnomalies();
  __botCheckStall();
  if (__BOT.cfg.move !== 'pelea') { __botWalk(__BOT.cfg.move); return; }
  const skill = __BOT.cfg.skill || 'high';
  const W = weapon();
  const isRanged = !!(W.tap || W.id === 'yumi' || W.id === 'tanegashima' || W.id === 'shuriken' || W.id === 'ofuda');
  const idealDist = isRanged ? (W.id === 'tanegashima' ? 3.2 : 6.2) : (W.id === 'odachi' || W.id === 'kusarigama' || W.id === 'naginata' ? 2.5 : 1.55);

  __BOT.strafeTimer -= DT;
  if (__BOT.strafeTimer <= 0) {
    __BOT.strafeTimer = 1.1 + Math.random() * 1.4;
    if (Math.random() < 0.45) __BOT.strafeSign *= -1;
  }

  // Mash if grabbed in Siege
  if (P.held) { press('atk'); return; }

  // 1. Urgent Peril / Attack Windup Dodge
  const pr = __botInPeril(P.x, P.z);
  let immedWindup = null;
  for (const e of zs) {
    if (!e.alive) continue;
    const d = Math.hypot(e.x - P.x, e.z - P.z);
    if ((e.atkWind > 0 && e.atkWind < 0.22 && d < 2.2) ||
        (e.kind === 'oni' && (e.st === 'wind' || e.st === 'cwind') && d < 3.4) ||
        (e.kind === 'okami' && e.st === 'leap' && d < 3.5)) {
      immedWindup = e;
      break;
    }
  }
  // Enemy projectile incoming
  let incProj = null;
  for (const ep of EP) {
    const d = Math.hypot(ep.x - P.x, ep.z - P.z);
    if (d < 2.4) { incProj = ep; break; }
  }

  const dodgeChance = skill === 'high' ? 0.92 : skill === 'medium' ? 0.55 : 0.2;
  if ((pr && pr.urg > 0.52) || immedWindup || incProj) {
    const srcX = pr ? pr.cx : immedWindup ? immedWindup.x : incProj.x;
    const srcZ = pr ? pr.cz : immedWindup ? immedWindup.z : incProj.z;
    let awayX = P.x - srcX, awayZ = P.z - srcZ;
    if (Math.hypot(awayX, awayZ) < 0.05) { awayX = 1; awayZ = 0; }
    // Perpendicular + away to clear line & cone attacks cleanly
    const perpX = -awayZ * __BOT.strafeSign, perpZ = awayX * __BOT.strafeSign;
    __botWorldToPad(awayX * 0.65 + perpX * 0.75, awayZ * 0.65 + perpZ * 0.75);
    if (P.dch > 0 && P.dashT <= 0 && Math.random() < dodgeChance) {
      press('dash');
    }
    held.atk = false;
    return;
  }

  // 2. Stunned Boss Execution (忍殺)!
  let stunnedBoss = null;
  for (const e of zs) {
    if (e.alive && bpoOn(e) && e.poT > time) { stunnedBoss = e; break; }
  }
  if (stunnedBoss && skill !== 'novice') {
    const dx = stunnedBoss.x - P.x, dz = stunnedBoss.z - P.z, d = Math.hypot(dx, dz);
    __botWorldToPad(dx, dz);
    P.yaw = Math.atan2(dx, dz);
    if (d < 2.6) press('atk');
    else if (d > 4 && P.dch > 1 && P.dashT <= 0) press('dash');
    return;
  }

  // 3. Hokora Shrine selection (when 2 shrines spawn on wave%3===0 and the unselected one matches our build!)
  if (RUN && RUN.kg && Array.isArray(RUN.kg.hok) && RUN.kg.hok.length > 1) {
    const strat = __BOT.cfg.strategy || 'smart';
    for (let hi = 0; hi < RUN.kg.hok.length; hi++) {
      if (hi === RUN.kg.hokSel) continue;
      const h = RUN.kg.hok[hi];
      const wantHok = (strat === h.ka) || (strat === 'smart' && kgHas(h.ka) && !kgHas(RUN.kg.hok[RUN.kg.hokSel].ka));
      const hd = Math.hypot(h.x - P.x, h.z - P.z);
      if (wantHok && Math.abs((h.y || 0) - P.y) < 2.2 && hd < 18) {
        __botWorldToPad(h.x - P.x, h.z - P.z);
        if (tick % 12 === 0) press('atk');
        return;
      }
    }
  }

  // 3b. Chests on map (high priority!)
  if (CHESTS.length > 0) {
    let bestC = null, bd = 1e9;
    for (const c of CHESTS) {
      const d = Math.hypot(c.x - P.x, c.z - P.z);
      if (d < bd) { bd = d; bestC = c; }
    }
    if (bestC && (bd < 14 || zs.length < 18)) {
      __botWorldToPad(bestC.x - P.x, bestC.z - P.z);
      if (bd < 3.5 && Math.abs(bestC.y - P.y) > 1.2 && P.onGround) press('jump');
      if (tick % 12 === 0) press('atk');
      return;
    }
  }

  // 4. Floor Loot (stones, or locked weapons during floorUnlockTest, or auto-forge weapons)
  if (LOOT.length > 0) {
    let bestL = null, bd = 1e9;
    for (const L of LOOT) {
      if (__BOT.cfg.floorUnlockTest && L.item.kind === 'arma' && wpOK(L.item.type) && !fjDup(L.item)) continue;
      const d = Math.hypot(L.x - P.x, L.z - P.z);
      if (d < bd) { bd = d; bestL = L; }
    }
    if (bestL && bd < 9) {
      __botWorldToPad(bestL.x - P.x, bestL.z - P.z);
      if (tick % 10 === 0) press('atk');
      return;
    }
  }

  // 5. Find Primary Combat Target (prioritize bosses, summoners/healers/archers, closest)
  let target = null, bestScore = 1e9;
  let crowdNear = 0;
  let repulseX = 0, repulseZ = 0;
  for (const e of zs) {
    if (!e.alive || e.iaiT > 0) continue;
    const dx = e.x - P.x, dz = e.z - P.z, d = Math.hypot(dx, dz) || 0.01;
    if (d < 2.6) {
      crowdNear++;
      repulseX -= (dx / d) / Math.max(0.4, d);
      repulseZ -= (dz / d) / Math.max(0.4, d);
    }
    let prio = d;
    if (bpoOn(e)) prio -= 5;
    else if (e.kind === 'amanojaku' || e.champ === 'iyashi' || e.kind === 'nureonna') prio -= 3.5;
    else if (e.kind === 'oni' || e.champ) prio -= 1.5;
    if (Math.abs((e.y || 0) - P.y) > 3.5 && !isRanged) prio += 8;
    if (prio < bestScore) { bestScore = prio; target = e; }
  }

  // Avoid poison puddles
  for (const pz of EZ) {
    const dx = P.x - pz.x, dz = P.z - pz.z, d = Math.hypot(dx, dz) || 0.01;
    if (d < pz.r + 1.1) {
      repulseX += (dx / d) * 3.5;
      repulseZ += (dz / d) * 3.5;
    }
  }

  // Colgado de una pared sin moverse 3 s: se suelta de un salto, como haría cualquiera
  if (!P.wall || !__BOT.hangP || Math.hypot(P.x - __BOT.hangP[0], P.y - __BOT.hangP[1], P.z - __BOT.hangP[2]) > 0.5) { __BOT.hangP = [P.x, P.y, P.z]; __BOT.hangAt = time; }
  else if (time - __BOT.hangAt > 3) { __BOT.hangAt = time; __BOT.away = { n: P.wallN.slice(), t: time + 1.2 }; press('jump'); }
  if (__BOT.away && __BOT.away.t > time) { held.atk = false; __botWorldToPad(__BOT.away.n[0], __BOT.away.n[2]); return; }

  // If no enemies close & menas exist, break nearby mena
  if ((!target || Math.hypot(target.x - P.x, target.z - P.z) > 12) && MENAS.length > 0) {
    let bestM = null, md = 1e9;
    for (const m of MENAS) {
      if (m.dead) continue;
      const d = Math.hypot(m.x - P.x, m.z - P.z);
      if (d < md) { md = d; bestM = m; }
    }
    /* una mena a la que no llega (pared alta) se deja a los 8 s */
    if (bestM && __BOT.menaM !== bestM) { __BOT.menaM = bestM; __BOT.menaAt = time; }
    if (bestM && md < 14 && time - __BOT.menaAt < 8) {
      const dx = bestM.x - P.x, dz = bestM.z - P.z;
      __botWorldToPad(dx, dz);
      P.yaw = Math.atan2(dx, dz);
      if (md < 2.3 && tick % 10 === 0) press('atk');
      return;
    }
  }

  if (!target) {
    // Move gently toward arena center
    __botWorldToPad(-P.x * 0.3, -P.z * 0.3);
    held.atk = false;
    return;
  }

  // Hook Amanojaku or Flyers if hookTarget available!
  if (hookTarget && (hookTarget.amj || hookTarget.fly) && !P.grap && skill !== 'novice' && tick % 15 === 0) {
    press('hook');
  }

  const dx = target.x - P.x, dz = target.z - P.z, dist = Math.hypot(dx, dz) || 0.01;
  const nx = dx / dist, nz = dz / dist;
  const sx = -nz * __BOT.strafeSign, sz = nx * __BOT.strafeSign;
  const hasLOS = losClear([P.x, P.y + 1.1, P.z], [target.x, (target.y || 0) + 1.1, target.z]);

  let moveX = 0, moveZ = 0;
  if (!hasLOS && dist > 3.2) {
    // Obstructed behind a machiya/terrace wall! Route tangentially around the obstacle or grapple onto roof
    if (hookTarget && !P.grap && tick % 20 === 0 && target.y > P.y - 3) { /* con el enemigo abajo, engancharse más arriba lo aleja */
      press('hook');
    }
    if (P.hitN && Math.abs(P.hitN[1]) < 0.2) {
      // Slide cleanly along wall tangent toward open street
      const tx = -P.hitN[2] * __BOT.strafeSign, tz = P.hitN[0] * __BOT.strafeSign;
      moveX = tx * 1.15 + nx * 0.25;
      moveZ = tz * 1.15 + nz * 0.25;
    } else {
      moveX = nx * 0.45 + sx * 1.05;
      moveZ = nz * 0.45 + sz * 1.05;
    }
  } else if (crowdNear >= 5 && skill !== 'novice') {
    // Surrounded! Escape vector + special/dash or grapple to roof
    moveX = repulseX * 1.4 + sx * 0.6;
    moveZ = repulseZ * 1.4 + sz * 0.6;
    if (hookTarget && !P.grap && P.hp < (P.hpMax || 100) * 0.55) press('hook');
    else if (specOK() || P.dch > 1) press('dash');
  } else if (dist > idealDist + 0.8) {
    moveX = nx * 0.92 + sx * 0.35 + repulseX * 0.35;
    moveZ = nz * 0.92 + sz * 0.35 + repulseZ * 0.35;
  } else if (dist < idealDist - 0.55 && (isRanged || crowdNear >= 3)) {
    moveX = -nx * 0.85 + sx * 0.65 + repulseX * 0.5;
    moveZ = -nz * 0.85 + sz * 0.65 + repulseZ * 0.5;
  } else {
    // Circle-strafe / flank behind enemy (triggers Kama backstab & boss back posture!)
    moveX = sx * 0.9 + repulseX * 0.4;
    moveZ = sz * 0.9 + repulseZ * 0.4;
  }

  // Pull back inside map fence so bot doesn't hug corners
  if (!mapIn(P.x + moveX * 2.2, P.z + moveZ * 2.2, 2.2)) {
    moveX += -P.x * 0.25;
    moveZ += -P.z * 0.25;
    __BOT.strafeSign *= -1;
  }

  // Jump if target is on a higher terrace or blocked by wall
  if (P.onGround && ((target.y - P.y > 1.1 && dist < 5) || (P.hitN && Math.hypot(P.vx, P.vz) < 0.8 && tick % 35 === 0))) {
    press('jump');
  }

  // Con un muro en medio va por el mismo camino que usan los enemigos (PHYS.navNext), recorrido al revés: del objetivo hasta el jugador
  if (!hasLOS && dist > 3.2 && !isBoss(target)) {
    NAV.want = tick + 30;
    if (NAV.ok && tick % 10 === 0) {
      const path = [[target.x, target.z]]; let y = target.y || 0;
      for (let i = 0; i < 400; i++) {
        const c = path[path.length - 1], q = PHYS.navNext(c[0], y, c[1]);
        if (!q || q[2] <= 1) break;
        path.push([q[0], q[1]]); y = groundAt(q[0], y + 0.8, q[1]);
      }
      const near = path.length > 1 ? path.reverse().find((c) => Math.hypot(c[0] - P.x, c[1] - P.z) > 1.4) : null;
      __BOT.wayPt = near ? { p: near, t: time + 0.5 } : null;
    }
    if (__BOT.wayPt && __BOT.wayPt.t > time) { moveX = __BOT.wayPt.p[0] - P.x; moveZ = __BOT.wayPt.p[1] - P.z; }
  }
  // Tres segundos sin avanzar con el objetivo lejos: sale andando al azar un momento, como haría una persona
  if (tick % 60 === 0) {
    const q = __BOT.lastPos || [1e9, 0];
    __BOT.still = dist > 4 && Math.hypot(P.x - q[0], P.z - q[1]) < 1 ? (__BOT.still || 0) + 1 : 0;
    __BOT.lastPos = [P.x, P.z];
    if (__BOT.still >= 3) { __BOT.still = 0; __BOT.outT = time + 1.5; __BOT.outA = Math.random() * 6.283; __BOT.strafeSign *= -1; }
  }
  if (__BOT.outT > time) {
    moveX = Math.sin(__BOT.outA); moveZ = Math.cos(__BOT.outA);
    if (P.onGround && tick % 40 === 0) press('jump');
  }
  __botWorldToPad(moveX, moveZ);

  // Aiming & Attacking
  const attackRange = isRanged ? 13.5 : (ATK[W.id] && ATK[W.id].seq && ATK[W.id][ATK[W.id].seq[0]] ? ATK[W.id][ATK[W.id].seq[0]].reach + 1.4 : 3.2);
  if (dist <= attackRange) {
    P.yaw = Math.atan2(dx, dz);
    if (W.id === 'shuriken' && !(KS.on && KS.sty === 'fuma')) {
      // Burst hold for shuriken stream without overheating constantly
      const shouldHold = (P.shHeat || 0) < 2.4 && !(P.shHotT > 0);
      if (shouldHold && !P.charge) press('atk');
      held.atk = shouldHold;
      if (!shouldHold && tick % 10 === 0) press('atk');
    } else if ((W.id === 'yumi' || W.id === 'odachi' || W.id === 'maza') && skill === 'high' && tick % 110 < 36 && crowdNear < 4) {
      // Occasional charged attack (triggers Odachi/Maza/Yumi Kaishin & Tame blessings!)
      if (!held.atk) { press('atk'); held.atk = true; }
    } else {
      held.atk = false;
      if (tick % (isRanged ? 9 : 7) === 0) press('atk');
    }
    // Use weapon Special when ready!
    if (specOK() && dist < (isRanged ? 9 : 5.5) && tick % 25 === 0) {
      if (W.special === 'crane' && P.crane) { /* let crane fly 1.2s then detonate */ if (P.crane.t > 1.2) press('dash'); }
      else press('dash');
    }
  } else {
    held.atk = false;
    if (P.crane && P.crane.t > 1.0) press('dash');
  }

  // Swap weapon occasionally if floorUnlockTest wants kills on a locked weapon in slot 2
  if (__BOT.cfg.floorUnlockTest && RUN && RUN.wpn[1] && !wpOK(RUN.wpn[1].type) && wpOK(RUN.wpn[0].type) && wIdx === 0 && !P.atk && !P.charge) {
    switchWeapon();
  }
}

function __botScoreCard(o) {
  const strat = __BOT.cfg.strategy || 'smart';
  if (strat === 'random') return Math.random() * 10;
  if (strat === 'flat_ofr') {
    if (o.t === 'ofr') return 100;
    if (o.t === 'omiki') return 40;
    return 10 + Math.random();
  }
  let s = 10;
  if (o.t === 'fus') s += 120;
  else if (o.t === 'sp') s += 95;
  else if (o.t === 'duo') s += 85;
  else if (o.t === 'slot') {
    s += o.s === 'kiri' ? 55 : o.s === 'waza' ? 42 : o.s === 'hashiri' ? 38 : 30;
  } else if (o.t === 'pas') s += 45;
  else if (o.t === 'omiki') s += 36;
  else if (o.t === 'pact') s += (P && P.hp > 65 && wave <= 14) ? 28 : -50;
  else if (o.t === 'ofr') s += 12;

  const ka = o.ka || (o.t === 'fus' ? FUS[o.id].a : o.t === 'duo' ? DUO[o.id].a : null);
  const fav = ['raijin','kagu','yuki','tsuku','hachi','benzai','fujin','inari'].includes(strat) ? strat : null;
  if (fav && ka === fav) s += 65;
  if (strat === 'smart') {
    if (ka === 'raijin' || ka === 'yuki' || ka === 'kagu' || ka === 'hachi') s += 14;
    if (RUN && RUN.kg && ka && kgHas(ka)) s += 18; // build toward 3-card Legendary & Lv2 Fusion!
  }
  return s + Math.random() * 3;
}

function __botHandleOverlays(now) {
  if (!__BOT.active || __BOT.done) return;
  if (now - __BOT.lastOverlayAct < 120) return;

  // Floor weapon manual prompt (#fjPick) — only act during 'play' so B-16 forge leak doesn't deadlock KGO!
  const fjp = document.getElementById('fjPick');
  if (state === 'play' && fjp && fjp.style.display !== 'none' && fjp.innerHTML && FJN && FJN.item) {
    const floorType = FJN.item.type;
    const curHeld = RUN && RUN.wpn && RUN.wpn[wIdx] ? RUN.wpn[wIdx].type : null;
    if (__BOT.cfg.floorUnlockTest && !wpOK(floorType) && (!curHeld || wpOK(curHeld))) {
      fjPickAct('eq');
      __BOT.weaponsPickedFloor++;
      __BOT.lastOverlayAct = now;
      return;
    }
    fjPickAct(fjNoSteel() ? 'sell' : FJN.item.drop === wave ? 'x' : 'steel');
    __BOT.lastOverlayAct = now;
    return;
  }

  // Tip modals inside KGO
  if (KGO && KGO.style.display !== 'none') {
    const tipx = KGO.querySelector('[data-k="tipx"]');
    if (tipx) { tipx.click(); __BOT.lastOverlayAct = now; return; }
    if (typeof FJT === 'object' && FJT && FJT.el) { fjTipEnd(false); __BOT.lastOverlayAct = now; return; }
    if (KGO.classList.contains('lock')) KGO.classList.remove('lock');

    const md = KGO.dataset.mode;
    if (md === 'arm') {
      const cfg = __BOT.cfg;
      if (KARM) {
        if (cfg.w1 && wpOK(cfg.w1)) KARM.w[0] = cfg.w1;
        if (cfg.w2 && wpOK(cfg.w2) && cfg.w2 !== KARM.w[0]) KARM.w[1] = cfg.w2;
        if (cfg.style1 && RYU[KARM.w[0]] && RYUM.u[KARM.w[0]]) KARM.sty[KARM.w[0]] = RYU[KARM.w[0]][0];
        if (cfg.style2 && RYU[KARM.w[1]] && RYUM.u[KARM.w[1]]) KARM.sty[KARM.w[1]] = RYU[KARM.w[1]][0];
        KARM.map = cfg.map && mapOK() ? 1 : 0;
        KARM.pres = cfg.pres && presOK() ? 1 : 0;
        KARM.sw = mtSwOpts().includes(cfg.startWave) ? cfg.startWave : 1;
        KARM.nan = (cfg.nan || 0) & mtNanMask();
      }
      __BOT.lastOverlayAct = now;
      KGH.ago();
      return;
    }

    if (md === 'cards' && KGO.dataset.done !== '1' && KOFF && KOFF.o && KOFF.o.length) {
      // Record wave summary if we just finished a wave
      if (KOFFK === 'wave' && (!__BOT.waveStats.length || __BOT.waveStats[__BOT.waveStats.length - 1].wave !== wave)) {
        __BOT.waveStats.push({
          wave,
          durSimSec: +(time - __BOT.curWaveStartSimT).toFixed(2),
          killsTotal: kills,
          hpEnd: +P.hp.toFixed(1),
          hpMax: +(P.hpMax || 100).toFixed(1),
          hitsTaken: __BOT.curWaveHitsTaken,
          dmgTaken: +__BOT.curWaveDmgTaken.toFixed(1),
          tama: RUN.tama,
          gold: +(RUN.gold || 0).toFixed(1),
          res: { ...(RUN.res || {}) },
          w0Rar: RUN.wpn[0] ? (RUN.wpn[0].rar || 0) : 0,
          w0Afi: RUN.wpn[0] ? (RUN.wpn[0].afi ?? 1) : 1,
          dmgMul: +(SM.dmg || 1).toFixed(3),
          spdMul: +(SM.spd || 1).toFixed(3),
        });
        // Check maxWaves completion!
        if (wave >= __BOT.maxWaves) {
          __BOT.done = true;
          __BOT.doneReason = 'reached_max_waves';
          mtBank();
          return;
        }
        // Optional Save & Continue mid-run integrity test!
        if (__BOT.cfg.testContinue && !__BOT.continueTested && wave === (__BOT.cfg.continueAtWave || 4)) {
          __BOT.continueTested = true;
          saveRun();
          const snapBefore = {
            wave,
            hp: P.hp,
            tama: RUN.tama,
            gold: META.gold,
            res: { ...META.r },
            dogu: { ...(RUN.kg.dogu || {}) },
            slots: JSON.parse(JSON.stringify(RUN.kg.slots || {})),
            wpn: JSON.parse(JSON.stringify(RUN.wpn || [])),
          };
          continueRun();
          const snapAfter = {
            wave,
            hp: P.hp,
            tama: RUN.tama,
            gold: META.gold,
            res: { ...META.r },
            dogu: { ...(RUN.kg.dogu || {}) },
            slots: JSON.parse(JSON.stringify(RUN.kg.slots || {})),
            wpn: JSON.parse(JSON.stringify(RUN.wpn || [])),
          };
          __BOT.continueDiff = { snapBefore, snapAfter };
          if (Math.abs(snapAfter.gold - snapBefore.gold) > 0.01 || snapAfter.tama !== snapBefore.tama) {
            __BOT.anomalies.push({ wave, t: +time.toFixed(2), kind: 'continue_economy_mismatch', snapBefore, snapAfter });
          }
          __BOT.lastOverlayAct = now;
          return;
        }
      }
      // Heal at shrine if low HP
      if (KOFFK === 'wave' && P.hp < (P.hpMax || 100) * 0.55 && RUN.tama >= KG.shop.hokora && RUN.kg.done.heal !== wave) {
        const healB = KGO.querySelector('[data-k="heal"]');
        if (healB && !healB.disabled) { healB.click(); __BOT.lastOverlayAct = now; return; }
      }
      // Score & pick best card (or reroll once if favorite kami missing and free rerolls exist)
      let bestIdx = 0, bestSc = -1e9;
      KOFF.o.forEach((o, idx) => { const sc = __botScoreCard(o); if (sc > bestSc) { bestSc = sc; bestIdx = idx; } });
      const fav = __BOT.cfg.strategy;
      if (['raijin','kagu','yuki','tsuku','hachi','benzai','fujin','inari'].includes(fav) && bestSc < 60 && RUN.kg.rr > 0) {
        kgReroll();
        __BOT.lastOverlayAct = now;
        return;
      }
      const picked = KOFF.o[bestIdx];
      __BOT.cardsPicked.push({ wave, kind: KOFFK, t: picked.t, ka: picked.ka || null, id: picked.id || null, s: picked.s || null });
      const cardEl = KGO.querySelector('.kcard[data-i="' + bestIdx + '"]');
      __BOT.lastOverlayAct = now;
      // Fast-resolve card pick so 5h subagents don't spend 2000ms idle on every wave animation
      kgApply(picked);
      if (KOFFK === 'start') {
        kgHide(); kgCloseStart();
        __BOT.curWaveStartSimT = time; __BOT.curWaveHitsTaken = 0; __BOT.curWaveDmgTaken = 0;
      } else if (KOFFK === 'orb') {
        KOFF = null; KORB = null; kgHide(); state = 'play'; hudShow(true); refreshSM(); kgResumeFX();
      } else {
        if (RUN.kg.skipC > 0) RUN.kg.skipC--; else RUN.kg.done.cards = wave;
        KOFF = null; kgEndQueue();
      }
      return;
    }

    if (md === 'afi') {
      // Merge lower stones if possible, sharpen primary weapon, spend steel, then continue!
      const S = RUN.kg.stones || {};
      for (const [a, n, b] of FJ.merge) {
        if ((S[a] || 0) >= n) { S[a] -= n; S[b] = (S[b] || 0) + 1; }
      }
      const it = RUN.wpn[0];
      if (it) {
        let guard = 0;
        while ((S.arenisca || 0) > 0 && (it.afi ?? 1) < 2 && guard++ < 8) fjSharpen('arenisca', it);
        while ((S.toishi || 0) > 0 && (it.afi ?? 1) < 4 && guard++ < 12) fjSharpen('toishi', it);
        while ((S.kami || 0) > 0 && (it.afi ?? 1) >= 3 && (it.afi ?? 1) < 6 && guard++ < 6) fjSharpen('kami', it);
        while ((RUN.kg.steel || 0) > 0 && (it.rar || 0) < 3 && guard++ < 30) {
          KGH.fjT();
        }
      }
      __BOT.lastOverlayAct = now;
      KGH.fjGo();
      if (state === 'play') {
        __BOT.curWaveStartSimT = time; __BOT.curWaveHitsTaken = 0; __BOT.curWaveDmgTaken = 0;
      }
      return;
    }

    if (md === 'tsuchi' && KHAM && KHAM.length) {
      __BOT.cardsPicked.push({ wave, kind: 'tsuchi', id: KHAM[0].id, w: KHAM[0].w });
      RUN.kg.ham.push({ w: KHAM[0].w, id: KHAM[0].id });
      RUN.kg.done.ham = wave;
      refreshSM();
      __BOT.lastOverlayAct = now;
      kgEndQueue();
      return;
    }

    if (md === 'oni' && KONI && KONI.length && RUN.kg.done.oni !== wave) {
      // Synchronous apply to avoid triggering index.html B-08 (missing KGO.dataset.done='1' during 1800ms setTimeout)
      const ofrIdx = KONI.findIndex(x => x.t === 'ofr');
      const oniIdx = KONI.findIndex(x => x.t === 'oni');
      const pickIdx = (P.hp > 85 && oniIdx >= 0) ? oniIdx : (ofrIdx >= 0 ? ofrIdx : 0);
      const o = KONI[pickIdx], G = RUN.kg;
      G.done.oni = wave;
      if (o && o.t === 'oni') {
        G.oniTaken = true; G.hpPen = (G.hpPen || 0) + 25;
        if (o.sp) G.shinpo[o.sp] = 1;
        else if (o.hg) {
          const set = o.hg, have = (KS.sets && KS.sets[set]) || 0, ids = KAMON_IDS.filter(k => KAMON[k].set === set);
          for (let n = have; n < 3; n++) { const id = pick(ids); G.kam[id] = (G.kam[id] || 0) + 1; }
        }
        refreshSM();
      } else if (o && o.t === 'ofr') {
        const L = kgBlessList().filter(b => (b.c.lv || 1) < 4);
        for (let n = 0; n < 2 && L.length; n++) { const b = L.splice((Math.random() * L.length) | 0, 1)[0]; b.c.lv = (b.c.lv || 1) + 1; }
        refreshSM();
      }
      __BOT.lastOverlayAct = now;
      kgEndQueue();
      return;
    }

    if (md === 'shop') {
      shopRoll();
      // Buy best affordable items: heal (if HP < 75%), omiki, kamonP, dano, vida, toishi
      const order = P.hp < (P.hpMax || 100) * 0.75
        ? ['heal', 'omiki', 'kamonP', 'dano', 'vida', 'toishi', 'kamon']
        : ['omiki', 'kamonP', 'dano', 'toishi', 'kamon', 'vida', 'heal'];
      for (const k of order) {
        if (!RUN.kg.shopL || !RUN.kg.shopL.includes(k)) continue;
        let guard = 0;
        while (shopLeft(k) > 0 && RUN.tama >= shopPrice(k) && guard++ < 4) {
          const btn = KGO.querySelector('[data-k="sBuy"][data-v="' + k + '"]');
          if (!btn || btn.disabled) break;
          KGH.sBuy(btn);
        }
      }
      __BOT.lastOverlayAct = now;
      KGH.sGo();
      if (state === 'play') {
        __BOT.curWaveStartSimT = time; __BOT.curWaveHitsTaken = 0; __BOT.curWaveDmgTaken = 0;
      }
      return;
    }

    if (md === 'chest') {
      __BOT.chestsOpened++;
      __BOT.lastOverlayAct = now;
      if (CHSEQ && !CHSEQ.done && CHSEQ.finish) CHSEQ.finish();
      chStopSeq();
      const hg = CHR.filter(r => r.t === 'hg');
      CHR = []; kgHide(); KGO.dataset.mode = ''; state = 'play'; hudShow(true); P.inv = Math.max(P.inv, 0.8); refreshSM();
      for (const r of hg) kgHengeFX(r.s);
      return;
    }

    if (md === 'tree' && state === 'dead') {
      __BOT.done = true;
      __BOT.doneReason = 'player_died';
      return;
    }
  }

  if (state === 'dead') {
    __BOT.done = true;
    __BOT.doneReason = 'player_died';
  }
  if (SIEGE.on && SIEGE.over) {
    __BOT.done = true;
    __BOT.doneReason = P.dead ? 'siege_lost' : 'siege_finished';
  }
}

// High-speed frame hook: runs additional deterministic step() iterations per RAF when simSpeed > 1
const __origStep = step;
step = function() {
  if (__BOT.active && state === 'play') {
    if (wave !== __BOT.curWaveNum) {
      __BOT.curWaveNum = wave;
      __BOT.curWaveStartSimT = time;
      __BOT.curWaveHitsTaken = 0;
      __BOT.curWaveDmgTaken = 0;
    }
    __botCombatStep();
  }
  return __origStep();
};

function __botTickLoop() {
  requestAnimationFrame(__botTickLoop);
  const now = performance.now();
  __BOT.frameCount++;
  if (now - __BOT.lastFpsWall >= 1000) {
    __BOT.fpsSamples.push(Math.round((__BOT.frameCount * 1000) / (now - __BOT.lastFpsWall)));
    __BOT.frameCount = 0;
    __BOT.lastFpsWall = now;
  }
  if (!__BOT.active || __BOT.done) return;
  __botHandleOverlays(now);
  if (state === 'play' && __BOT.simSpeed > 1) {
    /* sin dibujar, el hueco del fotograma se aprovecha entero */
    const free = __BOT.cfg.draw === false, extra = free ? 400 : Math.min(24, (__BOT.simSpeed | 0) - 1);
    for (let i = 0; i < extra; i++) {
      if (free && performance.now() - now > 30) break;
      if (state !== 'play' || P.dead || __BOT.done) break;
      safeRun(step, 'step');
    }
  }
}
requestAnimationFrame(__botTickLoop);

window.__SR_BOT__ = {
  start() {
    localStorage.setItem('stickronin_fjtip', '1');
    localStorage.setItem('stickronin_kgtip', '1');
    FJMODE = __BOT.cfg.floorUnlockTest ? 'man' : 'forge';
    try { localStorage.setItem('stickronin_auto', FJMODE); } catch (_) {}
    __BOT.active = true;
    __BOT.done = false;
    if (__BOT.cfg.mode === 'siege') siegeStart();
    else startGame(false);
    __BOT.curWaveStartSimT = time;
  },
  /* N enemigos alrededor, sin oleadas ni muerte: cuenta los golpes que te dan */
  hits() {
    const c = __BOT.cfg, n0 = 60 * c.seconds;
    localStorage.setItem('stickronin_kgtip', '1');
    KGskip = true; startGame(false); KGskip = false; state = 'play';
    wave = c.startWave > 1 ? c.startWave : 3;
    let hits = 0; const put = () => { while (zs.filter((e) => e.alive).length < c.enemies) { const n = zs.length; spawnZombie(); if (zs.length === n) break; } };
    put();
    __BOT.active = true;
    const h0 = () => __BOT.hurtLog.length;
    for (let i = 0; i < 600 + n0; i++) {
      waveQueue = 1; waveSpawnT = yokaiT = spiderT = raidT = 1e9; P.hp = P.hpMax;
      if (i % 60 === 0) put();
      if (i === 600) hits = h0(); /* 10 s para que lleguen */
      step();
    }
    __BOT.active = false;
    return { hitsPerMin: +((h0() - hits) * 60 / c.seconds).toFixed(1), enemies: zs.length };
  },
  status() {
    return {
      done: __BOT.done,
      doneReason: __BOT.doneReason,
      state,
      wave: SIEGE.on ? SIEGE.wave : wave,
      simTimeSec: +time.toFixed(2),
      kills,
      hp: P ? +P.hp.toFixed(1) : 0,
      hpMax: P ? +(P.hpMax || 100).toFixed(1) : 100,
      aliveEnemies: zs.length,
      waveQueue,
      errs: ERRS,
    };
  },
  collect() {
    mtBank();
    return {
      cfg: __BOT.cfg,
      outcome: __BOT.doneReason || (P && P.dead ? 'player_died' : 'stopped'),
      finalWave: SIEGE.on ? SIEGE.wave : wave,
      wavesCleared: __BOT.waveStats.length,
      simTimeSec: +time.toFixed(2),
      kills,
      finalHp: P ? +P.hp.toFixed(1) : 0,
      hpMax: P ? +(P.hpMax || 100).toFixed(1) : 100,
      weapons: RUN && RUN.wpn ? RUN.wpn.filter(Boolean).map(w => ({
        type: w.type, rar: FJ.rarN[w.rar || 0], rarIdx: w.rar || 0,
        afi: FJ.afi[w.afi ?? 1].n, afiIdx: w.afi ?? 1, fp: +(w.fp || 0).toFixed(2)
      })) : [],
      finalMultipliers: {
        dmg: +(SM.dmg || 1).toFixed(3),
        spd: +(SM.spd || 1).toFixed(3),
        cd: +(SM.cd || 1).toFixed(3),
        mov: +(SM.mov || 1).toFixed(3),
        def: +(SM.def || 1).toFixed(3),
        rng: +(SM.rng || 1).toFixed(3),
      },
      kagoBuild: RUN && RUN.kg ? {
        slots: RUN.kg.slots,
        pas: Object.keys(RUN.kg.pas || {}),
        duo: Object.keys(RUN.kg.duo || {}),
        shinpo: Object.keys(RUN.kg.shinpo || {}),
        fus: Object.keys(RUN.kg.fus || {}),
        ham: RUN.kg.ham || [],
        dogu: RUN.kg.dogu || {},
        henge: Object.keys(KS.hg || {}),
        ofr: RUN.kg.ofr || {},
      } : null,
      economy: {
        runGold: +(RUN && RUN.gold ? RUN.gold : 0).toFixed(1),
        runTamaLeft: RUN ? RUN.tama : 0,
        runRes: RUN && RUN.res ? {
          tsuno: +Number(RUN.res.t || 0).toFixed(2),
          rei: +Number(RUN.res.r || 0).toFixed(2),
          sakura: +Number(RUN.res.s || 0).toFixed(2),
        } : { tsuno: 0, rei: 0, sakura: 0 },
        metaTotalGold: +Number(META.total || 0).toFixed(1),
        metaHanko: META.r ? META.r.h : 0,
        weaponKillsProgress: { ...WPS },
        ryuUnlocked: Object.keys(RYUM.u || {}).filter(k => RYUM.u[k]),
      },
      counters: {
        chestsOpened: __BOT.chestsOpened,
        menasBroken: __BOT.menasBroken,
        weaponsPickedFloor: __BOT.weaponsPickedFloor,
        perfectDodges: __BOT.perfectDodges,
        executions: __BOT.executions,
      },
      fps: {
        samples: __BOT.fpsSamples,
        min: __BOT.fpsSamples.length ? Math.min(...__BOT.fpsSamples) : null,
        avg: __BOT.fpsSamples.length ? +(__BOT.fpsSamples.reduce((a, b) => a + b, 0) / __BOT.fpsSamples.length).toFixed(1) : null,
      },
      deathHit: __BOT.hurtLog.filter(h => h.dead).slice(-1)[0] || (__BOT.hurtLog.slice(-1)[0] || null),
      hurtSummaryBySource: __BOT.hurtLog.reduce((acc, h) => {
        acc[h.src] = acc[h.src] || { hits: 0, totalDmg: 0, deaths: 0, oneShots: 0 };
        acc[h.src].hits++;
        acc[h.src].totalDmg = +(acc[h.src].totalDmg + h.lost).toFixed(1);
        if (h.dead) acc[h.src].deaths++;
        if (h.oneShotFromHalf) acc[h.src].oneShots++;
        return acc;
      }, {}),
      waveStats: __BOT.waveStats,
      continueDiff: __BOT.continueDiff,
      anomalies: __BOT.anomalies,
      engineErrs: ERRS,
      finalStateDebug: {
        state,
        waveQueue,
        oniLeft,
        kgoMode: KGO ? (KGO.dataset.mode || '') : '',
        kgoDisplay: KGO ? KGO.style.display : '',
        remainingEnemies: zs.slice(0, 8).map(e => ({
          kind: e.kind || e.zt || 'zombie',
          spider: !!e.spider,
          alive: !!e.alive,
          pos: [+e.x.toFixed(1), +(e.y || 0).toFixed(1), +e.z.toFixed(1)],
        })),
      },
    };
  },
  auditUI() {
    // Checks mobile HUD button sizes (<40px tap target) or overlaps in play state
    const ids = ['bAtk', 'bJump', 'bDash', 'bHook', 'wbtn', 'bAuto'];
    const rects = [];
    const issues = [];
    for (const id of ids) {
      const el = document.getElementById(id);
      if (!el || getComputedStyle(el).display === 'none') continue;
      const r = el.getBoundingClientRect();
      rects.push({ id, left: +r.left.toFixed(1), top: +r.top.toFixed(1), right: +r.right.toFixed(1), bottom: +r.bottom.toFixed(1), w: +r.width.toFixed(1), h: +r.height.toFixed(1) });
      if (r.width < 36 || r.height < 36) issues.push({ kind: 'small_tap_target', id, w: +r.width.toFixed(1), h: +r.height.toFixed(1) });
      if (r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || r.left < -1 || r.top < -1) {
        issues.push({ kind: 'hud_clipped_viewport', id, rect: r });
      }
    }
    for (let i = 0; i < rects.length; i++) {
      for (let j = i + 1; j < rects.length; j++) {
        const a = rects[i], b = rects[j];
        const ox = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
        const oy = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
        if (ox * oy > 16) issues.push({ kind: 'hud_overlap', a: a.id, b: b.id, areaPx: +(ox * oy).toFixed(0) });
      }
    }
    return { viewport: [innerWidth, innerHeight], rects, issues };
  }
};
`;

function buildBandStorage(args) {
  const bands = {
    fresh: { total: 0, gold: 0, p20: 0, t: {}, r: { t: 0, r: 0, s: 0, h: 0 }, s: {}, lg: {} },
    early: {
      total: 1200, gold: 80, p20: 0,
      t: { dmg: 3, spd: 2, hp: 3, mov: 2, heal: 2, gold: 3, rr: 1, chs: 2, steel: 1, bnure: 1, bkura: 1 },
      r: { t: 4, r: 5, s: 0, h: 4 },
      s: { kills: 1200, waves: 28, wmax: 11, runs: 5 }, lg: {}
    },
    mid: {
      total: 8500, gold: 200, p20: 0,
      t: {
        dmg: 6, spd: 3, crit: 3, cd: 2, boss: 3, critd: 2, rar: 1,
        hp: 6, mov: 3, heal: 3, pd: 2, def: 3, life: 1,
        gold: 6, rr: 2, ban: 2, st: 1, tama0: 3, c4: 1,
        chs: 3, dg0: 1, gch: 1, slot: 1,
        steel: 2, fuse: 2, sell: 1, afi: 1, mena: 1,
        bnure: 1, bkura: 1, braid: 1, bvar: 1, bchamp: 1, bamj: 1,
        sw5: 1, sw10: 1, nan1: 1, skip: 1
      },
      r: { t: 18, r: 22, s: 0, h: 12 },
      s: { kills: 6500, waves: 120, wmax: 18, kooni: 4, chests: 40, pd: 60, runs: 16 }, lg: {}
    },
    functional: {
      total: 24000, gold: 600, p20: 1,
      t: {
        dmg: 8, spd: 4, crit: 4, cd: 3, boss: 4, critd: 4, rar: 1, exec: 2, fury: 2, rar2: 1,
        hp: 8, mov: 4, heal: 4, pd: 3, def: 4, reg: 2, dashc: 3, life: 1, shield: 1,
        gold: 8, rr: 3, ban: 3, st: 2, tama0: 4, shop: 2, c4: 1, harv: 3,
        chs: 4, dg0: 2, gch: 2, slot: 1, dup: 2, dglv: 1, rec: 1, bossch: 1,
        steel: 3, fuse: 3, sell: 2, afi: 1, mena: 2, drop: 2, kst: 1,
        bnure: 1, bkura: 1, braid: 1, bvar: 1, bchamp: 1, bamj: 1, bbaku: 1, bkyo: 1, bmaster: 2,
        sw5: 1, sw10: 1, sw15: 1, sw20: 1, skip: 2, nan1: 1, nan2: 1, nan3: 1
      },
      r: { t: 40, r: 45, s: 18, h: 20 },
      s: { kills: 25000, waves: 320, wmax: 26, wmaxF: 15, kooni: 12, kkar: 8, chests: 160, pd: 260, runs: 38 }, lg: {}
    },
    max: {
      total: 65000, gold: 5000, p20: 1,
      t: {
        dmg: 10, spd: 5, crit: 5, cd: 4, boss: 5, critd: 5, rar: 1, exec: 3, fury: 3, rar2: 1,
        hp: 10, mov: 5, heal: 5, pd: 3, def: 5, reg: 3, dashc: 4, life: 1, shield: 1, life2: 1,
        gold: 10, rr: 3, ban: 3, st: 3, tama0: 5, shop: 3, c4: 1, harv: 5,
        chs: 5, dg0: 2, gch: 3, slot: 1, dup: 3, dglv: 1, rec: 1, bossch: 2,
        steel: 3, fuse: 3, sell: 3, afi: 1, mena: 2, drop: 3, kst: 2,
        bnure: 1, bkura: 1, braid: 1, bvar: 1, bchamp: 1, bamj: 1, bbaku: 1, bkyo: 1, bmaster: 3,
        sw5: 1, sw10: 1, sw15: 1, sw20: 1, skip: 2, nan1: 1, nan2: 1, nan3: 1
      },
      r: { t: 250, r: 280, s: 140, h: 72 },
      s: { kills: 90000, waves: 600, wmax: 42, wmaxF: 28, kooni: 25, kkar: 25, chests: 400, pd: 1200, runs: 75 }, lg: {}
    },
  };
  const meta = JSON.parse(JSON.stringify(bands[args.band] || bands.fresh));
  meta.v = 2;
  if (args.map === 1 || args.pres === 1) meta.p20 = 1;
  if (args.startWave > 1) {
    for (const w of [5, 10, 15, 20]) if (w <= args.startWave) meta.t['sw' + w] = 1;
  }
  if (args.nan > 0) {
    if (args.nan & 1) meta.t.nan1 = 1;
    if (args.nan & 2) meta.t.nan2 = 1;
    if (args.nan & 4) meta.t.nan3 = 1;
  }

  const allWeapons = { maza: 200, naginata: 300, kama: 400, shuriken: 500, tekko: 600, ofuda: 700, odachi: 800, kusarigama: 1000 };
  const wps = {};
  if (args.band === 'max' || args.band === 'functional') {
    Object.assign(wps, allWeapons);
  } else if (args.band === 'mid') {
    Object.assign(wps, { maza: 200, naginata: 300, kama: 400, shuriken: 500 });
  } else if (args.band === 'early') {
    Object.assign(wps, { maza: 200 });
  }
  if (args.forceUnlock && !args.floorUnlockTest) {
    if (allWeapons[args.w1]) wps[args.w1] = allWeapons[args.w1];
    if (allWeapons[args.w2]) wps[args.w2] = allWeapons[args.w2];
  }

  const ryuMap = {
    katana: 'muramasa', maza: 'oninote', naginata: 'tomoe', shuriken: 'fuma',
    tekko: 'te', nito: 'niten', yumi: 'heki', kama: 'kusarikama',
    odachi: 'nodachi', kusarigama: 'gyokko', ofuda: 'abe', tanegashima: 'teppotai'
  };
  const ryuKillsForLv = [0, 0, 100, 300, 700, 1500][Math.min(5, Math.max(1, args.styleLv || 3))];
  const ryum = { u: {}, k: {} };
  if (args.band === 'max' || args.band === 'functional') {
    for (const [w, s] of Object.entries(ryuMap)) { ryum.u[w] = true; ryum.k[s] = 1500; }
  }
  if (args.style1 && ryuMap[args.w1]) { ryum.u[args.w1] = true; ryum.k[ryuMap[args.w1]] = ryuKillsForLv; }
  if (args.style2 && ryuMap[args.w2]) { ryum.u[args.w2] = true; ryum.k[ryuMap[args.w2]] = ryuKillsForLv; }

  return { meta, wps, ryum };
}

function startDevProbeServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const cleanUrl = (req.url || '/').split('?')[0];
      if (cleanUrl === '/favicon.ico') { res.writeHead(204); res.end(); return; }
      let rel = decodeURIComponent(cleanUrl);
      if (rel === '/') rel = '/index.html';
      const filePath = path.join(rootDir, rel);
      if (!filePath.startsWith(rootDir) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        res.writeHead(404); res.end('Not found'); return;
      }
      const ext = path.extname(filePath).toLowerCase();
      if (rel === '/index.html') {
        let html = fs.readFileSync(filePath, 'utf8');
        const needle = 'requestAnimationFrame(frame);';
        const idx = html.lastIndexOf(needle);
        if (idx >= 0) {
          html = html.slice(0, idx) + INJECTED_PROBE + '\n' + html.slice(idx);
        }
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(html);
        return;
      }
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port }));
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function runSingle(browser, baseUrl, args, runIdx) {
  const ctx = await browser.newContext({ viewport: { width: args.viewportW, height: args.viewportH } });
  const page = await ctx.newPage(); await noNet(page);
  const consoleErrors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const t = msg.text();
      if (t.includes('sentry') || t.includes('peerjs') || t.includes('script.google') || t.includes('ERR_NAME_NOT_RESOLVED')) return;
      consoleErrors.push(t);
    }
  });
  page.on('pageerror', (err) => consoleErrors.push(`pageerror: ${String(err)}`));

  if (args.cpuThrottle > 1) {
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: args.cpuThrottle });
  }

  const seed = buildBandStorage(args);
  await page.addInitScript(({ seed, args }) => {
    window.__BOT_CFG__ = args;
    localStorage.clear();
    localStorage.setItem('ronin3d_name', 'BotDev');
    localStorage.setItem('stickronin_meta', JSON.stringify(seed.meta));
    localStorage.setItem('stickronin_armas', JSON.stringify(seed.wps));
    localStorage.setItem('stickronin_ryu', JSON.stringify(seed.ryum));
    localStorage.setItem('stickronin_fjtip', '1');
    localStorage.setItem('stickronin_kgtip', '1');
  }, { seed, args });

  const t0 = Date.now();
  await page.goto(`${baseUrl}/index.html`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.THREE && window.__SR_BOT__ && window.ZM && window.ZMP && window.ZMP.ready, null, { timeout: 45000 });
  await sleep(150);

  if (args.test === 'golpes') {
    const h = await page.evaluate(() => window.__SR_BOT__.hits());
    await ctx.close();
    return { ...h, consoleErrors };
  }
  await page.evaluate(() => window.__SR_BOT__.start());

  let uiAudit = null;
  const deadline = Date.now() + args.timeoutSec * 1000;
  const seen = []; // últimas situaciones, por si la página se cae
  while (Date.now() < deadline) {
    await sleep(350);
    const st = await page.evaluate(() => {
      const s = window.__SR_BOT__.status();
      const ui = (!window.__uiAudited && s.state === 'play') ? (window.__uiAudited = true, window.__SR_BOT__.auditUI()) : null;
      const m = performance.memory;
      return { s, ui, mem: m ? Math.round(m.usedJSHeapSize / 1048576) : 0 };
    }).catch((e) => { throw new Error(`partida ${runIdx}: la página se cayó (${e.message.split('\n')[0]}). Últimas: ${seen.join(' · ')}`); });
    seen.push(`oleada ${st.s.wave ?? '?'} ${st.s.state} ${st.mem} MB`); if (seen.length > 8) seen.shift();
    if (st.ui) uiAudit = st.ui;
    if (st.s.done) break;
  }

  const result = await page.evaluate(() => window.__SR_BOT__.collect());
  result.runIndex = runIdx;
  result.wallTimeSec = +((Date.now() - t0) / 1000).toFixed(2);
  result.consoleErrors = consoleErrors;
  result.uiAudit = uiAudit;
  await ctx.close();
  return result;
}

async function main() {
  const args = parseArgs(process.argv);
  const { server, port } = await startDevProbeServer();
  const baseUrl = `http://127.0.0.1:${port}`;
  const browser = await chromium.launch({
    executablePath: findChrome(),
    headless: true,
    args: ['--use-gl=angle', '--enable-webgl', '--ignore-gpu-blocklist', '--no-sandbox'],
  });

  try {
    let runs = [], crashed = 0;
    let next = 0;
    await Promise.all(Array.from({ length: Math.max(1, Math.min(args.jobs, args.runs)) }, async () => {
      while (next < args.runs) {
        const i = next++;
        let r;
        /* si Chrome tumba una página, esa partida cuenta como fallo (sale con error), pero las demás siguen */
        try { r = runs[i] = await runSingle(browser, baseUrl, args, i + 1); } catch (e) { crashed++; console.error(`✗ ${e.message}`); continue; }
        if (args.runs > 1 && !args.test) console.error(`· partida ${i + 1}: oleada ${r.finalWave}, ${r.outcome}, ${r.wallTimeSec} s`);
        const st = (r.anomalies || []).find((a) => a.kind === 'wave_stalled');
        if (st) console.error(`⚠ partida ${i + 1}: la oleada ${st.wave} lleva ${st.sec} s sin acabar. Jugador en (${st.player}). Hacía: ${st.doing.join(' ')}. Cada 10 s: ${st.track.join(' · ')}. Quedan: ${st.enemies.map((e) => `${e.kind} (${e.pos}) [${e.why}] cada 5 s: ${e.tr.join(' ')}`).join(', ') || 'nadie'}`);
      }
    }));
    runs = runs.filter(Boolean);
    if (crashed) process.exitCode = 1;
    if (!runs.length) return;
    if (args.test === 'golpes') {
      const v = runs.map((r) => r.hitsPerMin);
      console.log(JSON.stringify({ move: args.move, enemies: args.enemies, hitsPerMin: v, min: Math.min(...v), max: Math.max(...v), errors: runs.flatMap((r) => r.consoleErrors) }));
      return;
    }

    const avgWave = +(runs.reduce((a, r) => a + r.finalWave, 0) / runs.length).toFixed(2);
    const avgKills = +(runs.reduce((a, r) => a + r.kills, 0) / runs.length).toFixed(1);
    const avgGold = +(runs.reduce((a, r) => a + r.economy.runGold, 0) / runs.length).toFixed(1);
    const avgSimMin = +(runs.reduce((a, r) => a + r.simTimeSec / 60, 0) / runs.length).toFixed(2);
    const goldPerSimMin = avgSimMin > 0 ? +(avgGold / avgSimMin).toFixed(1) : 0;
    const clearRate = +(runs.filter(r => r.outcome === 'reached_max_waves').length / runs.length * 100).toFixed(1);

    const summary = {
      label: args.label || `${args.w1}+${args.w2} [${args.band}/${args.strategy}]`,
      branchTested: 'dev',
      config: args,
      aggregate: {
        runsCount: runs.length,
        avgFinalWave: avgWave,
        maxWaveReached: Math.max(...runs.map(r => r.finalWave)),
        minWaveReached: Math.min(...runs.map(r => r.finalWave)),
        clearMaxWavesPct: clearRate,
        avgKills,
        avgSimMinutes: avgSimMin,
        avgGold,
        goldPerSimMin,
        avgTsuno: +(runs.reduce((a, r) => a + r.economy.runRes.tsuno, 0) / runs.length).toFixed(2),
        avgRei: +(runs.reduce((a, r) => a + r.economy.runRes.rei, 0) / runs.length).toFixed(2),
        avgSakura: +(runs.reduce((a, r) => a + r.economy.runRes.sakura, 0) / runs.length).toFixed(2),
        avgChests: +(runs.reduce((a, r) => a + r.counters.chestsOpened, 0) / runs.length).toFixed(1),
        totalConsoleErrors: runs.reduce((a, r) => a + r.consoleErrors.length, 0),
        totalEngineErrs: runs.reduce((a, r) => a + (r.engineErrs?.n || 0), 0),
        totalAnomalies: runs.reduce((a, r) => a + r.anomalies.length, 0),
      },
      runs,
    };

    if (args.out) {
      fs.mkdirSync(path.dirname(path.resolve(args.out)), { recursive: true });
      fs.writeFileSync(path.resolve(args.out), JSON.stringify(summary, null, 2));
    }
    const stalled = runs.filter((r) => r.outcome === 'wave_stalled').length;
    if (args.brief) console.log(JSON.stringify({ label: summary.label, oleadas: runs.map((r) => r.finalWave), final: runs.map((r) => r.outcome), vida: runs.map((r) => `${Math.round(r.finalHp)}/${Math.round(r.hpMax)}`), minutos: runs.map((r) => +(r.simTimeSec / 60).toFixed(1)), segundosReales: runs.map((r) => Math.round(r.wallTimeSec)), colgadas: stalled, errores: summary.aggregate.totalConsoleErrors + summary.aggregate.totalEngineErrs }));
    else console.log(JSON.stringify(summary, null, 2));
    if (stalled || summary.aggregate.totalConsoleErrors || summary.aggregate.totalEngineErrs) process.exitCode = 1;
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error('[PLAYTEST-BOT FATAL]', err);
  process.exitCode = 1;
});
