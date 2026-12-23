/* Campaña 2, c2-10: sellos de calamidad, sello dorado y altar de kintsugi en el juego real. node tests/e2e/verify-contratos.mjs
   SHOTS=carpeta guarda capturas de la armería y el altar en 3 tamaños */
import { chromium } from 'playwright-core';
import { findChrome, noNet } from './chrome.mjs';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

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
const ctx = await b.newContext({ viewport: { width: 412, height: 915 } });
const p = await ctx.newPage(); await noNet(p);
let bad = 0;
const ok = (c, m, x) => { if (!c) bad++; console.log((c ? '✓ ' : '✗ ') + m + (c ? '' : ' ' + JSON.stringify(x))); };
p.on('pageerror', (e) => ok(false, 'error de página: ' + e.message));
const SHOTS = process.env.SHOTS, SIZES = [[412, 915], [360, 560], [667, 320]];
/* una cuenta vieja: árbol v2 sin cal ni alt, con los tres retos abiertos */
const OLD = { gold: 9000, total: 9000, p20: 1, t: { nan1: 1, nan2: 1, nan3: 1 }, r: { t: 120, r: 120, s: 80, h: 40 }, s: {}, lg: {}, off: {}, v: 2 };
await p.addInitScript((o) => { localStorage.setItem('stickronin_name', 'Prueba'); localStorage.setItem('stickronin_fjtip', '1'); if (!localStorage.getItem('stickronin_meta')) localStorage.setItem('stickronin_meta', JSON.stringify(o)); }, OLD);
const url = `http://127.0.0.1:${srv.address().port}/index.html`;
await p.goto(url);
await p.waitForFunction(() => window.__e, null, { timeout: 30000 });
const ev = (s) => p.evaluate((s) => window.__e(`(()=>{${s}})()`), s);
await p.waitForTimeout(2500);

/* cuenta vieja: carga sin cal ni alt y sus tres sellos siguen abiertos */
let r = await ev(`return{cal:META.cal,alt:META.alt,m:mtNanMask(),mul:nanMulOf(7)}`);
ok(r.cal.max === 0 && JSON.stringify(r.alt) === '{"w":{},"om":null}' && r.m === 7 && Math.abs(r.mul - 2.2) < 1e-9, 'la cuenta vieja carga y conserva sus 3 retos', r);

/* armería */
await ev(`startGame()`); await p.waitForTimeout(700);
r = await ev(`return{st:state,mode:KGO.dataset.mode,btn:document.querySelectorAll('#kgo .cal').length,lk:document.querySelectorAll('#kgo .cal.lk').length}`);
ok(r.mode === 'arm' && r.btn === 10 && r.lk === 7, 'la armería enseña 10 sellos: 3 abiertos y 7 con candado', r);
await p.click('#kgo .cal[data-b="1"]'); await p.click('#kgo .cal[data-b="4"]');
await p.click('#kgo .cal[data-b="64"]');
r = await ev(`return{nan:KARM.nan,tip:document.querySelector('#kgo .caltip').textContent,hdr:document.querySelector('#kgo .mtnan').textContent}`);
ok(r.nan === 5 && /Supera la oleada 20/.test(r.tip) && /Nivel 2/.test(r.hdr) && /1,8/.test(r.hdr), 'activar sellos suma nivel y botín; el candado no se activa', r);
/* desbloqueo progresivo */
r = await ev(`const o=[0,1,2,3,7,9].map(m=>{META.cal.max=m;return mtNanMask()});META.cal.max=0;return o`);
ok(JSON.stringify(r) === JSON.stringify([7, 15, 31, 63, 1023, 1023]), 'cada nivel superado abre un sello más', r);
/* capturas de la armería con todo abierto */
await ev(`META.cal.max=4;META.cal.w={katana:3,yumi:1,nito:4};META.alt.w={katana:12,yumi:3};KARM.nan=1|8|16;KARM.ctip=16;kgRenderArm()`);
const shot = async (n) => { if (!SHOTS) return; for (const [w, h] of SIZES) { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(250); await ev(`const e=KGO.querySelector('.caltip')||KGO.querySelector('.alt');if(e)e.scrollIntoView({block:'end'})`); await p.waitForTimeout(150); await p.screenshot({ path: `${SHOTS}/${n}-${w}x${h}.png` }); } await p.setViewportSize({ width: 412, height: 915 }); await p.waitForTimeout(150); };
const over = async (m) => { for (const [w, h] of SIZES) { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(150); const o = await ev(`const e=KGO.querySelector('.kwrap')||KGO;return{sw:e.scrollWidth,cw:e.clientWidth,dw:document.documentElement.scrollWidth,iw:innerWidth,btn:[...KGO.querySelectorAll('button')].filter(x=>{const q=x.getBoundingClientRect();return q.width>0&&q.right>innerWidth+1}).length}`); ok(o.dw <= o.iw && o.sw <= o.cw + 1 && o.btn === 0, `${m} sin desbordar en ${w}x${h}`, o); } await p.setViewportSize({ width: 412, height: 915 }); };
await shot('armeria'); await over('armería');
r = await ev(`return[...KGO.querySelectorAll('.kwt')].filter(x=>x.querySelector('.kcal')).map(x=>x.dataset.t+':'+x.querySelector('.kcal').textContent)`);
ok(r.includes('katana:印3') && r.includes('nito:印4') && r.includes('yumi:印1'), 'sello dorado por arma visible en la armería', r);
/* entrar con sellos: el guardado los lleva */
await ev(`KARM.nan=1|8|16;KGH.ago()`); await p.waitForTimeout(500);
r = await ev(`const s=JSON.parse(localStorage.getItem('stickronin_arm'));return{nan:RUN.nan,saved:s.nan}`);
ok(r.nan === 25 && r.saved === 25, 'la partida lleva los sellos', r);
await ev(`kgHide();state='play';RUN.kg=RUN.kg||{};refreshSM();window.__run=n=>{for(let i=0;i<n;i++){P.hp=P.hpMax;P.inv=1;step()}}`);

/* efectos, uno a uno. El juego deja de correr solo (r0-4): antes seguía entre comprobaciones, acababa la oleada y abría un menú si el equipo iba lento */
await ev(`window.requestAnimationFrame=()=>0;kgHide();state='play';waveBreak=0;waveQueue=1;waveSpawnT=yokaiT=spiderT=raidT=1e9;zs.length=0;P.dead=false;P.hp=P.hpMax`);
r = await ev(`const mk=n=>{RUN.nan=n;zs.length=0;PERIL.length=0;const S=spawnYokai('oni');S.stT=.85;peril(S,.85,{k:'circle',r:2,sts:['wind']});return{st:S.stT,d:PERIL[PERIL.length-1].dur}};const a=mk(0),b=mk(8),c=mk(0);RUN.nan=8;zs.length=0;const S=spawnYokai('oni');S.stT=.65;peril(S,1.7,{k:'circle',r:4});const long=S.stT;zs.length=0;return{a,b,long}`);
ok(r.a.st === .85 && r.a.d === .85 && Math.abs(r.b.st - .68) < 1e-9 && Math.abs(r.b.d - .68) < 1e-9 && r.long === .65, 'Alarma: el aviso y la espera duran un 20 % menos', r);
r = await ev(`const cnt=n=>{RUN.nan=n;zs.length=0;bossDone=false;wave=10;spBoss();const o=zs.filter(z=>z.kind==='oni'&&z.raid).length,j=zs.filter(z=>isBoss(z)).length;zs.length=0;return[o,j]};return{sin:cnt(0),con:cnt(16)}`);
ok(r.sin[0] === 0 && r.con[0] === 3 && r.con[1] === 1, 'Escolta: el jefe llega con 3 onis en la oleada 10', r);
r = await ev(`const cnt=(n,w)=>{RUN.nan=n;zs.length=0;wave=w;spBoss();const j=zs.filter(z=>isBoss(z)).length;zs.length=0;return j};return{a:cnt(0,15),b:cnt(512,15),c:cnt(0,20),d:cnt(512,20),e:cnt(512,10)}`);
ok(r.a === 1 && r.b === 2 && r.c === 2 && r.d === 3 && r.e === 1, 'Doble jefe: 2 en la oleada 15 y 3 en la 20', r);
r = await ev(`RUN.kg.shopB=RUN.kg.shopB||{};const k=Object.keys(SHOP.items)[0];RUN.nan=0;const a=shopPrice(k);RUN.nan=32;const b=shopPrice(k);return{a,b}`);
ok(r.b === Math.round(r.a * 1.5) || Math.abs(r.b - r.a * 1.5) <= 1, 'Usurero: la tienda cuesta la mitad más', r);
r = await ev(`RUN.nan=0;const a=dashRC();RUN.nan=128;const b=dashRC();return{a,b}`);
ok(Math.abs(r.b / r.a - 1.6) < .01, 'Cansancio: el dash tarda un 60 % más en volver', r);
r = await ev(`RUN.nan=0;const a=[1,2,5,9].map(champP);RUN.nan=256;const b=[1,2,5,9].map(champP);return{a,b}`);
ok(r.b[0] === r.a[0] && r.b[1] >= .12 && r.b[1] > r.a[1] * 2 && r.b[3] > r.a[3], 'Linaje: campeones desde la oleada 2 y más seguidos', r);
/* zombi normal: el 6 % sale acorazado y su armadura para el golpe, y entonces esta comprobación fallaba (r0-4) */
r = await ev(`const plain=e=>{e.zt=undefined;e.yr=e.yrMax=0};RUN.nan=64;wave=6;zs.length=0;EZ.length=0;addZombie(3,0,3,false);const e=zs[0];e.spawnT=0;plain(e);kgChamp(e,'aka');const ch=!!e.champ;e.hp=.01;procKill(e,[0,1,0],false,true,99);const a=EZ.length;RUN.nan=0;EZ.length=0;addZombie(3,0,3,false);const f=zs[zs.length-1];f.spawnT=0;plain(f);kgChamp(f,'aka');f.hp=.01;procKill(f,[0,1,0],false,true,99);return{ch,con:a,sin:EZ.length,r:a&&EZ[0]}`);
ok(r.ch && r.con === 1 && r.sin === 0, 'Ceniza: el campeón muerto deja un charco de veneno', r);
r = await ev(`RUN.nan=0;const a=nanMul();RUN.nan=1023;const b=nanMul();RUN.nan=1|8;const c=nanMul();SIEGE.on=true;const d=calOn('alarma');SIEGE.on=false;const t=TRAIN;TRAIN={};const e=calOn('alarma');TRAIN=t;RUN.nan=8|16|32;const lv=calLevel(RUN.nan);RUN.nan=0;return{a,b,c,d,e,lv}`);
ok(r.a === 1 && r.b === 4 && Math.abs(r.c - 1.55) < 1e-9 && !r.d && !r.e && r.lv === 3, 'recompensa por sello con tope, y nada en asedio ni dojo', r);
/* el botín sube de verdad */
r = await ev(`RUN.nan=0;RUN.gold=0;mtGold(100);const a=RUN.gold;RUN.nan=1|2|4|8;RUN.gold=0;mtGold(100);const b=RUN.gold;RUN.nan=0;return{a,b}`);
ok(r.a > 0 && Math.abs(r.b / r.a - 2.45) < .01, 'el oro sube ×2,45 con 4 sellos', r);
/* ganar la oleada 20 */
r = await ev(`RUN.nan=1|8|16;RUN.calDone=0;RUN.sw=1;wave=20;META.cal={max:0,w:{}};const t0=RUN.wpn.map(w=>w.type);calWin();const a=JSON.stringify(META.cal);const stored=JSON.parse(localStorage.getItem('stickronin_meta')).cal;wave=20;RUN.nan=1;calWin();return{a,t0,again:JSON.stringify(META.cal)===a,stored,mask:mtNanMask()}`);
ok(r.stored.max === 3 && r.t0.every((t) => r.stored.w[t] === 3) && r.again && r.mask === 63, 'ganar la oleada 20 con 3 sellos sube el nivel, marca las armas y abre otro sello', r);
r = await ev(`RUN.nan=1|8;RUN.calDone=0;RUN.sw=10;META.cal={max:0,w:{}};wave=20;calWin();const a=META.cal.max;RUN.sw=1;wave=19;calWin();const b=META.cal.max;RUN.calDone=0;RUN.nan=0;wave=20;calWin();return{a,b,c:META.cal.max}`);
ok(r.a === 0 && r.b === 0 && r.c === 0, 'saltar oleadas, no llegar a la 20 o no llevar sellos no cuenta', r);
r = await ev(`RUN.calDone=0;RUN.nan=3;RUN.sw=1;wave=20;META.cal={max:0,w:{}};mtWave();return META.cal`);
ok(r.max === 2, 'mtWave registra la victoria', r);

/* altar */
await ev(`META.cal={max:0,w:{}};META.alt={w:{},om:null};META.gold=2000;META.r={t:40,r:40,s:40,h:10};mtSave();mtOpen('arm')`); await p.waitForTimeout(1000);
r = await ev(`return{tab:!!KGO.querySelector('[data-k=mtTab][data-i="8"]'),n:KGO.querySelectorAll('.mttab').length}`);
ok(r.tab, 'el altar aparece en el árbol si hay algo que hacer', r);
await p.click('[data-k=mtTab][data-i="8"]'); await p.waitForTimeout(300);
await shot('altar'); await over('altar');
const g0 = await ev(`return META.gold`);
await p.waitForTimeout(300); await p.click('.altw [data-t="katana"]'); await p.waitForTimeout(150);
r = await ev(`return{rk:META.alt.w.katana,g:META.gold,t:META.r.t,saved:JSON.parse(localStorage.getItem('stickronin_meta')).alt.w.katana}`);
ok(r.rk === 1 && r.g === g0 - 300 && r.t === 34 && r.saved === 1, 'templado maestro: sube un rango y cobra oro y 角', r);
r = await ev(`const c=n=>{META.alt.w.katana=n;return{d:altDmg(n),s:mtSkin('katana')}};RUN.nan=0;state='play';const o=[0,3,10,25,60].map(c);META.alt.w.katana=20;refreshSM();const dm=SM.dmg;META.alt.w.katana=0;refreshSM();const d0=SM.dmg;const t=weapon&&RUN.wpn[wIdx].type;return{o,rel:dm/d0,t}`);
ok(r.o.map((x) => String(x.s)).join() === 'null,#e2c275,#c8102e,#17121c,#17121c', 'mtSkin: oro, carmesí y obsidiana', r);
ok(r.t !== 'katana' || Math.abs(r.rel - 1.1) < .005, 'el daño sube hasta +10 % con 20 rangos', r);
/* omamori */
await ev(`META.alt={w:{},om:null};META.r={t:40,r:40,s:40,h:10};mtRender()`);
await p.click('.altka[data-id="yuki"]'); await p.waitForTimeout(100);
await p.click('.altpay [data-r="s"]'); await p.waitForTimeout(150);
r = await ev(`return{om:META.alt.om,s:META.r.s,saved:JSON.parse(localStorage.getItem('stickronin_meta')).alt.om}`);
ok(r.om === 'yuki' && r.s === 30 && r.saved === 'yuki', 'omamori: elegir dios y pagar 10 桜', r);
await ev(`KGH.mtGo()`); await p.waitForTimeout(300);
r = await ev(`return{mode:KGO.dataset.mode,txt:(KGO.querySelector('.mtsw')||{}).textContent}`);
ok(/Omamori/.test(r.txt || ''), 'la armería avisa del omamori pendiente', r);
await ev(`KARM.w=['katana','yumi'];KARM.nan=0;KGH.ago()`); await p.waitForTimeout(400);
r = await ev(`kgHide();state='play';const g=RUN.kg.om,o=META.alt.om;wave=1;zs.length=0;kgWaveStart();return{g,o,ka:RUN.kg.hok&&RUN.kg.hok[0].ka,left:RUN.kg.om}`);
ok(r.g === 'yuki' && r.o === null && r.ka === 'yuki' && r.left === null, 'el omamori fija el primer santuario y se gasta', r);
/* nada que hacer: sin altar */
await ev(`META.r={t:0,r:0,s:0,h:0};META.gold=0;META.alt.om='raijin';MTTAB=0;mtOpen('arm')`); await p.waitForTimeout(900);
r = await ev(`return!!KGO.querySelector('[data-k=mtTab][data-i="8"]')`);
ok(r === false, 'sin recursos el altar no aparece', r);
/* guardado y continuar con una cuenta vieja */
await ev(`kgHide();startGame();RUN.nan=7|16;RUN.kg.om='raijin';saveRun()`); await p.waitForTimeout(300);
const sv = await p.evaluate(() => localStorage.getItem('stickronin_run_v1'));
const old = JSON.stringify(OLD);
const p2 = await ctx.newPage(); await noNet(p2);
p2.on('pageerror', (e) => ok(false, 'error de página (2): ' + e.message));
await p2.addInitScript(([s, o]) => { localStorage.clear(); localStorage.setItem('stickronin_name', 'Prueba'); localStorage.setItem('stickronin_fjtip', '1'); localStorage.setItem('stickronin_meta', o); localStorage.setItem('stickronin_run_v1', s); }, [sv, old]);
await p2.goto(url); await p2.waitForFunction(() => window.__e, null, { timeout: 30000 }); await p2.waitForTimeout(2000);
const ev2 = (s) => p2.evaluate((s) => window.__e(`(()=>{${s}})()`), s);
r = await ev2(`continueRun();return{nan:RUN.nan,om:RUN.kg.om,lv:calLevel(RUN.nan),m:META.cal.max}`);
ok(r.nan === 23 && r.om === 'raijin' && r.lv === 4 && r.m === 0, 'continuar una partida guardada con sellos y una cuenta v2', r);
await p2.close();

const errs = await p.evaluate(() => window.__errs || {});
ok(!(errs.n || errs.length), 'sin errores en el juego', errs);
await b.close(); srv.close();
console.log(bad ? `${bad} FALLO(S)` : 'CONTRATOS OK'); process.exit(bad ? 1 : 0);
