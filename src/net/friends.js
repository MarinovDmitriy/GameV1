// Friends without a server of our own: every hunter has a permanent 8-letter code, which is also the name of a PeerJS peer kept open while the game runs.
// Whoever arrives second dials the first, so both see each other; the link carries only small notes: who I am, what I am doing, "come to this lobby".
import * as PJ from 'peerjs';
import { NET_PREFIX, CODE_CHARS, normCode } from './net.js';
import { cleanName } from '../progression/profile.js';

export const FRIENDS_KEY = 'lastbell.friends.v1', FRIEND_CODE = 8, MAX_FRIENDS = 24;
const PRE = `${NET_PREFIX}h-`, STATES = ['menu', 'lobby', 'solo', 'duo'], QUIET = 20000, DIAL = 12000;
const word = (n, rnd) => Array.from({ length: n }, () => CODE_CHARS[Math.floor(rnd() * CODE_CHARS.length)]).join('');
const secure = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;
export const isFriendCode = (s) => typeof s === 'string' && s.length === FRIEND_CODE && [...s].every((c) => CODE_CHARS.includes(c));
export const showCode = (s) => `${s.slice(0, 4)}-${s.slice(4)}`;
/** What somebody typed or pasted → { room } (5 letters), { friend } (8 letters) or null. Takes whole invite links too. */
export function readCode(text) {
  const t = String(text ?? ''), link = t.match(/[?&]join=([A-Za-z0-9]+)/), s = (link ? link[1] : t).toUpperCase().replace(/[^A-Z0-9]/g, '');
  return s.length === 5 ? { room: s } : isFriendCode(s) ? { friend: s } : null;
}

/** My code, the secret that keeps it mine at the signal server, and the list. Anything odd in storage is dropped. */
export function loadFriends(storage, rnd = secure) {
  let d = null; try { d = JSON.parse(storage.getItem(FRIENDS_KEY) || 'null'); } catch { /* broken: start clean */ }
  const out = { id: isFriendCode(d?.id) ? d.id : word(FRIEND_CODE, rnd), key: /^[A-Z0-9]{16}$/.test(d?.key) ? d.key : word(16, rnd), list: [] };
  for (const f of Array.isArray(d?.list) ? d.list : []) if (isFriendCode(f?.id) && f.id !== out.id && !out.list.some((o) => o.id === f.id) && out.list.length < MAX_FRIENDS) out.list.push({ id: f.id, name: cleanName(f.name) || 'Hunter', wait: !!f.wait });
  if (out.id !== d?.id || out.key !== d?.key) saveFriends(storage, out);
  return out;
}
export function saveFriends(storage, d) { try { storage.setItem(FRIENDS_KEY, JSON.stringify(d)); return true; } catch { return false; } }

/** H: { storage, name(), coat(), options() → PeerJS options, on(event, friend, data) }. Events: change, ask, yes, no, call, uncall, nah. */
export function makeFriends(H, Peer = PJ.Peer ?? PJ.default?.Peer) {
  const d = loadFriends(H.storage), links = new Map(), dials = new Map(), asks = new Map();   // links: id → { conn, st, code, heard }
  let peer = null, timer = 0, here = { st: 'menu', code: '' };
  const find = (id) => d.list.find((f) => f.id === id), save = () => saveFriends(H.storage, d), emit = (ev, f, x) => H.on?.(ev, f, x);
  const put = (conn, type, data = 0) => { if (conn?.open) try { conn.send(JSON.stringify([type, data])); } catch { /* closing */ } };
  const hi = (conn) => put(conn, 'hi', { name: H.name(), ...here });
  const me = () => ({ name: H.name(), coat: H.coat?.() ?? null }), coatId = (v) => (/^c\.[a-z]{2,12}$/.test(v) ? v : null);
  const shut = (conn) => { try { conn.close(); } catch { /* gone */ } };
  const api = {
    id: d.id, status: 'off', get asks() { return [...asks].map(([id, a]) => ({ id, name: a.name, coat: a.coat })); }, get size() { return d.list.length; },
    list: () => d.list.map((f) => { const l = links.get(f.id); return { ...f, on: !!l && !f.wait, st: l?.st ?? '', code: l?.code ?? '' }; }).sort((a, b) => b.on - a.on || a.name.localeCompare(b.name)),
    has: (id) => !!find(id),
    start() { if (!peer) open(); else api.poll(); },
    stop() { clearTimeout(timer); const p = peer; peer = null; links.clear(); dials.clear(); asks.clear(); api.status = 'off'; try { p?.destroy(); } catch { /* gone */ } },
    /** Dial every friend who is not here (they may have come while the signal was down). */
    poll() { if (api.status === 'on') for (const f of d.list) if (!links.has(f.id) || f.wait) dial(f.id); },
    add(id, name = '') {
      if (!isFriendCode(id) || id === d.id) return 'self'; if (asks.has(id)) { api.accept(id); return 'ok'; }
      const f = find(id); if (f && !f.wait) return 'known'; if (!f) { if (d.list.length >= MAX_FRIENDS) return 'full'; d.list.push({ id, name: cleanName(name) || showCode(id), wait: true }); save(); }
      api.start(); emit('change'); return 'ok';
    },
    accept(id) { const a = asks.get(id); if (!a) return; asks.delete(id); if (!find(id) && d.list.length < MAX_FRIENDS) d.list.push({ id, name: a.name, wait: false }); save(); put(a.conn, 'yes', { name: H.name() }); hi(a.conn); emit('change'); },
    refuse(id) { const a = asks.get(id); if (!a) return; asks.delete(id); put(a.conn, 'no'); setTimeout(() => shut(a.conn), 300); emit('change'); },
    remove(id) { d.list = d.list.filter((f) => f.id !== id); save(); const l = links.get(id); links.delete(id); if (l) shut(l.conn); emit('change'); },
    tell(id, type, data) { const l = links.get(id); if (!l) return false; put(l.conn, type, type === 'call' ? { ...data, coat: me().coat } : data); return true; },
    /** What I am doing; friends hear of it only when it changes. */
    state(st, code = '') { if (st === here.st && code === here.code) return; here = { st, code }; for (const l of links.values()) put(l.conn, 'st', here); },
    rename() { for (const l of links.values()) hi(l.conn); },
  };
  function open() {
    clearTimeout(timer); api.status = 'opening'; let p;
    try { p = new Peer(PRE + d.id, { ...H.options(), token: d.key }); } catch (e) { console.error(e); api.status = 'error'; return; }
    peer = p;
    const again = (ms) => { clearTimeout(timer); timer = setTimeout(() => { if (peer !== p) return; if (p.destroyed) open(); else if (p.disconnected) try { p.reconnect(); } catch { open(); } }, ms); };
    p.on('open', () => { if (peer !== p) return; api.status = 'on'; api.poll(); emit('change'); });
    p.on('connection', (c) => { if (peer === p) wire(c, false); });
    p.on('disconnected', () => { if (peer === p) { api.status = 'opening'; again(4000); } });
    p.on('error', (e) => {
      if (peer !== p) return;
      if (e.type === 'peer-unavailable') { const id = String(e.message).split(PRE)[1]?.slice(0, FRIEND_CODE), c = dials.get(id); if (c) { dials.delete(id); shut(c); } return; }   // simply not here
      if (p.destroyed || p.disconnected) { api.status = 'error'; again(15000); emit('change'); }
    });
  }
  function dial(id) {
    if (dials.has(id) || links.has(id) && !find(id)?.wait) return;
    const old = links.get(id); if (old?.conn.open) { put(old.conn, 'add', me()); return; }
    const c = peer.connect(PRE + id, { reliable: true, serialization: 'raw', metadata: { ch: 'f' } }); if (!c) return;
    dials.set(id, c); setTimeout(() => { if (dials.get(id) === c) { dials.delete(id); if (!c.open) shut(c); } }, DIAL).unref?.(); wire(c, true);
  }
  function wire(c) {
    const id = String(c.peer).startsWith(PRE) ? c.peer.slice(PRE.length) : ''; if (!isFriendCode(id)) { shut(c); return; }   // the signal server vouches for the sender's name
    const opened = () => { const f = find(id); if (dials.get(id) === c) dials.delete(id); if (f) { hi(c); if (f.wait) put(c, 'add', me()); } else setTimeout(() => { if (!find(id) && asks.get(id)?.conn !== c) shut(c); }, 10000).unref?.(); };
    if (c.open) opened(); else c.on('open', opened);
    c.on('data', (raw) => { let m; try { m = JSON.parse(raw); } catch { return; } if (Array.isArray(m)) heard(id, c, m[0], m[1] ?? {}); });
    const gone = () => { if (links.get(id)?.conn === c) { links.delete(id); emit('uncall', find(id)); emit('change'); } if (asks.get(id)?.conn === c) { asks.delete(id); emit('change'); } if (dials.get(id) === c) dials.delete(id); };
    c.on('close', gone); c.on('error', gone);
  }
  function heard(id, c, type, x) {
    const f = find(id);
    if (type === 'add') {
      if (f) { f.wait = false; f.name = cleanName(x.name) || f.name; save(); put(c, 'yes', { name: H.name() }); hi(c); emit('change'); }
      else if (asks.has(id) || asks.size < 5) { const fresh = !asks.has(id); asks.set(id, { name: cleanName(x.name) || 'Hunter', coat: coatId(x.coat), conn: c }); if (fresh) { emit('ask', { id, name: asks.get(id).name }); emit('change'); } }
      return;
    }
    if (!f) return;   // strangers can only ask
    if (type === 'yes') { const news = f.wait; f.wait = false; f.name = cleanName(x.name) || f.name; save(); hi(c); if (news) emit('yes', f); emit('change'); return; }
    if (type === 'no') { if (f.wait) { api.remove(id); emit('no', f); } return; }
    if (type === 'hi') { if (f.wait) return; const n = cleanName(x.name); if (n && n !== f.name) { f.name = n; save(); } links.set(id, { conn: c }); }
    const l = links.get(id); if (!l) return; l.heard = performance.now();
    if (type === 'hi' || type === 'st') { const st = STATES.includes(x.st) ? x.st : 'menu', code = normCode(x.code); if (l.st !== st || l.code !== code) { l.st = st; l.code = code; emit('change'); } }
    else if (type === 'call') { const code = normCode(x.code); if (code.length === 5) emit('call', f, { code, coat: coatId(x.coat) }); }
    else if (type === 'uncall' || type === 'nah') emit(type, f);
  }
  setInterval(() => { const t = performance.now(); for (const [id, l] of links) { put(l.conn, 'p'); if (t - l.heard > QUIET) { links.delete(id); shut(l.conn); emit('uncall', find(id)); emit('change'); } } }, 5000).unref?.();
  return api;
}
