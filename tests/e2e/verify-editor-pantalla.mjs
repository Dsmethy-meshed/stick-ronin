/* r1-5: más muñeco y menos botones, como en el boceto que aprobó Daniel (02-DOCS/raw/bocetos/2026-12-23-editor.png).
   Nada cortado, tapado ni montado en vertical, tumbado, móviles pequeños y PC; y no se pierde ninguna función.
   node tests/e2e/verify-editor-pantalla.mjs */
import { open, checker } from './editor-page.mjs';
const { ok, end } = checker(), O = await open();
/* todo botón visible: entero en la pantalla, dentro de quien lo recorta, tocable en su centro y de tamaño de dedo. Las tiras que se deslizan se miran aparte */
const LOOK = `const W=innerWidth,H=innerHeight,bad=[],boxes=[];
 for(const b of document.querySelectorAll('#app button,#app a,#app input[type=range]')){if(b.closest('.strip,#panel,#sbBar')||!b.checkVisibility())continue;const r=b.getBoundingClientRect();if(!r.width)continue;const n=b.id||b.textContent.trim();
  if(r.left<-.5||r.top<-.5||r.right>W+.5||r.bottom>H+.5)bad.push(n+' fuera');
  for(let p=b.parentElement;p&&p.id!=='app';p=p.parentElement){if(getComputedStyle(p).overflow==='visible')continue;const q=p.getBoundingClientRect();if(r.bottom>q.bottom+1||r.right>q.right+1||r.top<q.top-1||r.left<q.left-1){bad.push(n+' cortado por '+(p.id||p.className));break}}
  const e=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);if(!e||!(b===e||b.contains(e)))bad.push(n+' tapado por '+(e&&(e.id||e.className)));
  if(b.tagName!=='INPUT'&&(r.height<34||r.width<32))bad.push(n+' pequeño '+Math.round(r.width)+'x'+Math.round(r.height))}
 const F=['railL','axg','railR','moBar','apFloat','selLabel','sbBar','moreBox','actBadge'].map(i=>[i,$(i)]).filter(([i,e])=>e&&e.checkVisibility()&&getComputedStyle(e).display!=='none').flatMap(([i,e])=>{const L=['axg','selLabel','moreBox','sbBar','actBadge'].includes(i)?[e]:[...e.children].filter(c=>c.checkVisibility());return L.map(c=>[i,c.getBoundingClientRect()])}).filter(x=>x[1].width);
 for(let i=0;i<F.length;i++)for(let j=i+1;j<F.length;j++){const a=F[i][1],b=F[j][1];if(F[i][0]!==F[j][0]&&a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1)bad.push(F[i][0]+' encima de '+F[j][0])}
 const v=$('view').getBoundingClientRect(),c=cv.getBoundingClientRect();return{bad,pct:Math.round(v.width*v.height/W/H*100),fit:Math.abs(c.width-v.width)<2&&Math.abs(c.height-v.height)<2,sx:document.documentElement.scrollWidth>W}`;
const KEEP = ['bZp', 'bZm', 'bOnion', 'bPath', 'bChain', 'bAutoPose', 'bGuides', 'bGizmo', 'bCenter', 'bPan', 'bGit', 'bFull'];
for (const [n, w, h, min] of [['vertical', 412, 915, 70], ['vertical pequeño', 360, 640, 60], ['tumbado', 915, 412, 65], ['tumbado pequeño', 740, 340, 55], ['tumbado grande', 1000, 430, 65], ['PC', 1366, 768, 45]]) {
  const pc = n === 'PC', E = await O.page('editor.html', { viewport: { width: w, height: h }, ...(pc ? {} : { hasTouch: true, isMobile: true }) }), hit = (s) => (pc ? E.click(s, { timeout: 2000 }) : E.tap(s, { timeout: 2000 })).catch((e) => { throw Error(n + ': no se puede tocar ' + s + '\n' + e.message.slice(0, 300)); }), see = async () => { await E.waitForTimeout(160); return E.ev(LOOK); };
  await E.ev(`selectAnim(lib.anims.findIndex(a=>a.slot==='k3'))`);
  let s = await see(); ok(!s.bad.length && s.pct >= min && s.fit && !s.sx, `${n}: el muñeco ocupa el ${s.pct} % y no hay nada cortado, tapado ni montado`, s);
  const rail = await E.ev(`return[...document.querySelectorAll('.rail button,.rail a')].filter(b=>b.checkVisibility()).map(b=>b.id).join()`); ok(rail === 'bGzMode,bPoles,bPhys,bMore,bPlayGame', `${n}: solo cinco botones sobre el muñeco`, rail);
  /* de la cabeza a los pies, en todos los golpes de la katana */
  const BODY = `const out=[];for(const s of['k1','k2','k3']){selectAnim(lib.anims.findIndex(a=>a.slot===s));for(const k of A().keys){T=k.t;refreshKeyUI();updateSelLabel();render();const fr=frameData(A(),T),v=$('view').getBoundingClientRect();for(const h of['head','neck','pel','fL','fR']){const p=screenOf(handlePos(fr,h)),e=document.elementFromPoint(p[0],p[1]);if(e!==cv)out.push(s+' '+k.t+' '+h+' '+p.map(Math.round)+' '+(e?e.id||e.textContent.slice(0,12):'fuera'));const b=$('actBadge'),q=b.getBoundingClientRect();if(q.width&&p[0]>q.left&&p[0]<q.right&&p[1]>q.top&&p[1]<q.bottom)out.push(s+' '+k.t+' '+h+' bajo el cartel')}}}return out`;
  const hid = await E.ev(BODY); ok(!hid.length, `${n}: se ve el cuerpo entero, sin botones encima`, hid.slice(0, 6));
  /* Más */
  await hit('#bMore'); s = await see(); const seen = await E.ev(`const m=$('moreBox');return{all:${JSON.stringify(KEEP)}.filter(i=>!(m.contains($(i))&&$(i).checkVisibility())),scroll:m.scrollHeight>m.clientHeight+1}`);
  ok(!seen.all.length && !seen.scroll && !s.bad.filter((x) => !/bPlayGame|railR|axg|moBar|bStill|bMix|selLabel|bPoles|bPhys|bGzMode/.test(x)).length, `${n}: «Más» enseña los doce de una vez`, { ...seen, bad: s.bad });
  const on0 = await E.ev(`return $('bOnion').classList.contains('on')`); await hit('#bOnion'); ok((await E.ev(`return $('bOnion').classList.contains('on')&&1||0`)) !== +on0 && (await E.ev(`return $('moreBox').checkVisibility()`)), `${n}: lo que se enciende y se apaga no cierra «Más»`);
  await hit('#bOnion'); await hit('#bMore'); ok(!(await E.ev(`return $('moreBox').checkVisibility()`)), `${n}: y otro toque lo cierra`);
  if (n === 'vertical') {
    const V = { bPath: 'showPath', bGuides: 'showGuides', bGizmo: 'showGizmo', bAutoPose: 'useAutoPose', bChain: 'chainMode', bOnion: 'onion', bPan: 'panMode' }, dead = [], open = async (on) => { if ((await E.ev(`return !$('moreBox').hidden`)) !== on) await hit('#bMore'); };
    for (const i in V) { const a = await E.ev('return ' + V[i]); await open(true); await hit('#' + i); if ((await E.ev('return ' + V[i])) === a) dead.push(i); }
    ok(!dead.length, 'cada interruptor de «Más» hace lo suyo', dead); ok(await E.ev(`return $('moreBox').hidden&&$('bMore').classList.contains('on')`), 'con «Paneo» puesto, «Más» se queda marcado');
    await open(true); await hit('#bPan'); ok(!(await E.ev(`return $('bMore').classList.contains('on')`)), 'y al quitarlo se apaga');
    await open(true); await hit('#bGit'); ok(await E.ev(`return !$('gitBox').hidden&&$('moreBox').hidden`), '«GitHub» abre su ventana'); await hit('#gbX');
    const q = await E.ev(`const r=$('axg').getBoundingClientRect(),z=axHit.find(p=>p.n==='Z'&&p.sg>0);return[r.left+z.x,r.top+z.y,r.left+42,r.top+42]`); await E.touchscreen.tap(q[0], q[1]); const th = await E.ev('return orb.th'); await E.touchscreen.tap(q[2], q[3]);
    ok(th === 0 && (await E.ev('return orb.th===VIEWS.free.th&&orb.ph===VIEWS.free.ph')), 'los ejes: tocar uno mira desde ahí y el centro vuelve a la vista libre', th);
    for (const i of Object.keys(V).slice(0, 6)) await E.ev(`$('${i}').click()`);
  }
  /* pestañas: sube y se va */
  if (!pc) {
    ok(!(await E.ev(`return $('panel').checkVisibility()`)), `${n}: empieza sin panel`);
    const no = []; for (const t of ['pose', 'phys', 'col', 'fx', 'anim']) { await hit(`nav [data-tab="${t}"]`); s = await see(); const p = await E.ev(`const r=$('panel').getBoundingClientRect();return{v:$('panel').checkVisibility(),h:Math.round(r.height),w:Math.round(r.width),tab}`); if (!(p.v && p.tab === t && p.h > 100 && p.w > 240 && s.pct >= 28 && s.fit && !s.bad.length)) no.push({ t, p, s }); }
    ok(!no.length, `${n}: las cinco pestañas abren su panel y el muñeco sigue a la vista (${s.pct} %)`, no);
    await hit('nav [data-tab="anim"]'); s = await see(); const c = await E.ev(`return{v:$('panel').checkVisibility(),tab}`); ok(!c.v && c.tab === 'pose' && s.pct >= min, `${n}: tocar la misma pestaña lo cierra y sigues editando`, { c, s });
  } else ok(await E.ev(`return $('panel').checkVisibility()`), 'PC: el panel siempre está abierto');
  /* arma y animación en una fila */
  const row = await E.ev(`const r=i=>$(i).getBoundingClientRect();return{h:r('lib').height,w:$('bWpn').textContent.trim(),n:$('aStrip').querySelector('.on').textContent}`); ok(row.h <= 56 && row.w === 'Katana' && !/Katana/.test(row.n), `${n}: arma y animaciones en una sola fila`, row);
  await hit('#bWpn'); await E.waitForTimeout(80); await E.ev(`$('wStrip').querySelector('[data-w="kama"]').scrollIntoView({inline:'center'})`); await hit('#wStrip [data-w="kama"]'); await E.waitForTimeout(80);
  const wp = await E.ev(`return{w:$('bWpn').textContent.trim(),s:$('wStrip').checkVisibility(),a:$('aStrip').checkVisibility(),k:A().weapon}`); ok(wp.w === 'Kama' && !wp.s && wp.a && wp.k === 'kama', `${n}: tocar el arma enseña las demás y elegir una vuelve a sus animaciones`, wp);
  /* corriendo y con un punto elegido */
  await hit('#bMix'); s = await see(); ok(!s.bad.length, `${n}: corriendo, nada tapado`, s.bad); await hit('#bStill');
  const p = await E.ev(`render();return screenOf(handlePos(frameData(A(),T),'hR'))`); await (pc ? E.mouse.click(p[0], p[1]) : E.touchscreen.tap(p[0], p[1])); s = await see(); ok(!s.bad.length && (await E.ev('return selJ')) !== null, `${n}: con un punto elegido, nada tapado`, s.bad);
  await E.context().close();
}
ok(!O.errs.length, 'sin errores de página', O.errs.slice(0, 3)); await O.close(); end();
