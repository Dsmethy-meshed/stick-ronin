// Envoltorio del MCP threejs-devtools (lo arranca .mcp.json).
// El original abre una pestaña cada vez que arranca una sesión. Este no abre nada al arrancar:
// abre UNA pestaña cuando Claude usa de verdad una herramienta y el juego responde en DEV_URL,
// y como mucho una cada 10 minutos entre todas las sesiones. Al cerrarse la sesión, se cierra el proceso.
import { spawn, execFile } from 'node:child_process';
import { createInterface } from 'node:readline';
import { readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const WIN = process.platform === 'win32';
const DEV_URL = process.env.DEV_URL || 'http://localhost:8000/index.html';
const STAMP = join(tmpdir(), 'stickronin-threejs-devtools.txt');
const GAP = 10 * 60e3;
const log = m => console.error('[threejs-devtools.mjs] ' + m);
const wait = ms => new Promise(r => setTimeout(r, ms));

// THREEJS_MCP_CMD y THREEJS_OPEN_CMD solo los usan las pruebas
const child = spawn(process.env.THREEJS_MCP_CMD || 'npx -y threejs-devtools-mcp@0.5.0', {
  shell: true, windowsHide: true, stdio: ['pipe', 'inherit', 'pipe'],
  env: { ...process.env, DEV_URL, BROWSER: 'none' },
});

let url = null, opened = false;
createInterface({ input: child.stderr }).on('line', l => {
  const m = l.match(/Open (http:\/\/localhost:\d+) manually/);
  if (m) url = m[1];
  console.error(l);
});

async function gameUp() {
  try { return (await fetch(DEV_URL, { method: 'HEAD', signal: AbortSignal.timeout(1500) })).ok; }
  catch { return false; }
}
function openTab(u) {
  if (process.env.THREEJS_OPEN_CMD) { log('ABRE ' + u); return; }
  if (WIN) execFile('cmd', ['/c', 'start', '', u], { windowsHide: true }, () => {});
  else execFile(process.platform === 'darwin' ? 'open' : 'xdg-open', [u], () => {});
}
async function maybeOpen() {
  if (opened || !url) return;
  if (!await gameUp()) { log('el juego no responde en ' + DEV_URL + ': no abro pestaña'); return; }
  let last = 0;
  try { last = Number(readFileSync(STAMP, 'utf8')) || 0; } catch {}
  if (Date.now() - last < GAP) { log('ya se abrió una pestaña hace menos de 10 min; si hace falta, abre ' + url); return; }
  writeFileSync(STAMP, String(Date.now()));
  opened = true;
  openTab(url);
  await wait(4000); // deja que la página se conecte antes de pasar la llamada
}

const stop = () => {
  if (WIN && child.pid) execFile('taskkill', ['/PID', String(child.pid), '/T', '/F'], { windowsHide: true }, () => process.exit(0));
  else { child.kill(); process.exit(0); }
};
child.on('exit', c => process.exit(c ?? 0));
child.stdin.on('error', () => {});
process.on('SIGINT', stop);
process.on('SIGTERM', stop);

let queue = Promise.resolve();
createInterface({ input: process.stdin })
  .on('line', l => {
    queue = queue.then(async () => {
      let m = null;
      try { m = JSON.parse(l); } catch {}
      if (m && m.method === 'tools/call') await maybeOpen();
      child.stdin.write(l + '\n');
    });
  })
  .on('close', () => { queue.then(stop); });
