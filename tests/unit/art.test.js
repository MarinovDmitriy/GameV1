// The art of The Unburied: it takes the relic's place on L2 while the sword is carried.
import test from 'node:test'; import assert from 'node:assert/strict';
import { makeRun } from '../../src/progression/run.js'; import { useRelic, makeRelicState, relicOf, weaponArt, relicCooldown, ARTS, RELICS, RELIC_IDS } from '../../src/progression/relics.js';
import { WEAPONS } from '../../src/data/weapons.js'; import { encodePose, decodePose } from '../../src/net/snapshot.js';
const mob = (x, z, o = {}) => ({ active: true, state: 'move', x, y: 0, z, radius: 0.4, height: 2, hp: 1e9, maxHp: 1e9, ...o });
function cast(run, list, look = 0) {
  const hits = [], q = [], shown = []; const ctx = { run, rng: { next: () => 0.99, range: (a) => a, chance: () => false }, player: { x: 0, y: 0, z: 0 }, yaw: look, world: { half: 40, boxes: [], colliders: [], near: () => [] }, mobs: { near: () => list, list }, damageMob: (m, d, o) => hits.push([m, d, o]), later: (t, f) => q.push(f), art: (...a) => shown.push(a), artHit: () => {} };
  const ok = useRelic(makeRelicState(), ctx); for (const f of q) f(); return { ok, hits, shown };
}
test('the sword takes the place of the relic, and gives it back', () => {
  const run = makeRun('requiem', 1); run.relic = 'chalice'; assert.equal(relicOf(run), 'chalice'); run.loadout[2] = 'unburied'; assert.equal(relicOf(run), 'procession'); assert.equal(run.relic, 'chalice'); run.loadout[2] = 'katana'; assert.equal(relicOf(run), 'chalice');
  assert.ok(!RELIC_IDS.includes('procession')); for (const id in WEAPONS) if (WEAPONS[id].art) assert.ok(ARTS[WEAPONS[id].art] && !RELICS[WEAPONS[id].art]);
});
test('it hits the line in front, once each, as the sword, and then rests', () => {
  const run = makeRun('requiem', 1); run.loadout[2] = 'unburied'; run.slot = 1; const L = [mob(0, -3), mob(0, -14), mob(0, -22), mob(6, -5), mob(0, 4), mob(0, -6, { state: 'dead' })];
  const a = cast(run, L); assert.ok(a.ok); assert.deepEqual(a.hits.map((h) => h[0]), [L[0], L[1]]); assert.equal(a.hits[0][2].weapon, WEAPONS.unburied); assert.equal(a.shown.length, 1); assert.ok(run.relicCd >= 19 && run.relicCd <= 20); assert.equal(cast(run, L).ok, false);
  const base = a.hits[0][1]; run.relicCd = 0; run.killsByWeapon.unburied = 400; const b = cast(run, L); assert.ok(Math.abs(b.hits[0][1] / base - 3.4) < 0.01, 'the tally sharpens it');
});
test('cooldown keeps the 30% floor', () => { const run = makeRun('requiem', 1); run.loadout[2] = 'unburied'; run.stats.relicCdr = 5; assert.ok(relicCooldown(run, weaponArt(run).id) >= 6 - 1e-9); });
test('the partner hears of it', () => { const p = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, hpK: 1, alive: true, weapon: 'unburied' }; assert.equal(decodePose(encodePose({ ...p, art: true })).art, true); assert.equal(decodePose(encodePose({ ...p, art: false })).art, false); });
