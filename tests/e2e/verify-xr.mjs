/**
 * Mesa AR 卓: prueba sin gafas con IWER (el runtime de la extensión Immersive Web Emulator de Meta)
 * y @iwer/sem (sala sintética con planos y hit-test). Emula unas Meta Quest 3 dentro de Chrome:
 *  1. el botón 🥽 aparece (isSessionSupported('immersive-ar')),
 *  2. entra en immersive-ar, coloca el tablero con el gatillo sobre una superficie,
 *  3. navega el menú con los mandos (panel en la mesa) y empieza una partida,
 *  4. mueve al rōnin con el stick izquierdo relativo a la cabeza, ataca y sale de AR,
 *  5. al salir, todo vuelve como estaba (fondo, niebla, bucle normal) y 0 errores.
 * Uso: npm run test:xr   (necesita `iwer` y `@iwer/sem` en node_modules, o IWER_DIR=carpeta con ellos)
 */
import { chromium } from 'playwright-core';
import { findChrome } from './chrome.mjs';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '../..');
const shotsDir = path.join(__dirname, 'shots');
fs.mkdirSync(shotsDir, { recursive: true });
const NM = process.env.IWER_DIR ? path.join(process.env.IWER_DIR, 'node_modules') : path.join(rootDir, 'node_modules');
const iwerJs = fs.readFileSync(path.join(NM, 'iwer/build/iwer.min.js'), 'utf8');
const semJs = fs.readFileSync(path.join(NM, '@iwer/sem/build/iwer-sem.min.js'), 'utf8');
const room = fs.readFileSync(path.join(NM, '@iwer/sem/captures/living_room.json'), 'utf8');

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.json': 'application/json', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  let rel = decodeURIComponent((req.url || '/').split('?')[0]);
  if (rel === '/') rel = '/index.html';
  const f = path.join(rootDir, rel);
  if (!f.startsWith(rootDir) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) {
    res.writeHead(404);
    return res.end();
  }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' });
  if (rel !== '/index.html') return fs.createReadStream(f).pipe(res);
  const s = fs.readFileSync(f, 'utf8'), i = s.lastIndexOf('requestAnimationFrame(frame)'); // ventana al código del juego, como en las demás pruebas
  res.end(s.slice(0, i) + 'window.__e=x=>eval(x);' + s.slice(i));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;

const errors = [];
const fail = (m) => {
  errors.push(m);
  console.log('[XR] ✗', m);
};
const ok = (m) => console.log('[XR] ✓', m);

const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--ignore-gpu-blocklist', '--enable-gpu'] });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', (e) => fail('pageerror: ' + e.message));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/Sentry|favicon|peerjs|net::ERR|Failed to load resource|script\.google/i.test(m.text())) fail('console: ' + m.text().slice(0, 200));
  });
  await page.addInitScript({ content: iwerJs + '\n' + semJs + '\n' + `
    localStorage.setItem('stickronin_name','XR');localStorage.setItem('stickronin_fjtip','1');
    const d=new IWER.XRDevice(IWER.metaQuest3);d.installRuntime({forceInstall:true});d.ipd=0.063;window.__xrd=d;
    try{d.installSEM(IWER_SEM.SyntheticEnvironmentModule);const sem=d.sem;sem.loadEnvironment(${room});window.__sem=sem}catch(e){window.__semErr=String(e)}
  ` });
  await page.goto(base + '/index.html?ar=1', { waitUntil: 'load' });
  await page.waitForFunction(() => window.XRS && document.getElementById('bAR'), null, { timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(800);
  const pre = await page.evaluate(() => ({ sup: XRS.supported, btn: !!document.getElementById('bAR'), sem: !window.__semErr, semErr: window.__semErr || '', bg: !!document.querySelector('canvas') }));
  pre.btn ? ok('botón 🥽 Mesa AR en el menú (soportado: ' + pre.sup + ')') : fail('no aparece el botón 🥽: ' + JSON.stringify(pre));
  if (!pre.sem) console.log('[XR] (sin sala sintética: ' + pre.semErr + ')');

  // cabeza a 1,6 m mirando al frente y un poco abajo; mando derecho apuntando al suelo delante
  const pose = () =>
    page.evaluate(() => {
      const d = window.__xrd;
      d.position.set(0, 1.6, 0);
      d.quaternion.set(-0.2588, 0, 0, 0.9659); // −30° de cabeceo
      const R = d.controllers.right,
        L = d.controllers.left;
      R.position.set(0.2, 1.2, -0.3);
      R.quaternion.set(-0.3827, 0, 0, 0.9239); // −45°
      L.position.set(-0.2, 1.2, -0.3);
    });
  await pose();
  await page.click('#bAR');
  await page.waitForFunction(() => XRS.on, null, { timeout: 15000 }).catch(() => {});
  let st = await page.evaluate(() => ({ on: XRS.on, placing: XRS.placing, bg: XRS.dbg().bg, q: XRS.dbg().quality, loop: XRS.dbg().present, err: XRS.err }));
  st.on && st.placing && st.bg === null ? ok('sesión immersive-ar abierta, colocando el tablero, fondo transparente') : fail('no entró en AR: ' + JSON.stringify(st));

  /* espera fotogramas XR de verdad (en un PC sin GPU van muy lentos) */
  const frames = async (n) => {
    const f0 = await page.evaluate(() => XRS.frames || 0);
    await page.waitForFunction((t) => (XRS.frames || 0) >= t || !XRS.on, f0 + n, { timeout: 60000 }).catch(() => {});
  };
  const press = async (hand, id, n = 3) => {
    await page.evaluate(([h, i]) => window.__xrd.controllers[h].updateButtonValue(i, 1), [hand, id]);
    await frames(n);
    await page.evaluate(([h, i]) => window.__xrd.controllers[h].updateButtonValue(i, 0), [hand, id]);
    await frames(3);
  };
  /* apuntar el láser del mando derecho al centro de la tarjeta i (desde la mano, a ~0,4 m) */
  const aim = (i, hand = 'right') =>
    page.evaluate(
      ([i, hand]) => {
        const m = XRS.menuPoint(i);
        if (!m) return false;
        const c = window.__xrd.controllers[hand];
        const o = [m.p[0] + m.n[0] * 0.38 + (hand === 'right' ? 0.12 : -0.12), m.p[1] - 0.12, m.p[2] + m.n[2] * 0.38];
        let d = [m.p[0] - o[0], m.p[1] - o[1], m.p[2] - o[2]];
        const l = Math.hypot(...d);
        d = d.map((v) => v / l);
        // cuaternión que lleva (0,0,−1) a d
        const a = [0, 0, -1],
          cx = [a[1] * d[2] - a[2] * d[1], a[2] * d[0] - a[0] * d[2], a[0] * d[1] - a[1] * d[0]],
          w = 1 + (a[0] * d[0] + a[1] * d[1] + a[2] * d[2]),
          n = Math.hypot(cx[0], cx[1], cx[2], w);
        c.position.set(o[0], o[1], o[2]);
        c.quaternion.set(cx[0] / n, cx[1] / n, cx[2] / n, w / n);
        return true;
      },
      [i, hand]
    );
  const aimMenu = aim;
  /* 1. sala: el emulador trae la habitación con planos; sin ellos se pediría el escaneo */
  await page.waitForFunction(() => XRS.stage === 'aim', null, { timeout: 30000 }).catch(() => {});
  st = await page.evaluate(() => ({ stage: XRS.stage, room: XRS.room, tables: XRS.tables, planes: window.__planes || 0 }));
  st.stage === 'aim' ? ok('sala: ' + st.room + ' → elegir zona') : fail('no se pasó de la sala: ' + JSON.stringify(st));

  /* 2. zona: apuntar a la mesa más cercana (si la sala tiene) y arrastrar un rectángulo */
  const aimAt = (p) =>
    page.evaluate((p) => {
      const c = window.__xrd.controllers.right, o = c.position;
      let d = [p[0] - o.x, p[1] - o.y, p[2] - o.z];
      const l = Math.hypot(...d);
      d = d.map((v) => v / l);
      const q = [d[1], -d[0], 0, 1 - d[2]], n = Math.hypot(...q); // (0,0,−1) → d
      c.quaternion.set(q[0] / n, q[1] / n, q[2] / n, q[3] / n);
    }, p);
  await frames(6);
  const draw = async (p, q) => {
    await aimAt(p);
    await frames(4);
    await page.evaluate(() => window.__xrd.controllers.right.updateButtonValue('trigger', 1));
    await frames(3);
    await aimAt(q);
    await frames(5);
    await page.screenshot({ path: path.join(shotsDir, 'xr-01b-zona.png') });
    await page.evaluate(() => window.__xrd.controllers.right.updateButtonValue('trigger', 0));
    await frames(4);
  };
  await press('right', 'trigger');
  (await page.evaluate(() => XRS.stage)) === 'aim' ? ok('un toque no elige nada: la zona hay que dibujarla') : fail('un toque eligió la zona');
  {
    // sobre una mesa detectada, «toda la mesa» está a un botón
    const T0 = await page.evaluate(() => XRS.tableList()[0] || null);
    if (T0) {
      const c = T0.poly.reduce((a, v) => [a[0] + v[0] / T0.poly.length, a[1] + v[1] / T0.poly.length], [0, 0]);
      await draw([c[0] - 0.2, T0.y, c[1] - 0.2], [c[0] + 0.2, T0.y, c[1] + 0.2]);
      const w0 = await page.evaluate(() => ({ s: XRS.stage, m: XRS.dbg().menu, z: XRS.rig.getObjectByName('XR_ZONE').children[0].scale.toArray() }));
      await aim(1);
      await frames(5);
      await press('right', 'trigger');
      await frames(4);
      const z = await page.evaluate(() => XRS.rig.getObjectByName('XR_ZONE').children[0].scale.toArray());
      w0.s === 'confirm' && z[0] * z[2] > w0.z[0] * w0.z[2] * 1.5 ? ok('mesa detectada: «usar toda la mesa» la amplía a ' + (z[0] * 100).toFixed(0) + '×' + (z[2] * 100).toFixed(0) + ' cm') : fail('toda la mesa: ' + JSON.stringify({ w0, z }));
      await aim(1);
      await frames(5);
      await press('right', 'trigger');
      await frames(4);
      (await page.evaluate(() => XRS.stage)) === 'aim' ? ok('«elegir otra vez» vuelve a dibujar') : fail('elegir otra vez no vuelve');
      await pose();
      await frames(6);
    }
  }
  const zone0 = await page.evaluate(() => { const z = XRS.rig.getObjectByName('XR_ZONE'); return { vis: z.visible, p: z.position.toArray(), yaw: z.rotation.y, tables: XRS.tables }; });
  zone0.vis ? ok('la zona se ve sobre la superficie (mesas detectadas: ' + zone0.tables + ')') : fail('no se ve la zona');
  await page.screenshot({ path: path.join(shotsDir, 'xr-01-colocar.png') });
  {
    const [x, y, z] = zone0.p, at = (a, b) => { const c = Math.cos(zone0.yaw), n = Math.sin(zone0.yaw); return [x + c * a + n * b, y, z - n * a + c * b]; };
    await draw(at(-0.4, -0.3), at(0.5, 0.45));
  }
  st = await page.evaluate(() => ({ stage: XRS.stage, m: XRS.dbg().menu }));
  st.stage === 'confirm' ? ok('arrastrar con el gatillo dibuja la zona y pide confirmar') : fail('no se confirmó la zona: ' + JSON.stringify(st));
  // altura: un toque sube 5 cm, mantener sigue subiendo, y el stick derecho también
  const H0 = await page.evaluate(() => ({ surf: XRS.surf, to: XRS.liftTo, up: XRS.acts.indexOf('up'), dn: XRS.acts.indexOf('down') }));
  await aimMenu(H0.up);
  await frames(5);
  await press('right', 'trigger', 2);
  const H1 = await page.evaluate(() => XRS.liftTo);
  await page.evaluate(() => window.__xrd.controllers.right.updateButtonValue('trigger', 1));
  await page.waitForFunction((v) => XRS.liftTo > v + 0.14, H1, { timeout: 30000 }).catch(() => {});
  await page.evaluate(() => window.__xrd.controllers.right.updateButtonValue('trigger', 0));
  await frames(20);
  const H2 = await page.evaluate(() => ({ to: XRS.liftTo, l: XRS.lift, y: XRS.rig.getObjectByName('XR_ZONE').position.y - XRS.surf }));
  Math.abs(H1 - H0.to - 0.05) < 1e-6 && H2.to > H1 + 0.14 && Math.abs(H2.y - H2.to) < 0.02 ? ok('altura: un toque +5 cm, manteniendo sube hasta +' + Math.round(H2.to * 100) + ' cm y la zona flota ahí') : fail('altura al confirmar: ' + JSON.stringify({ H0, H1, H2 }));
  await page.evaluate(() => window.__xrd.controllers.right.updateAxes('thumbstick', 0, 1));
  await frames(6);
  await page.evaluate(() => window.__xrd.controllers.right.updateAxes('thumbstick', 0, 0));
  const H3 = await page.evaluate(() => XRS.liftTo);
  H3 < H2.to ? ok('stick derecho abajo: el mapa baja') : fail('el stick no cambia la altura: ' + H3);
  await frames(30);
  await aimMenu(0);
  await frames(5);
  await page.screenshot({ path: path.join(shotsDir, 'xr-01c-confirmar.png') });
  await press('right', 'trigger');
  await frames(4);
  st = await page.evaluate(() => ({ placing: XRS.placing, pos: XRS.board.pos, zone: XRS.zone, clip: XRS.dbg().clip, menu: XRS.rig.getObjectByName('XR_MENU').visible }));
  !st.placing && st.clip === 10 && Math.abs(st.zone.w - 0.9) < 0.12 && Math.abs(st.zone.d - 0.75) < 0.12 ? ok('el mapa ocupa la zona elegida: ' + (st.zone.w * 100).toFixed(0) + '×' + (st.zone.d * 100).toFixed(0) + ' cm') : fail('no se colocó: ' + JSON.stringify(st));
  {
    const q = await page.evaluate(() => ({ d: XRS.board.pos[1] - XRS.cfg.baseDepth * XRS.board.scale - XRS.surf, to: XRS.liftTo }));
    Math.abs(q.d - q.to) < 0.02 && q.to > 0.05 ? ok('el mapa se monta a esa altura: ' + Math.round(q.d * 100) + ' cm sobre la superficie') : fail('altura del mapa: ' + JSON.stringify(q));
  }
  st.menu ? ok('menú 3D visible delante de ti, al alcance de la mano') : fail('no se ve el menú 3D en AR');
  if (process.env.XR_DEBUG) console.log('[menu]', JSON.stringify(await page.evaluate(() => XRS.dbgMenu())));
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(shotsDir, 'xr-02-tablero-menu.png') });

  /* puño derecho en línea recta contra la carta i, a v m/s de verdad, de 30 cm delante a `to` metros */
  const punch = (i, v, to = -0.12) =>
    page.evaluate(
      ([i, v, to]) =>
        new Promise((done) => {
          const m = XRS.menuPoint(i),
            c = window.__xrd.controllers.right;
          if (!m) return done(null);
          XRS.lastPunch = null;
          const t0 = performance.now();
          const at = (k) => c.position.set(m.p[0] + m.n[0] * k, m.p[1] + m.n[1] * k, m.p[2] + m.n[2] * k);
          at(0.3);
          const step = () => {
            const t = (performance.now() - t0) / 1000 - 0.45; // quieto un momento, como una guardia
            const k = 0.3 - Math.max(0, t) * v;
            at(Math.max(k, to));
            if (k > to) setTimeout(step, 4);
            else setTimeout(() => { const r = { hit: XRS.lastPunch, fx: XRS.punchFx() }; at(0.3); setTimeout(() => done(r), 250); }, 150);
          };
          step();
        }),
      [i, v, to]
    );
  const menu = () => page.evaluate(() => { const x = XRS.dbg(); return { state: x.state, nav: x.nav || '', kgo: x.kgo, items: x.menu ? x.menu.items : [], sel: x.menu ? x.menu.sel : -1, hov: XRS.menuHover() }; });

  /* stick: abajo = el de justo debajo en el dibujo */
  {
    let m = await menu();
    const lay0 = await page.evaluate(() => XRS.menuLay().rects.map((r) => r && [r.x + r.w / 2, r.y + r.h / 2]));
    await page.evaluate(() => window.__xrd.controllers.left.updateAxes('thumbstick', 0, 1));
    await frames(4);
    await page.evaluate(() => window.__xrd.controllers.left.updateAxes('thumbstick', 0, 0));
    await frames(4);
    const m2 = await menu();
    const a0 = lay0[m.sel], a1 = lay0[m2.sel];
    m2.sel !== m.sel && a1 && a0 && a1[1] < a0[1] && Math.abs(a1[0] - a0[0]) < 0.06 ? ok('stick abajo: un hueco hacia abajo en el panel (' + m.sel + ' → ' + m2.sel + ')') : fail('stick abajo no baja un hueco: ' + JSON.stringify({ s0: m.sel, s1: m2.sel, a0, a1 }));
  }

  /* láser: apuntar y gatillo. Cartas: tocarlas con la mano. Hasta empezar a jugar */
  let seen = '', usedLaserCard = 0, usedLaser = 0, usedPunch = 0, hovOk = false;
  const bad = /^(Ajustes|Árbol|Ranking|Tu nombre|Info|Cambiar|Salir|🥽|Dojo|Multi|Asedio|Mesa)/i;
  for (let i = 0; i < 40; i++) {
    const d = await menu();
    if (d.state === 'play') break;
    if (await page.evaluate((n) => (XRS.menuLay() ? XRS.menuLay().rects.length : -1) !== n, d.items.length)) { await frames(4); continue; }
    if (d.kgo && !seen.includes(d.kgo)) seen += d.kgo + ' ';
    let t = d.items.findIndex((x) => x.kind === 'card');
    if (t >= 0) {
      if (!usedPunch) {
        const arc = await page.evaluate(() => {
          const L = XRS.menuLay(), h = window.__xrd.position;
          return { arc: !!L.arc, d: L.rects.map((r, i) => (r && r.arc ? XRS.menuPoint(i).p : null)).filter(Boolean).map((p) => [Math.hypot(p[0] - h.x, p[2] - h.z), Math.atan2(p[0] - h.x, -(p[2] - h.z))]) };
        });
        arc.arc && arc.d.length === 3 && arc.d.every((x) => Math.abs(x[0] - 0.52) < 0.03) ? ok('3 cartas a tu alrededor, a 52 cm: ' + arc.d.map((x) => (x[1] * 57.3).toFixed(0) + '°').join(', ')) : fail('cartas en arco: ' + JSON.stringify(arc));
        // captura: las cartas con el láser encima de la del medio
        await page.evaluate(() => { const h = window.__xrd; h.quaternion.set(-0.1, 0, 0, 0.995); });
        await aim(t + 1);
        await page.waitForTimeout(700);
        await frames(10);
        (await page.evaluate(() => XRS.menuHover())) === t + 1 ? ok('el láser también apunta a las cartas') : fail('el láser no resalta la carta del arco');
        await page.screenshot({ path: path.join(shotsDir, 'xr-02b-cartas.png') });
        const slow = await punch(t + 1, 0.25, 0.03);
        !slow.hit ? ok('rozar una carta despacio no la elige') : fail('un roce eligió: ' + JSON.stringify(slow));
        // puño cerrado (gatillo apretado) y golpe: elige la golpeada, no la apuntada
        await page.evaluate(() => window.__xrd.controllers.right.updateButtonValue('trigger', 1));
        // captura en pleno vuelo: se espera al golpe mientras el puño va en camino
        const pr = punch(t + 2, 2.5);
        await page.waitForFunction(() => XRS.punchFx() > 5, null, { timeout: 5000, polling: 'raf' }).catch(() => {});
        await page.screenshot({ path: path.join(shotsDir, 'xr-02c-golpe.png') });
        const r = await pr;
        r.hit && r.hit.how === 'punch' && r.hit.i === t + 2 && r.fx > 5 ? ok('puñetazo a la carta de la derecha: elegida a ' + r.hit.v + ' m/s, salta en pedazos') : fail('puñetazo: ' + JSON.stringify(r));
        
        await page.evaluate(() => window.__xrd.controllers.right.updateButtonValue('trigger', 0));
        await page.evaluate(() => { const h = window.__xrd; h.quaternion.set(-0.2588, 0, 0, 0.9659); });
        usedPunch++;
      } else if (!usedLaserCard) {
        await aim(t);
        await page.waitForTimeout(500);
        await frames(4);
        await press('right', 'trigger', 3);
        usedLaserCard++;
      } else { await punch(t, 2.5); usedPunch++; }
      await frames(8);
      continue;
    }
    t = d.items.findIndex((x) => x.kind === 'btn' && /ENTRAR|COMBATE|EMPEZAR|CONTINUAR|JUGAR|Seguir|LUCHAR/i.test(x.label || ''));
    if (t < 0) t = d.items.findIndex((x) => x.kind === 'btn' && x.primary && !bad.test(x.label || ''));
    if (t < 0) { await press('right', 'a-button'); await frames(6); continue; }
    await aim(t);
    await frames(4);
    if (!usedLaser) {
      await page.evaluate(() => { const h = window.__xrd; h.quaternion.set(-0.13, 0, 0, 0.991); });
      await frames(8);
      await page.screenshot({ path: path.join(shotsDir, 'xr-02a-armeria.png') });
      await page.evaluate(() => { const h = window.__xrd; h.quaternion.set(-0.2588, 0, 0, 0.9659); });
      await aim(t);
      await frames(4);
    }
    const h = await page.evaluate(() => XRS.menuHover());
    if (h === t) hovOk = true;
    await press('right', 'trigger', 3);
    usedLaser++;
    await frames(8);
  }
  hovOk ? ok('el láser resalta la tarjeta a la que apunta') : fail('el láser no resalta nada');
  usedLaser ? ok('botones pulsados con láser + gatillo: ' + usedLaser) : fail('no se usó el láser');
  usedPunch ? ok('cartas golpeadas: ' + usedPunch) : fail('no salió ninguna carta');
  console.log('[XR] menús recorridos: ' + seen.trim());
  if (process.env.XR_DEBUG) console.log('[dbg]', JSON.stringify(await page.evaluate(() => { const d = XRS.dbg(); delete d.bg; return d; })).slice(0, 1500));
  st = await page.evaluate(() => ({ state: XRS.dbg().state, on: XRS.on, vpad: !!XRS.vpad }));
  st.state === 'play' ? ok('partida empezada desde el menú 3D (láser y toque)') : fail('no se llegó a jugar con el mando XR: ' + JSON.stringify(st));

  // mover: el stick izquierdo hacia delante = hacia donde mira la cabeza
  const p0 = await page.evaluate(() => [...XRS.dbg().P, XRS.camYaw]);
  await page.evaluate(() => window.__xrd.controllers.left.updateAxes('thumbstick', 0, -1));
  await page.waitForTimeout(900); // por tiempo, no por fotogramas
  await frames(4);
  await page.evaluate(() => window.__xrd.controllers.left.updateAxes('thumbstick', 0, 0));
  const p1 = await page.evaluate(() => XRS.dbg().P);
  const mv = [p1[0] - p0[0], p1[1] - p0[1]];
  const ang = Math.atan2(mv[0], mv[1]);
  const dAng = Math.abs(Math.atan2(Math.sin(ang - p0[2]), Math.cos(ang - p0[2])));
  Math.hypot(...mv) > 1 && dAng < 0.6
    ? ok(`el rōnin anda ${Math.hypot(...mv).toFixed(1)} m hacia donde miras (desvío ${(dAng * 57.3).toFixed(0)}°)`)
    : fail('movimiento con el stick XR: ' + JSON.stringify({ mv, camYaw: p0[2], dAng }));

  /* andar alrededor: desde los 4 lados, stick adelante = alejarse de ti, y el marcador se pone en tu borde */
  {
    const res = [];
    for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      await page.evaluate((a) => {
        const b = XRS.board.pos, d = window.__xrd, x = -0.9;
        d.position.set(b[0] + Math.sin(a) * 0.8, b[1] + 0.75, b[2] + Math.cos(a) * 0.8);
        d.quaternion.set(Math.cos(a / 2) * Math.sin(x / 2), Math.sin(a / 2) * Math.cos(x / 2), -Math.sin(a / 2) * Math.sin(x / 2), Math.cos(a / 2) * Math.cos(x / 2));
      }, a);
      await frames(40);
      const r = await page.evaluate(() => XRS.walkDir([0, -1]));
      const want = [-Math.sin(a), -Math.cos(a)];
      const hud = await page.evaluate(() => { const b = XRS.board.pos, h = XRS.hudPos(); return [h[0] - b[0], h[2] - b[2]]; });
      const hl = Math.hypot(...hud);
      res.push(r[0] * want[0] + r[1] * want[1] > 0.98 && (hud[0] * want[0] + hud[1] * want[1]) / hl > 0.95); // marcador enfrente
    }
    res.every(Boolean) ? ok('jugable desde los 4 lados de la mesa: adelante es siempre hacia donde miras y el marcador te sigue') : fail('lados: ' + res.join());
    await pose();
    await frames(10);
  }

  /* mejora en la partida: arma del suelo (sin parar el juego) y banco de forja (piedra frotada, martillo, láser y stick) */
  {
    const run = () => page.evaluate(() => XRS.dbgRun());
    const items = () => page.evaluate(() => (XRS.menuLay() ? XRS.drawn().map((d) => ({ ...d })) : []));
    /* mando derecho con la punta en el punto i del panel, a `n` metros por delante y `x` metros a la derecha, mirando al panel */
    const hand = (i, n, x = 0) =>
      page.evaluate(([i, n, x]) => {
        const m = XRS.menuPoint(i), c = window.__xrd.controllers.right; if (!m) return; const d = m.n.map((v) => -v), l = Math.hypot(m.n[0], m.n[2]);
        const r = [m.n[2] / l, 0, -m.n[0] / l], q = [d[1], -d[0], 0, 1 - d[2]], k = Math.hypot(...q);
        c.quaternion.set(q[0] / k, q[1] / k, q[2] / k, q[3] / k);
        c.position.set(...m.p.map((v, a) => v + m.n[a] * (n + 0.012) + r[a] * x));
      }, [i, n, x]);
    const trig = (v) => page.evaluate((v) => window.__xrd.controllers.right.updateButtonValue('trigger', v), v);
    const look = async () => {
      await frames(25);
      await page.evaluate(() => { const i = XRS.drawn().findIndex((d) => d.kind === 'blade' || d.kind === 'info' || d.kind === 'ware' || d.kind === 'chest'), m = XRS.menuPoint(i), d = window.__xrd, h = d.position; if (!m) return; /* un golpe puede cerrar la tarjeta: el bucle deja otra arma */ const v = [m.p[0] - h.x, m.p[1] - 0.05 - h.y, m.p[2] - h.z], y = Math.atan2(-v[0], -v[2]), x = Math.atan2(v[1], Math.hypot(v[0], v[2])); d.quaternion.set(Math.cos(y / 2) * Math.sin(x / 2), Math.sin(y / 2) * Math.cos(x / 2), -Math.sin(y / 2) * Math.sin(x / 2), Math.cos(y / 2) * Math.cos(x / 2)); });
      await frames(6);
    };

    // la partida sigue viva mientras se prueban los menús: que los zombis no lo maten ni lo empujen a mitad
    await page.evaluate(() => window.__e('P.inv=1e9'));

    // 1. arma a tus pies
    const r0 = await run(), other = ['maza', 'kama', 'tekko'].find((t) => !r0.wpn.some((w) => w && w.t === t));
    let tk, L, eq, live;
    /* el juego sigue vivo: si un golpe lo aparta más de 1,6 m del arma, la tarjeta se cierra (y está bien): se deja otra a sus pies (r0-4) */
    for (let q = 0; q < 6; q++) {
      const at = await page.evaluate((t) => { XRS.dbgForge({ floor: t }); return XRS.dbg().P; }, other);
      await page.waitForFunction(() => XRS.menuLay() && XRS.menuLay().live, null, { timeout: 8000 }).catch(() => {});
      await look();
      tk = await page.evaluate(() => XRS.dbg().tick);
      await frames(8);
      L = await items(); eq = L.findIndex((d) => /Coger/.test(d.label || ''));
      live = await page.evaluate(() => ({ tick: XRS.dbg().tick, st: XRS.dbg().state, P: XRS.dbg().P, live: !!(XRS.menuLay() && XRS.menuLay().live) }));
      live.dist = +Math.hypot(live.P[0] - at[0], live.P[1] - at[1]).toFixed(2);
      if (live.live || live.dist < 1.5) break; /* sin empujón no se repite: sería un fallo de verdad */
    }
    await page.screenshot({ path: path.join(shotsDir, 'xr-08a-arma-suelo.png') });
    if (eq < 0 || !live.live) fail('la tarjeta del arma del suelo no sale en AR: ' + JSON.stringify({ L, live, near: (await run()).near }));
    else {
      live.st === 'play' && live.tick > tk ? ok('arma a tus pies: sale su tarjeta y la partida sigue') : fail('la tarjeta del suelo para la partida');
      await hand(eq, 0.1); await frames(4); await trig(1); await frames(3); await trig(0); await frames(3);
      (await run()).wpn[r0.w].t === r0.wpn[r0.w].t ? ok('con esa tarjeta el gatillo sigue siendo atacar, no elige') : fail('el gatillo eligió el arma del suelo');
      /* atacar lo hace avanzar: si se alejó del arma, la tarjeta se ha cerrado (y está bien); se deja otra a sus pies */
      for (let q = 0; q < 5 && !(await page.evaluate(() => !!(XRS.menuLay() && XRS.menuLay().live))); q++) {
        await page.evaluate((t) => XRS.dbgForge({ floor: t }), other);
        await page.waitForFunction(() => XRS.menuLay() && XRS.menuLay().live, null, { timeout: 8000 }).catch(() => {});
        await look(); L = await items(); eq = L.findIndex((d) => /Coger/.test(d.label || ''));
      }
      await hand(eq, 0.02); await frames(3); await hand(eq, -0.01); await frames(4); await hand(eq, 0.12); await frames(6);
      const r1 = await run();
      r1.wpn[r1.w].t === other ? ok('tocar «Coger» cambia el arma (' + r0.wpn[r0.w].t + ' → ' + other + ')') : fail('tocar no cambió el arma: ' + JSON.stringify(r1.wpn));
    }

    // 2. forja
    await pose();
    await page.evaluate(() => XRS.dbgForge({ stones: { arenisca: 12, toishi: 2, extrana: 1, kami: 0 }, steel: 3 }));
    await page.waitForFunction(() => XRS.menuLay() && XRS.menuLay().bench, null, { timeout: 8000 }).catch(() => {});
    await look();
    let I = await items();
    const at = (f) => I.findIndex(f), B = at((d) => d.kind === 'blade'), A = at((d) => d.key === 'arenisca'), S = at((d) => d.kind === 'steel');
    if (B < 0 || A < 0 || S < 0) fail('no sale el banco de forja: ' + JSON.stringify(I));
    else {
      ok('banco de forja delante de ti: ' + I.map((d) => d.kind).join(' · '));
      await hand(B, 0.5, 0.35); await frames(20);
      await page.screenshot({ path: path.join(shotsDir, 'xr-08b-forja.png') });
      // piedra apagada (0 kami): no se coge
      await hand(at((d) => d.key === 'kami'), 0.02); await frames(3); await trig(1); await frames(3);
      (await page.evaluate(() => XRS.forgeHeld())) === null ? ok('una piedra que no tienes no se coge') : fail('cogió una piedra sin tener');
      await trig(0); await frames(3);
      // rozar una piedra con la mano no la usa ni la elige
      const q0 = await run();
      await hand(A, 0.04); await frames(3); await hand(A, -0.01); await frames(3); await hand(A, 0.02); await frames(3);
      (await run()).sel === null ? ok('rozar una piedra no la elige') : fail('un roce eligió la piedra');
      // coger con el gatillo y frotar hasta que se gaste UNA
      await trig(1); await frames(3);
      const h = await page.evaluate(() => XRS.forgeHeld());
      h && h.key === 'arenisca' && h.mode === 'hand' ? ok('piedra en la mano con el gatillo') : fail('no se coge la piedra: ' + JSON.stringify(h));
      let shot = false;
      for (let i = 0; i < 24; i++) {
        await hand(B, 0.01, -0.12 + 0.07 * (i % 2 ? 1 : -1)); await frames(2);
        const k = await page.evaluate(() => (XRS.forgeHeld() || {}).rub);
        if (!shot && k > 0.4) { shot = true; await page.screenshot({ path: path.join(shotsDir, 'xr-08c-frotar.png') }); }
        if (await page.evaluate(() => !!XRS.lastForge)) break;
      }
      await frames(6);
      await page.screenshot({ path: path.join(shotsDir, 'xr-08d-sello.png') });
      for (let i = 0; i < 10; i++) { await hand(B, 0.01, -0.12 + 0.07 * (i % 2 ? 1 : -1)); await frames(2); }
      const q1 = await run();
      const f = await page.evaluate(() => XRS.lastForge);
      f && f.how === 'hand' && q0.stones.arenisca - q1.stones.arenisca <= 1 ? ok('frotar afila una vez (areniscas ' + q0.stones.arenisca + ' → ' + q1.stones.arenisca + ', filo ' + q0.wpn[q0.fw].afi + ' → ' + q1.wpn[q1.fw].afi + '); seguir frotando no gasta más') : fail('frotar: ' + JSON.stringify({ f, q0, q1 }));
      await trig(0); await frames(3);
      (await page.evaluate(() => XRS.forgeHeld())) === null && (await run()).stones.arenisca === q1.stones.arenisca ? ok('soltarla después no gasta otra') : fail('soltar gastó otra piedra');
      // martillo: dos golpes, dos aceros
      await hand(S, 0.02); await frames(3); await trig(1); await frames(3);
      const sw = async () => { for (const z of [0.25, 0.2, 0.14, 0.09]) { await hand(B, z, -0.1); await frames(1); } await frames(2); };
      await page.evaluate(() => { XRS.lastForge = null; });
      await sw(); await page.screenshot({ path: path.join(shotsDir, 'xr-08e-martillo.png') }); await sw();
      await hand(B, 0.3); await frames(2); await trig(0); await frames(3);
      const q2 = await run(), up = (w) => w.rar + w.fp;
      q1.steel - q2.steel === 2 && up(q2.wpn[q2.fw]) > up(q1.wpn[q1.fw]) ? ok('martillo: cada golpe gasta 1 acero y sube la rareza (' + up(q1.wpn[q1.fw]).toFixed(2) + ' → ' + up(q2.wpn[q2.fw]).toFixed(2) + ')') : fail('martillo: ' + JSON.stringify({ q1, q2 }));
      // láser: gatillo sobre la piedra, arrastrar y soltar encima de la hoja
      await page.evaluate(() => { XRS.lastForge = null; });
      await aim(A); await frames(4); await trig(1); await frames(4); await aim(B); await frames(4); await trig(0); await frames(5);
      const f3 = await page.evaluate(() => XRS.lastForge);
      f3 && f3.how === 'laser' && f3.key === 'arenisca' ? ok('con el láser: coger la piedra, llevarla a la hoja y soltar también afila') : fail('láser en la forja: ' + JSON.stringify(f3));
      // toque corto con el láser: elige; otro en la hoja: afila
      await aim(A); await frames(4); await press('right', 'trigger', 2); await frames(4);
      const sel = (await run()).sel;
      await aim(B); await frames(4); const a0 = await page.evaluate(() => XRS.dbg().tick); void a0; await press('right', 'trigger', 2); await frames(5);
      const lp = await page.evaluate(() => XRS.lastPress);
      sel === 'arenisca' && lp.i === B ? ok('o toque corto en la piedra y otro en la hoja') : fail('toque corto: ' + JSON.stringify({ sel, lp }));
      // juntar, con el dedo o la punta del mando
      I = await items();
      const q4 = await run(), M = at((d) => d.kind === 'merge');
      await hand(M, 0.05); await frames(3); await hand(M, -0.01); await frames(3); await hand(M, 0.1); await page.waitForTimeout(700); await frames(5);
      const q5 = await run();
      M >= 0 && q4.stones.arenisca - q5.stones.arenisca === 4 && q5.stones.toishi === q4.stones.toishi + 1 ? ok('juntar 4 areniscas tocando el botón da 1 tradicional') : fail('juntar: ' + JSON.stringify({ M, q4: q4.stones, q5: q5.stones }));
      // cambiar de arma y seguir
      I = await items();
      const tb = at((d) => d.kind === 'tab' && !d.sel);
      if (tb >= 0) { await hand(tb, 0.05); await frames(3); await hand(tb, -0.01); await frames(3); await hand(tb, 0.1); await frames(4); (await run()).fw !== q5.fw ? ok('tocar la otra arma la pone en el banco') : fail('la pestaña del arma no cambia'); }
      I = await items();
      const go = at((d) => d.kind === 'btn');
      await hand(go, 0.05); await frames(3); await hand(go, -0.01); await frames(3); await hand(go, 0.2); await page.waitForTimeout(400); await frames(6);
      const e = await page.evaluate(() => ({ st: XRS.dbg().state, bench: !!(XRS.menuLay() && XRS.menuLay().bench), kgo: XRS.dbg().kgo }));
      !e.bench ? ok('«Seguir» sale de la forja (' + (e.kgo || e.st) + ')') : fail('no sale de la forja: ' + JSON.stringify(e));
    }
    // 3. tienda: coger y echar al hatillo, láser, y lo que no puedes pagar
    const sees = async () => { await look(); await frames(10); };
    await page.evaluate(() => XRS.dbgShop(120));
    await page.waitForFunction(() => XRS.menuLay() && XRS.menuLay().shop, null, { timeout: 8000 }).catch(() => {});
    await sees();
    I = await items();
    const wares = I.map((d, i) => (d.kind === 'ware' && !d.off ? i : -1)).filter((i) => i >= 0), bag = at((d) => d.kind === 'bag');
    if (!wares.length || bag < 0) fail('no sale la tienda en 3D: ' + JSON.stringify(I));
    else {
      ok('tienda: ' + I.map((d) => (d.kind === 'ware' ? d.ico + d.c : d.kind)).join(' · '));
      await hand(wares[0], 0.5, 0.35); await frames(10);
      await page.screenshot({ path: path.join(shotsDir, 'xr-09a-tienda.png') });
      const t0 = (await run()).tama;
      await hand(wares[0], 0.04); await frames(3); await hand(wares[0], -0.01); await frames(3); await hand(wares[0], 0.02); await frames(3);
      (await run()).tama === t0 ? ok('rozar un objeto no lo compra') : fail('un roce compró');
      await trig(1); await frames(3); await hand(wares[0], 0.25); await frames(4); await trig(0); await frames(4);
      (await run()).tama === t0 ? ok('soltarlo fuera del hatillo no lo compra') : fail('compró fuera del hatillo');
      await hand(wares[0], 0.02); await frames(3); await trig(1); await frames(3); await hand(bag, 0.04); await frames(4);
      await page.screenshot({ path: path.join(shotsDir, 'xr-09b-hatillo.png') });
      await trig(0); await frames(12);
      const t1 = (await run()).tama;
      t1 === t0 - I[wares[0]].c ? ok('echarlo al hatillo lo compra (' + t0 + ' → ' + t1 + ' 魂)') : fail('hatillo: ' + t0 + ' → ' + t1 + ' precio ' + I[wares[0]].c);
      await hand(wares[0], 0.5, 0.35);
      I = await items();
      const w2 = at((d) => d.kind === 'ware' && !d.off);
      if (w2 >= 0) { await aim(w2); await frames(4); await press('right', 'trigger', 2); await frames(30); const t2 = (await run()).tama; t2 === t1 - I[w2].c ? ok('con el láser, un toque también compra') : fail('láser en la tienda: ' + t1 + ' → ' + t2); }
      await page.evaluate(() => XRS.dbgShop(0)); await frames(14);
      I = await items();
      I.filter((d) => d.kind === 'ware').every((d) => d.off) ? ok('sin tama, todo sale apagado pero a la vista') : fail('sin tama se puede comprar');
      const go = at((d) => d.kind === 'btn');
      await hand(go, 0.05); await frames(3); await hand(go, -0.01); await frames(3); await hand(go, 0.2); await page.waitForTimeout(400); await frames(6);
      (await page.evaluate(() => !!(XRS.menuLay() && XRS.menuLay().shop))) ? fail('no sale de la tienda') : ok('«Seguir» sale de la tienda');
    }
    // 4. cofre: levantar la tapa con la mano, y con el láser
    for (const how of ['mano', 'láser']) {
      await page.evaluate((g) => XRS.dbgShop(0, g), how === 'mano' ? 1 : 0);
      await page.waitForFunction(() => XRS.menuLay() && XRS.menuLay().chest, null, { timeout: 8000 }).catch(() => {});
      await sees();
      I = await items();
      const c = at((d) => d.kind === 'chest');
      if (c < 0 || I[c].open) { fail('no sale el cofre cerrado: ' + JSON.stringify(I)); break; }
      if (how === 'mano') {
        await hand(c, 0.5, 0.35); await frames(6);
        await page.screenshot({ path: path.join(shotsDir, 'xr-10a-cofre.png') });
        await hand(c, 0.02); await frames(3); await trig(1); await frames(3);
        const up = (dy) => page.evaluate((dy) => { const p = window.__xrd.controllers.right.position; p.set(p.x, p.y + dy, p.z); }, dy);
        await up(0.05); await frames(4);
        const half = await page.evaluate(() => XRS.chest());
        half.lift > 0.3 && half.lift < 1 ? ok('la tapa sigue a tu mano') : fail('tapa: ' + JSON.stringify(half));
        await up(0.07); await frames(4); await trig(0);
      } else { await aim(c); await frames(4); await press('right', 'trigger', 2); }
      await page.waitForTimeout(1600); await frames(10);
      I = await items();
      const n = I.filter((d) => d.kind === 'loot').length;
      n >= 1 && I[at((d) => d.kind === 'chest')].open ? ok('cofre abierto con ' + how + ': ' + I.filter((d) => d.kind === 'loot').map((d) => d.ico + ' ' + d.name).join(' · ')) : fail('el cofre no se abre con ' + how + ': ' + JSON.stringify(I));
      if (how === 'mano') { await hand(at((d) => d.kind === 'btn'), 0.5, 0.35); await frames(6); await page.screenshot({ path: path.join(shotsDir, 'xr-10b-tesoro.png') }); }
      const go = at((d) => d.kind === 'btn');
      await aim(go); await frames(4); await press('right', 'trigger', 2); await page.waitForTimeout(300); await frames(6);
      const st = await page.evaluate(() => XRS.dbg().state);
      st === 'play' ? ok('«Seguir» vuelve a la partida') : fail('el cofre no se cierra: ' + st);
    }
    await pose();
    await frames(10);
    // menús con dibujos: cada uno sale, cabe y casi todo lleva dibujo
    for (const k of ['pause', 'set', 'arm', 'tree', 'log', 'info', 'pause']) {
      await page.evaluate((k) => { const s = document.getElementById('keys'); s.style.display = 'none'; XRS.dbgMenu(k); }, k);
      await page.waitForTimeout(800); await pose(); await frames(12);
      const m = await page.evaluate(() => { const L = XRS.menuLay(), D = XRS.drawn(); return L && { n: D.length, pic: D.filter((d) => d.svg || d.ico || d.type || d.tog != null || d.on != null).length, H: L.H }; });
      m && m.n && m.H < (k === 'tree' ? 1 : 0.7) && m.pic / m.n > 0.7 ? ok('menú ' + k + ': ' + m.pic + ' de ' + m.n + ' con dibujo') : fail('menú ' + k + ': ' + JSON.stringify(m));
      if (k === 'tree') {
        // el árbol entero: 62 habilidades; con el láser se elige una de otra rama y se sube
        await page.evaluate(() => XRS.dbgTree(5000)); await frames(12);
        const D = await items(), nn = D.filter((d) => d && d.kind === 'node').length, t = D.findIndex((d) => d && d.ico === '体');
        await aim(t); await frames(4); await press('right', 'trigger', 2); await page.waitForTimeout(300); await frames(12);
        const s1 = await page.evaluate(() => XRS.dbgTree()), by = (await items()).findIndex((d) => d && d.kind === 'price');
        await page.screenshot({ path: path.join(shotsDir, 'xr-14-arbol.png') });
        await aim(by); await frames(4); await press('right', 'trigger', 2); await page.waitForTimeout(300); await frames(12);
        const s2 = await page.evaluate(() => XRS.dbgTree());
        nn === 62 && s1.sel === 'hp' && s1.tab === 1 && (s2.t.hp | 0) === (s1.t.hp | 0) + 1 && s2.gold < s1.gold ? ok('el árbol entero: 62 dibujos, eliges una de otra rama y la subes con el láser') : fail('árbol: ' + JSON.stringify({ nn, t, by, s1, s2 }));
      }
      await page.evaluate(() => { const h = window.__xrd; h.quaternion.set(-0.13, 0, 0, 0.991); }); await frames(4);
      await page.screenshot({ path: path.join(shotsDir, 'xr-13-' + k + '.png') });
    }
    await page.evaluate(() => XRS.dbgMenu('play')); await frames(8);
    // 5. al llegar al límite del mapa, lo jugable se ve entero
    await page.evaluate(() => { XRS.hold(false); XRS.dbgAt(0, 36.5); });
    await page.waitForTimeout(1500); await frames(30);
    const E = await page.evaluate(() => ({ c: XRS.board.center, h: XRS.half, P: XRS.dbg().P, hook: XRS.dbgHook() }));
    const over = E.c[2] + E.h[1] - 39, need = 0.15 * 2 * Math.min(...E.h);
    Math.abs(over - need) < 0.6 && E.c[2] + E.h[1] - E.P[1] > need ? ok('en el límite, el borde deshecho cae ' + over.toFixed(1) + ' m fuera del mapa y el rōnin queda dentro') : fail('límite del mapa: ' + JSON.stringify({ E, over, need }));
    const lean = () => page.evaluate(() => { const d = window.__xrd, b = XRS.board.pos; d.position.set(b[0], b[1] + 0.5, b[2] + 0.6); d.quaternion.set(-0.3, 0, 0, 0.954); });
    await lean(); await frames(60);
    await page.screenshot({ path: path.join(shotsDir, 'xr-11-limite.png') });
    // marca del gancho: te mira y mide lo mismo con cualquier zoom
    let hk = null;
    for (const [x, z] of [[0, 8], [8, 0], [-8, 6], [0, -10], [12, 12], [-14, -6], [4, 20]]) {
      await page.evaluate(([x, z]) => XRS.dbgAt(x, z), [x, z]); await page.waitForTimeout(350); await lean(); await frames(6);
      hk = await page.evaluate(() => { const h = XRS.dbgHook(); if (!h.on) return null; const [x, y, z, w] = h.q, f = [2 * (x * z + w * y), 2 * (y * z - w * x), 1 - 2 * (x * x + y * y)], c = XRS.headG(), v = h.p.map((a, i) => c[i] - a), l = Math.hypot(...v); return { cm: h.s * 0.76 * XRS.board.scale * 100, dot: f.reduce((a, b, i) => a + (b * v[i]) / l, 0) }; });
      if (hk) break;
    }
    if (!hk) console.log('[XR] – marca del gancho: no salió ninguna en la prueba');
    else {
      hk.dot > 0.99 && hk.cm > 0.8 && hk.cm < 4.2 ? ok('marca del gancho: te mira y mide ' + hk.cm.toFixed(1) + ' cm') : fail('marca del gancho: ' + JSON.stringify(hk));
      await page.screenshot({ path: path.join(shotsDir, 'xr-12-gancho.png') });
    }
    await pose();
    await frames(10);
  }

  /* giro continuo con el stick derecho: avanza en cada fotograma, la zona de la mesa no se mueve y no hace zoom */
  {
    await page.evaluate(() => XRS.dbgAt(0, 8));
    await frames(5);
    const R0 = await page.evaluate(() => ({ y: XRS.board.yaw, z: { ...XRS.zone }, s: XRS.board.scale }));
    await page.evaluate(() => window.__xrd.controllers.right.updateAxes('thumbstick', 0.9, 0.1));
    const L = [];
    for (let i = 0; i < 6; i++) { await frames(2); L.push(await page.evaluate(() => XRS.board.yaw)); }
    await page.screenshot({ path: path.join(shotsDir, 'xr-14-girado.png') });
    await page.evaluate(() => window.__xrd.controllers.right.updateAxes('thumbstick', 0, 0));
    await frames(60);
    const A = await page.evaluate(() => ({ y: XRS.board.yaw, z: { ...XRS.zone }, s: XRS.board.scale, sm: XRS.rig.children.length }));
    await frames(5);
    const B = await page.evaluate(() => ({ y: XRS.board.yaw, c: XRS.board.center, P: XRS.dbg().P, sees: XRS.sees(XRS.dbg().P[0], XRS.dbg().P[1], 0) }));
    const st = L.map((v, i) => { const d = v - (i ? L[i - 1] : R0.y); return Math.atan2(Math.sin(d), Math.cos(d)); });
    st.every((d) => d < -0.001 && d > -1.2) && B.y === A.y && JSON.stringify(A.z) === JSON.stringify(R0.z) && A.s === R0.s && B.sees ? ok('stick derecho: giro continuo (' + st.map((d) => Math.round((d * 180) / Math.PI) + '°').join(' ') + '), se para al soltar y la zona no cambia') : fail('giro: ' + JSON.stringify({ st, R0, A, B }));
  }
  /* ver al rōnin a través de lo que lo tapa: se busca un sitio con un edificio entre las gafas y él */
  {
    let S = null;
    const spots = [];
    for (let x = -30; x <= 30; x += 4) for (let z = -30; z <= 30; z += 4) spots.push([x, z]);
    for (const [x, z] of spots) {
      await page.evaluate(([x, z]) => XRS.dbgAt(x, z), [x, z]);
      await page.evaluate(() => { const d = window.__xrd, b = XRS.board.pos; d.position.set(b[0], b[1] + 0.35, b[2] + 0.7); d.quaternion.set(-0.22, 0, 0, 0.975); });
      await frames(3);
      S = await page.evaluate(() => XRS.dbgSee());
      if (S.occ) break;
    }
    await frames(90);
    S = await page.evaluate(() => XRS.dbgSee());
    await page.screenshot({ path: path.join(shotsDir, 'xr-15-ver.png') });
    const on = S;
    // de cerca y con un edificio o una terraza por medio
    const sc = await page.evaluate(() => { const v = XRS.board.scale; XRS.setScale(XRS.range.max); return v; });
    let nb = 0;
    for (const [x, z] of spots) {
      if (Math.hypot(x, z) > 24) continue;
      await page.evaluate(([x, z]) => XRS.dbgAt(x, z), [x, z]);
      await frames(3);
      if (!(await page.evaluate(() => XRS.dbgSee().occ))) continue;
      await frames(80);
      await page.screenshot({ path: path.join(shotsDir, `xr-15-cerca${nb}.png`), clip: { x: 340, y: 160, width: 600, height: 400 } });
      if (++nb > 5) break;
    }
    await page.evaluate((v) => XRS.setScale(v), sc);
    await frames(10);
    await page.evaluate(() => XRS.dbgSee(false));
    await frames(90);
    const off = await page.evaluate(() => XRS.dbgSee());
    await page.screenshot({ path: path.join(shotsDir, 'xr-15-sin.png') });
    await page.evaluate(() => XRS.dbgSee(true));
    on.occ && on.r > 2.8 && off.r < 0.1 ? ok('algo tapa al rōnin: se abre un hueco de ' + on.r.toFixed(1) + ' m; con el interruptor apagado, nada') : fail('ver a través: ' + JSON.stringify({ on, off }));
    await pose();
    await frames(5);
  }

  // atacar con el gatillo derecho, temblor sin mover la cabeza
  await press('right', 'trigger', 4);
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(shotsDir, 'xr-03-jugando.png') });
  // inclinado sobre el tablero, como en una mesa
  await page.evaluate(() => {
    const d = window.__xrd,
      b = XRS.board.pos;
    d.position.set(b[0], b[1] + 0.55, b[2] + 0.55);
    d.quaternion.set(-0.3827, 0, 0, 0.9239);
  });
  await frames(20);
  await page.screenshot({ path: path.join(shotsDir, 'xr-03b-cerca.png') });
  const fps = await page.evaluate(
    () =>
      new Promise((r) => {
        let n = 0;
        const t0 = performance.now();
        const s = XRS.session;
        const f = () => {
          n++;
          if (performance.now() - t0 < 1500) s.requestAnimationFrame(f);
          else r((n * 1000) / (performance.now() - t0));
        };
        s.requestAnimationFrame(f);
      })
  );
  console.log('[XR] fotogramas XR en este PC sin GPU (swiftshader, 2 ojos): ' + fps.toFixed(1) + '/s (no es la medida del Quest)');

  /* popping: en los dos topes del zoom y en medio, girar la cabeza no cambia lo que se dibuja */
  const sweep = async (map) => {
    await page.waitForFunction(() => XRS.grow >= 1, null, { timeout: 60000 }).catch(() => {});
    const R = await page.evaluate(() => XRS.range), b = await page.evaluate(() => XRS.board.pos);
    const head = (y, pitch) => page.evaluate(([b, y, x]) => { const d = window.__xrd; d.position.set(b[0], b[1] + 0.7, b[2] + 0.75); const cy = Math.cos(y / 2), sy = Math.sin(y / 2), cx = Math.cos(x / 2), sx = Math.sin(x / 2); d.quaternion.set(cy * sx, sy * cx, -sy * sx, cy * cx); }, [b, y, pitch]);
    const list = () => page.evaluate(() => {
      // lo que three mandaría a dibujar: visible, en su capa y sin descartar por la cámara común
      const X = XRS.xrCam(), out = [], F = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(X.projectionMatrix, X.matrixWorldInverse));
      let cut = 0; // descartadas por la cámara común: debe ser 0 siempre
      const walk = (o, env) => {
        if (!o.visible) return;
        env = env || o.name === 'CIUDAD' || o.name === 'CEREZOS';
        if (o.isMesh && o.layers.mask & 1) {
          if (o.frustumCulled && !F.intersectsObject(o)) cut++;
          else if (env) out.push(o.id + ':' + (o.userData.arT ? o.count : ''));
        }
        o.children.forEach((c) => walk(c, env));
      };
      walk(XRS.rig.parent, false);
      return { cut, n: out.length, s: out.join(' '), st: XRS.stats() };
    });
    await page.evaluate(() => XRS.hold(true));
    for (const [nm, k] of [['lejos', 0], ['medio', 0.5], ['cerca', 1]]) {
      await page.evaluate((v) => XRS.setScale(v), R.min + (R.max - R.min) * k);
      await head(0, -0.8);
      // al cambiar el zoom, el centro del mapa se recoloca poco a poco: se mide cuando ya está quieto
      for (let i = 0, c0 = ''; i < 40; i++) {
        await frames(30);
        const c1 = await page.evaluate(() => XRS.board.center.map((v) => v.toFixed(3)).join());
        if (c1 === c0) break;
        c0 = c1;
      }
      const a = await list();
      let diff = 0, min = a.n;
      for (const [y, p] of [[0.5, -0.8], [1.2, -0.6], [2.4, -0.2], [Math.PI, 0], [-1.6, -0.5], [0, 0.6]]) {
        await head(y, p);
        await frames(4);
        const c = await list();
        if (c.s !== a.s || c.cut) diff++;
        min = Math.min(min, c.n);
      }
      await head(0, -0.8);
      await frames(4);
      await page.screenshot({ path: path.join(shotsDir, 'xr-05-' + (map ? map + '-' : '') + 'zoom-' + nm + '.png') });
      diff === 0 && a.cut === 0 && min > 15 ? ok(`${map || 'ciudad'}, zoom ${nm} (1/${(1 / (R.min + (R.max - R.min) * k)).toFixed(0)}): ${a.n} mallas, las mismas mirando a 7 sitios · ${a.st.calls} llamadas, ${(a.st.tris / 1000).toFixed(0)}k triángulos (2 ojos)`) : fail(`${map || 'ciudad'}, zoom ${nm}: cambia al girar la cabeza en ${diff} de 6 posturas, mínimo ${min} · ${JSON.stringify(await page.evaluate(() => ({ st: XRS.dbg().state, k: XRS.dbg().kgo, p: XRS.lastPress })))}`);
    }
    if (map) return;
    // primer plano del borde
    await page.evaluate((v) => XRS.setScale(v), (R.min + R.max) / 2);
    await page.evaluate((b) => { const d = window.__xrd; d.position.set(b[0] + 0.1, b[1] + 0.22, b[2] + 0.62); d.quaternion.set(-0.2, 0, 0, 0.98); }, b);
    await frames(60);
    await page.screenshot({ path: path.join(shotsDir, 'xr-06-borde.png') });
    await page.evaluate(() => XRS.hold(false));
  };
  await sweep('');

  // salir y comprobar que todo vuelve
  await page.evaluate(() => XRS.exit());
  await page.waitForTimeout(800);
  st = await page.evaluate(() => {const d = XRS.dbg();return { on: XRS.on, bg: !!(d.bg && d.bg.isColor), fogFar: d.fogFar, clip: d.clip, camParent: d.camParent, errs: d.errs, last: d.last, tick0: d.tick, fr0: d.fr };});
  await page.waitForFunction((t) => XRS.dbg().fr > t + 5, st.fr0, { timeout: 20000 }).catch(() => {});
  const fr1 = await page.evaluate(() => XRS.dbg().fr);
  !st.on && st.bg && st.fogFar < 1000 && st.clip === 0 && st.camParent === null ? ok('al salir se restauran fondo, niebla, recorte y cámara') : fail('restauración al salir: ' + JSON.stringify(st));
  fr1 > st.fr0 + 5 ? ok('el bucle normal (requestAnimationFrame) sigue tras salir') : fail('el juego se quedó parado al salir de AR');
  st.errs === 0 ? ok('0 errores en window.__errs') : fail('__errs: ' + JSON.stringify(st.last));
  await page.screenshot({ path: path.join(shotsDir, 'xr-04-fuera.png') });

  /* segunda entrada: habitación sin escanear (se lanza el escaneo una vez) y mapa de las islas elegido dentro de AR */
  {
    const r = await page.evaluate(async () => {
      const F = XRFrame.prototype, D = Object.getOwnPropertyDescriptor(F, 'detectedPlanes');
      window.__scan = 0;
      window.__empty = true;
      Object.defineProperty(F, 'detectedPlanes', { configurable: true, get() { return window.__empty ? new Set() : D.get.call(this); } });
      XRSession.prototype.initiateRoomCapture = () => { window.__scan++; return new Promise((r) => setTimeout(() => { window.__empty = false; r(); }, 900)); };
      return { ok: await XRS.enter(), st: XRS.stage };
    });
    await page.waitForTimeout(1000);
    const w = await page.evaluate(() => ({ st: XRS.stage, scan: window.__scan }));
    await page.waitForFunction(() => XRS.stage === 'aim', null, { timeout: 30000 }).catch(() => {});
    const e = await page.evaluate(() => ({ st: XRS.stage, scan: window.__scan, room: XRS.room, again: XRS.canScan() }));
    r.ok && w.st === 'room' && w.scan === 0 && e.st === 'aim' && e.scan === 1 && e.room === 'lista' && !e.again ? ok('habitación sin escanear: espera, lanza el escaneo una vez y sigue con las mesas nuevas') : fail('escaneo: ' + JSON.stringify({ r, w, e }));
    await pose();
    await frames(6);
    const b0 = await page.evaluate(() => XRS.rig.getObjectByName('XR_ZONE').position.toArray());
    await draw([b0[0] - 0.6, b0[1], b0[2] - 0.5], [b0[0] + 0.6, b0[1], b0[2] + 0.6]);
    await aim(0);
    await frames(5);
    await press('right', 'trigger');
    await page.evaluate(() => { XRS.hold(true); XRS.dbgMap(1); });
    await page.waitForFunction(() => XRS.grow >= 1, null, { timeout: 60000 }).catch(() => {});
    await page.evaluate(() => { XRS.setScale((XRS.range.min + XRS.range.max) / 2); const b = XRS.board.pos, d = window.__xrd; d.position.set(b[0], b[1] + 0.6, b[2] + 0.95); d.quaternion.set(-0.3, 0, 0, 0.954); });
    await frames(60);
    await page.screenshot({ path: path.join(shotsDir, 'xr-07-islas.png') });
    const q = await page.evaluate(() => ({ st: XRS.stats(), stage: XRS.stage, vis: XRS.dbgVis() }));
    q.stage === 'play' && q.vis.sky === false && q.vis.halo < 0.3 ? ok('islas en la mesa: ' + q.st.calls + ' llamadas, ' + (q.st.tris / 1000).toFixed(0) + 'k triángulos, sin cielo flotando por la habitación') : fail('islas: ' + JSON.stringify(q));
    await sweep('islas');
    await page.evaluate(() => { XRS.hold(false); XRS.exit(); });
    await page.waitForTimeout(700);
    const z = await page.evaluate(() => ({ ...XRS.dbgVis(), errs: XRS.dbg().errs, last: XRS.dbg().last }));
    z.sky && !z.city && !z.box && z.halo > 1 && z.errs === 0 ? ok('al salir, las islas vuelven a tener cielo y la ciudad sigue oculta') : fail('salir de las islas: ' + JSON.stringify({ ...z, lp: await page.evaluate(() => ({ p: XRS.lastPress, st: XRS.dbg().state, kgo: XRS.dbg().kgo })) }));
  }
} finally {
  await browser.close();
  server.close();
}
if (errors.length) {
  console.log(`\n[XR] ${errors.length} FALLO(S)`);
  process.exit(1);
}
console.log('\n[XR] MESA AR OK');
