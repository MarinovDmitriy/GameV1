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

test('five cards fall silent and wake exactly as they were, with what was gained meanwhile', async () => {
  const { CARDS } = await import('../../src/data/cards.js'), { applyCard } = await import('../../src/progression/cards.js');
  const run = makeRun('requiem', 1), give = (id, r) => { const c = CARDS.find((k) => k.id === id); applyCard(run.stats, run.stacks, { id, rarity: r, value: c.v[r], card: c }); (run.cardRar[id] ??= {})[r] = (run.cardRar[id][r] ?? 0) + 1; };
  for (const id of ['sin', 'eye', 'litany', 'closeq', 'rosary', 'spark', 'boneward', 'moss']) { give(id, 'white'); give(id, 'blue'); } const was = { ...run.stats };
  const W = startWager(run, makeRng(4), 'rifle'); assert.equal(W.off.length, 5); let dead = 0; for (const o of W.off) { const c = CARDS.find((k) => k.id === o.id); if (run.stats[c.stat] < 1e-9) dead++; } assert.equal(dead, 5);
  const c = CARDS.find((k) => k.id === W.off[0].id); give(c.id, 'white'); endWager(run, false);
  for (const k in was) assert.ok(Math.abs(run.stats[k] - was[k] - (k === c.stat ? c.v.white : 0)) < 1e-9 || c.stack === 'mul', `${k}: ${was[k]} → ${run.stats[k]}`);
});
test('the Wave Blade: a flying crescent, reaches late, cuts through everyone once, stops at a wall', async () => {
  const { makeWaves, throwWave, tickWaves } = await import('../../src/combat/waveShots.js'), W = WEAPONS.waveblade.wave;
  const mob = (z, x = 0) => ({ active: true, state: 'move', x, y: 0, z, radius: 0.5, height: 1.9 }), list = [mob(5), mob(20), mob(12, 6)], mobs = { near: () => list }, hits = [];
  const st = makeWaves(); throwWave(st, { colliders: [] }, { x: 0, y: 1.2, z: 0, dir: [0, 0, 1], W, k: 1, mul: 1, roll: 0, weapon: WEAPONS.waveblade, ramp: 0 });
  let t = 0; while (st.list.length && t < 3) { tickWaves(st, 1 / 60, mobs, (w, m) => hits.push([m.z, t])); t += 1 / 60; }
  assert.deepEqual(hits.map((h) => h[0]), [5, 20]); assert.ok(hits[1][1] - hits[0][1] > 0.3, 'it travels'); assert.ok(t > 0.7 && t < 1.1);
});
