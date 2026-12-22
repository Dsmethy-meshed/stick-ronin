/* Busca un navegador para las pruebas en cualquier máquina.
   Orden: variable CHROME_PATH → Chrome instalado → Chromium de Playwright (npx playwright-core install chromium). */
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';

export function chromeCandidates(env = process.env, platform = process.platform) {
  if (platform === 'win32') {
    return [env.PROGRAMFILES, env['PROGRAMFILES(X86)'], env.LOCALAPPDATA]
      .filter(Boolean)
      .map((d) => path.win32.join(d, 'Google', 'Chrome', 'Application', 'chrome.exe'));
  }
  if (platform === 'darwin') return ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'];
  return ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/opt/google/chrome/chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/snap/bin/chromium'];
}

export function findChrome({ env = process.env, platform = process.platform, exists = fs.existsSync, bundled = () => chromium.executablePath() } = {}) {
  if (env.CHROME_PATH) {
    if (!exists(env.CHROME_PATH)) throw new Error(`CHROME_PATH apunta a un archivo que no existe: ${env.CHROME_PATH}`);
    return env.CHROME_PATH;
  }
  const own = chromeCandidates(env, platform).find((f) => exists(f));
  if (own) return own;
  let b = '';
  try { b = bundled(); } catch (_) { /* playwright-core sin navegador para esta plataforma */ }
  if (b && exists(b)) return b;
  throw new Error('No hay navegador. Pon su ruta en CHROME_PATH o instala el de Playwright: npx playwright-core install chromium');
}

/* Sin internet: el juego pide a GitHub las animaciones subidas y, tras unas 60 páginas en una hora, GitHub contesta 403.
   Las pruebas no deben depender de eso. Todo lo de fuera del equipo recibe una respuesta vacía. */
export async function noNet(page) {
  await page.route((u) => /^https?:$/.test(u.protocol) && !['127.0.0.1', 'localhost'].includes(u.hostname), (r) => {
    const type = r.request().resourceType();
    return r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*' }, contentType: type === 'script' ? 'application/javascript' : type === 'stylesheet' ? 'text/css' : 'application/json', body: type === 'fetch' || type === 'xhr' ? '[]' : '' });
  });
}
