import { describe, it, expect } from 'vitest';
import { packet, mqConnect, mqSubscribe, mqPublish, mqReader, roomKeys, seal, unseal, openLink, reliable } from '../../src/engine/net-link.js';

/* servidor de relevo de mentira: reparte lo publicado a quien esté suscrito */
function fakeBroker() {
  const socks = new Set();
  const WS = class {
    constructor() { this.readyState = 0; this.bufferedAmount = 0; this.read = mqReader(); this.subs = []; setTimeout(() => { this.readyState = 1; socks.add(this); this.onopen(); }, 1); }
    to(b) { setTimeout(() => this.readyState === 1 && this.onmessage({ data: b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }), 1); }
    send(b) { for (const p of this.read(b)) {
      if (p.type === 0x10) this.to(packet(0x20, [0, 0]));
      if (p.type === 0x80) { const n = (p.body[2] << 8) | p.body[3]; this.subs.push(new TextDecoder().decode(p.body.subarray(4, 4 + n))); this.to(packet(0x90, [0, 1, 0])); }
      if (p.type === 0x30) { WS.log.push(p); if (Math.random() < (WS.loss || 0)) continue; for (const s of socks) if (s.subs.includes(p.topic)) s.to(b); }
    } }
    close() { if (this.readyState === 3) return; this.readyState = 3; socks.delete(this); setTimeout(() => this.onclose && this.onclose(), 1); }
  };
  WS.log = []; WS.socks = socks; return WS;
}
const until = async (f, ms = 3000) => { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) throw new Error('no llega'); await new Promise((r) => setTimeout(r, 5)); } };

describe('paquetes MQTT', () => {
  it('CONNECT y SUBSCRIBE con la forma de la norma', () => {
    expect([...mqConnect('ab')]).toEqual([0x10, 14, 0, 4, 77, 81, 84, 84, 4, 2, 0, 30, 0, 2, 97, 98]);
    expect([...mqSubscribe('t')]).toEqual([0x82, 6, 0, 1, 0, 1, 116, 0]);
  });
  it('lee un mensaje largo que llega a trozos y dos pegados', () => {
    const d = new Uint8Array(3000).map((_, i) => i), a = mqPublish('x/y', d), b = mqPublish('z', new Uint8Array([7]));
    const all = new Uint8Array(a.length + b.length); all.set(a); all.set(b, a.length);
    const rd = mqReader(), out = []; for (let i = 0; i < all.length; i += 700) out.push(...rd(all.slice(i, i + 700)));
    expect(out.map((p) => p.topic)).toEqual(['x/y', 'z']); expect(out[0].data).toEqual(d);
  });
});

describe('cifrado de la sala', () => {
  it('solo se abre con el mismo código y el canal no enseña el código', async () => {
    const a = await roomKeys('ABCD'), b = await roomKeys('ABCE'), s = await seal(a.key, { hola: 1 });
    expect(await unseal(a.key, s)).toEqual({ hola: 1 }); await expect(unseal(b.key, s)).rejects.toThrow();
    expect(a.topic).not.toContain('ABCD'); expect(a.topic).not.toBe(b.topic);
  });
});

describe('sala por relevo', () => {
  const room = (WS, o) => openLink({ code: 'ABCD', relayOnly: true, brokers: ['wss://uno'], WS, ...o });
  it('el invitado habla con el anfitrión y recibe solo lo suyo', async () => {
    const WS = fakeBroker(), got = [], c1 = [], c2 = []; const hc = {}; let k1, k2;
    const h = room(WS, { host: true, id: 'H', onConn: (c) => { c.onData = (m) => { got.push(m); hc[m.from] = c; }; } });
    const a = room(WS, { host: false, id: 'A', onConn: (c) => { k1 = c; c.onData = (m) => c1.push(m); } });
    const b = room(WS, { host: false, id: 'B', onConn: (c) => { k2 = c; c.onData = (m) => c2.push(m); } });
    await until(() => k1 && k2 && h.links[0] && h.links[0].ready);
    k1.send({ t: 'hello', from: 'FALSO' }); k2.send({ t: 'hello' }); await until(() => got.length === 2);
    expect(got.map((m) => m.from).sort()).toEqual(['A', 'B']);
    hc.A.send({ t: 'welcome', slot: 1 }); await until(() => c1.length); await new Promise((r) => setTimeout(r, 30));
    expect(c1[0].slot).toBe(1); expect(c2).toEqual([]);
    h.close(); a.close(); b.close();
  });
  it('los mensajes llegan en orden', async () => {
    const WS = fakeBroker(), got = []; let k;
    const h = room(WS, { host: true, id: 'H', onConn: (c) => { c.onData = (m) => got.push(m.n); } });
    const a = room(WS, { host: false, id: 'A', onConn: (c) => { k = c; } });
    await until(() => k && h.links[0] && h.links[0].ready); for (let n = 0; n < 60; n++) k.send({ t: 'x', n }); await until(() => got.length === 60);
    expect(got).toEqual([...Array(60).keys()]); h.close(); a.close();
  });
  it('si el relevo pierde uno de cada tres, todo llega una vez y en orden', async () => {
    const WS = fakeBroker(), got = []; let k;
    const h = room(WS, { host: true, id: 'H', onConn: (c) => { c.onData = (m) => got.push(m.n); } });
    const a = room(WS, { host: false, id: 'A', onConn: (c) => { k = c; } });
    await until(() => k && h.links[0] && h.links[0].ready); WS.loss = 0.35; for (let n = 0; n < 40; n++) k.send({ t: 'x', n }); await until(() => got.length >= 40, 12000);
    expect(got).toEqual([...Array(40).keys()]); h.close(); a.close();
  }, 15000);
  it('si renuncia a uno, los siguientes no se quedan esperando; y quien llega tarde empieza por lo que toca', () => {
    let t = 0; const got = [], B = reliable(() => {}, (m) => got.push(m.v), () => t); B.take({ m: { v: 5 }, n: 5, b: 5 }); B.take({ m: { v: 7 }, n: 7, b: 6 }); expect(got).toEqual([5]); B.take({ m: { v: 8 }, n: 8, b: 7 }); B.take({ m: { v: 7 }, n: 7, b: 7 }); expect(got).toEqual([5, 7, 8]);
    const sent = [], A = reliable((d) => sent.push(d), () => {}, () => t); A.send({ t: 'x' }); A.send({ t: 's' }); expect(sent.map((d) => d.n)).toEqual([1, undefined]); t = 500; A.tick(); expect(sent.length).toBe(3); A.take({ a: [1] }); t = 9999; A.tick(); expect(sent.length).toBe(3);
  });
  it('si se corta el relevo, vuelve a entrar solo', async () => {
    const WS = fakeBroker(), got = []; let k;
    const h = room(WS, { host: true, id: 'H', onConn: (c) => { c.onData = (m) => got.push(m.n); } });
    const a = room(WS, { host: false, id: 'A', onConn: (c) => { k = c; } });
    await until(() => k && h.links[0] && h.links[0].ready);
    for (const s of [...WS.socks]) s.close(); await until(() => !h.links[0].ready); await until(() => h.links[0].ready && a.links[0].ready);
    k.send({ t: 'x', n: 5 }); await until(() => got.length); expect(got).toEqual([5]); h.close(); a.close();
  });
  it('con la red atascada se saltan las posiciones, nunca los golpes', async () => {
    const WS = fakeBroker(); let k; const a = room(WS, { host: false, id: 'A', onConn: (c) => { k = c; } }); await until(() => k);
    for (const s of WS.socks) s.bufferedAmount = 1e6;
    expect(k.send({ t: 's' })).toBe(false); expect(k.send({ t: 'hit' })).toBe(true); a.close();
  });
});
