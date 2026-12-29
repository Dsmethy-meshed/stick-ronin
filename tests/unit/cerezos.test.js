import { describe, it, expect, vi } from 'vitest';
/* cuentan mucho: con el equipo cargado pasan de los 5 s que da vitest */
vi.setConfig({ testTimeout: 60000 });
import { readFileSync } from 'node:fs';
import { build, KIT } from '../../src/engine/cerezos.js';
import { createWorld } from '../../src/engine/physics.js';

const L = build();
const G = { x0: -40.5, x1: 40.5, z0: -40.5, z1: 40.5, y0: -1, y1: 0 };
const B = [G, ...L.boxes];
const W = createWorld(() => B, () => G, () => 39);
W.navTo(L.start[0], L.start[1], L.start[2], 200000);
const casillas = [];
for (let x = -38.75; x < 39; x += 0.5) for (let z = -38.75; z < 39; z += 0.5) if (L.inside(x, z, 0.3)) casillas.push([x, z]);

describe('Islas de los cerezos: trazado', () => {
  it('es un mapa de 78 × 78 m con cuatro islas y sale igual cada vez', () => {
    expect(L.bound).toBe(39);
    expect(L.isles.length).toBe(4);
    const M = build();
    expect(M.boxes.length).toBe(L.boxes.length);
    expect(JSON.stringify(M.P.map((p) => [p.n, p.x, p.y, p.z]))).toBe(JSON.stringify(L.P.map((p) => [p.n, p.x, p.y, p.z])));
  });

  it('toda la tierra tiene suelo que pisar a la altura que dice el trazado', () => {
    expect(casillas.length).toBeGreaterThan(8000);
    const sin = casillas.filter(([x, z]) => {
      const y = L.floorAt(x, z);
      return !L.boxes.some((b) => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && Math.abs(b.y1 - y) < 0.36);
    });
    expect(sin).toEqual([]);
  });

  it('entre islas no hay nada debajo: el vacío es de verdad', () => {
    let v = 0;
    for (let x = -38; x <= 38; x += 1) for (let z = -38; z <= 38; z += 1) {
      if (L.boxes.some((b) => x >= b.x0 - 0.5 && x <= b.x1 + 0.5 && z >= b.z0 - 0.5 && z <= b.z1 + 0.5)) continue;
      v++;
      expect(L.floorAt(x, z)).toBe(0);
    }
    expect(v).toBeGreaterThan(400);
    expect(L.voidY).toBeLessThan(L.base - 3);
  });
});

describe('Islas de los cerezos: caminos', () => {
  it('a todo sitio donde aparece algo se llega andando desde el principio, en las cuatro islas', () => {
    const por = L.isles.map(() => 0);
    const malos = [];
    for (const [x, z, y] of L.safe) {
      por[L.isle(x, z)]++;
      if (!W.navNext(x, y, z)) malos.push([x, z, y]);
    }
    expect(malos).toEqual([]);
    for (const n of por) expect(n).toBeGreaterThan(40);
  });

  it('también a los dos balcones, los muelles y el barco', () => {
    for (const [x, y, z] of [[-34, 16, -20], [-20, 22, -11], [0, 10, -26], [-12, 10, -27], [-7, 9.7, -31.4]]) expect(W.navNext(x, y, z), [x, y, z].join()).toBeTruthy();
  });

  it('los puentes llegan a ras del suelo, sin bordillo que pare a quien cruza por el lado', () => {
    /* por cada punto del puente: el pie está sobre el tablón más alto que toca; la tierra que ya roza no puede quedar más de 5 cm por encima (es lo que salva el motor) */
    const r = 0.25, mal = [], deck = L.boxes.filter((b) => b.bridge), land = L.boxes.filter((b) => b.land);
    const toca = (b, x, z) => x + r > b.x0 && x - r < b.x1 && z + r > b.z0 && z - r < b.z1;
    for (const d of deck) for (let x = d.x0; x <= d.x1; x += 0.08) for (let z = d.z0; z <= d.z1; z += 0.08) {
      const y = Math.max(...deck.filter((b) => toca(b, x, z)).map((b) => b.y1));
      const t = land.filter((b) => toca(b, x, z) && b.y1 - y > 0.05 && b.y1 - y < 0.6)[0];
      if (t) mal.push([+x.toFixed(2), +z.toFixed(2), +(t.y1 - y).toFixed(3)]);
    }
    expect(mal).toEqual([]);
  });

  it('el principio y los sitios de aparición tienen tierra alrededor', () => {
    expect(L.depth(L.start[0], L.start[2])).toBeGreaterThan(1.5);
    for (const [x, z] of L.safe) expect(L.inside(x, z, 0.4)).toBe(true);
  });
});

describe('Islas de los cerezos: piezas', () => {
  it('ninguna pieza se mete en otra', () => {
    const own = L.P.filter((p) => p.own.length && !['valla', 'baranda', 'poste_puente'].includes(p.n));
    const mal = [];
    for (let i = 0; i < own.length; i++) for (let j = i + 1; j < own.length; j++) if (own[i].own.some((a) => own[j].own.some((b) => a.x0 < b.x1 - 0.02 && a.x1 > b.x0 + 0.02 && a.z0 < b.z1 - 0.02 && a.z1 > b.z0 + 0.02 && a.y0 < b.y1 - 0.05 && a.y1 > b.y0 + 0.05))) mal.push([own[i].n, own[i].x, own[i].z, own[j].n, own[j].x, own[j].z]);
    expect(mal).toEqual([]);
  });

  it('no quedan pasos de 45 a 75 cm entre piezas: el camino los da por buenos y los jefes no caben', () => {
    const P = L.P.filter((p) => p.own.length && !['valla', 'baranda', 'poste_puente'].includes(p.n)), mal = [];
    for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
      let m = 9;
      for (const a of P[i].own) for (const b of P[j].own) {
        const y = Math.max(a.y0, b.y0);
        if (a.st || b.st || Math.min(a.y1, b.y1) - y < 0.4 || y > Math.max(P[i].y, P[j].y) + 1.5) continue;
        m = Math.min(m, Math.hypot(Math.max(0, a.x0 - b.x1, b.x0 - a.x1), Math.max(0, a.z0 - b.z1, b.z0 - a.z1)));
      }
      if (m > 0.45 && m < 0.75) mal.push([P[i].n, P[i].x, P[i].z, P[j].n, P[j].x, P[j].z, +m.toFixed(2)]);
    }
    expect(mal).toEqual([]);
  });

  it('todas las piezas colocadas están en el archivo de modelos, y sin mallas vacías', () => {
    const f = readFileSync(new URL('../../models/cerezos/cerezos.glb', import.meta.url));
    const j = JSON.parse(f.subarray(20, 20 + f.readUInt32LE(12)).toString('utf8'));
    const hay = new Set(j.nodes.map((n) => n.name.split('~')[0]));
    const faltan = [...new Set(L.P.map((p) => p.n))].filter((n) => !hay.has(n));
    expect(faltan).toEqual([]);
    for (const m of j.meshes) for (const p of m.primitives) expect(j.accessors[p.attributes.POSITION].count, m.name).toBeGreaterThan(8);
    expect(f.length).toBeLessThan(5e6);
    expect(Object.keys(KIT).length).toBeGreaterThan(20);
  });
});

/* 29 dic 2026, Daniel: «hay molinos de agua que no dan al agua, están al lado y giran, no tienen sentido» */
describe('Islas de los cerezos: molinos y huertos', () => {
  it('cada rueda está dentro de un arroyo, moja las palas y tiene una cascada que le cae encima', () => {
    expect(L.wheels.length).toBe(2);
    for (const w of L.wheels) {
      const b = L.brooks.find((q) => w.x - 0.6 > q.x0 && w.x + 0.6 < q.x1 && w.z > q.z0 && w.z < q.z1 && Math.abs(q.y - w.y) < 1.3);
      expect(b, `rueda en z ${w.z}`).toBeTruthy();
      const hondo = b.y - (w.y - 1.27);
      expect(hondo).toBeGreaterThan(0.1); expect(hondo).toBeLessThan(0.5);
      expect(L.falls.some((f) => Math.abs(f.x - w.x) < 0.8 && Math.abs(f.z - w.z) < 2 && f.y1 > w.y && f.y0 < w.y)).toBe(true);
      expect(L.P.some((p) => p.n === 'molino' && p.y === w.y - 0.8 && Math.abs(p.x - w.x) < 3 && Math.abs(p.z - w.z) < 0.5)).toBe(true);
    }
    expect(L.P.filter((p) => p.n === 'rueda').length).toBe(L.wheels.length); // ninguna rueda suelta
  });
  it('cada planta está en su bancal, en tierra que se pisa, y se llega andando a todas', () => {
    const camas = L.P.filter((p) => p.n === 'bancal' || p.n === 'arrozal');
    expect(camas.length).toBe(L.beds); expect(L.beds).toBe(8); expect(L.crops.length).toBe(135);
    for (const c of L.crops) {
      expect(camas.some((p) => Math.abs(p.x - c.x) < 1.75 && Math.abs(p.z - c.z) < 1.75 && Math.abs(p.y - c.y) < 0.2), `${c.k} ${c.x} ${c.z}`).toBe(true);
      expect(Math.abs(W.groundAt(c.x, c.y + 0.6, c.z) - c.y)).toBeLessThan(0.2);
      expect(W.boxAt(c.x - 0.1, c.y + 0.12, c.z - 0.1, c.x + 0.1, c.y + 1, c.z + 0.1), `${c.k} tapada`).toBeFalsy();
    }
    expect(new Set(L.crops.map((c) => `${c.x.toFixed(2)},${c.z.toFixed(2)}`)).size).toBe(135);
  });
});
