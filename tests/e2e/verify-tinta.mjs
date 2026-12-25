/* Efectos de tinta (25 dic 2026, ficha vfx-tinta): el juego y el editor los dibujan con el mismo pincel, cada golpe saca el suyo, no tapan ni se acumulan y no cargan nada de más.
   node tests/e2e/verify-tinta.mjs */
import { open, checker } from './editor-page.mjs';
const O = await open(), { ok, end } = checker(), p = await O.page('index.html'), pedidos = []; p.on('request', (r) => pedidos.push(r.url()));
ok(await p.ev(`return SRINK.textures().load.then(()=>SRINK.textures().ready)`), 'las dos imágenes de tinta se cargan');
await p.ev(`window.requestAnimationFrame=()=>0;startGame();kgHide();state='play';window.__calm=()=>{waveQueue=0;waveBreak=0;waveSpawnT=yokaiT=spiderT=raidT=1e9;oniLeft=1;state='play';P.hp=P.hpMax;P.inv=9;LOOT.length=MENAS.length=0;zs.length=0};
 window.__hit=(w,k,lv)=>{resetGame();state='play';RUN.wpn=[genWeapon(w,0),genWeapon('yumi')];wIdx=0;refreshSM();P.x=0;P.z=-2;P.y=groundAt(0,30,-2);for(let i=0;i<30;i++){__calm();step()}INKV.clear();const S=new Set(),add=INKV.add;let tope=0;INKV.level=lv;INKV.add=e=>{const r=add(e);S.add(e.c);return r};
  startAttack({m:0,x:0,z:0},k);for(let i=0;i<90&&(P.atk||i<5);i++){__calm();step();INKV.level=lv;tope=Math.max(tope,INKV.list.length)}INKV.add=add;for(let i=0;i<120;i++){__calm();step()}return{c:[...S],tope,queda:INKV.list.length,e:window.__errs.n}}`);
const C = await p.ev('return SRINK.CELL'), H = {}, T = [['katana', 'k1', ['fan', 'fan2']], ['katana', 'k3', ['aro2', 'puas']], ['naginata', 'n2', ['aro2', 'puas']], ['tekko', 'p1', ['lance']], ['tekko', 'p4', ['media', 'burst', 'burst2', 'lance']], ['maza', 'mc', ['grieta']]];
for (const [w, k] of T) H[k] = await p.ev(`return __hit('${w}','${k}',2)`);
for (const [w, k, q] of T) ok(q.some((n) => H[k].c.includes(C[n])), `${w} ${k}: sale su dibujo (${q.join(' o ')})`, H[k]);
ok(Object.values(H).every((h) => h.tope < 80), 'un golpe nunca llena la pantalla: ' + Object.values(H).map((h) => h.tope).join(' · ') + ' dibujos a la vez');
ok(Object.values(H).every((h) => h.queda === 0), 'y a los dos segundos no queda ninguno', H);
{ const a = (await p.ev(`return __hit('maza','mc',0)`)).tope; ok(a < H.mc.tope && a > 0, `en calidad baja, menos dibujos (${a} frente a ${H.mc.tope})`); }
/* horda con estados, zonas y avisos a la vez: hay tope y los avisos de peligro siempre entran */
const Z = await p.ev(`resetGame();state='play';refreshSM();zs.length=0;for(let i=0;i<90;i++){const a=i*2.4,d=2+i*.1;addZombie(P.x+Math.sin(a)*d,P.y,P.z+Math.cos(a)*d)}zs.forEach(e=>{e.rise=0;e.ks={bn:3,sh:1,mk:1,ch:1,wd:1,fr:3}});for(let i=0;i<30;i++)kgZone('tornado',P.x+i%5,P.z,2,3);const n0=INKV.now.length;zs.forEach(kgStatusFx);ZN.forEach(kgZoneFx);const lleno=INKV.now.length;PERIL.length=0;for(const k of['circle','cone','line'])peril(zs[PERIL.length],1,{k,r:2,half:.5,len:3,w:.5,yaw:0});PERIL.forEach(q=>q.t=.5);perilDraw();const con=INKV.now.length;INKV.draw(camera.matrixWorld.elements);return{lleno,con,n:INKV.n,max:INKV.max,una:INKV.mesh.isMesh&&!!INKV.mesh.geometry.isInstancedBufferGeometry,e:window.__errs.n}`);
ok(Z.con === Z.lleno + 4 && Z.n <= Z.max && Z.una, `con 90 enemigos llenos de estados hay tope (${Z.n} de ${Z.max}) y los tres avisos de peligro se ven`, Z);
/* el aviso se sigue leyendo: el borde lo pinta el juego aparte y con su medida exacta */
ok(await p.ev(`GLS.n=0;PERIL.length=1;PERIL[0]={S:zs[0],k:'circle',r:2,t:.5,dur:1};perilDraw();return GLS.n>=28`), 'el borde exacto de la zona de peligro sigue dibujado');
/* los nueve momentos grandes, también sin destellos */
const M = await p.ev(`const R={};for(const f of[true,false]){KGFX.flash=f;for(const id of['zan','tp','boss','shinobi','taikan','hi','rai','henge','chest']){INKV.clear();hvfx(id,0,1,0,{yaw:1});R[id]=[...(R[id]||[]),INKV.list.length]}}KGFX.flash=true;return R`);
ok(Object.values(M).every(([a, b]) => a > 0 && b > 0 && b <= a), 'los nueve momentos grandes se ven, y con Destellos apagado son más sencillos', M);
await p.ev(`resetGame();state='play';for(let i=0;i<40;i++)bloodPool(i%7,P.y,i%5,1);for(let i=0;i<30;i++)addDecal(i%5,P.y,i%3,[0,1,0],.1);for(let i=0;i<20;i++){step()}draw()`); ok(await p.ev('return INKG.n>0&&window.__errs.n===0'), 'la sangre del suelo es de tinta y nada da error');
ok(!pedidos.some((u) => /effekseer|\.efk/i.test(u)), 'ya no se descarga el motor de efectos antiguo');
const e = await O.page('editor.html'); await e.ev('window.requestAnimationFrame=()=>0');
const E = await e.ev(`const R={};for(const[w,k]of ${JSON.stringify(T.map((t) => t.slice(0, 2)))}){const i=lib.anims.findIndex(a=>(a.weapon||'katana')===w&&(a.slot===k||a.slot===w+':'+k));if(i<0)continue;selectAnim(i);INKV.clear();TR.a=null;const S=new Set(),add=INKV.add;INKV.add=q=>{S.add(q.c);return add(q)};playing=true;const a=A();for(let t=0;t<a.dur;t+=1/60){const o=T;T=t;fireBetween(o,t);fxStep(1/60)}INKV.add=add;R[k]=[...S]}return{R,life:TR_LIFE,igual:TRR.mat.fragmentShader.length}`);
ok(Object.keys(E.R).length >= 5 && T.every(([, k, q]) => !E.R[k] || q.some((n) => E.R[k].includes(C[n]))), 'en el editor cada golpe saca el mismo dibujo que en el juego', E.R);
ok(E.life === (await p.ev('return TR_LIFE')) && E.igual === (await p.ev('return trMat.fragmentShader.length')), 'y la estela es la misma'); ok(!O.errs.length, 'sin errores de página', O.errs); await O.close(); end();
