/* Sombras una imagen sí y otra no (27 dic 2026): se rehacen la mitad de veces, nunca faltan ni salen viejas al saltar de sitio,
   cambiar de calidad o de mapa, y corriendo se ven como si se rehicieran siempre. node tests/e2e/verify-sombras.mjs (SHOTS=carpeta guarda capturas) */
import { open, checker } from './editor-page.mjs';

const { ok, end } = checker(), check = (m, c, x) => ok(c, m, x), O = await open(), SHOTS = process.env.SHOTS;
const PRE = `window.requestAnimationFrame=()=>0;startGame();kgHide();state='play';zmBoot();zmpBoot();KGFX.mist=KGFX.eyes=false;
window.__calm=()=>{waveQueue=1;waveBreak=0;waveSpawnT=yokaiT=spiderT=raidT=1e9;state='play';P.hp=P.hpMax;P.inv=9;P.dead=false;LOOT.length=0;hitstop=0;slowT=0};
window.__q=q=>{KGFX.qual=q;quality=q;applyQuality()};
/* cuántas veces se rehacen de verdad las sombras: three coloca la luz una vez por pasada */
window.__N=0;{const u=sun.shadow.updateMatrices;sun.shadow.updateMatrices=function(...a){__N++;return u.apply(this,a)}}
window.__count=f=>{const n=__N;f();return __N-n};
window.__px=()=>{const g=renderer.getContext(),w=g.drawingBufferWidth,h=g.drawingBufferHeight,d=new Uint8Array(w*h*4);renderView();g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,d);return d};
window.__far=(a,b,k)=>{let n=0;for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>k)n++;return n/(a.length/4)}`;
const run = async (maps) => {
  const p = await O.page('index.html', { viewport: { width: 640, height: 400 } });
  await p.ev(PRE);
  await p.waitForFunction(() => window.__e('ZM.ready&&ZMP.ready&&TOWN.ready'), null, { timeout: 60000 });
  for (const m of maps) {
    await p.ev(`__q(1);setMap(${m});draw()`);
    if (m === 1) await p.waitForFunction(() => window.__e('CER.ready'), null, { timeout: 30000 });
    await p.waitForTimeout(1500);
    const r = await p.ev(`wave=6;zs.length=0;const S0=MAP===1?CER.L.start:[0,groundAt(0,30,0),0];P.x=S0[0];P.y=S0[1];P.z=S0[2];for(let i=0;i<30;i++){__calm();step()}placeCamera();draw();inkScan();for(let i=0;i<4;i++)renderView();
      const R={still:__count(()=>{for(let i=0;i<20;i++)renderView()})};
      /* saltos: la primera imagen ya lleva las sombras de donde estás. Se prueba tras una imagen con sombras nuevas, cuando tocaría saltársela */
      const fresh=()=>{for(let i=0;i<4&&!__count(renderView);i++);},x0=camTX;
      fresh();camTX=x0+6;placeCamera();R.jump=__count(renderView);camTX=x0;placeCamera();
      fresh();__q(2);R.q2=__count(renderView);R.map2=!!sun.shadow.map;fresh();__q(0);R.q0=__count(renderView);__q(1);R.q1=__count(renderView);R.map1=!!sun.shadow.map;
      fresh();setMap(${m}===0?2:0);R.other=__count(renderView);setMap(${m});placeCamera();draw();fresh();
      /* corriendo a 8 m/s a 30 imágenes por segundo: cada imagen que se salta frente a la misma rehecha */
      const now=performance.now(),clk=performance.now,rnd=Math.random;performance.now=()=>now;Math.random=()=>.5;let worst=0,skipped=0,base=0;
      for(let i=0;i<24;i++){camTX+=8/30;placeCamera();draw();const n=__N,a=__px(),sk=__N===n;renderer.shadowMap.needsUpdate=true;const b=__px();if(sk){skipped++;worst=Math.max(worst,__far(a,b,40))}
        if(i===8){sun.castShadow=false;const c=__px();sun.castShadow=true;base=__far(b,c,40);renderer.shadowMap.needsUpdate=true}}
      performance.now=clk;Math.random=rnd;return{...R,worst,skipped,base,gl:renderer.getContext().getError(),err:window.__errs.n}`);
    check(`mapa ${m}: se rehacen una imagen sí y otra no`, r.still === 10, `${r.still} de 20`);
    check(`mapa ${m}: al saltar de sitio, al momento`, r.jump === 1, String(r.jump));
    check(`mapa ${m}: al cambiar de calidad, al momento; en la baja, ninguna`, r.q2 === 1 && r.q1 === 1 && r.map2 && r.map1 && r.q0 === 0, JSON.stringify([r.q2, r.q0, r.q1, r.map2, r.map1]));
    check(`mapa ${m}: al cambiar de mapa, al momento`, r.other === 1, String(r.other));
    check(`mapa ${m}: corriendo se ven igual que rehechas siempre`, r.skipped >= 8 && r.worst < 0.01 && r.base > r.worst * 3, `cambia como mucho el ${(r.worst * 100).toFixed(2)} % de la imagen en ${r.skipped} saltadas · sin sombras cambiaría el ${(r.base * 100).toFixed(1)} %`);
    console.log(`   mapa ${m}: cambia como mucho el ${(r.worst * 100).toFixed(2)} % en ${r.skipped} imágenes saltadas; quitar las sombras cambiaría el ${(r.base * 100).toFixed(1)} %`);
    check(`mapa ${m}: sin errores`, r.gl === 0 && r.err === 0, `${r.gl} · ${r.err}`);
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/sombras${m}.png` });
  }
  await p.close();
};
/* 31 dic 2026: el rōnin hace sombra de cuerpo entero (antes solo la hacían el arma, la bufanda y el sombrero, y quedaba una mancha suelta), y de noche se ve la tinta */
const cuerpo = async () => {
  const p = await O.page('index.html', { viewport: { width: 640, height: 400 } }); await p.ev(PRE);
  await p.waitForFunction(() => window.__e('ZM.ready&&ZMP.ready&&TOWN.ready'), null, { timeout: 60000 });
  const r = await p.ev(`__q(1);setMap(0);mapStart();zs.length=0;for(let i=0;i<60;i++){__calm();zs.length=0;step()}placeCamera();draw();inkScan();const now=performance.now(),clk=performance.now;performance.now=()=>now;
    const pic=()=>{renderer.shadowMap.needsUpdate=true;__px();renderer.shadowMap.needsUpdate=true;return __px()},M=ZMP.mesh,hide=[ribM,window.KASA&&KASA.mesh].filter(Boolean),cs=hide.map(m=>m.castShadow);
    /* con el arma, la bufanda y el sombrero sin sombra, lo que cambia es solo la del cuerpo; tiene que tocar los pies */
    hide.forEach(m=>{m.castShadow=false});const a=pic();M.castShadow=false;const b=pic();M.castShadow=true;hide.forEach((m,i)=>{m.castShadow=cs[i]});
    const g=renderer.getContext(),W=g.drawingBufferWidth,H=g.drawingBufferHeight,v=new THREE.Vector3(P.x,P.y,P.z).project(camera),fx=(v.x+1)/2*W,fy=(v.y+1)/2*H;let n=0,near=1e9;for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>24){n++;near=Math.min(near,Math.hypot(i/4%W-fx,(i/4/W|0)-fy))}
    /* baja: sin sombras del sol, la redonda */
    __q(0);draw();const low=DSK.n;__q(1);draw();const mid=DSK.n;
    /* tinta de noche: cambia la imagen, y con el estilo apagado no queda nada de ella */
    KGFX.mist=true;const I={...SRMIST.INK_NIGHT},pn=()=>{NIGHT&&(NIGHT.time=5);return __px()};__px();const c=pn();for(const k in I)SRMIST.INK_NIGHT[k]=0;const d=pn();Object.assign(SRMIST.INK_NIGHT,I);const ink=__far(c,d,18);
    let la=0,lb=0;for(let i=0;i<c.length;i+=4){la+=c[i]+c[i+1]+c[i+2];lb+=d[i]+d[i+1]+d[i+2]}performance.now=clk;return{n,near,low,mid,ink,dark:la/lb,ok:NIGHT.ok,err:window.__errs.n,gl:g.getError()}`);
  check('el cuerpo del rōnin hace sombra, pegada a los pies', r.n > 60 && r.near < 14, JSON.stringify(r));
  check('en calidad baja lleva la sombra redonda, y en la media no se duplica', r.low === 1 && r.mid === 0, JSON.stringify([r.low, r.mid]));
  check('de noche se ve la tinta sin oscurecer la imagen', r.ok && r.ink > 0.08 && r.dark > 0.75 && r.dark < 1.02 && r.gl === 0 && r.err === 0, JSON.stringify(r));
  console.log(`   sombra del cuerpo: ${r.n} px, a ${r.near.toFixed(0)} px de los pies · la tinta cambia el ${(r.ink * 100).toFixed(0)} % de la imagen y deja el ${(r.dark * 100).toFixed(0)} % de la luz`);
  await p.close();
};
await Promise.all([run([0, 3]), run([2, 4]), run([1]), cuerpo()]);
check('sin errores en la página', O.errs.length === 0, O.errs.slice(0, 3).join(' | '));
await O.close();
end();
