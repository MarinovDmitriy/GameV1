import test from 'node:test'; import assert from 'node:assert/strict';
import { WARDROBE, GRADE, GRADES, CLOTH, clothOdds, openWardrobe, wornCoat, wornFace, wardOf, coatByte, coatOf } from '../../src/progression/wardrobe.js';
import { loadWallet, saveWallet, WALLET_KEY } from '../../src/progression/wallet.js'; import { encodePose, decodePose } from '../../src/net/snapshot.js'; import { makeRng } from '../../src/core/rng.js'; import { skinCss } from '../../src/ui/hudSkins.js';
const store = (o = {}) => { const m = new Map(Object.entries(o)); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, String(v)) }; };

test('the vestry pays by the odds it shows', () => {
  assert.ok(Math.abs(Object.values(clothOdds()).reduce((a, b) => a + b, 0) - 100) < 1e-9); const r = makeRng(5), N = { thread: 0, rite: 0, last: 0 }, n = 30000;
  for (let i = 0; i < n; i++) { const w = loadWallet(store()); w.coins = CLOTH.cost; const g = openWardrobe(w, () => r.next()); assert.equal(w.coins, 0); assert.equal(WARDROBE[g.id].r, g.r); N[g.r]++; }
  for (const k of GRADES) assert.ok(Math.abs(N[k] / n * 100 - GRADE[k].w) < 0.9, `${k} ${N[k] / n * 100}`);
});
test('nothing repeats while the grade is not empty, a double pays back, luck stays away 60 times at most', () => {
  const w = loadWallet(store()); w.coins = 1e6; let since = 0; const seen = new Set();
  for (let i = 0; i < 400; i++) { const c = w.coins, g = openWardrobe(w, () => 0.3); since++; if (g.r === 'last') { assert.equal(since, CLOTH.pity); since = 0; } if (g.fresh) { assert.ok(!seen.has(g.id)); seen.add(g.id); } else assert.equal(w.coins, c - CLOTH.cost + CLOTH.refund[g.r]); }
  const p = loadWallet(store()); p.coins = CLOTH.cost - 1; assert.equal(openWardrobe(p), null); assert.equal(p.coins, CLOTH.cost - 1); for (const g of GRADES) assert.ok(CLOTH.refund[g] <= 2 * CLOTH.cost);
});
test('the clothes survive the disk, garbage and stolen ones do not', () => {
  const st = store(), w = loadWallet(st); w.ward.push('c.ash', 'f.thorn'); w.dress = { coat: 'c.ash', face: 'f.thorn' }; w.wardN = 7; saveWallet(st, w); assert.deepEqual(loadWallet(st), w); assert.equal(wornCoat(w), 'c.ash'); assert.equal(wornFace(w), 'f.thorn');
  const q = loadWallet(store({ [WALLET_KEY]: JSON.stringify({ ward: ['c.ash', 'nope', 4], dress: { coat: 'c.morning', face: 'c.ash' }, wardN: 'x' }) })); assert.deepEqual(q.ward, ['c.ash']); assert.equal(wornCoat(q), null); assert.equal(wornFace(q), null);
});
test('coat and skin go over the wire; a pose of an older game still reads', () => {
  for (const s of wardOf('coat')) assert.equal(coatOf(coatByte(s.id)), s.id); assert.equal(coatOf(coatByte(null)), null);
  const p = { x: 1, y: 2, z: 3, yaw: 0.5, pitch: 0.1, hp: 50, maxHp: 100, hpK: 0.5, weapon: 'victoria', skin: 'victoria.x', coat: 'c.forest', act: 3, cast: 1 }, b = encodePose(p), d = decodePose(b); assert.equal(d.skin, 'victoria.x'); assert.equal(d.coat, 'c.forest'); assert.equal(d.weapon, 'victoria');
  const o = decodePose(b.slice(0, 26)); assert.equal(o.skin, null); assert.equal(o.coat, null); assert.equal(o.weapon, 'victoria');
});
test('an interface recolours gold, keeps the red of danger and touches no other rule', () => {
  const f = WARDROBE['f.chalk'], css = '#hud .a{color:#c79a4e;border:1px solid rgba(199,154,78,.5)}\n#hud .hurt{box-shadow:0 0 9px rgba(150,0,12,.85)}\n#hud .x{background:url("#a1b2c3")}', o = skinCss(css, f).split('\n');
  assert.ok(!o[0].includes('#c79a4e') && /#[0-9a-f]{6}/.test(o[0]) && /rgba\(\d+,\d+,\d+,\.5\)/.test(o[0])); assert.equal(o[1], css.split('\n')[1]); assert.ok(o[2].includes('url("#a1b2c3")'));
});
