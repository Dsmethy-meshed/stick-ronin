/**
 * Stick Rōnin 3D · Enlace de las salas (SRNET)
 *
 * Con datos móviles casi nunca se puede ir de móvil a móvil: las operadoras meten a muchos clientes detrás de la misma
 * dirección. Los relevos TURN gratuitos que trae PeerJS (eu-0/us-0.turn.peerjs.com) ya no existen (comprobado el 28 dic 2026).
 * Por eso el enlace usa dos caminos a la vez:
 *  - directo (WebRTC con PeerJS): el más rápido; sale con la misma wifi y en muchas casas;
 *  - relevo (MQTT sobre WebSocket en servidores públicos): sale con cualquier red que abra páginas web.
 * Lo que pasa por el relevo va cifrado (AES-GCM) con una clave sacada del código de la sala, y el canal no lleva el código.
 * Una conexión es siempre { kind, rank (0 = la mejor), open, send(obj), close(), onData, onClose }.
 */
/* por orden de preferencia: medido el 28 dic 2026 a 15 mensajes/s, el primero entrega todos y el segundo pierde 1 de cada 4 */
export const BROKERS = ['wss://broker.hivemq.com:8884/mqtt', 'wss://broker.emqx.io:8084/mqtt'];
export const PEER_PREFIX = 'stickronin-';
/* mensajes de posición: si la red va atascada se saltan (el siguiente trae lo último); los demás no se pierden nunca */
export const SKIPPABLE = new Set(['s', 'zs']);
export const MAX_BUFFER = 48 * 1024;
const te = new TextEncoder(), td = new TextDecoder();

/* ---------- MQTT 3.1.1, lo justo: conectar, suscribirse, publicar sin acuse y latido ---------- */
const str = (s) => { const b = te.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
export function packet(type, body) {
  const len = []; let n = body.length;
  do { let d = n % 128; n = (n / 128) | 0; if (n) d |= 128; len.push(d); } while (n);
  const o = new Uint8Array(1 + len.length + body.length); o[0] = type; o.set(len, 1); o.set(body, 1 + len.length); return o;
}
export const mqConnect = (id, keep = 30) => packet(0x10, [...str('MQTT'), 4, 2, keep >> 8, keep & 255, ...str(id)]);
export const mqSubscribe = (topic, pid = 1) => packet(0x82, [pid >> 8, pid & 255, ...str(topic), 0]);
export function mqPublish(topic, data) { const t = str(topic), b = new Uint8Array(t.length + data.length); b.set(t); b.set(data, t.length); return packet(0x30, b); }
export const mqPing = () => packet(0xc0, []);
/** junta los trozos que van llegando y devuelve los paquetes completos */
export function mqReader() {
  let buf = new Uint8Array(0);
  return (chunk) => {
    const n = new Uint8Array(buf.length + chunk.length); n.set(buf); n.set(chunk, buf.length); buf = n;
    const out = [];
    for (;;) {
      if (buf.length < 2) break;
      let len = 0, mul = 1, i = 1, done = false;
      while (i < buf.length && i < 5) { const d = buf[i++]; len += (d & 127) * mul; mul *= 128; if (!(d & 128)) { done = true; break; } }
      if (!done || buf.length < i + len) break;
      const type = buf[0] & 0xf0, body = buf.slice(i, i + len); buf = buf.slice(i + len);
      if (type === 0x30) { const tl = (body[0] << 8) | body[1]; out.push({ type, topic: td.decode(body.subarray(2, 2 + tl)), data: body.slice(2 + tl) }); } else out.push({ type, body });
    }
    return out;
  };
}

/* ---------- cifrado con el código de la sala ---------- */
export async function roomKeys(code, C = globalThis.crypto) {
  const base = await C.subtle.importKey('raw', te.encode(code), 'PBKDF2', false, ['deriveBits']);
  const bits = new Uint8Array(await C.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: te.encode('stick-ronin-sala-1'), iterations: 60000 }, base, 384));
  const key = await C.subtle.importKey('raw', bits.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']);
  return { topic: 'sr3d/' + [...bits.slice(32)].map((b) => b.toString(16).padStart(2, '0')).join(''), key };
}
export async function seal(key, obj, C = globalThis.crypto) {
  const iv = C.getRandomValues(new Uint8Array(12)), ct = new Uint8Array(await C.subtle.encrypt({ name: 'AES-GCM', iv }, key, te.encode(JSON.stringify(obj))));
  const o = new Uint8Array(12 + ct.length); o.set(iv); o.set(ct, 12); return o;
}
export async function unseal(key, data, C = globalThis.crypto) {
  return JSON.parse(td.decode(await C.subtle.decrypt({ name: 'AES-GCM', iv: data.subarray(0, 12) }, key, data.subarray(12))));
}

/** un servidor de relevo: se reconecta solo mientras no se cierre */
export function brokerLink(url, { sub, key, onReady, onMsg, WS = globalThis.WebSocket }) {
  let ws = null, ready = false, dead = false, tries = 0, ping = 0, retry = 0, tx = Promise.resolve(), rx = Promise.resolve();
  const L = { url, get ready() { return ready; }, send, close };
  function open() {
    if (dead) return; const read = mqReader();
    let me; try { me = ws = new WS(url, 'mqtt'); } catch (_) { return again(); }
    me.binaryType = 'arraybuffer';
    me.onopen = () => me.send(mqConnect('sr' + Math.random().toString(36).slice(2, 14)));
    me.onmessage = (e) => { for (const p of read(new Uint8Array(e.data))) {
      if (p.type === 0x20) { if (p.body[1]) { me.close(); return; } me.send(mqSubscribe(sub)); }
      else if (p.type === 0x90) { ready = true; tries = 0; clearInterval(ping); ping = setInterval(() => { try { me.send(mqPing()); } catch (_) { /* se está cerrando */ } }, 20000); onReady && onReady(L); }
      else if (p.type === 0x30) rx = rx.then(() => unseal(key, p.data)).then((m) => { if (!dead) onMsg(m, L); }).catch(() => { /* mensaje de otro o roto */ });
    } };
    me.onclose = () => { if (ws === me) { ready = false; clearInterval(ping); again(); } };
    me.onerror = () => { try { me.close(); } catch (_) { /* ya cerrado */ } };
  }
  function again() { if (dead) return; clearTimeout(retry); retry = setTimeout(open, Math.min(8000, 700 * 2 ** tries++)); }
  function send(topic, obj, skip) {
    if (!ready || dead) return false; if (skip && ws.bufferedAmount > MAX_BUFFER) return false;
    const w = ws; tx = tx.then(() => seal(key, obj)).then((d) => { if (w.readyState === 1) w.send(mqPublish(topic, d)); }).catch(() => { /* se cerró a mitad */ });
    return true;
  }
  /* espera a que salga lo pendiente (p. ej. «cierro la sala») antes de cortar */
  function close() { if (dead) return; const w = ws; clearInterval(ping); clearTimeout(retry); tx.finally(() => { dead = true; setTimeout(() => { try { w && w.close(); } catch (_) { /* ya cerrado */ } }, 150); }); }
  open(); return L;
}

/**
 * Abre la sala (host) o entra en ella. Avisa con:
 *  onUp(kind)            hay un camino listo ('p2p' | 'relay')
 *  onConn(conn)          anfitrión: alguien nuevo; invitado: un camino hacia el anfitrión
 *  onTaken()             otra sala usa ese código
 */
export function openLink({ host, code, id, onUp, onConn, onTaken, loadPeer, relayOnly = false, brokers = BROKERS, WS }) {
  const L = { peer: null, links: [], closed: false, close };
  const relayConns = new Map();
  const mk = (kind, send, stop) => ({ kind, rank: 0, send, close: stop || (() => {}), onData: null, onClose: null, open: true });

  /* camino directo */
  if (!relayOnly) (async () => {
    try { await loadPeer(); } catch (_) { return; }
    if (L.closed || !globalThis.Peer) return;
    const pid = PEER_PREFIX + code;
    const cfg = { config: { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }], sdpSemantics: 'unified-plan' } };
    const peer = L.peer = host ? new globalThis.Peer(pid, cfg) : new globalThis.Peer(cfg);
    const wrap = (c) => {
      const k = mk('p2p', (m) => { const b = c.dataChannel && c.dataChannel.bufferedAmount; if (!c.open || SKIPPABLE.has(m.t) && b > MAX_BUFFER) return false; c.send(m); return true; }, () => c.close());
      c.on('data', (d) => k.onData && k.onData(d)); c.on('close', () => { if (k.open) { k.open = false; k.onClose && k.onClose(); } });
      c.on('open', () => { if (!L.closed) onConn(k); });
    };
    peer.on('open', () => { if (L.closed) return; onUp && onUp('p2p'); if (host) return; if (!L.dialed) { L.dialed = true; wrap(peer.connect(pid, { serialization: 'json' })); } });
    peer.on('connection', wrap);
    /* el servidor que presenta a los móviles se corta a menudo con datos: la partida sigue y se vuelve a conectar solo */
    peer.on('disconnected', () => { if (!L.closed) setTimeout(() => { try { if (!L.closed && !peer.destroyed) peer.reconnect(); } catch (_) { /* nada que hacer */ } }, 2000); });
    peer.on('error', (e) => { if (host && e && e.type === 'unavailable-id' && !L.closed) onTaken && onTaken(); });
  })();

  /* camino por relevo */
  (async () => {
    let K; try { K = await roomKeys(code); } catch (_) { return; }
    if (L.closed) return;
    const up = K.topic + '/h', down = (cid) => K.topic + '/c/' + cid;
    const conn = (B, cid) => {
      const key = B.url + '|' + cid; let k = relayConns.get(key);
      if (!k) { k = mk('relay', (m) => B.send(host ? down(cid) : up, { f: id, m }, SKIPPABLE.has(m.t)), () => relayConns.delete(key)); k.rank = 1 + brokers.indexOf(B.url); relayConns.set(key, k); if (host) onConn(k); }
      return k;
    };
    L.links = brokers.map((url) => brokerLink(url, { key: K.key, sub: host ? up : down(id), WS,
      onReady: (B) => { if (L.closed) return; onUp && onUp('relay'); if (!host) onConn(conn(B, 'h')); },
      onMsg: (m, B) => { if (L.closed || !m || typeof m.f !== 'string' || !m.m) return; const k = conn(B, host ? m.f : 'h'); m.m.from = m.f; k.onData && k.onData(m.m); } }));
  })();

  function close() { if (L.closed) return; L.closed = true; for (const b of L.links) b.close(); const p = L.peer; if (p) setTimeout(() => { try { p.destroy(); } catch (_) { /* ya cerrado */ } }, 150); }
  return L;
}

if (typeof window !== 'undefined') window.SRNET = { openLink, BROKERS, SKIPPABLE };
