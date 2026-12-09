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
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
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
    await page.waitForFunction(() => window.THREE && window.ZM && window.ZMP && window.ZMP.ready && window.SRLoco && window.SRWorm, {
      timeout: 15000,
    });
    await sleep(400);

    // 1. Enter Dojo & spawn 10 zombies -> verify Foot-IK + 6-variant SRCrowd
    await page.evaluate(() => {
      localStorage.setItem('stickronin_fjtip', '1');
      if (typeof startDojo === 'function') startDojo();
    });
    await sleep(250);
    await page.locator('#dojo button', { hasText: '10 zombies' }).click();
    await sleep(900);

    const locoInfo = await page.evaluate(() => ({
      hasSRLoco: Boolean(window.SRLoco),
      hasSRWorm: Boolean(window.SRWorm),
      crowdVariants: window.CROWD ? window.CROWD.stats().variants : null,
      crowdBytes: window.CROWD ? window.CROWD.stats().texBytes : null,
    }));
    console.log('[PROC] Locomotion & Crowd:', JSON.stringify(locoInfo));
    if (locoInfo.crowdVariants !== 6) errors.push(`Expected 6 crowd variants, got ${locoInfo.crowdVariants}`);
    await page.screenshot({ path: path.join(shotsDir, 'procedural-loco.png') });

    // 2. Open Dojo -> clear -> spawn Ōmukade 大百足!
    await page.locator('#bDojo').click();
    await sleep(200);
    await page.locator('#dojo button', { hasText: 'Borrar enemigos' }).click();
    await sleep(100);
    await page.locator('#dojo button', { hasText: 'Ōmukade' }).click();
    await sleep(1100);

    const bossInfo = await page.evaluate(() => {
      const bb = document.getElementById('bossBar');
      return {
        bossBarVisible: bb ? getComputedStyle(bb).display !== 'none' : false,
        bossTitle: bb ? bb.querySelector('b')?.textContent : null,
      };
    });
    console.log('[PROC] Ōmukade Boss:', JSON.stringify(bossInfo));
    if (!bossInfo.bossBarVisible || !bossInfo.bossTitle?.includes('ŌMUKADE')) {
      errors.push(`Expected Ōmukade bossBar visible, got ${JSON.stringify(bossInfo)}`);
    }
    await page.screenshot({ path: path.join(shotsDir, 'omukade-boss.png') });

    if (errors.length) {
      console.error('[PROC] FAILED:', errors);
      process.exitCode = 1;
    } else {
      console.log('[PROC] ALL CHECKS PASSED (0 errors)');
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
