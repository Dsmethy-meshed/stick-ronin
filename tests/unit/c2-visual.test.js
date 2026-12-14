import { describe, it, expect } from 'vitest';
import fs from 'node:fs';

/* Lectura rápida de las cartas (2.ª Campaña, c2-4): se prueban las funciones tal como están en index.html */
const html = fs.readFileSync('index.html', 'utf8').replace(/\r/g, '');
const cut = (from, to) => {
  const i = html.indexOf(from), j = html.indexOf(to, i);
  if (i < 0 || j < 0) throw new Error('no está en index.html: ' + from);
  return html.slice(i, j);
};
const src = cut('const CDV=', '/* daño de un golpe normal');
const FUS = { plasma: { a: 'raijin', b: 'kagu' }, niebla: { a: 'kagu', b: 'yuki' } };
const load = (RUN) => new Function('RUN', 'KG', 'FUS', 'fusPlan', src + ';return{CDV,cdHits,cdFusGap,cdCount,cdStep,cdAfter}')(
  RUN, { kiw: 0.15 }, FUS, () => ({ keep: 'kiri', free: 'tame' }));
const C = load({ kg: {} });

describe('golpes para matar', () => {
  it('redondea hacia arriba y nunca baja de uno', () => {
    expect([C.cdHits(6, 2), C.cdHits(6, 2.9), C.cdHits(6, 3), C.cdHits(6.01, 3), C.cdHits(1, 50)]).toEqual([3, 3, 2, 3, 1]);
  });
  it('no cuenta un golpe de más por el redondeo de los decimales', () => {
    expect(C.cdHits(0.1 * 3, 0.1)).toBe(3);
  });
  it('sin daño no mata nunca', () => expect(C.cdHits(6, 0)).toBe(Infinity));
  it('el daño de los disparos es el que dispara el botón de ataque', () => {
    const tap = cut("if(W.tap==='bullet'){", "case'bigshot'");
    const d = (re) => +tap.match(re)[1];
    expect(C.CDV.shot).toEqual({
      tanegashima: d(/shot\('bullet',d,\{[^}]*?dmg:([\d.]+)/),
      yumi: d(/pierce:1,dmg:([\d.]+)/),
      ofuda: d(/shot\('ofuda',[^{]*\{[^}]*?dmg:([\d.]+)/),
      shuriken: d(/life:\.55\*rg,dmg:([\d.]+)/),
    });
  });
});

describe('a un paso de una fusión o una legendaria', () => {
  const step = (s0, s1, o = {}) => C.cdStep(s0, s1, o.p0 || {}, o.p1 || {}, FUS, o.got || {}, 2, o.sp || {});
  const R = (lv) => ({ ka: 'raijin', lv }), K = (lv) => ({ ka: 'kagu', lv });
  it('niveles que faltan para la fusión', () => {
    expect(C.cdFusGap({ kiri: R(2), tame: K(2) }, 'raijin', 'kagu', 2)).toBe(0);
    expect(C.cdFusGap({ kiri: R(2), tame: K(1) }, 'raijin', 'kagu', 2)).toBe(1);
    expect(C.cdFusGap({ kiri: R(4) }, 'raijin', 'kagu', 2)).toBe(2);
  });
  it('una ranura ya fusionada no cuenta para otra fusión', () => {
    expect(C.cdFusGap({ kiri: { ka: 'raijin', kb: 'fujin', fus: 'arashi', lv: 4 }, tame: K(2) }, 'raijin', 'kagu', 2)).toBe(2);
  });
  it('avisa cuando la carta completa los dos niveles, y solo entonces', () => {
    expect(step({ kiri: R(2), tame: K(1) }, { kiri: R(2), tame: K(2) })).toEqual({ fus: 'plasma' });
    expect(step({ kiri: R(1), tame: K(1) }, { kiri: R(1), tame: K(2) })).toBe(null);
    expect(step({ kiri: R(2), tame: K(2) }, { kiri: R(2), tame: K(3) })).toBe(null);
  });
  it('no avisa de una fusión que ya tienes', () => {
    expect(step({ kiri: R(2), tame: K(1) }, { kiri: R(2), tame: K(2) }, { got: { plasma: 1 } })).toBe(null);
  });
  it('avisa con la tercera bendición del mismo dios (las pasivas y las fusionadas cuentan)', () => {
    const a = { kiri: R(1), tame: { ka: 'kagu', kb: 'raijin', fus: 'plasma', lv: 2 } };
    expect(step(a, { ...a, waza: R(1) })).toEqual({ sp: 'raijin' });
    expect(step(a, a, { p1: { raijin: { ka: 'raijin', lv: 1 } } })).toEqual({ sp: 'raijin' });
    expect(step(a, { ...a, waza: R(1) }, { sp: { raijin: 1 } })).toBe(null);
  });
});

describe('probar una carta no cambia la partida', () => {
  const mk = () => ({ kg: { slots: { kiri: { ka: 'raijin', lv: 2 }, tame: { ka: 'kagu', lv: 2 } }, pas: {}, ofr: {}, fus: {} } });
  it.each([
    ['ranura', { t: 'slot', ka: 'yuki', s: 'waza' }, (n) => n.slots.waza.ka === 'yuki'],
    ['mejora', { t: 'omiki', ref: { s: 'kiri' } }, (n) => n.slots.kiri.lv === 3],
    ['ofrenda', { t: 'ofr', id: 'dmg' }, (n) => n.ofr.dmg === 1],
    ['pasiva', { t: 'pas', ka: 'kagu' }, (n) => !!n.pas.kagu],
    ['fusión', { t: 'fus', id: 'plasma' }, (n) => n.slots.kiri.fus === 'plasma' && !n.slots.tame && n.fus.plasma === 1],
  ])('%s', (_, card, ok) => {
    const run = mk(), before = JSON.stringify(run), n = load(run).cdAfter(card);
    expect(ok(n)).toBe(true);
    expect(JSON.stringify(run)).toBe(before);
  });
});
