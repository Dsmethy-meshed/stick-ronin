/* r1-7: los ocho huecos de movimiento. Se crea cada animación tocando su hueco en el editor, se provoca la situación en el juego y se comprueba que el rōnin hace ESA postura. Con los huecos vacíos no cambia nada.
   node tests/e2e/verify-editor-huecos.mjs */
import { open, checker } from './editor-page.mjs';
const { ok, end } = checker(), O = await open();
const E = await O.page('editor.html', { hasTouch: true, isMobile: true });
const SL = ['dash', 'jump', 'land', 'stop', 'hitl', 'hith', 'death', 'exec'];
await E.ev(`selectAnim(lib.anims.findIndex(a=>a.slot==='idle'||a.slot==='run'))`);
ok((await E.ev(`return[...document.querySelectorAll('#aStrip [data-act]')].map(b=>b.dataset.act).join()`)) === SL.join(), 'en «General» salen los ocho huecos vacíos');
const made = {};
for (const s of SL) {
  await E.locator(`#aStrip [data-act="${s}"]`).tap(); await E.waitForTimeout(30);
  made[s] = await E.ev(`const a=A();return{slot:a.slot,live:a.live,n:a.keys.length,dur:a.dur,bad:a.keys.some(k=>Object.values(k.p).flat().concat(k.blade).some(v=>!isFinite(v))),low:Math.min(...a.keys.map(k=>Math.min(...SRKF.finishPose(k.p).map(q=>q[1]))))}`);
}
ok(SL.every((s) => made[s].slot === s && made[s].live && made[s].n >= 3 && !made[s].bad && made[s].low > -0.06), 'cada hueco nace en uso y con una postura de partida sana', made);
ok(!(await E.ev(`return document.querySelectorAll('#aStrip [data-act]').length`)), 'un hueco lleno deja de ofrecerse');
/* una marca inconfundible: la mano izquierda muy arriba en todas las claves */
const lib = await E.ev(`for(const a of lib.anims)if(ACTS.includes(a.slot))for(const k of a.keys){k.p.hL=[k.p.neck[0]-.12,k.p.neck[1]+.5,k.p.neck[2]+.05]}save();return localStorage.getItem('animeditor_v1')`);

const PLAY = `
 const calm=()=>{zs.length=0;waveQueue=0;waveBreak=0;waveSpawnT=yokaiT=spiderT=raidT=1e9;oniLeft=0;hitstop=0;slowT=0;LOOT.length=MENAS.length=0;if(state==='forge')state='play'};
 const setup=()=>{BOXES.length=0;BOXES.push(GROUND);BGN=-1;PHYS.invalidate();resetGame();kgHide();state='play';RUN.wpn=[genWeapon('katana',0),genWeapon('maza')];wIdx=0;refreshSM();P.x=P.z=P.y=0;P.vx=P.vy=P.vz=0;P.onGround=true;P.hp=P.hpMax;pad.on=true;pad.lx=pad.ly=0;for(let i=0;i<30;i++){calm();step()}};
 const run=(n,f)=>{const o=[];for(let i=0;i<n;i++){calm();step();if(f)f(i);const J=P.Jdraw;o.push(+(J[5][1]-J[1][1]).toFixed(3))}return o};
 const R={},foe=()=>({x:P.x,y:0,z:P.z+1.5,h:1.8,s:1,alive:true,kind:'oni',hp:9,maxHp:9});
 setup();P.spCd=9;P.dashCd=0;P.dashBuf=.1;R.dash=run(10);R.dashT=P.dashT;
 setup();P.jumpBuf=.2;R.jump=run(24);R.jumpAir=!P.onGround;
 setup();P.y=2.5;P.onGround=false;P.vy=0;R.land=run(70);
 setup();pad.ly=-1;run(60);pad.lx=0;pad.ly=1;R.stop=run(30);pad.lx=pad.ly=0;
 setup();P.inv=waveBreak=0;state='play';hurtPlayer(4,foe());R.hitl=run(16);R.hitlK=P.act&&P.act.k;
 setup();P.inv=waveBreak=0;state='play';hurtPlayer(P.hpMax*.3,foe());R.hith=run(16);R.hithK=P.act&&P.act.k;
 setup();const S=foe();S.kind='ooni';bpoExec(S);R.exec=run(20);R.execK=P.atk&&P.atk.type;run(80);R.execEnd=!P.atk;
 setup();P.inv=waveBreak=0;state='play';P.hp=1;hurtPlayer(50,foe());R.death=run(90);R.dead=state==='dead';R.rag=rags.filter(r=>r.keep).length;R.fin=P.Jdraw.map(q=>q.slice());
 pad.lx=pad.ly=0;R.err=(window.__errs||[]).length;return R`;
async function play(store) {
  const G = await O.page('index.html', { store }); await G.ev('window.requestAnimationFrame=()=>0;startGame();loadKF()'); await G.waitForTimeout(200);
  const slots = await G.ev(`return KF_ACT.filter(s=>KF[s]).join()`), r = await G.ev(PLAY); await G.context().close(); return { slots, r };
}
const [V, L] = await Promise.all([play({}), play({ animeditor_v1: lib })]);
ok(V.slots === '' && L.slots.split(',').length === 8, 'el juego lee los ocho huecos', [V.slots, L.slots]);
for (const s of SL) {
  const up = Math.max(...L.r[s]), up0 = Math.max(...V.r[s]);
  ok(up > 0.3 && up0 < 0.25, `${s}: tu animación se ve en el juego (mano ${Math.round(up * 100)} cm sobre el cuello; vacío, ${Math.round(up0 * 100)})`, { con: L.r[s].filter((_, i) => i % 4 === 0), sin: V.r[s].filter((_, i) => i % 4 === 0) });
}
ok(L.r.hitlK === 'hitl' && L.r.hithK === 'hith', 'un golpe pequeño usa el leve y uno grande el fuerte', [L.r.hitlK, L.r.hithK]);
ok(L.r.execK === 'exec' && L.r.execEnd && V.r.execK !== 'exec', 'la ejecución se juega una vez y termina', [L.r.execK, L.r.execEnd, V.r.execK]);
ok(V.r.dead && L.r.dead && V.r.rag === 1 && L.r.rag === 0, 'muerte: con animación no cae el muñeco suelto; sin ella, como siempre', [V.r.rag, L.r.rag]);
ok(L.r.fin[3][1] < 0.3 && L.r.fin.every((q) => q[1] > -0.06), 'y acaba tumbado sin hundirse en el suelo', L.r.fin.map((q) => +q[1].toFixed(2)));
ok(!V.r.err && !L.r.err && !O.errs.length, 'sin errores', [V.r.err, L.r.err, O.errs.slice(0, 3)]);
await O.close(); end();
