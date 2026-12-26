import test from 'node:test'; import assert from 'node:assert/strict'; import { existsSync } from 'node:fs';
import { HANDS, TABLE, CUT, handOdds, openTable, wornHands, handsByte, handsOf } from '../../src/progression/hands.js'; import { SKINS } from '../../src/progression/skins.js'; import { WEAPONS } from '../../src/data/weapons.js';
import { loadWallet, saveWallet, WALLET_KEY } from '../../src/progression/wallet.js'; import { encodePose, decodePose } from '../../src/net/snapshot.js'; import { makeRng } from '../../src/core/rng.js'; import { FX, LOOK } from '../../src/combat/handFx.js';
const store = (o = {}) => { const m = new Map(Object.entries(o)); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, String(v)) }; }, L = Object.values(HANDS), doom = L.filter((s) => s.r === 'condemned');

test('every Condemned coat of tier IV and V has its own hands, and every pair is painted', () => {
  const want = Object.values(SKINS).filter((s) => s.r === 'condemned' && WEAPONS[s.gun].tier >= 4).map((s) => s.id).sort(); assert.deepEqual(doom.map((s) => s.of).sort(), want);
  for (const s of L) { assert.ok(LOOK[s.look] && FX[LOOK[s.look].fx], s.id); for (const k of 'cnm') assert.ok(existsSync(new URL(`../../src/assets/hands/h_${s.look}_${k}.webp`, import.meta.url)), `${s.look} ${k}`); }
  assert.equal(new Set(doom.map((s) => LOOK[s.look].fx)).size, doom.length); assert.equal(new Set(L.map((s) => s.name)).size, L.length);
});
test('the table pays by the odds it shows, tier IV before tier V', () => {
  const O = handOdds(); assert.ok(Math.abs(O.reduce((n, o) => n + o.w, 0) - 100) < 1e-9); assert.equal(O.find((o) => o.tier === 4).w, 3.75); assert.equal(O.find((o) => o.tier === 5).w, 1.25);
  const r = makeRng(9), N = { 0: 0, 4: 0, 5: 0 }, n = 120000; for (let i = 0; i < n; i++) { const w = { coins: TABLE.cost, hands: [], handsN: 0 }, g = openTable(w, () => r.next()); assert.equal(w.coins, 0); assert.equal(HANDS[g.id].tier, g.tier); assert.equal(HANDS[g.id].r, g.r); N[g.tier]++; }
  for (const o of O) assert.ok(Math.abs(N[o.tier] / n * 100 - o.w) < 0.25, `${o.tier} ${N[o.tier] / n * 100}`);
  const w = { hands: doom.filter((s) => s.tier === 4).map((s) => s.id) }; assert.equal(handOdds(w).find((o) => o.tier === 5).w, CUT.condemned.w); assert.equal(handOdds(w).find((o) => o.tier === 4).w, 0);
});
test('forty pulls at most, nothing repeats while something new is left, a double pays part of it back', () => {
  const w = loadWallet(store()); w.coins = 1e7; let since = 0; const seen = new Set();
  for (let i = 0; i < 900; i++) { const c = w.coins, g = openTable(w, () => 0.5); since++; if (g.r === 'condemned') { assert.equal(since, TABLE.pity); assert.ok(g.pity); since = 0; } if (g.fresh) { assert.ok(!seen.has(g.id)); seen.add(g.id); assert.equal(w.coins, c - TABLE.cost); } else { assert.equal(w.coins, c - TABLE.cost + TABLE.refund[g.r]); assert.ok(TABLE.refund[g.r] > 0 && TABLE.refund[g.r] < TABLE.cost); assert.ok(L.filter((s) => s.r === g.r).every((s) => seen.has(s.id))); } }
  assert.equal(seen.size, L.length); const p = loadWallet(store()); p.coins = TABLE.cost - 1; assert.equal(openTable(p), null); assert.equal(p.coins, TABLE.cost - 1); assert.equal(p.handsN, 0);
});
test('an old save opens; hands survive the disk, garbage and stolen ones do not', () => {
  const old = loadWallet(store({ [WALLET_KEY]: JSON.stringify({ v: 1, souls: 12, coins: 340, guns: ['victoria'], ward: ['c.ash'], dress: { coat: 'c.ash' }, wardN: 3 }) })); assert.deepEqual(old.hands, []); assert.equal(old.handsN, 0); assert.equal(old.coins, 340); assert.equal(old.dress.coat, 'c.ash'); assert.equal(wornHands(old), null); assert.ok(openTable(old));
  const st = store(), w = loadWallet(st); w.hands.push('h.moon', 'h.bog'); w.dress.hands = 'h.moon'; w.handsN = 11; saveWallet(st, w); assert.deepEqual(loadWallet(st), w); assert.equal(wornHands(w), 'h.moon');
  const q = loadWallet(store({ [WALLET_KEY]: JSON.stringify({ hands: ['h.bog', 'x', 4, 'h.bog'], handsN: -3, dress: { hands: 'h.rift' } }) })); assert.deepEqual(q.hands, ['h.bog']); assert.equal(wornHands(q), null); assert.equal(q.handsN, 0); const a = loadWallet(store()), b = loadWallet(store()); a.hands.push('h.bog'); assert.deepEqual(b.hands, []);
});
test('the hands go over the wire, an older partner is understood', () => {
  for (const s of L) assert.equal(handsOf(handsByte(s.id)), s.id); assert.equal(handsOf(handsByte(null)), null); assert.equal(handsOf(200), null);
  const b = encodePose({ x: 1, y: 2, z: 3, yaw: 0, pitch: 0, hpK: 1, weapon: 'victoria', skin: 'victoria.x', coat: 'c.forest', hands: 'h.rift' }); assert.equal(decodePose(b).hands, 'h.rift'); const o = decodePose(b.slice(0, 28)); assert.equal(o.hands, null); assert.equal(o.coat, 'c.forest'); assert.equal(decodePose(b.slice(0, 26)).hands, null);
});
