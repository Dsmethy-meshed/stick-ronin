/* Dedos que se pierden y grulla sin fin (27 dic 2026, 02-DOCS/wiki/ftd/joystick-y-grulla.md).
   En iOS 27, Safari a veces no manda ni pointerup ni pointercancel al levantar un dedo: aquí se imita tirando esos avisos a la basura. */
import { open, checker } from './editor-page.mjs';
const T = checker(), O = await open(), p = await O.page('index.html', { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, store: {} });
/* __lose: 0 nada · 1 se pierden pointerup y pointercancel (iOS 27) · 2 también touchend y touchcancel */
await p.addInitScript(() => { window.__lose = 0; for (const [k, n] of [['pointerup', 1], ['pointercancel', 1], ['touchend', 2], ['touchcancel', 2]]) window.addEventListener(k, (e) => { if (window.__lose >= n) e.stopImmediatePropagation(); }, true); });
await p.reload(); await p.waitForFunction(() => window.__e, null, { timeout: 60000 });
await p.ev(`KGFX.full=false;KGskip=true;window.requestAnimationFrame=()=>0;startDojo();closeDojo();window.__run=n=>{for(let i=0;i<n;i++){zs.length=0;hitstop=slowT=0;step()}}`);
const cdp = await p.context().newCDPSession(p), on = new Map();
const send = (type) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [...on].map(([id, [x, y]]) => ({ id, x, y })) });
const down = async (id, x, y) => { on.set(id, [x, y]); await send('touchStart'); }, move = async (id, x, y) => { on.set(id, [x, y]); await send('touchMove'); await new Promise((r) => setTimeout(r, 60)); /* Chrome entrega el movimiento con retraso */ }, up = async (id) => { const [x, y] = on.get(id); on.delete(id); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [{ id, x, y }] }); };
const lose = (n) => p.ev(`window.__lose=${n}`), S = () => p.ev(`__run(2);return{joy:!!joy,look:!!look,x:+input.x.toFixed(2),atk:!!held.atk,see:$('joy').style.display,btn:$('bAtk').classList.contains('on')}`);
const at = (id) => p.ev(`const r=$('${id}').getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]`);
const clean = async () => { await lose(0); on.clear(); await send('touchCancel').catch(() => {}); await p.ev(`joy=look=null;$('joy').style.display='none';for(const k in held)held[k]=false;for(const k in keys)keys[k]=false;if(typeof FING!=='undefined')FING.clear();state='play';$('ov').style.display='none';hudShow(true);__run(2)`); };
const stick = async (id = 1) => { await down(id, 140, 250); await move(id, 190, 250); };
const bA = await at('bAtk');

await stick(); let a = await S(); await up(1); let b = await S();
T.ok(a.joy && Math.abs(a.x) > .8 && !b.joy && b.x === 0, 'el joystick anda y se suelta', [a, b]);

await clean(); await stick(); await lose(1); await up(1); a = await S(); await lose(0);
T.ok(!a.joy && a.x === 0 && a.see === 'none', 'aviso perdido: el joystick se suelta igual', a);
await down(5, 120, 240); await move(5, 70, 240); a = await S(); await up(5);
T.ok(a.joy && a.x < -.8, 'y el siguiente toque lo vuelve a coger', a);

await clean(); await stick(); await down(2, ...bA); await lose(1); await up(1); a = await S(); await lose(0); await up(2); b = await S();
T.ok(!a.joy && a.atk && !b.atk, 'aviso perdido con otro dedo atacando: se suelta solo el joystick', [a, b]);

await clean(); await down(2, ...bA); await lose(1); await up(2); a = await S();
T.ok(!a.atk && !a.btn, 'un botón tampoco se queda pulsado', a);

await clean(); await down(3, 560, 120); await move(3, 600, 120); await lose(1); await up(3); a = await S();
T.ok(!a.look, 'ni el dedo que gira la cámara', a);

await clean(); await stick(); for (let i = 0; i < 4; i++) { await down(2, ...bA); await up(2); await down(3, 560, 120); await move(3, 580, 130); await up(3); } a = await S(); await move(1, 90, 250); b = await S(); await up(1);
T.ok(a.joy && a.x > .8 && b.x < -.8, 'atacar y girar la cámara no sueltan un joystick que sí tiene el dedo encima', [a, b]);

/* si tampoco llegan los avisos de dedos, quedan la pausa y salir de la página */
for (const [n, js] of [['abrir el menú', `pauseGame();const j=!!joy;resumeGame();return j`], ['salir del navegador', `Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'));delete document.hidden;return !!joy`], ['perder la ventana', `window.dispatchEvent(new Event('blur'));return !!joy`]]) {
  await clean(); await stick(); await lose(2); await up(1); const s = await S(), j = await p.ev(js); a = await S(); await lose(0);
  T.ok(s.joy && !j && !a.joy && a.x === 0, n + ' lo suelta aunque se pierdan todos los avisos', [s, j, a]);
}
await clean(); await p.ev(`keys.r=held.atk=true;window.dispatchEvent(new Event('blur'))`); a = await S();
T.ok(a.x === 0 && !a.atk, 'en PC, cambiar de ventana suelta las teclas', a);

/* cruceta del mando pulsada al abrir un menú y soltada dentro */
await clean();
const G = await p.ev(`const g=b=>({id:'prueba',mapping:'standard',connected:true,index:0,axes:[0,0,0,0],buttons:Array.from({length:17},(_,i)=>({pressed:b.includes(i),value:b.includes(i)?1:0}))}),r=[];pollPad0(g([]));pollPad0(g([15]));__run(2);r.push(+input.x.toFixed(2));pauseGame();pollPad0(g([15]));pollPad0(g([]));resumeGame();pollPad0(g([]));__run(2);r.push(+input.x.toFixed(2));pollPad0(null);return r`);
T.ok(G[0] > .8 && G[1] === 0, 'la cruceta del mando tampoco se queda pulsada tras un menú', G);

/* ===== grulla ===== */
await clean();
await p.ev(`window.__fly=r=>{NET.on=false;resetGame();TRAIN={god:true,freeze:false,slot:0};state='play';RUN.wpn[0]=genWeapon('ofuda');RUN.wpn[0].rar=r;wIdx=0;refreshSM();__run(10);press('dash');__run(1);if(!P.crane)throw Error('no monta')};
window.__left=(max=12)=>{let t=0;while(P.crane&&t<max){__run(1);t+=DT}return+t.toFixed(1)}`);
const C = await p.ev(`return[0,1,2,3].map(r=>{__fly(r);return __left()})`);
T.ok(C[0] === 2 && C[1] === 3 && C[2] === 4.5 && C[3] >= 12, 'la grulla dura lo de su rareza', C);
const D = await p.ev(`return[()=>{pauseGame();resumeGame()},()=>{openDojo();closeDojo()},()=>{openDojo();RUN.wpn[0].rar=3;closeDojo()},()=>{openDojo();dojoShin();closeDojo()},()=>{openDojo();RUN.wpn[0]=genWeapon('ofuda');RUN.wpn[0].rar=3;closeDojo()}].map(f=>{__fly(0);__run(30);f();return __left()})`);
T.ok(D.every((t) => Math.abs(t - 1.5) < .11), 'abrir el menú a medio vuelo no la alarga, ni subiendo el arma a legendaria', D);
const L = await p.ev(`__fly(3);__run(30);openDojo();RUN.wpn[0].rar=0;closeDojo();return __left()`);
T.ok(Math.abs(L - 1.5) < .11, 'y si el arma baja a común, tampoco se queda sin fin', L);
const N = await p.ev(`__fly(0);NET.on=true;try{__run(30);pauseGame();__run(300);const m=state;resumeGame();return[m,__left()]}finally{NET.on=false}`);
T.ok(N[0] === 'pause' && N[1] < .1, 'en una sala, con el menú abierto el tiempo sigue contando', N);

const X = await p.ev(`return window.__errs.n`); T.ok(X === 0 && !O.errs.length, 'sin errores', [X, O.errs]);
await O.close(); T.end();
