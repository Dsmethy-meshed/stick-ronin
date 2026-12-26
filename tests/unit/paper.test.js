/* Talismanes de papel (26 dic 2026, ficha 02-DOCS/wiki/ftd/talismanes-papel.md): qué forma y qué colores lleva cada disparo de la ofuda */
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { SHAPES, GODS, shapeOf, look, papers } from '../../src/engine/paper.js';

const KA = ['raijin', 'fujin', 'kagu', 'yuki', 'hachi', 'tsuku', 'benzai', 'inari'], C = [1, 0.4, 0.2];
const cam = new THREE.Matrix4().makeTranslation(0, 9, -7).elements;
const one = (o) => ({ p: [0, 1.3, 0], v: [0, 0, 15], look: look('raijin', 0, 1, C), t: 0.3, hist: Array.from({ length: 10 }, (_, i) => [0, 1.3, -i * 0.25]), ...o });

describe('la forma de cada talismán', () => {
  it('cada dios tiene la suya, y no se repite ninguna', () => { const s = KA.map((k) => shapeOf(k, 0, 1)); expect(new Set(s).size).toBe(8); for (const q of s) expect(SHAPES[q]).toBeTruthy(); expect(Object.keys(GODS).sort()).toEqual([...KA].sort()); });
  it('sin dios la da la rareza: avión, grulla, grulla y fénix', () => { expect([0, 1, 2, 3].map((r) => shapeOf(null, r, 1))).toEqual(['avion', 'grulla', 'grulla', 'fenix']); });
  it('la legendaria Divina es un fénix y la Terrorífica un cuervo, con cualquier dios; por debajo de legendaria, no', () => { for (const k of [null, ...KA]) { expect(shapeOf(k, 3, 6)).toBe('fenix'); expect(shapeOf(k, 3, 5)).toBe('cuervo'); if (k) for (const r of [0, 1, 2]) for (const a of [5, 6]) expect(shapeOf(k, r, a)).toBe(shapeOf(k, 0, 1)); } });
  it('un dios desconocido no rompe nada', () => { expect(SHAPES[shapeOf('nadie', 9, 9)]).toBeTruthy(); });
  it('son de papel: pocas caras, sin triángulos vacíos, simétricas y de un tamaño parecido', () => {
    for (const k in SHAPES) { const T = SHAPES[k]; expect(T.length, k).toBeGreaterThan(5); expect(T.length, k).toBeLessThanOrEqual(40); let x0 = 9, x1 = -9, z0 = 9, z1 = -9;
      for (const t of T) { const [a, b, c] = t.v, u = [0, 1, 2].map((i) => b[i] - a[i]), w = [0, 1, 2].map((i) => c[i] - a[i]); expect(Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]), k).toBeGreaterThan(1e-4); for (const p of t.v) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[2]); z1 = Math.max(z1, p[2]); } }
      expect(x0 + x1, k).toBeCloseTo(0); expect(Math.max(x1 - x0, z1 - z0), k).toBeGreaterThan(0.85); expect(Math.max(x1 - x0, z1 - z0), k).toBeLessThan(1.45); } });
});

describe('los colores', () => {
  it('el borde dice la rareza: tinta, azul, morado y oro', () => { const e = [0, 1, 2, 3].map((r) => look('raijin', r, 1, C).edge); expect(Math.max(...e[0])).toBeLessThan(0.2); expect(e[1][2]).toBeGreaterThan(e[1][0] + 0.4); expect(e[2][2]).toBeGreaterThan(e[2][1] + 0.4); expect(e[2][0]).toBeGreaterThan(e[2][1]); expect(e[3][0]).toBeGreaterThan(e[3][2] + 0.5); });
  it('la estela es del color de la bendición, con cualquier rareza normal', () => { for (const r of [0, 1, 2, 3]) expect(look('yuki', r, 1, C).trail).toEqual(C); });
  it('todos los colores están entre 0 y 1', () => { for (const k of [null, ...KA]) for (const r of [0, 1, 2, 3]) for (let a = 0; a < 7; a++) { const L = look(k, r, a, C); for (const c of [...L.pal, L.edge, L.trail]) for (const v of c) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(1); } } });
});

describe('el dibujo', () => {
  const mk = () => papers(THREE, { max: 48 });
  it('todas las formas, volando hacia cualquier lado, sin números rotos', () => { const S = mk(); for (const k in SHAPES) for (const v of [[0, 0, 15], [15, 0, 0], [0, 15, 0], [0, -15, 0], [0, 0, 0], [-9, 3, -9]]) { S.begin(cam); S.put(one({ v, look: { ...look(null, 2, 1, C), shape: k } })); S.end(); expect(S.n).toBe(1);
    for (const m of [S.mesh, S.trail]) { const g = m.geometry, n = g.drawRange.count; expect(n).toBeGreaterThan(0); for (const a in g.attributes) { const A = g.attributes[a]; expect(A.array.subarray(0, n * A.itemSize).every(Number.isFinite), k + ' ' + a).toBe(true); } } } });
  it('nunca pasa del tope y vacío no dibuja nada', () => { const S = mk(); S.begin(cam); for (let i = 0; i < 200; i++) S.put(one()); S.end(); expect(S.n).toBe(48); S.begin(cam); S.end(); expect(S.mesh.visible || S.trail.visible).toBe(false); });
  it('solo manda a la tarjeta gráfica lo que se ve, no la lista entera', () => { const S = mk(); S.begin(cam); S.put(one()); S.end(); for (const m of [S.mesh, S.trail]) for (const k in m.geometry.attributes) { const A = m.geometry.attributes[k], R = A.updateRanges; expect(R.length, k).toBe(1); expect(R[0].start).toBe(0); expect(R[0].count, k).toBe(m.geometry.drawRange.count * A.itemSize); } });
  it('aletea: con el tiempo cambia de postura, y no gasta el azar de la partida', () => { const S = mk(), o = Math.random; let c = 0; Math.random = () => { c++; return o(); }; try { const f = (t) => { S.begin(cam); S.put(one({ t })); S.end(); return [...S.mesh.geometry.attributes.position.array.slice(0, 200)]; }; const a = f(0.3), b = f(0.36); expect(a.some((v, i) => Math.abs(v - b[i]) > 0.03)).toBe(true); } finally { Math.random = o; } expect(c).toBe(0); });
  it('la estela es fina, empieza y acaba en punta y se transparenta', () => { const S = mk(); S.begin(cam); S.put(one()); S.end(); const p = S.trail.geometry.attributes.position.array, n = S.trail.geometry.drawRange.count, w = (i) => Math.hypot(p[i * 3] - p[i * 3 + 3], p[i * 3 + 1] - p[i * 3 + 4], p[i * 3 + 2] - p[i * 3 + 5]); const L = Array.from({ length: n / 6 }, (_, i) => w(i * 6)), m = Math.max(...L); expect(m).toBeGreaterThan(0.1); expect(m).toBeLessThan(0.22); expect(L[0]).toBeLessThan(m * 0.6); expect(L.at(-1)).toBeLessThan(m * 0.6); expect(S.trail.material.uniforms.uOp.value).toBeLessThanOrEqual(0.65); });
  it('el pez se pone de lado para que la cámara le vea la boca', () => { const S = mk(); S.begin(cam); S.put(one({ v: [15, 0, 0], look: look('hachi', 0, 1, C) })); S.end(); const p = S.mesh.geometry.attributes.position.array, n = S.mesh.geometry.drawRange.count; let y0 = 9, y1 = -9; for (let i = 0; i < n; i++) { y0 = Math.min(y0, p[i * 3 + 1]); y1 = Math.max(y1, p[i * 3 + 1]); } expect(y1 - y0).toBeGreaterThan(0.2); });
});
