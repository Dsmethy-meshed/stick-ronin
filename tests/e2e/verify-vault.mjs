/* Saltar obstáculos pequeños (0,5-1,35 m) apoyando una mano, en el juego real: mano izquierda y mano derecha.
   node tests/e2e/verify-vault.mjs    VER=1 detalle de cada salto */
import { chromium } from 'playwright-core';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { findChrome, noNet } from './chrome.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const MIME = { html: 'text/html; charset=utf-8', js: 'application/javascript', json: 'application/json', wasm: 'application/wasm' };
const srv = http.createServer((q, r) => {
  const p = decodeURIComponent(q.url.split('?')[0]), f = path.join(root, p === '/' ? 'index.html' : p);
  fs.readFile(f, (e, d) => {
    if (e) { r.writeHead(404); r.end(); return; }
    if (f.endsWith('index.html')) { const s = d.toString(), i = s.lastIndexOf('requestAnimationFrame(frame)'); d = s.slice(0, i) + 'window.__e=x=>eval(x);' + s.slice(i); }
    r.writeHead(200, { 'content-type': MIME[f.split('.').pop()] || 'application/octet-stream' }); r.end(d);
  });
});
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const b = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--use-gl=angle', '--enable-webgl', '--ignore-gpu-blocklist'] });
let bad = 0; const ok = (c, m, x) => { if (!c) bad++; console.log((c ? '✓ ' : '✗ ') + m + (c ? '' : ' ' + JSON.stringify(x))); };
const p = await (await b.newContext({ viewport: { width: 360, height: 360 } })).newPage(); await noNet(p);
p.on('pageerror', (e) => ok(false, 'error de página: ' + e.message));
await p.addInitScript(() => { localStorage.setItem('stickronin_name', 'Prueba'); localStorage.setItem('stickronin_fjtip', '1'); });
await p.goto(`http://127.0.0.1:${srv.address().port}/index.html`); await p.waitForFunction(() => window.__e, null, { timeout: 60000 });
const ev = (s) => p.evaluate((s) => window.__e(`(()=>{${s}})()`), s);
await ev('window.requestAnimationFrame=()=>0;startGame();KGFX.pmodel=true;zmpBoot()');
await p.waitForFunction(() => window.__e('ZMP.ready||ZMP.failed'), null, { timeout: 60000 });
await ev(`kgHide();state='play';
 const calm=()=>{zs.length=0;waveQueue=0;waveBreak=99;waveSpawnT=yokaiT=spiderT=raidT=1e9;oniLeft=0;state='play';P.inv=0;P.hp=P.hpMax=999;LOOT.length=MENAS.length=0},D=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
 const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
 /* un salto: caja de alto h y fondo d delante; ang = rumbo: con + va hacia +x, que es la izquierda del jugador */
 window.__v=(h,d,ang,w,x0,x1,far,still)=>{const box={x0:x0??-4,x1:x1??4,y0:0,y1:h,z0:0,z1:d},K=ZMP.skel;BOXES.length=0;BOXES.push(GROUND,box);BGN=-1;PHYS.invalidate();resetGame();state='play';RUN.wpn=[genWeapon(w||'katana',0),genWeapon('maza')];wIdx=0;refreshSM();
  P.x=-Math.sin(ang)*2.6;P.z=still?-P.r-.01:-2.6-(far||0);P.y=0;P.vx=P.vz=P.vy=0;P.yaw=P.heading=ang;P.ryaw=ang;P.onGround=true;
  const R={h,d,ang,w,kind:'',n:0,used:[0,0],err:0,bone:0,miss:0,jump:0,jumpAt:'',inBox:0,inAt:'',knee:9,elbow:9,slide:0,legs:0,end:null,after:0};let prev=null,pin=[null,null],t=0,lx=P.x,lz=P.z,top=0;R.slow=9;R.quick=0;
  for(let i=0;i<110&&t<18;i++){calm();/* el joystick va con la cámara: se fija el rumbo en el mundo */const cw=typeof camYaw==='number'?camYaw:0;pad.lx=window.__lx(ang)[0];pad.ly=window.__lx(ang)[1];step();{const v=((P.x-lx)*Math.sin(ang)+(P.z-lz)*Math.cos(ang))/DT;lx=P.x;lz=P.z;if(P.vault||R.n){R.slow=Math.min(R.slow,v/Math.max(.1,top));R.quick=Math.max(R.quick,v/Math.max(.1,top))}else top=Math.max(top,v)}
   const V=P.vault,J=P.Jdraw.map(l=>toW(P,P.ryaw,l));ZMP.begin();ZMP.add(J,P.ryaw,1,null,null,0,null,roninOpt());ZMP.end();/* S: huesos desde la cadera (x = izquierda, z = delante); W: en el mundo */const S=ZMP.sol.pos.map(q=>q.slice()),W=S.map(q=>{const r=dirW(P.ryaw,[-q[0],q[1],q[2]]);return[J[3][0]+r[0],J[3][1]+r[1],J[3][2]+r[2]]}),m=ZMP.miss;
   for(let k=1;k<22;k++)R.bone=Math.max(R.bone,Math.abs(D(S[k],S[K.par[k]])-Math.hypot(...K.off[k])));
   if(V&&V.kind!=='step'){R.kind=V.kind;R.n++;const mm=Math.max(...m);if(mm>R.miss){R.miss=mm;R.missAt=['manoI','manoD','pieI','pieD'][m.indexOf(mm)]+' u'+V.cu.toFixed(2)}}else if(R.n){t++;R.end=R.end||[P.x,P.y,P.z]}
   if(R.n){if(prev)for(let k=1;k<22;k++){const q=D(S[k],prev[k]);if(q>R.jump){R.jump=q;R.jumpAt=RONIN.skel.bones[k]+' '+(V?'u'+V.cu.toFixed(2):'después '+t)}}}prev=S;
   if(V&&V.kind!=='step'){
    for(const s of[0,1]){const q=J[s?7:5];const on=q[1]<h+.09&&q[1]>h&&q[2]>0&&q[2]<d&&q[0]>box.x0&&q[0]<box.x1;if(on&&pin[s]&&D(q,pin[s])<.02)R.used[s]++;pin[s]=on?q:null}
    if(V.plant&&V.cu>.33&&V.cu<.43)R.slide=Math.max(R.slide,D(J[V.hand?7:5],V.plant));if(window.__log)console.log(['L',V.cu.toFixed(2),V.hand,'m',m.map(v=>v.toFixed(2)),'pieI',W[16].map(v=>v.toFixed(2)),'dedos',W[17].map(v=>v.toFixed(2)),'pieD',W[20].map(v=>v.toFixed(2)),'cad',W[0].map(v=>v.toFixed(2)),'manoI',J[5].map(v=>v.toFixed(2)),'manoD',J[7].map(v=>v.toFixed(2))].join(' '))
    if(V.cu>.15)/* antes, es la pierna de la carrera, que ya venía por delante */for(const k of[14,15,16,17,18,19,20,21]){const q=W[k];if(q[0]>box.x0&&q[0]<box.x1&&q[2]>.06&&q[2]<d-.06&&q[1]<h-.02){if(h-q[1]>R.inBox){R.inBox=h-q[1];R.inAt=RONIN.skel.bones[k]+' u'+V.cu.toFixed(2)}}}
    const u=V.cu;if(u>.4&&u<.6)R.legs=-(S[16][0]+S[20][0])/2+S[0][0];/* + = hacia su derecha */
    /* rodilla hacia delante (>0) y codo nunca al revés: el punto medio respecto a la recta */
    for(const [a,kn,f] of[[14,15,16],[18,19,20]]){const A=S[a],B=S[kn],C=S[f],ab=sub(C,A),l2=ab[0]**2+ab[1]**2+ab[2]**2||1,q=sub(B,A),tt=(q[0]*ab[0]+q[1]*ab[1]+q[2]*ab[2])/l2,o=[q[0]-ab[0]*tt,q[1]-ab[1]*tt,q[2]-ab[2]*tt],hp=ZMP.sol.G,qq=SRRIG.qrot([hp[0],hp[1],hp[2],hp[3]],[0,0,1]);
     if(Math.hypot(...o)>.06){R.knee=Math.min(R.knee,Math.max(o[2],o[1],o[0]*qq[0]+o[1]*qq[1]+o[2]*qq[2]))}}
    /* codo de la mano apoyada: hacia atrás o hacia fuera del cuerpo */
    if(u>.2&&u<.55){const s=V.hand,[a,e,m2]=s?[11,12,13]:[7,8,9],A=S[a],C=S[m2],ab=sub(C,A),l2=ab[0]**2+ab[1]**2+ab[2]**2,q=sub(S[e],A),tt=(q[0]*ab[0]+q[1]*ab[1]+q[2]*ab[2])/l2,o=[q[0]-ab[0]*tt,q[1]-ab[1]*tt,q[2]-ab[2]*tt];if(Math.hypot(...o)>.04)R.elbow=Math.min(R.elbow,Math.max(-o[2],s?-o[0]:o[0]))}
   }}
  return R};
 /* joystick que lleva al rumbo pedido: se prueba y se guarda (arriba en el joystick = −z) */
 window.__lx=a=>[Math.sin(a)*window.__sx,-Math.cos(a)];window.__sx=1;
 {BOXES.length=0;BOXES.push(GROUND);BGN=-1;PHYS.invalidate();resetGame();state='play';P.x=P.z=0;P.y=0;pad.lx=1;pad.ly=0;for(let i=0;i<12;i++){calm();step()}window.__sx=P.x>0?1:-1}`);
const runs = [];
const go = async (h, d, ang = 0, w = 'katana', x0, x1, far = 0) => { const r = await ev(`return __v(${h},${d},${ang},'${w}',${x0},${x1},${far})`); runs.push(r); return r; };
/* parado y pegado al obstáculo: aquí solo se mira que no haya tirones ni huesos raros (no traía velocidad que conservar) */
const still = []; for (const [h, d] of [[0.6, 0.3], [1.1, 0.4], [0.7, 5], [1.1, 5], [1.3, 5]]) still.push(await ev(`return __v(${h},${d},0,'katana',undefined,undefined,0,1)`));
if (process.env.LOG) { p.on('console', (m) => m.text().startsWith('L ') && console.log(m.text())); await ev('window.__log=1'); }
const hand = (r) => { const [a, c] = r.used.map((n) => n >= 3); return a && c ? 'las dos' : a ? 'izq' : c ? 'der' : 'ninguna'; };
/* de frente, desde distintas distancias (llega con un pie u otro): salen las dos manos */
const front = []; for (const [h, d] of [[0.6, 0.3], [0.8, 0.3], [0.95, 0.5], [1.1, 0.4], [1.3, 0.3], [0.9, 1.3]]) for (let k = 0; k < 4; k++) front.push(await go(h, d, 0, 'katana', undefined, undefined, k * 0.35));
const onto = []; for (const h of [0.6, 0.9, 1.3]) for (let k = 0; k < 4; k++) onto.push(await go(h, 5, 0, 'katana', undefined, undefined, k * 0.35));
const diag = [await go(0.9, 0.4, 0.6), await go(0.9, 0.4, 0.6), await go(0.9, 0.4, -0.6), await go(0.9, 0.4, -0.6)];
const arms = []; for (const w of ['maza', 'nito', 'yumi', 'tekko', 'kusarigama', 'odachi']) arms.push(await go(0.9, 0.35, 0, w));
/* obstáculo que se acaba a un lado: se apoya donde hay obstáculo (+x = izquierda del jugador) */
const edge = [await go(0.9, 0.4, 0, 'katana', -4, 0.25), await go(0.9, 0.4, 0, 'katana', -0.25, 4), await go(0.9, 0.4, 0, 'katana', -4, 0.25, 0.7), await go(0.9, 0.4, 0, 'katana', -0.25, 4, 0.7)];
if (process.env.VER) for (const r of runs) console.log(hand(r), JSON.stringify(r, (k, v) => (typeof v === 'number' ? +v.toFixed(3) : v)));
const T = (r) => `${r.kind} h${r.h} f${r.d} ${r.w}`, W = (k, L = runs) => L.reduce((a, r) => (r[k] > a[k] ? r : a));
ok(front.every((r) => r.kind === 'over') && onto.every((r) => r.kind === 'vault'), 'salta al otro lado o se queda encima según el fondo', runs.map(T));
ok(new Set(front.map(hand)).size === 2 && front.every((r) => /izq|der/.test(hand(r))), 'de frente salen las dos variantes, siempre con una sola mano', front.map(hand));
ok(new Set(onto.map(hand)).size === 2 && onto.every((r) => /izq|der/.test(hand(r))), 'al quedarse encima, también las dos', onto.map(hand));
ok(hand(diag[0]) === 'der' && hand(diag[1]) === 'der' && hand(diag[2]) === 'izq' && hand(diag[3]) === 'izq', 'en diagonal, la mano más cercana al muro', diag.map(hand));
ok(edge.map(hand).join() === 'der,izq,der,izq', 'si el obstáculo se acaba a un lado, se apoya en el otro', edge.map(hand));
ok(runs.filter((r) => r.kind === 'over').every((r) => (hand(r) === 'izq' ? r.legs > 0.1 : r.legs < -0.1)), 'las piernas pasan por el lado contrario a la mano', runs.map((r) => [hand(r), +r.legs.toFixed(2)]));
{ const r = W('slide'); ok(r.slide < 0.03, `la mano apoyada no resbala (peor ${(r.slide * 100).toFixed(1)} cm)`, T(r)); }
{ /* 31 dic 2026: antes se quedaba a 0 m/s al tocar el obstáculo */
  const r = runs.reduce((a, q) => (q.slow < a.slow ? q : a)), f = runs.reduce((a, q) => (q.quick > a.quick ? q : a));
  ok(r.slow > 0.9 && f.quick < 1.15, `no pierde velocidad al saltar (como poco el ${(r.slow * 100).toFixed(0)} % y como mucho el ${(f.quick * 100).toFixed(0)} % de la que llevaba)`, runs.map((q) => [T(q), +q.slow.toFixed(2), +q.quick.toFixed(2)])); }
ok(runs.every((r) => Math.max(...r.used) >= (r.ang ? 3 : 4)), 'la mano se apoya quieta un rato', runs.map((r) => [T(r), r.used]));
{ const r = W('bone'); ok(r.bone < 0.002, 'ningún hueso se estira', [T(r), r.bone]); }
{ const r = W('miss'); ok(r.miss < 0.06, `manos y pies llegan a su sitio (peor ${(r.miss * 100).toFixed(1)} cm, ${r.missAt})`, runs.map((q) => [T(q), +q.miss.toFixed(2), q.missAt])); }
{ const r = W('inBox'); ok(r.inBox < 0.08, `las piernas pasan por encima, no por dentro (peor ${(r.inBox * 100).toFixed(0)} cm, ${r.inAt})`, runs.map((q) => [T(q), +q.inBox.toFixed(2), q.inAt])); }
ok(Math.min(...runs.map((r) => r.knee)) > -0.02, 'ninguna rodilla se dobla al revés', runs.map((r) => +r.knee.toFixed(2)));
ok(runs.every((r) => r.elbow > 0), 'el codo de la mano apoyada va hacia atrás o hacia fuera', runs.map((r) => +r.elbow.toFixed(2)));
{ const r = W('jump'); ok(r.jump < 0.6, `sin tirones (peor ${(r.jump * 100).toFixed(0)} cm por fotograma, ${r.jumpAt})`, runs.map((q) => [T(q), +q.jump.toFixed(2), q.jumpAt])); }
{ const r = W('jump', still); ok(still.every((q) => q.n > 5) && r.jump < 0.6 && Math.max(...still.map((q) => q.bone)) < 0.002 && Math.min(...still.map((q) => q.knee)) > -0.02, `saliendo parado, tampoco da tirones (peor ${(r.jump * 100).toFixed(0)} cm por fotograma, ${r.jumpAt})`, still.map((q) => [T(q), q.n, +q.jump.toFixed(2), q.jumpAt, +q.knee.toFixed(2)])); }
{ const e = await ev('return window.__errs'); ok(!e || !e.n, 'sin errores del juego', e); }
await b.close(); srv.close(); process.exit(bad ? 1 : 0);
