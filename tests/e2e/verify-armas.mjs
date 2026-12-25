/* Golpes nuevos de las armas cuerpo a cuerpo (r2-6, con el Lost Ark como referencia de movimiento): más exagerados, con final vivo, y sin cambiar ni el ritmo, ni la distancia, ni a quién dan.
   Se comparan con los de antes: los de Daniel (animaciones/anim-20261206-234800.json) o, donde no había animación, el golpe automático del juego.
   node tests/e2e/verify-armas.mjs [arma,arma]    CAP=carpeta guarda capturas */
import fs from 'node:fs'; import path from 'node:path';
import { open, checker, root } from './editor-page.mjs';
/* cuánto tiene que notarse el final de cada arma: grados que se vence el cuerpo y separación de los pies (m). Cada una con su carácter: la maza se hunde, las ligeras no tanto */
const ARMAS = {
  maza: { m1: [50, 1.1], m2: [25, 1], m3: [50, 0.9] },
  nito: { d1: [40, 1.1], d2: [35, 1], d3: [30, 1], d4: [40, 1] },
  odachi: { o1: [40, 1.1], o2: [35, 1], o3: [50, 0.95] },
  naginata: { n1: [36, 1.1], n2: [32, 1], n3: [40, 1] },
  tekko: { p1: [32, 0.95], p2: [32, 0.95], p3: [34, 0.95], p4: [16, 0.7] },
  kusarigama: { ku1: [38, 1.1], ku2: [38, 1.1], ku3: [36, 1] },
  kama: { c1: [42, 1], c2: [18, 0.8], c3: [40, 1], c4: [42, 1], ck: [40, 1.1] },
};
const only = process.argv[2] ? process.argv[2].split(',') : Object.keys(ARMAS), dir = path.join(root, 'animaciones'), read = (f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')).anims;
const DUAL = { nito: 1, tekko: 1, kama: 1 }, SLOT = (w, k) => (w === 'maza' && /^m[12]$/.test(k) ? k : `${w}:${k}`), files = fs.readdirSync(dir).filter((f) => /^anim-.*\.json$/.test(f)).sort();
const OLDF = read('anim-20261206-234800.json'), OLD = {}, KEYS = []; for (const w of only) for (const k in ARMAS[w]) { KEYS.push([w, k]); const s = SLOT(w, k); OLD[s] = OLDF.find((a) => a.slot === s && a.weapon === w) || null; }
const O = await open(), { ok, end } = checker(), [p, E] = await Promise.all([O.page('index.html'), O.page('editor.html')]);
/* 1. mismas animaciones en el juego, en el editor y en la carpeta que manda en la versión de pruebas */
{ const g = {}; for (const f of files) for (const a of read(f)) g[a.slot] = a; const S = KEYS.map(([w, k]) => SLOT(w, k));
  const core = (q) => q.evaluate(([S, L]) => { const c = (a) => a && ANSY.core(a) + JSON.stringify(a.layer); return { mine: S.map((k) => c(window.__e('BUILTIN').anims.find((a) => a.slot === k))), repo: L.map(c), valid: L.every((a) => a && ANSY.ok(a)) }; }, [S, S.map((k) => g[k] || null)]);
  const a = await core(p), b = await core(E), miss = S.filter((_, i) => !a.mine[i]);
  ok(!miss.length, 'todos los golpes del combo son animaciones que se pueden editar', miss); if (miss.length) { await O.close(); end(); }
  ok(a.mine.join() === b.mine.join(), 'el juego y el editor llevan los mismos golpes'); ok(a.mine.join() === a.repo.join() && a.valid, 'la carpeta de animaciones no los pisa con los antiguos'); }
await p.ev('window.requestAnimationFrame=()=>0;startGame();KGFX.pmodel=true;zmpBoot()'); await p.waitForFunction(() => window.__e('ZMP.ready||ZMP.failed'), null, { timeout: 60000 });
await p.ev(`kgHide();state='play';window.__new={...KF};const OLD=${JSON.stringify(OLD)};
 window.__use=(v)=>{for(const s in OLD){if(v)KF[s]=__new[s];else if(OLD[s])KF[s]=kfPrep(JSON.parse(JSON.stringify(OLD[s])));else delete KF[s]}};
 window.__calm=(keep)=>{if(!keep)zs.length=0;waveQueue=0;waveBreak=0;waveSpawnT=yokaiT=spiderT=raidT=1e9;oniLeft=1;state='play';P.inv=9;P.hp=P.hpMax;LOOT.length=MENAS.length=0;trail.length=0};
 window.__setup=(w)=>{resetGame();state='play';RUN.wpn=[genWeapon(w,0),genWeapon('yumi')];wIdx=0;refreshSM();P.x=0;P.z=-2;P.y=groundAt(0,30,-2);P.yaw=P.ryaw=0;pad.lx=pad.ly=0;input.atkH=false;for(let i=0;i<60;i++){__calm();step()}P.atk=null;P.comboStep=0};
 window.__go=(k)=>{startAttack({m:0,x:0,z:0},k)};
 window.__shot=()=>{const J=P.Jdraw.map(l=>toW(P,P.ryaw,l));ZMP.begin();ZMP.add(J,P.ryaw,1,null,null,0,null,roninOpt());ZMP.end();return{L:P.Jdraw.map(q=>q.slice()),W:J.map(q=>[q[0]-P.x,q[1]-P.y,q[2]-P.z]),S:ZMP.sol.pos.map(q=>q.slice()),miss:Math.max(...ZMP.miss),b:dirW(P.ryaw,P.bladeL)}};window.__K=ZMP.skel`);
const both = async (body) => { const r = []; for (const v of [0, 1]) r.push(await p.ev(`__use(${v});${body}`)); return r; };
for (const w of only) {
  const Kx = Object.keys(ARMAS[w]), LS = JSON.stringify(Kx), T = await p.ev(`return Object.fromEntries(${JSON.stringify(Kx.map((k) => [k, SLOT(w, k)]))}.map(([k,s])=>{const a=__new[s];return[k,{e:Math.max(...a.hits.map(h=>h.e)),free:a.layer.free,act:a.layer.act,dur:a.dur}]}))`);
  console.log('\n' + w.toUpperCase());
  /* 2. exagerada: cómo acaba cada golpe suelto, frente a antes */
  { const at = Object.fromEntries(Kx.map((k) => [k, Math.round((T[k].e + 0.06) * 60)])), [a, b] = await both(`const o={},at=${JSON.stringify(at)};for(const k in at){__setup('${w}');__go(k);for(let i=0;i<at[k];i++){__calm();step()}const J=P.Jdraw;o[k]={lean:Math.atan2(Math.hypot(J[1][0]-J[3][0],J[1][2]-J[3][2]),J[1][1]-J[3][1])*57.3,head:J[0][1],open:Math.hypot(J[9][0]-J[11][0],J[9][2]-J[11][2])}}return o`);
    for (const k of Kx) { const [l, f] = ARMAS[w][k]; ok(b[k].lean > l && b[k].lean > a[k].lean + 8 && b[k].open > f && b[k].open > a[k].open + 0.15, `${k}: final marcado (cuerpo a ${b[k].lean.toFixed(0)}°, antes ${a[k].lean.toFixed(0)}°; cabeza ${b[k].head.toFixed(2)} m, antes ${a[k].head.toFixed(2)}; pies ${b[k].open.toFixed(2)} m, antes ${a[k].open.toFixed(2)})`); } }
  /* 3. fluida: después del golpe el cuerpo no se queda congelado */
  { const r = await p.ev(`__use(1);const o={},T=${JSON.stringify(T)};for(const k of ${LS}){__setup('${w}');__go(k);const e=T[k].e;let q=null,run=0,mx=0,n=0;const go=()=>P.atk||(P.rec&&!P.rec.off?P.rec:null);while(go()){__calm();step();if(!go())break;const f=__shot();if(q&&go().t>e){let d=0;for(let j=0;j<12;j++)d+=Math.hypot(...f.W[j].map((x,i)=>x-q.W[j][i]));d=d/12+Math.hypot(...f.b.map((x,i)=>x-q.b[i]));run=d<.004?run+1:0;mx=Math.max(mx,run);n++}q=f}o[k]=[mx,n]}return o`);
    ok(Kx.every((k) => r[k][0] <= 2 && r[k][1] > 14), 'sigue moviéndose tras cada golpe', r); }
  /* 4. mismo ritmo y misma distancia, quieto y corriendo, machacando o con calma */
  { const [a, b] = await both(`const o={};for(const run of[0,1])for(const gap of[1,14,24,34]){__setup('${w}');pad.ly=run;const T=[];let id=0,x=P.x,z=P.z,d=0;for(let i=0;i<300;i++){if(i%gap===0)press('atk');__calm();step();if(P.atk&&P.atk.id!==id){id=P.atk.id;T.push([P.atk.type,i])}d+=Math.hypot(P.x-x,P.z-z);if(Math.hypot(P.x,P.z+2)>8){P.x=0;P.z=-2}x=P.x;z=P.z}o[(run?'corriendo':'quieto')+' cada '+gap]=[T,d]}return o`);
    for (const k in a) { const [x, dx] = a[k], [y, dy] = b[k], off = Math.max(...x.map((q, i) => (y[i] && y[i][0] === q[0] ? Math.abs(y[i][1] - q[1]) : 99))); ok(x.length === y.length && off <= 2 && Math.abs(dy - dx) < 0.12 * dx + 0.1, `${k} pasos: mismos golpes a la vez y misma distancia (${y.length} golpes, ${dy.toFixed(1)} m; antes ${dx.toFixed(1)})`, { desfase: off, antes: x.join(' '), ahora: y.join(' ') }); } }
  /* 5. el combo se corta tras la misma espera que antes */
  { const [a, b] = await both(`const o=[];for(let q=16;q<84;q+=3){__setup('${w}');press('atk');for(let i=0;i<q;i++){__calm();step()}press('atk');for(let i=0;i<3;i++){__calm();step()}o.push(q+(P.atk?P.atk.type:'-'))}return o`); ok(a.filter((x, i) => x !== b[i]).length <= 1, 'el combo sigue o vuelve a empezar tras la misma espera', a.map((x, i) => [x, b[i]]).filter(([x, y]) => x !== y)); }
  /* 6. mismos enemigos: 120 en cinco anillos. Un volumen que sigue al arma no calca un abanico plano: se admiten unos pocos en el borde */
  { const [a, b] = await both(`const o={};for(const k of ${LS}){__setup('${w}');zs.length=0;for(let i=0;i<120;i++){addZombie(P.x+1,P.z+1);const z=zs[zs.length-1];z.__n=i;z.s=1;z.r=.35;z.hp=z.maxhp=1e9;z.rise=0;z.yr=0}
    const put=()=>{for(const z of zs){const i=z.__n,a=i*Math.PI/12,r=1+Math.floor(i/24)*.6;z.x=P.x+Math.sin(a)*r;z.z=P.z+Math.cos(a)*r;z.y=P.y;z.alive=true}};__go(k);P.yaw=0;const at=P.atk,L={};let n=0;while(P.atk===at&&n++<90){put();__calm(1);const s=new Set(at.hitE);updateAttack();for(const z of at.hitE)if(!s.has(z))L[z.__n]=n;time+=DT}o[k]=L}zs.length=0;return o`);
    for (const k of Kx) { const x = Object.keys(a[k]), y = Object.keys(b[k]), miss = x.filter((n) => !y.includes(n)), more = y.filter((n) => !x.includes(n)), late = x.filter((n) => b[k][n] - a[k][n] > 2); ok(miss.length <= Math.max(2, x.length * 0.05) && more.length <= Math.max(6, x.length * 0.15) && late.length <= x.length * 0.08, `${k}: da a los mismos enemigos (${y.length} de 120, antes ${x.length}; faltan ${miss.length}, sobran ${more.length}, tarde ${late.length})`, { miss, more, late }); } }
  /* 7. si te mueves, la postura final se corta; si te quedas quieto, se ve entera */
  { const r = await p.ev(`__use(1);const o={};for(const k of ${LS})for(const m of[0,1]){__setup('${w}');__go(k);let n=0;while((P.atk||P.rec&&!P.rec.off)&&n<120){pad.ly=m&&n>4?1:0;__calm();step();n++}o[k+m]=n/60}return o`);
    ok(Kx.every((k) => Math.abs(r[k + 1] - T[k].free) < 0.035 && Math.abs(r[k + 0] - T[k].dur) < 0.035 && T[k].dur > T[k].free + 0.2), 'al moverte se corta la postura final; quieto, se ve entera', [r, T]); }
  /* 8. cuerpo creíble: suelto, en combo, corriendo y con armas de otra rareza (más rápidas) */
  { const [r0, r] = await both(`const K=__K,D=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]),sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],nr=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)},cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
    const o={bone:0,miss:0,tug:0,knee:9,elbow:9,under:9},at={};const set=(k,v,up,q)=>{if(up?v>o[k]:v<o[k]){o[k]=v;at[k]=q}};
    for(const[c,gap,run,rar]of[...${LS}.map(k=>[k,0,0,0]),['combo',1,0,0],['combo',14,0,0],['combo',24,0,0],['combo',14,0,3],['combo',1,1,0],['combo',14,1,0]]){__setup('${w}');if(rar){RUN.wpn[0]=genWeapon('${w}',rar);refreshSM()}pad.ly=run;if(!gap)__go(c);let q=null;for(let i=0;i<150;i++){if(gap&&i%gap===0&&i<120)press('atk');__calm();step();const f=__shot(),n=[c,gap,run,rar,'paso '+i,P.atk?P.atk.type+P.atk.t.toFixed(3):'-'].join(' ');
     for(let b=0;b<22;b++)if(K.par[b]>=0)set('bone',Math.abs(D(f.S[b],f.S[K.par[b]])-Math.hypot(...K.off[b])),1,n);set('miss',f.miss,1,n);
     if(q)for(const j of[0,1,2,3,8,9,10,11])set('tug',D(f.W[j],q.W[j]),1,n+' p'+j);q=f;for(const j of[9,11])set('under',f.L[j][1],0,n);
     const HL=nr(sub(f.S[14],f.S[18])),SL=nr(sub(f.S[7],f.S[11])),BK=nr(cr(SL,nr(sub(f.S[7],f.S[14])))).map(x=>-x),bend=(a,m,z)=>{const A=f.S[a],ab=sub(f.S[z],A),v=sub(f.S[m],A),t=dot(v,ab)/(dot(ab,ab)||1);return sub(v,ab.map(x=>x*t))};
     if(P.atk||P.rec){for(const[a,m,z]of[[14,15,16],[18,19,20]]){const t=sub(f.S[m],f.S[a]),s=sub(f.S[z],f.S[m]);if(Math.hypot(...bend(a,m,z))>.06)set('knee',dot(cr(t,s),HL)/(Math.hypot(...t)*Math.hypot(...s)),0,n)}
      for(const[s,a,m,z]of[[1,7,8,9],[-1,11,12,13]]){const v=bend(a,m,z);if(Math.hypot(...v)>.05)set('elbow',Math.max(dot(v,BK),dot(v,SL)*s,-v[1]),0,n)}}}}
    return{o,at}`), { o, at } = r, old = r0.o;
    ok(o.bone < 0.002, `ningún hueso se estira (${o.bone.toFixed(4)})`, at.bone); ok(o.miss < Math.max(0.06, old.miss * 1.03), `manos y pies llegan a su sitio (${(o.miss * 100).toFixed(1)} cm; antes ${(old.miss * 100).toFixed(1)})`, at.miss); ok(o.knee > -0.02, `ninguna rodilla al revés (${o.knee.toFixed(3)})`, at.knee); ok(o.elbow > -0.02, `ningún codo al revés (${o.elbow.toFixed(3)})`, at.elbow);
    ok(o.under > -0.06, `los pies no se hunden (${o.under.toFixed(3)})`, at.under); ok(o.tug < Math.max(0.5, old.tug * 1.03), `el cuerpo no da tirones (peor ${(o.tug * 100).toFixed(0)} cm en un paso; antes ${(old.tug * 100).toFixed(0)})`, at.tug); }
  /* 9. en la postura final, lo que hagas manda enseguida */
  { const r = await p.ev(`__use(1);const o={},k0=${JSON.stringify(Kx[1] || Kx[0])},go=(f)=>{__setup('${w}');__go(k0);while(P.atk){__calm();step()}for(let i=0;i<3;i++){__calm();step()}const had=!!P.rec;f();__calm();step();__calm();step();return[had,!P.rec,Math.abs(angDiff(P.yaw,P.ryaw))*57.3]};
    o.dash=go(()=>startDash(1,16,.22));o['cambiar de arma']=go(()=>{wIdx=1});return o`); ok(Object.values(r).every((x) => x[0] && x[1] && x[2] < 14), 'dash y cambio de arma cortan la postura final en el acto', r); }
  /* 10. el ciempiés recibe el golpe en cualquier tramo del cuerpo, no solo en la cabeza */
  { const [a, b] = await both(`const o={};for(const k of ${LS}){__setup('${w}');zs.length=0;spawnYokai('omukade',0,{});const S=zs.find(z=>z.kind==='omukade');if(!S||!S.worm){o[k]='sin ciempiés';continue}S.hp=S.maxhp=1e9;S.inRag=false;S.iaiT=0;S.alive=true;S.x=P.x;S.z=P.z+14;S.y=P.y;S.worm.segs.forEach((g,i)=>{g.x=P.x-3+i*.5;g.z=P.z+1.1;g.y=P.y+.4});S.worm.segs[0].z=S.worm.segs[1].z=P.z+14;__go(k);P.yaw=0;const at=P.atk;let n=0;while(P.atk===at&&n++<90){P.x=0;P.z=-2;updateAttack();time+=DT}o[k]=at.hitE.has(S)}zs.length=0;return o`);
    ok(Kx.every((k) => b[k] === true), 'el ciempiés recibe el golpe en mitad del cuerpo', { antes: a, ahora: b }); }
  /* 11. editor: con dos armas, la izquierda se ve, tiene su propio punto y se puede mover sin tocar la derecha */
  if (DUAL[w]) { const r = await E.ev(`playing=false;SB.on=false;selectAnim(lib.anims.findIndex(a=>a.slot==='${w}:${Kx[1]}'));const a=A(),k=a.keys[2];T=k.t;render();const m=WMESH2['${w}'],r0=k.blade.join(),v=m.visible,h=handles.blade2.visible,d=[m.position.x,m.position.y,m.position.z],J=frameData(a,T),H=toW(J,J.J[5]);
      const e=ensureKey();e.b2=[0,1,0];render();const up=new THREE.Vector3(0,1,0).applyQuaternion(m.quaternion);return{v,h,near:Math.hypot(...d.map((x,i)=>x-H[i])),r:e.blade.join()===r0,up:up.y}`);
    ok(r.v && r.h && r.near < 0.02 && r.r && r.up > 0.99, 'editor: el arma izquierda se ve y se mueve aparte', r); }
  if (process.env.CAP) { fs.mkdirSync(process.env.CAP, { recursive: true }); await p.ev(`document.querySelectorAll('body>*:not(canvas)').forEach(e=>e.style.visibility='hidden')`);
    for (const k of Kx) for (const v of [0, 1]) { await p.ev(`__use(${v});__setup('${w}');__go('${k}');for(let i=0;i<${Math.round((T[k].e + 0.05) * 60)};i++){__calm();step()}P.inv=0;draw();const c=1.9;camera.position.set(P.x+Math.sin(c)*4,P.y+1.5,P.z+Math.cos(c)*4);camera.lookAt(P.x,P.y+.75,P.z);renderer.render(scene,camera)`); await p.screenshot({ path: `${process.env.CAP}/${w}-${k}-${v ? 'ahora' : 'antes'}.png`, clip: { x: 0, y: 250, width: 412, height: 412 } }); } }
}
ok(!O.errs.length, 'sin errores en la página', O.errs.slice(0, 3)); await O.close(); end();
