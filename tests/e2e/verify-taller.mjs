/* El taller de modelos (modelo.html) con el protagonista de 4 huesos por punto: carga, dobla el cuerpo igual que el juego, pinta sin romper el reparto, deshace y exporta. */
import { open, checker } from './editor-page.mjs';
const O = await open(), { ok, end } = checker(), p = await O.page('modelo.html', { viewport: { width: 900, height: 700 } });
await p.waitForFunction(() => window.__S.mesh, null, { timeout: 30000 });
const st = () => p.ev('const g=S.Z.seg;let bad=0;for(let i=0;i<S.n;i++){let t=0;for(let k=0;k<4;k++)t+=g[i*8+4+k];if(Math.abs(t-1)>.01)bad++}return{bad,ch:S.changed.size,nw:S.Z.nw,seg:SEGN.length,vac:SEGN.filter(x=>!x||/undefined/.test(x)).length,sum:g.reduce((a,b,i)=>a+b*(i%8+1),0)}');
const a = await st(); ok(a.nw === 4 && !a.bad, 'el protagonista trae 4 huesos por punto y reparten el 100 %', a); ok(a.seg === 32 && !a.vac, 'los 32 huesos tienen nombre en español', a);
/* igual que el shader: altura, ancho y ningún punto perdido en cada postura */
for (const k of ['idle', 'fwd', 'up', 'tpose', 'rest']) { const r = await p.ev(`S.pose='${k}';const J=curJ(0);deform(J);let m=0,nan=0;for(let i=0;i<S.n;i++){let d=9;for(const j of J)d=Math.min(d,Math.hypot(S.pos[i*3]-j[0],S.pos[i*3+1]-j[1],S.pos[i*3+2]-j[2]));if(!(d<9))nan++;m=Math.max(m,d)}return{m,nan}`); ok(!r.nan && r.m < 0.45, `postura «${k}»: todo el cuerpo está donde los huesos`, r); }
await p.ev("S.pose='idle';S.paint=true;S.tab='w';S.seg=7;S.view='heat';recolor();buildPanel();deform(curJ(0));placeCam();renderer.render(scene,camera)");
const c = await p.ev("const r=cv.getBoundingClientRect(),i=S.Z.seg.findIndex((v,k)=>k%8===0&&v===7&&S.Z.seg[k+4]>.8)/8,v=new THREE.Vector3(S.pos[i*3],S.pos[i*3+1],S.pos[i*3+2]).project(camera);return{x:r.left+(v.x+1)/2*r.width,y:r.top+(1-v.y)/2*r.height}");
await p.mouse.move(c.x, c.y); await p.mouse.down(); await p.mouse.move(c.x + 8, c.y + 6, { steps: 3 }); await p.mouse.up();
const b = await st(); ok(b.ch > 0 && !b.bad, 'pintar cambia puntos y el reparto sigue sumando 100 %', b);
const j = await p.ev('const f=fixJSON(),k=Object.keys(f.w);return{n:k.length,l:k.length&&f.w[k[0]].length}'); ok(j.n === b.ch && j.l === 8, 'lo pintado se exporta con sus 4 huesos', j);
await p.ev("$('bUndo').onclick()"); const u = await st(); ok(Math.abs(u.sum - a.sum) < 0.01, 'deshacer devuelve los pesos de antes', [u.sum, a.sum]);
if (process.env.CAP) await p.screenshot({ path: process.env.CAP + '/taller.png' });
await p.ev("loadModel('zombie')"); await p.waitForFunction(() => window.__S.kind === 'zombie' && window.__S.mesh, null, { timeout: 30000 }); await p.waitForTimeout(400);
const z = await p.ev('return{nw:S.Z.nw,seg:SEGN.length,nan:S.pos.some(v=>!Number.isFinite(v))}'); ok(z.nw === 2 && z.seg === 11 && !z.nan, 'el zombi sigue con sus 11 tramos', z);
ok(!O.errs.length, 'sin errores', O.errs); await O.close(); end();
