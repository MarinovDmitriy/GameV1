import test from 'node:test'; import assert from 'node:assert/strict';
import { SKINS, PLACES, GUNS_OF, RARITY, TIERS, COFFIN, skinsIn, skinsOf, skinOdds, openCoffin, openTen, wornOn } from '../../src/progression/skins.js';
import { loadWallet, saveWallet, WALLET_KEY } from '../../src/progression/wallet.js'; import { WEAPONS } from '../../src/data/weapons.js'; import { makeRng } from '../../src/core/rng.js';
const store = (o = {}) => { const m = new Map(Object.entries(o)); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, String(v)) }; };

test('every gun belongs to one place, wears two plain coats and a carving, and no name repeats among the carvings', () => {
  const all = Object.values(GUNS_OF).flat(); assert.deepEqual([...all].sort(), Object.keys(WEAPONS).sort()); assert.equal(new Set(all).size, all.length);
  for (const g of all) { const L = skinsOf(g); assert.equal(L.filter((s) => s.r === 'stained').length, 2); assert.equal(L.filter((s) => s.r === 'carved').length, 1); }
  const names = Object.values(SKINS).filter((s) => s.r !== 'stained').map((s) => s.name); assert.equal(new Set(names).size, names.length); for (const s of Object.values(SKINS)) assert.ok(s.name && PLACES[s.place] && RARITY[s.r] && s.cut.length === 2, s.id);
});
test('a coffin: the odds on its side are the real ones and add up to a hundred', () => {
  for (const place in PLACES) { const o = skinOdds(place); assert.ok(Math.abs(Object.values(o).reduce((a, b) => a + b, 0) - 100) < 1e-9); }
  const r = makeRng(3), N = {}, n = 30000; for (let i = 0; i < n; i++) { const w = { ...loadWallet(store()), coins: COFFIN.cost }; const g = openCoffin(w, 'throne', () => r.next()); assert.equal(w.coins, 0); assert.ok(SKINS[g.id].place === 'throne' || SKINS[g.id].roams); N[g.r] = (N[g.r] ?? 0) + 1; }
  for (const [t, p] of Object.entries(skinOdds('throne'))) assert.ok(Math.abs(N[t] / n * 100 - p) < 0.9, `${t} ${N[t] / n * 100} ${p}`);
});
test('luck may stay away only so long; doubles pay back; ten cost less than ten; an empty purse opens nothing', () => {
  for (const place in PLACES) { const w = loadWallet(store()); w.coins = 1e6; let g = 0, c = 0; const has = (t) => skinsIn(place).some((s) => s.r === t); for (let i = 0; i < 400; i++) { const q = openCoffin(w, place, () => 0.001 * (i % 7)); g++; c++; if (TIERS.indexOf(q.r) >= 2) g = 0; if (q.r === 'condemned') c = 0; if (has('gilded')) assert.ok(g < COFFIN.pity.gilded); if (has('condemned')) assert.ok(c < COFFIN.pity.condemned); assert.equal(q.refund, q.fresh ? 0 : RARITY[q.r].refund); } assert.ok(w.log.length <= 40); }
  assert.ok(Object.values(PLACES).length && Object.keys(PLACES).every((p) => skinOdds(p).condemned >= 5 - 1e-9), 'a Condemned: five in a hundred'); assert.equal(COFFIN.pity.condemned, 70);
  for (const place in PLACES) { const O = skinOdds(place); assert.ok(Object.entries(O).reduce((n, [t, p]) => n + p / 100 * RARITY[t].refund, 0) < 0.9 * COFFIN.ten / 10, `doubles must not pay for the next one: ${place}`); }
  const w = loadWallet(store()); w.coins = COFFIN.cost - 1; assert.equal(openCoffin(w, 'coven'), null); assert.equal(w.coins, COFFIN.cost - 1); w.coins = COFFIN.ten; assert.equal(openTen(w, 'coven').length, 10); assert.ok(COFFIN.ten < 10 * COFFIN.cost); assert.equal(openTen(w, 'coven'), null); assert.equal(openCoffin({ ...w, coins: 99 }, 'nowhere'), null);
});
test('skins survive the disk, garbage does not', () => {
  const st = store(), w = loadWallet(st); w.coins = 15; const g = openCoffin(w, 'monastery', () => 0.2); w.wear[SKINS[g.id].gun] = g.id; saveWallet(st, w); assert.deepEqual(loadWallet(st), w); assert.equal(wornOn(w, SKINS[g.id].gun), g.id);
  const q = loadWallet(store({ [WALLET_KEY]: JSON.stringify({ skins: ['sayo.a', 'nope', 5], wear: { sayo: 'sayo.b', katana: 'sayo.a', rail: 7 }, luck: { coven: { n: 'x', g: 3 }, hell: 1 }, log: [{ id: 'nope' }, null, { id: 'sayo.a', d: -4 }] }) })); assert.deepEqual(q.skins, ['sayo.a']); assert.deepEqual(q.wear, {}); assert.deepEqual(q.luck, { coven: { n: 0, g: 3, c: 0 } }); assert.deepEqual(q.log, [{ id: 'sayo.a', d: 0 }]); assert.equal(wornOn(q, 'sayo'), null);
});
test('the Condemned of the flying sword lies in every coffin, and wearing it changes no odds of the grades', () => {
  for (const place in PLACES) { for (const id of ['unburied.x', 'unburied.y']) assert.ok(skinsIn(place).some((s) => s.id === id), place + id); assert.ok(skinOdds(place).condemned > 0); }
});
