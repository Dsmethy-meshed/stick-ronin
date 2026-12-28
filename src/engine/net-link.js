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
/* por orden de preferencia. Medidos el 28 dic 2026 a 14-28 mensajes/s: HiveMQ 82 ms y Mosquitto 93 ms, los dos sin perder ninguno.
   EMQX se quitó: por la tarde perdía 8 de cada 10 */
export const BROKERS = ['wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
export const PEER_PREFIX = 'stickronin-';
/* mensajes de posición: si la red va atascada se saltan (el siguiente trae lo último); los demás no se pierden nunca */
export const SKIPPABLE = new Set(['s', 'zs']);
export const MAX_BUFFER = 48 * 1024;
/* el relevo público pierde mensajes sueltos (28 dic 2026: a veces se perdía el de «empezar»). Por él, todo lo que no caduque enseguida
   va numerado, se confirma y se repite hasta que llega; se entrega una vez y en orden */
const LOOSE = new Set([...SKIPPABLE, 'pi', 'po']);
export const RESEND = { first: 450, grow: 1.4, max: 1100, tries: 18 };
export function reliable(post, deliver, now = () => performance.now()) {
  let sn = 0, rn = null, acks = []; const out = new Map(), held = new Map();
  const put = (q, t) => { q.at = t; q.wait = q.tries++ ? Math.min(RESEND.max, q.wait * RESEND.grow) : RESEND.first; return post({ m: q.m, n: q.n, b: out.keys().next().value }); };
  return {
    send(m) { if (LOOSE.has(m.t)) return post({ m }); const q = { m, n: ++sn, tries: 0, at: 0, wait: 0 }; out.set(q.n, q); put(q, now()); return true; },
    /* d = { m, n: número, b: el más bajo que el otro sigue repitiendo } o { a: [confirmados] } */
    take(d) {
      if (Array.isArray(d.a)) { for (const n of d.a) out.delete(n); return; } if (!d.m) return; if (!d.n) { deliver(d.m); return; }
      acks.push(d.n); const b = Math.min(d.b || d.n, d.n); if (rn === null) rn = b - 1; if (d.n > rn) held.set(d.n, d.m);
      for (;;) { if (held.has(rn + 1)) { const m = held.get(++rn); held.delete(rn); deliver(m); } else if (rn < b - 1) rn++; /* a ese ya ha renunciado */ else break; }
    },
    tick() { const t = now(); if (acks.length) { post({ a: acks }); acks = []; } for (const [n, q] of out) if (t - q.at > q.wait) { if (q.tries >= RESEND.tries) out.delete(n); else put(q, t); } },
    get pending() { return out.size; },
  };
}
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
  const relayConns = new Map(), beat = setInterval(() => { for (const k of relayConns.values()) k.R.tick(); }, 60);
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
      if (!k) { const R = reliable((d) => B.send(host ? down(cid) : up, { f: id, ...d }, !!d.m && SKIPPABLE.has(d.m.t)), (m) => { m.from = cid === 'h' ? k.who : cid; k.onData && k.onData(m); }); k = mk('relay', (m) => R.send(m), () => relayConns.delete(key)); k.R = R; k.rank = 1 + brokers.indexOf(B.url); relayConns.set(key, k); if (host) onConn(k); }
      return k;
    };
    L.links = brokers.map((url) => brokerLink(url, { key: K.key, sub: host ? up : down(id), WS,
      onReady: (B) => { if (L.closed) return; onUp && onUp('relay'); if (!host) onConn(conn(B, 'h')); },
      onMsg: (m, B) => { if (L.closed || !m || typeof m.f !== 'string' || !m.m && !m.a) return; if (host && !m.m && !relayConns.has(B.url + '|' + m.f)) return; const k = conn(B, host ? m.f : 'h'); k.who = m.f; k.R.take(m); } }));
  })();

  function close() { if (L.closed) return; L.closed = true; clearInterval(beat); for (const b of L.links) b.close(); const p = L.peer; if (p) setTimeout(() => { try { p.destroy(); } catch (_) { /* ya cerrado */ } }, 150); }
  return L;
}

/**
 * «Jugar cerca» (29 dic 2026): canal directo dentro de la misma wifi, sin servidores (iceServers vacío: o es la misma red o no sale).
 * Los dos ya están en la sala: se presentan con send(quién, dato) por el camino que tengan. El navegador esconde la dirección del móvil en la
 * wifi salvo con permiso de micrófono; basta con que lo dé quien llama. call(quién) → true si conecta. onConn(conn, quién) en los dos lados.
 */
export function nearLink({ send, onConn, RTC = globalThis.RTCPeerConnection, gather = 2500, limit = 12000 }) {
  const S = new Map(); let dead = false;
  const end = (sid) => { const s = S.get(sid); if (!s) return; S.delete(sid); clearTimeout(s.to); clearTimeout(s.off); const k = s.k; if (k && k.open) { k.open = false; k.onClose && k.onClose(); } s.done(false); try { s.pc.close(); } catch (_) { /* ya cerrado */ } };
  const make = (who, sid) => {
    const pc = new RTC({ iceServers: [] }), s = { pc, who, k: null, done() {} }; S.set(sid, s); s.to = setTimeout(() => end(sid), limit);
    s.wire = (dc) => {
      dc.onopen = () => { clearTimeout(s.to); if (dead) return;
        s.k = { kind: 'near', rank: -1, open: true, onData: null, onClose: null, close: () => end(sid), send: (m) => { if (dc.readyState !== 'open' || SKIPPABLE.has(m.t) && dc.bufferedAmount > MAX_BUFFER) return false; dc.send(JSON.stringify(m)); return true; } };
        onConn(s.k, who); s.done(true); };
      dc.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch (_) { return; } if (m && s.k && s.k.onData) { m.from = who; s.k.onData(m); } };
      dc.onclose = () => end(sid);
    };
    pc.ondatachannel = (e) => s.wire(e.channel);
    /* se han alejado: a los 2,5 s sin verse se vuelve por internet */
    pc.onconnectionstatechange = () => { const c = pc.connectionState; clearTimeout(s.off); if (c === 'failed' || c === 'closed') end(sid); else if (c === 'disconnected') s.off = setTimeout(() => end(sid), 2500); };
    return s;
  };
  const ready = (pc) => new Promise((r) => { if (pc.iceGatheringState === 'complete') return r(); const t = setTimeout(r, gather); pc.onicegatheringstatechange = () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); r(); } }; });
  return {
    call(who) {
      const sid = Math.random().toString(36).slice(2, 12), s = make(who, sid), P = new Promise((r) => { s.done = r; });
      (async () => { s.wire(s.pc.createDataChannel('sr')); await s.pc.setLocalDescription(await s.pc.createOffer()); await ready(s.pc); if (S.has(sid)) send(who, { k: 'o', i: sid, s: s.pc.localDescription.sdp }); })().catch(() => end(sid));
      return P;
    },
    async take(who, d) {
      if (dead || !d || typeof d.i !== 'string' || typeof d.s !== 'string') return;
      try {
        if (d.k === 'a') { const s = S.get(d.i); if (s && s.who === who) await s.pc.setRemoteDescription({ type: 'answer', sdp: d.s }); return; }
        if (d.k !== 'o' || S.has(d.i) || S.size > 8) return;
        const s = make(who, d.i); await s.pc.setRemoteDescription({ type: 'offer', sdp: d.s }); await s.pc.setLocalDescription(await s.pc.createAnswer()); await ready(s.pc);
        if (S.has(d.i)) send(who, { k: 'a', i: d.i, s: s.pc.localDescription.sdp });
      } catch (_) { end(d.i); }
    },
    close() { dead = true; setTimeout(() => { for (const sid of [...S.keys()]) end(sid); }, 150); },
  };
}

if (typeof window !== 'undefined') window.SRNET = { openLink, nearLink, BROKERS, SKIPPABLE };
