/* Noche de niebla (27 dic 2026): los cinco mapas se ven de noche sin errores, todo monstruo tiene ojos rojos que se ven en pantalla,
   y al apagarla el juego vuelve a verse exactamente igual que antes. node tests/e2e/verify-niebla.mjs (SHOTS=carpeta guarda capturas) */
import { open, checker } from './editor-page.mjs';

const { ok, end } = checker(), check = (m, c, x) => ok(c, m, x), O = await open(), SHOTS = process.env.SHOTS;
const PRE = `window.requestAnimationFrame=()=>0;startGame();kgHide();state='play';KGFX.pmodel=true;zmBoot();zmpBoot();
window.__calm=()=>{waveQueue=1;waveBreak=0;waveSpawnT=yokaiT=spiderT=raidT=1e9;state='play';P.hp=P.hpMax;P.inv=9;P.dead=false;LOOT.length=0;hitstop=0;slowT=0};
window.__run=(n,f)=>{for(let i=0;i<n;i++){__calm();if(f)f(i);step()}};
window.__mode=(m,e)=>{KGFX.mist=!!m;KGFX.eyes=!!e};
/* imagen de lo que hay en pantalla ahora: medias y píxeles de rojo encendido */
window.__px=()=>{const g=renderer.getContext(),w=g.drawingBufferWidth,h=g.drawingBufferHeight,d=new Uint8Array(w*h*4);renderView();g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,d);let l=0,red=0,s=0;for(let i=0;i<d.length;i+=4){l+=d[i]*.299+d[i+1]*.587+d[i+2]*.114;if(d[i]>150&&d[i+1]<110&&d[i+2]<110&&d[i]>d[i+1]*2)red++;s=(s*31+d[i]*3+d[i+1]*5+d[i+2]*7)|0}return{lum:l/(w*h)/255,red,s,gl:g.getError(),d}};
/* píxeles que se han puesto más rojos al encender los ojos (el cuervo ya los llevaba pintados) */
window.__more=(a,b)=>{let n=0;for(let i=0;i<a.length;i+=4)if((a[i]-a[i+1])-(b[i]-b[i+1])>24)n++;return n};
window.__diff=(a,b)=>{let m=0;for(let i=0;i<a.length;i++)m=Math.max(m,Math.abs(a[i]-b[i]));return m};`;
const start = async (opts) => { const p = await O.page('index.html', { viewport: { width: 640, height: 400 }, ...opts }); await p.ev(PRE); await p.waitForFunction(() => window.__e('ZM.ready&&ZMO.ready&&ZMP.ready'), null, { timeout: 60000 }); return p; };
const shot = (p, n) => (SHOTS ? p.screenshot({ path: `${SHOTS}/${n}.png` }) : 0);

/* 1 · los cinco mapas, y vuelta atrás sin rastro */
const maps = (list) => (async () => {
  const p = await start();
  for (const m of list) {
    const r = await p.ev(`setMap(${m});wave=6;zs.length=0;P.x=0;P.z=0;P.y=groundAt(0,30,0);__run(20);for(let i=0;i<10;i++)addZombie(Math.sin(i)*4,groundAt(Math.sin(i)*4,P.y+2,Math.cos(i)*4),Math.cos(i)*4);__run(20);placeCamera();draw();inkScan();for(let i=0;i<25;i++)draw(); /* el arma recién creada pasa a tinta en el repaso de cada 90 fotogramas y se asienta en los primeros dibujados, con noche o sin ella */
     const now=performance.now(),clk=performance.now;rnd=Math.random;performance.now=()=>now;Math.random=()=>.5; /* lo que se anima con el reloj o al azar, quieto */
     __mode(0,1);draw();const K=['blending','blendSrc','blendDst','blendSrcAlpha','blendDstAlpha'],snap=()=>JSON.stringify(mistFx().map(q=>K.map(k=>q[k])));__px();const a=__px(),b0=snap();
     __mode(1,1);draw();const n=__px(),b1=snap(),ok=!!(NIGHT&&NIGHT.ok),inf=NIGHT&&NIGHT.info();
     KGFX.mistF=0;const f0=__px();KGFX.mistF=2;const f2=__px();KGFX.mistF=1;KGFX.mistG=0;const g0=__px();KGFX.mistG=1;
     __mode(0,1);draw();const c=__px();performance.now=clk;Math.random=rnd;let nd=0;for(let i=0;i<a.d.length;i+=4)if(Math.abs(a.d[i]-c.d[i])>8)nd++;return{nd,paper:a.lum,night:n.lum,ok,inf,gl:[a.gl,n.gl,c.gl],same:__diff(a.d,c.d),blend:b0===b1,dFog:__diff(f0.d,f2.d),dGlow:__diff(n.d,g0.d),lamps:lampList().length,err:window.__errs.n}`);
    /* la Fragua ya es oscura con el papel */
    check(`mapa ${m}: la noche se dibuja y es más oscura`, r.ok && r.night < r.paper * (m === 3 ? 0.95 : 0.8) && r.night > 0.03, `papel ${r.paper.toFixed(2)} · noche ${r.night.toFixed(2)}`);
    check(`mapa ${m}: niebla y brillo responden a sus deslizadores`, r.dFog > 12 && r.dGlow > 4, `${r.dFog} · ${r.dGlow}`);
    check(`mapa ${m}: sin errores de la tarjeta ni del juego`, r.gl.every((v) => v === 0) && r.err === 0, `${r.gl} · ${r.err}`);
    check(`mapa ${m}: al apagarla, imagen y materiales como antes`, r.blend && r.same <= 2, `diferencia máxima ${r.same} en ${r.nd} px · materiales ${r.blend}`);
    if (m !== 4) check(`mapa ${m}: hay faroles que alumbran`, r.lamps > 3, String(r.lamps));
    if (SHOTS) { await p.ev('__mode(1,1);placeCamera();draw();renderView()'); await shot(p, `mapa${m}`); }
  }
  await p.close();
})();

/* 2 · ojos de todos los monstruos: se pone la cámara delante de cada uno y se cuentan los píxeles rojos con y sin ojos */
const eyes = (part, of) => (async () => {
  const p = await start(), kinds = (await p.ev('return Object.keys(YK)')).concat('ZOMBI', 'MINI', 'ARANA').filter((_, i) => i % of === part);
  for (const k of kinds) {
    if (k === 'umite' || k === 'orohead') continue; /* manos del Umibōzu y cabezas de la hidra: son dianas; los ojos los lleva el jefe */
    await p.ev(`setMap('${k}'==='umibozu'?2:0);wave=6;zs.length=0;PERIL.length=0;rags.length=0;P.x=0;P.z=9;P.y=0;if('${k}'==='ZOMBI'||'${k}'==='MINI')addZombie(0,0,2,'${k}'==='MINI');else if('${k}'==='ARANA')spawnSpider();else spawnYokai('${k}',0,{quiet:1});placeCamera();draw()`);
    const mdl = await p.ev(`const M=EYM['${k}'];return !!(M&&M())`);
    if (mdl) await p.waitForFunction((q) => window.__e(`EYM['${q}']().ready`), k, { timeout: 30000 });
    const r = await p.ev(`const S=zs.find(q=>q.kind==='${k}')||zs[0],big=S.worm||S.hydra||S.kind==='umibozu';if(big)__run(S.kind==='umibozu'?160:20);else for(let i=0;i<12;i++){__calm();S.x=0;S.z=2;S.yaw=0;S.spawnT=0;step()}if(!big){S.x=0;S.z=2;S.yaw=0}S.hurtT=0;if(S.kind&&YK[S.kind].pose)YK[S.kind].pose(S);
     const W0=S.worm&&S.worm.segs[0],fy=W0?Math.atan2(W0.F[0],W0.F[2]):S.yaw||0,D0=big?16:7,o=W0?[W0.x,W0.y,W0.z]:[S.x,S.y+(S.kind==='umibozu'?7:.8),S.z];
     __mode(1,1);placeCamera();camera.position.set(o[0]+Math.sin(fy+.05)*D0,o[1]+(big?3:1.6),o[2]+Math.cos(fy+.05)*D0);camera.lookAt(o[0],o[1],o[2]);camera.updateMatrixWorld();draw();
     /* se mira a la cara: el ojo que más de frente está */
     const A=GLOW.mesh.geometry.attributes,n=GLOW.eyes;let j=-1,al=-1;for(let i=0;i<GLOW.n;i++)if(A.iC.array[i*4+3]>al&&A.iC.array[i*4+1]<.2){al=A.iC.array[i*4+3];j=i}
     if(j<0)return{n,al,on:0,off:0,err:window.__errs.n};const c=[0,1,2].map(i=>A.iP.array[j*4+i]),R=A.iP.array[j*4+3],d=Math.max(1.5,R*40),yaw=S.worm?Math.atan2(S.worm.segs[0].F[0],S.worm.segs[0].F[2]):S.yaw||0,h=S.hydra?Math.atan2(camera.position.x-c[0],camera.position.z-c[2]):yaw;
     camera.position.set(c[0]+Math.sin(h+.2)*d,c[1]+d*.35,c[2]+Math.cos(h+.2)*d);camera.lookAt(c[0],c[1],c[2]);camera.updateMatrixWorld();
     draw();const on=__px();KGFX.eyes=false;draw();const off=__px();KGFX.mist=false;KGFX.eyes=true;draw();const paper=__px();KGFX.eyes=false;draw();const paper0=__px();return{n,al,on:on.red,off:off.red,more:__more(on.d,off.d),p:__more(paper.d,paper0.d),err:window.__errs.n,row:mistOn()}`);
    check(`${k}: ojos rojos que se ven de noche`, r.n >= 1 && r.on > 25 && r.more > 25 && r.err === 0, `${r.n} ojos (${r.al}) · ${r.off} → ${r.on} px rojos · ${r.more} nuevos`);
    check(`${k}: y también con el estilo de papel`, r.p > 15, `${r.p} px nuevos`);
  }
  await p.close();
})();

/* 3 · horda lejana, muerte, calidades, tamaño de pantalla, fallo de la tarjeta, ajustes y Mesa AR */
const rest = (async () => {
  const p = await start();
  const h = await p.ev(`setMap(0);wave=6;zs.length=0;rags.length=0;P.x=0;P.z=0;P.y=0;__mode(1,1);__run(5);const L=[];for(let i=0;i<40;i++){const a=i*.157,q=mapPull(Math.sin(a)*13,Math.cos(a)*13,.6);addZombie(q[0],groundAt(q[0],3,q[1]),q[1]);const e=zs[zs.length-1];e.climbing=false;e.grounded=true;e.spawnT=e.stun=0;e.ks=null}
   placeCamera();draw();const n=CROWD&&CROWD.count||0,A=GLOW.mesh.geometry.attributes.iP.array;let bad=0,m=0;for(let i=0;i<GLOW.n;i++){const y=A[i*4+1],x=A[i*4],z=A[i*4+2];if(GLOW.mesh.geometry.attributes.iC.array[i*4+1]>.2)continue;m++;let best=9;for(const e of zs){const u=y-e.y;if(Math.hypot(x-e.x,z-e.z)<.75*e.s+.2)best=Math.min(best,Math.abs(u/e.s-1.5))}if(best>.55)bad++}return{n,m,bad}`);
  check('horda lejana: cada zombi con sus ojos a la altura de la cabeza', h.n > 0 && h.m > 4 && h.bad === 0, JSON.stringify(h));
  const d = await p.ev(`zs.length=0;rags.length=0;addZombie(0,0,3);const e=zs[0];e.zt='';e.yr=0;__run(5);killZombie(e,{vel:[0,3,2],p:[0,1,3]},{});const a=[];for(let i=0;i<60;i++){__calm();step();if(i%6===0){placeCamera();camera.position.set(0,2,9);camera.lookAt(0,1,3);camera.updateMatrixWorld();draw();let m=0;const C=GLOW.mesh.geometry.attributes.iC.array;for(let q=0;q<GLOW.n;q++)if(C[q*4+1]<.2)m=Math.max(m,C[q*4+3]);a.push(+m.toFixed(2))}}return{a,z:zs.length,r:rags.length}`).catch((x) => ({ a: [], e: String(x) }));
  check('al morir, los ojos se apagan', d.a.length > 5 && d.a[d.a.length - 1] === 0, JSON.stringify(d));
  for (const q of [0, 1, 2]) { const r = await p.ev(`KGFX.qual=quality=${q};applyQuality();zs.length=0;addZombie(1,0,3);__mode(1,1);placeCamera();draw();const a=__px();return{ok:NIGHT.ok,i:NIGHT.info(),lum:a.lum,gl:a.gl}`); check(`calidad ${q}: funciona`, r.ok && r.i.level === q && r.gl === 0 && r.lum > 0.02, JSON.stringify(r)); }
  await p.setViewportSize({ width: 412, height: 780 });
  const v = await p.ev(`KGFX.qual=quality=1;applyQuality();resize();placeCamera();draw();const a=__px(),i=NIGHT.info();return{i,w:renderer.getContext().drawingBufferWidth,h:renderer.getContext().drawingBufferHeight,gl:a.gl}`);
  check('al girar o cambiar la pantalla, se adapta', v.i.w === v.w && v.i.h === v.h && v.gl === 0, JSON.stringify(v));
  const ui = await p.ev(`openSettings('gfx');const b=k=>document.querySelector('#keys [data-st="fx"][data-v="'+k+'"]'),s=document.querySelector('#fxn_mistF');b('mist').click();const a=KGFX.mist,sv=JSON.parse(localStorage.getItem('stickronin_fx')).mist;b('mist').click();b('eyes').click();const e=KGFX.eyes;b('eyes').click();const t=document.querySelector('#fxn_mistF');t.value='1.5';t.dispatchEvent(new Event('input',{bubbles:true}));const f=KGFX.mistF,tx=document.querySelector('#fxnv_mistF').textContent;KGFX.mistF=1;return{a,sv,e,m:KGFX.mist,f,tx}`);
  check('los interruptores y deslizadores de Ajustes funcionan y se guardan', ui.a === false && ui.sv === false && ui.e === false && ui.m === true && ui.f === 1.5 && ui.tx === '150 %', JSON.stringify(ui));
  const f = await p.ev(`document.querySelector('#keys').style.display='none';__mode(1,1);draw();const er=console.error,wa=console.warn,sr=renderer.setRenderTarget;let n=0,th=0;console.error=console.warn=()=>0;
     renderer.setRenderTarget=function(...a){if(n++===2)throw Error('prueba');return sr.apply(this,a)};try{renderView()}catch(_){th=1}renderer.setRenderTarget=sr;console.error=er;console.warn=wa;const ok=NIGHT.ok;draw();const a=__px();__mode(0,1);draw();const b=__px();return{th,n,ok,on:mistOn(),lum:a.lum,pap:b.lum,gl:a.gl}`);
  check('si la noche falla, el juego sigue con su estilo de siempre', f.th === 0 && f.ok === false && Math.abs(f.lum - f.pap) < 0.02 && f.gl === 0, JSON.stringify(f));
  const x = await p.ev(`NIGHT=null;__mode(1,1);const a=mistOn();const o=XRS.on;let b;try{Object.defineProperty(XRS,'on',{value:true,configurable:true,writable:true});b=mistOn()&&!NIGHT}finally{Object.defineProperty(XRS,'on',{value:o,configurable:true,writable:true})}return{a,b}`);
  /* 27 dic 2026, Daniel: también en las gafas. Allí va dentro de los materiales, sin esta pasada (se mira en verify-xr-efectos.mjs) */
  check('en la Mesa AR también, y sin la pasada de pantalla', x.a === true && x.b === true, JSON.stringify(x));
  await p.close();
})();

/* 4 · la niebla se queda en el terreno: al subir a un tejado o a una copa no sube contigo; en las terrazas sí la hay */
const high = (async () => {
  const p = await start({ viewport: { width: 320, height: 220 } });
  for (const m of [0, 2, 3, 4]) {
    const r = await p.ev(`setMap(${m});wave=6;zs.length=0;__mode(1,1);const big=b=>b!==GROUND&&!b.edge&&(b.x1-b.x0)*(b.z1-b.z0)>5,C=b=>[(b.x0+b.x1)/2,b.y1,(b.z0+b.z1)/2],free=q=>Math.abs(groundAt(q[0],q[1]+.3,q[2])-q[1])<.05&&mapIn(q[0],q[2],1);
     const roofs=(BOXES.filter(b=>big(b)&&(MAP===0?!b.ter&&b.y1-tH((b.x0+b.x1)/2,(b.z0+b.z1)/2)>2:b.roof&&!b.walk&&b.y1>2.6)).map(C)).filter(free),
      floor=(MAP===0?TOWN.T.filter(b=>!b.cave):MAP>1?BOXES.filter(b=>big(b)&&b.walk&&b.y1>1):[]).map(C).filter(free);
     let gap=99,off=0;for(const q of roofs)gap=Math.min(gap,q[1]-mistBase(...q));for(const q of floor)off=Math.max(off,Math.abs(q[1]-mistBase(...q)));
     /* y de verdad, dibujando: de la calle a lo alto */
     const q=roofs.sort((a,b)=>b[1]-a[1])[0];MSB=null;const go=(y,n)=>{P.x=q[0];P.y=y;P.z=q[2];for(let i=0;i<n;i++){placeCamera();if(!i)draw();nightView()}return NIGHT.base};const lo=mistBase(...q),a=go(lo,2),b=go(q[1],90);return{n:roofs.length,f:floor.length,gap,off,lo,a,b,y:q[1],err:window.__errs.n}`);
    check(`mapa ${m}: en lo alto la niebla se queda abajo`, r.n >= 2 && r.gap > 1 && Math.abs(r.b - r.lo) < 0.05 && r.y - r.b > 1.5 && r.err === 0, `${r.n} sitios altos, el que menos ${r.gap.toFixed(1)} m por encima · a ${r.y.toFixed(1)} m, niebla a ${r.b.toFixed(1)}`);
    check(`mapa ${m}: en terrazas y cubiertas sigue habiendo niebla`, r.f >= 2 && r.off < 0.06, `${r.f} sitios · desvío ${r.off.toFixed(2)}`);
  }
  await p.close();
});
/* 5 · Islas de los cerezos (mapa 1): siempre de día, aunque la noche esté encendida (Daniel aprobó el plano así, 27 dic 2026) */
const day = (async () => {
  const p = await start({ viewport: { width: 320, height: 220 } });
  await p.waitForFunction(() => { window.__e('MAP!==1&&setMap(1)'); return window.__e('CER.ready'); }, null, { timeout: 30000 });
  const r = await p.ev(`wave=6;zs.length=0;__run(5);const now=performance.now(),clk=performance.now,rnd=Math.random;performance.now=()=>now;Math.random=()=>.5;__mode(0,1);placeCamera();draw();__px();const a=__px();__mode(1,1);draw();const b=__px(),on=mistOn();performance.now=clk;Math.random=rnd;setMap(0);__mode(1,1);const city=mistOn();return{on,city,a:a.lum,b:b.lum,gl:b.gl,err:window.__errs.n}`);
  check('mapa 1 (islas): siempre de día, y la noche vuelve al salir', r.on === false && r.city === true && Math.abs(r.a - r.b) < 0.02 && r.a > 0.3 && r.gl === 0 && r.err === 0, JSON.stringify(r));
  await p.close();
});

await Promise.all([maps([0, 2]), maps([3, 4]), day(), eyes(0, 3), eyes(1, 3), eyes(2, 3), rest, high()]);
check('sin errores en la página', O.errs.length === 0, O.errs.slice(0, 3).join(' | '));
await O.close();
end();
