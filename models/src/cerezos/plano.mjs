/* Saca el plano de las Islas de los cerezos (src/engine/cerezos.js) para que Blender haga el terreno con las mismas medidas.
   Uso: node models/src/cerezos/plano.mjs  -> models/src/cerezos/.build/plano.json (no va al repositorio) */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, CUTS, CUTD, KIT, TREE } from '../../../src/engine/cerezos.js';
const out = path.join(path.dirname(fileURLToPath(import.meta.url)), '.build');
fs.mkdirSync(out, { recursive: true });
const L = build();
fs.writeFileSync(path.join(out, 'plano.json'), JSON.stringify({
  isles: L.isles, cuts: CUTS, cutd: CUTD, kit: KIT, tree: TREE, bridges: L.bridges.map((b) => ({ id: b.id, a: b.a, b: b.b })),
  boxes: L.boxes.filter((b) => !b.land && !b.bridge).map((b) => [b.x0, b.x1, b.z0, b.z1, b.y0, b.y1]),
  falls: L.falls, P: L.P.map((p) => ({ n: p.n, x: p.x, y: p.y, z: p.z, r: p.r, ry: p.ry, rx: p.rx, s: p.s })),
}));
console.log('plano.json', L.isles.length, 'islas', L.P.length, 'piezas');
