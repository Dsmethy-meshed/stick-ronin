/* Salas online en el juego real, con dos móviles simulados. node tests/e2e/verify-salas.mjs
   Por defecto el relevo es de mentira (sin internet). REAL=1 usa los servidores de relevo de verdad y mide el retraso.
   SHOTS=carpeta guarda capturas; MAPS=012 solo esos mapas */
import { open, ok, errs, end, REAL, SHOTS } from './sala-kit.mjs';

const [A, B] = await Promise.all([open('Ana'), open('Beto')]);
await A.ev(`mpStart(true)`); ok(await A.till(`NET.ent&&TRAIN&&TRAIN.mp`), 'se crea la sala por el relevo', await A.ev(`return{on:NET.on,st:state}`));
const code = await A.ev(`return NET.code`); let t = Date.now(); await B.ev(`mpStart(false,'${code}')`);
ok(await B.till(`NET.joined`), 'el segundo móvil entra con el código', await B.ev(`return document.getElementById('ov').innerText.slice(0,200)`)); console.log('  tarda en entrar', Date.now() - t, 'ms');
ok(await A.till(`Object.values(NET.peers).some(p=>p.name==='Beto'&&p.J)`) && await B.till(`Object.values(NET.peers).some(p=>p.name==='Ana'&&p.J)`), 'los dos se ven', 0);
await A.ev(`P.x=5;P.z=-6`); ok(await B.till(`Object.values(NET.peers).some(p=>p.J&&Math.hypot(p.J[3][0]-5,p.J[3][2]+6)<1.2)`), 'si uno se mueve, el otro lo ve moverse');
if (REAL) {
  for (const p of [A, B]) await p.ev(`const f=mpOnMsg;mpOnMsg=function(m,c){if(m.t==='pi'){c.send({t:'po',n:m.n,from:NET.id});return}if(m.t==='po'){window.__rtt.push(performance.now()-m.n);return}return f(m,c)};window.__rtt=[]`);
  for (let i = 0; i < 30; i++) { await B.ev(`NET.conns.host.send({t:'pi',n:performance.now(),from:NET.id})`); await B.waitForTimeout(120); }
  await B.waitForTimeout(800); const r = (await B.ev(`return window.__rtt`)).sort((a, b) => a - b); console.log('  ida y vuelta (ms): mediana', Math.round(r[r.length >> 1]), 'peor', Math.round(r.at(-1)), 'llegan', r.length, 'de 30');
}
ok(await A.till(`Object.values(NET.peers).every(p=>p.ms!=null)`) && await B.till(`/ms/.test((document.querySelector('.lb small[id]:not(:empty)')||{}).textContent||'')`), 'la sala enseña los milisegundos de cada uno');
/* la sala: el anfitrión elige y el otro lo ve */
const shot = async (n) => { if (SHOTS) await A.waitForTimeout(700); if (SHOTS) for (const [p, k] of [[A, 'a'], [B, 'b']]) await p.screenshot({ path: `${SHOTS}/${n}-${k}.png` }); };
ok(await B.till(`NET.lob&&document.querySelector('.lb')`), 'al entrar se ve la pantalla de la sala');
await A.ev(`mpAct('c:mode:duel');mpAct('c:map:2')`); ok(await B.till(`CFGN.mode==='duel'&&CFGN.map===2&&document.querySelector('.lb [data-mp="c:map:2"]').classList.contains('on')`), 'lo que elige el anfitrión sale en el otro móvil');
await B.ev(`mpAct('c:map:3')`); ok(await B.ev(`return CFGN.map===2`), 'el invitado no puede cambiarlo'); await shot('sala');
if (SHOTS) { await A.setViewportSize({ width: 740, height: 340 }); await A.waitForTimeout(500); await A.screenshot({ path: SHOTS + '/sala-tumbado.png' }); await A.setViewportSize({ width: 412, height: 915 }); }
/* todos contra todos y 1 contra 1, en los cinco mapas */
for (const [map, mode] of [[0, 'ffa'], [1, 'duel'], [2, 'ffa'], [3, 'duel'], [4, 'duel']].filter((q) => !process.env.MAPS || process.env.MAPS.includes(q[0]))) {
  await A.ev(`mpAct('c:mode:${mode}');mpAct('c:map:${map}');mpAct('go')`);
  const on = await B.till(`mpHunt()&&state==='play'&&MAP===${map}&&!!NET.match.duel===${mode === 'duel'}`, 20000) && await A.till(`mpHunt()&&state==='play'&&MAP===${map}`); await A.waitForTimeout(900);
  const q = []; for (const p of [A, B]) q.push(await p.ev(`return{x:P.x,z:P.z,y:P.y,d:P.dead,g:Math.abs(groundAt(P.x,P.y+.5,P.z)-P.y),i:mapIn(P.x,P.z,.5),b:!!pointBox(P.x,P.y+.9,P.z),n:mpSpots().all.length}`));
  const far = Math.hypot(q[0].x - q[1].x, q[0].z - q[1].z);
  ok(on && q.every((w) => !w.d && w.i && !w.b && w.g < .6 && w.n > 25) && far > 6, `mapa ${map}, ${mode === 'duel' ? '1 contra 1' : 'todos contra todos'}: los dos en suelo libre, a ${far.toFixed(0)} m`, q);
  if (map === 0) {
    await B.ev(`P.inv=0;P.hp=100;P.yaw=0;P.parryT=0`); await A.ev(`const id=Object.keys(NET.peers)[0];mpSend(id,{t:'hit',tg:id,by:NET.id,dmg:20,v:[0,3,1]})`);
    ok(await B.till(`P.hp<100`), 'un golpe llega al otro y le quita vida', await B.ev(`return P.hp`));
    await A.ev(`mpPickSpawn()`); ok(await B.till(`Object.keys(NET.picks).length>0`), 'las armas del suelo salen en los dos');
  }
  await B.ev(`P.inv=0;mpDie(Object.keys(NET.peers)[0])`); ok(await A.till(`NET.match.score[NET.id].k===1`), '  la baja suma en el marcador');
  if (mode === 'duel') ok(await A.till(`NET.roundT>0`, 12000) && await A.till(`!NET.roundT&&Math.hypot(P.x-mpSpots().duel[0][0],P.z-mpSpots().duel[0][1])<1.5`, 20000) && await B.till(`!P.dead&&Math.hypot(P.x-mpSpots().duel[1][0],P.z-mpSpots().duel[1][1])<1.5`, 20000), '  tras la baja los dos vuelven a su sitio', await Promise.all([A, B].map((p) => p.ev(`return{r:NET.roundT,x:P.x,z:P.z,y:P.y,d:P.dead,s:mpSpots().duel,on:mpHunt(),du:mpDuel(),hp:P.hp}`))));
  if (map === 3) await shot('duelo');
  if (map === 4) { await A.ev(`NET.match.score[NET.id].k=4`); await B.till(`!P.dead`); await B.ev(`P.inv=0;mpDie(Object.keys(NET.peers)[0])`); ok(await B.till(`!NET.match.on&&/Fin del 1 contra 1/.test(document.getElementById('ov').innerText)`), 'a 5 bajas se acaba el 1 contra 1'); await shot('fin'); }
  else await A.ev(`mpEnd()`);
  await A.ev(`mpAct('free')`); ok(await B.till(`NET.lob&&!NET.match.on&&!!document.querySelector('.lb')`), '  y se vuelve a la sala');
  for (const p of [A, B]) { const e = await errs(p); if (e.length) ok(false, 'errores en el juego, mapa ' + map, e); }
}
await A.ev(`mpAct('walk')`); await B.ev(`mpAct('walk')`); ok(await A.ev(`return state==='play'&&TRAIN.god===true`), 'se puede practicar mientras se espera');
if (!REAL) {
  /* corte de cobertura de 6 s: nadie sale y al volver sigue todo */
  await B.evaluate(() => { window.__cut = true; }); await B.waitForTimeout(6000);
  ok(await B.ev(`return NET.on&&NET.quiet>4`) && await A.ev(`return Object.keys(NET.peers).length===1`), 'un corte de 6 s no echa a nadie', await B.ev(`return NET.quiet`));
  await B.evaluate(() => { window.__cut = false; }); ok(await B.till(`NET.quiet<1`, 6000), 'al volver la cobertura sigue la partida');
}
await A.ev(`goMenu()`); ok(await B.till(`!NET.on`, 8000), 'si el anfitrión cierra la sala, el otro vuelve al menú');
await end();
