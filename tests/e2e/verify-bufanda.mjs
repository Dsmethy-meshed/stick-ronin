/* La bufanda del rōnin en el juego real: dobla la malla como la tarjeta gráfica y mira cuántos puntos de la cinta caen DENTRO del cuerpo.
   node tests/e2e/verify-bufanda.mjs     PAGES=3 en paralelo · SHOTS=carpeta guarda primeros planos · SIN=1 quita el choque: la prueba tiene que fallar */
import { chromium } from 'playwright-core';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { findChrome, noNet } from './chrome.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), SHOTS = process.env.SHOTS;
const MIME = { html: 'text/html; charset=utf-8', js: 'application/javascript', json: 'application/json', wasm: 'application/wasm' };
const srv = http.createServer((q, r) => {
  const p = decodeURIComponent(q.url.split('?')[0]), f = path.join(root, p === '/' ? 'index.html' : p);
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } if (f.endsWith('index.html')) { const s = d.toString(), i = s.lastIndexOf('requestAnimationFrame(frame)'); d = s.slice(0, i) + 'window.__e=x=>eval(x);' + s.slice(i); } r.writeHead(200, { 'content-type': MIME[f.split('.').pop()] || 'application/octet-stream' }); r.end(d); });
});
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const b = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--use-gl=angle', '--enable-webgl', '--ignore-gpu-blocklist'] });
let bad = 0; const ok = (c, m, x) => { if (!c) bad++; console.log((c ? '✓ ' : '✗ ') + m + (c ? '' : ' ' + JSON.stringify(x))); };
async function open() {
  const p = await (await b.newContext({ viewport: { width: 420, height: 420 } })).newPage(); await noNet(p); p.on('pageerror', (e) => ok(false, 'error de página: ' + e.message));
  await p.addInitScript(() => { localStorage.setItem('stickronin_name', 'Prueba'); localStorage.setItem('stickronin_fjtip', '1'); });
  await p.goto(`http://127.0.0.1:${srv.address().port}/index.html`); await p.waitForFunction(() => window.__e, null, { timeout: 60000 });
  const ev = (s) => p.evaluate((s) => window.__e(`(()=>{${s}})()`), s);
  await ev('window.requestAnimationFrame=()=>0;startGame();kgHide();state="play";KGFX.pmodel=true;KGFX.win=KGFX.sil=KGFX.mist=false;zmpBoot()');
  await p.waitForFunction(() => window.__e('ZMP.ready||ZMP.failed'), null, { timeout: 60000 });
  await ev(String.raw`
   const calm=()=>{zs.length=0;waveQueue=0;waveBreak=99;waveSpawnT=yokaiT=spiderT=raidT=1e9;oniLeft=0;state='play';P.inv=0;P.hp=P.hpMax=999;LOOT.length=MENAS.length=0};
   const g=ZMP.geo,PA=g.attributes.position.array,S=ZMP.seg,N=PA.length/3,I=g.index.array,V=new Float32Array(N*3),R=RIB.n;
   const skin=()=>{const D=ZMP.data;for(let i=0;i<N;i++){const x=PA[i*3],y=PA[i*3+1],z=PA[i*3+2];let X=0,Y=0,Z=0,W=0;for(let k=0;k<4;k++){const w=S[i*8+4+k];if(w<.002)continue;const o=Math.round(S[i*8+k])*16;W+=w;X+=w*(D[o]*x+D[o+4]*y+D[o+8]*z+D[o+12]);Y+=w*(D[o+1]*x+D[o+5]*y+D[o+9]*z+D[o+13]);Z+=w*(D[o+2]*x+D[o+6]*y+D[o+10]*z+D[o+14])}V[i*3]=X/W;V[i*3+1]=Y/W;V[i*3+2]=Z/W}};
   /* número de vueltas de la malla alrededor del punto: > 0,5 = dentro */
   const wind=(x,y,z)=>{let s=0;for(let i=0;i<I.length;i+=3){const a=I[i]*3,b=I[i+1]*3,c=I[i+2]*3,ax=V[a]-x,ay=V[a+1]-y,az=V[a+2]-z,bx=V[b]-x,by=V[b+1]-y,bz=V[b+2]-z,cx=V[c]-x,cy=V[c+1]-y,cz=V[c+2]-z,A=Math.sqrt(ax*ax+ay*ay+az*az),B=Math.sqrt(bx*bx+by*by+bz*bz),C=Math.sqrt(cx*cx+cy*cy+cz*cz);s+=Math.atan2(ax*(by*cz-bz*cy)+ay*(bz*cx-bx*cz)+az*(bx*cy-by*cx),A*B*C+(ax*bx+ay*by+az*bz)*C+(bx*cx+by*cy+bz*cz)*A+(cx*ax+cy*ay+cz*az)*B)}return Math.abs(s/6.2832)};
   window.__cam=null;{const pc=placeCamera;placeCamera=()=>{pc();if(!__cam)return;const y=P.ryaw+__cam[0],d=__cam[1]*(SCF.s||1);camera.position.set(P.x+Math.sin(y)*d,P.y+1.1+__cam[2],P.z+Math.cos(y)*d);camera.up.set(0,1,0);camera.lookAt(P.x,P.y+1.05,P.z);camera.fov=40;camera.updateProjectionMatrix()}}
   let T=1000,BOX0=null;performance.now=()=>T;
   window.__run=(k,w,n,f,pre,shots)=>{const m={k,n:0,in:0,draws:0,str:0,shake:0,seen:'',img:[]};resetGame();state='play';RUN.kg.hgI={};RUN.wpn=[genWeapon(w,0),genWeapon('maza')];wIdx=0;refreshSM();P.x=2;P.z=-10;P.y=groundAt(2,30,-10);pad.lx=pad.ly=0;input.atkH=false;__cam=null;
    const one=()=>{calm();T+=1000/60;step();placeCamera();draw()};for(let i=0;i<40;i++)one();eval(pre||'');const F=eval('(i=>{'+f+'})');let prev=null,pre2=null;
    for(let i=0;i<n;i++){F(i);const sh=shots?[.3,.62,.9].map(q=>Math.round(q*n)).indexOf(i):-1;if(sh>=0)__cam=[[3.14,3.4,.35],[1.57,3.4,.1],[3.93,3.2,.8]][sh];one();if(sh>=0){renderView();m.img.push(renderer.domElement.toDataURL('image/jpeg',.9))}
     if(!ribM.visible)continue;m.draws++;if(P.wall)m.seen='pared';if(P.crane)m.seen='montura';if(SCF.s>1.1)m.seen='oni';if(P.vault)m.seen='valla';
     const q=scarf.map(s=>[s.x-P.x,s.y-P.y,s.z-P.z]);if(pre2&&i>n-25)for(let j=1;j<8;j++)m.shake=Math.max(m.shake,Math.hypot(...q[j].map((v,c)=>v-2*prev[j][c]+pre2[j][c])));pre2=prev;prev=q;for(let j=1;j<8;j++)m.str=Math.max(m.str,len3(scarf[j-1],scarf[j])/(SCF.l*SCF.s));
     if(i%3)continue;skin();for(let r=1;r<R;r++)for(let j=0;j<3;j++){const o=(r*3+j)*3;m.n++;if(!Number.isFinite(ribP[o])||wind(ribP[o],ribP[o+1],ribP[o+2])>.5)m.in++}}
    if(BOX0){BOXES.length=0;BOXES.push(...BOX0);BOX0=null;BGN=-1;PHYS.invalidate()}return m};const len3=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);`);
  if (process.env.SIN) await ev('SRSCARF.near=(B,N,p,o)=>{o.n=0;return o}');
  return ev;
}
const C = [
  ['quieto', 'katana', 60, ''], ['correr', 'katana', 60, 'pad.ly=1'], ['girar', 'katana', 90, 'pad.lx=Math.sin(i*.09);pad.ly=Math.cos(i*.09)'], ['media vuelta', 'katana', 72, 'pad.ly=i%36<18?1:-1'],
  ['salto', 'katana', 70, "pad.ly=1;if(i===10)press('jump')"], ['dash', 'katana', 60, "pad.lx=1;if(i===12)press('dash')"], ['combo katana', 'katana', 110, "if(i%22===0)press('atk')"], ['combo ōdachi', 'odachi', 110, "if(i%22===0)press('atk')"],
  ['combo kama corriendo', 'kama', 90, "pad.ly=1;if(i%22===0)press('atk')"], ['combo tekkō', 'tekko', 90, "if(i%18===0)press('atk')"], ['oni gigante', 'maza', 80, "pad.ly=1;if(i%30===0)press('atk')", 'RUN.kg.hgI.oni=1;refreshSM()', 'oni'],
  ['montura', 'ofuda', 90, '', 'craneStart(0)', 'montura'],
  ['pared', 'katana', 110, 'pad.ly=1', 'BOX0=BOXES.slice();BOXES.length=0;BOXES.push(GROUND);for(const[a,b,c,d]of[[-20,20,2.2,8],[-20,20,-8,-2.2],[2.2,8,-20,20],[-8,-2.2,-20,20]])BOXES.push({x0:a,x1:b,y0:0,y1:60,z0:c,z1:d});BGN=-1;PHYS.invalidate();P.x=P.z=P.y=0', 'pared'],
];
const out = [], T0 = Date.now();
await Promise.all([...Array(+(process.env.PAGES || 3))].map(async () => { const ev = await open(); while (C.length) { const [k, w, n, f, pre, want] = C.shift(); out.push(await ev(`return __run(${JSON.stringify(k)},'${w}',${n},${JSON.stringify(f)},${JSON.stringify(pre || '')},${!!SHOTS})`)); out.at(-1).want = want; } }));
if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); for (const m of out) m.img.forEach((d, i) => fs.writeFileSync(path.join(SHOTS, `${m.k.replace(/\W+/g, '-')}_${i}.jpg`), Buffer.from(d.split(',')[1], 'base64'))); }
for (const m of out) ok(m.draws > 20 && m.in / m.n < 0.01 && m.str < 1.5 && (!m.want || m.seen === m.want), `${m.k}: ${(100 * m.in / m.n).toFixed(2)} % dentro del cuerpo${m.seen ? ' (' + m.seen + ')' : ''}, estirón ×${m.str.toFixed(2)}`, { in: m.in, n: m.n, draws: m.draws, seen: m.seen, want: m.want });
{ const q = out.find((m) => m.k === 'quieto'); ok(q.shake < 0.01, `quieto, la cinta no tiembla (${(q.shake * 100).toFixed(1)} cm de vaivén)`, q.shake); }
console.log(((Date.now() - T0) / 1000).toFixed(0) + ' s'); await b.close(); srv.close(); console.log(bad ? `\n${bad} fallos` : '\nTodo bien'); process.exit(bad ? 1 : 0);
