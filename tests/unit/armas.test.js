import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import fs from 'node:fs';
import * as A from '../../src/engine/armas.js';
import { CFG as BOW } from '../../src/engine/bow.js';
/* Modelos de las armas (27 dic 2026, Daniel: «sigue con el resto de armas»). Solo cambia el dibujo: largo, agarre y boca del cañón son los de siempre. */
/* [desde, hasta] a lo largo del arma con la mano en el 0: las medidas de antes; el hasta es el WPN_LEN del editor */
const Y = { katana: [-0.18, 1.06], ryusui: [-0.18, 1.06], nito: [-0.18, 1.06], odachi: [-0.28, 1.655], naginata: [-0.695, 1.615], tekko: [-0.11, 0.13], kudaki: [-0.11, 0.13], kusarigama: [-0.17, 0.3], kama: [-0.17, 0.3], ofuda: [0.0, 0.25], tanegashima: [-0.32, 1.055], yumi: [-0.886, 0.886], shuriken: [-0.13, 0.25] };
const IDS = Object.keys(Y), all = (id) => { const p = A.parts(id); return [...p.metal, ...p.body]; }, pts = (L) => L.flatMap((t) => t.p);
const rng = (P, j) => [Math.min(...P.map((p) => p[j])), Math.max(...P.map((p) => p[j]))];
const vol = (L) => L.reduce((s, { p: [a, b, c] }) => s + (a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6, 0);
describe('modelos de las armas', () => {
  it.each(IDS)('%s: mide lo mismo que antes', (id) => { const [a, b] = rng(pts(all(id)), 1); expect(Math.abs(a - Y[id][0])).toBeLessThan(0.035); expect(Math.abs(b - Y[id][1])).toBeLessThan(0.025); });
  it.each(IDS)('%s: sin números rotos ni caras vacías, y ligera', (id) => { const L = all(id); expect(L.length).toBeGreaterThan(40); expect(L.length).toBeLessThan(1000); for (const { p, c } of L) { expect(p.flat().every(Number.isFinite)).toBe(true); expect(Number.isInteger(c)).toBe(true); const [q, r, s] = p.map((v) => new THREE.Vector3(...v)); expect(r.sub(q).cross(s.sub(q)).length()).toBeGreaterThan(1e-9); } });
  it.each(IDS)('%s: cada pieza está cerrada y mira hacia fuera', (id) => { for (const P of A.pieces(id)) { expect(vol(P)).toBeGreaterThan(0); const E = new Map(), k = (v) => v.map((t) => Math.round(t * 1e5)).join(); for (const { p } of P) for (let i = 0; i < 3; i++) { const e = k(p[i]) + '|' + k(p[(i + 1) % 3]); E.set(e, (E.get(e) || 0) + 1); } for (const [e, n] of E) { const [a, b] = e.split('|'); expect(E.get(b + '|' + a)).toBe(n); } } });
  it.each(IDS)('%s: al menos tres colores, y algo de rojo', (id) => { const C = new Set(all(id).map((t) => t.c)); expect(C.size).toBeGreaterThanOrEqual(3); expect([...C].some((c) => (c >> 16) > 2.2 * ((c >> 8) & 255))).toBe(true); });
  it('las hojas tienen el filo claro hacia delante y el lomo oscuro detrás, y se curvan hacia atrás', () => { const lum = (c) => ((c >> 16) + ((c >> 8) & 255) + (c & 255)) / 3; for (const id of ['katana', 'ryusui', 'nito', 'odachi', 'naginata']) { const L = A.parts(id).metal, mz = (q) => q.reduce((s, t) => s + (t.p[0][2] + t.p[1][2] + t.p[2][2]) / 3, 0) / q.length, hi = L.filter((t) => lum(t.c) > 200), lo = L.filter((t) => lum(t.c) < 150); expect(hi.length && lo.length).toBeTruthy(); expect(mz(hi)).toBeGreaterThan(mz(lo)); const P = pts(L), top = P.reduce((a, b) => (b[1] > a[1] ? b : a)), mid = rng(P.filter((p) => Math.abs(p[1] - (Y[id][1] - 0.25)) < 0.12), 2); expect(top[2]).toBeLessThan(mid[1]); } });
  it('el nitō ya no es la katana repetida, y la kama y la kusarigama se distinguen', () => { const s = (id) => JSON.stringify(all(id).map((t) => t.c)); expect(s('nito')).not.toBe(s('katana')); expect(s('ryusui')).not.toBe(s('katana')); expect(s('kama')).not.toBe(s('kusarigama')); expect(s('kudaki')).not.toBe(s('tekko')); });
  it('el arco acaba donde nace la cuerda y pasa por la mano', () => { const P = pts(A.parts('yumi').body), [y, z] = BOW.tip; for (const s of [1, -1]) expect(P.some((p) => Math.hypot(p[0], p[1] - s * y, p[2] + z) < 0.03)).toBe(true); expect(P.some((p) => Math.abs(p[1]) < 0.1 && Math.hypot(p[0], p[2]) < 0.05)).toBe(true); });
  it('la boca del cañón sigue en el eje', () => { const P = pts(A.parts('tanegashima').metal).filter((p) => p[1] > 1.04); expect(P.length).toBeGreaterThan(5); const c = [0, 2].map((j) => P.reduce((s, p) => s + p[j], 0) / P.length); expect(Math.hypot(...c)).toBeLessThan(0.01); });
  it.each([...IDS, 'maza'])('%s: el grupo trae contorno compartido y sangre, y copiarlo no arrastra las mallas', (id) => { const g = A.make(THREE, id), H = []; let n = 0; g.traverse((o) => { if (o.isMesh) { n++; if (o.material === A.hullMat(THREE)) H.push(o); } }); expect(H.length).toBeGreaterThan(0); expect(n).toBeLessThanOrEqual(8); expect(g.userData.blood.opacity).toBe(0); expect(JSON.stringify(g.userData).length).toBeLessThan(200); const c = g.clone(true); let m = 0; c.traverse((o) => { if (o.isMesh) m++; }); expect(m).toBe(n); });
  it('la katana trae su vaina y el arco su cuerda', () => { expect(A.make(THREE, 'katana').userData.saya.visible).toBe(false); expect(A.make(THREE, 'yumi').userData.str.isMesh).toBe(true); });
  it('lo que se lanza tiene su forma: estrella, kunai, hoz y flecha', () => { for (const k of ['shur', 'kunai', 'kama', 'arrow']) { const P = A.shot(k); expect(P.length).toBeGreaterThan(7); expect(P.length).toBeLessThan(200); expect(vol(P)).toBeGreaterThan(0); } const s = pts(A.shot('shur')); expect(rng(s, 1)[1]).toBeLessThan(0.1); expect(rng(s, 0)[1]).toBeCloseTo(1, 1); const a = pts(A.shot('arrow')); expect(rng(a, 1)[1]).toBeCloseTo(0, 1); expect(rng(a, 1)[0]).toBeCloseTo(-1, 1); });
  it('el puño de piedra del Kudaki: cerrado, ligero, con nudillos delante y cuatro dedos; vuela sin pararse y crece', () => { const P = A.shot('puno'), Q = pts(P); expect(P.length).toBeLessThan(520); expect(vol(P)).toBeGreaterThan(0.5); expect(Q.flat().every(Number.isFinite)).toBe(true);
    for (const [j, a, b] of [[0, 1.5, 2.4], [1, 1.9, 2.6], [2, 1.1, 1.9]]) { const [lo, hi] = rng(Q, j); expect(hi - lo).toBeGreaterThan(a); expect(hi - lo).toBeLessThan(b); }
    const E = new Map(), k = (v) => v.map((t) => Math.round(t * 1e5)).join(); for (const { p } of P) for (let i = 0; i < 3; i++) { const e = [k(p[i]), k(p[(i + 1) % 3])]; E.set(e.join('|'), (E.get(e.join('|')) || 0) + 1); } for (const [e, n] of E) expect(E.get(e.split('|').reverse().join('|'))).toBe(n);
    for (const c of [0.3, 1]) { let q = A.fistAt(0, c), t = 0; expect(q.d).toBe(0); expect(q.s).toBeCloseTo(A.PUNO.held(c)); while (!q.end) { const n = A.fistAt((t += 1 / 60), c); if (!n.end) expect(n.d - q.d).toBeGreaterThan(0.08); expect(n.s).toBeGreaterThanOrEqual(q.s); q = n; } expect(q.d).toBeCloseTo(c === 1 ? A.PUNO.D : A.PUNO.D0); expect(t).toBeLessThan(0.7); } });
  it('el juego y el editor usan los mismos, sin copias propias', () => { for (const f of ['index.html', 'editor.html']) { const s = fs.readFileSync(f, 'utf8'); expect([f, s.includes('SRARMAS.make(THREE'), s.includes('engine/armas.js?v='), /function mkW\(|function mkKatana\(/.test(s)]).toEqual([f, true, true, false]); } });
  it('en el suelo cada arma es su silueta: plana, de un solo color, ligera, de frente a la cámara y distinta de las demás', () => {
    const sc = new THREE.Scene(), F = A.floor(THREE, sc), all = ['maza', ...A.IDS], red = new THREE.Color(1, 0, 0), v = new THREE.Vector3(), seen = new Set(), at = (i) => new THREE.Vector3().fromBufferAttribute(F.sil.geometry.attributes.position, i);
    expect([...F.ids].sort()).toEqual([...all].sort()); expect([F.mat.type, F.mat.vertexColors, F.mat.transparent]).toEqual(['MeshBasicMaterial', true, true]);
    for (const t of [F.mat, F.beam]) expect(t.side, 'transparente y de dos caras: three lo dibuja dos veces y rehace el material en cada fotograma').toBe(THREE.FrontSide);
    for (const id of all) for (const eye of [[3, 12, -9], [-6, 6, 4]]) {
      F.begin(); expect(F.put(id, [3, 5, -2], eye, 0, red, 4)).toBe(true); F.end();
      const g = F.sil.geometry, n = g.drawRange.count, I = [...g.index.array.slice(0, n)]; expect([id, F.sil.visible, F.light.count, F.light.visible]).toEqual([id, true, 1, true]); expect(n / 3, id + ' triángulos').toBeGreaterThan(10); expect(n / 3, id + ' triángulos').toBeLessThan(160);
      const B = new THREE.Box3(); for (const i of I) B.expandByPoint(at(i)); const d = B.getSize(new THREE.Vector3()).length();
      expect(d, id + ' tamaño').toBeGreaterThan(0.6); expect(d, id + ' tamaño').toBeLessThan(1.9); expect(B.min.y, id + ' bajo').toBeGreaterThan(5 - 0.75);
      const q = I.slice(0, 3).map(at), e = new THREE.Vector3(eye[0] - 3, eye[1] - 5, eye[2] + 2).normalize(); v.copy(q[1].sub(q[0])).cross(q[2].sub(q[0])).normalize(); expect(v.dot(e), id + ' de frente').toBeGreaterThan(0.9);
      for (const i of I) expect([...g.attributes.color.array.slice(i * 3, i * 3 + 3)]).toEqual([1, 0, 0]); seen.add(n + '|' + d.toFixed(4));
    }
    expect(seen.size).toBeGreaterThanOrEqual(12); F.begin(); F.end(); expect(F.sil.visible).toBe(false); expect(F.light.visible).toBe(false);
    F.begin(); expect(F.put('nada', [0, 0, 0], [0, 1, 1], 0, red)).toBe(false);
  });
  it('todas las del suelo van juntas: dos llamadas de dibujo aunque haya doce distintas (en las gafas cada una cuenta dos veces)', () => {
    const sc = new THREE.Scene(), F = A.floor(THREE, sc), all = ['maza', ...A.IDS], c = new THREE.Color(0, 0, 1); F.begin(); all.forEach((id, i) => expect(F.put(id, [i, 1, 0], [0, 9, 9], 0, c)).toBe(true)); F.end();
    expect(sc.children.filter((o) => o.visible).length).toBe(2); const one = all.reduce((s, id) => { F.begin(); F.put(id, [0, 1, 0], [0, 9, 9], 0, c); F.end(); return s + F.sil.geometry.drawRange.count; }, 0); F.begin(); for (const id of all) F.put(id, [0, 1, 0], [0, 9, 9], 0, c); F.end(); expect(F.sil.geometry.drawRange.count).toBe(one);
    F.begin(); let k = 0; while (F.put('kama', [0, 1, 0], [0, 9, 9], 0, c)) k++; F.end(); expect(k).toBe(28);
  });
  it('las siluetas guardadas son las de los modelos de ahora', async () => { const { build } = await import('../../tools/armas/siluetas.mjs'), { SIL } = await import('../../src/engine/siluetas.js'); expect(build()).toEqual(SIL); });
});
