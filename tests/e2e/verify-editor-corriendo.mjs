/* r1-6: «Corriendo» en el editor = atacar corriendo en el juego. Se corre en llano, se lanza cada ataque y se comparan los 12 puntos en el mismo instante.
   node tests/e2e/verify-editor-corriendo.mjs    VER=1 tabla por animación */
import { open, checker } from './editor-page.mjs';

const { ok, end } = checker(), O = await open(), VER = process.env.VER;
const [E, G] = await Promise.all([O.page('editor.html', { hasTouch: true, isMobile: true }), O.page('index.html')]);
const wt = await G.ev(`const o={};for(const k in WT)o[k]=[WT[k].run,WT[k].spd];return o`), ew = await E.ev('return RUNW');
ok(Object.keys(wt).every((k) => ew[k] && ew[k][0] === wt[k][0] && ew[k][1] === wt[k][1]), 'mismas armas, misma forma de correr y misma velocidad', { wt, ew });
/* a la vista y con toque */
const ui = await E.ev(`const r=i=>{const b=$(i).getBoundingClientRect();return[b.left,b.top,b.right,b.bottom,b.height]};return{q:r('bStill'),c:r('bMix'),w:innerWidth,on:SB.on}`);
ok(!ui.on && ui.q[0] >= 0 && ui.c[2] <= ui.w && ui.c[4] >= 36, 'el interruptor Quieto/Corriendo está a la vista', ui);
await E.ev(`selectAnim(lib.anims.findIndex(a=>a.slot==='k1'))`); await E.waitForTimeout(60); await E.tap('#bMix'); await E.waitForTimeout(500);
const mv = await E.ev(`const b=$('moMix').getBoundingClientRect();return{on:SB.on,lv:SB.lv,mix:b.width,r:b.right,v:+$('moR').value,over:document.elementFromPoint(b.left+b.width/2,b.top+b.height/2).id}`);
ok(mv.on && mv.lv > 0 && mv.mix > 90 && mv.r <= ui.w && mv.over === 'moR', 'al correr sale el mando de la mezcla junto a él y se puede tocar', mv);
const mix = await E.ev(`const f=v=>{$('moR').value=v;$('moR').oninput();return layerOf(A())};const a=f(0),d=f(.1),b=f(1);$('moR').onchange();return{a,d,b,saved:JSON.parse(localStorage.getItem('animeditor_v1')).anims[lib.cur].layer}`);
ok(mix.a.legs === 0 && mix.b.legs === 1 && mix.b.pel === 1 && Math.abs(mix.d.pel - 0.35) < 1e-6 && Math.abs(mix.d.chest - 0.7) < 1e-6 && mix.saved.legs === 1, 'el mando va de solo brazos a cuerpo entero y se guarda', mix);
await E.ev(`$('bUndo').click()`); await E.tap('#bStill'); ok(!(await E.ev('return SB.on')), 'y «Quieto» vuelve a la edición');

/* jugado de verdad */
await G.ev('window.requestAnimationFrame=()=>0;startGame();KGFX.pmodel=true;zmpBoot()'); await E.ev("if(zmKind!=='p')setModel('p')"); for (const q of [G, E]) await q.waitForFunction(() => window.__e('ZMP.ready||ZMP.failed'), null, { timeout: 60000 }); const anims = await E.ev('return JSON.stringify(lib.anims)');
await G.ev(`window.__a=${anims}`);
const R = await G.ev(`kgHide();state='play';const out=[];
 for(const a0 of window.__a){const s=a0.slot||'';if(a0.loop||s==='none'||!s)continue;const a=JSON.parse(JSON.stringify(a0)),wp=s.includes(':')?s.split(':')[0]:a.weapon,key=s.includes(':')?s.split(':')[1]:s;if(!WT[wp]||key==='wall')continue;/* caer de alto: en el aire */
  if(/plunge|air|otp/.test(key)||s==='yumi:ai'||(ATK[wp]&&ATK[wp][key]&&ATK[wp][key].plunge))continue;
  BOXES.length=0;BOXES.push(GROUND);BGN=-1;PHYS.invalidate();resetGame();kgHide();state='play';RUN.wpn=[genWeapon(wp,0),genWeapon('maza')];wIdx=0;refreshSM();
  P.x=P.z=P.y=0;P.vx=P.vy=P.vz=0;P.yaw=P.heading=P.ryaw=0;P.onGround=true;const calm=()=>{zs.length=0;waveQueue=0;waveBreak=99;waveSpawnT=yokaiT=spiderT=raidT=1e9;oniLeft=0;state='play';P.hp=999;hitstop=0;slowT=0;LOOT.length=MENAS.length=0;P.skx=P.skz=0;if(Math.abs(P.z)>12||Math.abs(P.x)>12){P.x=P.z=0;if(P.ik){P.ik.wL=P.ik.wR=null}}};
  pad.on=true;pad.lx=0;pad.ly=-1;for(let i=0;i<70;i++){calm();step()}
  /* el arco no es un ataque con golpes: el gesto lo pone bowStep. Se dispara de verdad (o se mantiene, para tensar) a la misma velocidad que el editor */
  if(SRBOW.SLOTS[key]&&wp==='yumi'){const v=Math.hypot(P.vx,P.vz),f=[],d=[P.vx,P.vz];let ph=null;/* aquí se sujeta la velocidad: sin esto el juego creería que frenas y echaría el tronco atrás */Object.defineProperty(P,'leanF',{get:()=>0,set(){},configurable:true});KF[s]=kfPrep(a);if(key==='ca'){press('atk');held.atk=true}else P.bwGo={k:key};let on=0;
   for(let i=0;i<400;i++){calm();P.vx=d[0];P.vz=d[1];if(key==='ca'&&P.charge&&P.charge.t>1.4)break;const h=P.ani&&P.ani.ph;step();const X=P.bw;if(!X||X.k!==key){if(on)break;continue}/* al mantener, antes sale la ráfaga */if(!on)ph=h;on=1;if(X.end)break;f.push([X.t,X.age,...P.Jdraw.map(q=>q.slice())])}
   held.atk=false;Object.defineProperty(P,'leanF',{value:0,writable:true,configurable:true,enumerable:true});out.push({n:a.name,wp,v,ph,key,f});continue}
  /* posturas de carga (SRGES): las pone gstStep mientras se mantiene atacar. Las de caer de alto no van corriendo */
  if(SRGES.SLOTS[s]){if(/:d[vl]$/.test(s))continue;const v=Math.hypot(P.vx,P.vz),f=[],d=[P.vx,P.vz];let ph=null,on=0,last=-1,top=0;Object.defineProperty(P,'leanF',{get:()=>0,set(){},configurable:true});KF[s]=kfPrep(a);if(key==='cg'){const k=SRGES.CFG[wp].run/v;d[0]*=k;d[1]*=k}if(key==='su')P.gsGo='su';else{press('atk');held.atk=true}
   for(let i=0;i<150;i++){calm();P.vx=d[0];P.vz=d[1];P.speed=Math.hypot(...d);const h=P.ani&&P.ani.ph;step();const X=P.gs;if(key==='cg'&&X&&X.age>.1&&!X.end)top=Math.max(top,Math.hypot(P.vx,P.vz));if(!X||X.k!==key||X.end){if(on)break;continue}if(!on)ph=h;on=1;if(X.t<last)break;/* al repetirse el ciclo ya no va a la par del editor */last=X.t;f.push([X.t,X.age,...P.Jdraw.map(q=>q.slice())])}
   held.atk=false;P.charge=P.whirl=null;Object.defineProperty(P,'leanF',{value:0,writable:true,configurable:true,enumerable:true});out.push({n:a.name,wp,v,ph,key,f,top});continue}
  const v=Math.hypot(P.vx,P.vz),ph=P.ani&&P.ani.ph;const A=kfPrep(a),mf=({...LAYER_DEF,...(A.layer||{})}).move;P.amv=[P.vx*mf,P.vz*mf];P.av=[P.vx*(1-mf)*.5,P.vz*(1-mf)*.5];P.atkFade=null;P.slidePh=P.land=0;startKF(key,A,0);const at=P.atk,f=[];
  for(let i=0;i<400&&P.atk===at;i++){calm();step();if(P.atk!==at||P.land>.9)break;/* tras el impacto en el suelo la cadera se hunde por el golpe: es un efecto del juego, no de la animación */f.push([Math.min(at.t,a.dur),at.age||0,...P.Jdraw.map(q=>q.slice())])}
  out.push({n:a.name,wp,v,ph,key,f})}
 pad.lx=pad.ly=0;return out`);
const N = ['cabeza', 'cuello', 'pecho', 'cadera', 'codo I', 'mano I', 'codo D', 'mano D', 'rodilla I', 'pie I', 'rodilla D', 'pie D'], UP = [0, 1, 2, 3, 4, 5, 6, 7], LEG = [8, 9, 10, 11];
ok(R.length > 25 && R.every((r) => r.v > 2), `${R.length} ataques lanzados corriendo`, R.filter((r) => r.v <= 2).map((r) => [r.n, r.v]).slice(0, 4));
{ const c = R.filter((r) => r.top), run = await G.ev('return Object.fromEntries(Object.entries(SRGES.CFG).map(([k,c])=>[k,c.run]))'); ok(c.length === 10 && c.every((r) => Math.abs(r.top - run[r.wp]) < 0.15), 'cargando se anda igual de deprisa que en el juego', c.map((r) => [r.wp, +r.top.toFixed(2), run[r.wp]])); }
const P2 = [];
for (const r of R) {
  const e = await E.ev(`selectAnim(lib.anims.findIndex(x=>x.name===${JSON.stringify(r.n)}));SB.on=true;SB.seq=[-1];SB.gap=1;SB.spd=1;SB.ani=SB.end=SB.lastA=SB.base=SB.ik=SB.ikR=null;SB.lv=null;const a=A(),ts=${JSON.stringify(r.f.map((x) => x[0]))};for(let i=0;i<70;i++){SB.t=a.dur+.3;sbStep(1/60);sbFrame()}SB.slidePh=0;if(${r.ph != null})SB.ani.ph=${r.ph ?? 0};const o=ts.map(t=>{SB.t=Math.min(t,a.dur-1e-5)-1/60;sbStep(1/60);return sbFrame().fr.J});SB.on=false;return o`);
  const m = N.map(() => 0); r.f.forEach((x, i) => { if (x[1] < 0.17) return; for (let j = 0; j < 12; j++) m[j] = Math.max(m[j], Math.hypot(x[2 + j][0] - e[i][j][0], x[2 + j][1] - e[i][j][1], x[2 + j][2] - e[i][j][2])); });
  const mx = (L) => L.reduce((b, j) => (m[j] > m[b] ? j : b), L[0]); P2.push({ n: r.n, arriba: +(m[mx(UP)] * 100).toFixed(1), en: N[mx(UP)], piernas: +(m[mx(LEG)] * 100).toFixed(1), en2: N[mx(LEG)] });
}
P2.sort((a, b) => Math.max(b.arriba, b.piernas) - Math.max(a.arriba, a.piernas)); if (VER) console.table(P2);
ok(P2.every((x) => x.arriba < 3), `cuerpo y brazos iguales que en el juego: ${Math.max(...P2.map((x) => x.arriba))} cm como mucho`, P2.filter((x) => x.arriba >= 3).slice(0, 5));
/* las piernas pueden ir un instante a destiempo al clavar o soltar un pie */
/* cargando vas a paso lento y el juego conserva el pie que ya tenías clavado al empezar: hasta que lo levanta va a su aire */
const lim = (x) => (/\(mantener\)$/.test(x.n) ? 20 : 13); ok(P2.every((x) => x.piernas < lim(x)), `piernas: ${Math.max(...P2.map((x) => x.piernas))} cm como mucho`, P2.filter((x) => x.piernas >= lim(x)).slice(0, 8));
ok(!O.errs.length, 'sin errores de página', O.errs.slice(0, 3));
await O.close(); end();
