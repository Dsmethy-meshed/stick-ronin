/* Estela de la espada (r2-5): curva de verdad en las animaciones hechas a mano, igual en el juego y en el editor, sin tocar a quién dan los golpes.
   node tests/e2e/verify-estela.mjs    VER=1 cifras · GOLPES=1 imprime a quién da cada golpe (para comparar con otra versión) */
import { open, checker } from './editor-page.mjs';
const O = await open(), { ok, end } = checker(), p = await O.page('index.html');
await p.ev(`window.requestAnimationFrame=()=>0;startGame();kgHide();state='play';
 window.__calm=()=>{waveQueue=0;waveBreak=0;waveSpawnT=yokaiT=spiderT=raidT=1e9;oniLeft=1;state='play';P.hp=P.hpMax;P.inv=9;LOOT.length=MENAS.length=0};
 window.__swing=(key,o)=>{resetGame();state='play';const w=key.includes(':')?key.split(':')[0]:'katana';RUN.wpn=[genWeapon(w,0),genWeapon('maza')];wIdx=0;refreshSM();P.x=0;P.z=-2;P.y=groundAt(0,30,-2);pad.lx=0;pad.ly=o.run?1:0;for(let i=0;i<30;i++){zs.length=0;__calm();step()}
  zs.length=0;const hits=[];
  if(o.foes)for(let i=0;i<48;i++){const a=i*Math.PI/12,r=1+Math.floor(i/24)*.9;addZombie(P.x+Math.sin(a)*r,P.z+Math.cos(a)*r);const z=zs[zs.length-1];z.__n=i;z.s=1;z.r=.35;z.x=P.x+Math.sin(a)*r;z.z=P.z+Math.cos(a)*r;z.y=P.y;z.rise=0;z.hp=z.maxhp=1e9}
  trail.length=0;const T=[],seen=new Set();P.atk=null;startKF(key,KF[key],o.pow||0);const id=P.atk.id;let n=0;
  let live=0,ms=0;while(P.atk&&P.atk.id===id&&n++<150){const at=P.atk;if(o.foes){for(const z of zs)if(z.alive){const i=z.__n,a=i*Math.PI/12,r=1+Math.floor(i/24)*.9;z.x=P.x+Math.sin(a)*r;z.z=P.z+Math.cos(a)*r;z.y=P.y}}
   __calm();const h0=at.hitE.size,m0=performance.now();updateKF(at);ms=Math.max(ms,performance.now()-m0);live=Math.max(live,trail.filter(q=>time-q.t<TR_LIFE).length);if(at.hitE.size>h0)hits.push([n,[...at.hitE].slice(h0).map(z=>z.__n)]);
   for(const q of trail)if(Math.floor(q.id)===id&&!seen.has(q)){seen.add(q);T.push([q.a,q.b,n,q.id])}time+=DT;P.x+=P.vx*DT;P.z+=P.vz*DT}
  return{T,hits,live,ms}}`);
const keys = await p.ev(`return Object.keys(KF).filter(k=>KF[k].hits&&KF[k].hits.length&&(/^k(1|2|3|a)$/.test(k)||WT[k.split(':')[0]]))`);
const ang = (u, v) => { const l = Math.hypot(...u) * Math.hypot(...v) || 1; return (Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / l))) * 180) / Math.PI; }, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
/* esquina que se ve: el borde gira entre dos tramos rectos de más de 16 cm (al frenar y volver atrás la punta sí cambia de sentido, pero en tramos cortos) */
export function corners(T) {
  let step = 0, corner = 0; for (let i = 1; i < T.length; i++) if (T[i][3] === T[i - 1][3]) {
    step = Math.max(step, ang(sub(T[i][1], T[i][0]), sub(T[i - 1][1], T[i - 1][0])));
    if (i > 1 && T[i - 2][3] === T[i][3]) { const u = sub(T[i][1], T[i - 1][1]), v = sub(T[i - 1][1], T[i - 2][1]); if (Math.min(Math.hypot(...u), Math.hypot(...v)) > 0.161) corner = Math.max(corner, ang(u, v)); }
  } return { step, corner, n: T.length };
}
ok(keys.length >= 4, 'hay animaciones que medir: ' + keys.join(' '));
const G = {}, hits = {};
for (const k of keys) for (const run of [0, 1]) { const r = await p.ev(`return __swing('${k}',{run:${run}})`); if (r.T.length) G[k + (run ? ' corriendo' : '')] = { ...corners(r.T), live: r.live, ms: r.ms }; }
for (const k of keys) hits[k] = (await p.ev(`return __swing('${k}',{foes:1})`)).hits;
if (process.env.VER) for (const k in G) console.log(k, G[k].n + ' puntos', 'salto máximo ' + G[k].step.toFixed(1) + '°', 'esquina ' + G[k].corner.toFixed(0) + '°', 'a la vez ' + G[k].live, G[k].ms.toFixed(2) + ' ms');
if (process.env.GOLPES) console.log('GOLPES ' + JSON.stringify(hits));
ok(Object.values(G).every((g) => g.step < 5), 'la hoja avanza menos de 5° entre dos puntos de la estela', Object.entries(G).map(([k, g]) => [k, +g.step.toFixed(1)]));
ok(Object.values(G).every((g) => g.corner < 25), 'el borde de la estela no hace esquinas de más de 25°', Object.entries(G).map(([k, g]) => [k, Math.round(g.corner)]));
ok(Object.values(hits).some((h) => h.length), 'los golpes siguen dando', hits);
const tope = await p.ev(`return{cabe:TRM}`); { const m = Math.max(...Object.values(G).map((g) => g.live)); ok(m < tope.cabe, `caben todos los puntos vivos a la vez (${m} de ${tope.cabe})`); }
/* editor: la vista previa de la misma animación */
const e = await O.page('editor.html'); await e.ev('window.requestAnimationFrame=()=>0');
const E = await e.ev(`const R={};for(let i=0;i<lib.anims.length;i++){const a=lib.anims[i];if(!a.fx.some(f=>f.type==='trail'))continue;lib.cur=i;trail.length=0;T=0;playing=true;const L=[],seen=new Set();for(let t=0;t<a.dur;t+=1/60){T=t;fxStep(1/60);for(const q of trail)if(!seen.has(q)){seen.add(q);L.push([q.a,q.b,0,q.id])}}playing=false;R[a.slot]=L}return R`);
const EC = Object.fromEntries(Object.entries(E).filter(([, T]) => T.length).map(([k, T]) => [k, corners(T)]));
ok(Object.keys(EC).length > 0 && Object.values(EC).every((g) => g.step < 5 && g.corner < 25), 'en el editor la estela sale igual de curva', Object.entries(EC).map(([k, g]) => [k, g.n, +g.step.toFixed(1), Math.round(g.corner)]));
/* y en «Corriendo», donde se ve la mezcla de carrera y golpe */
const C = await e.ev(`const i=lib.anims.findIndex(a=>a.slot==='k1');selectAnim(i);SB.on=true;SB.seq=[-1];SB.gap=.5;SB.spd=1;SB.ani=SB.end=SB.lastA=SB.base=SB.ik=SB.ikR=null;SB.lv=null;SB.t=0;trail.length=0;const L=[],seen=new Set();for(let t=0;t<A().dur;t+=1/60){sbStep(1/60);render();fxStep(1/60);for(const q of trail)if(!seen.has(q)){seen.add(q);L.push([q.a,q.b,0,q.id])}}return L`), CC = corners(C);
ok(CC.n > 20 && CC.step < 7, `corriendo en el editor también (${CC.n} puntos, ${CC.step.toFixed(1)}° como mucho)`);
ok(!O.errs.length, 'sin errores de página', O.errs); await O.close(); end();
