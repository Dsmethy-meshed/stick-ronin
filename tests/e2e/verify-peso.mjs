/* Peso al moverse (SRMOTOR) en el juego real: giro con muelle, cuerpo que se adelanta y las 12 armas en curvas, con y sin peso.
   node tests/e2e/verify-peso.mjs    PAGES=4 en paralelo · VER=1 detalle */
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
   window.__rot=(G,b,v)=>SRRIG.qrot([G[b*4],G[b*4+1],G[b*4+2],G[b*4+3]],v);window.__yw=(G,b)=>{const v=__rot(G,b,[0,0,1]);return Math.atan2(v[0],v[2])};
   window.__one=()=>{__calm();step();const J=P.Jdraw.map(l=>toW(P,P.ryaw,l));ZMP.begin();ZMP.add(J,P.ryaw,1,null,null,0,null,roninOpt());ZMP.end();return ZMP.sol};
   window.__set=w=>{let q=7;Math.random=()=>(q=(q*16807)%2147483647)/2147483647;resetGame();state='play';BOXES.length=0;BOXES.push({x0:-60,x1:60,y0:-1,y1:.2,z0:-60,z1:60});BGN=-1;camYaw=0;/* siempre igual: mismo azar, misma cámara y suelo despejado (una losa) */RUN.wpn=[genWeapon(w,0),genWeapon('maza')];wIdx=0;refreshSM();input.atkH=false;pad.lx=pad.ly=0;__spot();for(let i=0;i<50;i++)__one()};
   window.__spot=()=>{P.x=0;P.z=-2;P.y=groundAt(0,30,-2);P.vx=P.vy=P.vz=0};
   window.__joy=d=>{const f=(x,y)=>{pad.lx=x;pad.ly=y;input.x=x;input.y=y;const m=moveDir();return Math.atan2(m.x,m.z)},a0=f(0,1),a1=f(1,0),s=angDiff(a0,a1)>0?1:-1;pad.lx=Math.sin(d*s);pad.ly=Math.cos(d*s);return a0}`);
  return ev;
}
/* 1 · giros, arranque y frenada, con y sin peso */
const MOVE = `const D=180/Math.PI,out={};for(const on of[true,false]){PESO_ON=on;const R=out[on?'con':'sin']={giro:{},dw:0,over:0};
 for(const g of[30,60,90,120,-90]){__set('katana');__joy(0);for(let i=0;i<50;i++)__one();const h0=P.heading,x0=P.x;__joy(g/D);let t=0,om=0,got=0,lead=0,head=0,hip=0,roll=0;
  for(let i=0;i<60;i++){const h=P.heading,S=__one(),v=angDiff(h,P.heading)*60;R.dw=Math.max(R.dw,Math.abs(v-om)*D);om=v;const a=angDiff(h0,P.heading)*D*Math.sign(g);if(!got&&a>=Math.abs(g)*.9)got=(i+1)/60;R.over=Math.max(R.over,a-Math.abs(g));
   if(i<14&&P.lead){lead=Math.max(lead,P.lead.chest*D*Math.sign(g));head=Math.max(head,P.lead.head*D*Math.sign(g));roll=Math.max(roll,-P.lead.roll*D*Math.sign(g))}}
  R.giro[g]={t:got,lead,head,roll}}
 __set('katana');__joy(0);let n=0;while(Math.hypot(P.vx,P.vz)<weapon().spd*.9&&n<90){__one();n++}R.arr=n/60;for(let i=0;i<40;i++)__one();pad.lx=pad.ly=0;n=0;while(Math.hypot(P.vx,P.vz)>.3&&n<90){__one();n++}R.par=n/60;
 /* desde parado, hacia un lado: el primer paso */
 __set('katana');const h=P.yaw;__joy(Math.PI/2);let m=0;const a0=P.yaw;const w=(()=>{input.x=pad.lx;input.y=pad.ly;const q=moveDir();return Math.atan2(q.x,q.z)})();while(Math.abs(angDiff(P.heading,w))>.1*Math.abs(angDiff(a0,w))&&m<60){__one();m++}R.lado=m/60;
 /* de cara a un muro en plena curva */
 __set('katana');__joy(0);for(let i=0;i<30;i++)__one();__joy(1.2);for(let i=0;i<5;i++)__one();const y=P.heading;P.vx=Math.sin(y-1)*3;P.vz=Math.cos(y-1)*3;__joy(0);const b=P.heading;__one();R.muro=Math.abs(angDiff(y-1,P.heading))*D;
 /* atacar en plena curva */
 __set('katana');__joy(0);for(let i=0;i<40;i++)__one();__joy(1.2);for(let i=0;i<6;i++)__one();press('atk');let k=0;while(!P.atk&&k<20){__one();k++}R.atk=k;R.capa=P.lead?P.lead.w:0;let off=0;while(P.lead&&P.lead.w>0&&off<30){__one();off++}R.off=off;
 }
 PESO_ON=true;return out`;
/* 2 · cada arma en eses: huesos, manos, pies, codos, rodillas y tirones */
const ARMA = (w) => `const R={w:'${w}',bone:0,nan:0,hand:0,knee:9,kneeAt:'',elbow:0,inv:0,jump:0,jumpAt:'',slip:0,n:0};const K=ZMP.skel;let prev=null,pw=null;const D3=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]),sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 __set('${w}');const go=(tag,n,d)=>{if(d==null)pad.lx=pad.ly=0;else __joy(d);for(let i=0;i<n;i++){const S=__one(),p=S.pos,G=S.G,m=ZMP.miss;
  for(let b=0;b<22;b++){if(!p[b].every(Number.isFinite))R.nan++;const q=K.par[b];if(q>=0)R.bone=Math.max(R.bone,Math.abs(D3(p[b],p[q])-Math.hypot(...K.off[b])))}
  R.hand=Math.max(R.hand,m[0],m[1]);
  for(const[t,c,f]of[[14,15,16],[18,19,20]]){const ax=sub(p[f],p[t]),k=dot(sub(p[c],p[t]),ax)/dot(ax,ax),v=sub(p[c],p[t].map((x,i)=>x+ax[i]*k)),l=Math.hypot(...v);if(l>.03){const al=Math.hypot(...ax),u=ax.map(x=>x/al),r=__rot(G,0,[1,0,0]),fw=[u[1]*r[2]-u[2]*r[1],u[2]*r[0]-u[0]*r[2],u[0]*r[1]-u[1]*r[0]],e=dot(v,fw)/l/(Math.hypot(...fw)||1);if(e<R.knee){R.knee=e;R.kneeAt=tag}}}
  for(const[u,f,h]of[[7,8,9],[11,12,13]]){const ax=sub(p[h],p[u]),k=dot(sub(p[f],p[u]),ax)/dot(ax,ax),v=sub(p[f],p[u].map((x,i)=>x+ax[i]*k)),l=Math.hypot(...v);const mal=q=>q[1]>l*.5&&dot(q,__rot(G,3,[0,0,1]))>l*.3;if(l>.05){if(mal(v))R.elbow++;if(mal(v.map(x=>-x)))R.inv++}}
  if(prev)for(let b=1;b<22;b++){const d=D3(p[b],prev[b]);if(d>R.jump){R.jump=d;R.jumpAt=tag+' '+b}}prev=p.map(q=>q.slice());
  const J=P.J.map(l=>toW(P,P.ryaw,l)),W=[9,11].map(i=>[J[i][0],J[i][1]-P.y,J[i][2]]);if(pw&&tag==='eses')for(const i of[0,1])if(W[i][1]<.02&&pw[i][1]<.02){const d=Math.hypot(W[i][0]-pw[i][0],W[i][2]-pw[i][2]);R.slip+=d;R.n++;if(d>.06)(R.sl=R.sl||[]).push(i+':'+d.toFixed(2)+' f'+tick+' v'+(P.mo?P.mo.angV*57:0).toFixed(0))}pw=W}};
 go('arrancar',35,0);for(let i=0;i<6;i++){go('eses',22,i%2?-.7:.7)}go('cerrado',25,1.6);go('cerrado',25,0);go('parar',40,null);return R`;
const evs = await Promise.all([...Array(PAGES)].map(open));
const WS = ['katana', 'maza', 'nito', 'odachi', 'naginata', 'tekko', 'kusarigama', 'ofuda', 'kama', 'tanegashima', 'yumi', 'shuriken', 'ryusui', 'kudaki'], con = [], sin = []; let mv;
await Promise.all(evs.map(async (ev, i) => { if (!i) mv = await ev(MOVE); while (WS.length) { const w = WS.shift(); con.push(await ev(ARMA(w))); sin.push(await ev('PESO_ON=false;try{' + ARMA(w) + '}finally{PESO_ON=true}')); } }));
if (process.env.VER) { console.log(JSON.stringify(mv, (k, v) => (typeof v === 'number' ? +v.toFixed(3) : v), 1)); for (const [n, l] of [['con', con], ['sin', sin]]) for (const r of l) console.log(n, JSON.stringify(r, (k, v) => (typeof v === 'number' ? +v.toFixed(3) : v))); }
const { con: C, sin: S } = mv, f = (o) => Object.entries(o.giro).map(([g, r]) => `${g}° ${r.t.toFixed(2)}s`).join(' · ');
console.log('  con peso: ' + f(C) + `\n  sin peso: ` + f(S));
for (const [g, t] of [[30, 0.28], [60, 0.28], [90, 0.28], [120, 0.33], [-90, 0.28]]) ok(C.giro[g].t > 0 && C.giro[g].t <= t + 0.035, `giro de ${g}° en ${C.giro[g].t.toFixed(2)} s`, C.giro[g]);
ok(C.over < 3, `no se pasa del rumbo (${C.over.toFixed(1)}°)`); ok(C.dw < 125, `el giro no arranca de golpe (${C.dw.toFixed(0)}°/s en un fotograma; antes ${S.dw.toFixed(0)})`);
for (const g of [90, -90]) ok(C.giro[g].lead > 12 && C.giro[g].head > C.giro[g].lead && C.giro[g].roll > 4, `a ${g}° la cabeza y el pecho se adelantan y el cuerpo se tumba hacia dentro (pecho ${C.giro[g].lead.toFixed(0)}°, cabeza ${C.giro[g].head.toFixed(0)}°, lado ${C.giro[g].roll.toFixed(0)}°)`, C.giro[g]);
ok(C.arr === S.arr && C.par === S.par, `arrancar (${C.arr.toFixed(2)} s) y parar (${C.par.toFixed(2)} s) como antes`, [C.arr, S.arr, C.par, S.par]);
ok(C.lado <= S.lado + 0.08, `parado, sale hacia el lado en ${C.lado.toFixed(2)} s (antes ${S.lado.toFixed(2)})`);
ok(C.muro < 25, `un choque corta la inercia (${C.muro.toFixed(1)}° en un fotograma)`);
ok(C.atk === S.atk, `atacar en plena curva sale en el mismo fotograma (${C.atk})`, [C.atk, S.atk]); ok(C.off <= 5, `y la capa del cuerpo se apaga en ${(C.off / 60).toFixed(2)} s`);
const wr = (l, k, m) => l.reduce((a, r) => (m ? r[k] < a[k] : r[k] > a[k]) ? r : a);
ok(con.length === 14 && !con.some((r) => r.nan), 'las 14 armas, sin posiciones rotas'); ok(wr(con, 'bone').bone < 0.002, 'ningún hueso se estira');
{ const r = wr(con, 'hand'); ok(r.hand < 0.12, `las manos llegan (peor ${(r.hand * 100).toFixed(1)} cm, ${r.w})`); }
{ const r = wr(con, 'knee', 1); ok(r.knee > 0, `rodillas siempre hacia delante (peor ${r.knee.toFixed(2)}, ${r.w} ${r.kneeAt})`, con.map((r) => [r.w, r.knee.toFixed(2), r.kneeAt])); }
{ const n = (l, k) => l.reduce((a, r) => a + r[k], 0); ok(n(con, 'elbow') === 0 && n(con, 'inv') > 20, `ningún codo al revés (${n(con, 'elbow')} fotogramas; dándoles la vuelta a propósito la prueba ve ${n(con, 'inv')})`, con.map((r) => [r.w, r.elbow])); }
{ const r = wr(con, 'jump'), q = wr(sin, 'jump'); ok(r.jump < Math.max(0.45, q.jump * 1.1), `sin tirones (peor ${(r.jump * 100).toFixed(0)} cm, ${r.w} ${r.jumpAt}; antes ${(q.jump * 100).toFixed(0)})`); }
{ const v = (l) => Math.max(...l.map((r) => (r.slip / Math.max(1, r.n)) * 60)), t = (l) => l.reduce((a, r) => a + r.slip, 0); ok(v(con) < 1.3 && t(con) < t(sin), `en las curvas los pies patinan menos que antes (${t(con).toFixed(1)} m en total, antes ${t(sin).toFixed(1)}; peor arma ${v(con).toFixed(2)} m/s, antes ${v(sin).toFixed(2)})`); }
await b.close(); srv.close(); process.exit(bad ? 1 : 0);
