/* Partida de Asedio con tres móviles que juegan solos, de la oleada 1 al jefe. node tests/e2e/verify-asedio-partida.mjs
   No toca la partida: solo maneja a cada jugador, como si tuviera dedos. MAP=0-4; REAL=1, por los relevos de verdad */
import { open, ok, errs, end } from './sala-kit.mjs';

const L = await Promise.all(['Ana', 'Beto', 'Cleo'].map(open)), [A, B, C] = L;
for (const p of L) await p.ev(`META.p20=META.f20=META.pt20=META.fr20=1`);
await A.ev(`mpStart(true)`); await A.till(`NET.ent&&TRAIN&&TRAIN.mp`); const code = await A.ev(`return NET.code`);
await Promise.all([B, C].map(async (p) => { await p.ev(`mpStart(false,'${code}')`); await p.till(`NET.joined&&NET.lob`); })); ok(await A.till(`mpPeople()===3`), 'tres en la sala');
await A.ev(`mpAct('c:mode:siege');mpAct('c:map:${process.env.MAP || 0}');mpAct('c:dif:0');mpAct('c:n:4');mpAct('go')`);
ok((await Promise.all(L.map((p) => p.till(`SIEGE.on&&SIEGE.bots.length===3`, 25000)))).every(Boolean), 'empieza con tres amigos y un aliado');
for (const p of L) await p.evaluate(() => {
  let n = 0; window.__e('pollPad=()=>{}'); window.__st = { dead: 0, w: 0 };
  setInterval(() => { n++;
    const o = document.querySelector('#kgo');
    if (o && o.style.display !== 'none' && n % 5 === 0) { const q = [...o.querySelectorAll('[data-k]')].filter((x) => x.getClientRects().length), f = (k) => q.find((x) => x.dataset.k === k), e = f('ago') || f('fjGo') || f('sGo') || f('chGo') || o.querySelector('.kcard.skip') || o.querySelector('.kcard'); if (e) e.click(); }
    window.__e(`(()=>{window.__st.w=SIEGE.wave;if(P.dead)window.__st.dead++;if(state!=='play'||P.dead){pad.lx=pad.ly=0;held.atk=false;return}
     let g=null,bd=1e9;const d=SIEGE.bots.find(b=>b.down);if(d)g={x:d.x,z:d.z,d};else for(const e of zs){if(!e.alive)continue;const q=Math.hypot(e.x-P.x,e.z-P.z);if(q<bd){bd=q;g=e}}
     if(!g){pad.lx=pad.ly=0;return}const dx=g.x-P.x,dz=g.z-P.z,l=Math.hypot(dx,dz)||1,near=l<(g.d?.8:1.5);if(near)pad.lx=pad.ly=0;else{const s=Math.sin(camYaw),c=Math.cos(camYaw);pad.lx=(-c*dx+s*dz)/l;pad.ly=(-s*dx-c*dz)/l}if(!g.d&&l<2.6&&!P.atk)press('atk');if(!g.d&&l<3&&Math.random()<.03)press('dash')})()`);
  }, 70);
});
const T0 = Date.now(); let last = '';
while (Date.now() - T0 < 75000) { await A.waitForTimeout(3000); const r = await Promise.all(L.map((p) => p.ev(`return[SIEGE.wave,zs.filter(e=>e.alive).length,kills,Math.round(P.hp),P.dead?1:0,state,SIEGE.over?1:0]`))); const s = r.map((q) => q.join(' ')).join(' | '); if (s !== last) console.log('  ', Math.round((Date.now() - T0) / 1000) + ' s', last = s); if (r.some((q) => q[6]) || r[0][0] >= 4) break; }
const r = await Promise.all(L.map((p) => p.ev(`return{w:SIEGE.wave,k:kills,o:!!SIEGE.over}`)));
ok(r[0].w >= 2, 'pasan de oleada jugando', r); ok(new Set(r.map((q) => q.o ? 0 : q.w)).size <= 2 && Math.max(...r.map((q) => q.k)) - Math.min(...r.map((q) => q.k)) <= 4, 'todos van por la misma oleada y con las mismas bajas', r);
for (const p of L) { const e = await errs(p); ok(!e.length, 'sin errores', e); }
await end();
