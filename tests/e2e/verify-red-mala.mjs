/* Asedio entre amigos con datos móviles: retraso, tirones y pocas imágenes por segundo. En el invitado los enemigos no vuelan ni saltan,
   y lo que él pega cuenta. node tests/e2e/verify-red-mala.mjs · MAP=0-4 · HPX=veces de vida (4) · LOSS=0.04 · S=segundos de pelea (14) · SHOTS=carpeta */
import { open, ok, errs, end, SHOTS, RED } from './sala-kit.mjs';

const MAP = +(process.env.MAP || 0), S = +(process.env.S || 14), HPX = +(process.env.HPX || 4), LOSS = +(process.env.LOSS ?? 0.04);
const [A, B] = await Promise.all([open('Ana'), open('Beto')]), both = [A, B];
for (const p of both) await p.ev(`META.p20=META.f20=META.pt20=META.fr20=1`);
await A.ev(`mpStart(true)`); await A.till(`NET.ent&&TRAIN&&TRAIN.mp`); await B.ev(`mpStart(false,'${await A.ev(`return NET.code`)}')`);
ok(await B.till(`NET.joined&&NET.lob`) && await A.till(`mpPeople()===2`), 'los dos en la sala');
await A.ev(`mpAct('c:mode:siege');mpAct('c:map:${MAP}');mpAct('c:dif:1');mpAct('c:n:2');mpAct('go')`);
ok(await B.till(`SIEGE.on&&SIEGE.cl`, 25000), 'empieza el Asedio');
await A.ev(`{const o=sgHostStep;sgHostStep=function(){for(const e of zs)if(e.alive&&!e.kind&&!e.nid){e.maxHp=(e.maxHp||e.hp)*${HPX};e.hp*=${HPX}}return o()}}`);
for (const p of both) await p.evaluate(([r, l]) => { window.__net = r; window.__loss = l; window.__ms = 33; clearInterval(window.__go); window.__go = setInterval(() => { const o = document.querySelector('#kgo'); if (!o || o.style.display === 'none') return; const q = [...o.querySelectorAll('[data-k]')].filter((x) => x.getClientRects().length), f = (k) => q.find((x) => x.dataset.k === k); const e = f('ago') || f('fjGo') || f('sGo') || f('chGo') || o.querySelector('.kcard.skip') || o.querySelector('.kcard'); if (e) e.click(); }, 350); }, [RED, LOSS]);
await A.ev(`window.__hold=setInterval(()=>window.__e('SIEGE.wave===1&&SIEGE.queue.length<3&&SIEGE.queue.push("zombie","zombie","zombie")'),50)`);
ok(await A.till(`SIEGE.wave===1&&zs.length>5`, 30000) && await B.till(`SIEGE.wave===1&&zs.length>5&&state==='play'`, 30000), 'oleada 1 en los dos');
for (const p of both) await p.evaluate(() => { clearInterval(window.__go); window.__e(`P.inv=1e9;hurtPlayer=()=>{}`); });
/* cada imagen, con el reloj de verdad: velocidad y altura de lo que se ve de cada enemigo */
const spy = `{const d=SG.rl&&SG.rl.due;if(d)SG.rl.due=n=>{window.__due=n;return d(n)}}const V=window.__m={n:0,fast:0,air:0,back:0,max:0,q:[],w:[]},L=new Map(),o=draw;let T0=performance.now();draw=function(...A){const T1=window.__due||performance.now(),D=Math.max(.016,(T1-T0)/1000);T0=T1;for(const e of zs){if(e.kind||!e.alive||!e.nid||e.inRag||e.spider)continue;const l=L.get(e.nid),g=e.y-groundAt(e.x,e.y+.3,e.z);if(l){const dx=e.x-l[0],dz=e.z-l[2],v=Math.hypot(dx,dz)/D,lv=Math.hypot(l[3],l[4]);V.n++;if(v>16)V.jump=(V.jump||0)+1;if(!(e.stun>0)){if(v>9){V.fast++;const n=e.nt||{};if(V.w.length<14)V.w.push([+v.toFixed(1),n.hd|0,+(n.mv||0).toFixed(2),n.o?+Math.hypot(...n.o).toFixed(2):0,+(l[5]||0).toFixed(2),+(e.stun||0).toFixed(2),e.spawnT>0?1:0,+(time-(n.ht??time)).toFixed(2),e.mini?1:0])}if(v>V.max)V.max=v;if(g>.45&&e.grounded&&!e.climbing&&!e.wc)V.air++;if(v>1.5&&lv>1.5&&dx*l[3]+dz*l[4]<0)V.back++}L.set(e.nid,[e.x,e.y,e.z,dx/D,dz/D,e.stun||0])}else L.set(e.nid,[e.x,e.y,e.z,0,0])}return o(...A)};`;
for (const p of both) await p.ev(spy);
/* el anfitrión apunta lo que le llega del invitado, y el invitado lo que quita */
await A.ev(`window.__got=0;window.__k=0;for(const e of zs){}const o=sgTakeHits;sgTakeHits=function(m){const h=new Map([...SG.ids].map(([i,e])=>[i,e.hp]));const k=SG.ids.size;o(m);for(const[i,h0]of h){const e=SG.ids.get(i);if(e&&e.by===m.from&&!e.alive){window.__k++;(window.__kl=window.__kl||[]).push([i,+h0.toFixed(2),e.mini?1:0])}else if(e&&e.hp<h0)window.__got+=h0-e.hp}}`);
await B.ev(`window.__sw=0;window.__hitN=0;window.__dead=0;window.__up=0;const W=window,H=new Map();const o=sgClScan;sgClScan=function(g){for(const[i,e]of SG.ids){const n=e.nt;if(n&&!n.new&&!n.dn){if(n.h-e.hp>1e-3){W.__hitN++;W.__dm=(W.__dm||0)+n.h-Math.max(0,e.hp);if(e.alive)W.__liv=(W.__liv||0)+1}if(!e.alive){W.__dead++;(W.__dl=W.__dl||[]).push(i)}const h=H.get(i);if(h!==undefined&&e.hp>h+.05&&e.alive){W.__up++;(W.__ul=W.__ul||[]).push([i,+h.toFixed(2),+e.hp.toFixed(2),e.mini?1:0])}H.set(i,e.hp)}}return o(g)}`);
/* el invitado persigue y pega con los botones, como una persona */
await B.evaluate(() => { window.__bot = setInterval(() => window.__e(`(()=>{if(state!=='play'||P.dead)return;let b=null,d=1e9;for(const e of zs){if(!e.alive||e.kind||e.spider||!(e.y>-20)||e.spawnT>0)continue;const q=Math.hypot(e.x-P.x,e.z-P.z)+2*Math.abs(e.y-P.y);if(q<d){d=q;b=e}}if(!b){pad.lx=pad.ly=0;return}camYaw=Math.atan2(b.x-P.x,b.z-P.z);pad.lx=0;pad.ly=d>1.3?-1:0;if(d<1.9&&!P.atk){window.__sw++;input.atkP=true;input.atkN=1}})()`), 60); });
if (SHOTS) for (let i = 0; i < 4; i++) { await B.game(1.2); await B.screenshot({ path: `${SHOTS}/red-${i}.png` }); }
await B.game(S); await B.evaluate(() => { clearInterval(window.__bot); window.__e('pad.lx=pad.ly=0'); }); await B.game(1.5);
const a = await A.ev(`return{...window.__m,got:window.__got,k:window.__k,kl:(window.__kl||[]).map(q=>q[0])}`), b = await B.ev(`return{...window.__m,sw:window.__sw,hit:window.__hitN,dead:window.__dead,dl:window.__dl||[],up:window.__up,dm:window.__dm||0,liv:window.__liv||0,ms:Object.values(NET.peers)[0].ms}`), pc = (v, n) => +(100 * v / Math.max(1, n)).toFixed(2);
console.log('  anfitrión', { rápidos: pc(a.fast, a.n), aire: pc(a.air, a.n), atrás: pc(a.back, a.n), máx: a.max.toFixed(1), bajasDelOtro: a.k, saltos: pc(a.jump || 0, a.n) });
if (process.env.WHY) { const K = await A.ev(`return window.__kl||[]`), D = await B.ev(`return[window.__dl||[],window.__ul||[]]`); console.log('  sin verlo [id, vida, mini]', JSON.stringify(K.filter((q) => !D[0].includes(q[0]))), 'sube', JSON.stringify(D[1])); }
if (process.env.WHY) console.log('  rápidos [vel, mío, mv, desfase, stun antes, stun, sale, desde golpe, mini]', JSON.stringify(b.w));
console.log('  invitado ', { rápidos: pc(b.fast, b.n), aire: pc(b.air, b.n), atrás: pc(b.back, b.n), máx: b.max.toFixed(1), ms: b.ms, toques: b.sw, golpes: b.hit, bajas: b.dead, vidaQueVuelve: b.up, saltos: pc(b.jump || 0, b.n), sinMatar: b.liv, daño: b.dm.toFixed(1) });
ok(pc(b.fast, b.n) < 0.4, 'los enemigos no van a velocidades imposibles'); ok(pc(b.air, b.n) < pc(a.air, a.n) + 1.2, 'no flotan más que en el anfitrión'); ok(pc(b.back, b.n) < pc(a.back, a.n) + 1, 'no dan tirones hacia atrás');
ok(b.hit > b.sw * 0.4, 'el invitado acierta al pegar', [b.hit, b.sw]); const gone = await A.ev(`return zs.filter(e=>e.alive).map(e=>e.nid)`), lost = a.kl.filter((i) => !b.dl.includes(i)), alive = b.dl.filter((i) => gone.includes(i));
ok(b.dead > 2 && !alive.length, 'lo que mata el invitado muere en el anfitrión', alive); ok(!lost.length, 'y ve morir todo lo que mata', lost); ok(b.up === 0, 'la vida que quita no vuelve', b.up);
for (const p of both) { const e = await errs(p); ok(!e.length, 'sin errores', e); }
await end();
