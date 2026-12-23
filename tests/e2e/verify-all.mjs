import { chromium } from 'playwright-core';
import { findChrome, noNet } from './chrome.mjs';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '../..');
const shotsDir = path.join(__dirname, 'shots');
fs.mkdirSync(shotsDir, { recursive: true });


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
};

function startStaticServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const cleanUrl = (req.url || '/').split('?')[0];
      if (cleanUrl === '/favicon.ico') {
        res.writeHead(204);
        res.end();
        return;
      }
      let rel = decodeURIComponent(cleanUrl);
      if (rel === '/') rel = '/index.html';
      const filePath = path.join(rootDir, rel);
      if (!filePath.startsWith(rootDir) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, port: addr.port });
    });
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const { server, port } = await startStaticServer();
  const baseUrl = `http://127.0.0.1:${port}`;
  console.log(`[E2E] Static server at ${baseUrl}`);

  const browser = await chromium.launch({
    executablePath: findChrome(),
    headless: true,
    args: ['--use-gl=angle', '--enable-webgl', '--ignore-gpu-blocklist', '--no-sandbox'],
  });

  const errors = [];

  async function openAndTrack(page, urlPath) {
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        const text = msg.text();
        if (text.includes('sentry') || text.includes('peerjs') || text.includes('script.google')) return;
        console.error(`[${urlPath} console.error]`, text);
        errors.push(`${urlPath}: ${text}`);
      }
    });
    page.on('pageerror', (err) => {
      console.error(`[${urlPath} pageerror]`, err);
      errors.push(`${urlPath} pageerror: ${String(err)}`);
    });
    await page.goto(`${baseUrl}${urlPath}`, { waitUntil: 'domcontentloaded' });
  }

  try {
    // 1. Main Game: index.html
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const page = await ctx.newPage(); await noNet(page);
    await openAndTrack(page, '/index.html');
    await page.waitForFunction(() => window.THREE && window.ZM && window.ZMP && window.ZMP.ready, {
      timeout: 15000,
    });
    await sleep(600);

    // Enter Dojo -> spawn 10 zombies -> close Dojo overlay -> fight in Azoteas!
    const info0 = await page.evaluate(() => {
      localStorage.setItem('stickronin_fjtip', '1');
      if (typeof startDojo === 'function') startDojo();
      const segStats = (Z) => {
        if (!Z || !Z.seg) return { segs: 0, maxW: 0 };
        const s = new Set();
        let maxW = 0;
        for (let i = 0; i < Z.seg.length; i += 3) {
          s.add(Z.seg[i]);
          if (Z.seg[i + 2] > maxW) maxW = Z.seg[i + 2];
        }
        return { segs: s.size, maxW };
      };
      const zmS = segStats(window.ZM);
      const zmpS = segStats(window.ZMP);
      const gbLow = window.GORE_B ? { ...GORE_B.update(10, 2, 0, 0, 10) } : null;
      const gbHeavy = window.GORE_B ? { ...GORE_B.update(120, 1, 0, 0, 96) } : null;
      const gb300 = window.GORE_B ? { ...GORE_B.update(300, 1, 0, 0, 120) } : null;
      if (window.GORE_B) GORE_B.update(0, 2, 0, 0, 0);
      return {
        revision: THREE.REVISION,
        hasSRPhysics: Boolean(window.SRPhysics),
        hasSRThree: Boolean(window.SRThree),
        hasSRGore: Boolean(window.SRGore && window.GORE_B),
        gbModes: gbLow && gbHeavy && gb300 ? [gbLow.mode, gbHeavy.mode, gb300.mode] : null,
        gbHeavyMidAir: gbHeavy ? gbHeavy.skipGroundBounce && gbHeavy.ashEnd <= 0.55 : false,
        gb300ZeroRigid: gb300 ? gb300.maxRags === 0 && gb300.maxCorpses === 0 : false,
        hasSumie: Boolean(window.SUMIE),
        sumieOn: Boolean(window.SUMIE && window.SUMIE.on),
        zmReady: ZM.ready,
        zmpReady: ZMP.ready,
        zmoReady: ZMO.ready,
        zmSegs: zmS.segs,
        zmMaxW: Number(zmS.maxW.toFixed(3)),
        zmpSegs: zmpS.segs,
        zmpMaxW: Number(zmpS.maxW.toFixed(3)),
        errs: (window.__errs || []).length,
      };
    });
    console.log('[E2E] index.html Azoteas info:', JSON.stringify(info0));
    if (info0.revision !== '172') errors.push(`Expected THREE.REVISION 172, got ${info0.revision}`);
    if (!info0.hasSRGore || !info0.gb300ZeroRigid) errors.push(`SRGore dynamic budget check failed: ${JSON.stringify(info0)}`);
    if (!info0.hasSumie || !info0.sumieOn) errors.push(`Expected SUMIE active on boot, got ${JSON.stringify(info0)}`);
    if (info0.zmSegs < 10 || info0.zmMaxW < 0.9) errors.push(`ZM bone skinning collapsed: ${JSON.stringify(info0)}`);
    if (info0.zmpSegs < 10 || info0.zmpMaxW < 0.9) errors.push(`ZMP bone skinning collapsed: ${JSON.stringify(info0)}`);
    if (info0.errs > 0) errors.push(`index.html window.__errs has ${info0.errs} errors`);

    await sleep(250);
    // Click "10 zombies" and then "Volver ▶" inside Dojo
    await page.locator('#dojo button', { hasText: '10 zombies' }).click();
    await sleep(150);
    if (await page.locator('#dojo .dh [data-d="close"]').isVisible()) {
      await page.locator('#dojo .dh [data-d="close"]').click();
    }
    await sleep(650);

    // Perform attack + jump to exercise physics & combat on Three.js 0.172.0
    await page.keyboard.press('KeyJ');
    await sleep(140);
    await page.keyboard.press('KeyJ');
    await sleep(180);

    const sfxCheck = await page.evaluate(() => {
      if (!window.SRSFX) return null;
      SRSFX.init();
      return SRSFX.stats();
    });
    await sleep(350);
    const sfxAfter = await page.evaluate(() => {
      if (!window.SRSFX) return null;
      SRSFX.play('slice');
      return SRSFX.stats();
    });
    console.log('[E2E] SRSFX real CC0 samples:', JSON.stringify(sfxAfter));
    if (!sfxAfter || sfxAfter.decoded < 37 || sfxAfter.lastSource !== 'sample') {
      errors.push(`SRSFX failed to decode/play real samples: ${JSON.stringify({ sfxCheck, sfxAfter })}`);
    }

    await page.screenshot({ path: path.join(shotsDir, '01-juego-azoteas.png') });
    console.log('[E2E] Saved 01-juego-azoteas.png');

    // Open Dojo -> switch to Bosque de Sakura -> close Dojo
    await page.click('#bDojo');
    await sleep(250);
    const sakuraBtn = page.locator('#dojo button', { hasText: /Bosque|Sakura/i }).first();
    await sakuraBtn.click();
    await sleep(300);
    if (await page.locator('#dojo .dh [data-d="close"]').isVisible()) {
      await page.locator('#dojo .dh [data-d="close"]').click();
    }
    await sleep(800);

    await page.screenshot({ path: path.join(shotsDir, '02-juego-bosque-sakura.png') });
    console.log('[E2E] Saved 02-juego-bosque-sakura.png');

    // Open Pause -> Ajustes -> Gráficos (integrated Sumi-e shader controls), test toggling Sumi-e off & back on, and check Sonido/Controles tabs
    await page.keyboard.press('Escape');
    await sleep(250);
    await page.click('#bKeys2');
    await sleep(250);
    const panelVisible = await page.locator('#keys').isVisible();
    if (!panelVisible) errors.push('Settings panel #keys did not open from Pause -> Ajustes');
    await page.click('#keys [data-st="sumieOn"]');
    await sleep(200);
    const offState = await page.evaluate(() => Boolean(window.SUMIE && window.SUMIE.on));
    if (offState) errors.push('Expected SUMIE.on === false after toggling sumieOn off');
    await page.click('#keys [data-st="sumieOn"]');
    await sleep(250);
    const onState = await page.evaluate(() => Boolean(window.SUMIE && window.SUMIE.on));
    if (!onState) errors.push('Expected SUMIE.on === true after toggling sumieOn back on');

    await page.screenshot({ path: path.join(shotsDir, '03-panel-sumie.png') });
    console.log('[E2E] Saved 03-panel-sumie.png');

    // Quick smoke on Sonido & Controles tabs inside Ajustes
    await page.click('#keys [data-stab="audio"]');
    await sleep(150);
    const hasAudioSliders = await page.locator('#keys [data-aud="volume"]').isVisible();
    if (!hasAudioSliders) errors.push('Audio tab volume slider not visible in Ajustes');
    await page.click('#keys [data-stab="ctrl"]');
    await sleep(150);
    const hasPadDiag = await page.locator('#padDiag').isVisible();
    if (!hasPadDiag) errors.push('Controls tab #padDiag not visible in Ajustes');
    await page.keyboard.press('Escape');
    await sleep(200);

    const finalErrs = await page.evaluate(() => (window.__errs || []).length);
    if (finalErrs > 0) errors.push(`index.html ended with ${finalErrs} runtime __errs`);
    await ctx.close();

    // 2. editor.html (unificado: Three.js r172 + ZM/ZMP + SRSFX CC0 + Arcos/Pies/Guías + Cascadeur AutoPose)
    const ctxEd = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const pEd = await ctxEd.newPage(); await noNet(pEd);
    await openAndTrack(pEd, '/editor.html');
    await pEd.waitForFunction(() => window.THREE && window.THREE.REVISION === '172' && window.__editorUnified && window.SRAutoPose && window.SRSFX, { timeout: 12000 });
    await sleep(600);
    const edCheck = await pEd.evaluate(async () => {
      const api = window.__editorUnified;
      const before = api.getFlags();
      SRSFX.init();
      const presetOk = api.applyPreset('jodan');
      const bal = api.balanceCurrent();
      const rec = api.recalcBody();
      api.setPin('fL', 'on');
      api.togglePhys();
      const phys = api.getPhys();
      api.togglePhys();
      await api.setModel('p');
      const com = api.getCom();
      return {
        before,
        presetOk,
        physOk: Boolean(phys && phys.on) && !api.getFlags().phys,
        presetsCount: Object.keys(SRAutoPose.COMBAT_POSES).length,
        balOk: Boolean(bal && Array.isArray(bal.com) && bal.com.length === 3),
        recOk: Boolean(rec && Array.isArray(rec.com) && rec.com.length === 3),
        zmpReady: Boolean(window.ZMP && window.ZMP.ready),
        comLen: Array.isArray(com) ? com.length : 0,
        after: api.getFlags(),
      };
    });
    await sleep(450);
    const edSfx = await pEd.evaluate(() => {
      SRSFX.play('swish');
      return SRSFX.stats();
    });
    console.log('[E2E] editor.html unified check:', JSON.stringify({ edCheck, edSfx }));
    if (!edCheck.physOk || !edCheck.after.showPoles || !edCheck.presetOk || edCheck.presetsCount < 8 || !edCheck.balOk || !edCheck.recOk) {
      errors.push(`editor.html SRAutoPose integration failed: ${JSON.stringify(edCheck)}`);
    }
    if (!edCheck.zmpReady) {
      errors.push(`editor.html failed to load 3D Prota model (ZMP.ready=false): ${JSON.stringify(edCheck)}`);
    }
    if (!edSfx || edSfx.decoded < 37 || edSfx.lastSource !== 'sample') {
      errors.push(`editor.html SRSFX failed to decode/play CC0 samples: ${JSON.stringify(edSfx)}`);
    }
    await pEd.screenshot({ path: path.join(shotsDir, '04-editor.png') });
    console.log('[E2E] Saved 04-editor.png');
    await ctxEd.close();

    // 2b. editor.html en móvil (412x915)
    const ctxEdMob = await browser.newContext({ viewport: { width: 412, height: 915 } });
    const pEdMob = await ctxEdMob.newPage(); await noNet(pEdMob);
    await openAndTrack(pEdMob, '/editor.html');
    await pEdMob.waitForFunction(() => window.__editorUnified && window.THREE && window.THREE.REVISION === '172', { timeout: 12000 });
    await sleep(650);
    await pEdMob.screenshot({ path: path.join(shotsDir, '04b-editor-mobile.png') });
    console.log('[E2E] Saved 04b-editor-mobile.png');
    await ctxEdMob.close();

    // 3. modelo.html
    const ctxMod = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const pMod = await ctxMod.newPage(); await noNet(pMod);
    await openAndTrack(pMod, '/modelo.html');
    await pMod.waitForFunction(() => window.THREE && window.THREE.REVISION === '172', { timeout: 10000 });
    await sleep(1100);
    await pMod.screenshot({ path: path.join(shotsDir, '05-modelo.png') });
    console.log('[E2E] Saved 05-modelo.png');
    await ctxMod.close();

    // 4. shaders.html
    const ctxSh = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const pSh = await ctxSh.newPage(); await noNet(pSh);
    await openAndTrack(pSh, '/shaders.html');
    await pSh.waitForFunction(() => window.THREE && window.THREE.REVISION === '172', { timeout: 10000 });
    await sleep(1100);
    await pSh.screenshot({ path: path.join(shotsDir, '06-shaders.png') });
    console.log('[E2E] Saved 06-shaders.png');
    await ctxSh.close();

    if (errors.length > 0) {
      console.error('[E2E] FAILED with errors:', errors);
      process.exitCode = 1;
    } else {
      console.log('[E2E] ALL 4 APPS & 6 SCREENSHOTS PASSED ON THREE.JS 0.172.0 WITH 0 ERRORS!');
    }
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error('[E2E] Fatal:', err);
  process.exit(1);
});
