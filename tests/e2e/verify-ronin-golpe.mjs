/* Recibir un golpe (r2-1): postura propia según de dónde viene y lo fuerte que es, sin quitar ni un instante de control.
   node tests/e2e/verify-ronin-golpe.mjs    VER=1 cifras de cada caso · CAP=carpeta guarda capturas */
import { open, checker } from './editor-page.mjs';
const O = await open(), { ok, end } = checker(), p = await O.page('index.html', { viewport: { width: 412, height: 915 } });
await p.ev('window.requestAnimationFrame=()=>0;startGame();KGFX.pmodel=true;zmpBoot()');
await p.waitForFunction(() => window.__e('ZMP.ready||ZMP.failed'), null, { timeout: 60000 });
await p.ev(`kgHide();state='play';
 const D=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]),sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
 window.__calm=()=>{zs.length=0;waveQueue=0;waveBreak=0;waveSpawnT=yokaiT=spiderT=raidT=1e9;oniLeft=1;state='play';LOOT.length=MENAS.length=0};
 window.__setup=(w,run)=>{resetGame();state='play';RUN.wpn=[genWeapon(w,0),genWeapon('maza')];wIdx=0;refreshSM();P.x=0;P.z=-2;P.y=groundAt(0,30,-2);pad.lx=0;pad.ly=run?1:0;input.atkH=false;for(let i=0;i<50;i++){__calm();P.x=0;P.z=-2;step()}pad.lx=pad.ly=0};
 /* un fotograma: pose del juego y huesos ya resueltos (S, en el cuerpo: su izquierda en +x, mira a +z) */
 window.__shot=()=>{const J=P.Jdraw.map(l=>toW(P,P.ryaw,l));ZMP.begin();ZMP.add(J,P.ryaw,1,null,null,0,null,roninOpt());ZMP.end();return{L:P.Jdraw.map(q=>q.slice()),W:J,S:ZMP.sol.pos.map(q=>q.slice()),miss:Math.max(...ZMP.miss),g:P.onGround}};
 /* dir: de dónde viene el golpe, en el cuerpo (0 delante, 90 su derecha, 180 detrás, 270 su izquierda) */
 window.__hurt=(o)=>{__setup(o.w||'katana',o.run);const a=o.dir*Math.PI/180,f=toW(P,P.yaw,[Math.sin(a)*2,0,Math.cos(a)*2]);P.inv=0;const F=[__shot()];if(o.air){press('jump');for(let i=0;i<6;i++){__calm();step()}P.inv=0}
  if(o.jump){P.vx=P.vz=0;P.vy=5;P.onGround=false;P.y+=.02}else{P.hp=P.hpMax;hurtPlayer(P.hpMax*(o.heavy?.3:.04),{x:f[0],z:f[2]})}
  let atk=-1;if(o.press)press('atk');for(let i=0;i<70;i++){__calm();const y0=P.y;step();if(P.dead)throw Error('ha muerto');F.push(__shot());if(atk<0&&P.atk)atk=i}
  return{F,atk}};
 window.__K=ZMP.skel`);
const run = (o) => p.ev(`const r=__hurt(${JSON.stringify(o)});return JSON.stringify(r,(k,v)=>typeof v==='number'?+v.toFixed(4):v)`).then(JSON.parse);
const d3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
/* diferencia media de los 12 puntos vistos desde la cadera: solo cuenta la postura */
const diff = (A, B) => A.reduce((s, q, i) => s + d3(sub(q, A[3]), sub(B[i], B[3])), 0) / 12;
const DIR = [['delante', 0], ['derecha', 90], ['detrás', 180], ['izquierda', 270]], AT = 9; /* 0,15 s después del golpe */
const jump = await run({ jump: 1, dir: 0 }), R = {};
for (const h of [0, 1]) for (const [n, dir] of DIR) R[n + h] = await run({ dir, heavy: h });
const pose = (k, i = AT) => R[k].F[i].L, name = (k) => k.slice(0, -1) + (k.endsWith('1') ? ' fuerte' : ' leve');
if (process.env.VER) for (const k in R) console.log(name(k), 'frente al salto', (diff(pose(k), jump.F[AT].L) * 100).toFixed(0), 'cm');
for (const h of [0, 1]) { const v = DIR.map(([n]) => diff(pose(n + h), jump.F[AT].L)), lim = h ? 0.25 : 0.18; ok(Math.min(...v) > lim, `golpe ${h ? 'fuerte' : 'leve'}: no se parece al salto (mínimo ${(Math.min(...v) * 100).toFixed(0)} cm de media, hacen falta ${lim * 100})`, v.map((x) => +x.toFixed(2))); }
{ const v = []; for (const h of [0, 1]) for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) v.push([DIR[i][0] + '-' + DIR[j][0] + h, +diff(pose(DIR[i][0] + h), pose(DIR[j][0] + h)).toFixed(2)]); ok(v.every((x) => x[1] > 0.12), 'cada dirección se distingue de las demás', v); }
{ const v = DIR.map(([n]) => +diff(pose(n + 0), pose(n + 1)).toFixed(2)); ok(v.every((x) => x > 0.12), 'leve y fuerte se distinguen', v); }
/* el tronco: el leve se vence hacia donde lo empujan; el fuerte se dobla alrededor del golpe */
{ const v = []; for (const h of [0, 1]) for (const [n, dir] of DIR) { const J = pose(n + h), t = sub(J[1], J[3]), a = (dir * Math.PI) / 180, away = -(t[0] * Math.sin(a) + t[2] * Math.cos(a)); v.push([n + h, +away.toFixed(2)]); }
  ok(v.every(([k, x]) => (k.endsWith('1') ? x < -0.2 : x > 0.15)), 'el tronco se inclina según la dirección del golpe', v); }
/* cuerpo creíble en todos los casos, también corriendo y con armas distintas */
const more = []; for (const w of ['maza', 'yumi', 'nito', 'naginata']) for (const h of [0, 1]) more.push(await run({ w, dir: h ? 0 : 180, heavy: h })); for (const [, dir] of DIR) for (const h of [0, 1]) more.push(await run({ dir, heavy: h, run: 1 }));
const K = await p.ev('return{par:__K.par,off:__K.off.map(q=>Math.hypot(...q))}'), all = [...Object.values(R), ...more];
let bone = 0, miss = 0, tug = 0, tugAt = '', knee = 9, kneeAt = '', elbow = 9, under = 0;
all.forEach((r, n) => r.F.forEach((f, i) => {
  for (let b = 0; b < 22; b++) if (K.par[b] >= 0) bone = Math.max(bone, Math.abs(d3(f.S[b], f.S[K.par[b]]) - K.off[b]));
  miss = Math.max(miss, f.miss); for (const j of [9, 11]) under = Math.min(under, f.g ? f.L[j][1] : 0);
  if (i) for (let j = 0; j < 12; j++) { const d = d3(f.L[j], r.F[i - 1].L[j]); if (d > tug) { tug = d; tugAt = `caso ${n}, fotograma ${i}, punto ${j}`; } }
  if (n < 16 && (i < 3 || i > 26)) return; if (n >= 16 && (i < 3 || i > 14)) return; /* codos y rodillas: mientras manda la postura del golpe */
  const ax = { fw: [0, 0, 1], lf: [1, 0, 0] }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const bend = (a, m, c) => { const A = f.S[a], ab = sub(f.S[c], A), q = sub(f.S[m], A), t = dot(q, ab) / (dot(ab, ab) || 1); return sub(q, ab.map((v) => v * t)); };
  for (const [s, a, m, c] of [[0, 14, 15, 16], [1, 18, 19, 20]]) { const t = sub(f.S[m], f.S[a]), q = sub(f.S[c], f.S[m]), x = [t[1] * q[2] - t[2] * q[1], t[2] * q[0] - t[0] * q[2], t[0] * q[1] - t[1] * q[0]]; if (Math.hypot(...bend(a, m, c)) > 0.06) { /* bisagra: la espinilla solo se pliega hacia atrás respecto al muslo */ const v = dot(x, ax.lf) / (Math.hypot(...t) * Math.hypot(...q)); if (v < knee) { knee = v; kneeAt = `caso ${n}, fotograma ${i}, lado ${s}`; } } }
  for (const [s, a, m, c] of [[0, 7, 8, 9], [1, 11, 12, 13]]) { const o = bend(a, m, c), out = dot(o, ax.lf) * (s ? -1 : 1); if (Math.hypot(...o) > 0.05) elbow = Math.min(elbow, Math.max(-dot(o, ax.fw), out, -o[1])); }
}));
ok(bone < 0.002, `ningún hueso se estira (${bone.toFixed(4)})`); ok(miss < 0.12, `manos y pies llegan a su sitio (${(miss * 100).toFixed(1)} cm)`);
ok(knee > -0.02, `ninguna rodilla al revés (${knee.toFixed(3)}, ${kneeAt})`); ok(elbow > -0.02, `ningún codo al revés (${elbow.toFixed(3)})`); ok(under > -0.06, `los pies no se hunden (${under.toFixed(3)})`);
ok(tug < 0.5, `sin tirones (peor ${(tug * 100).toFixed(0)} cm en un fotograma, ${tugAt})`);
{ const r = await run({ dir: 0, air: 1 }), d = diff(r.F[AT].L, jump.F[AT].L); ok(d > 0.18, `también si te dan en pleno salto (${(d * 100).toFixed(0)} cm)`); }
/* recuperación: se cuenta desde que pisa el suelo hasta volver a la guardia */
for (const h of [0, 1]) { const v = DIR.map(([n]) => { const F = R[n + h].F, g = F.findIndex((f, i) => i > 5 && f.g); let last = g; for (let i = g; i < F.length; i++) if (diff(F[i].L, F[0].L) > 0.06) last = i; return +((last - g) / 60).toFixed(2); }); ok(Math.max(...v) <= (h ? 0.5 : 0.35), `${h ? 'fuerte' : 'leve'}: vuelve a la guardia pronto tras pisar (${Math.max(...v)} s)`, v); }
/* control: se puede atacar en el mismo fotograma que antes (0) */
{ const v = []; for (const h of [0, 1]) v.push((await run({ dir: 0, heavy: h, press: 1 })).atk); ok(v.every((x) => x === 0), 'atacar funciona desde el primer fotograma, igual que antes', v); }
if (process.env.CAP) { const fs = await import('node:fs'); fs.mkdirSync(process.env.CAP, { recursive: true });
  await p.ev(`document.querySelectorAll('body>*:not(canvas)').forEach(e=>e.style.visibility='hidden')`);
  for (const [n, o] of [['salto', { jump: 1, dir: 0 }], ...[0, 1].flatMap((h) => DIR.map(([n, dir]) => [n + (h ? '-fuerte' : '-leve'), { dir, heavy: h }]))]) for (const at of [AT, 32]) {
    await p.ev(`const o=${JSON.stringify(o)};__setup('katana',0);const a=o.dir*Math.PI/180,f=toW(P,P.yaw,[Math.sin(a)*2,0,Math.cos(a)*2]);P.inv=0;if(o.jump){P.vy=5;P.onGround=false;P.y+=.02}else{P.hp=P.hpMax;hurtPlayer(P.hpMax*(o.heavy?.3:.04),{x:f[0],z:f[2]})}for(let i=0;i<${at};i++){__calm();step()}dmgFlash=0;P.inv=0;draw();camera.position.set(P.x+2.6,P.y+1.5,P.z+2.6);camera.lookAt(P.x,P.y+.9,P.z);renderer.render(scene,camera)`);
    await p.screenshot({ path: `${process.env.CAP}/${n}-${at}.png`, clip: { x: 0, y: 200, width: 412, height: 500 } }); } }
ok(!O.errs.length, 'sin errores de página', O.errs); await O.close(); end();
