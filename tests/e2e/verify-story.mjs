import { chromium } from 'playwright-core';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '../..');
const shotsDir = path.join(__dirname, 'shots');
fs.mkdirSync(shotsDir, { recursive: true });

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.glb': 'model/gltf-binary',
  '.mp3': 'audio/mpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
};

function startServer() {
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
    server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port }));
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const { server, port } = await startServer();
  const base = `http://127.0.0.1:${port}`;
  const browser = await chromium.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--use-gl=angle', '--enable-webgl', '--ignore-gpu-blocklist', '--no-sandbox'],
  });
  const errors = [];

  function track(page, label) {
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        const t = msg.text();
        if (/sentry|peerjs|script\.google/i.test(t)) return;
        errors.push(`${label} console.error: ${t}`);
      }
    });
    page.on('pageerror', (err) => errors.push(`${label} pageerror: ${String(err)}`));
  }

  try {
    // 1. Verificar selector de modo en index.html (Arena v1.7 intacta)
    const ctx1 = await browser.newContext({ viewport: { width: 412, height: 915 } });
    const p1 = await ctx1.newPage();
    track(p1, 'index.html');
    await p1.addInitScript(() => localStorage.setItem('stickronin_name', 'Daniel'));
    await p1.goto(`${base}/index.html`, { waitUntil: 'domcontentloaded' });
    await p1.waitForSelector('#bStory', { timeout: 15000 });
    const storyHref = await p1.getAttribute('#bStory', 'href');
    await p1.screenshot({ path: path.join(shotsDir, 'v2-title-mobile.png') });
    await ctx1.close();

    // 2. Verificar roadmap.html
    const ctx2 = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const p2 = await ctx2.newPage();
    track(p2, 'roadmap.html');
    await p2.goto(`${base}/roadmap.html`, { waitUntil: 'domcontentloaded' });
    await p2.waitForSelector('.phase', { timeout: 8000 });
    const phaseCount = await p2.locator('.phase').count();
    await p2.screenshot({ path: path.join(shotsDir, 'v2-roadmap.png') });
    await ctx2.close();

    // 3. Verificar historia.html en móvil (412x915, CPU x4) y escritorio
    const ctx3 = await browser.newContext({ viewport: { width: 412, height: 915 }, hasTouch: true });
    const p3 = await ctx3.newPage();
    track(p3, 'historia-mobile');
    const cdp = await ctx3.newCDPSession(p3);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await p3.goto(`${base}/historia.html`, { waitUntil: 'domcontentloaded' });
    await p3.waitForFunction(() => Boolean(window.THREE && window.SRPhysics && window.SRStory && window.SRStoryAlley), {
      timeout: 12000,
    });
    await sleep(1000);
    // Simular interacción básica (fijar objetivo, shuriken, ataque, guardia)
    await p3.click('#bLock');
    await p3.click('#bTool');
    await p3.click('#bAtk');
    await sleep(600);
    const mobileStats = await p3.evaluate(() => ({
      fpsText: document.getElementById('fpsBadge')?.textContent,
      ammo: document.getElementById('toolAmmo')?.textContent,
      canvasW: document.querySelector('canvas')?.width,
      canvasH: document.querySelector('canvas')?.height,
    }));
    await p3.screenshot({ path: path.join(shotsDir, 'v2-historia-mobile.png') });
    await ctx3.close();

    const ctx4 = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const p4 = await ctx4.newPage();
    track(p4, 'historia-desktop');
    await p4.goto(`${base}/historia.html`, { waitUntil: 'domcontentloaded' });
    await sleep(900);
    await p4.keyboard.press('Tab');
    await p4.keyboard.press('KeyJ');
    await sleep(400);
    await p4.screenshot({ path: path.join(shotsDir, 'v2-historia-desktop.png') });
    await ctx4.close();

    console.log(
      JSON.stringify(
        {
          storyHref,
          roadmapPhases: phaseCount,
          mobileStats,
          errorCount: errors.length,
          errors,
        },
        null,
        2
      )
    );
    if (errors.length > 0) process.exitCode = 1;
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
