// One press is one round, however long the gun has been silent; a held trigger keeps exactly the rate of the weapon.
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { makeRng } from '../../src/core/rng.js'; import { makeRun, fireInterval } from '../../src/progression/run.js'; import { makeMobs } from '../../src/enemies/mobs.js';
import { makeCombat, tickCombat } from '../../src/combat/combat.js'; import { WEAPONS } from '../../src/data/weapons.js'; import { makeWorld } from '../../src/world/collision.js';
function hand(id) {
  const run = makeRun('requiem', 1), cb = makeCombat(), mobs = makeMobs(); mobs.remoteTick(0, {}); run.loadout[1] = id; run.slot = 1; let shots = 0;
  const ctx = { run, rng: makeRng(1), mobs, world: makeWorld([]), eye: { x: 0, y: 1, z: 0 }, yaw: 0, pitch: 0, fx: { shot: () => shots++ }, groundY: 0, later() {}, onKill() {} };
  return { run, cb, ctx, tick(n, fire, cycle = false) { const was = shots; for (let i = 0; i < n; i++) tickCombat(cb, 1 / 60, { fire, cycle: cycle && !i }, ctx); return shots - was; } };
}
const guns = Object.keys(WEAPONS).filter((k) => WEAPONS[k].slot === 1 && !['rail'].includes(WEAPONS[k].kind));
test('after any silence one press is one round', () => { for (const g of guns) for (const wait of [1, 30, 180, 1200]) { const h = hand(g); h.tick(1, true); h.tick(wait + 60, false); assert.equal(h.tick(1, true), 1, `${g} after ${wait} ticks`); } });
test('a swap does not store rounds either', () => { const h = hand('victoria'); h.run.loadout[2] = 'katana'; h.tick(5, true); h.tick(1, false, true); h.tick(300, false); h.tick(1, false, true); assert.equal(h.tick(1, true), 0); assert.ok(h.tick(20, true) <= 4); });
test('a held trigger keeps the rate, above the tick rate too', () => { for (const g of guns) { if (WEAPONS[g].spin) continue; const h = hand(g); h.run.stats.magPct = 99; const n = h.tick(600, true), want = 10 / fireInterval(h.run, WEAPONS[g]); assert.ok(Math.abs(n - want) <= want * 0.04 + 1.5, `${g}: ${n} of ${want}`); } });
