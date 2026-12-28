/* Asedio entre amigos en el juego real, con dos móviles simulados. node tests/e2e/verify-asedio-amigos.mjs
   MAP=0-4 elige mapa (0 por defecto); REAL=1, por los servidores de relevo de verdad; SHOTS=carpeta guarda capturas */
import { open, ok, errs, end, SHOTS } from './sala-kit.mjs';

const MAP = +(process.env.MAP || 0);
const [A, B] = await Promise.all([open('Ana'), open('Beto')]), both = [A, B];
for (const p of both) await p.ev(`META.p20=META.f20=META.pt20=META.fr20=1`);
await A.ev(`mpStart(true)`); await A.till(`NET.ent&&TRAIN&&TRAIN.mp`); await B.ev(`mpStart(false,'${await A.ev(`return NET.code`)}')`);
ok(await B.till(`NET.joined&&NET.lob`) && await A.till(`mpPeople()===2`), 'los dos en la sala');
await A.ev(`mpAct('c:mode:siege');mpAct('c:map:${MAP}');mpAct('c:dif:0');mpAct('c:n:3')`);
ok(await B.till(`CFGN.mode==='siege'&&CFGN.n===3&&/🤖/.test(document.querySelector('.lb').innerText)`), 'la sala enseña el Asedio con un hueco de aliado');
const shot = async (n) => { if (SHOTS) for (const [p, k] of [[A, 'a'], [B, 'b']]) await p.screenshot({ path: `${SHOTS}/${n}-${k}.png` }); };
await shot('asedio-sala'); await A.ev(`mpAct('go')`);
ok(await B.till(`SIEGE.on&&SIEGE.cl&&MAP===${MAP}`, 25000) && await A.till(`SIEGE.on&&!SIEGE.cl&&MAP===${MAP}`), 'empieza en los dos');
ok(await A.ev(`return SIEGE.bots.length===2&&SIEGE.bots.filter(b=>b.net).length===1`) && await B.ev(`return SIEGE.bots.length===2&&SIEGE.bots.filter(b=>b.net).length===1`), 'cada uno ve a su amigo y a un aliado');
ok(await A.till(`document.querySelector('#kgo')&&document.querySelector('#kgo').style.display!=='none'`) && await B.till(`document.querySelector('#kgo')&&document.querySelector('#kgo').style.display!=='none'`), 'los dos abren su armería');
/* cierra armería, cartas y forja como quien va deprisa */
const go = (p) => p.evaluate(() => { clearInterval(window.__go); window.__go = setInterval(() => {
  const o = document.querySelector('#kgo'); if (!o || o.style.display === 'none') return;
  const q = [...o.querySelectorAll('[data-k]')].filter((x) => x.getClientRects().length), f = (k) => q.find((x) => x.dataset.k === k);
  (window.__seen || (window.__seen = new Set())).add(q.map((x) => x.dataset.k).join(' ').slice(0, 90));
  const e = f('ago') || f('fjGo') || f('sGo') || f('chGo') || o.querySelector('.kcard.skip') || o.querySelector('.kcard'); if (e) e.click();
}, 350); });
const stop = (p) => p.evaluate(() => clearInterval(window.__go));
await go(B); ok(await B.till(`state==='play'&&SG.wait`, 15000), 'el que acaba antes espera al otro', await B.evaluate(() => [...(window.__seen || [])]));
ok(await A.ev(`return SIEGE.wave===0`), 'la oleada no empieza hasta que estáis los dos');
/* mientras se prueba, la oleada no se acaba: siempre queda alguno por salir */
await A.ev(`window.__hold=setInterval(()=>window.__e('SIEGE.wave===1&&SIEGE.queue.length<3&&SIEGE.queue.push("zombie","zombie","zombie")'),50)`);
await go(A); ok(await A.till(`SIEGE.wave===1&&zs.length>3`, 20000), 'empieza la oleada 1', await A.ev(`return{w:SIEGE.wave,st:state,b:SIEGE.breakT,wt:SG.waitT,r:[...SG.rdy]}`));
await stop(A); await stop(B);
for (const p of both) await p.ev(`P.inv=1e9;P.hp=100`);
ok(await B.till(`SIEGE.wave===1&&zs.length>3`), 'los enemigos salen en el otro móvil', await B.ev(`return[zs.length,SG.recs.size,SG.ids.size]`));
await A.game(1.5); await B.game(1);
/* el invitado ve a cada enemigo donde estaba en el anfitrión hace un momento (la hora de su foto): se compara con ese momento */
await A.ev(`window.__h=[];const o=sgHostStep;sgHostStep=function(){window.__h.push([mfxNow(),new Map(zs.filter(e=>e.alive&&e.nid).map(e=>[e.nid,[e.x,e.z]]))]);if(window.__h.length>200)window.__h.shift();return o()}`); await A.game(1.2);
const cmp = await (async () => { const [T, y] = await B.ev(`return[SG.rl.time,zs.filter(e=>e.alive&&e.nid).map(e=>[e.nid,e.x,e.y,e.z,e.kind||'z'])]`), x = await A.ev(`const h=window.__h.reduce((a,b)=>Math.abs(b[0]-(${T}))<Math.abs(a[0]-(${T}))?b:a);return[...h[1]].map(q=>[q[0],q[1][0],0,q[1][1]])`); const m = new Map(y.map((q) => [q[0], q])); const d = x.filter((q) => m.has(q[0])).map((q) => Math.hypot(q[1] - m.get(q[0])[1], q[3] - m.get(q[0])[3])).sort((a, b) => a - b); return { host: x.length, cli: y.length, med: d[d.length >> 1], max: d.at(-1) }; })();
console.log('  enemigos', cmp); ok(cmp.cli >= cmp.host - 4 && cmp.med < 0.35, 'están en el mismo sitio en los dos', cmp);
await shot('asedio-juego');
/* golpe parcial del invitado */
await A.ev(`const e=zs.find(e=>e.alive&&!e.kind&&e.nid&&!e.spider);e.hp=e.maxHp=50;e.yr=0;window.__t=e.nid`); const id = await A.ev(`return window.__t`);
await B.till(`SG.ids.get(${id})&&SG.ids.get(${id}).hp>45`);
await B.ev(`const e=SG.ids.get(${id});kgDeal(e,5,{})`); const h0 = await B.ev(`return SG.ids.get(${id}).hp`);
ok(h0 < 47 && await A.till(`SG.ids.get(${id})&&Math.abs(SG.ids.get(${id}).hp-${h0})<.6`, 20000), 'el golpe del invitado quita la misma vida en el anfitrión', { h0, h: await A.ev(`return SG.ids.get(${id})&&SG.ids.get(${id}).hp`) });
/* baja del invitado y del anfitrión */
const k0 = await A.ev(`return kills`); await B.ev(`const e=SG.ids.get(${id});e.hp=.01;kgDeal(e,3,{})`);
ok(await B.ev(`return!SG.ids.has(${id})||!SG.ids.get(${id}).alive`) && await A.till(`!SG.ids.has(${id})`, 20000), 'si lo mata el invitado, muere en los dos');
ok(await A.till(`kills>${k0}`, 20000), '  y la baja cuenta también para el otro');
const id2 = await A.ev(`const e=zs.find(e=>e.alive&&!e.kind&&e.nid);const n=e.nid;sgKill(e,[0,3,0]);return n`); ok(await B.till(`!SG.ids.has(${id2})`, 20000), 'si lo mata el anfitrión, muere en los dos');
/* un golpe de enemigo al invitado */
await B.ev(`P.inv=0;P.hp=100`); await A.ev(`const b=SIEGE.bots.find(b=>b.net);b.inv=0;siegeHurtBot(b,10,{x:b.x+1,z:b.z})`); ok(await B.till(`P.hp<100`, 20000), 'un enemigo puede herir al amigo', await B.ev(`return P.hp`));
/* todas las criaturas y sus peligros, sin errores; en la Fragua, sin que la escoria mate a las que acaban de salir */
await A.ev(`window.__burn=[];const o=fraBurn;fraBurn=e=>{if(e.hp>5000){window.__burn.push(e.kind);return}return o(e)};for(const b of SIEGE.bots)b.inv=1e9;for(const k of ['oni','kappa','kasa','rokuro','tengu','ooni','karura'${MAP === 2 ? ",'heikegani'" : ''}${MAP === 3 ? ",'shuten'" : ''}]){const S=spawnYokai(k);if(S){S.hp=S.maxHp=9999;S.yr=S.yrMax=0;S.atkCd=0}}`); await B.ev(`P.inv=1e9`);
ok(await B.till(`['oni','kappa','kasa','rokuro','tengu','ooni','karura'].every(k=>zs.some(e=>e.kind===k))`, 20000), 'todos los monstruos aparecen en el otro móvil', { invitado: await B.ev(`return zs.map(e=>e.kind).filter(Boolean)`), anfitrión: await A.ev(`return zs.filter(e=>e.alive&&e.kind).map(e=>e.kind)`) });
if (MAP === 3) console.log('  a la escoria habrían ido', await A.ev(`return[...new Set(window.__burn)]`));
await B.ev(`window.__pk=0;window.__pi=setInterval(()=>{window.__pk=Math.max(window.__pk,PERIL.length)},100)`); await A.game(6); await A.ev(`peril(zs.find(e=>e.kind==='ooni'&&e.alive),1.2,{k:'circle',r:3})`); await B.till(`PERIL.length`, 20000); await shot('asedio-monstruos');
ok(await B.ev(`return window.__pk>0`), 'los avisos de peligro se ven en el otro móvil', await A.ev(`return PERIL.map(q=>q.S.kind)`));
{ const g = await B.ev(`const S=zs.find(e=>e.kind==='ooni');const h=S.hp;yokaiHit(S,{vel:[0,0,0]},3);return{n:S.nid,d:h-S.hp,po:S.po}`); ok(g.d > 0 && await A.till(`SG.ids.get(${g.n}).hp<9999-${g.d}*.9`, 20000), 'el invitado hace daño al jefe', [g, await A.ev(`const e=SG.ids.get(${g.n});return e?[e.kind,e.hp,e.maxHp,e.alive,r2(e.x),r2(e.y),r2(e.z),SG.ack]:['no está',zs.map(e=>[e.kind,e.nid,e.alive])]`), await B.ev(`const e=SG.ids.get(${g.n});return[e&&e.hp,SG.L.owed(${g.n},'d')]`)]); }
for (const p of both) { const e = await errs(p); ok(!e.length, 'sin errores con todos los monstruos (' + (p === A ? 'anfitrión' : 'invitado') + ')', e); }
/* caída y ayuda */
const WHY = `return[state,P.dead,P.hp,P.inv,waveBreak,!!P.grap,!!P.carried,!!P.fly,P.dashT,P.y,SIEGE.revT,SIEGE.bots.map(b=>[b.net?1:0,b.down,b.revT]),SIEGE.D.dmg]`;
await B.ev(`P.inv=0;P.hp=1;hurtPlayer(50,{x:P.x+1,z:P.z})`); ok(await A.till(`SIEGE.bots.find(b=>b.net).down`, 20000), 'si el amigo cae, se ve en el otro móvil', await B.ev(WHY));
await A.ev(`for(const e of zs)if(e.kind)e.alive=false;zs=zs.filter(e=>e.alive);for(const b of SIEGE.bots)if(!b.net)b.x+=30;window.__iv=setInterval(()=>window.__e("(()=>{const b=SIEGE.bots.find(b=>b.net);P.x=b.x;P.z=b.z;P.y=b.y;P.inv=1e9})()"),30)`);
ok(await B.till(`!P.dead&&P.hp>0`, 20000), 'el anfitrión levanta a su amigo', await A.ev(`const b=SIEGE.bots.find(b=>b.net);return[b.revT,b.down,P.dead,P.held?P.held.kind||1:0,!!SIEGE.held,!!P.carried,state,P.x-b.x,P.y-b.y,P.z-b.z]`)); await A.evaluate(() => clearInterval(window.__iv));
await A.till(`!SIEGE.bots.find(b=>b.net).down`); await A.game(1.3);
/* al revés */
await B.ev(`P.inv=1e9;window.__iv=setInterval(()=>window.__e("(()=>{const b=SIEGE.bots.find(b=>b.net);P.inv=1e9;if(b.down){P.x=b.x;P.z=b.z;P.y=b.y}})()"),30)`); await A.ev(`P.inv=0;P.hp=1;hurtPlayer(50,{x:P.x+1,z:P.z})`);
ok(await A.till(`P.dead`, 20000) && await A.till(`!P.dead&&P.hp>0`, 20000), 'y el amigo levanta al anfitrión', await A.ev(WHY)); await B.evaluate(() => clearInterval(window.__iv));
/* fin de oleada */
for (const p of both) await p.ev(`P.inv=1e9`); await A.ev(`clearInterval(window.__hold);SIEGE.queue.length=0;for(const e of zs)if(e.alive)sgKill(e,[0,3,0]);miniQueue.length=0;delayedMinis.length=0;window.__cl=setInterval(()=>window.__e("(()=>{if(SIEGE.breakT<=0)for(const e of zs)if(e.alive)sgKill(e,[0,3,0])})()"),200)`);
ok(await A.till(`state==='forge'`, 12000) && await B.till(`state==='forge'`, 12000), 'al acabar la oleada cada uno abre sus cartas y su forja', await Promise.all(both.map((p) => p.ev(`return[state,SIEGE.breakT,SIEGE.forgeT,zs.length]`)))); await A.evaluate(() => clearInterval(window.__cl));
await go(A); await go(B); ok(await A.till(`SIEGE.wave===2&&SIEGE.breakT<=0`, 30000) && await B.till(`SIEGE.wave===2&&state==='play'`, 20000), 'y empieza la oleada 2 en los dos', await Promise.all(both.map((p) => p.ev(`return[state,SIEGE.wave,SIEGE.breakT,SG.wait,(document.getElementById('kgo')||{}).innerText]`))));
await stop(A); await stop(B); for (const p of both) { const e = await errs(p); ok(!e.length, 'sin errores tras la oleada', e); }
/* fin y otra vez */
await A.ev(`for(const b of SIEGE.bots)if(!b.net){b.inv=0;b.hp=1;siegeHurtBot(b,99,P)}`); await Promise.all(both.map((p) => p.ev(`P.inv=0;P.hp=1;hurtPlayer(50,{x:P.x+1,z:P.z})`)));
ok(await A.till(`SIEGE.over&&/ASEDIO/i.test(document.getElementById('ov').innerText)`, 20000) && await B.till(`SIEGE.over&&/Esperando al anfitrión/.test(document.getElementById('ov').innerText)`, 20000), 'si caéis todos se acaba en los dos', await Promise.all(both.map((p) => p.ev(`return[SIEGE.over,P.dead,SIEGE.bots.map(b=>b.down),document.getElementById('ov').innerText.slice(0,80)]`)))); await A.waitForTimeout(700); await shot('asedio-fin');
await A.ev(`mpAct('free')`); ok(await B.till(`!SIEGE.on&&NET.lob&&!!document.querySelector('.lb')`) && await A.till(`!SIEGE.on&&NET.lob`), 'se vuelve a la sala');
await A.ev(`mpAct('c:mode:ffa');mpAct('go')`); ok(await B.till(`mpHunt()&&state==='play'&&!SIEGE.on&&!zs.length`, 20000), 'y después se puede jugar a otra cosa');
await A.ev(`mpEnd();mpAct('free');mpAct('c:mode:siege');mpAct('go')`); ok(await B.till(`SIEGE.on&&SIEGE.cl&&!SIEGE.over`, 20000), 'otro Asedio arranca limpio');
await B.ev(`goMenu()`); ok(await A.till(`SIEGE.on&&!SIEGE.bots.some(b=>b.net)`, 12000), 'si el amigo se va, el anfitrión sigue');
for (const p of both) { const e = await errs(p); ok(!e.length, 'sin errores al final', e); }
await end();
