/* Talismanes de papel (26 dic 2026, ficha 02-DOCS/wiki/ftd/talismanes-papel.md), sacados de las láminas de Daniel.
   La forma la da el dios de la bendición de ataque (sin dios, la rareza); el borde, la rareza; la estela, el color de la bendición. La legendaria Divina es un fénix de oro y la Terrorífica, un cuervo.
   Todas las figuras salen en una llamada de dibujo y sus estelas en otra. Solo dibujo: no toca daño, alcance ni ritmo.
   Ejes de una figura: x = ala derecha, y = arriba, z = hacia delante; mide 1 de punta a punta. */

/* caras: [color, parte, a, b, c]. color: 0 papel · 1 acento · 2 claro · 3 blanco (dientes, ojos) · 4 oscuro. parte: 0 fija · 1 ala · 2 cola (de lado a lado) · 3 mandíbula */
const both = (L) => L.flatMap((t) => [t, [t[0], t[1], ...t.slice(2).map(([x, y, z]) => [-x, y, z])]]);
const mk = (sides, mid = []) => [...both(sides), ...mid].map(([c, part, ...v]) => ({ c, part, v }));
/* cuerpo de pájaro: rombo de papel con quilla. w: medio ancho, f/b: hasta dónde llega por delante y por detrás */
const body = (w, f, b, y = 0.05) => [[2, 0, [0, y, f], [w, 0, 0.02], [0, y, b]], [0, 0, [0, y, f], [w, 0, 0.02], [0, -0.07, 0]], [1, 0, [0, y, b], [w, 0, 0.02], [0, -0.07, 0]]];
/* cuello y cabeza que asoman por delante, vistos también desde arriba */
const neck = (w, z0, y1, z1, c = 0) => [[c, 0, [0, 0.03, z0], [w, 0, z0 - 0.02], [0, y1, z1]], [1, 0, [0, y1, z1], [w * 0.95, y1 - 0.045, z1 - 0.05], [0, y1 - 0.05, z1 + 0.15]]];

export const SHAPES = {
  /* avión de papel */
  avion: mk([[0, 0, [0, 0.03, 0.5], [0.34, 0.08, -0.4], [0.05, 0.02, -0.4]], [1, 0, [0, 0.03, 0.5], [0.05, 0.02, -0.4], [0, -0.13, -0.4]], [2, 0, [0, 0.03, 0.5], [0.34, 0.08, -0.4], [0.37, 0.15, -0.34]]]),
  /* grulla de papiroflexia */
  grulla: mk([...body(0.09, 0.2, -0.2), ...neck(0.045, 0.14, 0.2, 0.42), [0, 0, [0, 0.03, -0.13], [0.05, 0, -0.15], [0, 0.2, -0.5]],
    [0, 1, [0.05, 0.02, 0.17], [0.28, 0.06, 0.01], [0.05, 0.02, -0.16]], [2, 1, [0.05, 0.02, 0.17], [0.5, 0.1, -0.1], [0.28, 0.06, 0.01]], [0, 1, [0.05, 0.02, -0.16], [0.28, 0.06, 0.01], [0.5, 0.1, -0.1]]]),
  /* Raijin: golondrina de alas en flecha y cola partida */
  golondrina: mk([...body(0.09, 0.3, -0.24), [1, 0, [0, 0.05, 0.3], [0.045, 0.01, 0.2], [0, 0, 0.45]], [1, 0, [0, 0.02, -0.16], [0.05, 0.01, -0.12], [0.17, 0.04, -0.56]],
    [2, 1, [0.04, 0.03, 0.22], [0.27, 0.07, 0.12], [0.16, 0.04, -0.06]], [0, 1, [0.27, 0.07, 0.12], [0.5, 0.08, -0.3], [0.16, 0.04, -0.06]], [1, 1, [0.04, 0.03, 0.22], [0.16, 0.04, -0.06], [0.04, 0.02, -0.12]], [1, 1, [0.27, 0.07, 0.12], [0.42, 0.09, -0.02], [0.5, 0.08, -0.3]]]),
  /* Fūjin: grulla de alas largas, abiertas hacia delante, con las puntas dobladas por el viento */
  viento: mk([...body(0.08, 0.2, -0.2), ...neck(0.04, 0.14, 0.17, 0.44), [0, 0, [0, 0.03, -0.13], [0.09, 0, -0.17], [0, 0.12, -0.52]],
    [2, 1, [0.05, 0.02, 0.15], [0.3, 0.09, 0.16], [0.24, 0.05, -0.06]], [0, 1, [0.05, 0.02, 0.15], [0.24, 0.05, -0.06], [0.05, 0.02, -0.17]], [0, 1, [0.3, 0.09, 0.16], [0.5, 0.05, 0.04], [0.24, 0.05, -0.06]], [1, 1, [0.5, 0.05, 0.04], [0.47, 0.13, -0.2], [0.3, 0.06, -0.03]]]),
  /* Kagutsuchi: ave de fuego, plumas en punta y cola de llama */
  ascua: mk([...body(0.09, 0.22, -0.2), ...neck(0.045, 0.16, 0.12, 0.38), [2, 0, [0, 0.13, 0.36], [0.03, 0.12, 0.32], [0.07, 0.26, 0.2]],
    [0, 1, [0.05, 0.02, 0.18], [0.36, 0.08, 0.16], [0.2, 0.05, -0.04]], [2, 1, [0.36, 0.08, 0.16], [0.5, 0.12, -0.06], [0.26, 0.06, 0.03]], [1, 1, [0.26, 0.06, 0.03], [0.4, 0.09, -0.22], [0.17, 0.04, -0.07]], [0, 1, [0.05, 0.02, 0.18], [0.2, 0.05, -0.04], [0.05, 0.02, -0.15]], [1, 1, [0.17, 0.04, -0.07], [0.24, 0.05, -0.3], [0.05, 0.02, -0.15]],
    [1, 2, [0.02, 0.02, -0.15], [0.09, 0.02, -0.26], [0.17, 0.06, -0.55]], [2, 2, [0, 0.03, -0.15], [0.06, 0.02, -0.3], [0, 0.07, -0.66]]]),
  /* Yuki-onna: grulla de hielo, alas de esquirlas y cola en abanico */
  hielo: mk([...body(0.09, 0.2, -0.18), ...neck(0.045, 0.14, 0.2, 0.4), [2, 0, [0, 0.2, 0.38], [0.025, 0.18, 0.34], [0.09, 0.36, 0.3]],
    [2, 1, [0.05, 0.02, 0.17], [0.5, 0.13, 0.12], [0.2, 0.05, 0.02]], [0, 1, [0.05, 0.02, 0.1], [0.46, 0.09, -0.12], [0.14, 0.04, -0.07]], [1, 1, [0.05, 0.02, 0], [0.31, 0.06, -0.31], [0.05, 0.02, -0.15]],
    [0, 0, [0, 0.03, -0.12], [0.05, 0.02, -0.14], [0.04, 0.16, -0.52]], [2, 0, [0.03, 0.02, -0.12], [0.08, 0.01, -0.12], [0.2, 0.11, -0.45]]]),
  /* Hachiman: pez de guerra con la boca llena de dientes. Va de perfil hacia la cámara (side) */
  piranha: mk([[0, 0, [0, 0.17, 0.06], [0.1, 0.03, 0.1], [0, 0.07, 0.46]], [2, 0, [0, 0.17, 0.06], [0.1, 0.03, 0.1], [0, 0.03, -0.3]], [1, 0, [0, -0.17, 0.02], [0.1, 0.03, 0.1], [0, 0.03, -0.3]], [2, 0, [0, 0.07, 0.46], [0.1, 0.03, 0.1], [0.05, 0.0, 0.2]], [4, 0, [0.02, -0.01, 0.2], [0.02, 0.06, 0.42], [0.02, -0.12, 0.34]],
    [0, 3, [0.05, 0.0, 0.2], [0, -0.17, 0.06], [0, -0.14, 0.38]], [1, 3, [0.05, 0.0, 0.2], [0.1, 0.02, 0.09], [0, -0.17, 0.06]],
    [3, 0, [0.03, 0.05, 0.42], [0.04, 0.035, 0.35], [0.03, -0.03, 0.4]], [3, 0, [0.04, 0.035, 0.35], [0.05, 0.02, 0.27], [0.04, -0.045, 0.32]], [3, 3, [0.02, -0.13, 0.37], [0.035, -0.1, 0.3], [0.03, -0.045, 0.36]], [3, 3, [0.035, -0.1, 0.3], [0.05, -0.05, 0.23], [0.04, -0.03, 0.28]],
    [4, 0, [0.065, 0.1, 0.25], [0.095, 0.075, 0.17], [0.075, 0.13, 0.14]], [3, 0, [0.075, 0.1, 0.225], [0.1, 0.085, 0.175], [0.085, 0.115, 0.17]], [1, 0, [0.1, 0.0, 0.05], [0.09, -0.02, -0.04], [0.17, -0.13, -0.1]]],
  [[1, 0, [0, 0.16, 0.1], [0, 0.31, -0.06], [0, 0.1, -0.13]], [1, 0, [0, -0.15, 0.0], [0, -0.27, -0.12], [0, -0.07, -0.15]], [0, 2, [0, 0.03, -0.26], [0, 0.24, -0.5], [0, 0.03, -0.41]], [1, 2, [0, 0.03, -0.26], [0, -0.17, -0.5], [0, 0.03, -0.41]]]),
  /* Tsukuyomi: murciélago con las alas en luna creciente */
  luna: mk([...body(0.075, 0.13, -0.16), [1, 0, [0.015, 0.05, 0.1], [0.065, 0.02, 0.06], [0.06, 0.13, 0.18]],
    [2, 1, [0.04, 0.02, 0.1], [0.27, 0.06, 0.05], [0.2, 0.04, -0.12]], [0, 1, [0.27, 0.06, 0.05], [0.44, 0.09, 0.14], [0.35, 0.06, -0.09]], [0, 1, [0.44, 0.09, 0.14], [0.5, 0.12, 0.42], [0.47, 0.08, 0.02]], [2, 1, [0.27, 0.06, 0.05], [0.35, 0.06, -0.09], [0.2, 0.04, -0.12]], [1, 1, [0.44, 0.09, 0.14], [0.47, 0.08, 0.02], [0.35, 0.06, -0.09]], [1, 1, [0.04, 0.02, 0.1], [0.2, 0.04, -0.12], [0.04, 0.02, -0.17]], [1, 1, [0.35, 0.06, -0.09], [0.31, 0.05, -0.24], [0.2, 0.04, -0.12]], [1, 1, [0.2, 0.04, -0.12], [0.15, 0.03, -0.29], [0.04, 0.02, -0.17]]]),
  /* Benzaiten: mariposa */
  mariposa: mk([[4, 0, [0, 0.04, 0.2], [0.022, 0, 0], [0, 0.03, -0.24]], [4, 0, [0.004, 0.04, 0.18], [0.022, 0.04, 0.17], [0.11, 0.12, 0.38]],
    [2, 1, [0.015, 0.02, 0.08], [0.27, 0.08, 0.36], [0.24, 0.05, 0.09]], [0, 1, [0.27, 0.08, 0.36], [0.5, 0.12, 0.27], [0.24, 0.05, 0.09]], [1, 1, [0.5, 0.12, 0.27], [0.42, 0.08, 0.01], [0.24, 0.05, 0.09]], [0, 1, [0.015, 0.02, 0.08], [0.24, 0.05, 0.09], [0.015, 0.02, -0.04]],
    [2, 1, [0.015, 0.02, -0.04], [0.24, 0.05, 0.03], [0.2, 0.04, -0.17]], [1, 1, [0.24, 0.05, 0.03], [0.34, 0.06, -0.2], [0.2, 0.04, -0.17]], [0, 1, [0.015, 0.02, -0.04], [0.2, 0.04, -0.17], [0.15, 0.03, -0.39]], [1, 1, [0.2, 0.04, -0.17], [0.34, 0.06, -0.2], [0.15, 0.03, -0.39]]]),
  /* Inari: zorro volador, orejas de punta y cola de abanico */
  zorro: mk([...body(0.09, 0.24, -0.18), [0, 0, [0, 0.13, 0.2], [0.1, 0.09, 0.2], [0, 0.05, 0.47]], [1, 0, [0.03, 0.12, 0.2], [0.1, 0.09, 0.19], [0.1, 0.29, 0.13]],
    [0, 1, [0.05, 0.02, 0.15], [0.33, 0.07, 0.13], [0.2, 0.05, -0.07]], [1, 1, [0.33, 0.07, 0.13], [0.5, 0.1, -0.05], [0.29, 0.06, 0]], [2, 1, [0.05, 0.02, 0.15], [0.2, 0.05, -0.07], [0.05, 0.02, -0.15]], [1, 1, [0.27, 0.06, 0.02], [0.35, 0.07, -0.22], [0.19, 0.05, -0.07]],
    [0, 2, [0.01, 0.03, -0.14], [0.06, 0.06, -0.42], [0.18, 0.06, -0.36]], [1, 2, [0.06, 0.06, -0.42], [0.18, 0.06, -0.36], [0.16, 0.1, -0.55]], [2, 2, [0.02, 0.02, -0.14], [0.18, 0.06, -0.36], [0.27, 0.04, -0.27]], [1, 2, [0.18, 0.06, -0.36], [0.27, 0.04, -0.27], [0.33, 0.07, -0.42]]]),
  /* legendaria: fénix de plumas largas */
  fenix: mk([...body(0.095, 0.24, -0.2), ...neck(0.05, 0.16, 0.2, 0.4), [2, 0, [0, 0.2, 0.38], [0.03, 0.18, 0.34], [0.05, 0.38, 0.24]], [1, 0, [0.02, 0.19, 0.36], [0.04, 0.17, 0.31], [0.14, 0.32, 0.2]],
    [2, 1, [0.05, 0.02, 0.19], [0.32, 0.1, 0.25], [0.2, 0.05, 0]], [0, 1, [0.32, 0.1, 0.25], [0.52, 0.16, 0.1], [0.3, 0.07, 0.08]], [1, 1, [0.3, 0.07, 0.12], [0.52, 0.12, -0.1], [0.25, 0.06, 0]], [0, 1, [0.26, 0.06, 0.03], [0.43, 0.09, -0.26], [0.18, 0.05, -0.06]], [1, 1, [0.19, 0.05, -0.04], [0.29, 0.06, -0.34], [0.11, 0.03, -0.11]], [0, 1, [0.05, 0.02, 0.19], [0.2, 0.05, 0], [0.05, 0.02, -0.16]], [2, 1, [0.11, 0.04, -0.09], [0.15, 0.04, -0.3], [0.05, 0.02, -0.16]],
    [2, 2, [0, 0.03, -0.15], [0.045, 0.02, -0.3], [0, 0.1, -0.78]], [0, 2, [0.02, 0.02, -0.15], [0.1, 0.03, -0.32], [0.14, 0.08, -0.7]], [1, 2, [0.03, 0.02, -0.15], [0.16, 0.03, -0.28], [0.29, 0.07, -0.56]]]),
  /* legendaria Terrorífica: cuervo de plumas rotas */
  cuervo: mk([...body(0.1, 0.24, -0.2), [0, 0, [0, 0.13, 0.24], [0.07, 0.07, 0.22], [0, 0.08, 0.36]], [2, 0, [0, 0.09, 0.34], [0.035, 0.06, 0.3], [0, 0.01, 0.52]], [3, 0, [0.03, 0.115, 0.3], [0.055, 0.09, 0.26], [0.04, 0.125, 0.23]],
    [0, 1, [0.05, 0.02, 0.19], [0.3, 0.08, 0.23], [0.2, 0.05, 0]], [1, 1, [0.3, 0.08, 0.23], [0.5, 0.13, 0.17], [0.31, 0.07, 0.09]], [0, 1, [0.31, 0.07, 0.14], [0.52, 0.1, -0.06], [0.27, 0.06, 0.02]], [1, 1, [0.27, 0.06, 0.06], [0.45, 0.08, -0.27], [0.2, 0.05, -0.04]], [0, 1, [0.2, 0.05, 0], [0.32, 0.06, -0.37], [0.12, 0.03, -0.09]], [1, 1, [0.05, 0.02, 0.19], [0.2, 0.05, 0], [0.05, 0.02, -0.16]], [0, 1, [0.12, 0.04, -0.06], [0.18, 0.04, -0.35], [0.05, 0.02, -0.16]],
    [0, 2, [0, 0.03, -0.15], [0.07, 0.02, -0.3], [0.05, 0.03, -0.56]], [1, 2, [0.03, 0.02, -0.15], [0.12, 0.02, -0.26], [0.2, 0.03, -0.48]]]),
};
/* cada arista es de fuera (la silueta: ahí va el color de la rareza) o un pliegue. Se calcula una vez */
for (const k in SHAPES) { const T = SHAPES[k], id = (p, q) => [p.join(), q.join()].sort().join('|'), n = new Map(); for (const t of T) for (let i = 0; i < 3; i++) { const e = id(t.v[(i + 1) % 3], t.v[(i + 2) % 3]); n.set(e, (n.get(e) || 0) + 1); } for (const t of T) t.e = [0, 1, 2].map((i) => (n.get(id(t.v[(i + 1) % 3], t.v[(i + 2) % 3])) === 1 && t.c < 3 ? 1 : 0)); }

const cl = (v) => (v < 0 ? 0 : v > 1 ? 1 : v), mix = (a, b, k) => a.map((v, i) => cl(v + (b[i] - v) * k)), dim = (a, k) => a.map((v) => cl(v * k)), W = [1, 0.99, 0.95], K = [0.07, 0.06, 0.08], PAPER = [0.95, 0.93, 0.88], CARMIN = [0.78, 0.06, 0.13];
/** s: figura · pal: papel y acento a partir del color c de la bendición · cell: qué dibujo de tinta suelta de vez en cuando (nombre en SRINK.CELL) · hz: aleteos por segundo · amp: cuánto */
export const GODS = {
  raijin: { s: 'golondrina', pal: (c) => [mix(c, W, 0.12), mix(dim(c, 0.86), [1, 0.5, 0.05], 0.3)], cell: 'rayo', hz: 6, amp: 0.5 },
  fujin: { s: 'viento', pal: (c) => [mix(c, W, 0.58), mix(c, W, 0.08)], cell: 'remolino', hz: 3.2, amp: 0.45 },
  kagu: { s: 'ascua', pal: (c) => [mix(c, W, 0.04), mix(c, [0.85, 0.12, 0.03], 0.6)], cell: 'llama', hz: 5, amp: 0.55 },
  yuki: { s: 'hielo', pal: (c) => [mix(c, W, 0.45), mix(c, [0.25, 0.55, 0.95], 0.4)], cell: 'hielo', hz: 3.4, amp: 0.4 },
  hachi: { s: 'piranha', pal: (c) => [mix(c, W, 0.06), dim(c, 0.62)], cell: 'cut', hz: 5.5, amp: 0.5, side: 1 },
  tsuku: { s: 'luna', pal: (c) => [mix(dim(c, 0.85), W, 0.05), dim(c, 0.55)], cell: 'luna', hz: 5.5, amp: 0.6 },
  benzai: { s: 'mariposa', pal: (c) => [mix(c, W, 0.3), mix(c, [0.92, 0.25, 0.65], 0.4)], cell: 'petalos', hz: 4.2, amp: 0.8 },
  inari: { s: 'zorro', pal: () => [[1, 0.96, 0.86], [0.93, 0.4, 0.1]], cell: 'destello', hz: 4.4, amp: 0.5 },
};
const FREE = [{ s: 'avion', hz: 2, amp: 0 }, { s: 'grulla', hz: 4, amp: 0.55 }, { s: 'grulla', hz: 4, amp: 0.55 }, { s: 'fenix', hz: 4, amp: 0.5 }];
export const EDGE = [K, [0.1, 0.42, 1], [0.62, 0.16, 1], [1, 0.76, 0.16]];
/* medidas (metros) y transparencia de la estela */
export const PAPER_FX = { size: 0.92, trail: 0.095, op: 0.55, gap: 0.42, pts: 13, fade: 0.2, every: 2.6 };
const kindOf = (rar, afi) => (rar === 3 && afi === 6 ? 'divina' : rar === 3 && afi === 5 ? 'terror' : '');
const base = (ka, rar) => GODS[ka] || FREE[rar] || FREE[0];
export function shapeOf(ka, rar, afi) { const k = kindOf(rar, afi); return k === 'divina' ? 'fenix' : k === 'terror' ? 'cuervo' : base(ka, rar).s; }
/** Todo lo que hace falta para dibujar un talismán: ka = dios (o null), rar 0-3, afi 0-6, c = color de la bendición */
export function look(ka, rar, afi, c) {
  const k = kindOf(rar, afi), G = base(ka, rar), T = { shape: shapeOf(ka, rar, afi), k, rar, cell: G.cell || null, hz: G.hz, amp: G.amp, side: G.side || 0, trail: c, edge: EDGE[rar] || K, mode: 0 };
  let [m, a] = G.pal ? G.pal(c) : [PAPER, rar === 3 ? mix(c, [1, 0.7, 0.15], 0.5) : CARMIN];
  if (k === 'divina') { m = [1, 0.9, 0.55]; a = mix([1, 0.72, 0.16], c, 0.25); T.hz = 3.4; T.amp = 0.5; T.side = 0; T.mode = 1; }
  if (k === 'terror') { m = [0.13, 0.08, 0.18]; a = [0.24, 0.06, 0.36]; T.edge = [0.62, 0.14, 0.95]; T.line = [0.34, 0.08, 0.52]; T.hz = 5; T.amp = 0.6; T.side = 0; T.mode = 2; }
  T.pal = [m, a, k === 'terror' ? [0.24, 0.13, 0.36] : mix(m, W, 0.45), k === 'terror' ? [0.86, 0.3, 1] : W, k === 'terror' ? K : mix(K, a, 0.18)]; return T;
}

const WIN = 'uniform vec4 uWin;uniform vec2 uRot;', CUT = '/* Mesa AR: solo dentro de la ventana */vec2 w=position.xz-uWin.xy;if(abs(uRot.x*w.x-uRot.y*w.y)>uWin.z||abs(uRot.y*w.x+uRot.x*w.y)>uWin.w)gl_Position=vec4(2.,2.,2.,1.);';
/** El dibujante: begin(camera.matrixWorld.elements) · put({p, v, look, t, hist, s, a}) por talismán · end(). hist = por dónde ha pasado, del más nuevo al más viejo */
export function papers(THREE, o = {}) {
  const max = o.max || 64, TM = max * 40 * 3, SM = max * PAPER_FX.pts * 6, uWin = o.uWin || { value: new THREE.Vector4(0, 0, 1e6, 1e6) }, uRot = o.uRot || { value: new THREE.Vector2(1, 0) };
  const geo = (D, N) => { const g = new THREE.BufferGeometry(), A = {}; for (const k in D) { A[k] = new Float32Array(N * D[k]); g.setAttribute(k, new THREE.BufferAttribute(A[k], D[k]).setUsage(THREE.DynamicDrawUsage)); } return [g, A]; };
  const [g, A] = geo({ position: 3, col: 3, bar: 3, out3: 3, edge: 4 }, TM), [h, B] = geo({ position: 3, tuv: 3, col: 4, edge: 4 }, SM);
  const mat = new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: { uWin, uRot },
    vertexShader: 'attribute vec3 col,bar,out3;attribute vec4 edge;varying vec3 vC,vB,vO;varying vec4 vE;' + WIN + 'void main(){vC=col;vB=bar;vO=out3;vE=edge;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);' + CUT + '}',
    fragmentShader: 'varying vec3 vC,vB,vO;varying vec4 vE;void main(){vec3 d=max(fwidth(vB),vec3(1e-5)),px=vB/d;float far=smoothstep(.045,.15,max(d.x,max(d.y,d.z))),w=mix(vE.w,min(vE.w,.9),far);'                       /* distancia en puntos de pantalla a cada lado */
      + 'vec3 f3=1.-smoothstep(vec3(.2),vec3(1.1),px),o3=(1.-smoothstep(vec3(.6*w),vec3(.6*w+1.),px))*vO,g3=(1.-smoothstep(vec3(0.),vec3(.42),vB))*vO;'
      + 'float fold=max(f3.x,max(f3.y,f3.z))*(1.-far),ln=max(o3.x,max(o3.y,o3.z)),gl=max(g3.x,max(g3.y,g3.z))*step(1.5,vE.w)*(1.-far);'
      + 'vec3 c=mix(vC,vC*.5,fold*.6);c=mix(c,vE.rgb,gl*.55);c=mix(c,vE.rgb,ln*(1.-.4*far));gl_FragColor=vec4(c,1.);}' });
  const tm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uWin, uRot, uTex: o.tex || { value: null }, uOp: { value: PAPER_FX.op }, uT: { value: 0 } },
    vertexShader: 'attribute vec3 tuv;attribute vec4 col,edge;varying vec3 vT;varying vec4 vC,vE;' + WIN + 'void main(){vT=tuv;vC=col;vE=edge;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);' + CUT + '}',
    /* vT: x de lado a lado (−1…1), y metros, z 0 en la figura → 1 en la cola */
    fragmentShader: 'uniform sampler2D uTex;uniform float uOp,uT;varying vec3 vT;varying vec4 vC,vE;void main(){float x=abs(vT.x),k=vT.z,md=vE.w,rar=vC.w;vec4 s=texture2D(uTex,vec2(vT.y*.34,clamp(vT.x*.42+.5,.02,.98)));'
      + 'float dry=.06+.85*k+.42*x*x*x,a=smoothstep(dry-.16,dry+.1,s.r+.1)*(1.-smoothstep(.8,1.,x));'
      + 'vec3 c=mix(vC.rgb*.8,vC.rgb,s.r);float core=(1.-smoothstep(.0,.5,x))*(1.-k);c=mix(c,vec3(1.,.98,.92),core*(md>.5&&md<1.5?.8:.5));a=max(a,core*.75);'
      + 'float rim=smoothstep(.45,.62,x)*(1.-smoothstep(.78,.95,x))*(1.-k);if(rar>.5){c=mix(c,vE.rgb,rim*(rar<1.5?.75:.95));a=max(a,rim*(rar<1.5?.45:.7));}'
      + 'if(md>1.5){c=mix(vec3(.05,.0,.09),vE.rgb,rim);a=smoothstep(dry-.2,dry+.05,s.r+.2)*(1.-smoothstep(.85,1.,x))*1.25;'                 /* Terrorífica: tinta negra con ojos dentro */
      + 'float ey=vT.y*1.5,id=floor(ey);vec2 q=vec2((fract(ey)-.5)*1.1,vT.x*.42);float r=q.x/.36,ld=.2*max(0.,1.-r*r)*step(.08,k)*(1.-smoothstep(.6,.85,k)),in2=step(abs(q.y),ld);float ir=length(q);c=mix(c,mix(vec3(.93,.86,1.),mix(vec3(.6,.1,1.),vec3(.04,.0,.08),step(abs(q.x)*(1.+abs(q.y)*4.),.03)),smoothstep(.17,.12,ir)),in2);a=max(a,in2*1.4);}'
      + 'a*=uOp;if(a<.02)discard;gl_FragColor=vec4(c,clamp(a,0.,1.));}' });
  const mesh = new THREE.Mesh(g, mat), trail = new THREE.Mesh(h, tm); mesh.frustumCulled = trail.frustumCulled = false; trail.renderOrder = 3; mesh.renderOrder = 4; mesh.visible = trail.visible = false;
  const S = { mesh, trail, max, n: 0 }; let v = 0, q = 0, M = null;
  const F = [0, 0, 1], X = [1, 0, 0], Y = [0, 1, 0], P = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], L = [0.36, 0.86, -0.36];
  const cross = (r, a, b) => { const x = a[1] * b[2] - a[2] * b[1], y = a[2] * b[0] - a[0] * b[2], z = a[0] * b[1] - a[1] * b[0]; r[0] = x; r[1] = y; r[2] = z; }, unit = (a) => { const l = Math.hypot(a[0], a[1], a[2]); if (l < 1e-6) return false; a[0] /= l; a[1] /= l; a[2] /= l; return true; };
  /* a la tarjeta gráfica solo va lo que se ve: la lista entera son 500 KB por fotograma */
  const send = (G, n) => { if (n) for (const k in G.attributes) { const a = G.attributes[k]; a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; } };
  S.begin = (m) => { v = q = S.n = 0; M = m; };
  S.put = (e) => { if (S.n >= max) return false; S.n++; const k = e.look, p = e.p, C = [M[12] - p[0], M[13] - p[1], M[14] - p[2]]; unit(C);
    if (e.a !== 0) { F[0] = e.v[0]; F[1] = e.v[1]; F[2] = e.v[2]; if (!unit(F)) { F[0] = F[1] = 0; F[2] = 1; }
      if (k.side) { cross(Y, F, C); if (!unit(Y)) { Y[0] = 1; Y[1] = Y[2] = 0; } if (Y[1] < 0) { Y[0] *= -1; Y[1] *= -1; Y[2] *= -1; } cross(X, Y, F); }
      else { X[0] = F[2]; X[1] = 0; X[2] = -F[0]; if (!unit(X)) { X[0] = 1; X[1] = X[2] = 0; } cross(Y, F, X); }
      const sd = e.sd || 0, ph = e.t * k.hz * 6.283 + sd, fl = Math.sin(ph) * k.amp + (k.amp ? 0.1 : 0), tl = Math.sin(ph * 1.3 + 1) * (k.side ? 0.5 : 0.16), jw = k.side ? 0.18 + 0.32 * Math.sin(ph * 1.7) : 0, rl = Math.sin(e.t * 9 + sd) * (k.side ? 0.12 : 0.2), cr = Math.cos(rl), sr = Math.sin(rl), s = (e.s || PAPER_FX.size) * Math.min(1, 0.35 + e.t * 7);
      const cf = Math.cos(fl), sf = Math.sin(fl), ct = Math.cos(tl), st = Math.sin(tl), cj = Math.cos(jw), sj = Math.sin(jw), w = k.k === 'terror' ? 1.4 : k.rar ? 2 + 0.35 * k.rar : 1;
      for (const t of SHAPES[k.shape]) { for (let i = 0; i < 3; i++) { let [x, y, z] = t.v[i];
          if (t.part === 1) { const r = Math.abs(x) - 0.04, g2 = x < 0 ? -1 : 1, a = r * cf - y * sf; y = r * sf + y * cf; x = g2 * (0.04 + a); } else if (t.part === 2) { const zz = z + 0.15, a = x * ct + zz * st; z = -0.15 + zz * ct - x * st; x = a; } else if (t.part === 3) { const zz = z - 0.12, a = y * cj - zz * sj; z = 0.12 + zz * cj + y * sj; y = a; }
          const a = (x * cr - y * sr) * s, b = (x * sr + y * cr) * s; z *= s; for (let j = 0; j < 3; j++) P[i][j] = p[j] + X[j] * a + Y[j] * b + F[j] * z; }
        /* luz de tres tonos, como el resto del juego: cada cara de papel, un tono */
        const ux = P[1][0] - P[0][0], uy = P[1][1] - P[0][1], uz = P[1][2] - P[0][2], vx = P[2][0] - P[0][0], vy = P[2][1] - P[0][1], vz = P[2][2] - P[0][2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const nl = Math.hypot(nx, ny, nz) || 1, li = Math.abs(nx * L[0] + ny * L[1] + nz * L[2]) / nl, tone = t.c > 2 ? 1 : li > 0.8 ? 1 : li > 0.45 ? 0.86 : 0.68, c = k.pal[t.c];
        for (let i = 0; i < 3; i++) { const j = v * 3; for (let n = 0; n < 3; n++) { A.position[j + n] = P[i][n]; A.col[j + n] = c[n] * tone; A.bar[j + n] = n === i ? 1 : 0; A.out3[j + n] = t.e[n]; A.edge[v * 4 + n] = (k.line || k.edge)[n]; } A.edge[v * 4 + 3] = w; v++; } } }
    /* estela: cinta que mira a la cámara, ancha en la figura y en punta por donde salió */
    const H = e.hist || [], n = Math.min(PAPER_FX.pts, H.length); if (n > 1) { let u = 0, ax = 0, ay = 0, az = 0, bx = 0, by = 0, bz = 0; const kk = e.fade || 0, D = [0, 0, 0], N = [0, 0, 0], u0 = (e.sd || 0) * 3.7 + (e.run || 0);
      for (let i = 0; i < n; i++) { const a = H[Math.max(0, i - 1)], b = H[Math.min(n - 1, i + 1)], c = H[i]; D[0] = a[0] - b[0]; D[1] = a[1] - b[1]; D[2] = a[2] - b[2]; cross(N, D, C); if (!unit(N)) { N[0] = X[0]; N[1] = X[1]; N[2] = X[2]; } if (i) u += Math.hypot(c[0] - H[i - 1][0], c[1] - H[i - 1][1], c[2] - H[i - 1][2]);
        const t = i / (n - 1), t2 = kk + (1 - kk) * t, w = PAPER_FX.trail * Math.min(1, 0.3 + i * 0.35) * Math.sqrt(Math.max(0, 1 - t)) * (1 - 0.6 * kk) + 0.012, x0 = c[0] - N[0] * w, y0 = c[1] - N[1] * w, z0 = c[2] - N[2] * w, x1 = c[0] + N[0] * w, y1 = c[1] + N[1] * w, z1 = c[2] + N[2] * w;
        if (i) { const pt = (i - 1) / (n - 1), p2 = kk + (1 - kk) * pt, pu = S._u; for (const [x, y, z, s, uu, tt] of [[ax, ay, az, -1, pu, p2], [bx, by, bz, 1, pu, p2], [x1, y1, z1, 1, u, t2], [ax, ay, az, -1, pu, p2], [x1, y1, z1, 1, u, t2], [x0, y0, z0, -1, u, t2]]) { B.position[q * 3] = x; B.position[q * 3 + 1] = y; B.position[q * 3 + 2] = z; B.tuv[q * 3] = s; B.tuv[q * 3 + 1] = u0 - uu; B.tuv[q * 3 + 2] = tt; for (let j = 0; j < 3; j++) { B.col[q * 4 + j] = k.trail[j]; B.edge[q * 4 + j] = k.edge[j]; } B.col[q * 4 + 3] = k.rar; B.edge[q * 4 + 3] = k.mode; q++; } }
        ax = x0; ay = y0; az = z0; bx = x1; by = y1; bz = z1; S._u = u; } }
    return true; };
  S.end = () => { g.setDrawRange(0, v); h.setDrawRange(0, q); mesh.visible = v > 0; trail.visible = q > 0; send(g, v); send(h, q); };
  return S;
}
if (typeof window !== 'undefined') window.SRPAPER = { SHAPES, GODS, EDGE, PAPER_FX, shapeOf, look, papers };
