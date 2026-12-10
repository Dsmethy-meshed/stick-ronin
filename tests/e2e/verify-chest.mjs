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
  '.woff2': 'font/woff2',
};

function startStaticServer() {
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
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port }));
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const { server, port } = await startStaticServer();
  const baseUrl = `http://127.0.0.1:${port}`;
  const browser = await chromium.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--use-gl=angle', '--enable-webgl', '--ignore-gpu-blocklist', '--no-sandbox'],
  });
  const errors = [];

  try {
    const ctx = await browser.newContext({ viewport: { width: 412, height: 915 } });
    const page = await ctx.newPage();
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        const t = msg.text();
        if (t.includes('sentry') || t.includes('peerjs') || t.includes('script.google') || t.includes('ERR_NAME_NOT_RESOLVED')) return;
        errors.push(`console.error: ${t}`);
      }
    });
    page.on('pageerror', (err) => errors.push(`pageerror: ${String(err)}`));

    await page.goto(`${baseUrl}/index.html`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.THREE && window.ZM && window.ZMP && window.ZMP.ready, { timeout: 15000 });
    await sleep(300);

    await page.evaluate(() => {
      localStorage.setItem('stickronin_fjtip', '1');
      if (typeof startDojo === 'function') startDojo();
    });
    await sleep(200);
    await page.locator('#dojo button', { hasText: 'Probar cofre' }).click();

    // Mid-burst + slot roulette capture (~1.15s)
    await sleep(1150);
    const midInfo = await page.evaluate(() => ({
      mode: document.getElementById('kgo')?.dataset.mode,
      hasPop: Boolean(document.querySelector('#kgo .chbox.pop')),
      hasReelOrCard: Boolean(document.querySelector('#kgo .chreel, #kgo .chc')),
      hasCanvas: Boolean(document.querySelector('#kgo canvas.chfx')),
    }));
    console.log('[CHEST] Mid-roulette:', JSON.stringify(midInfo));
    await page.screenshot({ path: path.join(shotsDir, 'chest-roulette.png') });

    // Wait for full 3-card reveal (~3.8s total)
    await sleep(2700);
    const endInfo = await page.evaluate(() => ({
      cards: document.querySelectorAll('#kgo .chc').length,
      btnText: document.querySelector('#kgo [data-k=chGo]')?.textContent,
      btnWait: document.querySelector('#kgo [data-k=chGo]')?.classList.contains('wait'),
    }));
    console.log('[CHEST] Revealed:', JSON.stringify(endInfo));
    if (endInfo.cards !== 3 || endInfo.btnWait) {
      errors.push(`Expected 3 revealed cards and unlocked button, got ${JSON.stringify(endInfo)}`);
    }
    await page.screenshot({ path: path.join(shotsDir, 'chest-revealed.png') });

    // Close chest overlay cleanly
    await page.locator('#kgo [data-k="chGo"]').click();
    await sleep(200);
    const closed = await page.evaluate(() => getComputedStyle(document.getElementById('kgo')).display === 'none');
    if (!closed) errors.push('Chest overlay did not close on Seguir click');

    if (errors.length) {
      console.error('[CHEST] FAILED:', errors);
      process.exitCode = 1;
    } else {
      console.log('[CHEST] ALL CHECKS PASSED (0 errors)');
    }
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
