import { describe, it, expect, beforeEach } from 'vitest';
import * as THREE from 'three';
import fs from 'node:fs';
import { CELL, COLS, ROWS, TRAIL, textures, ribbon, stamps, points, kind, hitKind, hitAt, recipes, glint, GLINT } from '../../src/engine/ink-vfx.js';

/* barrido de la hoja: de a0 a a1 grados en un plano (u, v), con la mano quieta */
const sweep = (a0, a1, u, v, n = 10, R = 1.4) => Array.from({ length: n + 1 }, (_, i) => { const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180, d = [0, 1, 2].map((j) => u[j] * Math.cos(a) + v[j] * Math.sin(a)), h = [0, 1.2, 0]; return [h, d, h.map((q, j) => q + d[j] * R)]; });
const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], cam = new THREE.Matrix4().makeTranslation(0, 5, 8).elements;
const mk = (max = 220) => recipes(stamps(THREE, { max }));

describe('SRINK.kind: el dibujo sale de cómo se mueve la hoja', () => {
  it('reconoce los cinco golpes', () => {
    expect(kind(sweep(-60, 60, Z, X))).toBe('cut');
    expect(kind(sweep(0, 360, Z, X, 30))).toBe('spin');
    expect(kind(sweep(-70, 80, Z, Y))).toBe('rise');
    expect(kind(sweep(110, -50, Z, Y))).toBe('fall');
    expect(kind(Array.from({ length: 11 }, (_, i) => [[0, 1.2, i * 0.1], Z, [0, 1.2, 1.4 + i * 0.1]]))).toBe('thrust');
  });
  it('un puño es un puño, y el sentido del giro no se pierde', () => {
    const L = sweep(0, 360, Z, X), M = sweep(0, -360, Z, X); expect(hitKind(L, true).k).toBe('punch');
    expect(Math.sign(hitKind(L).turn)).toBe(-Math.sign(hitKind(M).turn)); expect(Math.hypot(...hitKind(L).dir)).toBeCloseTo(1);
  });
  it('el dibujo sale dentro del golpe', () => { for (const k of ['cut', 'fall', 'rise', 'spin', 'thrust', 'punch']) { const t = hitAt(k, { s: 0.2, e: 0.3 }); expect(t).toBeGreaterThanOrEqual(0.2); expect(t).toBeLessThanOrEqual(0.3); } });
});

describe('hoja de dibujos', () => {
  it('cada dibujo tiene su casilla y ninguna se repite', () => { const v = Object.values(CELL); expect(new Set(v).size).toBe(v.length); for (const c of v) expect(c).toBeLessThan(COLS * ROWS); });
  it('sin las imágenes hay un repuesto que se puede dibujar', () => { const T = textures(THREE); expect(T.trazo.value.isTexture).toBe(true); expect(T.manchas.value.image.data.some((q) => q > 0 && q < 255)).toBe(true); });
  it('las dos imágenes van en el juego y pesan poco', () => { for (const f of ['trazo', 'manchas']) expect(fs.statSync(`assets/vfx/tinta/${f}.webp`).size).toBeLessThan(300 * 1024); });
});

describe('SRINK.ribbon: la estela', () => {
  const T = (id, n = 20) => Array.from({ length: n }, (_, i) => ({ a: [0, 1, 0], b: [Math.sin(i * 0.1), 1, Math.cos(i * 0.1)], t: i * 0.005, id, w: 1 }));
  it('sin números rotos, tampoco con nombres de letras (torbellino de la kusarigama)', () => { const R = ribbon(THREE, 60), g = R.mesh.geometry; for (const id of [7, 7.0005, 'wh3_2']) { expect(R.write(T(id), 0.1, TRAIL.life)).toBe(19); for (const k of ['position', 'alpha', 'trv', 'trk']) for (let i = 0; i < g.drawRange.count * g.attributes[k].itemSize; i++) expect(Number.isFinite(g.attributes[k].array[i])).toBe(true); } });
  it('dos golpes no se unen y nunca se pasa de su tope', () => { const R = ribbon(THREE, 25); expect(R.write([...T(1, 10), ...T(2, 10)], 0.1, TRAIL.life)).toBe(18); expect(R.write(T(1, 200), 0.1, TRAIL.life)).toBeLessThanOrEqual(25); expect(R.write([], 0, TRAIL.life)).toBe(0); });
});

describe('dibujos sueltos', () => {
  let S; beforeEach(() => { S = mk(60); });
  it('viven, se secan y desaparecen', () => { S.add({ c: 0, p: [0, 0, 0], s: 1, life: 0.2 }); S.draw(cam); expect(S.n).toBe(1); for (let i = 0; i < 13; i++) S.step(1 / 60); S.draw(cam); expect(S.n).toBe(0); expect(S.mesh.visible).toBe(false); });
  it('put dura un solo fotograma', () => { S.put({ c: 0, p: [0, 0, 0], s: 1 }); S.draw(cam); expect(S.n).toBe(1); S.draw(cam); expect(S.n).toBe(0); });
  it('nunca se pasa del tope, y lo importante entra aunque esté lleno', () => {
    for (let i = 0; i < 500; i++) { S.add({ c: 0, p: [0, 0, 0], s: 1, life: 9 }); S.put({ c: 1, p: [0, 0, 0], s: 1 }); } expect(S.list.length).toBeLessThan(60); const n = S.now.length; S.put({ c: 1, p: [0, 0, 0], s: 1, pri: 1 }); expect(S.now.length).toBe(n + 1);
    expect(S.add({ c: 0, p: [0, 0, 0], s: 1 })).toBe(null); expect(S.add({ c: 0, p: [0, 0, 0], s: 1, pri: 1 })).not.toBe(null); S.draw(cam); expect(S.n).toBeLessThanOrEqual(60);
  });
  it('todo sale en una sola malla', () => { expect(S.mesh.geometry.isInstancedBufferGeometry).toBe(true); expect(points(THREE, { uScale: { value: 1 } }).uniforms.uTex).toBe(S.mat.uniforms.uTex); });
});

describe('recetas: todas dibujan, sin números rotos, y en calidad baja no más que en alta', () => {
  const q = (o) => ({ p: [0, 0, 0], hand: [0, 1.2, 0], bd: Z, tip: [0, 1.2, 1.4], dir: X, fwd: Z, turn: 1, reach: 1.4, pow: 1, ...o });
  const R = { fan: (S) => S.fan([0, 1, 0], X, 1), burst: (S) => S.burst([0, 1, 0], 1), ring: (S) => S.ring([0, 0, 0], 2, 0.4), line: (S) => S.line([0, 1, 0], [2, 1, 0], 0.3), bolt: (S) => S.bolt([0, 4, 0], [0, 0, 0], 0.3), wash: (S) => S.wash([0, 0, 0], 1, 0.5), slam: (S) => S.slam([0, 0, 0], 3, 1), dash: (S) => S.dash([0, 0, 0], X, 1), beam: (S) => S.beam([0, 0, 0], 1, 5, 1), wave: (S) => S.wave({ p: [0, 1, 0], F: Z, w: 2, d: 3, max: 8 }) };
  for (const k of ['cut', 'fall', 'rise', 'spin', 'thrust', 'punch']) R['golpe ' + k] = (S) => S.stroke(k, q());
  R['golpe recto hacia arriba'] = (S) => S.stroke('thrust', q({ bd: Y }));
  for (const k of ['fire', 'poison', 'cloud', 'bliz', 'tornado', 'whirl', 'star', 'petal', 'smoke', 'aura']) R['zona ' + k] = (S) => S.zone(k, [0, 0, 0], 2, 1.3, 1, [0.5, 0.2, 1]);
  for (const k of ['burn', 'frozen', 'frost', 'shock', 'wound', 'mark', 'charm', 'ally', 'push']) R['estado ' + k] = (S) => S.state(k, [0, 0, 0], 1.8, 1, 1.3, 4, 1);
  for (const k of ['circle', 'cone', 'line']) R['aviso ' + k] = (S) => S.peril(k, [0, 0, 0], 0.5, { r: 2, yaw: 1, half: 0.6, len: 3, w: 0.5 });
  for (const k of ['zan', 'tp', 'boss', 'shinobi', 'taikan', 'hi', 'rai', 'henge', 'chest']) R['momento ' + k] = (S) => S.hero(k, [0, 1, 0], { yaw: 1 });
  for (const n in R) it(n, () => {
    const cnt = [0, 2].map((lv) => { const S = mk(); S.level = lv; R[n](S); const c = S.list.length + S.now.length; for (let i = 0; i < 4; i++) S.step(1 / 60); S.draw(cam); const g = S.mesh.geometry; for (const k of ['iP', 'iX', 'iY', 'iR', 'iK']) for (let i = 0; i < S.n * 4; i++) expect(Number.isFinite(g.attributes[k].array[i])).toBe(true); return c; });
    expect(cnt[0]).toBeGreaterThan(0); expect(cnt[1]).toBeGreaterThanOrEqual(cnt[0]); expect(cnt[1]).toBeLessThan(40);
  });
  it('dibujar no gasta el azar de la partida', () => { const o = Math.random, S = Object.keys(R).map(() => mk()); let n = 0; Math.random = () => { n++; return o(); }; try { Object.keys(R).forEach((k, i) => R[k](S[i])); } finally { Math.random = o; } expect(n).toBe(0); });
  it('cada golpe de la lámina usa dibujos distintos', () => { const sig = (k) => { const S = mk(); S.stroke(k, q()); return S.list.map((e) => e.c); }; expect(sig('spin')).toContain(CELL.puas); expect(sig('thrust')).toContain(CELL.lance); expect(sig('rise')).toContain(CELL.media); expect(sig('punch')).toContain(CELL.lance); expect(sig('cut').some((c) => c === CELL.fan || c === CELL.fan2)).toBe(true); });
  it('el aviso llena justo hasta el borde del golpe', () => { const S = mk(); S.peril('circle', [0, 0, 0], 1, { r: 2 }); const a = S.now.find((e) => e.c === CELL.aro2); expect(a.s * 0.75).toBeCloseTo(2); expect(S.now.every((e) => e.pri)).toBe(true); });
});

describe('los efectos dejan ver la pelea', () => {
  const op = (S) => { S.draw(cam); return Array.from({ length: S.n }, (_, i) => S.mesh.geometry.attributes.iR.array[i * 4 + 3]); };
  it('un golpe es transparente', () => { const S = mk(); S.stroke('spin', { p: [0, 0, 0], hand: [0, 1.2, 0], bd: Z, tip: [0, 1.2, 1.4], dir: X, fwd: Z, turn: 1, reach: 1.4, pow: 1 }); for (const a of op(S)) expect(a).toBeLessThanOrEqual(0.6); });
  it('los avisos de peligro no se aclaran', () => { const S = mk(); S.peril('circle', [0, 0, 0], 0.5, { r: 2 }); expect(Math.max(...op(S))).toBeCloseTo(0.95); });
  it('cuantos más dibujos a la vez, más transparentes, pero nunca desaparecen', () => { const f = (n) => { const S = mk(); for (let i = 0; i < n; i++) S.add({ c: 0, p: [0, 0, 0], s: 1 }); return op(S)[0]; }; expect(f(60)).toBeLessThan(f(5)); expect(f(170)).toBeGreaterThan(0.2); });
  it('la estela y las partículas también', () => { expect(ribbon(THREE, 10).mat.uniforms.uOp.value).toBeLessThanOrEqual(0.65); expect(points(THREE, { uScale: { value: 1 } }).uniforms.uOp.value).toBeLessThan(1); });
});

describe('destellos del arma según su rareza y su afilado', () => {
  const B = [0.2, 0.9, 0.4], near = (a, b) => a.every((v, i) => Math.abs(v - b[i]) < 0.02);
  it('la común no suelta ninguno, esté como esté de afilada', () => { for (let a = 0; a < 7; a++) expect(glint(0, a, B).n).toBe(0); });
  it('cuanto más rara, más destellos', () => { for (let a = 0; a < 7; a++) { expect(glint(1, a).n).toBeGreaterThan(0); expect(glint(2, a).n).toBeGreaterThan(glint(1, a).n); expect(glint(3, a).n).toBeGreaterThan(glint(2, a).n); } });
  it('cuanto mejor afilada, más destellos', () => { for (const r of [1, 2, 3]) { for (const a of [1, 2, 3, 4]) expect(glint(r, a).n).toBeGreaterThan(glint(r, a - 1).n); expect(glint(r, 6).n).toBeGreaterThan(glint(r, 4).n); } });
  it('rara azul, épica morada, legendaria dorada y del color de la bendición', () => {
    for (const c of glint(1, 1, B).c) expect(c[2]).toBeGreaterThan(c[0] + 0.3);
    for (const c of glint(2, 1, B).c) { expect(c[2]).toBeGreaterThan(c[1]); expect(c[0]).toBeGreaterThan(c[1]); }
    const L = glint(3, 1, B).c; expect(L.some((c) => near(c, B))).toBe(true); expect(L.some((c) => c[0] > 0.9 && c[1] > 0.6 && c[2] < 0.5)).toBe(true);
    expect(glint(3, 1).c.every((c) => c.length === 3)).toBe(true);
  });
  it('solo la legendaria Divina y la Terrorífica tienen lo suyo', () => {
    expect(glint(3, 6).mode).toBe('rise'); expect(glint(3, 5).mode).toBe('eat');
    for (let r = 0; r < 4; r++) for (let a = 0; a < 7; a++) if (!(r === 3 && a > 4)) expect(glint(r, a).mode).toBe('fall');
  });
  it('hay un tope de destellos vivos, más bajo en móvil', () => { expect(GLINT.max).toBeLessThanOrEqual(60); expect(GLINT.maxM).toBeLessThan(GLINT.max); });
  it('los dos remates: una corona de rayos y un zarpazo, sin números rotos', () => { for (const m of ['rise', 'eat']) { const S = mk(); S.level = 2; S.finish(m, { p: [0, 0, 0], tip: [0, 1.2, 1.4], dir: X, fwd: Z, reach: 1.4 }); expect(S.list.length).toBeGreaterThan(1); expect(S.list.length).toBeLessThanOrEqual(12); for (let i = 0; i < 20; i++) S.step(1 / 60); S.draw(cam); for (const k of ['iP', 'iX', 'iY', 'iR', 'iK']) expect([...S.mesh.geometry.attributes[k].array].every(Number.isFinite)).toBe(true); } });
});
