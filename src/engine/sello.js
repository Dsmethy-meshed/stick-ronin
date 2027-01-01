/* El juego no arranca con archivos de versiones distintas (SRSELLO; Sentry, 1 ene 2027).
   githack (el enlace de pruebas) y la caché del navegador renuevan cada archivo por su cuenta, y githack no hace caso al ?v=: llegaba un index.html nuevo con un motor
   de horas antes y saltaban errores como «DEF[id] is not a function». Ahora cada archivo declara en su primera línea la huella de su contenido (window.SRV) y las páginas
   piden esa misma huella en su ?v=; las dos cosas las escribe scripts/sellar.mjs. Este archivo va el último, justo antes del código de la página, y las compara:
   - githack: salta al mismo juego por su número de confirmación (/usuario/repo/<confirmación>/), donde todos los archivos son del mismo momento. Mismo dominio, mismos datos guardados.
   - github.io, o si GitHub no contesta: los pide otra vez sin caché y recarga, como mucho LIM veces; después arranca con lo que haya y Sentry recibe la etiqueta «mezcla».
   window.SRPARA = la página no debe arrancar (se va a recargar). En local solo avisa por consola. Ficha: 02-DOCS/wiki/ftd/errores-sentry.md */
export const LIM = 5, WAIT = [0, 3, 8, 15, 20], FRESH = 6e5, KEY = 'sr_mezcla', KEYR = 'sr_rama', SHA = /^[0-9a-f]{40}$/;

/* lo que pide la página: [[archivo, huella]] */
export const wanted = (srcs) => srcs.map((s) => /^([^?#:]+\.js)\?v=([0-9a-f]{8})$/.exec(s || '')).filter(Boolean).map((m) => [m[1], m[2]]);
/* los que no han llegado o son de otra versión */
export const mixed = (want, have) => want.filter(([f, v]) => !have || have[f] !== v);
/* dirección de githack partida en trozos, o null */
export function hack(host, pathname) {
  const m = /(^|\.)githack\.com$/.test(host) && /^\/([^/]+)\/([^/]+)\/([^/]+)\/(.*)$/.exec(pathname);
  return m ? { user: m[1], repo: m[2], ref: m[3], file: m[4], pinned: SHA.test(m[3]) } : null;
}
/* la misma página en otra rama o confirmación; `rama` en la dirección dice de dónde se vino */
export function at(h, ref, search, hash, rama) {
  const q = new URLSearchParams(search); q.delete('rama'); if (rama) q.set('rama', rama); const s = q.toString();
  return `/${h.user}/${h.repo}/${ref}/${h.file}${s ? '?' + s : ''}${hash || ''}`;
}

/* aviso a pantalla completa, sin depender del resto del juego */
export function notice(D, title, sub) {
  let e = D.getElementById('srAviso');
  if (!e) {
    e = D.createElement('div'); e.id = 'srAviso'; e.setAttribute('role', 'alert');
    e.style.cssText = 'position:fixed;inset:0;z-index:2147483000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:24px;box-sizing:border-box;background:#e8e1d4;color:#141210;text-align:center;font:600 22px/1.3 system-ui,sans-serif';
    const b = D.createElement('div'), t = D.createElement('div'), s = D.createElement('div');
    b.style.cssText = 'width:56px;height:5px;border-radius:3px;background:#c8102e'; s.style.cssText = 'font-weight:400;font-size:16px;max-width:340px';
    e.append(b, t, s); (D.body || D.documentElement).appendChild(e);
  }
  e.children[1].textContent = title; e.children[2].textContent = sub || '';
  return e;
}

export function start(W) {
  const D = W.document, L = W.location, h = hack(L.hostname, L.pathname), live = !!h || /(^|\.)github\.io$/.test(L.hostname);
  const want = wanted([...D.scripts].map((s) => s.getAttribute('src'))), bad = mixed(want, W.SRV), names = bad.map((b) => b[0]).join(', ');
  if (!live) { if (bad.length) console.warn('[sello] archivos cambiados sin sellar: ' + names + ' → npm run sellar'); return 'local'; }
  let ss = null; try { ss = W.sessionStorage; ss.setItem(KEY + '_', '1'); ss.removeItem(KEY + '_'); } catch (_) { ss = null; }/* sin él no se pueden contar los intentos: no se recarga */
  const rama = new URLSearchParams(L.search).get('rama');
  if (ss && h && h.pinned && rama) {
    /* solo se entra a una confirmación desde el salto de abajo. Al recargar o abrir un enlace guardado, otra vez por la rama: si no, se quedaría en esa versión para siempre */
    if (ss.getItem(KEYR) === h.ref) ss.removeItem(KEYR);
    else { W.SRPARA = 'rama'; L.replace(at(h, encodeURIComponent(rama), L.search, L.hash)); return 'rama'; }
  }
  if (!bad.length) { if (ss) ss.removeItem(KEY); return 'ok'; }
  let n = 0; try { const o = JSON.parse(ss.getItem(KEY)); if (o && Date.now() - o.t < FRESH) n = o.n; } catch (_) { /* primer intento */ }
  if (!ss || n >= LIM) { if (ss) ss.removeItem(KEY); W.SRMAL = names.slice(0, 190); console.warn('[sello] arranca con archivos de otra versión: ' + names); return 'tope'; }
  ss.setItem(KEY, JSON.stringify({ n: n + 1, t: Date.now() }));
  W.SRPARA = names; notice(D, 'Actualizando el juego…', 'Sigue solo en unos segundos.');
  const again = () => W.setTimeout(() => {
    const get = (u) => W.fetch(u, { cache: 'reload' }).then((r) => r.arrayBuffer()).catch(() => {});
    Promise.all([get(L.href), ...bad.map(([f, v]) => get(f + '?v=' + v))]).then(() => L.reload());
  }, WAIT[n] * 1000);
  if (!h || h.pinned) { again(); return 'recarga'; }
  const ab = new AbortController(), to = W.setTimeout(() => ab.abort(), 8000);
  W.fetch(`https://api.github.com/repos/${h.user}/${h.repo}/commits/${h.ref}`, { headers: { Accept: 'application/vnd.github.sha' }, signal: ab.signal }).then((r) => r.text()).then((t) => {
    W.clearTimeout(to); const sha = t.trim(); if (!SHA.test(sha)) throw new Error('sin confirmación');
    ss.setItem(KEYR, sha); L.replace(at(h, sha, L.search, L.hash, h.ref));
  }).catch(again);
  return 'salto';
}

if (typeof window !== 'undefined' && window.document) { window.SRSELLO = { notice: (t, s) => notice(document, t, s) }; start(window); }
