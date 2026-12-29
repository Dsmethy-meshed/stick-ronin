/* Katana Ryūsui: la katana repetida como arma aparte, con los movimientos del vídeo que pasó Daniel (ficha 02-DOCS/wiki/ftd/katana-ryusui.md).
   node tests/e2e/verify-ryusui.mjs */
import fs from 'node:fs'; import path from 'node:path';
import { open, checker, root } from './editor-page.mjs';
const SEQ = ['s1', 's2', 's3', 's4', 's5', 's6', 's7'], ALL = [...SEQ, 'ra', 'plunge', 'cg', 'air', 'wall'], dir = path.join(root, 'animaciones');
const O = await open(), { ok, end } = checker(), [p, E] = await Promise.all([O.page('index.html'), O.page('editor.html')]);
/* 1. los mismos clips en el juego, el editor y la carpeta */
{ const g = {}; for (const f of fs.readdirSync(dir).filter((f) => /^anim-.*\.json$/.test(f)).sort()) for (const a of JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')).anims) g[a.slot] = a; const S = ALL.map((k) => 'ryusui:' + k);
  const core = (q) => q.evaluate(([S, L]) => { const c = (a) => a && ANSY.core(a) + JSON.stringify(a.layer); return { mine: S.map((k) => c(window.__e('BUILTIN').anims.find((a) => a.slot === k))), repo: L.map(c), valid: L.map((a) => !!a && ANSY.ok(a)) }; }, [S, S.map((k) => g[k] || null)]);
  const a = await core(p), b = await core(E); ok(a.mine.every(Boolean), 'los 12 movimientos son animaciones', S.filter((_, i) => !a.mine[i])); ok(a.mine.join() === b.mine.join() && a.mine.join() === a.repo.join() && a.valid.every(Boolean), 'iguales en el juego, el editor y la carpeta de animaciones', a.valid); }
/* 2. editor: su sitio en la lista, el arma en la mano y la opción de volver a dar */
{ const r = await E.ev(`const L=lib.anims.filter(a=>a.weapon==='ryusui'),dup=L.length-new Set(L.map(a=>a.slot)).size,i=lib.anims.findIndex(a=>a.slot==='ryusui:ra');playing=false;selectAnim(i);T=.4;render();const vis=WMESH.ryusui.visible;openTab('col');const c=document.getElementById('rg1');c.querySelector('[data-v="0"]').click();const off=!A().hits[1].re;c.querySelector('[data-v="1"]').click();return{n:L.length,dup,live:L.every(a=>a.live),vis,off,on:A().hits[1].re===true,first:!!document.getElementById('rg0')}`);
  ok(r.n === 12 && !r.dup && r.live && r.vis && r.off && r.on && !r.first, 'editor: salen las 12, se ve el arma y «Vuelve a dar» se puede cambiar', r); }
await p.ev('window.requestAnimationFrame=()=>0;startGame();KGFX.pmodel=true;zmpBoot()'); await p.waitForFunction(() => window.__e('ZMP.ready||ZMP.failed'), null, { timeout: 60000 });
await p.ev(`kgHide();state='play';window.__new={...KF};
 window.__calm=(keep)=>{if(!keep)zs.length=0;waveQueue=0;waveBreak=0;waveSpawnT=yokaiT=spiderT=raidT=1e9;oniLeft=1;state='play';P.inv=9;P.hp=P.hpMax;LOOT.length=MENAS.length=0;trail.length=0};
 window.__setup=(w)=>{resetGame();state='play';RUN.wpn=[genWeapon(w,0),genWeapon('yumi')];wIdx=0;refreshSM();P.x=0;P.z=-2;P.y=groundAt(0,30,-2);P.yaw=P.ryaw=0;pad.lx=pad.ly=0;held.atk=false;for(let i=0;i<60;i++){__calm();step()}P.atk=null;P.comboStep=0};
 window.__go=(k)=>{startAttack({m:0,x:0,z:0},k)};
 window.__dummy=(x,z)=>{addZombie(x,P.y,z);const e=zs[zs.length-1];e.s=1;e.r=.35;e.hp=e.maxHp=1e9;e.rise=0;e.yr=0;e.zt=0;return e};
 window.__shot=()=>{const J=P.Jdraw.map(l=>toW(P,P.ryaw,l));ZMP.begin();ZMP.add(J,P.ryaw,1,null,null,0,null,roninOpt());ZMP.end();return{L:P.Jdraw.map(q=>q.slice()),W:J.map(q=>[q[0]-P.x,q[1]-P.y,q[2]-P.z]),S:ZMP.sol.pos.map(q=>q.slice()),miss:Math.max(...ZMP.miss),b:dirW(P.ryaw,P.bladeL)}};window.__K=ZMP.skel`);
/* 3. el toque encadena los 7 en orden, quieto y corriendo, y vuelve a empezar */
{ const r = await p.ev(`const o=[];for(const run of[0,1])for(const gap of[1,14]){__setup('ryusui');pad.ly=run;const T=[];let id=0;for(let i=0;i<260;i++){if(i%gap===0)press('atk');__calm();step();if(P.atk&&P.atk.id!==id){id=P.atk.id;T.push(P.atk.type)}if(Math.hypot(P.x,P.z+2)>7){P.x=0;P.z=-2}}o.push(T.slice(0,9).join(' '))}return o`);
  ok(r.every((x) => x === [...SEQ, 's1', 's2'].join(' ')), 'el toque da los 7 golpes en orden y vuelve a empezar', r); }
/* 4. a quién da cada golpe: delante a 1,4 m siempre; a tu espalda, no */
{ const r = await p.ev(`const o={};for(const k of ${JSON.stringify(SEQ)}){__setup('ryusui');zs.length=0;const f=__dummy(P.x,P.z+1.4),b=__dummy(P.x,P.z-2.6);__go(k);const at=P.atk;let n=0;while(P.atk===at&&n++<90){f.x=P.x;f.z=P.z+1.4;b.x=P.x;b.z=P.z-2.6;f.y=b.y=P.y;P.yaw=0;__calm(1);step()}o[k]=[at.hitE.has(f),at.hitE.has(b)]}zs.length=0;return o`);
  ok(SEQ.every((k) => r[k][0] && !r[k][1]), 'cada golpe da al que tienes delante y no al que está lejos a tu espalda', r); }
/* 5. mantener y soltar: combo aéreo que da 4 veces al mismo enemigo y cuenta como cargado hasta el final */
{ const r = await p.ev(`__setup('ryusui');zs.length=0;const e=__dummy(P.x,P.z+1.4);press('atk');held.atk=true;let i=0,was=0;const put=()=>{e.x=P.x;e.z=P.z+1.4;e.y=P.y;e.vx=e.vz=0;P.yaw=0};for(;i<110;i++){put();__calm(1);step();was=was||!!P.charge}held.atk=false;let n=0,types=new Set(),src=new Set(),hop=0,hp=e.hp,h=[];for(i=0;i<130;i++){put();__calm(1);const a=P.atk;step();if(P.atk){types.add(P.atk.type);if(P.atk.type==='ra')src.add(kgSrc({}))}hop=Math.max(hop,P.Jdraw[3][1]);if(e.hp<hp){h.push(i);hp=e.hp}}return{was,types:[...types],src:[...src],hits:h.length,h,hop}`);
  ok(r.was && r.types.includes('ra') && r.hits === 4 && r.src.join() === 'tame' && r.hop > 1.5, `mantener: combo aéreo con 4 golpes al mismo enemigo (sube la cadera a ${r.hop.toFixed(2)} m)`, r); }
/* 6. en el aire: picado que acaba en el suelo, sin quedarse enganchado */
{ const r = await p.ev(`__setup('ryusui');P.y+=6;P.onGround=false;P.vy=1;press('atk');let t=null,i=0;for(;i<200;i++){__calm();step();if(P.atk)t=t||P.atk.type;if(P.onGround&&!P.atk&&t)break}return{t,g:P.onGround,i,atk:!!P.atk}`); ok(r.t === 'plunge' && r.g && !r.atk && r.i < 120, 'en el aire: picado', r); }
/* 7. la postura final sigue viva y se corta al moverte */
{ const r = await p.ev(`const o={};for(const k of ${JSON.stringify([...SEQ, 'ra'])})for(const m of[0,1]){__setup('ryusui');__go(k);let n=0;while((P.atk||P.rec&&!P.rec.off)&&n<200){pad.ly=m&&n>4?1:0;__calm();step();n++}o[k+m]=n/60}return[o,Object.fromEntries(${JSON.stringify([...SEQ, 'ra'])}.map(k=>[k,[KF['ryusui:'+k].layer.free,KF['ryusui:'+k].dur]]))]`), [o, T] = r;
  ok(Object.keys(T).every((k) => Math.abs(o[k + 1] - T[k][0]) < 0.05 && Math.abs(o[k + 0] - T[k][1]) < 0.05), 'quieto se ve entera; al moverte se corta', r); }
/* 8. cuerpo creíble: suelto, en combo, corriendo y con arma legendaria */
{ const r = await p.ev(`const K=__K,D=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]),sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],nr=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)},cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
    const o={bone:0,miss:0,tug:0,knee:9,elbow:9,under:9},at={};const set=(k,v,up,q)=>{if(up?v>o[k]:v<o[k]){o[k]=v;at[k]=q}};
    for(const[c,gap,run,rar]of[...${JSON.stringify([...SEQ, 'ra'])}.map(k=>[k,0,0,0]),['combo',1,0,0],['combo',14,0,0],['combo',24,0,0],['combo',14,0,3],['combo',1,1,0],['combo',14,1,0]]){__setup('ryusui');if(rar){RUN.wpn[0]=genWeapon('ryusui',rar);refreshSM()}pad.ly=run;if(!gap)__go(c);let q=null;for(let i=0;i<170;i++){if(gap&&i%gap===0&&i<140)press('atk');__calm();step();const f=__shot(),n=[c,gap,run,rar,'paso '+i,P.atk?P.atk.type+P.atk.t.toFixed(3):P.rec?'cola'+P.rec.t.toFixed(3):'-'].join(' ');
     for(let b=0;b<22;b++)if(K.par[b]>=0)set('bone',Math.abs(D(f.S[b],f.S[K.par[b]])-Math.hypot(...K.off[b])),1,n);set('miss',f.miss,1,n);
     if(q)for(const j of[0,1,2,3,8,9,10,11])set('tug',D(f.W[j],q.W[j]),1,n+' p'+j);q=f;for(const j of[9,11])set('under',f.L[j][1],0,n);
     const HL=nr(sub(f.S[14],f.S[18])),SL=nr(sub(f.S[7],f.S[11])),BK=nr(cr(SL,nr(sub(f.S[7],f.S[14])))).map(x=>-x),bend=(a,m,z)=>{const A=f.S[a],ab=sub(f.S[z],A),v=sub(f.S[m],A),t=dot(v,ab)/(dot(ab,ab)||1);return sub(v,ab.map(x=>x*t))};
     if(P.atk||P.rec){for(const[a,m,z]of[[14,15,16],[18,19,20]]){const t=sub(f.S[m],f.S[a]),s=sub(f.S[z],f.S[m]);if(Math.hypot(...bend(a,m,z))>.06)set('knee',dot(cr(t,s),HL)/(Math.hypot(...t)*Math.hypot(...s)),0,n)}
      for(const[s,a,m,z]of[[1,7,8,9],[-1,11,12,13]]){const v=bend(a,m,z);if(Math.hypot(...v)>.05)set('elbow',Math.max(dot(v,BK),dot(v,SL)*s,-v[1]),0,n)}}}}
    return{o,at}`), { o, at } = r;
  ok(o.bone < 0.002, `ningún hueso se estira (${o.bone.toFixed(4)})`, at.bone); ok(o.miss < 0.09, `manos y pies llegan a su sitio (${(o.miss * 100).toFixed(1)} cm)`, at.miss); ok(o.knee > -0.02, `ninguna rodilla al revés (${o.knee.toFixed(3)})`, at.knee); ok(o.elbow > -0.02, `ningún codo al revés (${o.elbow.toFixed(3)})`, at.elbow);
  ok(o.under > -0.06, `los pies no se hunden (${o.under.toFixed(3)})`, at.under); ok(o.tug < 0.55, `el cuerpo no da tirones (peor ${(o.tug * 100).toFixed(0)} cm en un paso)`, at.tug); }
/* 9. la katana de siempre no cambia: su combo de 3 y sin mezclar martillos de una con otra */
{ const r = await p.ev(`__setup('katana');const T=[];let id=0;for(let i=0;i<120;i++){press('atk');__calm();step();if(P.atk&&P.atk.id!==id){id=P.atk.id;T.push(P.atk.type)}}const G=RUN.kg;G.ham=[{w:'katana',id:'kazegiri'}];RUN.wpn=[genWeapon('ryusui',0),genWeapon('katana')];wIdx=0;refreshSM();const a=!!KS.ham.kazegiri;wIdx=1;refreshSM();const b=!!KS.ham.kazegiri;G.ham=[];return{T:T.slice(0,4).join(' '),a,b}`);
  ok(r.T === 'k1 k2 k3 k1' && !r.a && r.b, 'la katana sigue igual y cada una guarda sus martillos', r); }
/* 10. armería, códice y dojo con el arma puesta */
{ const r = await p.ev(`__setup('ryusui');const free=wpOK('ryusui');kgArmeria();KARM.w=['ryusui','katana'];kgRenderArm();const arm=KGO.textContent.includes('Katana Ryūsui'),und=/undefined|NaN/.test(KGO.textContent);kgHide();state='play';const cx=shinCodex().includes('Corriente roja');let sh='ok';try{shinFx('ryusui');for(let i=0;i<30;i++){__calm();step()}}catch(e){sh=e.message}return{free,arm,und,cx,sh,ico:WICON.ryusui.length>50&&!/undefined/.test(WICON.ryusui)}`);
  ok(r.free && r.arm && !r.und && r.cx && r.sh === 'ok' && r.ico, 'armería, códice, despertar e icono', r); }
ok(!O.errs.length, 'sin errores en la página', O.errs.slice(0, 3)); await O.close(); end();
