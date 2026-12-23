import { describe, it, expect } from 'vitest';
import path from 'node:path';
import { findChrome, chromeCandidates } from '../e2e/chrome.mjs';

const WIN = path.win32.join('C:\\Program Files', 'Google', 'Chrome', 'Application', 'chrome.exe');
const only = (...files) => (f) => files.includes(f);
const none = () => { throw new Error('sin navegador de Playwright'); };

describe('findChrome (r0-3): las pruebas encuentran navegador en cualquier máquina', () => {
  it('manda CHROME_PATH sobre todo lo demás', () => {
    expect(findChrome({ env: { CHROME_PATH: '/mio/chrome' }, platform: 'linux', exists: only('/mio/chrome', '/usr/bin/google-chrome'), bundled: none })).toBe('/mio/chrome');
  });
  it('avisa si CHROME_PATH apunta a algo que no existe, sin buscar otro a escondidas', () => {
    expect(() => findChrome({ env: { CHROME_PATH: '/no/esta' }, platform: 'linux', exists: only('/usr/bin/google-chrome'), bundled: none })).toThrow(/CHROME_PATH/);
  });
  it('Windows: Chrome en Archivos de programa', () => {
    expect(findChrome({ env: { PROGRAMFILES: 'C:\\Program Files' }, platform: 'win32', exists: only(WIN), bundled: none })).toBe(WIN);
  });
  it('Windows: Chrome instalado solo para el usuario', () => {
    const f = path.win32.join('C:\\Users\\a\\AppData\\Local', 'Google', 'Chrome', 'Application', 'chrome.exe');
    expect(findChrome({ env: { PROGRAMFILES: 'C:\\Program Files', LOCALAPPDATA: 'C:\\Users\\a\\AppData\\Local' }, platform: 'win32', exists: only(f), bundled: none })).toBe(f);
  });
  it('Linux: Chrome o Chromium del sistema, y ninguna ruta de Windows', () => {
    expect(findChrome({ env: {}, platform: 'linux', exists: only('/usr/bin/chromium'), bundled: none })).toBe('/usr/bin/chromium');
    expect(chromeCandidates({}, 'linux').every((f) => f.startsWith('/'))).toBe(true);
  });
  it('Mac: Chrome de Aplicaciones', () => {
    const f = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
    expect(findChrome({ env: {}, platform: 'darwin', exists: only(f), bundled: none })).toBe(f);
  });
  it('sin Chrome instalado usa el de Playwright', () => {
    expect(findChrome({ env: {}, platform: 'linux', exists: only('/pw/chrome'), bundled: () => '/pw/chrome' })).toBe('/pw/chrome');
  });
  it('sin ningún navegador dice cómo arreglarlo', () => {
    expect(() => findChrome({ env: {}, platform: 'linux', exists: () => false, bundled: none })).toThrow(/playwright-core install chromium/);
  });
});
