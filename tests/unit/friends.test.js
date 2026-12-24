import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadFriends, readCode, makeFriends, isFriendCode, FRIENDS_KEY } from '../../src/net/friends.js';
import { exportAll, importAll, eraseAll } from '../../src/progression/profile.js';
const store = (o = {}) => { const m = new Map(Object.entries(o)); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) }; };
const tick = (ms = 5) => new Promise((r) => setTimeout(r, ms));

/** PeerJS in a room: peers by id, connections that open and carry strings. */
function world() {
  const at = new Map(), ev = (o) => Object.assign(o, { h: {}, on(t, f) { (o.h[t] ??= []).push(f); }, fire(t, x) { for (const f of o.h[t] ?? []) f(x); } });
  return class { constructor(id) { ev(this); this.id = id; at.set(id, this); setTimeout(() => this.fire('open')); }
    connect(to) {
      const a = ev({ peer: to, open: false }), b = ev({ peer: this.id, open: false }), tie = (x, y) => { x.send = (d) => setTimeout(() => y.open && y.fire('data', d)); x.close = () => { for (const c of [x, y]) if (c.open) { c.open = false; setTimeout(() => c.fire('close')); } }; }; tie(a, b); tie(b, a);
      setTimeout(() => { const p = at.get(to); if (!p) { this.fire('error', { type: 'peer-unavailable', message: `Could not connect to peer ${to}` }); return; } p.fire('connection', b); a.open = b.open = true; a.fire('open'); b.fire('open'); }); return a;
    } destroy() { at.delete(this.id); } };
}
const hunter = (P, name) => { const log = [], f = makeFriends({ storage: store(), name: () => name, options: () => ({}), on: (e, x, y) => log.push([e, x?.name, y]) }, P); return { f, log, has: (e) => log.some((l) => l[0] === e) }; };

test('codes: a lobby, a friend, a pasted link, rubbish', () => {
  assert.deepEqual(readCode('ab2de'), { room: 'AB2DE' }); assert.deepEqual(readCode(' abcd-efgh '), { friend: 'ABCDEFGH' });
  assert.deepEqual(readCode('https://x.y/?a=1&join=QWERT'), { room: 'QWERT' }); assert.equal(readCode('hello world'), null); assert.equal(readCode(null), null);
});
test('the list survives reloads, backups and an erased profile; broken entries do not', () => {
  const s = store(), a = loadFriends(s); assert.ok(isFriendCode(a.id)); assert.equal(loadFriends(s).id, a.id); assert.equal(loadFriends(s).key, a.key);
  s.setItem(FRIENDS_KEY, JSON.stringify({ ...a, list: [{ id: 'ABCDEFGH', name: '<b>Vi' }, { id: 'ABCDEFGH' }, { id: a.id }, { id: 'no' }, null] }));
  const b = loadFriends(s); assert.deepEqual(b.list, [{ id: 'ABCDEFGH', name: 'bVi', wait: false }]);
  s.setItem(FRIENDS_KEY, JSON.stringify(b)); const t = store(); assert.ok(importAll(t, exportAll(s))); assert.equal(loadFriends(t).id, a.id); eraseAll(s); assert.equal(loadFriends(s).list.length, 1);
});
test('ask, accept, see each other, call, forget', async () => {
  const P = world(), a = hunter(P, 'Sayo'), b = hunter(P, 'Vika'); b.f.start(); await tick();
  assert.equal(a.f.add(a.f.id), 'self'); assert.equal(a.f.add(b.f.id), 'ok'); await tick(40);
  assert.ok(b.has('ask')); assert.equal(b.f.asks[0].name, 'Sayo'); assert.equal(a.f.list()[0].on, false, 'not a friend until they say so');
  assert.equal(b.f.tell(a.f.id, 'call', { code: 'QWERT' }), false); b.f.accept(a.f.id); await tick(40);
  assert.deepEqual([a.f.list()[0].name, a.f.list()[0].on, b.f.list()[0].on], ['Vika', true, true]); assert.ok(a.has('yes'));
  a.f.state('lobby', 'QWERT'); await tick(20); assert.deepEqual([b.f.list()[0].st, b.f.list()[0].code], ['lobby', 'QWERT']);
  a.f.tell(b.f.id, 'call', { code: 'QWERT' }); await tick(20); assert.deepEqual(b.log.find((l) => l[0] === 'call'), ['call', 'Sayo', { code: 'QWERT', coat: null }]);
  b.f.remove(a.f.id); await tick(20); assert.equal(a.f.list()[0].on, false);
  a.f.tell(b.f.id, 'call', { code: 'QWERT' }); a.f.poll(); await tick(40); assert.equal(b.log.filter((l) => l[0] === 'call').length, 1, 'a forgotten friend cannot call');
});
test('a friend who is not in the game is asked when they come; both adding each other needs no answer', async () => {
  const P = world(), a = hunter(P, 'Sayo'), b = hunter(P, 'Vika'); a.f.add(b.f.id); await tick(30); assert.equal(a.f.list()[0].wait, true);
  b.f.add(a.f.id); await tick(40); assert.deepEqual([a.f.list()[0].on, b.f.list()[0].on], [true, true]); assert.ok(!b.has('ask'));
});
