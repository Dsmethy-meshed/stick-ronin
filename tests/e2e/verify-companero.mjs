/* Lo que hace tu amigo se ve en tu móvil: ataques, estela, efectos, disparos, poderes, y los enemigos que mata mueren a la vista.
   node tests/e2e/verify-companero.mjs
   PART=duelo, asedio, formas o bajas (sin él, todo). LOSS=0.25 mensajes perdidos (0,25 por defecto en la segunda parte); SHOTS=carpeta guarda capturas; REAL=1 relevo de verdad */
import { open, ok, errs, end, SHOTS, REAL } from './sala-kit.mjs';

const LOSS = +(process.env.LOSS || 0.25), PART = process.env.PART, on = (k) => !PART || PART === k;
const [A, B] = await Promise.all([open('Ana'), open('Beto')]), both = [A, B];
const shot = async (n) => { if (SHOTS) for (const [p, k] of [[A, 'a'], [B, 'b']]) await p.screenshot({ path: `${SHOTS}/${n}-${k}.png` }); };
const PE = `const p=Object.values(NET.peers)[0];`;
if (PART === 'bajas') for (const p of [A, B]) await p.evaluate((l) => { window.__loss = l; }, LOSS); /* también se entra y se empieza perdiendo mensajes */
if (PART === 'bajas' && !REAL) await B.evaluate(() => { window.__no = 'hivemq'; }); /* el invitado entra por el relevo de reserva */
await A.ev(`mpStart(true)`); await A.till(`NET.ent&&TRAIN&&TRAIN.mp`); await B.ev(`mpStart(false,'${await A.ev(`return NET.code`)}')`);
ok(await B.till(`NET.joined&&NET.lob`) && await A.till(`mpPeople()===2`), 'los dos en la sala');
if (PART === 'bajas' && !REAL) { ok(await B.ev(`return NET.conns.host.rank===2`), 'entra por la reserva si el primer relevo falla'); await B.evaluate(() => { window.__no = ''; }); ok(await B.till(`NET.conns.host.rank===1`, 20000), '  y vuelve solo al bueno'); }
/* apunta lo que se ve del otro en cada fotograma */
const spy = (p) => p.ev(`window.__v={tr:0,th:{},got0:MFX.got||0,step:0,ow0:SG.ow||0,back:0};clearInterval(window.__vi);let T0=null;const V=window.__v;window.__vi=setInterval(()=>{${PE}if(!p||!p.th)return;V.tr=Math.max(V.tr,p.trail.length);for(const t of p.th.values()){const k=t.c+(t.k?':'+t.k:t.c==='z'||t.c==='f'?':'+t.e[0]:'');V.th[k]=(V.th[k]||0)+1}if(T0!==null&&p.T<T0)V.back++;T0=p.T},10)`);
const see = (p) => p.ev(`const V=window.__v;return{tr:V.tr,th:V.th,got:(MFX.got||0)-V.got0,ow:(SG.ow||0)-V.ow0,back:V.back}`);
const hit = (p, n = 3) => p.evaluate(async (n) => { for (let i = 0; i < n; i++) { window.__e('input.atkP=true;input.atkN=1'); await new Promise((r) => setTimeout(r, 330)); } }, n);
const wpn = (p, id, o = '') => p.ev(`const k=Object.keys(RUN.wpn)[wIdx]??0;RUN.wpn[k]=Object.assign(genWeapon('${id}',0)||{},{type:'${id}'},{${o}});P.atk=null;P.charge=null;P.spCd=0;refreshSM();updWUI()`);

if (on('duelo')) {
/* 1 contra 1: katana y arco */
await A.ev(`mpAct('c:mode:duel');mpAct('c:map:0')`); await B.till(`CFGN.mode==='duel'`); await A.ev(`mpAct('go')`);
ok(await B.till(`NET.match&&NET.match.on`, 25000) && await A.till(`NET.match&&NET.match.on`), 'empieza el 1 contra 1');
await B.till(`!P.dead&&state==='play'`); await A.till(`state==='play'`); await B.ev(`P.inv=1e9`); await A.ev(`P.inv=1e9`);
await wpn(B, 'katana'); await B.game(0.4); await spy(A); await hit(B); await A.game(0.7);
{ const v = await see(A); ok(v.tr > 6, 'se ve la estela de su katana', v); ok(v.got > 1, '  y los dibujos de sus tajos', v); }
await wpn(B, 'yumi'); await B.game(0.4); await spy(A); await hit(B, 2); await A.game(0.8); { const v = await see(A); ok(v.th['p:arrow'] > 1, 'se ven volar sus flechas', v); }
await wpn(B, 'kudaki'); await B.game(0.4); await spy(A); await B.ev(`P.dashT=0;press('atk');held.atk=true;input.atkH=true`); await B.till(`P.charge&&P.charge.t>=1`, 9000); await B.game(0.3); await shot('puno-carga'); await B.ev(`held.atk=false;input.atkH=false`); await A.game(1.4);
{ const v = await see(A); ok(v.th['p:punoc'] > 0 && v.th['p:puno'] > 0, 'se ve crecer su puño de piedra y salir volando', v); }
for (const p of both) { const e = await errs(p); ok(!e.length, 'sin errores en el 1 contra 1', e); }
await A.ev(`mpAct('free')`); await B.till(`!NET.match.on`); await A.ev(`mpLobby()`);
}
if (PART === 'duelo') await end();
/* Asedio */
await A.ev(`mpAct('c:mode:siege');mpAct('c:dif:0');mpAct('c:n:2')`); await B.till(`CFGN.mode==='siege'`); await A.ev(`mpAct('go')`);
ok(await B.till(`SIEGE.on&&SIEGE.cl`, 25000), 'empieza el Asedio');
const go = (p) => p.evaluate(() => { clearInterval(window.__go); window.__go = setInterval(() => { const o = document.querySelector('#kgo'); if (!o || o.style.display === 'none') return;
  const q = [...o.querySelectorAll('[data-k]')].filter((x) => x.getClientRects().length), f = (k) => q.find((x) => x.dataset.k === k), e = f('ago') || f('fjGo') || f('sGo') || f('chGo') || o.querySelector('.kcard.skip') || o.querySelector('.kcard'); if (e) e.click(); }, 350); });
await A.ev(`window.__hold=setInterval(()=>window.__e('SIEGE.wave===1&&SIEGE.queue.length<3&&SIEGE.queue.push("zombie","zombie","zombie")'),50)`);
await go(A); await go(B); ok(await A.till(`SIEGE.wave===1&&zs.length>5`, 25000) && await B.till(`SIEGE.wave===1&&zs.length>5&&state==='play'`, 20000), 'oleada 1 en los dos');
for (const p of both) await p.evaluate(() => clearInterval(window.__go));
if (on('formas')) {
/* transformaciones, arma mejorada y fusión: se ven en el móvil del otro, en los dos sentidos */
for (const p of both) await p.ev(`P.inv=0;hurtPlayer=()=>{};for(const e of zs)if(e.alive&&!e.kind){e.speed=0}`);
await A.ev(`updateZombies=()=>{};window.__hg={};const o=hgDrawOn;hgDrawOn=function(J,H,V,Q,s,l){if(Q!==P)for(const k in H)window.__hg[k]=(window.__hg[k]||0)+1;return o(J,H,V,Q,s,l)}`);
await B.ev(`window.__hg={};const o=hgDrawOn;hgDrawOn=function(J,H,V,Q,s,l){if(Q!==P)for(const k in H)window.__hg[k]=(window.__hg[k]||0)+1;return o(J,H,V,Q,s,l)}`);
const near = async () => { const q = await A.ev(`return[P.x,P.y,P.z]`); await B.ev(`P.x=${q[0]}+1.1;P.y=${q[1]};P.z=${q[2]}+.3;P.vx=P.vz=0`); };
for (const k of ['oni', 'tengu', 'kitsune', 'ryu', 'shinobi']) {
  for (const p of both) await p.ev(`window.__hg={};RUN.kg.hgOrd=[];RUN.kg.hgI={${k}:1};refreshSM();return KS.hg.${k}`); await near(); await A.game(0.9);
  if (SHOTS) for (const [p, n] of [[A, 'a'], [B, 'b']]) await p.screenshot({ path: `${SHOTS}/forma-${k}-${n}.png` });
  const n = [await A.ev(`return window.__hg.${k}|0`), await B.ev(`return window.__hg.${k}|0`)]; ok(n[0] > 5 && n[1] > 5, `se ve su transformación: ${k}`, n); }
for (const p of both) await p.ev(`RUN.kg.hgOrd=[];RUN.kg.hgI={};refreshSM();window.__hg={}`); await B.game(0.5); await A.ev(`window.__hg={}`); await A.game(0.3);
ok(!(await A.ev(`return Object.keys(window.__hg).length`)), 'al quitársela deja de verse');
await wpn(B, 'katana', 'rar:3,afi:6'); await B.ev(`const k=Object.keys(FUS)[0],F=FUS[k];RUN.kg.slots.kiri={ka:F.a,kb:F.b,fus:k,lv:2};(RUN.kg.fus||(RUN.kg.fus={}))[k]=1;refreshSM()`); await near(); await A.game(0.9); if (SHOTS) await A.screenshot({ path: `${SHOTS}/forma-arma.png` });
{ const v = await A.ev(`${PE}const m=Object.entries(p.meshes).filter(q=>q[1].visible).map(q=>q[0]);return{m,fu:p.st.fu,lk:p.st.lk,w:p.st.w,gv:p.st.gv,all:Object.keys(p.meshes),dead:p.st.dead}`); ok(v.m.some((k) => k === 'katana|360'), 'se ve su katana legendaria y divina', v); ok(v.fu && v.fu.length === 1, 'y el color de su fusión', v); }
for (const p of both) { const e = await errs(p); ok(!e.length, 'sin errores con las transformaciones', e); }
}
if (PART === 'formas') await end();
for (const p of both) await p.ev(`P.inv=1e9;P.hp=100`);
/* los dos juntos, en un claro, con enemigos resistentes alrededor */
await A.ev(`clearInterval(window.__iv);window.__iv=setInterval(()=>window.__e('P.inv=1e9;P.hp=100'),50)`); await B.ev(`window.__iv=setInterval(()=>window.__e('P.inv=1e9;P.hp=100;P.spCd=0'),50)`);
await B.ev(`const m=SIEGE.bots.find(b=>b.net);P.x=m.x+2;P.z=m.z;P.y=m.y+.1`); await A.game(0.8);
const near = (r = 1.5) => `const b=SIEGE.bots.find(b=>b.net);let i=0;for(const e of zs)if(e.alive&&!e.kind&&i<6){const a=i++*1.05;e.x=b.x+Math.sin(a)*${r};e.z=b.z+Math.cos(a)*${r};e.y=b.y+.05;e.vx=e.vz=0;e.hp=e.maxHp=60;e.yr=0;e.stun=4}`;
const bless = (ka) => B.ev(`RUN.kg.slots={kiri:{ka:'${ka}',lv:3},tame:{ka:'${ka}',lv:3},waza:{ka:'${ka}',lv:3},hashiri:{ka:'${ka}',lv:3}};refreshSM()`);
const spec = () => B.ev(`P.spCd=0;input.dashP=true`);
const real = (ms) => new Promise((r) => setTimeout(r, ms));
if (on('asedio')) {
/* golpes: se ven, y al enemigo se le nota */
await wpn(B, 'katana', "rar:3,afi:6"); await bless('kagu'); await A.ev(near()); await A.game(0.5); await spy(A); await hit(B, 4); await A.game(0.5);
{ const v = await see(A); ok(v.tr > 6 && v.got > 2, 'tajos y estela de su katana legendaria', v); ok(v.ow > 0, 'se nota cuando le da a un enemigo', v); ok(v.back === 0, 'su tiempo nunca va hacia atrás', v);
  ok(await A.ev(`${PE}return p.st.lk[0]===3&&p.st.lk[1]===6&&PTR[0].mat.uniforms.uRarity.value===3`), 'y con la rareza de su arma'); }
await A.ev(near()); await spy(A); if (SHOTS) { const m = await A.ev(`return[P.x,P.y,P.z]`); await B.ev(`P.x=${m[0]}+1.4;P.y=${m[1]}+.05;P.z=${m[2]}+.3`); await A.game(0.5); for (let i = 0; i < 4; i++) { const w = A.till(`Object.values(NET.peers)[0].trail.length>5`, 3000); const h = hit(B, 1).catch(() => {}); await w; await A.screenshot({ path: `${SHOTS}/tajo-${i}.png` }); await h; } } else await hit(B, 1); await A.game(0.6);
ok(await A.till(`MFX.ks.size>0`, 3000), 'se ve a sus enemigos arder');
ok(await A.till(`!KGFX.pmodel||!ZMP.ready||Object.values(NET.peers)[0].scl`, 3000), 'tu amigo sale con el mismo modelo que tú');
/* poderes */
for (const ka of ['raijin', 'kagu', 'fujin', 'yuki']) { if (!await B.ev(`return!!KAMI['${ka}']`)) continue; await bless(ka); await A.ev(near()); await spy(A); await spec(); await real(450); await shot('companero-' + ka); await A.game(0.7); const v = await see(A); ok(v.got > 0, 'poder de ' + ka, v); }
/* cada arma a distancia y el mazazo */
for (const [id, re] of [['yumi', 'p:arrow'], ['tanegashima', 'p:bullet'], ['shuriken', 'p:shur|p:kunai'], ['ofuda', 'p:ofuda']]) { await wpn(B, id, 'rar:2'); { const m = await A.ev(`return[P.x,P.y,P.z]`); await B.ev(`P.x=${m[0]}+1.4;P.y=${m[1]}+.05;P.z=${m[2]}+.3;P.vx=P.vz=0`); await A.game(0.3); } await A.ev(near(5)); await B.game(0.4); await spy(A); await hit(B, 3); await A.game(0.6); const v = await see(A); ok(Object.keys(v.th).some((k) => new RegExp(re).test(k)), 'disparos: ' + id, v); if (id === 'ofuda') { await hit(B, 1); await real(120); await shot('companero-ofuda'); } }
await wpn(B, 'maza', 'rar:3'); await spy(A); await B.ev(`slam([P.x,P.y,P.z],1,true)`); await A.game(0.5);
await B.ev(`kgZone('whirl',P.x,P.z,2.4,1.5,1,{fol:1,y:P.y});FXM=0`); await A.game(0.6); { const v = await see(A); ok(v.th['z:whirl'] > 0, 'sus remolinos giran con él', v); }
}
if (on('bajas')) {
/* bajas, perdiendo mensajes */
for (const p of both) await p.evaluate((l) => { window.__loss = l; }, LOSS);
await wpn(B, 'katana'); let vis = 0, n = 0, no = [];
for (const [K, O, who] of [[B, A, 'el amigo'], [A, B, 'el anfitrión']]) {
  await O.ev(`window.__dead=0;if(!window.__sk){window.__sk=1;window.__ow=[]}`); vis = n = 0; no = [];
  for (let i = 0; i < 8; i++) {
    const id = await K.ev(`const e=zs.find(e=>e.alive&&!e.kind&&e.nid&&!(e.nt&&e.nt.new));return e?e.nid:0`); if (!id || !await O.till(`SG.ids.has(${id})`, 5000)) { await A.game(0.5); continue; }
    const o0 = await O.ev(`return{ow:SG.ow||0,k:kills}`); await K.ev(`const e=SG.ids.get(${id});if(e){e.yr=0;kgDeal(e,999,{})}`); n++;
    const t0 = Date.now(), gone = await O.till(`!SG.ids.has(${id})`, 12000), o1 = await O.ev(`return{ow:SG.ow||0,k:kills}`); if (gone && o1.k > o0.k && o1.ow > o0.ow) vis++; else no.push({ gone, ms: Date.now() - t0, k: o1.k - o0.k, ow: o1.ow - o0.ow });
    await K.game(0.25); }
  await K.game(2); ok(n >= 6 && vis === n, 'lo que mata ' + who + ' muere a la vista en el otro móvil, con ' + LOSS * 100 + ' % de mensajes perdidos', { n, vis, no });
}
/* golpes: la vida cuadra aunque se pierdan mensajes */
{ await A.ev(`const e=zs.find(e=>e.alive&&!e.kind&&e.nid);e.hp=e.maxHp=80;e.yr=0;window.__t=e.nid`); const id = await A.ev(`return window.__t`); await B.till(`SG.ids.get(${id})&&SG.ids.get(${id}).hp>70`);
  for (let i = 0; i < 12; i++) { await B.ev(`const e=SG.ids.get(${id});if(e)e.hp-=2`); await real(70); } ok(await A.till(`SG.ids.get(${id})&&Math.abs(SG.ids.get(${id}).hp-56)<1.5`, 6000), 'ningún golpe se pierde ni cuenta dos veces', await A.ev(`return SG.ids.get(${id})&&SG.ids.get(${id}).hp`)); }
await spy(A); await B.game(1); { const v = await see(A); ok(v.back === 0, 'con pérdidas, su tiempo tampoco va hacia atrás', v); }
}
for (const p of both) { const e = await errs(p); ok(!e.length, 'sin errores (' + (p === A ? 'anfitrión' : 'invitado') + ')', e); }
await end();
