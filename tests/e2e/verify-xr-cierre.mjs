/* Mesa AR: pedir salir o escanear DENTRO de un fotograma no la congela, y un mando que no vibra no da error (Sentry, 1 ene 2027).
   El navegador del Quest da por cerrado el fotograma en cuanto se le pide una de las dos cosas; three lee frame.detectedPlanes al acabarlo, salta InvalidStateError y el bucle se corta.
   Aquí se imita ese cierre. Necesita `iwer` y `@iwer/sem` (IWER_DIR). node tests/e2e/verify-xr-cierre.mjs */
import { openAR } from './xr-page.mjs';

let bad = 0;
const ok = (c, m, x) => { if (!c) bad++; console.log((c ? '✓ ' : '✗ ') + m + (c ? '' : ' ' + JSON.stringify(x))); };
const { p, ev, frames, errs, close } = await openAR({ init: `
  window.__q={in:false,shut:false,inside:0,scan:0,force:false};window.__rej=[];
  addEventListener('unhandledrejection',e=>window.__rej.push(String(e.reason)));
  {const Q=window.__q,F=XRFrame.prototype,D=Object.getOwnPropertyDescriptor(F,'detectedPlanes'),S=XRSession.prototype,raf=S.requestAnimationFrame,end=S.end;
  const shut=()=>{if(Q.in){Q.shut=true;Q.inside++}};
  Object.defineProperty(F,'detectedPlanes',{configurable:true,get(){if(Q.shut)throw new DOMException('XRFrame access outside the callback that produced it is invalid.','InvalidStateError');return D.get.call(this)}});
  S.requestAnimationFrame=function(cb){return raf.call(this,(t,f)=>{Q.in=true;Q.shut=false;try{cb(t,f)}finally{Q.in=false}})};
  S.end=function(){shut();return end.call(this)};
  S.initiateRoomCapture=function(){shut();Q.scan++;return Promise.resolve()}}` });
const live = async (n = 12) => { const f = await p.evaluate(() => XRS.frames); await p.waitForFunction((t) => XRS.frames >= t, f + n, { timeout: 8000 }).catch(() => {}); return (await p.evaluate(() => XRS.frames)) - f >= n; };
try {
  /* un botón del menú se pulsa dentro del fotograma (mando, láser): __do se ejecuta ahí */
  await ev(`const d0=draw;draw=()=>{d0();const f=window.__do;if(f){window.__do=null;f()}}`);

  await p.evaluate(() => { for (const s of renderer0().inputSources) Object.defineProperty(s.gamepad, 'hapticActuators', { configurable: true, get: () => [{ pulse: () => Promise.reject() }] }); function renderer0() { return window.__e('renderer.xr.getSession()'); } XRS.pulse(20, 0.5); });
  await frames(3);
  ok(!(await p.evaluate(() => window.__rej.length)), 'un mando que no puede vibrar no deja un error suelto', await p.evaluate(() => window.__rej));

  await p.evaluate(() => { window.__q.inside = 0; window.__do = () => { window.__q.did = XRS.rescan(); }; });
  const a = await live();
  let q = await p.evaluate(() => window.__q);
  ok(q.did && q.scan === 1, 'volver a escanear la sala lanza el escaneo una vez', q);
  ok(a, 'al escanear, la Mesa AR sigue en marcha');
  ok(!q.inside, 'el escaneo se pide fuera del fotograma', q);
  ok(!errs.length, 'sin errores al escanear', errs);

  /* red de seguridad: aunque el navegador cierre el fotograma por su cuenta, el bucle no se corta */
  errs.length = 0;
  await p.evaluate(() => { window.__do = () => { window.__q.shut = true; }; });
  ok(await live(), 'un fotograma cerrado por el navegador no corta el bucle');
  ok(!errs.length, 'ni da error', errs);

  errs.length = 0;
  await p.evaluate(() => { window.__q.inside = 0; window.__do = () => XRS.exit(); });
  await p.waitForFunction(() => !XRS.on, null, { timeout: 8000 }).catch(() => {});
  const fr = await ev(`return ARS.fr`); await p.waitForTimeout(600);
  q = await p.evaluate(() => window.__q);
  ok(!(await p.evaluate(() => XRS.on)) && (await ev(`return ARS.fr`)) > fr + 3, 'al salir, el juego sigue en la pantalla');
  ok(!q.inside && !errs.length, 'se sale fuera del fotograma y sin errores', { q, errs });

  /* entrar y que el navegador no llegue a arrancar la sesión: se avisa y se puede seguir jugando */
  const r = await ev(`const s0=renderer.xr.setSession;renderer.xr.setSession=()=>Promise.reject(new Error('no arranca'));return XRS.enter().then(v=>v,e=>'rechazada: '+e.message).then(v=>{renderer.xr.setSession=s0;return{v,on:XRS.on,err:XRS.err,xr:renderer.xr.enabled}})`);
  ok(r.v === false && !r.on && /no arranca/.test(r.err), 'si la sesión no arranca, se dice y no queda a medias', r);
  const g = await ev(`return XRS.enter()`); await p.waitForTimeout(500);
  ok(g === true && (await p.evaluate(() => XRS.on)), 'y se puede volver a entrar', g);
  ok(!(await p.evaluate(() => window.__rej.length)) && !(await ev(`return ERRS.n`)), 'ninguna promesa sin atender y 0 errores del juego', { rej: await p.evaluate(() => window.__rej), e: await ev(`return ERRS.last`) });
} finally { await close(); }
console.log(bad ? `\n${bad} FALLO(S)` : '\nTODO BIEN'); process.exit(bad ? 1 : 0);
