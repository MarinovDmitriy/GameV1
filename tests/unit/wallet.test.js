import { DIFFICULTIES } from '../../src/data/balance.js';
import test from 'node:test'; import assert from 'node:assert/strict';
import { loadWallet, saveWallet, earnSouls, earnCoins, caseOdds, caseCost, openGunCase, gunPrice, buyGun, arsenal, GUN_CASE, COINS, coinsFor, WALLET_KEY } from '../../src/progression/wallet.js';
import { WEAPONS } from '../../src/data/weapons.js'; import { makeRun } from '../../src/progression/run.js'; import { wakeMul, forge, WAKE } from '../../src/progression/bonds.js'; import { reel } from '../../src/progression/reliquary.js'; import { makeRng } from '../../src/core/rng.js';
import { exportAll, importAll } from '../../src/progression/profile.js'; import { applyArmoury, loadMeta } from '../../src/progression/deeds.js';
const store = (o = {}) => { const m = new Map(Object.entries(o)); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, String(v)), removeItem: (k) => void m.delete(k) }; };

test('wallet: earned, kept, backed up; a trial earns nothing; garbage does not break it', () => {
  const st = store(), w = loadWallet(st), run = makeRun('requiem', 1); assert.equal(w.souls, 0); earnSouls(run, w, 80); assert.equal(earnCoins(run, w, 0), 1); assert.equal(earnCoins(run, w, 7), 40); assert.equal(earnCoins(run, w, 99), COINS[7]);
  assert.equal(w.souls, 10); assert.equal(run.purse.coins, 81); run.tested = true; assert.equal(earnSouls(run, w, 80), 0); assert.equal(earnCoins(run, w, 3), 0); assert.equal(w.souls, 10);
  w.guns.push('rail'); saveWallet(st, w); assert.deepEqual(loadWallet(st), w); const b = store(); assert.ok(importAll(b, exportAll(st))); assert.deepEqual(loadWallet(b), w);
  for (const bad of ['{x', '[]', '{"souls":-5,"coins":"a","guns":[1,"rail","rail","nope"]}']) { const q = loadWallet(store({ [WALLET_KEY]: bad })); assert.ok(q.souls === 0 && q.coins === 0 && Array.isArray(q.guns)); }
  assert.equal(loadWallet(store(), { kills: 1000 }).souls, 600); assert.equal(loadWallet(store(), { kills: 1e6 }).souls, GUN_CASE.debtMax);
});
test('the case: printed odds are the real ones, never a double, dearer every time, ends when everything is yours', () => {
  const w = loadWallet(store()); w.souls = 1e9; const N = {}; let r = makeRng(4);
  for (let i = 0; i < 20000; i++) { const q = { ...w, guns: [] }; const g = openGunCase(q, arsenal(q), () => r.next()); N[g.tier] = (N[g.tier] ?? 0) + 1; }
  for (const [t, p] of Object.entries(caseOdds(arsenal(w)))) assert.ok(Math.abs(N[t] / 200 - p) < 1.2, `${t}: ${N[t] / 200} vs ${p}`);
  const seen = new Set(), total = Object.values(WEAPONS).filter((x) => x.tier > 0).length; let last = 0;
  for (let i = 0; i < total; i++) { const c = caseCost(w); assert.ok(c > last); last = c; const g = openGunCase(w, arsenal(w), () => r.next()); assert.ok(g && !seen.has(g.id)); seen.add(g.id); }
  assert.equal(openGunCase(w, arsenal(w)), null); const poor = loadWallet(store()); poor.souls = GUN_CASE.cost - 1; assert.equal(openGunCase(poor, arsenal(poor)), null); assert.equal(poor.souls, GUN_CASE.cost - 1);
});
test('a gun of your choice costs more than luck would, the better the dearer; no paying twice', () => {
  for (const id in WEAPONS) { const t = WEAPONS[id].tier; if (t) assert.ok(gunPrice(id) >= 0.87 * GUN_CASE.cost, `${id} ${gunPrice(id)}`); }
  assert.ok(gunPrice('victoria') > gunPrice('skullmg') && gunPrice('skullmg') > gunPrice('rifle') && gunPrice('rifle') > gunPrice('smg'));
  const w = loadWallet(store()); w.souls = gunPrice('smg'); assert.ok(buyGun(w, arsenal(w), 'smg')); assert.equal(w.souls, 0); assert.ok(!buyGun(w, arsenal(w), 'smg'));
  const run = makeRun('requiem', 1), m = loadMeta(store()); m.pick.gun = 'smg'; applyArmoury(run, m); assert.equal(run.loadout[1], 'sayo', 'not owned'); applyArmoury(run, m, w.guns); assert.equal(run.loadout[1], 'smg');
});
test('the guns wake: every tier grows with the bosses, the gap between first and best closes to a third', () => {
  for (let t = 0; t < 5; t++) for (let s = 1; s <= WAKE.full; s++) assert.ok(wakeMul(t, s) > wakeMul(t, s - 1)); assert.equal(wakeMul(4, 4), 1); assert.equal(wakeMul(4, 30), 1);
  const real = (t, s) => WAKE.power[t] * wakeMul(t, s); for (let s = 0; s < 6; s++) { const k = real(4, s) / real(0, s); assert.ok(k > 1.2 && k < 1.45, `${s}: ${k}`); }
  const run = makeRun('requiem', 1), a = forge(run, 'sayo').dmg; run.stage = 4; assert.ok(forge(run, 'sayo').dmg > a * 1.8);
});
test('777 deals mostly cards; a boss never deals a relic', () => {
  const r = makeRng(2), N = {}; for (let i = 0; i < 6000; i++) { const k = reel(r, false); N[k] = (N[k] ?? 0) + 1; assert.notEqual(reel(r, true), 'relic'); } assert.ok(N.card > 3000 && N.gun > 1500 && N.relic > 600);
});
test('mercy is paid less: the same work on every difficulty, each pays more than the one before', () => {
  let s0 = 0, c0 = 0; for (const d of Object.keys(DIFFICULTIES)) { const w = loadWallet(store()), run = makeRun(d, 1), s = earnSouls(run, w, 800), c = earnCoins(run, w, 3); assert.ok(s > s0 && c > c0, d); s0 = s; c0 = c; for (let l = 0; l < 8; l++) { const n = coinsFor(d, l); assert.ok(Number.isInteger(n) && n >= 1); } }
  assert.equal(coinsFor('requiem', 3), COINS[3]); assert.equal(coinsFor('vigil', 0), 1); assert.equal(coinsFor('grave', 0), 3);
});
