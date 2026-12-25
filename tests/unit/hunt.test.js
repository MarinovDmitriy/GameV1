// The flying sword sees whom the hunter means, goes on to the next, and The Serpent takes the relic's place.
import test from 'node:test'; import assert from 'node:assert/strict';
import { aimAt, chainFrom, callHunt, weaponHunt, huntCooldown, huntCount, HUNTS } from '../../src/combat/hunt.js';
import { makeRun } from '../../src/progression/run.js'; import { shaveRelic, tickRelics, makeRelicState } from '../../src/progression/relics.js'; import { makeWorld } from '../../src/world/collision.js'; import { WEAPONS } from '../../src/data/weapons.js';
import { makeCombat, tickCombat } from '../../src/combat/combat.js'; import { encodePose, decodePose } from '../../src/net/snapshot.js';
const mob = (x, z, o = {}) => ({ active: true, state: 'move', x, y: 0, z, radius: 0.4, height: 2, hp: 1e9, maxHp: 1e9, ...o }), eye = { x: 0, y: 1.6, z: 0 }, near = (L) => ({ near: () => L, list: L });
const armed = (n = 0) => { const run = makeRun('requiem', 1); run.loadout[2] = 'unburied'; run.slot = 2; run.feudN = n; return run; }, see = (L, yaw = 0, pitch = 0, world = null) => ({ mobs: near(L), world, eye, yaw, pitch });
test('it takes the one under the sight, not the one nearest to the hunter', () => {
  const a = mob(-3, -4), b = mob(0, -9), c = mob(0, 3), fly = mob(3, -8, { y: 5 }), L = [a, b, c, fly]; assert.equal(aimAt(see(L), 16), b); assert.equal(aimAt(see(L, Math.atan2(3, 4)), 16), a); assert.equal(aimAt(see([c]), 16), null, 'not behind the back at arm\'s length and more');
  assert.equal(aimAt(see([fly, mob(3, -8.5)], -Math.atan2(3, 8), 0.5), 16), fly, 'the one in the air'); assert.equal(aimAt(see([mob(0, -20)]), 16), null); assert.equal(aimAt(see([mob(0, -5, { state: 'dead' })]), 16), null);
  const wall = makeWorld([{ type: 'box', minX: -9, maxX: 9, minZ: -4, maxZ: -3, top: 9, bottom: 0 }], 40); assert.equal(aimAt(see([mob(0, -6)], 0, 0, wall), 16), null, 'not through a wall');
});
test('from one to the next: nearest first, nobody twice, no leap across the hall', () => { const L = [mob(0, -5), mob(2, -5), mob(5, -5), mob(-15, -5)], c = chainFrom(see(L), L[0], 6, 24); assert.deepEqual(c, L.slice(0, 3)); assert.equal(chainFrom(see(L), L[0], 2, 24).length, 2); });
function serpent(run, L) { const hits = [], q = []; const r = callHunt({ run, rng: { next: () => 0.99, range: (a) => a, chance: () => false }, player: eye, eye, yaw: () => 0, pitch: () => 0, world: null, mobs: near(L), damageMob: (m, d, o) => hits.push([m, d, o]), later: (t, fn) => q.push([t, fn]), send: () => undefined }); q.sort((a, b) => a[0] - b[0]).forEach(([, f]) => f()); return { r, hits }; }
test('The Serpent goes through as many as the feud allows, and round again when they are few', () => {
  const run = armed(), many = Array.from({ length: 12 }, (_, i) => mob(i - 6, -7)); assert.equal(new Set(serpent(run, many).hits.map((h) => h[0])).size, 5); assert.equal(serpent(armed(80), many).hits.length, 9);
  const one = serpent(armed(), [mob(0, -5)]).hits; assert.equal(one.length, 5); assert.ok(Math.abs(one[1][1] / one[0][1] - HUNTS.serpent.again) < 1e-9); assert.equal(serpent(armed(), []).r, null); const styles = [0, 1, 2].map(() => serpent(run, many).r.style); assert.equal(new Set(styles).size, 3, 'three ways in turn');
});
test('it stands in the place of the relic only while the sword is carried', () => {
  const run = makeRun('requiem', 1); assert.equal(weaponHunt(run), null); run.loadout[2] = 'unburied'; const H = weaponHunt(run); assert.equal(H.slot, 2); assert.equal(huntCount(run, H), 5); const cd = huntCooldown(run); run.stats.relicCdr = 9; assert.ok(Math.abs(huntCooldown(run) - cd * 0.3) < 1e-9); run.huntCd = 1; shaveRelic(run, 0.5); assert.equal(run.huntCd, 0.75);
  run.relic = 'chalice'; run.relicCd = 0; run.stats.cursed_gesture = 1; tickRelics(makeRelicState(), 0.1, { run, asleep: true, player: eye, mobs: near([]) }); assert.equal(run.relicCd, 0, 'the relic sleeps');
  const p = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, hpK: 1, alive: true, weapon: 'unburied' }; for (const h of [true, false]) assert.equal(decodePose(encodePose({ ...p, hunt: h, art: !h })).hunt, h);
});
test('a flight bites each of them once, when it is there; a stroke bites round the one it was sent at', () => {
  const go = (times, L, T) => { const run = armed(), cb = makeCombat(), hit = []; const ctx = { run, rng: { next: () => 0.99, range: (a) => a, chance: () => false, int: (a) => a, pick: (a) => a[0] }, eye, yaw: 0, pitch: 0, world: null, player: { x: 0, y: 0, z: 0, onGround: true, dash: { t: 0, id: 0 } }, mobs: { ...near(L), kill() {} }, fx: { meleeSend: (i) => (typeof times === 'function' ? times(i) : times), number: () => {} } }; for (let t = 0; t < T; t += 1 / 60) { run.t += 1 / 60; tickCombat(cb, 1 / 60, { fire: t < 0.02 }, ctx); hit.push(L.map((m) => m.hp < m.maxHp)); } return hit; };
  const L = [mob(0, -5), mob(3, -5), mob(-4, -5)], h = go([0.2, 0.4], L, 0.6); assert.deepEqual(h[8], [false, false, false]); assert.deepEqual(h[18], [true, false, false]); assert.deepEqual(h.at(-1), [true, true, false]);
  const M = [mob(0, -5), mob(1.5, -5), mob(1, -2)], k = go(0.2, M, 0.4); assert.deepEqual(k.at(-1), [true, true, false], 'not everything in between'); assert.ok(M[0].hp < M[1].hp);
});
test('with nobody near it is sent out along the look all the same, and from afar it always flies', () => {
  const ask = (L) => { let got = null; const run = armed(), cb = makeCombat(); tickCombat(cb, 1 / 60, { fire: true }, { run, rng: { next: () => 0.99, range: (a) => a, chance: () => false, int: (a) => a, pick: (a) => a[0] }, eye, yaw: 0, pitch: 0, world: null, player: { x: 0, y: 0, z: 0, onGround: true, dash: { t: 0, id: 0 } }, mobs: { ...near(L), kill() {} }, fx: { meleeSend: (i) => { got = i; return [0.3]; }, number: () => {} } }); return { got, cb }; };
  const a = ask([]); assert.equal(a.got.goals.length, 0); assert.ok(a.got.ahead.z < -9, `${a.got.ahead.z}`); assert.ok(a.cb.sent[0].at.spot); const b = ask([mob(0, -11)]); assert.equal(b.got.goals.length, 1); assert.equal(b.got.ahead, null);
});
