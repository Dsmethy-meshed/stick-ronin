/* r1-1: lo que se ve en el editor es lo que se ve en el juego.
   1) la fórmula: todas las animaciones a 60 pasos por segundo, los 12 puntos y la punta del arma, a menos de 1 cm.
   2) el ataque jugado de verdad, quieto y sobre suelo llano.
   node tests/e2e/verify-editor-juego.mjs    VER=1 tabla por animación */
import fs from 'node:fs';
import path from 'node:path';
import { open, checker, root } from './editor-page.mjs';

const { ok, end } = checker(), O = await open(), VER = process.env.VER;
const E = await O.page('editor.html'), G = await O.page('index.html');
const dir = path.join(root, 'animaciones'), extra = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).flatMap((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')).anims || []);
/* casos que las de serie no tienen: ajustes guardados en la animación, voltereta, pies fijados y sueltos a mano, tramo a saltos */
const T = (await E.ev('return JSON.stringify(lib.anims)')), base = JSON.parse(T), k3 = base.find((a) => a.slot === 'k3'), k1 = base.find((a) => a.slot === 'k1');
const mk = (a, n, f) => { const c = JSON.parse(JSON.stringify(a)); c.name = n; f(c); return c; };
extra.push(mk(k3, 'P · con física', (c) => { c.phys = { on: true }; }), mk(k1, 'P · física pesada', (c) => { c.phys = { on: true, body: 0.9, arm: 0.9, bounce: 0.6, balance: 0.6, gravity: 12 }; }), mk(k1, 'P · voltereta', (c) => c.keys.forEach((k, i) => { k.rx = i * 60; k.rz = i * 15; })),
  mk(k3, 'P · pies a mano', (c) => c.keys.forEach((k, i) => { k.pin = { fL: i % 2 ? 'off' : 'on', fR: 'on' }; })), mk(k1, 'P · a saltos', (c) => { c.keys[1].ease = 'step'; }), mk(k1, 'P · en bucle', (c) => { c.loop = true; }));
await E.ev(`window.__x=${JSON.stringify(extra)}`); await G.ev(`window.__x=${JSON.stringify(extra)}`);
const anims = [...base, ...extra];
const eF = await E.ev(`return [...lib.anims,...window.__x].map(a=>{const n=Math.ceil(a.dur*60),o=[];for(let i=0;i<=n;i++){const t=Math.min(a.dur,i/60),f=liveData(a,t),J=f.J.map(l=>toW(f,l)),d=dirToW(f,f.blade),w=wPos(f,J[7],d);o.push([...J,add3(w,d)])}return o})`);
await G.ev(`window.__a=${JSON.stringify(anims)}`);
const gF = await G.ev(`P.yaw=0;P.x=P.y=P.z=0;return window.__a.map(a=>{a=JSON.parse(JSON.stringify(a));const n=Math.ceil(a.dur*60),o=[];for(let i=0;i<=n;i++){const t=Math.min(a.dur,i/60),f=kfSample(kfPrep(a),t),w=kfWorld(f),p=kfWPos(f,w.J[7],w.bd),R=[f.root[0],0,f.root[2]];o.push([...w.J,add3(p,w.bd)].map(q=>add3(q,R)))}return o})`);
const D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), N = ['cabeza', 'cuello', 'pecho', 'cadera', 'codo I', 'mano I', 'codo D', 'mano D', 'rodilla I', 'pie I', 'rodilla D', 'pie D', 'punta'];
const L = anims.map((a, i) => { const m = N.map(() => 0); eF[i].forEach((f, s) => f.forEach((q, j) => { m[j] = Math.max(m[j], D(q, gF[i][s][j])); })); const mx = Math.max(...m); return { n: a.name, cm: +(mx * 100).toFixed(1), en: N[m.indexOf(mx)], pie: +(Math.max(m[9], m[11]) * 100).toFixed(1), punta: +(m[12] * 100).toFixed(1) }; }).sort((a, b) => b.cm - a.cm);
if (VER) console.table(L.slice(0, 25));
ok(anims.length > 40, `${anims.length} animaciones, ${eF.reduce((s, f) => s + f.length, 0)} posturas comparadas`);
ok(L.every((x) => x.cm < 1), `editor y juego, misma postura: diferencia máxima ${L[0].cm} cm`, L.filter((x) => x.cm >= 1).slice(0, 6));

/* 2) jugado: el ataque entero, quieto, sin enemigos. Se compara con el editor en el mismo instante de la animación, pasada la entrada desde la guardia (0,17 s) */
await G.ev('window.requestAnimationFrame=()=>0;startGame()');
const R = await G.ev(`kgHide();state='play';const out=[];
 for(const[ai,a0]of window.__a.entries()){const s=a0.slot||'';if(a0.loop||s==='none'||!s)continue;const a=JSON.parse(JSON.stringify(a0)),wp=s.includes(':')?s.split(':')[0]:a.weapon,key=s.includes(':')?s.split(':')[1]:s;if(!WT[wp]||key==='wall')continue;
  const air=/plunge|air|otp/.test(key)||(ATK[wp]&&ATK[wp][key]&&ATK[wp][key].plunge);if(air)continue;
  BOXES.length=0;BOXES.push(GROUND);BGN=-1;PHYS.invalidate();resetGame();kgHide();state='play';RUN.wpn=[genWeapon(wp,0),genWeapon('maza')];wIdx=0;refreshSM();
  P.x=P.z=P.y=0;P.vx=P.vy=P.vz=0;P.yaw=P.heading=P.ryaw=0;P.onGround=true;pad.lx=pad.ly=0;const calm=()=>{zs.length=0;waveQueue=0;waveBreak=99;waveSpawnT=yokaiT=spiderT=raidT=1e9;oniLeft=0;state='play';P.hp=999;hitstop=0;slowT=0;LOOT.length=MENAS.length=0};
  for(let i=0;i<20;i++){calm();step()}
  P.x=P.z=0;P.yaw=0;P.amv=[0,0];P.av=[0,0];const A=kfPrep(a);startKF(key,A,0);const at=P.atk,f0=[];for(let i=0;i<400&&P.atk===at;i++){calm();step();if(P.atk!==at)break;f0.push([Math.min(at.t,a.dur),at.age||0,...P.Jdraw.map(l=>toW(P,P.ryaw,l))])}
  out.push({n:a.name,ai,t0:0,f:f0})/* por orden y no por nombre: la carpeta guarda también versiones anteriores con el mismo nombre */}
 return out`);
await E.ev(`window.__a=${JSON.stringify(anims)}`);
const P2 = [];
for (const r of R) { const e = await E.evaluate(([n, ts]) => window.__e(`(()=>{const a=window.__a[${n}];return ${JSON.stringify(ts)}.map(t=>{const f=liveData(a,t);return f.J.map(l=>toW(f,l))})})()`), [r.ai, r.f.map((x) => x[0])]);
  /* el origen del ataque: la raíz al empezar (en «cargado» y «al soltar» la animación arranca a mitad) */
  let mx = 0, at = ''; r.f.forEach((x, i) => { if (x[1] < 0.17) return; const o = [x[5][0] - e[i][3][0], 0, x[5][2] - e[i][3][2]]; if (!r.o) r.o = o; for (let j = 0; j < 12; j++) { const d = D([x[2 + j][0] - r.o[0], x[2 + j][1], x[2 + j][2] - r.o[2]], e[i][j]); if (d > mx) { mx = d; at = N[j] + ' ' + x[0].toFixed(2) + 's'; } } });
  P2.push({ n: r.n, pasos: r.f.length, cm: +(mx * 100).toFixed(1), en: at }); }
P2.sort((a, b) => b.cm - a.cm); if (VER) console.table(P2.slice(0, 40));
ok(P2.length > 25, `${P2.length} ataques jugados de verdad`);
ok(P2.every((x) => x.cm < 3), `en la partida, el muñeco sigue a la animación: ${P2[0].cm} cm como mucho`, P2.filter((x) => x.cm >= 3).slice(0, 6));
ok(!O.errs.length, 'sin errores de página', O.errs.slice(0, 3));
await O.close(); end();
