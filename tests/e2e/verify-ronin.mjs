/* Protagonista con esqueleto de Mixamo, en el juego real: con las 12 armas, quieto, corriendo, saltando, con dash, combo, carga y especial.
   node tests/e2e/verify-ronin.mjs    PAGES=4 en paralelo · VER=1 detalle por arma */
import { chromium } from 'playwright-core';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { findChrome, noNet } from './chrome.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), PAGES = +(process.env.PAGES || 4);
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
async function open() {
  const p = await (await b.newContext({ viewport: { width: 360, height: 360 } })).newPage(); await noNet(p);
  p.on('pageerror', (e) => ok(false, 'error de página: ' + e.message));
  await p.addInitScript(() => { localStorage.setItem('stickronin_name', 'Prueba'); localStorage.setItem('stickronin_fjtip', '1'); });
  await p.goto(`http://127.0.0.1:${srv.address().port}/index.html`); await p.waitForFunction(() => window.__e, null, { timeout: 60000 });
  const ev = (s) => p.evaluate((s) => window.__e(`(()=>{${s}})()`), s);
  await ev('window.requestAnimationFrame=()=>0;startGame();KGFX.pmodel=true;zmpBoot()');
  await p.waitForFunction(() => window.__e('ZMP.ready||ZMP.failed'), null, { timeout: 60000 });
  await ev(`kgHide();state='play';
   window.__calm=()=>{zs.length=0;waveQueue=0;waveBreak=99;waveSpawnT=yokaiT=spiderT=raidT=1e9;oniLeft=0;state='play';P.inv=0;P.hp=P.hpMax=999;LOOT.length=MENAS.length=0};
   if(__OLD__)RON_ON=false;
   window.__test=w=>{const R={w,bone:0,nan:0,hand:0,handAt:'',foot:0,footAt:'',jump:0,jumpAt:'',hit:0,hitAt:'',knee:0,elbow:0,slip:0,slipN:0,keys:{}},K=ZMP.skel,NM=RONIN.skel.bones;let prev=null,tag='',pw=null;
    const D=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
    const one=()=>{__calm();step();if(P.dead)return;const J=P.Jdraw.map(l=>toW(P,P.ryaw,l));ZMP.begin();ZMP.add(J,P.ryaw,1,null,null,0,null,roninOpt());ZMP.end();const S=ZMP.sol.pos,G=ZMP.sol.G,m=ZMP.miss;if(P.ani)R.keys[P.ani.key||'-']=1;
     for(let i=0;i<22;i++){if(!S[i].every(Number.isFinite))R.nan++;const q=K.par[i];if(q>=0)R.bone=Math.max(R.bone,Math.abs(D(S[i],S[q])-Math.hypot(...K.off[i])))}
     const h=Math.max(m[0],m[1]),f=Math.max(m[2],m[3]);if(h>R.hand){R.hand=h;R.handAt=tag+' '+(m[0]>m[1]?'izq':'der')}if(f>R.foot){R.foot=f;R.footAt=tag}
     if(prev&&!(P.dashT>0)&&!P.flipT)for(let i=1;i<22;i++){const d=D(S[i],prev[i]);if(P.atk||P.atkFade||P.shotT>0){if(d>R.hit){R.hit=d;R.hitAt=tag+' '+NM[i]}}else if(d>R.jump){R.jump=d;R.jumpAt=tag+' '+NM[i]+' '+(P.ani&&P.ani.key)}}prev=S.map(p=>p.slice());
     if(tag==='correr'){const w=[9,11].map(i=>[J[i][0],J[i][1]-P.y,J[i][2]]);if(pw)for(const i of[0,1])if(w[i][1]<.02&&pw[i][1]<.02){R.slip+=Math.hypot(w[i][0]-pw[i][0],w[i][2]-pw[i][2]);R.slipN++}pw=w}};
    const go=(t,n,f)=>{tag=t;for(let i=0;i<n;i++){f&&f(i);one()}},rest=()=>{pad.lx=pad.ly=0;input.atkH=false;go('quieto',50)};
    resetGame();state='play';RUN.wpn=[genWeapon(w,0),genWeapon('maza')];wIdx=0;refreshSM();
    P.x=0;P.z=-2;P.y=groundAt(0,30,-2);rest();
    pad.ly=1;go('arrancar',30);go('correr',50);pad.ly=0;go('parar',40);P.x=0;P.z=-2;prev=null;
    press('jump');go('salto',60);rest();pad.lx=1;go('correr lado',30);press('jump');go('salto corriendo',55);pad.lx=-1;go('dar la vuelta',40);press('dash');go('dash',30);rest();P.x=0;P.z=-2;prev=null;
    for(let i=0;i<4;i++){press('atk');go('golpe '+(i+1),22)}rest();pad.ly=1;go('arrancar',20);for(let i=0;i<4;i++){press('atk');go('golpe corriendo '+(i+1),22)}rest();P.x=0;P.z=-2;prev=null;
    press('jump');go('salto',10);press('atk');go('golpe aire',50);rest();
    return R};
   __BODY__`.replace('__BODY__', 'return 1').replace('__OLD__', process.env.OLD ? 'true' : 'false'));
  return ev;
}
const WS = ['katana', 'maza', 'nito', 'odachi', 'naginata', 'tekko', 'kusarigama', 'ofuda', 'kama', 'tanegashima', 'yumi', 'shuriken', 'ryusui', 'kudaki'], out = [];
await Promise.all([...Array(PAGES)].map(async () => { const ev = await open(); while (WS.length) out.push(await ev(`return __test('${WS.shift()}')`)); }));
if (process.env.VER) for (const r of out) console.log(JSON.stringify(r, (k, v) => (typeof v === 'number' ? +v.toFixed(3) : v)));
const worst = (k) => out.reduce((a, r) => (r[k] > a[k] ? r : a));
ok(out.length === 14, 'las 14 armas'); ok(!out.some((r) => r.nan), 'sin posiciones rotas', out.filter((r) => r.nan).map((r) => r.w));
ok(worst('bone').bone < 0.002, 'ningún hueso se estira ' + worst('bone').bone.toFixed(4), worst('bone').w);
{ const r = worst('hand'); ok(r.hand < 0.12, `las manos llegan a la empuñadura (peor ${(r.hand * 100).toFixed(1)} cm, ${r.w} ${r.handAt})`, out.map((r) => [r.w, +r.hand.toFixed(2), r.handAt])); }
{ const r = worst('foot'); ok(r.foot < 0.12, `los pies llegan a su sitio (peor ${(r.foot * 100).toFixed(1)} cm, ${r.w} ${r.footAt})`, out.map((r) => [r.w, +r.foot.toFixed(2), r.footAt])); }
{ const r = worst('jump'); ok(r.jump < 0.6, `sin tirones al moverse (peor ${(r.jump * 100).toFixed(0)} cm en un fotograma, ${r.w} ${r.jumpAt})`, out.map((r) => [r.w, +r.jump.toFixed(2), r.jumpAt])); }
{ const r = worst('hit'); ok(r.hit < 0.8, `los golpes no son más bruscos que antes (peor ${(r.hit * 100).toFixed(0)} cm, ${r.w} ${r.hitAt})`, out.map((r) => [r.w, +r.hit.toFixed(2), r.hitAt])); }
{ const v = out.map((r) => r.slip / Math.max(1, r.slipN) * 60); ok(Math.max(...v) < 1.3, `al correr, el pie apoyado no patina (peor ${Math.max(...v).toFixed(2)} m/s)`, out.map((r, i) => [r.w, +v[i].toFixed(2), r.slipN])); }
await b.close(); srv.close(); process.exit(bad ? 1 : 0);
