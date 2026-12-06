import { describe, it, expect } from 'vitest';
import {
  SEGS,
  TEX_WIDTH,
  bakeFrameMatrices,
  buildCrowdAtlas,
  createCrowd,
} from '../../src/engine/gpu-crowd.js';

const MOCK_RIG = {
  RJ: [
    [0.002, 0.8424, 0.0176],
    [0.002, 0.7643, -0.0215],
    [0.002, 0.612, -0.0176],
    [0.0016, 0.4986, -0.0097],
    [0.2518, 0.7213, -0.0254],
    [0.3739, 0.7158, -0.0168],
    [-0.2479, 0.7213, -0.0254],
    [-0.3739, 0.7158, -0.0162],
    [0.0878, 0.2528, -0.0098],
    [0.1191, 0.0537, -0.0215],
    [-0.0839, 0.2528, -0.0098],
    [-0.1152, 0.0537, -0.0215],
  ],
  roots: {
    '1-4': [0.0996, 0.733, -0.0254],
    '1-6': [-0.0957, 0.733, -0.0254],
    '3-8': [0.0488, 0.4636, -0.0137],
    '3-10': [-0.0449, 0.4636, -0.0137],
  },
  K: 1.96,
  smin: 0.65,
  smax: 1.6,
};

function sampleZombiePose(ph, variant) {
  const s = Math.sin(ph);
  const c = Math.cos(ph);
  const lift = variant === 0 ? 1.35 : 0.95;
  return [
    [0, 1.5, 0.3],
    [0, 1.38, 0.2],
    [0, 1.15, 0.1],
    [0, 0.9, 0],
    [0.22, lift, 0.35 + s * 0.1],
    [0.2, lift, 0.6],
    [-0.22, lift, 0.35 - s * 0.1],
    [-0.2, lift, 0.6],
    [0.15, 0.48, 0.12 + s * 0.15],
    [0.15, Math.max(0, c) * 0.12, s * 0.3],
    [-0.15, 0.48, 0.12 - s * 0.15],
    [-0.15, Math.max(0, -c) * 0.12, -s * 0.3],
  ];
}

describe('SRCrowd GPU Bone Animation Texture (BAT)', () => {
  it('bakes 11 finite rigid matrices per frame into a 44×(frames*variants) RGBA Float atlas', () => {
    const atlas = buildCrowdAtlas(MOCK_RIG, sampleZombiePose, 32, 2);
    expect(SEGS.length).toBe(11);
    expect(atlas.width).toBe(44);
    expect(atlas.height).toBe(64);
    expect(atlas.data).toBeInstanceOf(Float32Array);
    expect(atlas.data.length).toBe(44 * 64 * 4);

    // Every single baked float must be finite, and every 4x4 matrix must have [3][3] === 1
    for (let i = 0; i < atlas.data.length; i++) {
      expect(Number.isFinite(atlas.data[i])).toBe(true);
    }
    for (let row = 0; row < 64; row++) {
      for (let seg = 0; seg < 11; seg++) {
        const off = (row * 44 * 4) + seg * 16;
        expect(atlas.data[off + 15]).toBe(1);
      }
    }
  });

  it('produces distinct limb transforms across walk cycle frames and variants', () => {
    const out0 = new Float32Array(TEX_WIDTH * 4);
    const out1 = new Float32Array(TEX_WIDTH * 4);
    bakeFrameMatrices(MOCK_RIG, sampleZombiePose(0, 0), out0, 0);
    bakeFrameMatrices(MOCK_RIG, sampleZombiePose(Math.PI * 0.5, 0), out1, 0);

    // Left lower leg (seg 8) translation should move along stride
    const diff = Math.abs(out0[8 * 16 + 14] - out1[8 * 16 + 14]);
    expect(diff).toBeGreaterThan(0.05);
  });

  it('supports 300+ instanced zombies in 1 single InstancedMesh draw call and disables outline on massive hordes', () => {
    const addedToScene = [];
    const mockScene = {
      add: (o) => addedToScene.push(o),
      remove: () => {},
    };
    const mockGeo = () => ({
      attrs: { zmSeg: { count: 396 } },
      clone() { return mockGeo(); },
      getAttribute(k) { return this.attrs[k] || null; },
      setAttribute(k, v) { this.attrs[k] = v; },
      deleteAttribute(k) { delete this.attrs[k]; },
      dispose() {},
    });
    const mockTHREE = {
      NoColorSpace: 'none',
      NearestFilter: 1,
      RGBAFormat: 1,
      FloatType: 1,
      DoubleSide: 2,
      BackSide: 1,
      DynamicDrawUsage: 1,
      Color: class { constructor(r = 1, g = 1, b = 1) { this.r = r; this.g = g; this.b = b; } },
      DataTexture: class { constructor(d, w, h) { this.data = d; this.width = w; this.height = h; } },
      InstancedBufferAttribute: class {
        constructor(arr, itemSize) { this.array = arr; this.itemSize = itemSize; }
        setUsage() {}
      },
      MeshLambertMaterial: class {
        constructor(p) { Object.assign(this, p); this.emissive = { setScalar() {} }; }
      },
      InstancedMesh: class {
        constructor(g, m, cap) {
          this.geometry = g;
          this.material = m;
          this.count = 0;
          this.visible = false;
          this.instanceMatrix = { array: new Float32Array(cap * 16), setUsage() {}, needsUpdate: false };
        }
      },
    };
    const mockZM = {
      ready: true,
      RJ: MOCK_RIG.RJ,
      roots: [null, null, null, MOCK_RIG.roots['1-4'], null, MOCK_RIG.roots['1-6'], null, MOCK_RIG.roots['3-8'], null, MOCK_RIG.roots['3-10'], null],
      K: 1.96,
      smin: 0.65,
      smax: 1.6,
      parts: [{ g: mockGeo() }, { g: mockGeo() }, { g: mockGeo() }],
    };

    const crowd = createCrowd({ THREE: mockTHREE, scene: mockScene, ZM: mockZM, maxInstances: 320 });
    expect(crowd.tryInit(sampleZombiePose)).toBe(true);
    expect(crowd.ready).toBe(true);
    expect(crowd.stats().lodLevel).toBe(2);

    crowd.begin(1.5, true);
    for (let i = 0; i < 300; i++) {
      expect(crowd.add(i * 0.2, 0, -15, i * 0.1, 1, i * 0.3, 0, i % 2, { r: 0.2, g: 0.2, b: 0.2 })).toBe(true);
    }
    crowd.end();

    expect(crowd.count).toBe(300);
    expect(addedToScene.length).toBe(2); // main InstancedMesh + BackSide outline InstancedMesh
    expect(addedToScene[0].count).toBe(300);
    expect(addedToScene[0].visible).toBe(true);
    // Above 140 crowd zombies, outline auto-disables to halve mobile GPU fill-rate
    expect(addedToScene[1].visible).toBe(false);
  });
});
