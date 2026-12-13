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
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '../..');
const shotsDir = path.join(__dirname, 'shots');
fs.mkdirSync(shotsDir, { recursive: true });
const CHROME_PATH = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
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
  fs.createReadStream(f).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;

const errors = [];
const fail = (m) => {
  errors.push(m);
  console.log('[XR] ✗', m);
};
const ok = (m) => console.log('[XR] ✓', m);

const browser = await chromium.launch({ executablePath: CHROME_PATH, headless: true, args: ['--ignore-gpu-blocklist', '--enable-gpu'] });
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

  await page.waitForTimeout(1500);
  const hit = await page.evaluate(() => !!XRS.lastHit);
  hit ? ok('hit-test sobre una superficie de la sala') : console.log('[XR] (sin impacto de hit-test: se usa la posición de respaldo delante de la cabeza)');
  await page.screenshot({ path: path.join(shotsDir, 'xr-01-colocar.png') });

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
  await press('right', 'trigger');
  st = await page.evaluate(() => ({ placing: XRS.placing, pos: XRS.board.pos, clip: XRS.dbg().clip, menu: XRS.rig.getObjectByName('XR_MENU').visible }));
  !st.placing && st.clip === 5 ? ok('tablero colocado en ' + st.pos.map((v) => v.toFixed(2)).join(', ') + ' con 5 planos de recorte') : fail('no se colocó: ' + JSON.stringify(st));
  st.menu ? ok('menú 3D visible delante de ti, al alcance de la mano') : fail('no se ve el menú 3D en AR');
  if (process.env.XR_DEBUG) console.log('[menu]', JSON.stringify(await page.evaluate(() => XRS.dbgMenu())));
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(shotsDir, 'xr-02-tablero-menu.png') });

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

  /* recorte de la cámara (popping): lo que está a 25 cm delante de los ojos se dibuja; lo de detrás, no */
  {
    await frames(4);
    const v = await page.evaluate(() => ({ fix: XRS.unionFixed || 0, near: XRS.inView([0, 1.475, -0.2165]), mid: XRS.inView([0.15, 1.2, -0.6]), back: XRS.inView([0, 1.6, 0.6]) }));
    v.fix > 0 && v.near && v.mid && !v.back ? ok('recorte de la cámara corregido: lo cercano (25 cm) se ve y lo de detrás no (' + v.fix + ' fotogramas)') : fail('recorte de la cámara: ' + JSON.stringify(v));
  }

  // mover: el stick izquierdo hacia delante = hacia donde mira la cabeza
  const p0 = await page.evaluate(() => [...XRS.dbg().P, XRS.camYaw]);
  await page.evaluate(() => window.__xrd.controllers.left.updateAxes('thumbstick', 0, -1));
  await frames(40);
  await page.evaluate(() => window.__xrd.controllers.left.updateAxes('thumbstick', 0, 0));
  const p1 = await page.evaluate(() => XRS.dbg().P);
  const mv = [p1[0] - p0[0], p1[1] - p0[1]];
  const ang = Math.atan2(mv[0], mv[1]);
  const dAng = Math.abs(Math.atan2(Math.sin(ang - p0[2]), Math.cos(ang - p0[2])));
  Math.hypot(...mv) > 1 && dAng < 0.6
    ? ok(`el rōnin anda ${Math.hypot(...mv).toFixed(1)} m hacia donde miras (desvío ${(dAng * 57.3).toFixed(0)}°)`)
    : fail('movimiento con el stick XR: ' + JSON.stringify({ mv, camYaw: p0[2], dAng }));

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
} finally {
  await browser.close();
  server.close();
}
if (errors.length) {
  console.log(`\n[XR] ${errors.length} FALLO(S)`);
  process.exit(1);
}
console.log('\n[XR] MESA AR OK');
