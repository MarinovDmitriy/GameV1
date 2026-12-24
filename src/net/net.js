// Online co-op transport: WebRTC data channels via PeerJS. Host-authoritative (host runs the world, client sends intents).
// Two channels: 'r' reliable+ordered (events) and 'u' unreliable (20 Hz snapshots, player poses).
// Signaling: PeerJS cloud by default (no account); override with ?peer=host:port[/path] (tests run a local server).
// NAT: Google STUN and the public PeerJS relays by default; an own TURN relay (some mobile / strict networks need it) can be set in-game, stored locally only.
import * as PJ from 'peerjs';
const Peer = PJ.Peer ?? PJ.default?.Peer;

export const NET_PREFIX = 'lastbell-v1-';
export const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   // no 0/O/1/I
export const makeCode = (rnd = Math.random) => Array.from({ length: 5 }, () => CODE_CHARS[Math.floor(rnd() * CODE_CHARS.length)]).join('');
export const normCode = (s) => String(s ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);

// The relays PeerJS ships as its defaults: used only when two networks refuse to talk directly (mobile operators do that)
const PUBLIC_TURN = { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' };

export function peerOptions(search = location.search, turn = null) {
  const q = new URLSearchParams(search), o = { debug: 0, config: { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }, PUBLIC_TURN] } };
  const ps = q.get('peer');
  if (ps) { const m = ps.match(/^([^:/]+)(?::(\d+))?(\/.*)?$/); if (m) Object.assign(o, { host: m[1], port: +(m[2] ?? 9000), path: m[3] ?? '/', secure: q.get('peerSecure') === '1' }); }
  if (turn?.urls) o.config.iceServers.push({ urls: turn.urls, username: turn.username, credential: turn.credential });
  return o;
}

export function makeNet({ turn = null, search } = {}) {
  const handlers = {};
  const net = {
    role: null, code: '', status: 'idle', error: '', peer: null, r: null, u: null, connected: false, rtt: 0,
    stats: { up: 0, down: 0, upRate: 0, downRate: 0 },
    on(type, fn) { (handlers[type] ??= []).push(fn); return net; },
    emit(type, data) { for (const fn of handlers[type] ?? []) fn(data); },
    send(type, data) { if (net.r?.open) { const s = JSON.stringify([type, data]); net.stats.up += s.length; net.r.send(s); } },
    sendU(buf) { if (net.u?.open) { net.stats.up += buf.byteLength; net.u.send(buf); } },
    close() { try { net.r?.close(); net.u?.close(); net.peer?.destroy(); } catch { /* already gone */ } Object.assign(net, { role: null, code: '', status: 'idle', connected: false, r: null, u: null, peer: null }); },
  };
  const opts = () => peerOptions(search ?? location.search, turn);

  function wire(conn) {
    const isU = conn.label === 'u' || conn.metadata?.ch === 'u';
    conn.on('data', (d) => {
      if (isU) { const b = d instanceof ArrayBuffer ? d : d?.buffer ?? d; net.stats.down += b.byteLength ?? 0; net.emit('u', b); return; }
      net.stats.down += d.length ?? 0;
      let msg; try { msg = JSON.parse(d); } catch { return; }
      const [type, data] = msg;
      if (type === '_ping') { net.send('_pong', data); return; }
      if (type === '_pong') { net.rtt = performance.now() - data; return; }
      net.emit(type, data);
    });
    conn.on('close', () => lost('closed'));
    conn.on('error', (e) => lost(String(e?.type ?? e)));
    if (isU) net.u = conn; else net.r = conn;
    const ready = () => { if (net.r?.open && net.u?.open && !net.connected) { net.connected = true; net.status = 'connected'; net.emit('connected'); } };
    if (conn.open) ready(); else conn.on('open', ready);
  }
  function lost(why) {
    if (!net.connected && net.status !== 'connecting' && net.status !== 'hosting') return;
    const was = net.connected; net.connected = false; net.status = 'lost'; net.error = why;
    if (was) net.emit('disconnected', why);
  }
  // keep-alive + RTT + bandwidth meter
  let tick = 0;
  setInterval(() => {
    if (net.connected) net.send('_ping', performance.now());
    tick++; if (tick % 2 === 0) { net.stats.upRate = net.stats.up / 2; net.stats.downRate = net.stats.down / 2; net.stats.up = net.stats.down = 0; }
  }, 1000);

  net.host = (code = makeCode()) => new Promise((resolve, reject) => {
    net.close(); net.role = 'host'; net.code = code; net.status = 'opening';
    const peer = new Peer(NET_PREFIX + code, opts()); net.peer = peer;
    peer.on('open', () => { net.status = 'hosting'; resolve(code); });
    peer.on('connection', (conn) => {
      if (net.connected && conn.metadata?.ch === 'r') { conn.on('open', () => { conn.send(JSON.stringify(['_full', 1])); setTimeout(() => conn.close(), 300); }); return; }
      wire(conn);
    });
    peer.on('error', (e) => {
      if (e.type === 'unavailable-id') { net.close(); net.host().then(resolve, reject); return; }   // code collision: re-roll
      net.error = e.type ?? String(e); if (net.status === 'opening') { net.status = 'error'; reject(e); } else lost(net.error);
    });
    peer.on('disconnected', () => { try { peer.reconnect(); } catch { /* destroyed */ } });   // lost the signaling server only
  });

  net.join = (code) => new Promise((resolve, reject) => {
    net.close(); net.role = 'client'; net.code = normCode(code); net.status = 'connecting';
    const peer = new Peer(opts()); net.peer = peer;
    const fail = (e) => { if (net.connected) return; net.status = 'error'; net.error = e?.type ?? String(e); reject(e); };
    const timer = setTimeout(() => fail({ type: 'timeout' }), 15000);
    peer.on('open', () => {
      const id = NET_PREFIX + net.code;
      wire(peer.connect(id, { label: 'r', reliable: true, serialization: 'raw', metadata: { ch: 'r' } }));
      wire(peer.connect(id, { label: 'u', reliable: false, serialization: 'raw', metadata: { ch: 'u' } }));
    });
    net.on('connected', () => { clearTimeout(timer); resolve(); });
    net.on('_full', () => fail({ type: 'room-full' }));
    peer.on('error', (e) => { clearTimeout(timer); fail(e.type === 'peer-unavailable' ? { type: 'no-room' } : e); });
  });
  return net;
}

export const NET_ERRORS = {
  'no-room': 'NO VIGIL WITH THAT CODE', timeout: 'COULD NOT REACH YOUR PARTNER — TRY A TURN RELAY (PLAY TOGETHER → RELAY)',
  'room-full': 'THAT VIGIL ALREADY HAS TWO', network: 'NO CONNECTION TO THE SIGNAL SERVER', 'server-error': 'SIGNAL SERVER ERROR',
  'browser-incompatible': 'THIS BROWSER CANNOT DO WEBRTC',
};
