(globalThis.SRV||(globalThis.SRV={}))["anim-sync.js"]="0b73b03e";
/* Animaciones guardadas en GitHub (29 nov 2026). Lo comparten index.html y editor.html.
   Lee la carpeta animaciones/ de la rama dev (repositorio público: sin claves) y funde los archivos por orden de fecha: gana el último.
   Guarda en el navegador lo ya leído, así sin conexión o con la API saturada se sigue usando lo último que se vio. */
window.ANSY = (() => {
  const REPO = 'Dsmethy-meshed/stick-ronin', BR = 'dev', DIR = 'animaciones', KEY = 'anim_repo_v1', J = ['head', 'neck', 'pel', 'hL', 'hR', 'fL', 'fR'];
  const VALID_W = new Set(['katana', 'ryusui', 'maza', 'nito', 'odachi', 'naginata', 'tekko', 'kudaki', 'kusarigama', 'ofuda', 'kama', 'tanegashima', 'yumi', 'shuriken', 'none']);
  const num3 = v => Array.isArray(v) && v.length === 3 && v.every(n => typeof n === 'number' && isFinite(n));
  const EASE = ['lin', 'in', 'out', 'inout', 'out4', 'step'];
  /* solo deja pasar datos de animación con la forma correcta y armas activas del juego */
  const ok = a => a && typeof a.name === 'string' && a.name.length <= 80 && !/[<>"'`&]/.test(a.name) && VALID_W.has(a.weapon || '') && (a.slot === 'none' || /^[a-z0-9]{1,8}$/.test(a.slot || '') || (/^[a-z]{1,16}:[a-z0-9]{1,8}$/.test(a.slot || '') && VALID_W.has(a.slot.split(':')[0])))
    && +a.dur > 0 && +a.dur <= 20 && Array.isArray(a.keys) && a.keys.length > 0 && a.keys.length < 400 && a.keys.every(k => k && isFinite(k.t) && EASE.includes(k.ease || 'inout') && k.p && J.every(j => num3(k.p[j])))
    && (a.hits === undefined || Array.isArray(a.hits) && a.hits.length < 40 && a.hits.every(h => h && isFinite(h.s) && isFinite(h.e) && isFinite(h.r))) && (a.fx === undefined || Array.isArray(a.fx) && a.fx.length < 60 && a.fx.every(e => e && isFinite(e.t) && /^[a-z]{1,12}$/.test(e.type || '')))
    && [a.phys, a.layer].every(o => o === undefined || o && typeof o === 'object' && !Array.isArray(o) && Object.keys(o).length < 20 && Object.entries(o).every(([k, v]) => /^[a-z]{1,8}$/i.test(k) && (typeof v === 'boolean' || typeof v === 'number' && isFinite(v) && Math.abs(v) <= 50)));
  const core = a => JSON.stringify([a.slot, a.weapon, a.dur, a.keys, a.hits, a.fx, !!a.live, ...(a.phys ? [a.phys] : []), ...(a.layer && a.layer.u ? [a.layer] : [])]); /* física y mezcla: solo cuentan si las has puesto tú */
  let C = {}; try { C = JSON.parse(localStorage.getItem(KEY) || '{}') || {} } catch (e) { }
  if (!C.files) C.files = {};
  const merge = () => { const m = {}; for (const f of Object.keys(C.files).sort()) for (const a of C.files[f].anims || []) if (ok(a)) m[a.name] = a; return m };
  let M = merge(), last = null, fresh = false; /* fresh: GitHub ha contestado bien esta vez */
  const get = async (u, ms) => { const c = new AbortController(), t = setTimeout(() => c.abort(), ms); try { const r = await fetch(u, { signal: c.signal, cache: 'no-store' }); return r } finally { clearTimeout(t) } };
  async function load(force) {
    if (last && !force) return last;
    last = (async () => {
      try {
        const r = await get(`https://api.github.com/repos/${REPO}/contents/${DIR}?ref=${BR}`, 6000); if (!r.ok) return M;
        const L = (await r.json()).filter(f => f && f.type === 'file' && /^anim-[0-9-]{8,30}( \(\d+\))?\.json$/.test(f.name)), N = {};
        for (const f of L) { const c = C.files[f.name]; if (c && c.sha === f.sha) { N[f.name] = c; continue } try { const q = await get(`https://raw.githubusercontent.com/${REPO}/${BR}/${DIR}/${encodeURIComponent(f.name)}?s=${f.sha}`, 8000), d = await q.json(); N[f.name] = { sha: f.sha, anims: (Array.isArray(d.anims) ? d.anims : []).filter(ok) } } catch (e) { if (e instanceof SyntaxError) N[f.name] = { sha: f.sha, anims: [] }; else if (c) N[f.name] = c } }
        C.files = N; try { localStorage.setItem(KEY, JSON.stringify(C)) } catch (e) { }
        M = merge(); fresh = Object.keys(N).length === L.length;
      } catch (e) { }
      return M;
    })(); return last;
  }
  const stamp = () => { const d = new Date(), z = n => String(n).padStart(2, '0'); return d.getUTCFullYear() + z(d.getUTCMonth() + 1) + z(d.getUTCDate()) + '-' + z(d.getUTCHours()) + z(d.getUTCMinutes()) + z(d.getUTCSeconds()) };
  return { load, core, ok, get map() { return M }, get fresh() { return fresh }, fileName: () => 'anim-' + stamp() + '.json', uploadUrl: `https://github.com/${REPO}/upload/${BR}/${DIR}` };
})();
