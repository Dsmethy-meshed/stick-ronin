/* r1-2, r1-3 y r1-4: tocar un punto no lo mueve, se puede elegir entre puntos amontonados y no se pierde ningún cambio.
   Con toques de verdad (pantalla táctil, 412×915). node tests/e2e/verify-editor-toques.mjs */
import { open, checker } from './editor-page.mjs';

const { ok, end } = checker(), O = await open(), E = await O.page('editor.html', { hasTouch: true, isMobile: true }), cdp = await E.context().newCDPSession(E);
const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) }), wait = (ms) => E.waitForTimeout(ms);
const at = (h) => E.ev(`render();return screenOf(handlePos(frameData(A(),T),${JSON.stringify(h)})).slice(0,2)`), st = () => E.ev('return{sel:selJ,keys:JSON.stringify(A().keys),n:A().keys.length,undo:undo.length,label:$("selLabel").textContent}');
const load = async (slot, t, more = '') => { await E.ev(`selectAnim(lib.anims.findIndex(a=>a.slot==='${slot}'));undo=[];redo=[];T=${t};useAutoPose=false;showGizmo=false;Object.assign(orb,VIEWS.free,{r:3.3});${more};refreshKeyUI();render()`); await wait(80); };
const tap = async (x, y, j = 0) => { await touch('touchStart', [[x, y]]); if (j) { await touch('touchMove', [[x + j * 0.6, y]]); await touch('touchMove', [[x + j * 0.8, y + j * 0.6]]); } await touch('touchEnd', []); await wait(40); };

/* 1) un toque con temblor */
await load('k1', 0.05); const a0 = await st(), h0 = await at('hL'); await tap(h0[0], h0[1], 5); const a1 = await st();
ok(a1.sel === 'hL', 'tocar un punto lo elige', a1.sel);
ok(a1.keys === a0.keys && a1.undo === 0, 'un toque con 5 px de temblor no mueve nada ni crea una clave', { claves: [a0.n, a1.n], deshacer: a1.undo });
/* también con las flechas y los anillos del punto elegido */
for (const mode of ['move', 'rot']) {
  await load('k1', 0.05, `showGizmo=true;gzMode='${mode}';selJ='hL'`); const p = await E.ev(`render();if('${mode}'==='rot'){for(let i=0;i<3;i++)for(const w of ringPts(i)){const s=screenOf(w);if(pickRing(s[0],s[1])>=0)return[s[0],s[1]]}return null}for(let i=0;i<3;i++){const s=screenOf(add3(gzState.p,mul3(gzState.ax[i],gzState.len*.8)));if(pickGizmo(s[0],s[1])>=0)return[s[0],s[1]]}return null`), b0 = await st();
  if (p) await tap(p[0], p[1], 5); const b1 = await st(); ok(!!p && b1.keys === b0.keys, `un toque en ${mode === 'rot' ? 'un anillo' : 'una flecha'} tampoco mueve nada`, { p, n: [b0.n, b1.n] });
}
/* 2) arrastrar: el punto conserva su distancia al dedo */
await load('k1', 0); const p0 = await at('hR'), f0 = [p0[0] + 9, p0[1] + 7];
await touch('touchStart', [f0]); await touch('touchMove', [[f0[0] - 12, f0[1]]]); const m1 = await at('hR'); await touch('touchMove', [[f0[0] - 42, f0[1] - 20]]); const m2 = await at('hR'); await touch('touchEnd', []); await wait(40);
ok(Math.abs(m1[1] - p0[1]) < 2 && m1[0] - p0[0] <= 0.5 && m1[0] - p0[0] > -13, 'al empezar a arrastrar, el punto no salta al dedo', m1.map((v, i) => +(v - p0[i]).toFixed(1)));
ok(Math.hypot(m2[0] - m1[0] + 30, m2[1] - m1[1] + 20) < 4, 'y luego se mueve lo mismo que el dedo', m2.map((v, i) => +(v - m1[i]).toFixed(1)));
const a2 = await st(); ok(a2.undo === 1, 'el arrastre cuenta como un solo cambio', a2.undo);

/* 3) puntos amontonados: tajo frontal en 0,108 s, con la cámara algo alejada (el muñeco se ve más grande desde r1-5) */
await load('k1', 0.108, 'orb.r=6'); const c = await E.ev(`render();const f=frameData(A(),T);let b=null;for(const x of['pel','hL','hR','neck','chest'])for(const y of['pel','hL','hR','neck','chest'])if(x<y){const p=screenOf(handlePos(f,x)),q=screenOf(handlePos(f,y)),d=Math.hypot(p[0]-q[0],p[1]-q[1]);if(!b||d<b.d)b={d,x,y,p:[(p[0]+q[0])/2,(p[1]+q[1])/2]}}return b`);
const seen = [], ks = (await st()).keys; for (let i = 0; i < 6; i++) { await tap(c.p[0], c.p[1], 2); seen.push((await st()).sel); }
ok(c.d < 12, `hay dos puntos a ${c.d.toFixed(1)} px: ${c.x} y ${c.y}`);
ok(seen.includes(c.x) && seen.includes(c.y), 'volver a tocar en el mismo sitio pasa al siguiente punto', seen);
ok((await st()).keys === ks, 'y elegir no cambia la animación');
/* el elegido es el que se arrastra, aunque otro esté más cerca del dedo */
for (let i = 0; i < 8 && (await st()).sel !== c.x; i++) await tap(c.p[0], c.p[1]);
const sel = (await st()).sel, y0 = await at(c.y); await touch('touchStart', [c.p]); await touch('touchMove', [[c.p[0] + 12, c.p[1]]]); await touch('touchMove', [[c.p[0] + 40, c.p[1]]]); await touch('touchEnd', []); await wait(40);
const r = await st(); ok(sel === c.x && r.sel === sel && r.keys !== ks, `se arrastra el elegido (${c.x})`, r.sel);
const big = await E.ev(`const s=getComputedStyle($('selLabel'));return{t:$('selLabel').textContent,px:parseFloat(s.fontSize)}`); ok(big.px >= 15, 'el nombre del punto elegido se ve en grande', big);
/* con los puntos de codos y rodillas a la vista, los del cuerpo mandan */
await load('k1', 0); const main = await E.ev(`render();const f=frameData(A(),T),o=[];for(const h of ['hL','hR','fL','fR','head']){const s=screenOf(handlePos(f,h));o.push([h,s[0],s[1]])}return{o,poles:showPoles,vis:$('bPoles').getBoundingClientRect().right<=innerWidth}`);
ok(main.poles && main.vis, 'los puntos de codos y rodillas vienen puestos y su botón está a la vista');
let good = 0; const miss = []; for (const [h, x, y] of main.o) { await E.ev('selJ=null'); await tap(x, y); await wait(20); const s = (await st()).sel; if (s === h) good++; else miss.push([h, s, Math.round(x), Math.round(y)]); } ok(good === main.o.length, 'tocar justo en una mano, un pie o la cabeza elige ese punto', miss);

/* 4) segundo dedo a mitad de un arrastre */
await load('k1', 0); const q0 = await at('hR'), before = await st();
await touch('touchStart', [q0]); await touch('touchMove', [[q0[0] - 14, q0[1]]]); await touch('touchMove', [[q0[0] - 40, q0[1] - 10]]); await touch('touchStart', [[q0[0] - 40, q0[1] - 10], [300, 380]]); await touch('touchMove', [[q0[0] - 40, q0[1] - 10], [310, 390]]); await touch('touchEnd', []); await wait(60);
const s2 = await st(), saved = await E.ev(`return JSON.stringify(JSON.parse(localStorage.getItem('animeditor_v1')).anims[lib.cur].keys)`);
ok(s2.keys !== before.keys && saved === s2.keys && s2.undo === 1, 'apoyar un segundo dedo guarda lo que llevabas movido', { deshacer: s2.undo, guardado: saved === s2.keys });
await E.ev(`$('bUndo').click()`); ok((await st()).keys === before.keys, 'y se puede deshacer');
/* 5) los puntos fijados no se olvidan */
await load('k1', 0, `useAutoPose=true;selJ='hL';updateSelLabel()`); await E.ev(`$('afLock').click()`); const fx = () => E.ev(`return[...apActiveOf(A().keys[0])].join()`);
ok((await fx()) === 'hL', 'fijar un punto'); await E.ev(`selJ='head';updateSelLabel();$('afLock').click();$('bUndo').click()`); ok((await fx()) === 'hL', 'deshacer quita solo el último fijado', await fx());
await E.reload(); await E.waitForFunction(() => window.__e); await E.ev(`selectAnim(lib.anims.findIndex(a=>a.slot==='k1'))`); ok((await fx()) === 'hL', 'los puntos fijados siguen al volver a abrir el editor', await fx());
/* 6) deshacer redibuja la línea de tiempo */
await load('k1', 0.09); const pic = () => E.ev(`return tlc.toDataURL()`), i0 = await pic(); await E.ev(`$('bAddK').click()`); const i1 = await pic(); await E.ev(`$('bUndo').click();$('bPrevK').onclick&&0`); const i2 = await pic();
ok(i0 !== i1 && i1 !== i2, 'deshacer vuelve a dibujar la línea de tiempo');
ok(!O.errs.length, 'sin errores de página', O.errs.slice(0, 3));
await O.close(); end();
