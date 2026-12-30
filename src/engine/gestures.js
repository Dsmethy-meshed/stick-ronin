/* Stick Rōnin 3D — posturas de carga de las armas cuerpo a cuerpo (SRGES, 25 dic 2026). Lógica pura: la usan index.html y editor.html para que se vea igual.
 * Son animaciones sin golpes («arma:cg»): el daño, el ritmo y el movimiento los sigue poniendo el juego. Diseño: 02-DOCS/wiki/ftd/armas-exageradas.md */
import { mix as layers, LAYER } from './anim-sample.js';
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/* kind: clase de carga del arma (WT.charge) · from: segundos de carga desde los que se ve · h: segundo en que está a tope; de ahí al final de la animación se repite
 * run: a cuánto te deja andar el juego mientras cargas (m/s): solo lo usa el editor en «Corriendo»; verify-editor-corriendo.mjs lo comprueba
 * mode: hold = va y vuelve (tembleque) · cycle = vuelve a empezar la vuelta · turn = una vuelta entera de la animación por cada vuelta del giro · once = una vez */
export const CFG = {
  katana: { kind: 'iai', run: 1.1, from: 0.12, h: 1.5, mode: 'hold' }, maza: { kind: 'slam', run: 1.1, from: 0.1, h: 1, mode: 'hold' }, tekko: { kind: 'slam', run: 1.1, from: 0.1, h: 1, mode: 'hold' }, kudaki: { kind: 'slam', run: 1.1, from: 0.1, h: 1, mode: 'hold' },
  ryusui: { kind: 'iai', run: 1.1, from: 0.12, h: 1.5, mode: 'hold' },
  odachi: { kind: 'cleave', run: 1.1, from: 0.1, h: 1.2, mode: 'hold' }, nito: { kind: 'demon', run: 8.6, from: 0.2, h: 0.2, mode: 'cycle' }, naginata: { kind: 'spin', run: 3.2, from: 0.25, mode: 'turn' },
  kusarigama: { kind: 'whirl', run: 3.4, from: 0, mode: 'turn' }, kama: { kind: 'aim', run: 2.2, from: 0.1, h: 0.9, mode: 'hold' },
  dive: { h: 0.75, mode: 'hold' }, once: { mode: 'once' },
};
export const FADE = { in: 0.1, out: 0.17, cut: 0.05, leg: 0.11 };
export const SLOTS = {
  'katana:cg': 'Katana · cargar (mantener)', 'ryusui:cg': 'Katana Ryūsui · cargar (mantener)', 'maza:cg': 'Kanabō · cargar (mantener)', 'tekko:cg': 'Tekkō · cargar (mantener)', 'kudaki:cg': 'Tekkō Kudaki · cargar (mantener)', 'odachi:cg': 'Ōdachi · cargar (mantener)', 'nito:cg': 'Nitō · lluvia de tajos (mantener)',
  'naginata:cg': 'Naginata · giro (mantener)', 'kusarigama:cg': 'Kusarigama · torbellino (mantener)', 'kama:cg': 'Kama · cargar (mantener)', 'kama:su': 'Kama · lanzar las dos hoces', 'odachi:dv': 'Ōdachi · caer en picado desde alto', 'odachi:dl': 'Ōdachi · clavarla al caer',
};
/* instante de la animación. t: segundos de carga, o vueltas dadas si mode es turn */
export function time(c, t, dur) {
  if (c.mode === 'turn') return (((t % 1) + 1) % 1) * dur;
  const h = Math.min(c.h || 0, dur), L = dur - h; if (t <= h || L < 0.02 || c.mode === 'once') return clamp(t, 0, dur);
  if (c.mode === 'cycle') return h + ((t - h) % L);
  const q = (t - h) % (2 * L); return h + (q < L ? q : 2 * L - q);
}
/* 0 quieto .. 1 andando: entonces las piernas son las de andar */
export const still = (sp) => { const t = clamp((sp - 0.3) / 1.2, 0, 1); return t * t * (3 - 2 * t); };
const LEG = { pel: 1, fL: 1, fR: 1, kL: 1, kR: 1 };
/* mezcla con la carrera (k: still). El tronco se coloca encima de la cadera ya mezclada: ni se estira ni se encoge. g.ry: giro del cuerpo, que se va al andar para que los pies vayan hacia donde vas */
export function mix(base, g, L, w, k) {
  L = { ...LAYER, ...L }; const pel = lp3(base.p.pel, g.p.pel, w * (1 + (L.pel - 1) * k)), d = [pel[0] - g.p.pel[0], pel[1] - g.p.pel[1], pel[2] - g.p.pel[2]], mv = (o) => { const r = {}; for (const j in o) r[j] = LEG[j] || !o[j] ? o[j] : [o[j][0] + d[0] * w, o[j][1] + d[1] * w, o[j][2] + d[2] * w]; return r; };
  const M = layers(base, { ...g, p: mv(g.p), ext: g.ext ? mv(g.ext) : null }, L, w, k); return { ...M, ry: (g.ry || 0) * w * (1 - k) };
}
if (typeof window !== 'undefined') window.SRGES = { CFG, FADE, SLOTS, time, still, mix };
