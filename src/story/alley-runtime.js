/**
 * Stick Rōnin 3D (v2.0 · Hito A) — Runtime jugable «Callejón de Duelo».
 *
 * Vertical Slice de combate estilo Sekiro, acrobacia vertical, gancho híbrido
 * y capas de Game Feel Sumi-e sobre Three.js 0.172.0 + SRPhysics + SRSFX + SRStory.
 */
import { SRStory } from './index.js';

const M = SRStory.METRICS;
const DT = M.sim.dt;

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}
function lerp(a, b, t) {
  return a + (b - a) * t;
}
function angDiff(a, b) {
  let d = (b - a + Math.PI) % (Math.PI * 2);
  if (d < 0) d += Math.PI * 2;
  return d - Math.PI;
}

function buildCharacterMesh(THREE, opts = {}) {
  const g = new THREE.Group();
  const ink = new THREE.MeshLambertMaterial({ color: opts.bodyColor ?? 0x1a1817 });
  const accent = new THREE.MeshLambertMaterial({ color: opts.accentColor ?? 0xc8102e });
  const steel = new THREE.MeshLambertMaterial({ color: 0xe8e4dc });
  const flashMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

  // Torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.72, 0.24), ink);
  torso.position.y = 1.12;
  torso.castShadow = true;
  g.add(torso);

  // Cabeza
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), ink);
  head.position.y = 1.64;
  head.castShadow = true;
  g.add(head);

  // Sombrero kasa / kabuto o bufanda bermellón
  if (opts.hat) {
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.22, 8), opts.boss ? accent : ink);
    hat.position.y = 1.82;
    g.add(hat);
  }
  const sash = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.28), accent);
  sash.position.y = 0.84;
  g.add(sash);

  let scarf = null;
  if (opts.scarf) {
    scarf = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.65), accent);
    scarf.position.set(0, 1.48, -0.34);
    g.add(scarf);
  }

  // Piernas
  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.76, 0.14), ink);
  legL.position.set(-0.12, 0.38, 0);
  const legR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.76, 0.14), ink);
  legR.position.set(0.12, 0.38, 0);
  g.add(legL, legR);

  // Brazo derecho + katana (pivote en el hombro)
  const armPivot = new THREE.Group();
  armPivot.position.set(0.28, 1.38, 0);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.56, 0.12), ink);
  arm.position.y = -0.24;
  armPivot.add(arm);

  const bladeLen = opts.boss ? 1.32 : 1.08;
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.045, bladeLen), steel);
  blade.position.set(0, -0.48, bladeLen * 0.5 + 0.06);
  armPivot.add(blade);

  const glint = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), flashMat);
  glint.position.set(0, -0.48, bladeLen * 0.85);
  glint.visible = false;
  armPivot.add(glint);

  g.add(armPivot);

  return { group: g, torso, head, legL, legR, armPivot, blade, glint, scarf, sash };
}

function startDuelAlley(mount) {
  const THREE = window.THREE;
  const SRPhysics = window.SRPhysics;
  const SRSFX = window.SRSFX;
  if (!THREE || !SRPhysics) {
    throw new Error('Faltan engine/three-runtime.js o engine/physics.js');
  }

  // ---------- Escena Sumi-e 60/30/10 ----------
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xefe9df);
  scene.fog = new THREE.Fog(0xefe9df, 22, 68);

  const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 120);
  const isMobile = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
  const renderer = new THREE.WebGLRenderer({ antialias: !isMobile, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.0 : 1.25));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = !isMobile;
  mount.appendChild(renderer.domElement);

  const hemi = new THREE.HemisphereLight(0xfffaf2, 0x6b645c, 0.92);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff3e0, 0.95);
  sun.position.set(14, 24, 10);
  if (!isMobile) {
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -24;
    sun.shadow.camera.right = 24;
    sun.shadow.camera.top = 24;
    sun.shadow.camera.bottom = -24;
  }
  scene.add(sun);

  // ---------- Geometría del Callejón de Duelo (métricas bloqueadas STORY_METRICS) ----------
  const BOUND = 26;
  const GROUND = { x0: -BOUND - 2, x1: BOUND + 2, z0: -BOUND - 2, z1: BOUND + 2, y0: -5, y1: 0, st: 0, nh: 1 };
  const BOXES = [GROUND];
  const ANCHORS = [];
  const PHYS = SRPhysics.createWorld(() => BOXES, () => GROUND, () => BOUND);

  const matFloor = new THREE.MeshLambertMaterial({ color: 0xd9d1c3 });
  const matWall = new THREE.MeshLambertMaterial({ color: 0x878179 });
  const matRoof = new THREE.MeshLambertMaterial({ color: 0x252220 });
  const matStep = new THREE.MeshLambertMaterial({ color: 0x9b948a });
  const matRed = new THREE.MeshLambertMaterial({ color: 0xc8102e });
  const matEdge = new THREE.LineBasicMaterial({ color: 0x1a1817 });

  const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(BOUND * 2 + 6, BOUND * 2 + 6), matFloor);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.receiveShadow = true;
  scene.add(floorMesh);

  function addBox(x0, x1, z0, z1, y0, y1, mat, opts = {}) {
    const b = { x0, x1, z0, z1, y0, y1, st: opts.step ? 1 : 0, nh: opts.noHook ? 1 : 0 };
    BOXES.push(b);
    const w = x1 - x0;
    const h = y1 - y0;
    const d = z1 - z0;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set((x0 + x1) * 0.5, (y0 + y1) * 0.5, (z0 + z1) * 0.5);
    mesh.castShadow = !isMobile;
    mesh.receiveShadow = true;
    scene.add(mesh);
    // Borde sutil en tinta
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry), matEdge);
    mesh.add(edges);
    return b;
  }

  function addAnchor(x, y, z, nx, nz) {
    ANCHORS.push({
      id: 'anc_' + ANCHORS.length,
      x,
      y,
      z,
      ax: x + nx * 0.55,
      ay: Math.max(0, y - 1.25),
      az: z + nz * 0.55,
      n: [nx, 0, nz],
    });
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.34, 0.18), matRed);
    post.position.set(x, y + 0.17, z);
    scene.add(post);
  }

  // Callejón central de 5.2 m de ancho (>= minAlleyWidth 4.0 m) con tejados 1F (3.8 m) y torres 2F (7.4 m)
  const H1 = M.level.storyHeight1F; // 3.8 m
  const H2 = M.level.storyHeight2F; // 7.4 m

  // Edificio izquierdo 1F (tejado 4.0 m ancho >= minRoofWidth 2.6 m)
  addBox(-6.6, -2.6, -12, 6, 0, H1, matWall);
  addBox(-6.9, -2.3, -12.3, 6.3, H1 - 0.25, H1, matRoof, { noHook: true });
  addAnchor(-2.6, H1, -6.5, 1, 0);
  addAnchor(-2.6, H1, 0.5, 1, 0);
  addAnchor(-2.6, H1, 5.2, 1, 0);

  // Torre izquierda 2F (y = 7.4 m, ideal para gancho vertical + asesinato aéreo)
  addBox(-7.4, -3.4, -10.5, -5.5, H1, H2, matWall);
  addBox(-7.7, -3.1, -10.8, -5.2, H2 - 0.25, H2, matRoof, { noHook: true });
  addAnchor(-3.4, H2, -8.0, 1, 0);

  // Edificio derecho 1F (donde vigila el enemigo elevado)
  addBox(2.6, 6.8, -11, 5, 0, H1, matWall);
  addBox(2.3, 7.1, -11.3, 5.3, H1 - 0.25, H1, matRoof, { noHook: true });
  addAnchor(2.6, H1, -6.0, -1, 0);
  addAnchor(2.6, H1, 0.0, -1, 0);
  addAnchor(2.6, H1, 4.2, -1, 0);

  // Torre derecha 2F (y = 7.4 m)
  addBox(3.4, 7.4, 0.5, 4.8, H1, H2, matWall);
  addBox(3.1, 7.7, 0.2, 5.1, H2 - 0.25, H2, matRoof, { noHook: true });
  addAnchor(3.4, H2, 2.6, -1, 0);

  // Escalones pisables (<= 0.62 m) para probar step-up y acceso a pasarela lateral
  for (let i = 0; i < 4; i++) {
    const sy = (i + 1) * 0.52;
    addBox(-2.6, -1.3, -12 - (i + 1) * 1.0, -12 - i * 1.0, 0, sy, matStep, { step: true, noHook: true });
  }
  addBox(-2.6, 2.6, -17.5, -16.0, 0, 2.08, matStep, { noHook: true });
  addAnchor(0, 2.08, -16.0, 0, 1);

  // Patio del Duelista + Hito visual dominante: Torii bermellón al fondo (+Z)
  addBox(-11, -9.2, 6, 19, 0, 4.2, matWall, { noHook: true });
  addBox(9.2, 11, 6, 19, 0, 4.2, matWall, { noHook: true });
  addBox(-11, 11, 19, 20.6, 0, 4.4, matWall, { noHook: true });

  // Torii rojo guía (hito Sumi-e)
  addBox(-2.9, -2.4, 16.5, 17.0, 0, 6.2, matRed, { noHook: true });
  addBox(2.4, 2.9, 16.5, 17.0, 0, 6.2, matRed, { noHook: true });
  addBox(-3.9, 3.9, 16.4, 17.1, 5.7, 6.25, matRed, { noHook: true });
  addBox(-3.2, 3.2, 16.55, 16.95, 4.6, 4.95, matRed, { noHook: true });

  // Retícula 3D del gancho / objetivo contextual
  const reticle = new THREE.Group();
  const rRing = new THREE.Mesh(
    new THREE.RingGeometry(0.28, 0.36, 24),
    new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, depthTest: false })
  );
  const rDot = new THREE.Mesh(
    new THREE.CircleGeometry(0.11, 16),
    new THREE.MeshBasicMaterial({ color: 0xc8102e, side: THREE.DoubleSide, depthTest: false })
  );
  rRing.renderOrder = 10;
  rDot.renderOrder = 11;
  reticle.add(rRing, rDot);
  reticle.visible = false;
  scene.add(reticle);

  // Línea visual de la cuerda del gancho
  const ropeGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
  const ropeLine = new THREE.Line(ropeGeo, new THREE.LineBasicMaterial({ color: 0x1a1817 }));
  ropeLine.visible = false;
  scene.add(ropeLine);

  // Estela de pincelada Sumi-e en la katana (ribbon dinámico sin GC)
  const TRAIL_SEG = 10;
  const trailPts = [];
  const trailPos = new Float32Array(TRAIL_SEG * 2 * 3);
  const trailIdx = [];
  for (let i = 0; i < TRAIL_SEG - 1; i++) {
    const a = i * 2;
    trailIdx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  const trailGeo = new THREE.BufferGeometry();
  trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3));
  trailGeo.setIndex(trailIdx);
  const trailMat = new THREE.MeshBasicMaterial({
    color: 0x1a1817,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
  });
  const trailMesh = new THREE.Mesh(trailGeo, trailMat);
  trailMesh.frustumCulled = false;
  trailMesh.visible = false;
  scene.add(trailMesh);

  // Onda Sumi-e de impacto en suelo (remate aéreo en picado / Mikiri)
  const shockRings = [];
  const ringGeo = new THREE.RingGeometry(0.45, 0.72, 24);
  function spawnRing(x, y, z, color = 0xc8102e, maxScale = 4.2) {
    const m = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0.85, depthWrite: false })
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y + 0.06, z);
    scene.add(m);
    shockRings.push({ m, t: 0, dur: 0.34, maxScale });
  }

  // ---------- Partículas direccionales (chispas / tinta / bermellón) ----------
  const parts = [];
  const pGeo = new THREE.BoxGeometry(0.11, 0.11, 0.11);
  const pMats = {
    parry: new THREE.MeshBasicMaterial({ color: 0xffa62b }),
    block: new THREE.MeshBasicMaterial({ color: 0xffffff }),
    blood: new THREE.MeshBasicMaterial({ color: 0xc8102e }),
    ink: new THREE.MeshBasicMaterial({ color: 0x1a1817 }),
  };

  function spawnSparks(x, y, z, kind, count = 12, speed = 7) {
    const mat = pMats[kind] || pMats.block;
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(pGeo, mat);
      m.position.set(x, y, z);
      const a = Math.random() * Math.PI * 2;
      const sp = (0.4 + Math.random() * 0.9) * speed;
      scene.add(m);
      parts.push({
        m,
        vx: Math.cos(a) * sp,
        vy: 1.8 + Math.random() * speed * 0.65,
        vz: Math.sin(a) * sp,
        life: 0.22 + Math.random() * 0.25,
      });
    }
  }

  // ---------- Proyectiles (Herramienta Shinobi: Shuriken) ----------
  const shurikens = [];
  const shuGeo = new THREE.OctahedronGeometry(0.14, 0);
  const shuMat = new THREE.MeshBasicMaterial({ color: 0x1a1817 });

  // ---------- Estado del Jugador y Enemigos ----------
  const camJuice = SRStory.createCameraJuice({ shakeStrength: 1.0, reduceFlash: false });
  const inputBuf = SRStory.createInputBuffer(M.player.inputBuffer);
  const sectors = SRStory.createSectorManager([
    { id: 'callejon', bounds: { x0: -10, x1: 10, z0: -16, z1: 6 } },
    { id: 'patio_torii', bounds: { x0: -12, x1: 12, z0: 6, z1: 22 } },
  ]);

  const playerMesh = buildCharacterMesh(THREE, { bodyColor: 0x1a1817, accentColor: 0xc8102e, scarf: true });
  scene.add(playerMesh.group);

  let nowSec = 0;
  let camYaw = 0;
  let camPitch = 0.26;
  let lockTargetId = null;
  let hybridTarget = null;

  const P = {
    x: 0,
    y: 0,
    z: -10,
    vx: 0,
    vy: 0,
    vz: 0,
    r: M.player.radius,
    h: M.player.height,
    yaw: 0,
    onGround: true,
    hitN: null,
    hitBox: null,
    coyote: 0,
    floatT: 0,
    stealth: false,
    dashT: 0,
    dashCd: 0,
    shurikenAmmo: 6,
    shurikenCd: 0,
    atk: null, // { t, dur, step, hitDone, aerial, plunge }
    airHits: 0,
    plungePending: false,
    comboStep: 0,
    comboResetT: 0,
    hook: null, // { type, target, pos, t, phase }
    combat: SRStory.createCombatant({ id: 'ronin', maxHp: M.combat.playerMaxHp, maxPosture: M.combat.playerMaxPosture, deathblows: 1 }),
  };

  let enemies = [];

  function spawnEnemies() {
    for (const e of enemies) scene.remove(e.mesh.group);
    enemies = [];

    const defs = [
      {
        id: 'ashigaru',
        name: 'Soldado Ashigaru',
        x: 0,
        y: 0,
        z: -1.5,
        yaw: Math.PI,
        maxHp: 90,
        maxPosture: 80,
        seals: 1,
        boss: false,
        hat: true,
        accentColor: 0x6f685f,
        pattern: ['normal', 'normal', 'thrust'],
      },
      {
        id: 'vigia',
        name: 'Vigía de Tejado',
        x: 4.4,
        y: H1,
        z: -2.0,
        yaw: -Math.PI * 0.5,
        maxHp: 75,
        maxPosture: 65,
        seals: 1,
        boss: false,
        hat: true,
        accentColor: 0x3b3733,
        pattern: ['normal', 'thrust'],
        rooftop: true,
      },
      {
        id: 'samurai',
        name: 'Maestro Samurái (2 Fases)',
        x: 0,
        y: 0,
        z: 12.0,
        yaw: Math.PI,
        maxHp: 140,
        maxPosture: 100,
        seals: 2,
        boss: true,
        hat: true,
        accentColor: 0xc8102e,
        pattern: ['normal', 'normal', 'thrust', 'sweep'],
      },
    ];

    for (const d of defs) {
      const mesh = buildCharacterMesh(THREE, {
        bodyColor: 0x1e1b1a,
        accentColor: d.accentColor,
        hat: d.hat,
        boss: d.boss,
      });
      mesh.group.position.set(d.x, d.y, d.z);
      mesh.group.rotation.y = d.yaw;
      scene.add(mesh.group);
      enemies.push({
        id: d.id,
        name: d.name,
        x: d.x,
        y: d.y,
        z: d.z,
        vx: 0,
        vy: 0,
        vz: 0,
        r: 0.32,
        h: 1.85,
        yaw: d.yaw,
        onGround: true,
        hitN: null,
        hitBox: null,
        boss: d.boss,
        rooftop: Boolean(d.rooftop),
        alerted: false,
        pattern: d.pattern,
        patIdx: 0,
        aiCd: 0.9,
        atk: null, // { kind, t, windup, strikeT, dur, struck }
        staggerT: 0,
        combat: SRStory.createCombatant({
          id: d.id,
          maxHp: d.maxHp,
          maxPosture: d.maxPosture,
          deathblows: d.seals,
        }),
        mesh,
      });
    }
    lockTargetId = null;
  }

  function resetAlley() {
    P.x = 0;
    P.y = 0;
    P.z = -10;
    P.vx = P.vy = P.vz = 0;
    P.yaw = 0;
    camYaw = 0;
    P.stealth = false;
    P.atk = null;
    P.hook = null;
    P.dashT = 0;
    P.dashCd = 0;
    P.shurikenAmmo = 6;
    P.combat = SRStory.createCombatant({
      id: 'ronin',
      maxHp: M.combat.playerMaxHp,
      maxPosture: M.combat.playerMaxPosture,
      deathblows: 1,
    });
    spawnEnemies();
    emitBanner('CALLEJÓN DE DUELO · REINICIADO');
  }

  // ---------- Callbacks hacia HUD (historia.html) ----------
  const hudHooks = {
    onState: null,
    onStamp: null,
    onBanner: null,
    onPerilous: null,
  };

  function emitStamp(kanji, label, color = '#c8102e') {
    if (hudHooks.onStamp) hudHooks.onStamp(kanji, label, color);
  }
  function emitBanner(msg) {
    if (hudHooks.onBanner) hudHooks.onBanner(msg);
  }
  function sfx(name) {
    if (SRSFX) {
      if (!SRSFX.ready) SRSFX.init();
      SRSFX.play(name);
    }
  }

  // ---------- Acciones del Jugador ----------
  function findDeathblowTarget() {
    let best = null;
    let bd = 3.2;
    for (const e of enemies) {
      if (!e.combat.alive) continue;
      const ready = SRStory.isDeathblowReady(e.combat, nowSec) || (!e.alerted && Math.hypot(e.x - P.x, e.z - P.z) < 2.2);
      if (!ready) continue;
      const d = Math.hypot(e.x - P.x, e.y - P.y, e.z - P.z);
      if (d < bd) {
        bd = d;
        best = e;
      }
    }
    return best;
  }

  function doDeathblow(e, label = 'EJECUCIÓN') {
    P.atk = null;
    P.hook = null;
    P.x = e.x - Math.sin(e.yaw) * 0.9;
    P.y = e.y;
    P.z = e.z - Math.cos(e.yaw) * 0.9;
    P.yaw = Math.atan2(e.x - P.x, e.z - P.z);
    const res = SRStory.executeDeathblow(e.combat);
    e.atk = null;
    e.staggerT = res.killed ? 0 : 1.0;
    camJuice.trigger('deathblow');
    sfx('iai');
    sfx('boom');
    spawnSparks(e.x, e.y + 1.25, e.z, 'blood', 26, 9);
    spawnSparks(e.x, e.y + 1.1, e.z, 'ink', 14, 7);
    if (res.killed) {
      e.mesh.group.visible = false;
      if (lockTargetId === e.id) lockTargetId = null;
      emitStamp('斬', `${label} · ${e.name}`, '#c8102e');
    } else {
      emitStamp('斬', `FASE 2 · ${e.name}`, '#c8102e');
    }
  }

  function triggerAttack() {
    if (!P.combat.alive || P.hook) return;
    const dbTarget = findDeathblowTarget();
    if (dbTarget) {
      doDeathblow(dbTarget, !dbTarget.alerted ? 'SIGILO' : 'EJECUCIÓN');
      return;
    }
    if (P.atk && P.atk.t < P.atk.dur * 0.65) {
      inputBuf.push('attack', nowSec);
      return;
    }
    SRStory.releaseGuard(P.combat);
    const aerial = !P.onGround;
    P.comboStep = P.comboResetT > 0 ? (P.comboStep % 3) + 1 : 1;
    P.comboResetT = 0.72;
    const isPlunge = aerial && (P.airHits >= 2 || (P.vy < -3.5 && P.y > 1.6));
    P.atk = { t: 0, dur: isPlunge ? 0.42 : aerial ? 0.28 : 0.32, step: P.comboStep, hitDone: false, aerial, plunge: isPlunge };
    if (isPlunge) {
      P.vy = -22;
      P.plungePending = true;
      sfx('whoosh');
    } else if (aerial) {
      // Micro-suspensión aérea para combos limpios en el aire
      P.airHits++;
      P.vy = Math.max(P.vy, M.combat.airComboHangVy);
    }
    sfx('swish');
  }

  function triggerGuardDown() {
    if (!P.combat.alive) return;
    // Cancelación temprana de ataque (regla "duro pero generoso en móvil")
    if (P.atk) {
      if (SRStory.canCancelAttack(P.atk.t)) {
        P.atk = null;
      } else {
        inputBuf.push('guard', nowSec);
        return;
      }
    }
    SRStory.pressGuard(P.combat, nowSec);
  }

  function triggerGuardUp() {
    SRStory.releaseGuard(P.combat);
  }

  function triggerDodge(moveX, moveZ) {
    if (!P.combat.alive || P.dashCd > 0) return;
    if (P.atk && SRStory.canCancelAttack(P.atk.t)) {
      P.atk = null;
    }
    SRStory.pressDodge(P.combat, nowSec);
    P.dashT = M.player.dashDuration;
    P.dashCd = M.player.dashCooldown;
    const mag = Math.hypot(moveX, moveZ);
    const dir = mag > 0.15 ? Math.atan2(moveX, moveZ) : P.yaw;
    P.yaw = dir;
    P.vx = Math.sin(dir) * M.player.dashSpeed;
    P.vz = Math.cos(dir) * M.player.dashSpeed;
    sfx('dash');
  }

  function triggerJump() {
    if (!P.combat.alive) return;
    inputBuf.push('jump', nowSec, M.player.jumpBuffer);
  }

  function triggerHookOrContextual() {
    if (!P.combat.alive) return;
    const db = findDeathblowTarget();
    if (db) {
      doDeathblow(db, 'EJECUCIÓN');
      return;
    }
    if (!hybridTarget || P.hook) return;
    P.atk = null;
    SRStory.releaseGuard(P.combat);
    P.hook = {
      type: hybridTarget.type,
      target: hybridTarget.target,
      pos: hybridTarget.pos.slice(),
      t: 0,
      phase: 'throw',
    };
    P.yaw = Math.atan2(hybridTarget.pos[0] - P.x, hybridTarget.pos[2] - P.z);
    sfx('hook');
  }

  function triggerShuriken() {
    if (!P.combat.alive || P.shurikenAmmo <= 0 || P.shurikenCd > 0) return;
    P.shurikenAmmo--;
    P.shurikenCd = 0.35;
    let dx = Math.sin(P.yaw);
    let dy = 0;
    let dz = Math.cos(P.yaw);
    const lt = enemies.find((e) => e.id === lockTargetId && e.combat.alive);
    if (lt) {
      dx = lt.x - P.x;
      dy = lt.y + 1.1 - (P.y + 1.3);
      dz = lt.z - P.z;
      const d = Math.hypot(dx, dy, dz) || 1;
      dx /= d;
      dy /= d;
      dz /= d;
      P.yaw = Math.atan2(dx, dz);
    }
    const m = new THREE.Mesh(shuGeo, shuMat);
    m.position.set(P.x + dx * 0.5, P.y + 1.3, P.z + dz * 0.5);
    scene.add(m);
    shurikens.push({ m, vx: dx * 28, vy: dy * 28, vz: dz * 28, life: 0.9 });
    sfx('swish');
  }

  function toggleLockOn() {
    const alive = enemies.filter((e) => e.combat.alive).map((e) => ({ id: e.id, x: e.x, y: e.y, z: e.z, alive: true }));
    if (lockTargetId) {
      const next = SRStory.selectLockTarget(P, alive, lockTargetId, 1);
      lockTargetId = next && next.id !== lockTargetId ? next.id : null;
    } else {
      const pick = SRStory.selectLockTarget(P, alive, null, 0);
      lockTargetId = pick ? pick.id : null;
    }
  }

  // ---------- Input unificado (Táctil + Teclado) ----------
  const input = {
    joyX: 0,
    joyZ: 0,
    keys: new Set(),
    guardHeld: false,
  };

  function getWorldMoveDir() {
    let ix = input.joyX;
    let iz = input.joyZ;
    if (input.keys.has('KeyD') || input.keys.has('ArrowRight')) ix += 1;
    if (input.keys.has('KeyA') || input.keys.has('ArrowLeft')) ix -= 1;
    if (input.keys.has('KeyW') || input.keys.has('ArrowUp')) iz += 1;
    if (input.keys.has('KeyS') || input.keys.has('ArrowDown')) iz -= 1;
    const mag = Math.min(1, Math.hypot(ix, iz));
    if (mag < 0.08) return { x: 0, z: 0, m: 0 };
    ix /= Math.max(1, Math.hypot(ix, iz));
    iz /= Math.max(1, Math.hypot(ix, iz));
    // Forward según cámara
    const fx = -Math.sin(camYaw);
    const fz = -Math.cos(camYaw);
    const rx = Math.cos(camYaw);
    const rz = -Math.sin(camYaw);
    return { x: fx * iz + rx * ix, z: fz * iz + rz * ix, m: mag };
  }

  // ---------- Simulación fija 60Hz ----------
  function stepSim() {
    nowSec += DT;
    if (P.comboResetT > 0) P.comboResetT = Math.max(0, P.comboResetT - DT);
    if (P.dashCd > 0) P.dashCd = Math.max(0, P.dashCd - DT);
    if (P.shurikenCd > 0) P.shurikenCd = Math.max(0, P.shurikenCd - DT);
    SRStory.stepCombatant(P.combat, DT, nowSec);

    const md = getWorldMoveDir();

    // Consumir buffers
    if (!P.atk && inputBuf.consume('attack', nowSec)) triggerAttack();
    if (!P.atk && inputBuf.consume('guard', nowSec) && input.guardHeld) SRStory.pressGuard(P.combat, nowSec);

    // 1. Gancho híbrido
    if (P.hook) {
      const H = P.hook;
      H.t += DT;
      if (H.type === 'combat_hook' || H.type === 'air_assassinate') {
        if (!H.target || !H.target.combat.alive) {
          P.hook = null;
        } else {
          H.pos[0] = H.target.x;
          H.pos[1] = H.target.y + 1.1;
          H.pos[2] = H.target.z;
        }
      }
      if (P.hook) {
        if (H.phase === 'throw') {
          if (H.t >= M.hook.throwDuration) {
            H.phase = 'pull';
            H.t = 0;
            sfx('zip');
          }
        } else {
          const tx = H.type === 'anchor' ? H.target.x : H.pos[0];
          const ty = H.type === 'anchor' ? H.target.y + 0.15 : H.pos[1];
          const tz = H.type === 'anchor' ? H.target.z : H.pos[2];
          const dx = tx - P.x;
          const dy = ty - P.y;
          const dz = tz - P.z;
          const dist = Math.hypot(dx, dy, dz) || 1;
          const spd = H.type === 'anchor' ? M.hook.pullSpeed : M.hook.combatPullSpeed;
          const stepD = spd * DT;
          if (dist <= stepD + 0.55 || H.t > 1.2) {
            const fin = P.hook;
            if (fin.type === 'anchor' && fin.target && fin.target.n) {
              // Manteo limpio hacia el interior del tejado para no engancharse en la cornisa
              P.x = tx - fin.target.n[0] * 0.65;
              P.y = ty + 0.12;
              P.z = tz - fin.target.n[2] * 0.65;
            } else {
              P.x = tx;
              P.y = ty;
              P.z = tz;
            }
            P.vx = P.vy = P.vz = 0;
            P.hook = null;
            if (fin.type === 'air_assassinate' && fin.target.combat.alive) {
              doDeathblow(fin.target, 'ASESINATO AÉREO');
            } else if (fin.type === 'combat_hook' && fin.target.combat.alive) {
              P.vy = 2.8;
              P.airHits = 0;
              emitBanner('GANCHO OFENSIVO · COMBO AÉREO');
            } else {
              P.onGround = true;
              P.airHits = 0;
              sfx('land');
            }
          } else {
            P.x += (dx / dist) * stepD;
            P.y += (dy / dist) * stepD;
            P.z += (dz / dist) * stepD;
          }
        }
      }
    } else {
      // 2. Movimiento normal / sigilo / esquiva
      if (P.dashT > 0) {
        P.dashT -= DT;
      } else {
        const baseSpd = P.stealth ? M.player.stealthSpeed : P.combat.guarding ? M.player.runSpeed * 0.45 : M.player.runSpeed;
        const atkSlow = P.atk ? 0.35 : 1.0;
        const tgtVx = md.x * baseSpd * atkSlow;
        const tgtVz = md.z * baseSpd * atkSlow;
        const acc = P.onGround ? 14 : 6;
        P.vx = lerp(P.vx, tgtVx, Math.min(1, acc * DT));
        P.vz = lerp(P.vz, tgtVz, Math.min(1, acc * DT));
        if (md.m > 0.15 && !lockTargetId) {
          P.yaw += angDiff(P.yaw, Math.atan2(md.x, md.z)) * Math.min(1, 14 * DT);
        }
      }

      // Lock-on gira al Rōnin hacia el objetivo
      const lockE = enemies.find((e) => e.id === lockTargetId && e.combat.alive);
      if (lockE) {
        if (SRStory.shouldBreakLock(P, { x: lockE.x, z: lockE.z, alive: true })) {
          lockTargetId = null;
        } else {
          P.yaw += angDiff(P.yaw, Math.atan2(lockE.x - P.x, lockE.z - P.z)) * Math.min(1, 16 * DT);
        }
      }

      // Salto + coyote time + input buffer
      if (P.onGround) P.coyote = M.player.coyoteTime;
      else P.coyote = Math.max(0, P.coyote - DT);

      if (P.coyote > 0 && inputBuf.consume('jump', nowSec)) {
        P.vy = M.player.jumpVy;
        P.floatT = M.player.jumpFloatDuration;
        P.onGround = false;
        P.coyote = 0;
        sfx('jump');
      }

      const floating = P.floatT > 0 && !P.onGround && P.vy > -2.4 && P.vy < 2.8;
      if (floating) P.floatT -= DT;
      P.vy = Math.max(P.vy - M.sim.gravity * (floating ? M.player.jumpFloatGravScale : 1) * DT, -M.sim.maxFallSpeed);

      const wasAir = !P.onGround;
      PHYS.moveBody(P, DT);
      P.combat.onGround = P.onGround;
      if (wasAir && P.onGround) {
        P.airHits = 0;
        if (P.plungePending) {
          P.plungePending = false;
          camJuice.trigger('parry');
          sfx('boom');
          sfx('land');
          spawnRing(P.x, P.y, P.z, 0xc8102e, 4.6);
          spawnSparks(P.x, P.y + 0.2, P.z, 'ink', 16, 8);
          for (const e of enemies) {
            if (!e.combat.alive) continue;
            const d = Math.hypot(e.x - P.x, e.z - P.z);
            if (d < 3.4 && Math.abs(e.y - P.y) < 1.6) {
              e.alerted = true;
              const r = SRStory.resolveIncomingAttack(e.combat, P.combat, { kind: 'normal', hpDamage: 26, postureDamage: 42 }, nowSec);
              e.staggerT = Math.max(e.staggerT, 0.55);
              if (r.postureBroken) emitStamp('崩', 'POSTURA ROTA · ⚔', '#c8102e');
            }
          }
          emitStamp('落', 'REMATE EN PICADO', '#c8102e');
        } else {
          sfx('land');
        }
      }
    }

    // 3. Resolución de ataque del jugador (impulso físico hacia el golpe)
    if (P.atk) {
      P.atk.t += DT;
      if (P.atk.t > 0.06 && P.atk.t < 0.18) {
        P.vx += Math.sin(P.yaw) * 18 * DT;
        P.vz += Math.cos(P.yaw) * 18 * DT;
      }
      if (!P.atk.hitDone && P.atk.t >= 0.14) {
        P.atk.hitDone = true;
        for (const e of enemies) {
          if (!e.combat.alive) continue;
          const dx = e.x - P.x;
          const dz = e.z - P.z;
          const dy = Math.abs(e.y - P.y);
          const d = Math.hypot(dx, dz);
          if (d > 2.5 || dy > 1.8) continue;
          const dot = (dx * Math.sin(P.yaw) + dz * Math.cos(P.yaw)) / (d || 1);
          if (dot < 0.15 && d > 0.9) continue;

          e.alerted = true;
          // Enemigos atentos que no están atacando/aturdidos pueden bloquear (como Sekiro)
          const canBlock = !e.atk && e.staggerT <= 0 && !SRStory.isDeathblowReady(e.combat, nowSec) && Math.random() < (e.boss ? 0.65 : 0.45);
          e.combat.guarding = canBlock;
          const res = SRStory.resolveIncomingAttack(
            e.combat,
            P.combat,
            { kind: 'normal', hpDamage: P.atk.step === 3 ? 28 : 18, postureDamage: P.atk.step === 3 ? 34 : 22 },
            nowSec
          );
          e.combat.guarding = false;
          // Empuje físico real
          e.vx += (dx / (d || 1)) * (res.outcome === 'hit' ? 5.5 : 2.6);
          e.vz += (dz / (d || 1)) * (res.outcome === 'hit' ? 5.5 : 2.6);

          if (res.outcome === 'block') {
            camJuice.trigger('block');
            sfx('block');
            spawnSparks(e.x, e.y + 1.25, e.z, 'block', 10, 6);
          } else {
            camJuice.trigger('hit');
            sfx('slice');
            spawnSparks(e.x, e.y + 1.2, e.z, 'blood', 14, 7);
            e.staggerT = Math.max(e.staggerT, 0.25);
          }
          if (res.postureBroken) {
            camJuice.trigger('parry');
            sfx('parry');
            emitStamp('崩', 'POSTURA ROTA · PULSA ⚔', '#c8102e');
          }
          if (!e.combat.alive) {
            e.mesh.group.visible = false;
            emitStamp('斬', `${e.name} DERROTADO`, '#c8102e');
          }
        }
      }
      if (P.atk.t >= P.atk.dur) P.atk = null;
    }

    // 4. Shurikens
    for (let i = shurikens.length - 1; i >= 0; i--) {
      const sh = shurikens[i];
      sh.life -= DT;
      sh.m.position.x += sh.vx * DT;
      sh.m.position.y += sh.vy * DT;
      sh.m.position.z += sh.vz * DT;
      sh.m.rotation.y += 22 * DT;
      let remove = sh.life <= 0 || PHYS.pointBox(sh.m.position.x, sh.m.position.y, sh.m.position.z);
      if (!remove) {
        for (const e of enemies) {
          if (!e.combat.alive) continue;
          const d = Math.hypot(e.x - sh.m.position.x, e.z - sh.m.position.z);
          if (d < 0.7 && Math.abs(e.y + 1.1 - sh.m.position.y) < 1.1) {
            e.alerted = true;
            SRStory.resolveIncomingAttack(e.combat, P.combat, { kind: 'normal', hpDamage: 12, postureDamage: 18 }, nowSec);
            sfx('block');
            spawnSparks(e.x, e.y + 1.2, e.z, 'block', 7, 5);
            if (e.atk && e.atk.t < e.atk.windup * 0.6 && e.atk.kind === 'normal') {
              e.atk = null;
              e.staggerT = 0.45;
            }
            remove = true;
            break;
          }
        }
      }
      if (remove) {
        scene.remove(sh.m);
        shurikens.splice(i, 1);
      }
    }

    // 5. IA de Enemigos (lectura clara blanco / kanji rojo 危)
    let activePerilous = null;
    for (const e of enemies) {
      if (!e.combat.alive) continue;
      SRStory.stepCombatant(e.combat, DT, nowSec);
      if (e.staggerT > 0) e.staggerT = Math.max(0, e.staggerT - DT);

      const dx = P.x - e.x;
      const dz = P.z - e.z;
      const dy = P.y - e.y;
      const dist = Math.hypot(dx, dz);

      // Detección con sigilo (agachado o en altura tarda más en alertar)
      const detectR = P.stealth ? 4.2 : 9.5;
      if (!e.alerted && dist < detectR && Math.abs(dy) < 2.2) {
        e.alerted = true;
      }

      if (e.alerted && e.staggerT <= 0 && !SRStory.isDeathblowReady(e.combat, nowSec)) {
        e.yaw += angDiff(e.yaw, Math.atan2(dx, dz)) * Math.min(1, 9 * DT);
        if (e.atk) {
          e.atk.t += DT;
          if (e.atk.kind !== 'normal' && e.atk.t < e.atk.strikeT) {
            activePerilous = {
              x: e.x,
              y: e.y + 2.35,
              z: e.z,
              kind: e.atk.kind,
            };
          }
          if (!e.atk.struck && e.atk.t >= e.atk.strikeT) {
            e.atk.struck = true;
            // Impulso del ataque enemigo
            e.vx += Math.sin(e.yaw) * 4.5;
            e.vz += Math.cos(e.yaw) * 4.5;
            if (dist < (e.atk.kind === 'thrust' ? 3.2 : 2.5) && Math.abs(dy) < 1.6) {
              const res = SRStory.resolveIncomingAttack(
                P.combat,
                e.combat,
                {
                  kind: e.atk.kind,
                  hpDamage: e.boss ? 24 : 16,
                  postureDamage: e.boss ? 34 : 24,
                },
                nowSec
              );
              if (res.outcome === 'perfect_parry') {
                camJuice.trigger('parry');
                sfx('parry');
                spawnSparks((P.x + e.x) * 0.5, P.y + 1.25, (P.z + e.z) * 0.5, 'parry', 20, 9);
                emitStamp('弾', 'PARRY PERFECTO', '#d98218');
                if (res.attackerBroken) emitStamp('崩', 'POSTURA ROTA · ⚔', '#c8102e');
              } else if (res.outcome === 'mikiri_counter') {
                camJuice.trigger('parry');
                sfx('parry');
                sfx('boom');
                spawnSparks(e.x, e.y + 0.8, e.z, 'parry', 24, 10);
                e.staggerT = 0.8;
                emitStamp('見切', 'MIKIRI COUNTER', '#c8102e');
              } else if (res.outcome === 'sweep_evaded') {
                emitStamp('跳', 'BARRIDO SALTADO', '#246a49');
              } else if (res.outcome === 'block') {
                camJuice.trigger('block');
                sfx('block');
                spawnSparks(P.x, P.y + 1.25, P.z, 'block', 10, 5);
              } else if (res.outcome === 'guard_break') {
                camJuice.trigger('hit');
                sfx('boom');
                emitStamp('破', 'GUARDIA ROTA', '#c8102e');
              } else if (res.outcome === 'hit') {
                camJuice.trigger('hit');
                sfx('hurt');
                spawnSparks(P.x, P.y + 1.15, P.z, 'blood', 14, 7);
                if (!P.combat.alive) emitStamp('死', 'HAS CAÍDO · PULSA R', '#c8102e');
              }
            }
          }
          if (e.atk.t >= e.atk.dur) {
            e.atk = null;
            e.aiCd = e.boss && e.combat.seals === 1 ? 0.55 : 0.95;
          }
        } else {
          e.aiCd -= DT;
          // Acercarse si está en el mismo plano
          if (!e.rooftop && dist > 2.0 && Math.abs(dy) < 2.2) {
            e.vx = lerp(e.vx, (dx / dist) * (e.boss ? 4.4 : 3.4), 7 * DT);
            e.vz = lerp(e.vz, (dz / dist) * (e.boss ? 4.4 : 3.4), 7 * DT);
          } else {
            e.vx *= 0.82;
            e.vz *= 0.82;
          }
          if (e.aiCd <= 0 && dist < 3.1 && Math.abs(dy) < 1.8) {
            const kind = e.pattern[e.patIdx % e.pattern.length];
            e.patIdx++;
            const isPerilous = kind !== 'normal';
            const windup = isPerilous ? M.combat.perilousTelegraph : 0.44;
            e.atk = { kind, t: 0, windup, strikeT: windup, dur: windup + 0.34, struck: false };
            if (isPerilous) {
              sfx('ready');
              sfx('blunt');
            }
          }
        }
      } else {
        e.vx *= 0.82;
        e.vz *= 0.82;
      }

      e.vy = Math.max(e.vy - M.sim.gravity * DT, -M.sim.maxFallSpeed);
      PHYS.moveBody(e, DT);
      if (e.rooftop && e.y < H1 - 0.5) e.rooftop = false;
    }

    if (hudHooks.onPerilous) hudHooks.onPerilous(activePerilous, camera);

    // 6. Objetivo contextual Gancho Híbrido / Asesinato aéreo
    const enemyTargets = enemies.map((e) => ({
      id: e.id,
      x: e.x,
      y: e.y,
      z: e.z,
      alive: e.combat.alive,
      alerted: e.alerted,
      deathblowReady: SRStory.isDeathblowReady(e.combat, nowSec),
      flying: e.rooftop,
      ref: e,
    }));
    const rawTarget = SRStory.findHybridTarget(P, ANCHORS, enemyTargets, (a, b) => PHYS.losClear(a, b));
    if (rawTarget && rawTarget.target && rawTarget.target.ref) {
      rawTarget.target = rawTarget.target.ref;
    }
    hybridTarget = rawTarget;

    // 7. Sectores activos (telemetría Fase 0 / Hito B)
    sectors.update(P.x, P.z);
  }

  // ---------- Render y Animación visual ----------
  function updateVisuals(realDt, juice) {
    // Jugador
    playerMesh.group.position.set(P.x, P.y, P.z);
    playerMesh.group.rotation.y = P.yaw;
    playerMesh.torso.scale.y = P.stealth ? 0.72 : 1.0;
    const spd = Math.hypot(P.vx, P.vz);
    const runSwing = P.onGround && spd > 0.6 ? Math.sin(nowSec * 12) * 0.55 : 0;
    playerMesh.legL.rotation.x = runSwing;
    playerMesh.legR.rotation.x = -runSwing;
    if (playerMesh.scarf) {
      playerMesh.scarf.rotation.x = -0.15 - Math.min(0.6, spd * 0.08) + Math.sin(nowSec * 14) * 0.12;
    }
    if (P.atk) {
      const k = P.atk.t / P.atk.dur;
      playerMesh.armPivot.rotation.x = -1.6 + k * 3.0;
      playerMesh.armPivot.rotation.y = (P.atk.step % 2 ? 1 : -1) * (0.8 - k * 1.6);
      playerMesh.glint.visible = k < 0.35;
    } else if (P.combat.guarding) {
      playerMesh.armPivot.rotation.x = -1.25;
      playerMesh.armPivot.rotation.y = -0.65;
      playerMesh.glint.visible = SRStory.isParryActive(P.combat, nowSec);
    } else {
      playerMesh.armPivot.rotation.x = -0.25 + runSwing * 0.3;
      playerMesh.armPivot.rotation.y = 0;
      playerMesh.glint.visible = false;
    }

    // Enemigos
    for (const e of enemies) {
      if (!e.combat.alive) continue;
      e.mesh.group.position.set(e.x, e.y, e.z);
      e.mesh.group.rotation.y = e.yaw;
      const dbReady = SRStory.isDeathblowReady(e.combat, nowSec);
      if (e.atk) {
        const w = e.atk.t / e.atk.strikeT;
        if (w < 1) {
          // Anticipación exagerada + brillo blanco si parreable
          e.mesh.armPivot.rotation.x = -2.2 * Math.min(1, w);
          e.mesh.glint.visible = e.atk.kind === 'normal' && w > 0.35;
        } else {
          e.mesh.armPivot.rotation.x = 0.85;
          e.mesh.glint.visible = false;
        }
      } else if (dbReady || e.staggerT > 0) {
        e.mesh.armPivot.rotation.x = 0.45;
        e.mesh.torso.rotation.x = dbReady ? 0.32 : 0.15;
        e.mesh.glint.visible = false;
      } else {
        e.mesh.armPivot.rotation.x = -0.45;
        e.mesh.torso.rotation.x = 0;
        e.mesh.glint.visible = false;
      }
    }

    // Retícula gancho y cuerda
    if (hybridTarget && !P.hook) {
      reticle.visible = true;
      reticle.position.set(hybridTarget.pos[0], hybridTarget.pos[1], hybridTarget.pos[2]);
      reticle.lookAt(camera.position);
      const s = 1 + Math.sin(nowSec * 9) * 0.12;
      reticle.scale.set(s, s, s);
    } else {
      reticle.visible = false;
    }

    if (P.hook) {
      ropeLine.visible = true;
      const pos = ropeLine.geometry.attributes.position;
      pos.setXYZ(0, P.x, P.y + 1.35, P.z);
      pos.setXYZ(1, P.hook.pos[0], P.hook.pos[1], P.hook.pos[2]);
      pos.needsUpdate = true;
    } else {
      ropeLine.visible = false;
    }

    // Estela de pincelada Sumi-e en la katana
    if (P.atk) {
      playerMesh.group.updateMatrixWorld(true);
      const baseW = new THREE.Vector3(0, -0.48, 0.14).applyMatrix4(playerMesh.armPivot.matrixWorld);
      const tipW = new THREE.Vector3(0, -0.48, 1.18).applyMatrix4(playerMesh.armPivot.matrixWorld);
      trailPts.unshift([baseW, tipW]);
      if (trailPts.length > TRAIL_SEG) trailPts.pop();
      trailMat.color.setHex(P.atk.step === 3 || P.atk.aerial || P.atk.plunge ? 0xc8102e : 0x1a1817);
      if (trailPts.length >= 2) {
        for (let i = 0; i < TRAIL_SEG; i++) {
          const pair = trailPts[Math.min(i, trailPts.length - 1)];
          const o = i * 6;
          trailPos[o] = pair[0].x;
          trailPos[o + 1] = pair[0].y;
          trailPos[o + 2] = pair[0].z;
          trailPos[o + 3] = pair[1].x;
          trailPos[o + 4] = pair[1].y;
          trailPos[o + 5] = pair[1].z;
        }
        trailGeo.attributes.position.needsUpdate = true;
        trailMesh.visible = true;
      }
    } else if (trailPts.length > 0) {
      trailPts.length = 0;
      trailMesh.visible = false;
    }

    // Ondas de impacto en suelo
    for (let i = shockRings.length - 1; i >= 0; i--) {
      const r = shockRings[i];
      r.t += realDt;
      const k = Math.min(1, r.t / r.dur);
      const s = 0.6 + k * r.maxScale;
      r.m.scale.set(s, s, 1);
      r.m.material.opacity = (1 - k) * 0.85;
      if (r.t >= r.dur) {
        scene.remove(r.m);
        r.m.material.dispose();
        shockRings.splice(i, 1);
      }
    }

    // Partículas
    for (let i = parts.length - 1; i >= 0; i--) {
      const pt = parts[i];
      pt.life -= realDt;
      pt.vy -= 18 * realDt;
      pt.m.position.x += pt.vx * realDt;
      pt.m.position.y += pt.vy * realDt;
      pt.m.position.z += pt.vz * realDt;
      if (pt.life <= 0 || pt.m.position.y < 0) {
        scene.remove(pt.m);
        parts.splice(i, 1);
      }
    }

    // Cámara seguimiento + Lock-on + Trauma en tiempo real
    const lockE = enemies.find((e) => e.id === lockTargetId && e.combat.alive);
    if (lockE) {
      const wantYaw = Math.atan2(P.x - lockE.x, P.z - lockE.z);
      camYaw += angDiff(camYaw, wantYaw) * Math.min(1, 6 * realDt);
    }
    const camDist = 6.2;
    const lookX = lockE ? lerp(P.x, lockE.x, 0.35) : P.x;
    const lookY = P.y + 1.45;
    const lookZ = lockE ? lerp(P.z, lockE.z, 0.35) : P.z;

    let cx = P.x + Math.sin(camYaw) * Math.cos(camPitch) * camDist;
    let cy = P.y + 1.6 + Math.sin(camPitch) * camDist;
    let cz = P.z + Math.cos(camYaw) * Math.cos(camPitch) * camDist;
    // Evitar cámara bajo el suelo
    cy = Math.max(0.9, cy);
    camera.position.set(cx + juice.offsetX, cy + juice.offsetY, cz);
    camera.lookAt(lookX, lookY, lookZ);
    camera.rotation.z += juice.roll;
  }

  // ---------- Bucle principal ----------
  let lastT = performance.now();
  let acc = 0;
  let fpsAcc = 0;
  let fpsN = 0;
  let fpsVal = 60;
  let running = true;

  function frame(now) {
    if (!running) return;
    requestAnimationFrame(frame);
    const realDt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000));
    lastT = now;

    fpsAcc += realDt;
    fpsN++;
    if (fpsN >= 25) {
      fpsVal = Math.round(fpsN / fpsAcc);
      fpsAcc = 0;
      fpsN = 0;
    }

    const juice = camJuice.step(realDt);
    if (SRSFX && SRSFX.ready && typeof SRSFX.setVolume === 'function') {
      SRSFX.setVolume(juice.audioDuckGain);
    }
    acc += juice.simDt;
    let steps = 0;
    while (acc >= DT && steps < 3) {
      stepSim();
      acc -= DT;
      steps++;
    }
    if (steps >= 3) acc = 0;

    updateVisuals(realDt, juice);
    renderer.render(scene, camera);

    if (hudHooks.onState) {
      const focusEnemy =
        enemies.find((e) => e.id === lockTargetId && e.combat.alive) ||
        enemies.find((e) => e.combat.alive && Math.hypot(e.x - P.x, e.z - P.z) < 12) ||
        null;
      const dbTarget = findDeathblowTarget();
      hudHooks.onState({
        fps: fpsVal,
        hp: P.combat.hp,
        maxHp: P.combat.maxHp,
        posture: P.combat.posture,
        maxPosture: P.combat.maxPosture,
        stealth: P.stealth,
        shurikenAmmo: P.shurikenAmmo,
        locked: Boolean(lockTargetId),
        negativeFlash: juice.negativeFlash,
        contextual: dbTarget
          ? { type: 'deathblow', label: '斬 EJECUTAR' }
          : hybridTarget
            ? {
                type: hybridTarget.type,
                label:
                  hybridTarget.type === 'air_assassinate'
                    ? '🦅 ASESINAR'
                    : hybridTarget.type === 'combat_hook'
                      ? '⛓ LANZARSE'
                      : '⛓ GANCHO',
              }
            : null,
        enemy: focusEnemy
          ? {
              name: focusEnemy.name,
              hp: focusEnemy.combat.hp,
              maxHp: focusEnemy.combat.maxHp,
              posture: focusEnemy.combat.posture,
              maxPosture: focusEnemy.combat.maxPosture,
              seals: focusEnemy.combat.seals,
              maxSeals: focusEnemy.combat.maxSeals,
              deathblowReady: SRStory.isDeathblowReady(focusEnemy.combat, nowSec),
            }
          : null,
        aliveCount: enemies.filter((e) => e.combat.alive).length,
      });
    }
  }

  // Teclado PC
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    input.keys.add(e.code);
    if (e.code === 'Space') triggerJump();
    else if (e.code === 'KeyJ') triggerAttack();
    else if (e.code === 'KeyK') {
      input.guardHeld = true;
      triggerGuardDown();
    } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
      const md = getWorldMoveDir();
      triggerDodge(md.x, md.z);
    } else if (e.code === 'KeyE' || e.code === 'KeyF') triggerHookOrContextual();
    else if (e.code === 'KeyQ' || e.code === 'KeyX') triggerShuriken();
    else if (e.code === 'Tab') {
      e.preventDefault();
      toggleLockOn();
    } else if (e.code === 'KeyC') {
      P.stealth = !P.stealth;
    } else if (e.code === 'KeyR') resetAlley();
  });

  window.addEventListener('keyup', (e) => {
    input.keys.delete(e.code);
    if (e.code === 'KeyK') {
      input.guardHeld = false;
      triggerGuardUp();
    }
  });

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  spawnEnemies();
  requestAnimationFrame(frame);

  return {
    setHooks(h) {
      Object.assign(hudHooks, h);
    },
    setJoy(x, z) {
      input.joyX = x;
      input.joyZ = z;
    },
    rotateCam(dx, dy) {
      camYaw -= dx * 0.006;
      camPitch = clamp(camPitch + dy * 0.004, -0.1, 0.95);
    },
    attack: triggerAttack,
    guardDown() {
      input.guardHeld = true;
      triggerGuardDown();
    },
    guardUp() {
      input.guardHeld = false;
      triggerGuardUp();
    },
    dodge() {
      const md = getWorldMoveDir();
      triggerDodge(md.x, md.z);
    },
    jump: triggerJump,
    contextual: triggerHookOrContextual,
    shuriken: triggerShuriken,
    lockOn: toggleLockOn,
    toggleStealth() {
      P.stealth = !P.stealth;
    },
    reset: resetAlley,
    setAccessibility(opts) {
      camJuice.setAccessibility(opts);
    },
    destroy() {
      running = false;
    },
  };
}

if (typeof window !== 'undefined') {
  window.SRStoryAlley = { start: startDuelAlley };
}

export { startDuelAlley };
