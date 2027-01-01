/* Sella los archivos del juego: escribe en la primera línea de cada uno la huella de su contenido y la misma en el ?v= de todas las páginas.
   Ya no se sube ningún ?v= a mano. Se pasa solo al acabar `npm run build:engine`; si cambias a mano models/*.js, anim-sync.js o un modelo, `npm run sellar`.
   También pone: la huella de los modelos en AV (models/zmodel.js) y la versión del juego en la cabecera de index.html, para Sentry.
   `--check` no escribe: dice qué falta y sale con error (lo mismo que tests/unit/sello.test.js). Lo comprueba al arrancar src/engine/sello.js. */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';

const TAG = /(<script[^>]*\ssrc=")([^"?:]+\.js)\?v=([^"]*)(")/g;
const LINE = /^\(globalThis\.SRV\|\|\(globalThis\.SRV=\{\}\)\)\["[^"]+"\]="[0-9a-f]+";\n/;
const line = (f, h) => `(globalThis.SRV||(globalThis.SRV={}))["${f}"]="${h}";\n`;
const lf = (s) => s.replace(/\r\n/g, '\n');
export const huella = (...d) => { const h = crypto.createHash('sha256'); for (const x of d) h.update(x); return h.digest('hex').slice(0, 8); };
/* huella del contenido, sin contar la propia línea del sello ni los finales de línea de Windows */
export const sello = (s) => huella(lf(s).replace(LINE, ''));

export function sellar(root, { write = true } = {}) {
  const at = (f) => path.join(root, f), read = (f) => fs.readFileSync(at(f), 'utf8'), todo = [];
  const text = new Map(), get = (f) => (text.has(f) ? text.get(f) : (text.set(f, read(f)), text.get(f)));
  const set = (f, s, why) => { if (s === get(f)) return; todo.push(`${f}: ${why}`); text.set(f, s); if (write) fs.writeFileSync(at(f), s); };

  const data = fs.readdirSync(at('models')).filter((f) => /(\.glb|_rig\.json|_fix\.json)$/.test(f)).sort();
  const av = huella(...data.flatMap((f) => [f, f.endsWith('.json') ? lf(read('models/' + f)) : fs.readFileSync(at('models/' + f))]));
  set('models/zmodel.js', get('models/zmodel.js').replace(/const AV='[^']*'/, `const AV='${av}'`), 'AV no es la huella de los modelos');
  const ver = /GAME_VER='([^']+)'/.exec(get('index.html'))[1];
  set('index.html', get('index.html').replace(/window\.GAME_VER_TAG='[^']*'/, `window.GAME_VER_TAG='${ver}'`), 'GAME_VER_TAG no es GAME_VER');

  const pages = fs.readdirSync(root).filter((f) => f.endsWith('.html')), files = new Set(pages.flatMap((p) => [...get(p).matchAll(TAG)].map((m) => m[2]))), seal = {};
  for (const f of files) {
    const s = get(f), nl = s.includes('\r\n') ? '\r\n' : '\n'; seal[f] = sello(s);
    const body = lf(s).replace(LINE, ''), full = line(f, seal[f]) + body;
    set(f, nl === '\n' ? full : full.replace(/\n/g, nl), 'su huella no es la de su contenido');
  }
  for (const p of pages) set(p, get(p).replace(TAG, (_, a, f, v, z) => `${a}${f}?v=${seal[f]}${z}`), 'algún ?v= no es la huella de su archivo');
  return todo;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const check = process.argv.includes('--check'), r = sellar(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), { write: !check });
  if (check && r.length) { console.error('Sin sellar (npm run sellar):\n  ' + r.join('\n  ')); process.exit(1); }
  console.log(check ? '[sellar] todo sellado' : `[sellar] ${r.length ? r.length + ' archivo(s) al día' : 'nada que cambiar'}`);
}
