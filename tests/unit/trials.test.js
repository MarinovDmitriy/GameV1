import test from 'node:test'; import assert from 'node:assert/strict';
import { makeMeter } from '../../src/progression/meter.js'; import { makeMobs } from '../../src/enemies/mobs.js'; import { makeRng } from '../../src/core/rng.js';
import { makeRun } from '../../src/progression/run.js'; import { damageMob } from '../../src/combat/combat.js';
import { loadMeta, recordRun, counts } from '../../src/progression/deeds.js'; import { packRun, unpackRun } from '../../src/progression/save.js';

test('a vigil touched by the Trials counts for nothing, also after a save', () => {
  const m = loadMeta({ getItem: () => null }), run = makeRun('requiem', 1); Object.assign(run, { t: 2000, kills: 9000, bossKills: 12, tested: true });
  const was = JSON.stringify(m); assert.deepEqual(recordRun(m, run, 'fallen'), []); assert.equal(JSON.stringify(m), was); assert.equal(counts(unpackRun(packRun(run))), false);
  run.tested = false; assert.ok(recordRun(m, run, 'fallen').length > 3); assert.equal(m.kills, 9000);
});
test('the meter reads a steady 100 damage ten times a second as 1000, and keeps the reading when you stop', () => {
  const M = makeMeter(); for (let i = 0; i < 600; i++) { if (i % 6 === 0) M.hit(100); M.tick(1 / 60); }
  assert.ok(Math.abs(M.dps - 1000) < 60, M.dps); assert.ok(Math.abs(M.avg - 1000) < 60, M.avg); for (let i = 0; i < 60 * 4; i++) M.tick(1 / 60); assert.equal(M.live, false); assert.ok(M.dps > 0); M.hit(5); assert.equal(M.total, 5);
});
test('the Penitent never dies and pays nothing', () => {
  const run = makeRun('requiem', 2), rng = makeRng(2), mobs = makeMobs(); let killed = 0, sum = 0;
  const m = mobs.spawnCustom({ x: 0, z: -5, radius: 0.5, height: 2, maxHp: 100, boss: true, arm: 0 }); m.dummy = (d) => { sum += d; if (m.hp <= 0) m.hp = m.maxHp; };
  const ctx = { run, rng, mobs, fx: {}, onKill: () => killed++ }; for (let i = 0; i < 40; i++) damageMob(ctx, m, 60, { proc: 1 }); mobs.kill(m);
  assert.ok(m.active && m.state !== 'dead' && m.hp > 0); assert.equal(killed, 0); assert.equal(run.kills, 0); assert.ok(sum >= 2400);
  mobs.reset(); assert.equal(m.dummy, null);
});
