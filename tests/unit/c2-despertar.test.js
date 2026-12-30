import { describe, it, expect } from 'vitest';
import fs from 'node:fs';

/* Despertar de armas (2.ª Campaña, c2-5): se prueban las funciones tal como están en index.html */
const html = fs.readFileSync('index.html', 'utf8').replace(/\r/g, '');
const cut = (from, to) => {
  const i = html.indexOf(from), j = html.indexOf(to, i);
  if (i < 0 || j < 0) throw new Error('no está en index.html: ' + from);
  return html.slice(i, j);
};
const src = cut('const SHIN=', 'function shinScreen');
const load = (RUN, wIdx = 0) => new Function('RUN', 'wIdx', src + ';return{SHIN,shinCan,shinOn}')(RUN, wIdx);
const kat = (o = {}) => ({ uid: 7, type: 'katana', rar: 3, ...o });

describe('despertar: condición', () => {
  it('hay un despertar por cada arma de WT, con nombre y texto', () => {
    const { SHIN } = load({});
    const WT = ['katana', 'maza', 'nito', 'odachi', 'naginata', 'tekko', 'kusarigama', 'ofuda', 'kama', 'tanegashima', 'yumi', 'shuriken', 'ryusui', 'kudaki'];
    expect(Object.keys(SHIN.w).sort()).toEqual(WT.sort());
    for (const t of WT) { const w = SHIN.w[t]; expect(w.n.length).toBeGreaterThan(3); expect(['hit', 'spec']).toContain(w.on); expect(w.d.length).toBeLessThan(80); }
  });
  it('Legendaria + 2 martillos de esa arma', () => {
    const { shinCan } = load({ wpn: [kat()], sty: {}, kg: { ham: [{ w: 'katana' }, { w: 'katana' }], slots: {}, shin: {} } });
    expect(shinCan(kat())).toBe(true);
  });
  it('un martillo, o martillos de otra arma, no bastan', () => {
    const { shinCan } = load({ sty: {}, kg: { ham: [{ w: 'katana' }, { w: 'maza' }], slots: {}, shin: {} } });
    expect(shinCan(kat())).toBe(false);
  });
  it('Legendaria con estilo Ryū y una fusión en una ranura', () => {
    const R = { sty: { katana: 'muramasa' }, kg: { ham: [], slots: { kiri: { ka: 'raijin', kb: 'fujin', fus: 'arashi' } }, shin: {} } };
    expect(load(R).shinCan(kat())).toBe(true);
    expect(load({ ...R, kg: { ...R.kg, slots: { kiri: { ka: 'raijin' } } } }).shinCan(kat())).toBe(false);
    expect(load({ ...R, sty: {} }).shinCan(kat())).toBe(false);
  });
  it('no vale una arma que no es Legendaria', () => {
    const { shinCan } = load({ sty: {}, kg: { ham: [{ w: 'katana' }, { w: 'katana' }], slots: {}, shin: {} } });
    expect(shinCan(kat({ rar: 2 }))).toBe(false);
  });
  it('solo una vez por arma y partida', () => {
    const { shinCan } = load({ sty: {}, kg: { ham: [{ w: 'katana' }, { w: 'katana' }], slots: {}, shin: { katana: 7 } } });
    expect(shinCan(kat())).toBe(false);
  });
  it('el efecto solo vale con la misma arma en la mano', () => {
    const R = { wpn: [kat(), { uid: 9, type: 'yumi', rar: 3 }], kg: { shin: { katana: 7 } } };
    expect(load(R, 0).shinOn('katana')).toBe(true);
    expect(load(R, 1).shinOn('katana')).toBe(false);
    expect(load({ wpn: [kat({ uid: 8 })], kg: { shin: { katana: 7 } } }, 0).shinOn('katana')).toBe(false);
  });
});

describe('despertar: enganches en el juego', () => {
  it('se mira al final de la oleada, el último golpe y el especial llaman a su efecto', () => {
    expect(html).toMatch(/d\.shin!==w[\s\S]{0,120}shinScreen/);
    expect(cut('function kgSwing', 'function kgProjMod')).toContain('shinSwing(step,W)');
    expect(cut('function kgSpecial', '// cada golpe del combo')).toContain('shinSpecial(W)');
  });
  it('la hoja y la estela cambian y el estado viaja con la partida', () => {
    expect(cut('function wpLook', 'const ATK={')).toContain('shinOn(W.id)');
    expect(cut('function inkHue(', 'function inkRGB')).toContain("if(shinOn(W.id))return'#ffc21f'");
    expect(html).toContain('U.uE.value.set(inkHue())');
    expect(cut('function kgNew', 'const kv=')).toContain('shin:{}');
  });
  it('está en el códice', () => expect(html).toContain('${shinCodex()}'));
});
