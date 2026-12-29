/* Los efectos y la noche de niebla dentro de la Mesa AR (27 dic 2026). Mira los píxeles de verdad, en los dos ojos de unas Quest 3 emuladas:
   antes, los dibujos que miran a la cámara salían 45 veces más grandes (la escala de la mesa), fuera de la ventana, y no se veían; y verify-xr pasaba igual.
   Uso: IWER_DIR=carpeta node tests/e2e/verify-xr-efectos.mjs   ·   ROOT=otra-copia para comparar */
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { openAR } from './xr-page.mjs';

const here = path.dirname(fileURLToPath(import.meta.url)), shots = path.join(here, 'shots'); fs.mkdirSync(shots, { recursive: true });
let bad = 0; const check = (c, m) => { console.log(`[XR-FX] ${c ? '✓' : '✗'} ${m}`); if (!c) bad++; };
const O = await openAR(process.env.ROOT ? { root: process.env.ROOT } : {}), { p, ev } = O;
await O.head(0.2, 0.2);
/* lo que se ve en el centro del ojo izquierdo, justo después de dibujar */
await ev(`const g=renderer.getContext(),R=renderer.render.bind(renderer);window.__get=null;renderer.render=(s,c)=>{const a=renderer.info.render.frame;R(s,c);if(XRS.on&&window.__get){const v=renderer.xr.getCamera().cameras[0].viewport,w=v.z>>1,h=v.w>>1,b=new Uint8Array(w*h*4);g.readPixels(v.x+(v.z>>2),v.y+(v.w>>2),w,h,g.RGBA,g.UNSIGNED_BYTE,b);const f=window.__get;window.__get=null;f(b)}};
 window.__K={};const D=renderer.renderBufferDirect.bind(renderer);renderer.renderBufferDirect=(c,s,G,m,o,q)=>{const n=renderer.info.render.calls;D(c,s,G,m,o,q);const k=m===FLOORW.mat||m===FLOORW.beam?'suelo':'otros';window.__K[k]=(window.__K[k]||0)+renderer.info.render.calls-n}`);
const grab = (n) => p.evaluate((n) => new Promise((r) => { window.__get = (b) => { (window.__S ||= {})[n] = b; let s = 0; for (let i = 0; i < b.length; i += 4) s += b[i] + b[i + 1] + b[i + 2]; r(+(s / b.length / 0.75).toFixed(1)); }; }), n);
const diff = (a, b) => p.evaluate(([a, b]) => { const A = window.__S[a], B = window.__S[b]; let n = 0; for (let i = 0; i < A.length; i += 4) if (Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]) > 70) n++; return +((n / (A.length / 4)) * 100).toFixed(3); }, [a, b]);
/* de lo que cambia, cuánto cae donde toca: a menos de m metros de juego del sitio del efecto (los de antes dejaban trozos gigantes por toda la mesa) */
const near = (a, b, at, m) => ev(`const c=renderer.xr.getCamera().cameras[0],v=c.viewport,w=v.z>>1,q=(x,y,z)=>{const p=new THREE.Vector3(x,y,z).project(c);return[(p.x*.5+.5)*v.z-(v.z>>2),(p.y*.5+.5)*v.w-(v.w>>2)]},o=[P.x+${at},P.y+1,P.z],[X,Y]=q(...o),[X2,Y2]=q(o[0]+${m},o[1],o[2]),r2=(X2-X)**2+(Y2-Y)**2,A=window.__S['${a}'],B=window.__S['${b}'];let n=0,k=0;for(let i=0;i<A.length;i+=4)if(Math.abs(A[i]-B[i])+Math.abs(A[i+1]-B[i+1])+Math.abs(A[i+2]-B[i+2])>70){n++;const t=i/4;if((t%w-X)**2+(((t/w)|0)-Y)**2<r2)k++}return Math.round(100*k/Math.max(1,n))`);
/* escena quieta: nadie, rōnin parado y sin parpadeo; el efecto se repite congelado a un tercio de su vida */
const still = (fx = '') => ev(`clearInterval(window.__k);const P0=[P.x,P.z];INKV.clear();INKG.clear();parts.length=embers.length=0;window.__k=setInterval(()=>{zs.length=0;LOOT.length=0;P.inv=0;P.hp=100;P.x=P0[0];P.z=P0[1];P.vx=P.vz=0;${fx ? `INKV.clear();${fx};for(const e of INKV.list){e.t=e.life*.3;e.wait=0}` : ''}},15)`);

await ev(`KGFX.mist=false;KGFX.eyes=true;KGFX.flash=true`);
const FX = { estallido: `INKV.burst([P.x+1,P.y+1,P.z],1.2,{r:[1,.4,.1],k:[.3,0,0]})`, onda: `INKV.slam([P.x,P.y+.05,P.z],3,1,{yaw:0})`, sangre: `INKV.add({c:SRINK.CELL.nube,p:[P.x-1,P.y+1,P.z],s:.7,r:SRINK.RED,life:.5})`, destello: `INKV.add({life:.5,c:SRINK.CELL.destello,p:[P.x+1,P.y+1.2,P.z],s:.8,r:[.3,.7,1],k:[1,1,1]})` };
const AT = { estallido: [1, 2.2], onda: [0, 4.6], sangre: [-1, 1.8], destello: [1, 2.2] };
/* con el equipo cargado la medida baila de vez en cuando (29 dic 2026: 0 de 208 seguidas, 2 en tandas largas): si sale mal se mide una segunda vez; un fallo de verdad falla las dos */
const mide = async (k, w) => { await still(); await p.waitForTimeout(w); await grab('b'); await p.waitForTimeout(150); await grab('a'); const noise = await diff('a', 'b'); await still(FX[k]); await p.waitForTimeout(120); await grab('fx'); return [await diff('a', 'fx'), noise, await near('a', 'fx', ...AT[k])]; };
for (const k in FX) { let [d, noise, z] = await mide(k, k === 'estallido' ? 1500 : 400); if (!(d > noise + 0.15 && z >= 80)) { console.log(`[XR-FX]   ${k}: segunda medida (la primera: ${d} %, ${noise} %, ${z} %)`); [d, noise, z] = await mide(k, 1000); } check(d > noise + 0.15 && z >= 80, `${k}: se ve en las gafas, en su sitio y con su tamaño (${d} % del centro, sin efecto ${noise} %; el ${z} % donde toca)`); }
await still(`for(let i=0;i<3;i++)INKV.burst([P.x+(i-1)*1.6,P.y+1,P.z],1.1,{r:[[1,.4,.1],[.3,.7,1],[.8,.1,.2]][i],k:[.2,0,0]})`); await p.waitForTimeout(150); await p.screenshot({ path: path.join(shots, 'xr-fx-papel.png') });

/* noche de niebla */
await still(); await p.waitForTimeout(200); const day = await grab('dia'); await ev(`KGFX.mist=true;KGFX.mistF=0`); await p.waitForTimeout(250); const night = await grab('noche'); await ev(`KGFX.mistF=2`); await p.waitForTimeout(250); const fog = await grab('niebla');
check(night < day * 0.75, `de noche la mesa se oscurece (${day} → ${night})`); const fd = await diff('noche', 'niebla'); check(fd > 10, `la niebla se ve sobre la mesa (cambia el ${fd} % del centro)`);
await ev(`KGFX.mistF=1`); await still(FX.estallido); await p.waitForTimeout(200); await grab('luz'); await still(); await p.waitForTimeout(400); await grab('sinluz'); check((await diff('sinluz', 'luz')) > 0.3, 'de noche el golpe se ve y alumbra alrededor');

/* ojos rojos y armas del suelo */
await ev(`clearInterval(window.__k);zs.length=0;for(let i=0;i<8;i++)spawnZombie();let i=0;for(const e of zs){const a=i++*.8;e.x=P.x+Math.sin(a)*3.5;e.z=P.z+Math.cos(a)*3.5;e.y=P.y}`); await p.waitForTimeout(250);
const eyes = await ev('return GLOW.eyes'); check(eyes >= 8, `los enemigos tienen los ojos rojos (${eyes} ojos)`); await p.screenshot({ path: path.join(shots, 'xr-fx-noche.png') });
await ev(`zs.length=0;LOOT.length=0;['katana','maza','nito','yumi','kama','ofuda'].forEach((t,i)=>LOOT.push({x:P.x+(i%3-1)*3,y:P.y,z:P.z+(i<3?-3:3),item:{uid:UID++,kind:'arma',type:t,rar:i%4},t:0}))`); await p.waitForTimeout(150);
const c = await p.evaluate(async () => { const f = XRS.frames; window.__K = {}; await new Promise((r) => setTimeout(r, 500)); return window.__K.suelo / (XRS.frames - f); }); check(c > 0 && c <= 4.5, `seis armas en el suelo, ${c.toFixed(1)} llamadas de dibujo con los dos ojos (antes 14)`);

/* los otros mapas: sin errores y también de noche */
/* en las islas de los cerezos (mapa 1) siempre es de día: la niebla es clara y no oscurece la mesa */
{ await ev('KGFX.mist=false;setMap(1);zs.length=0'); await p.waitForFunction(() => window.__e('CER.ready'), null, { timeout: 30000 }); await still(); await p.waitForTimeout(400); const l0 = await grab('islas0'); await ev('KGFX.mist=true'); await p.waitForTimeout(300); const l = await grab('islas'); await p.screenshot({ path: path.join(shots, 'xr-fx-mapa1.png') }); await ev('KGFX.mistF=2'); await p.waitForTimeout(300); await grab('islas2'); await ev('KGFX.mistF=1'); const d = await diff('islas0', 'islas2'), on = await ev('return[mistOn(),nightOn()]'), y = await ev('return[XRS.board.center[1],CER.L.base]'); check(on[0] && !on[1] && l > 60 && l > l0 * 0.97 && l < l0 * 1.35 && d > 8 && y[0] === y[1], `mapa 1: niebla de día (${l0} → ${l}, con el deslizador al máximo cambia el ${d} %) y con el suelo de las islas apoyado en la mesa (${y})`); }
for (const m of [2, 3, 4]) { await ev(`KGFX.mist=false;setMap(${m});P.x=0;P.z=2;P.y=groundAt(0,30,2);zs.length=0`); await p.waitForTimeout(1500); await still(); await p.waitForTimeout(300); const a = await grab('m0'); await ev('KGFX.mist=true'); await p.waitForTimeout(300); const b = await grab('m1'), d = await diff('m0', 'm1'); await p.screenshot({ path: path.join(shots, `xr-fx-mapa${m}.png`) }); check(d > 10, `mapa ${m}: la noche y la niebla cambian la mesa (${a} → ${b}, ${d} %)`); }
/* al salir, la pantalla vuelve a lo suyo */
await ev('XRS.exit&&XRS.exit()'); await p.waitForFunction(() => !XRS.on, null, { timeout: 15000 }).catch(() => {}); await p.waitForTimeout(600);
const out = await ev('return[XRS.on,INKV.zoom,INKV.op===SRINK.OPA.stamp,trMat.uniforms.uOp.value===SRINK.OPA.trail]'); check(!out[0] && out[1] === 1 && out[2] && out[3], 'al salir de la mesa los efectos vuelven a su tamaño de pantalla ' + JSON.stringify(out));
check(!O.errs.length, 'sin errores ' + O.errs.slice(0, 2).join(' | '));
await O.close(); console.log(bad ? `[XR-FX] ${bad} FALLOS` : '[XR-FX] EFECTOS EN LA MESA OK'); process.exit(bad ? 1 : 0);
