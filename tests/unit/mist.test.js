import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { arNight, EYES, isDay, LEVELS, LOOKS, eyeFrame, noise3, normalizeMist, pickLamps, veilAt } from '../../src/engine/mist.js';

const rig = (f) => JSON.parse(readFileSync(new URL(`../../models/${f}_rig.json`, import.meta.url), 'utf8'));
const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');

/** caja de los vértices de un GLB (min/max del accesor de posiciones), en las unidades del modelo */
function box(f) {
  const b = readFileSync(new URL(`../../models/${f}.glb`, import.meta.url)), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n).toString('utf8'));
  const a = j.accessors[j.meshes[0].primitives[0].attributes.POSITION], node = j.nodes.find((q) => q.mesh === 0) || {}, s = node.scale || [1, 1, 1], t = node.translation || [0, 0, 0];
  const k = a.normalized ? { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 }[a.componentType] : 1;
  return [0, 1, 2].map((i) => [(a.min[i] / k) * s[i] + t[i], (a.max[i] / k) * s[i] + t[i]]);
}

describe('ojos de cada modelo', () => {
  for (const [kind, e] of Object.entries(EYES)) {
    const f = kind === 'karasu' ? 'tengu' : kind;
    it(`${kind}: dentro de la cabeza de su modelo y en un tramo que existe`, () => {
      const R = rig(f), B = box(f), segs = R.segs || Array(11).fill([1, 0]);
      expect(e.seg).toBeLessThan(segs.length);
      expect(e.p[0]).toBeGreaterThan(0);
      e.p.forEach((v, i) => { expect(v).toBeGreaterThanOrEqual(B[i][0] - 0.01); expect(v).toBeLessThanOrEqual(B[i][1] + 0.05 * (B[1][1] - B[1][0])); });
      const [a, b] = R.segs ? segs[e.seg] : [1, 0], h = B[1][1] - B[1][0];
      const near = Math.min(...[a, b].map((i) => Math.hypot(e.p[0] - R.RJ[i][0], e.p[1] - R.RJ[i][1], e.p[2] - R.RJ[i][2])));
      expect(near).toBeLessThan(h * 0.75);
      expect(e.r).toBeLessThan(e.p[0] * 1.1);
    });
  }

  it('todo monstruo del juego tiene ojos asignados', () => {
    const em = html.match(/const EYM=\{(.*?)\};/s)[1], ep = html.match(/const EYP=\{(.*?)\n(?=function eyFlare)/s)[1], fn = html.match(/function eyYk\([\s\S]*?\n(?=\/\*)/);
    const known = new Set([...em.matchAll(/(\w+):\(\)=>/g), ...ep.matchAll(/(\w+):\(?S?\)?=>/g), ...fn[0].matchAll(/k==='(\w+)'/g)].map((m) => m[1]));
    const all = [...html.matchAll(/spawnYokai\('(\w+)'/g)].map((m) => m[1]);
    expect(all.length).toBeGreaterThan(5);
    for (const k of new Set([...all, ...[...html.matchAll(/YK\.(\w+)=\{/g)].map((m) => m[1])])) expect(known.has(k), `${k} sin ojos: añádelo a EYM o EYP`).toBe(true);
  });
});

describe('eyeFrame', () => {
  const I = (k = 1, t = [0, 0, 0]) => new Float32Array([k, 0, 0, 0, 0, k, 0, 0, 0, 0, k, 0, ...t, 1]);
  it('coloca el ojo con la matriz del tramo y lo refleja al otro lado', () => {
    const a = eyeFrame(I(2, [1, 5, 3]), 0, [0.1, 0.5, 0.2], 1), b = eyeFrame(I(2, [1, 5, 3]), 0, [0.1, 0.5, 0.2], -1);
    expect([a.x, a.y, a.z].map((v) => +v.toFixed(3))).toEqual([1.2, 6, 3.4]);
    expect(b.x).toBeCloseTo(0.8, 5);
    expect(a.k).toBeCloseTo(2, 5);
    expect([a.rx, b.rx]).toEqual([1, -1]);
    expect(a.fz).toBeCloseTo(1, 5);
  });
  it('sin ojos en una cabeza cortada', () => { const m = I(); m[15] = 0; expect(eyeFrame(m, 0, EYES.zombie.p, 1)).toBeNull(); expect(eyeFrame(null, 0, EYES.zombie.p, 1)).toBeNull(); });
});

describe('noche en la Mesa AR', () => {
  it('se cuela en los materiales del mundo una sola vez y todos comparten los mismos números', () => {
    const T = { ShaderChunk: { fog_pars_fragment: 'A', fog_fragment: 'B' }, ShaderLib: { lambert: { uniforms: {} } }, Vector3: THREE.Vector3, Vector4: THREE.Vector4, UniformsUtils: THREE.UniformsUtils }, N = arNight(T);
    expect(T.ShaderChunk.fog_fragment.startsWith('B')).toBe(true); expect(T.ShaderChunk.fog_fragment).toContain('NUM_CLIPPING_PLANES > 6'); const once = T.ShaderChunk.fog_fragment; arNight(T); expect(T.ShaderChunk.fog_fragment).toBe(once);
    const a = THREE.UniformsUtils.clone(T.ShaderLib.lambert.uniforms); N.set({ look: LOOKS[0], base: 3, focus: [1, 4, 2], time: 5, fog: 1, glow: 1, lamps: [[2, 5, 2, 1]], hit: { p: [1, 5, 1], c: [1, 0.2, 0.1], k: 1 } });
    expect(a.srN.value.x).toBe(3); expect(a.srN.value.w).toBe(1); expect(a.srLC.value[0].x).toBeGreaterThan(0); expect(a.srLP.value[1].x).toBe(1); expect(a.srLP.value[2].x).toBe(2);
    N.set(null); expect(a.srN.value.w).toBe(0);
  });
  it('sin niebla (deslizador a 0) no queda niebla, pero sigue siendo de noche', () => { const N = arNight({ ShaderChunk: { fog_pars_fragment: '', fog_fragment: '' }, ShaderLib: { lambert: { uniforms: {} } }, Vector3: THREE.Vector3, Vector4: THREE.Vector4 }); N.set({ look: LOOKS[2], base: 0, focus: [0, 0, 0], time: 0, fog: 0, glow: 1, lamps: [] }); expect(N.u.srN.value.z).toBe(0); expect(N.u.srNw.value.z).toBe(0); expect(N.u.srN.value.w).toBe(1); });
});

describe('faroles', () => {
  const L = Array.from({ length: 40 }, (_, i) => [Math.sin(i * 2.4) * (3 + i * 0.6), 1.5, Math.cos(i * 2.4) * (3 + i * 0.6), 1]);
  it('nunca pasa del número pedido y los más cercanos van primero', () => {
    for (const n of [1, 3, 5]) expect(pickLamps(L, 0, 0, n).length).toBeLessThanOrEqual(n);
    expect(pickLamps(null, 0, 0, 3)).toEqual([]);
  });
  it('andando, la luz de ningún farol salta de golpe', () => {
    let prev = null, worst = 0;
    for (let x = -14; x < 14; x += 0.05) {
      const now = new Map(pickLamps(L, x, x * 0.3, 3).map(({ L: l, k }) => [l, k]));
      if (prev) for (const l of new Set([...prev.keys(), ...now.keys()])) worst = Math.max(worst, Math.abs((prev.get(l) || 0) - (now.get(l) || 0)));
      prev = now;
    }
    expect(worst).toBeLessThan(0.08);
  });
});

describe('ajustes y niveles', () => {
  it('los ajustes raros vuelven a su sitio', () => {
    expect(normalizeMist(null)).toEqual({ fog: 1, glow: 1 });
    expect(normalizeMist({ fog: 9, glow: -3 })).toEqual({ fog: 2, glow: 0 });
    expect(normalizeMist({ fog: 'x', glow: null })).toEqual({ fog: 1, glow: 1 });
  });
  it('cuanta menos calidad, menos trabajo', () => {
    for (let q = 1; q < 3; q++) { expect(LEVELS[q].steps).toBeGreaterThan(LEVELS[q - 1].steps); expect(LEVELS[q].fog).toBeLessThan(LEVELS[q - 1].fog); expect(LEVELS[q].bloom).toBeGreaterThan(LEVELS[q - 1].bloom); }
    expect(LEVELS[0].bloom).toBe(0);
  });
  it('solo las islas de los cerezos llevan niebla de día: clara, sin oscurecer y rebosando por los bordes', () => {
    expect(LOOKS.map((_, i) => isDay(i))).toEqual([false, true, false, false, false]); expect(isDay(9)).toBe(false);
    expect(LOOKS[1].amb).toEqual([1, 1, 1]); expect(Math.min(...LOOKS[1].fog)).toBeGreaterThan(0.85); expect(LOOKS[1].fog[0]).toBeGreaterThan(LOOKS[1].fog[2] + 0.15); /* de atardecer: clara y melocotón */ expect(LOOKS[1].fall).toBeGreaterThan(0);
  });
  it('en la Mesa AR, la niebla de día avisa a los materiales de que no oscurezcan', () => { const C = { fog_pars_fragment: '', fog_fragment: '' }, N = arNight({ ShaderChunk: C, ShaderLib: { lambert: { uniforms: {} } }, Vector4: THREE.Vector4, Vector3: THREE.Vector3 }), q = { base: 0, focus: [0, 0, 0], time: 0, fog: 1, glow: 1, lamps: [] }; N.set({ ...q, look: LOOKS[1] }); expect(N.u.srN.value.w).toBe(2); N.set({ ...q, look: LOOKS[0] }); expect(N.u.srN.value.w).toBe(1); expect(C.fog_fragment).toContain('srN.w<1.5'); });
  it('hay un aspecto para cada mapa', () => { expect(LOOKS.length).toBe(5); for (const l of LOOKS) for (const v of [...l.amb, ...l.fog, ...l.moon, l.dens, l.h, l.thin]) expect(v).toBeGreaterThan(0); });
  it('arriba, lejos de la niebla, queda un velo fino que crece con la altura y tiene tope', () => {
    for (const l of LOOKS) { expect(veilAt(l, 0)).toBe(l.thin); expect(veilAt(l, 2)).toBe(l.thin); expect(veilAt(l, -3)).toBe(l.thin); expect(veilAt(l, 6)).toBeGreaterThan(l.thin); expect(veilAt(l, 40)).toBe(veilAt(l, 20)); }
    /* el rōnin, a 14 m de la cámara, se sigue viendo limpio */
    for (const l of LOOKS) expect(Math.exp(-l.dens * veilAt(l, 40) * 14)).toBeGreaterThan(0.75);
  });
  it('el ruido se repite sin costuras y usa casi todo el margen', () => {
    const N = 32, d = noise3(N), at = (x, y, z) => d[z * N * N + y * N + x];
    let seam = 0, inner = 0;
    for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) { seam = Math.max(seam, Math.abs(at(N - 1, a, b) - at(0, a, b)), Math.abs(at(a, b, N - 1) - at(a, b, 0))); inner = Math.max(inner, Math.abs(at(15, a, b) - at(16, a, b)), Math.abs(at(a, b, 15) - at(a, b, 16))); }
    expect(seam).toBeLessThanOrEqual(Math.max(inner * 1.6, 60));
    expect(Math.max(...d) - Math.min(...d)).toBeGreaterThan(120);
  });
});
