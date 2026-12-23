import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { makeRng } from '../../src/core/rng.js';
import { makeRun } from '../../src/progression/run.js';
import { WAGER, startWager, tickWager, wagerKill, endWager, wagerDue, wagerGun, holdWager } from '../../src/progression/wager.js';
import { packRun, unpackRun } from '../../src/progression/save.js';
import { WEAPONS } from '../../src/data/weapons.js';
import { BELL } from '../../src/data/balance.js';
import { coeff, label, labelIndex } from '../../src/progression/difficulty.js';

test('the Mask lends a new gun: kept when won, gone when lost', () => {
  for (const won of [true, false]) {
    const run = makeRun('requiem', 1), W = startWager(run, makeRng(3), 'rifle'); assert.ok(W.fresh); assert.equal(run.loadout[3], 'rifle'); assert.equal(run.slot, 3);
    if (won) for (let i = 0; i < W.need; i++) { assert.equal(tickWager(run, 0.01), null); wagerKill(run); }
    assert.equal(won ? tickWager(run, 0.01) : tickWager(run, WAGER.t + 1), won);
    const e = endWager(run, won); assert.equal(e.kept, won); assert.equal(run.owned[3].includes('rifle'), won); assert.equal(run.loadout[3], won ? 'rifle' : null); assert.equal(run.slot, won ? 3 : 1); assert.equal(run.wager, null);
  }
});
test('a gun you already own is not taken away; what a reliquary gives meanwhile waits for you', () => {
  const run = makeRun('requiem', 1); run.owned[3] = ['smg', 'rifle']; run.loadout[3] = 'smg';
  assert.equal(startWager(run, makeRng(1), 'rifle').fresh, false); run.owned[3].push('skullmg'); run.loadout[3] = 'skullmg'; run.slot = 1; holdWager(run); assert.equal(run.loadout[3], 'rifle'); assert.equal(run.slot, 3);
  assert.equal(endWager(run, true).kept, false); assert.equal(run.loadout[3], 'skullmg'); assert.deepEqual(run.owned[3], ['smg', 'rifle', 'skullmg']);
});
test('it lends firearms of the stage only, mostly new ones, and survives a save', () => {
  const rng = makeRng(5), run = makeRun('requiem', 1); for (let i = 0; i < 300; i++) { const w = WEAPONS[wagerGun(run, rng)]; assert.notEqual(w.kind, 'melee'); assert.ok(w.tier < 3); }
  startWager(run, rng, 'rifle'); const back = unpackRun(JSON.parse(JSON.stringify(packRun(run)))); assert.equal(back.wager.id, 'rifle'); assert.equal(tickWager(back, 0.1), null); assert.equal(back.loadout[3], 'rifle');
});
test('it comes by chance, never over something else', () => {
  const rng = makeRng(8), run = makeRun('requiem', 1); let n = 0; for (let t = 0; t < 40000; t++) if (wagerDue(run, 1, rng, true)) { n++; run.wagerIn = WAGER.rest; } const every = 40000 / n; assert.ok(every > 330 && every < 620, `every ${every} s`);
  for (let t = 0; t < 2000; t++) assert.equal(wagerDue(run, 1, rng, false), false);
});
test('the last place: four Bells, 2, 4, 6 and 8 bosses, every pack has a name', () => {
  assert.deepEqual(BELL.pack, [2, 4, 6, 8]); const src = readFileSync(new URL('../../src/main.js', import.meta.url), 'utf8').match(/PACK_NAMES = \{[^}]*\}/)[0]; for (const n of BELL.pack) assert.match(src, new RegExp(`\\b${n}: '`));
});
test('the night deepens over the whole road: the last label is for the last places', () => {
  const at = (ring, D) => labelIndex(coeff(ring * 130, ring, D)); for (const D of [1, 2, 3]) { assert.ok(at(8, D) <= 5, `${D}: half way ${at(8, D)}`); assert.ok(at(17, D) >= 7, `${D}: end ${at(17, D)}`); } assert.equal(label(1), 'Dusk');
});
