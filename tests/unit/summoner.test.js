// The third class: blood-eyes, their cards, the oath; and the bargains only the Mask knows.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeRng } from '../../src/core/rng.js';
import { makeRun, hitDamage, fireInterval, magSize } from '../../src/progression/run.js';
import { makeMobs } from '../../src/enemies/mobs.js';
import { seeker, damageMob } from '../../src/combat/combat.js';
import { MINION, minionStats } from '../../src/combat/minions.js';
import { applyCard, makeOffer } from '../../src/progression/cards.js';
import { updateCovenants, COVENANTS } from '../../src/progression/covenants.js';
import { CARDS } from '../../src/data/cards.js';
import { RARITY } from '../../src/data/balance.js';
import { WEAPONS } from '../../src/data/weapons.js';
import { PACTS, MENU_PACTS, offerPacts, strikePact } from '../../src/progression/pacts.js';
import { PACT_ICON_IDS, pactIcon } from '../../src/ui/pactIcons.js';

test('eyes: nothing without a card, caps hold, the oath trades your guns for theirs', () => {
  const r = makeRun('requiem', 1), a = minionStats(r); assert.equal(a.on, false); assert.equal(a.max, MINION.base);
  r.stats.ghostChance = 0.04; assert.equal(minionStats(r).on, true);
  r.stats.minionMax = 99; assert.equal(minionStats(r).max, MINION.cap); assert.equal(MINION.cap, 6);
  r.stats.cursed_shepherd = 3; assert.equal(minionStats(r).max, 8, 'eight at the very most'); r.stats.minionMax = r.stats.cursed_shepherd = 0;
  const hit = () => hitDamage(r, WEAPONS.sayo, 0, { next: () => 0.999 }).dmg, own = hit(), eye = minionStats(r).dmg;
  r.stats.cursed_shepherd = 1; assert.ok(Math.abs(hit() / own - 0.6) < 1e-9); assert.ok(Math.abs(minionStats(r).dmg / eye - 2.2) < 1e-9); assert.equal(minionStats(r).max, MINION.base + 2);
});
test('Weeping Bolts: neighbours take 60%, the far ones nothing', () => {
  const run = makeRun('requiem', 1), mobs = makeMobs(), at = [[0, 5], [2, 5], [9, 5]].map(([x, z]) => { const m = mobs.spawn('ghoul', x, z, run, makeRng(2)); m.state = 'move'; m.arm = 0; m.hp = m.maxHp = 1e5; m.x = m.tx = x; m.z = m.tz = z; m.y = m.ty = 0; m.tyaw = 0; return m; }); mobs.remoteTick(0, {});
  const ctx = { run, rng: makeRng(1), mobs, onKill() {} }, lost = () => at.map((m) => m.maxHp - m.hp);
  seeker(ctx, { x: 0, y: 0, z: 0, height: 1 }, 100, 0); assert.deepEqual(lost().slice(1), [0, 0]); const one = lost()[0]; assert.ok(one > 0);
  seeker(ctx, { x: 0, y: 0, z: 0, height: 1 }, 100, 0, 3); const l = lost(); assert.ok(Math.abs(l[1] / (l[0] - one) - 0.6) < 0.01, `${l}`); assert.equal(l[2], 0);
});
test('blood-eye cards are a side dish: rarer than others until you take one', () => {
  const share = (summon) => { const rng = makeRng(9); let n = 0; for (let i = 0; i < 3000; i++) n += makeOffer(rng, {}, {}, { cursed: false, bias: { summon } }).some((c) => c.card.style === 'summon'); return n / 3000; };
  const a = share(0), b = share(0.8); assert.ok(a > 0.08 && a < 0.2, `newcomer ${a}`); assert.ok(b > a * 1.8 && b < 0.42, `${a} → ${b}`);
});
test('the mark: what an eye strikes takes more from your gun, not from the eyes, and not in its next life', () => {
  const run = makeRun('requiem', 1), mobs = makeMobs(), m = mobs.spawn('ghoul', 0, 5, run, makeRng(2)); m.state = 'move'; m.arm = 0; m.hp = m.maxHp = 1e5; Object.assign(m, { x: 0, tx: 0, z: 5, tz: 5, y: 0, ty: 0, tyaw: 0 }); mobs.remoteTick(0, {});
  const ctx = { run, rng: makeRng(1), mobs, onKill() {} }, lost = (f) => { const h = m.hp; f(); return h - m.hp; }, gun = () => damageMob(ctx, m, 100, {});
  assert.equal(lost(gun), 100); assert.equal(lost(() => seeker(ctx, { x: 0, y: 0, z: 0, height: 1 }, 10, 0, 0, { mark: 0.2, t: 4 })), 10);
  assert.ok(Math.abs(lost(gun) - 120) < 1e-6); assert.equal(lost(() => seeker(ctx, { x: 0, y: 0, z: 0, height: 1 }, 10, 0, 0, { mark: 0.2, t: 4 })), 10); m.gen++; assert.equal(lost(gun), 100); m.gen--; run.t += 5; assert.equal(lost(gun), 100);
});
test('balance: eyes alone win nothing, a few eye cards in a gun build pay for themselves', () => {
  const avg = (c) => { let s = 0, w = 0; for (const r in c.v) { s += c.v[r] * RARITY.weights[r]; w += RARITY.weights[r]; } return s / w; };
  const build = (lv, wid, seq, n) => { const r = makeRun('requiem', 1); r.level = lv; r.loadout[WEAPONS[wid].slot] = wid; r.slot = WEAPONS[wid].slot; for (let i = 0; i < n; i++) { const c = CARDS.find((k) => k.id === seq[i % seq.length]); if (c.cap && (r.stats[c.stat] ?? 0) >= c.cap) continue; applyCard(r.stats, r.stacks, { id: c.id, rarity: 'white', value: avg(c), card: c }); updateCovenants(r); } return r; };
  const gun = (r, w) => { const cc = Math.min(1, 0.05 + (r.stats.critChance ?? 0)); return hitDamage(r, w, (magSize(r, w) - 1) / 2, { next: () => 0.999999 }).dmg * (1 + cc * (1 + (r.stats.critDmg ?? 0))) / fireInterval(r, w) * (minionStats(r).on ? 1 + minionStats(r).mark : 1); };
  const eyes = (r) => { const M = minionStats(r); return M.on ? M.max * M.dmg / M.cd : 0; };
  const G = ['slot1', 'sin', 'litany', 'eye', 'slot1', 'guillotine'], S = ['mask', 'cruelgaze', 'longwatch', 'brood', 'unblinking', 'weeping'], MIX = ['slot1', 'sin', 'longwatch', 'litany', 'cruelgaze', 'eye', 'slot1', 'brood', 'guillotine'];
  for (const [lv, n, id] of [[10, 12, 'rifle'], [20, 20, 'skullmg'], [30, 28, 'skullmg']]) {
    const w = WEAPONS[id], g = gun(build(lv, id, G, n), w), s = build(lv, id, S, n), m = build(lv, id, MIX, n), alone = eyes(s) / g, pure = (eyes(s) + gun(s, w)) / g, mix = (eyes(m) + gun(m, w)) / g;
    if (process.env.BALANCE) console.log(`lv ${lv} · ${n} picks · eyes alone ${alone.toFixed(2)} · all-in ${pure.toFixed(2)} · mixed ${mix.toFixed(2)}`);
    assert.ok(alone < 0.45, `lv ${lv} alone ${alone}`); assert.ok(pure < 0.9, `lv ${lv} all-in ${pure}`); assert.ok(mix > 0.8 && mix < 1.15, `lv ${lv} mixed ${mix}`);
  }
});
test('every bargain has its own sign; secrets stay off the menu and are always on offer', () => {
  const ids = Object.keys(PACTS); assert.deepEqual([...PACT_ICON_IDS].sort(), [...ids].sort()); assert.equal(new Set(ids.map(pactIcon)).size, ids.length); assert.equal(new Set(ids.map((k) => PACTS[k].name)).size, ids.length);
  const secret = ids.filter((k) => PACTS[k].secret); assert.equal(secret.length, 4); assert.ok(!MENU_PACTS.some((k) => PACTS[k].secret));
  const run = makeRun('requiem', 1), rng = makeRng(4);
  for (let i = 0; i < secret.length; i++) { const o = offerPacts(run, rng); assert.equal(new Set(o.map((x) => x.id)).size, 3); assert.ok(!o.some((x) => run.pacts.includes(x.id))); const s = o.find((x) => PACTS[x.id].secret); assert.ok(s); strikePact(run, s.id); }
  assert.ok(offerPacts(run, rng).every((x) => !PACTS[x.id].secret));
});
