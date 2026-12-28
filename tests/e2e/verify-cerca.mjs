/* «Jugar cerca»: dos móviles en la misma red pasan del relevo a un canal directo con un toque, y vuelven solos si se separan.
   node tests/e2e/verify-cerca.mjs · SHOTS=carpeta guarda capturas. El micrófono es de mentira y las dos pestañas están en el mismo equipo:
   prueba el código, no la wifi de dos móviles de verdad */
import { open, ok, errs, end, SHOTS, RED } from './sala-kit.mjs';

const [A, B] = await Promise.all([open('Ana'), open('Beto')]), both = [A, B];
for (const p of both) { await p.evaluate((r) => { window.__net = r; }, RED);
  await p.evaluate(() => { const o = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices); window.__mics = []; navigator.mediaDevices.getUserMedia = async (c) => { if (window.__deny) throw new DOMException('no', 'NotAllowedError'); const s = await o(c); window.__mics.push(...s.getTracks()); return s; }; }); }
const shot = async (n) => { if (!SHOTS) return; await A.waitForTimeout(500); for (const [p, k] of [[A, 'a'], [B, 'b']]) await p.screenshot({ path: `${SHOTS}/${n}-${k}.png` }); };
const tap = (p) => p.evaluate(() => document.querySelector('.lb [data-near]').click()), txt = (p) => p.evaluate(() => document.querySelector('.lb .lbn')?.innerText || '');
await A.ev(`mpStart(true)`); await A.till(`NET.ent&&TRAIN&&TRAIN.mp`); ok(await txt(A) === '', 'solo en la sala no sale el botón');
await B.ev(`mpStart(false,'${await A.ev(`return NET.code`)}')`); ok(await B.till(`NET.joined&&NET.lob`, 20000) && await A.till(`mpPeople()===2`), 'los dos en la sala');
await A.till(`Object.values(NET.peers)[0].ms!=null`); const ms0 = await A.ev(`return Object.values(NET.peers)[0].ms`);
ok(await A.evaluate(() => !!document.querySelector('.lb [data-near]')) && await B.evaluate(() => !!document.querySelector('.lb [data-near]')), 'los dos ven «Jugar cerca»'); await shot('cerca-antes');
if (SHOTS) { await A.setViewportSize({ width: 740, height: 340 }); await A.waitForTimeout(400); await A.screenshot({ path: SHOTS + '/cerca-tumbado.png' }); await A.setViewportSize({ width: 360, height: 560 }); await A.waitForTimeout(400); await A.screenshot({ path: SHOTS + '/cerca-bajo.png' }); await A.setViewportSize({ width: 412, height: 915 }); }
/* sin permiso */
await B.evaluate(() => { window.__deny = 1; }); await tap(B); ok(await B.till(`NET.nr==='den'`) && /permiso/.test(await txt(B)), 'sin permiso lo dice y sigue por internet', await txt(B)); await B.evaluate(() => { window.__deny = 0; });
/* el otro móvil no contesta (redes distintas) */
await A.ev(`window.__tk=NET.near.take;NET.near.take=()=>{}`); await tap(B); ok(await B.till(`NET.nr==='no'`, 20000) && /comparte su wifi/.test(await txt(B)), 'si no se encuentran, dice qué hacer', await txt(B)); await shot('cerca-no'); await A.ev(`NET.near.take=window.__tk`);
ok(await B.evaluate(() => window.__mics.length === 1 && window.__mics.every((t) => t.readyState === 'ended')), 'y suelta el micrófono');
/* conecta */
await A.ev(`window.__sdp='';const o=NET.near.take;NET.near.take=(w,d)=>{if(d.k==='o')window.__sdp=d.s;return o(w,d)}`);
await tap(B); ok(await B.till(`mpNearOn()`, 20000) && await A.till(`mpNearOn()`, 5000), 'con un toque de uno, los dos pasan al canal de cerca', [await B.ev(`return NET.nr`), await A.ev(`return Object.values(NET.conns).map(c=>c.kind)`)]);
ok(await A.evaluate(() => /typ host/.test(window.__sdp) && !/\.local /.test(window.__sdp)), 'el permiso enseña la dirección de la wifi');
ok(await B.evaluate(() => window.__mics.length === 2 && window.__mics.every((t) => t.readyState === 'ended')) && await A.evaluate(() => !window.__mics.length), 'micrófono apagado al conectar, y al otro ni se le pide');
ok(await A.till(`Object.values(NET.peers)[0].way==='near'`) && await B.till(`Object.values(NET.peers)[0].way==='near'`), 'la sala lo enseña'); await A.game(2.5);
const ms1 = await A.ev(`return Object.values(NET.peers)[0].ms`); console.log('  ida y vuelta:', ms0, 'ms por el relevo simulado →', ms1, 'ms de cerca'); ok(ms1 < 60 && ms1 < ms0 / 2, 'con mucho menos retraso', [ms0, ms1]); await shot('cerca-si');
/* un mensaje rezagado del relevo no cambia el camino */
await A.ev(`const id=Object.keys(NET.peers)[0];mpOnMsg({t:'pi',n:0,from:id},{kind:'relay',rank:1,open:true,send(){}})`); ok(await A.ev(`return mpNearOn()`), 'un mensaje rezagado no los devuelve al relevo');
/* se juega y se separan a media partida */
await A.ev(`mpAct('c:mode:ffa');mpAct('c:map:0');mpAct('go')`); ok(await B.till(`mpHunt()&&state==='play'`, 20000), 'se juega de cerca');
await B.ev(`NET.conns.host.close()`); ok(await B.till(`NET.conns.host&&NET.conns.host.kind==='relay'`, 8000) && await A.till(`Object.values(NET.conns)[0].kind==='relay'`, 8000), 'si se separan, siguen por internet', [await B.ev(`return NET.conns.host.kind`), await A.ev(`return Object.values(NET.conns).map(c=>c.kind)`)]);
await A.ev(`P.x=5;P.z=-6`); ok(await B.till(`Object.values(NET.peers).some(p=>p.J&&Math.hypot(p.J[3][0]-5,p.J[3][2]+6)<1.5)`), '  y la partida no se corta');
/* y si lo toca el anfitrión, que suele ser quien comparte la wifi */
await A.ev(`mpAct('free')`); await B.till(`!NET.match.on`); await A.ev(`mpLobby()`); await A.waitForTimeout(400); await tap(A); ok(await A.till(`mpNearOn()`, 20000) && await B.till(`mpNearOn()`, 5000), 'también si lo toca el anfitrión', await A.ev(`return[NET.nr,Object.values(NET.conns).map(c=>c.kind)]`));
ok(await A.evaluate(() => window.__mics.length === 1 && window.__mics[0].readyState === 'ended'), '  y suelta su micrófono');
for (const p of both) { const e = await errs(p); ok(!e.length, 'sin errores', e); }
await end();
