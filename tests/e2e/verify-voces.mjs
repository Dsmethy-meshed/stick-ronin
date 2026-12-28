/* Voces de los bichos y pisadas en el juego de verdad: node tests/e2e/verify-voces.mjs (unos 20 s) */
import { open } from './editor-page.mjs';
const O = await open(); let bad = 0; const ok = (n, c, x = '') => { console.log((c ? '✓ ' : '✗ ') + n, x); if (!c) bad++; };
const p = await O.page('index.html', { viewport: { width: 900, height: 600 } });
await p.ev(`localStorage.setItem('stickronin_fjtip','1');window.requestAnimationFrame=()=>0;initAudio();startGame()`); await p.waitForTimeout(1500);
await p.ev(`kgHide();state='play';waveQueue=1;zs.length=0;window.LOG=[];for(const f of['play','voice']){const o=SRSFX[f];SRSFX[f]=(...a)=>{const r=o(...a);LOG.push([f,...a.slice(0,f==='voice'?2:1),r]);return r}};window.LIMPIO=()=>{PSO.gT=1;mapStart();zs.length=0;PERIL.length=0;P.hp=100;P.dead=false;waveQueue=1;waveSpawnT=yokaiT=spiderT=raidT=1e9;state='play'}`);
/* pisadas en cada suelo */
const suelo = await p.ev(`return (()=>{const R={};for(let m=0;m<5;m++){setMap(m);const L=m?mapL():TOWN,c={};for(const q of L.P)for(const b of q.own||[]){const s=sueloDe((b.x0+b.x1)/2,b.y1,(b.z0+b.z1)/2);(c[s]=c[s]||new Set()).add(q.n)}R[m]={start:(mapStart(),sueloDe(P.x,P.y,P.z)),...Object.fromEntries(Object.entries(c).map(([k,v])=>[k,[...v].join(' ')]))}}setMap(0);mapStart();return R})()`);
for (const m in suelo) console.log('  mapa', m, JSON.stringify(suelo[m]));
ok('la ciudad suena a adoquín y sus tejados a madera', suelo[0].start === 'piedra' && /machiya/.test(suelo[0].madera));
ok('las islas suenan a tierra', suelo[1].start === 'tierra');
/* arroyos de las islas: dentro, agua; en la orilla, tierra; y andando de verdad, sin repetir la misma toma */
const rio = await p.ev(`return (()=>{setMap(1);const R=CER.L.brooks.map(b=>{const x=(b.x0+b.x1)/2,o={si:0,no:0,orilla:{}};for(let z=b.z0+1;z<b.z1-1;z+=.5){const y=groundAt(x,b.y+.1,z);sueloDe(x,y,z)==='arroyo'?o.si++:o.no++;for(const q of[b.x0-.6,b.x1+.6]){const s=sueloDe(q,groundAt(q,b.y+1,z),z);o.orilla[s]=(o.orilla[s]||0)+1}}return o});LIMPIO();zs.length=0;const b=CER.L.brooks[2]||CER.L.brooks[0];P.x=(b.x0+b.x1)/2;P.z=(b.z0+b.z1)/2;P.y=groundAt(P.x,b.y+.1,P.z);P.vx=P.vz=P.vy=0;LOG.length=0;return R})()`);
await p.keyboard.down('w'); const mojado = await p.ev(`return (()=>{for(let i=0;i<70;i++){P.hp=100;zs.length=0;waveQueue=1;step()}return LOG.filter(l=>/^paso/.test(l[1])).map(l=>l[1]+(l[2]?'':' (sin sonar)'))})()`); await p.keyboard.up('w'); await p.ev(`setMap(0);mapStart()`);
ok('en los arroyos de las islas se oye el agua', rio.every((r) => r.si > 2 && r.no <= r.si * .25 && !r.orilla.arroyo), JSON.stringify(rio));
ok('andando por el arroyo, pisadas de agua', mojado.length >= 2 && mojado[0] === 'paso_arroyo' && mojado.every((m) => /^paso_arroyo/.test(m)), mojado.join(' '));
const seguidas = await p.ev(`return new Promise(r=>{const q=[];let i=0;const t=setInterval(()=>{q.push(SRSFX.play('paso_arroyo'));if(++i>9){clearInterval(t);r(q)}},260)})`); // a ritmo de carrera
ok('a ritmo de carrera no se pierde ninguna pisada', seguidas.every(Boolean), seguidas.join(' '));
const pasos = await p.ev(`return (()=>{LIMPIO();LOG.length=0;let n=0;for(let i=0;i<180;i++){step()}const q0=LOG.filter(l=>/^paso/.test(l[1])).length;return{q0}})()`).catch((e) => ({ err: String(e).slice(0, 90) }));
console.log('  quieto', JSON.stringify(pasos));
await p.keyboard.down('w'); const an = await p.ev(`return (()=>{LOG.length=0;const x=P.x,z=P.z;for(let i=0;i<180;i++){P.hp=100;zs.length=0;waveQueue=1;step()}return{n:LOG.filter(l=>/^paso_(piedra|madera|tierra)/.test(l[1])).length,m:Math.hypot(P.x-x,P.z-z),k:[...new Set(LOG.map(l=>l[1]))]}})()`); await p.keyboard.up('w');
ok('corriendo 3 s hay pisadas al ritmo de los pies', an.n >= 7 && an.n <= 22, JSON.stringify(an));
/* cada bicho: aparece, ataca y muere con su voz */
const kinds = await p.ev(`return Object.keys(YK).filter(k=>!['umite','orohead'].includes(k))`);
await p.ev(`Promise.all(${JSON.stringify(kinds)}.map(k=>SRSFX.need(k))).then(()=>window.LISTO=1)`); await p.waitForFunction(() => window.LISTO === 1, null, { timeout: 20000 });
const sin = [], mudo = [], tabla = [];
for (const k of kinds) {
  const r = await p.ev(`return (()=>{LIMPIO();LOG.length=0;P.inv=99;let S;try{S=spawnYokai('${k}')}catch(e){return{err:String(e)}}if(S.kind==='shuten'){S.x=P.x+4;S.z=P.z;S.y=P.y+.05}if(!BOSSK[S.kind]&&!FLYK[S.kind]){S.x=P.x+2.6;S.z=P.z;S.y=P.y+.05;S.atkCd=.5}for(let i=0;i<900&&S.alive&&!(i>300&&LOG.some(l=>l[2]==='at'));i++){P.hp=100;P.inv=9;waveQueue=1;step()}const v=q=>LOG.filter(l=>l[0]==='voice'&&l[2]===q).length,a={ve:v('ve'),at:v('at')};for(let i=0;i<40&&S.alive;i++){S.hurtT=0;S.hp=.01;S.armor=0;S.yr=0;try{yokaiHit(S,{vel:[0,1,0],pd:99},99)}catch(e){a.err=String(e)}}a.mu=v('mu');a.vivo=S.alive;return a})()`);
  tabla.push(`${k} ${r.ve}/${r.at}/${r.mu}${r.err ? ' ' + r.err : ''}`); if (!r.ve || !r.mu) sin.push(k); if (!r.at && k !== 'amanojaku') mudo.push(k); await p.waitForTimeout(30);
}
console.log('  aparece/ataca/muere:', tabla.join(' · ')); ok('todos los monstruos se oyen al aparecer y al morir', !sin.length, sin.join(' ')); ok('y al atacar (el duende de los tejados necesita verte desde arriba)', !mudo.length, mudo.join(' '));
const z = await p.ev(`return (()=>{LIMPIO();LOG.length=0;for(let i=0;i<14;i++)addZombie(P.x+Math.sin(i)*3,P.y,P.z+Math.cos(i)*3,false);for(let i=0;i<360;i++){P.hp=100;P.inv=0;waveQueue=1;step()}for(const e of zs.slice())for(let i=0;i<9&&e.alive&&!e.spider;i++){e.yr=0;killZombie(e,{blunt:1,impact:[e.x,e.y+1,e.z],vel:[0,2,1],pd:99})}const v=q=>LOG.filter(l=>l[0]==='voice'&&l[1]==='zombi'&&l[2]===q).length;return{ve:v('ve'),at:v('at'),mu:v('mu')}})()`);
ok('los zombis gruñen, atacan y mueren con voz', z.ve > 0 && z.at > 0 && z.mu > 5, JSON.stringify(z));
const ms = await p.ev(`LIMPIO();for(let i=0;i<90;i++)addZombie(P.x+Math.sin(i)*6,P.y,P.z+Math.cos(i)*6,false);const t=performance.now();for(let i=0;i<4000;i++)oidoStep();return(performance.now()-t)/4000`); ok('con 90 enemigos no cuesta casi nada', ms < .1, ms.toFixed(4) + ' ms por paso');
const st = await p.ev(`return JSON.stringify(SRSFX.stats())`); console.log('  ', st); ok('sin errores', !(O.errs || []).length, (O.errs || []).slice(0, 3).join(' | '));
await O.close(); process.exit(bad ? 1 : 0);
