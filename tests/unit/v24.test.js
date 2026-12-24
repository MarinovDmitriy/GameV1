import test from 'node:test';
import assert from 'node:assert/strict';
import { BELL, DIRECTOR } from '../../src/data/balance.js';
import { WEAPONS, TIER_POOL } from '../../src/data/weapons.js';
import { QUESTS } from '../../src/progression/quests.js';
import { crowd, tickDirector, makeDirector } from '../../src/enemies/director.js';
import { makeRun } from '../../src/progression/run.js';
import { makeRng } from '../../src/core/rng.js';
import { packRun, unpackRun } from '../../src/progression/save.js';

test('bosses that come together keep at least 60% of their own health', () => { for (const n of BELL.pack) assert.ok(BELL.packHp[n] >= 0.6, `${n}: ${BELL.packHp[n]}`); });
test('every new place is a little more crowded, and it adds up', () => {
  assert.equal(crowd({}), 1); assert.ok(Math.abs(crowd({ locsVisited: 1 }) - 1.06) < 1e-9); assert.ok(Math.abs(crowd({ locsVisited: 7 }) - 1.42) < 1e-9); assert.ok(DIRECTOR.perPlace >= 0.05 && DIRECTOR.perPlace <= 0.07);
  const earn = (n) => { const run = makeRun('requiem', 1); run.locsVisited = n; const d = makeDirector(); d.wait = 99; tickDirector(d, 1, run, makeRng(1), {}); return d.credits; };
  assert.ok(Math.abs(earn(5) / earn(0) - 1.3) < 1e-6);
});
test('the tithe gives a minute; the flamethrower is gone, also from old saves', () => {
  assert.equal(QUESTS.tithe.t, 60); assert.ok(!WEAPONS.flamer && !Object.values(TIER_POOL).flat().includes('flamer'));
  const run = makeRun('requiem', 1); run.loadout[3] = 'flamer'; run.owned[3] = ['flamer', 'rifle']; run.slot = 3;
  const back = unpackRun(JSON.parse(JSON.stringify(packRun(run)))); assert.equal(back.loadout[1], 'sayo'); assert.deepEqual(back.owned, { 1: ['sayo', 'rifle'], 2: ['katana'] }); assert.equal(back.slot, 1);
  run.loadout[3] = 'rifle'; const heavy = unpackRun(JSON.parse(JSON.stringify(packRun(run)))); assert.deepEqual(heavy.loadout, { 1: 'rifle', 2: 'katana' });
});
