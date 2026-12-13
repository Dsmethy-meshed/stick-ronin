import { describe, it, expect } from 'vitest';
import {
  ARM_DEFAULTS,
  boardMatrix,
  rigMatrix,
  applyM,
  realDirToCamYaw,
  yawOf,
  quatForward,
  headDir,
  xrToPad,
  xrBoardInput,
  grabSolve,
  windowHalf,
  followOn,
  followCenter,
  clipPlanes,
  zoomScale,
  smoothTurn,
  liftRange,
  isPhone,
} from '../../src/engine/xr-table.js';

const close = (a, b, e = 1e-9) => a.forEach((v, i) => expect(v).toBeCloseTo(b[i], 6));
const gp = (pressed = [], axes = [0, 0, 0, 0]) => ({
  buttons: Array.from({ length: 6 }, (_, i) => ({ pressed: pressed.includes(i), value: pressed.includes(i) ? 1 : 0 })),
  axes,
});

describe('tablero: escala y matrices', () => {
  const b = { pos: [0.4, 0.8, -1.1], yaw: 0.7, scale: 1 / 45, center: [5, 0, -3] };

  it('el centro de la ventana cae en la posición del tablero', () => {
    close(applyM(boardMatrix(b), b.center), b.pos);
  });

  it('1 m de juego mide ARM.scale en la mesa', () => {
    const M = boardMatrix(b);
    const a = applyM(M, [0, 0, 0]),
      c = applyM(M, [1, 0, 0]);
    expect(Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2])).toBeCloseTo(1 / 45, 9);
  });

  it('el rig es la inversa exacta del tablero (ida y vuelta)', () => {
    const M = boardMatrix(b),
      R = rigMatrix(b);
    for (const p of [[0, 0, 0], [12, 3, -7], [-39, 9, 39]]) close(applyM(R, applyM(M, p)), p);
  });

  it('sin giro, +Z de juego apunta a +Z real', () => {
    const M = boardMatrix({ ...b, yaw: 0, center: [0, 0, 0] });
    const d = applyM(M, [0, 0, 1]);
    expect(d[2] - b.pos[2]).toBeGreaterThan(0);
    expect(Math.abs(d[0] - b.pos[0])).toBeLessThan(1e-12);
  });

  it('la ventana de 1,2 m a 1/45 cubre 54 m de juego: un mapa pequeño cabe, la ciudad (78 m) necesita seguir', () => {
    const h = windowHalf(ARM_DEFAULTS.scale, ARM_DEFAULTS.size);
    expect(h * 2).toBeCloseTo(54, 6);
    expect(followOn('auto', h, 20)).toBe(false); // mapa de 40 m
    expect(followOn('auto', h, 39)).toBe(true); // ciudad de la montaña (BOUND 39)
    expect(followOn(false, h, 39)).toBe(false);
    expect(followOn(true, h, 20)).toBe(true);
  });
});

describe('dirección del stick relativa a la cabeza', () => {
  it('mirar al frente del tablero = adelante del juego', () => {
    // tablero girado 90°: el +Z del juego apunta a +X real
    expect(realDirToCamYaw([1, -0.6, 0], Math.PI / 2)).toBeCloseTo(0, 9);
  });

  it('el camYaw resultante hace que «adelante» vaya hacia donde miras', () => {
    const boardYaw = 0.9,
      look = [Math.sin(2.1), -0.5, Math.cos(2.1)];
    const cy = realDirToCamYaw(look, boardYaw);
    // moveDir del juego: adelante = (sin camYaw, cos camYaw); pasado a real con Ry(boardYaw)
    const g = [Math.sin(cy), 0, Math.cos(cy)];
    const c = Math.cos(boardYaw),
      n = Math.sin(boardYaw);
    const real = [c * g[0] + n * g[2], -n * g[0] + c * g[2]];
    const l = Math.hypot(look[0], look[2]);
    expect(real[0]).toBeCloseTo(look[0] / l, 9);
    expect(real[1]).toBeCloseTo(look[2] / l, 9);
  });

  it('mirando justo hacia abajo no cambia la dirección', () => {
    expect(realDirToCamYaw([0, -1, 0], 0.3)).toBeNull();
  });

  it('quatForward: cuaternión identidad mira a −Z; yawOf la orienta', () => {
    close(quatForward([0, 0, 0, 1]), [0, 0, -1]);
    expect(yawOf([0, 0, 1])).toBeCloseTo(0, 9);
    expect(yawOf([1, 0, 0])).toBeCloseTo(Math.PI / 2, 9);
  });
});

describe('mandos del Quest → mando virtual del juego', () => {
  const src = (h, g) => ({ handedness: h, gamepad: g });

  it('gatillo derecho ataca, A salta, B lanza; gatillo izquierdo gancho, X arma, Y pausa', () => {
    const p = xrToPad([src('left', gp([0, 4, 5])), src('right', gp([0, 4, 5]))]);
    const on = p.buttons.map((b, i) => (b.pressed ? i : -1)).filter((i) => i >= 0);
    // standard: 0 salto, 1 dash, 2 atacar, 3 arma, 5 gancho, 9 pausa (PAD_DEF del juego)
    expect(on).toEqual([0, 1, 2, 3, 5, 9]);
    expect(p.mapping).toBe('standard');
    expect(p.id).toBe('xr-quest');
  });

  it('el stick izquierdo (ejes 2/3 de xr-standard) mueve; el derecho no llega al juego', () => {
    const p = xrToPad([src('left', gp([], [0, 0, 0.4, -0.9])), src('right', gp([], [0, 0, 1, 1]))]);
    expect(p.axes).toEqual([0.4, -0.9, 0, 0]);
  });

  it('con un solo mando, su stick mueve y el tablero no gira con él', () => {
    const one = [src('right', gp([], [0, 0, 0.8, 0.2]))];
    expect(xrToPad(one).axes).toEqual([0.8, 0.2, 0, 0]);
    expect(xrBoardInput(one).rx).toBe(0);
  });

  it('las manos sin mando (hand-tracking) no cuentan', () => {
    expect(xrToPad([{ handedness: 'left', gamepad: null }])).toBeNull();
  });

  it('agarres y clic de los sticks son del tablero', () => {
    const bi = xrBoardInput([src('left', gp([1, 3])), src('right', gp([1], [0, 0, -0.8, 0.5]))]);
    expect(bi).toMatchObject({ gripL: true, gripR: true, stickL: true, stickR: false, rx: -0.8, ry: 0.5 });
  });
});

describe('agarrar, girar, escalar y seguir', () => {
  const board = { pos: [0, 0.8, -1], yaw: 0, scale: 1 / 45, center: [0, 0, 0] };

  it('una mano: el tablero se mueve con ella', () => {
    const nb = grabSolve({ board, hands: [{ p: [0.2, 1, -0.6], yaw: 0 }] }, [{ p: [0.5, 1.1, -0.6], yaw: 0 }]);
    close(nb.pos, [0.3, 0.9, -1]);
    expect(nb.scale).toBe(board.scale);
  });

  it('una mano que gira: el tablero gira alrededor de la mano', () => {
    const h = [0, 1, -1];
    const nb = grabSolve({ board, hands: [{ p: h, yaw: 0 }] }, [{ p: h, yaw: Math.PI / 2 }]);
    expect(nb.yaw).toBeCloseTo(Math.PI / 2, 9);
    close(nb.pos, [0, 0.8, -1]); // el tablero estaba bajo la mano: no se desplaza en XZ
  });

  it('dos manos que se separan al doble: escala ×2 (con tope)', () => {
    const s0 = { board, hands: [{ p: [-0.1, 1, -1], yaw: 0 }, { p: [0.1, 1, -1], yaw: 0 }] };
    const nb = grabSolve(s0, [{ p: [-0.2, 1, -1], yaw: 0 }, { p: [0.2, 1, -1], yaw: 0 }]);
    expect(nb.scale).toBeCloseTo(2 / 45, 9);
    const big = grabSolve(s0, [{ p: [-5, 1, -1], yaw: 0 }, { p: [5, 1, -1], yaw: 0 }]);
    expect(big.scale).toBe(ARM_DEFAULTS.maxScale);
  });

  it('seguir al rōnin: se acerca suave y no enseña fuera del mapa', () => {
    let c = [0, 0, 0];
    for (let i = 0; i < 600; i++) c = followCenter(c, [38, 0, -38], 1 / 60, 2.2, 15, 39, true);
    close(c, [24, 0, -24], 1e-3); // límite = 39 − 15
    const c2 = followCenter([10, 0, 10], [30, 0, 0], 1 / 60, 2.2, 30, 21, false);
    expect(Math.hypot(c2[0], c2[2])).toBeLessThan(Math.hypot(10, 10)); // fijo: vuelve al centro del mapa
  });

  it('zoom con el stick y giro continuo', () => {
    expect(zoomScale(1 / 45, 0.1, 1 / 60)).toBe(1 / 45); // zona muerta
    expect(zoomScale(1 / 45, -1, 1 / 60)).toBeGreaterThan(1 / 45); // stick arriba = acercar
    expect(zoomScale(1 / 45, -1, 100)).toBe(ARM_DEFAULTS.maxScale);
    const run = (rx, ry, n, v = 0) => {
      for (let i = 0; i < n; i++) v = smoothTurn(v, rx, ry, 1 / 72);
      return v;
    };
    expect(run(0.15, 0, 60)).toBe(0); // zona muerta
    expect(run(1, 0, 72)).toBeCloseTo(-ARM_DEFAULTS.turn, 2); // a tope, velocidad constante mientras se mantiene
    expect(Math.abs(run(0.5, 0, 72))).toBeLessThan(ARM_DEFAULTS.turn * 0.4); // poco stick, giro fino
    expect(run(-1, 0, 72)).toBeGreaterThan(0);
    expect(run(0, 0, 72, 2)).toBe(0); // al soltar se para del todo
    expect(run(0.4, 0.9, 72)).toBe(0); // haciendo zoom, el mapa no se tuerce
  });
});

describe('solo gafas', () => {
  it('el botón no sale en móviles aunque su navegador ofrezca AR', () => {
    expect(isPhone('Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36')).toBe(true);
    expect(isPhone('Mozilla/5.0 (X11; Linux x86_64; Quest 3) AppleWebKit/537.36 (KHTML, like Gecko) OculusBrowser/40.0 Chrome/138.0 VR Safari/537.36')).toBe(false);
    expect(isPhone('Mozilla/5.0 (Linux; Android 14; Quest 3) AppleWebKit/537.36 (KHTML, like Gecko) OculusBrowser/40.0 Chrome/138.0 Mobile VR Safari/537.36')).toBe(false);
    expect(isPhone('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/140.0')).toBe(false); // PC con gafas por cable
  });
});

describe('altura del mapa', () => {
  it('desde la cama se sube hasta 1,5 m y nunca baja del suelo', () => {
    expect(liftRange(0.5).max).toBeCloseTo(1);
    expect(liftRange(0.5).min).toBeCloseTo(-0.3);
    expect(liftRange(0).min).toBeCloseTo(0);
    expect(liftRange(0.1).min).toBeCloseTo(-0.08);
    expect(liftRange(1.6)).toEqual({ min: -0.3, max: 0 });
  });
});

describe('recorte del diorama', () => {
  it('lo que queda dentro de la ventana y sobre la peana se ve; lo de fuera no', () => {
    const pl = clipPlanes([10, 0, -5], 27, -3.4).slice(0, 5); // los otros dos solo marcan al rōnin
    const vis = (p) => pl.every((q) => q.n[0] * p[0] + q.n[1] * p[1] + q.n[2] * p[2] + q.c >= 0);
    expect(vis([10, 0, -5])).toBe(true);
    expect(vis([36.9, 5, -5])).toBe(true);
    expect(vis([37.1, 5, -5])).toBe(false); // fuera por la derecha
    expect(vis([10, 5, 22.5])).toBe(false); // fuera por delante
    expect(vis([10, -8, -5])).toBe(false); // raíces de la isla bajo la mesa
  });
});

describe('jugar desde cualquier lado', () => {
  const q = (yaw, pitch) => {
    const cy = Math.cos(yaw / 2), sy = Math.sin(yaw / 2), cx = Math.cos(pitch / 2), sx = Math.sin(pitch / 2);
    return [cy * sx, sy * cx, -sy * sx, cy * cx];
  };
  it('el adelante del stick es el tuyo, también asomado en vertical sobre la mesa', () => {
    for (const yaw of [0, Math.PI / 2, Math.PI, -2])
      for (const pitch of [0, -0.8, -1.4, -1.57, -1.75]) {
        const d = headDir(q(yaw, pitch)), l = Math.hypot(d[0], d[2]);
        expect(l).toBeGreaterThan(0.3);
        expect(d[0] / l).toBeCloseTo(-Math.sin(yaw), 5);
        expect(d[2] / l).toBeCloseTo(-Math.cos(yaw), 5);
      }
  });
});
