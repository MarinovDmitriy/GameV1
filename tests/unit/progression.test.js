import { test } from 'node:test'; import assert from 'node:assert/strict';
import { makeRng } from '../../src/core/rng.js';
import { coeff, mobLevel, label } from '../../src/progression/difficulty.js';
import { xpToNext } from '../../src/progression/xp.js';
import { rollRarity, makeOffer, applyCard, cooldown } from '../../src/progression/cards.js';
import { chestChance, spin, spinTable } from '../../src/progression/reliquary.js';
import { CARDS } from '../../src/data/cards.js';

test('difficulty matches DESIGN (RoR2 formula)', () => {
  assert.ok(Math.abs(coeff(600, 0, 2) - 2.012) < 1e-3);
  assert.ok(Math.abs(coeff(0, 3, 2) - 1.15 ** 3) < 1e-9);
  assert.equal(mobLevel(1), 1); assert.equal(label(1.2), 'Dusk'); assert.equal(label(20), 'THE BELL TOLLS');
});
test('xp curve', () => { assert.equal(xpToNext(1), 150); assert.ok(Math.abs(xpToNext(11) / xpToNext(10) - 1.12) < 1e-9); });
test('rarity distribution ~ 62/27/9/2 (chi-square)', () => {
  const rng = makeRng(42), n = 200000, cnt = { white: 0, blue: 0, purple: 0, gold: 0 };
  for (let i = 0; i < n; i++) cnt[rollRarity(rng)]++;
  const exp = { white: .62, blue: .27, purple: .09, gold: .02 };
  const chi = Object.keys(exp).reduce((s, k) => s + (cnt[k] - exp[k] * n) ** 2 / (exp[k] * n), 0);
  assert.ok(chi < 16.27, `chi2=${chi}`); // p=0.001, df=3
});
test('every card has a valid rarity and stat', () => {
  for (const c of CARDS) { assert.ok(Object.keys(c.v).length > 0, c.id); assert.ok(c.stat, c.id); }
  assert.ok(CARDS.find((c) => c.id === 'hourglass').v.purple === .07);
});
test('offers: 3 unique cards, caps respected', () => {
  const rng = makeRng(1), stats = {}, stacks = { phantom: 2 };
  for (let i = 0; i < 2000; i++) {
    const o = makeOffer(rng, stats, stacks);
    assert.equal(o.length, 3); assert.equal(new Set(o.map((x) => x.id)).size, 3);
    assert.ok(!o.some((x) => x.id === 'phantom'));
  }
});
test('cooldown stacking multiplicative with 30% floor', () => {
  const stats = {}, stacks = {}; const card = CARDS.find((c) => c.id === 'hourglass');
  applyCard(stats, stacks, { id: 'hourglass', rarity: 'gold', value: .10, card });
  applyCard(stats, stacks, { id: 'hourglass', rarity: 'gold', value: .10, card });
  assert.ok(Math.abs(cooldown(10, stats) - 8.1) < 1e-9);
  for (let i = 0; i < 30; i++) applyCard(stats, stacks, { id: 'hourglass', rarity: 'gold', value: .10, card });
  assert.equal(cooldown(10, stats), 3);
});
test('reliquary: chance scales down with C; T4 locked early', () => {
  assert.ok(chestChance(8, 1) > chestChance(8, 10));
  assert.ok(Math.abs(chestChance(8, 1) - 8 / (5200 * 1.4)) < 1e-12);
  assert.equal(spinTable(0, false)[4], 0); assert.equal(spinTable(0, true)[3], 0); assert.equal(spinTable(3, false)[4], 4.6); assert.equal(spinTable(3, true)[5], 0); assert.ok(spinTable(4, true)[5] > 0);
  const rng = makeRng(7);
  for (let i = 0; i < 500; i++) assert.ok(spin(rng, 0, true, { 1: 'sayo', 2: 'katana' }).tier <= 2);
});
