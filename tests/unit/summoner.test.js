// The third class: blood-eyes, their cards, the oath; and the bargains only the Mask knows.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeRng } from '../../src/core/rng.js';
import { makeRun, hitDamage, fireInterval, magSize } from '../../src/progression/run.js';
import { makeMobs } from '../../src/enemies/mobs.js';
import { seeker } from '../../src/combat/combat.js';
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
  r.stats.minionMax = 99; assert.equal(minionStats(r).max, MINION.cap); r.stats.minionMax = 0;
  const hit = () => hitDamage(r, WEAPONS.sayo, 0, { next: () => 0.999 }).dmg, own = hit(), eye = minionStats(r).dmg;
  r.stats.cursed_shepherd = 1; assert.ok(Math.abs(hit() / own - 0.6) < 1e-9); assert.ok(Math.abs(minionStats(r).dmg / eye - 2.2) < 1e-9); assert.equal(minionStats(r).max, MINION.base + 2);
});
test('Weeping Bolts: neighbours take 60%, the far ones nothing', () => {
  const run = makeRun('requiem', 1), mobs = makeMobs(), at = [[0, 5], [2, 5], [9, 5]].map(([x, z]) => { const m = mobs.spawn('ghoul', x, z, run, makeRng(2)); m.state = 'move'; m.hp = m.maxHp = 1e5; m.x = m.tx = x; m.z = m.tz = z; m.y = m.ty = 0; m.tyaw = 0; return m; }); mobs.remoteTick(0, {});
  const ctx = { run, rng: makeRng(1), mobs, onKill() {} }, lost = () => at.map((m) => m.maxHp - m.hp);
  seeker(ctx, { x: 0, y: 0, z: 0, height: 1 }, 100, 0); assert.deepEqual(lost().slice(1), [0, 0]); const one = lost()[0]; assert.ok(one > 0);
  seeker(ctx, { x: 0, y: 0, z: 0, height: 1 }, 100, 0, 3); const l = lost(); assert.ok(Math.abs(l[1] / (l[0] - one) - 0.6) < 0.01, `${l}`); assert.equal(l[2], 0);
});
test('a Summoner is dealt far more Summoner cards', () => {
  const share = (summon) => { const rng = makeRng(9); let n = 0; for (let i = 0; i < 3000; i++) n += makeOffer(rng, {}, {}, { cursed: false, bias: { summon } }).some((c) => c.card.style === 'summon'); return n / 3000; };
  const a = share(0.3), b = share(2.5); assert.ok(a > 0.2, `newcomer ${a}`); assert.ok(b > a * 1.5, `${a} → ${b}`);
});
test('balance: a full Summoner stays near a gun build of as many picks', () => {
  const avg = (c) => { let s = 0, w = 0; for (const r in c.v) { s += c.v[r] * RARITY.weights[r]; w += RARITY.weights[r]; } return s / w; };
  const build = (lv, wid, seq, n) => { const r = makeRun('requiem', 1); r.level = lv; r.loadout[3] = wid; r.slot = 3; for (let i = 0; i < n; i++) { const c = CARDS.find((k) => k.id === seq[i % seq.length]); if (c.cap && (r.stats[c.stat] ?? 0) >= c.cap) continue; applyCard(r.stats, r.stacks, { id: c.id, rarity: 'white', value: avg(c), card: c }); updateCovenants(r); } return r; };
  const gun = (r, w) => { const cc = Math.min(1, 0.05 + (r.stats.critChance ?? 0)); return hitDamage(r, w, (magSize(r, w) - 1) / 2, { next: () => 0.999999 }).dmg * (1 + cc * (1 + (r.stats.critDmg ?? 0))) / fireInterval(r, w); };
  const eyes = (r) => { const M = minionStats(r); return Math.min(M.max, (1 / MINION.own + (r.stats.ghostChance ?? 0) * 3) * M.life) * M.dmg / M.cd; };   // three kills a second, one target
  const G = ['slot3', 'sin', 'litany', 'eye', 'slot3', 'guillotine'], S = ['mask', 'cruelgaze', 'longwatch', 'brood', 'unblinking', 'mask', 'cruelgaze', 'weeping', 'longwatch', 'unblinking', 'brood', 'mask', 'cruelgaze', 'sin'];
  for (const [lv, n, id] of [[10, 12, 'rifle'], [20, 20, 'skullmg'], [30, 28, 'skullmg']]) {
    const w = WEAPONS[id], g = gun(build(lv, id, G, n), w), a = build(lv, id, S, n), b = build(lv, id, S, n - 1); b.stats.cursed_shepherd = 1;
    const plain = (eyes(a) + gun(a, w)) / g, oath = (eyes(b) + gun(b, w)) / g;
    if (process.env.BALANCE) console.log(`lv ${lv} · ${n} picks · without oath ${plain.toFixed(2)} · with oath ${oath.toFixed(2)}`);
    assert.ok(plain > 0.5 && plain < 0.95, `lv ${lv} plain ${plain}`); assert.ok(oath > 0.78 && oath < 1.35, `lv ${lv} oath ${oath}`);
  }
});
test('every bargain has its own sign; secrets stay off the menu and are always on offer', () => {
  const ids = Object.keys(PACTS); assert.deepEqual([...PACT_ICON_IDS].sort(), [...ids].sort()); assert.equal(new Set(ids.map(pactIcon)).size, ids.length); assert.equal(new Set(ids.map((k) => PACTS[k].name)).size, ids.length);
  const secret = ids.filter((k) => PACTS[k].secret); assert.equal(secret.length, 4); assert.ok(!MENU_PACTS.some((k) => PACTS[k].secret));
  const run = makeRun('requiem', 1), rng = makeRng(4);
  for (let i = 0; i < secret.length; i++) { const o = offerPacts(run, rng); assert.equal(new Set(o.map((x) => x.id)).size, 3); assert.ok(!o.some((x) => run.pacts.includes(x.id))); const s = o.find((x) => PACTS[x.id].secret); assert.ok(s); strikePact(run, s.id); }
  assert.ok(offerPacts(run, rng).every((x) => !PACTS[x.id].secret));
});
