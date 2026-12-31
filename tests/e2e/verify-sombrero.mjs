/* Sombrero de paja, aguada y línea a pincel del rōnin en el juego de verdad. Uso: node tests/e2e/verify-sombrero.mjs */
import { open } from './editor-page.mjs';
const O = await open(), p = await O.page('index.html', { viewport: { width: 700, height: 700 } }), bad = []; const ok = (c, t) => { console.log((c ? '✓ ' : '✗ ') + t); if (!c) bad.push(t); };
await p.ev('window.requestAnimationFrame=()=>0;window.__ge=[];const ce=console.error;console.error=function(...a){__ge.push(String(a[0]).slice(0,200));ce.apply(console,a)};startGame()'); await p.waitForTimeout(3500);
await p.ev(`kgHide();quality=2;resetGame();state='play';RUN.wpn=[genWeapon('katana',0),genWeapon('yumi',0)];wIdx=0;waveBreak=0;waveSpawnT=yokaiT=spiderT=raidT=1e9;window.__st=n=>{for(let i=0;i<n;i++){waveQueue=1;zs.length=0;step();draw()}};__st(30)`);
let r = await p.ev(`const M=KASA.mesh.instanceMatrix.array,h=toW(P,P.ryaw,P.Jdraw[0]),A=SRKASA.HAT.at,q=[0,1,2].map(k=>M[k]*A[0]+M[4+k]*A[1]+M[8+k]*A[2]+M[12+k]);return [KASA.n,KASA.mesh.visible,KASA.outline.visible,Math.hypot(q[0]-h[0],q[1]-h[1],q[2]-h[2])]`);
ok(r[0] === 1 && r[1] && r[2], 'el rōnin lleva el sombrero, con su contorno'); ok(r[3] < 0.16, `está en la cabeza (a ${(r[3] * 100).toFixed(1)} cm del centro)`);
/* corriendo, atacando y saltando sigue a la cabeza */
/* distancia del sombrero al cuello (matriz del hueso 4): tiene que ser siempre la misma, dando volteretas o no */
r = await p.ev(`let lo=9,hi=0;const T=(M,o,q)=>[0,1,2].map(k=>M[o+k]*q[0]+M[o+4+k]*q[1]+M[o+8+k]*q[2]+M[o+12+k]);for(const a of ['atk','jump','atk','dash','atk']){press(a);for(let i=0;i<22;i++){__st(1);if(!KASA.n)continue;const h=T(KASA.mesh.instanceMatrix.array,0,SRKASA.HAT.at),n=T(ZMP.data,(ZMP.n-1)*ZMP.TW*4+64,[.002,.87,0]),d=Math.hypot(h[0]-n[0],h[1]-n[1],h[2]-n[2]);lo=Math.min(lo,d);hi=Math.max(hi,d)}}return [lo,hi]`);
ok(r[0] > 0.08 && r[1] < 0.24, `atacando, saltando y con el dash no se separa del cuello (${(r[0] * 100).toFixed(1)}-${(r[1] * 100).toFixed(1)} cm)`);
/* en todos los ataques, el brazo empuja la paja en vez de salir por ella, y la bufanda no cruza el ala */
r = await p.ev(`let poke=0,need=0,cloth=0,n=0;const S=SRKASA;for(const w of ['katana','odachi','maza','naginata','yumi','kama']){RUN.wpn=[genWeapon(w,0),genWeapon('nito')];wIdx=0;refreshSM();P.atk=null;__st(20);for(const a of ['atk','atk','atk','jump','atk','dash']){press(a);for(let i=0;i<16;i++){__st(1);if(!KASA.n)continue;n++;const Y=KASA.yield,o=(ZMP.n-1)*ZMP.TW*4;
 for(let h=0;h<2;h++)for(let t=0;t<=4;t++){const k=h*8,q=[0,1,2,3].map(j=>Y[k+j]+(Y[k+4+j]-Y[k+j])*t/4),u=Math.hypot(q[0],q[2])/S.HAT.r;if(u>1)continue;const y=S.prof(u);if(q[1]-y>.1||q[1]+.03<y)continue;need++;if(q[1]+.03>y+S.lift(q[0],q[2],Y)+.002)poke++}
 for(let v=0;v<RIB.n*3;v++){const q=S.local(ZMP.data,o,[ribP[v*3],ribP[v*3+1],ribP[v*3+2]]),u=Math.hypot(q[0],q[2])/S.HAT.r;if(u<.97&&q[1]>S.prof(u)+.004)cloth++}}}}return [poke,need,cloth/n,n]`);
ok(r[0] === 0 && r[1] > 0, `los brazos no salen por la paja (${r[0]} de ${r[1]} cruces)`); ok(r[2] < 0.3, `la bufanda no cruza el ala (${r[2].toFixed(2)} puntos por imagen, ${r[3]} imágenes)`);
r = await p.ev(`KGFX.hat=false;draw();const a=KASA.n;KGFX.hat=true;draw();const b=KASA.n;return [a,b]`); ok(r[0] === 0 && r[1] === 1, 'el interruptor de Ajustes lo quita y lo pone');
r = await p.ev(`__st(60);const o=[];for(const h of ['oni','kitsune','ryu','tengu','shinobi']){const was=KS.on,H=KS.hg;KS.on=true;KS.hg={[h]:1};draw();o.push(KASA.n);KS.hg=H;KS.on=was}return o`); ok(r.join() === '0,0,0,0,1', `con cuernos, orejas o máscara no se pone (${r})`);
/* la tinta: manchas que no son planas y línea que engorda y adelgaza */
r = await p.ev(`const n=INKS.u.noise.value.image.data;let lo=255,hi=0;for(let i=0;i<n.length;i+=4){lo=Math.min(lo,n[i]);hi=Math.max(hi,n[i])}return [lo,hi,INKS.u.q.value,INKS.u.wet.value.x,INKS.u.line.value.z]`); ok(r[1] - r[0] > 120 && r[2] === 2 && r[3] > 0 && r[4] > 0, 'la aguada y el pincel están encendidos');
r = await p.ev(`const o=[];for(const q of [0,1,2]){quality=q;draw();o.push(INKS.u.q.value)}quality=2;draw();return o`); ok(r.join() === '0,1,2', 'la calidad baja no lee la textura de tinta');
await p.ev('for(let i=0;i<3;i++){draw();renderView()}'); r = await p.ev('return __ge'); ok(!r.length, 'todos los materiales compilan' + (r.length ? ': ' + r[0] : ''));
r = await p.ev(`KASA.begin();const D=new Float32Array(ZMP.TW*4);KASA.put(D,0);return KASA.n`); ok(r === 0, 'sin cabeza no hay sombrero');
await p.ev(`P.hp=.1;hurtPlayer(999,{x:P.x+1,z:P.z});for(let i=0;i<40;i++){waveQueue=1;step();draw()}`); r = await p.ev('return [P.dead,KASA.n]'); ok(r[0] && r[1] === 1, `al caer lo sigue llevando (${r})`);
ok(!O.errs.length, 'sin errores de página' + (O.errs[0] ? ': ' + O.errs[0] : '')); await O.close(); console.log(bad.length ? `${bad.length} fallos` : 'TODO BIEN'); process.exit(bad.length ? 1 : 0);
