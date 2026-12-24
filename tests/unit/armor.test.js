// v0.30: the hide. Armour lets part of a blow in, cards take it off, both hunters strip the same body.
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { makeRng } from '../../src/core/rng.js';
import { makeMobs } from '../../src/enemies/mobs.js';
import { absorb } from '../../src/enemies/affixes.js';
import { makeRun, hurt } from '../../src/progression/run.js';
import { damageMob } from '../../src/combat/combat.js';
import { armorMul, armorNow, bossArmor, mobArmor, strip, hideLeft, isBare } from '../../src/combat/armor.js';
import { BOSS_FORT, refillFort } from '../../src/enemies/bossAI.js';
import { unpackRun } from '../../src/progression/save.js';
import { ARMOR } from '../../src/data/balance.js';
import { WEAPONS } from '../../src/data/weapons.js';

const body = (arm = 100, stats = {}) => {
  const run = makeRun('requiem', 1), mobs = makeMobs(), rng = { ...makeRng(1), next: () => 0.99 }, m = mobs.spawn('ghoul', 0, -5, run, makeRng(2)); Object.assign(run.stats, stats); Object.assign(m, { state: 'move', hp: 1e9, maxHp: 1e9, arm });
  return { run, m, mobs, ctx: { run, rng, mobs, fx: {}, onKill() {} } };
};
test('100 armour halves a blow, none lets it through, raw meat takes a little more', () => {
  assert.equal(armorMul(0), 1); assert.equal(armorMul(100), 0.5); const m = body().m; assert.ok(Math.abs(absorb(m, 1000) - 500) < 1e-9);
  strip(m, 1e9); assert.equal(armorNow(m), ARMOR.floor); assert.ok(armorMul(ARMOR.floor) > 1.1 && armorMul(ARMOR.floor) < 1.3); assert.ok(isBare(m)); assert.equal(hideLeft(m), 0);
});
test('the first cut works once per foe, nails keep tearing, the needle ignores', () => {
  const b = body(100, { flay: 0.1 }), hit = () => damageMob(b.ctx, b.m, 10, { proc: 1, weapon: WEAPONS.sayo });
  hit(); assert.equal(armorNow(b.m), 90); hit(); hit(); assert.equal(armorNow(b.m), 90);
  b.run.stats.tear = 2; hit(); hit(); assert.equal(armorNow(b.m), 86); assert.equal(armorNow(b.m, 0.5), 43);
  damageMob(b.ctx, b.m, 10, { proc: 0 }); damageMob(b.ctx, b.m, 10, { dot: true, dt: 1 }); assert.equal(armorNow(b.m), 86, 'procs and wounds tear nothing by themselves');
  b.run.stats.rot = 6; damageMob(b.ctx, b.m, 10, { dot: true, dt: 0.5 }); assert.equal(armorNow(b.m), 83);
});
test('harder nights grow thicker hides; a new body in an old slot keeps nobody\'s wounds', () => {
  const [v, r, d] = ['vigil', 'requiem', 'damnation'].map((k) => { const run = makeRun(k, 1); run.mobLevel = 15; return [bossArmor(run), mobArmor(run, 'juggernaut')]; });
  for (const i of [0, 1]) assert.ok(v[i] < r[i] && r[i] < d[i]); assert.equal(mobArmor(makeRun('requiem', 1), 'imp'), 0);
  const b = body(); strip(b.m, 50, 0.3); b.mobs.release(b.m); const n = b.mobs.spawn('ghoul', 0, 0, b.run, makeRng(1)); assert.equal(n.i, b.m.i); assert.equal(n.torn, 0); assert.equal(n.flay, 0);
});
test('a boss holds longer on a harder night and gives way sooner once it is flayed', () => {
  const per = (diff, torn) => { const m = { maxHp: 1000, arm: 100, torn, fort: 0, fort2: 0 }; refillFort(m, 1, makeRun(diff, 1)); return m.fort; };
  assert.ok(per('vigil', 0) > per('requiem', 0) && per('requiem', 0) > per('damnation', 0)); assert.ok(Math.abs(per('requiem', 100) / per('requiem', 0) - 1 - BOSS_FORT.bare) < 1e-9);
});
test('co-op: the client reports the blow as it left the barrel and what it did to the hide', () => {
  const b = body(100, { tear: 3, flay: 0.2, pen: 0.5 }); let got; b.ctx.remoteHit = (m, raw, hide) => { got = { raw, ...hide }; };
  damageMob(b.ctx, b.m, 10, { proc: 1, weapon: WEAPONS.sayo }); assert.deepEqual(got, { raw: 10, tear: 3, flay: 0.2, pen: 0.5 });
});
test('Skinless Saint: no hide stops you, and you have none', () => {
  const b = body(100, { cursed_naked: 1 }); let h = b.m.hp; damageMob(b.ctx, b.m, 100, { proc: 1 }); assert.equal(h - b.m.hp, 100);
  const a = hurt(makeRun('requiem', 1), 10, makeRng(1)); assert.ok(Math.abs(hurt(b.run, 10, makeRng(1)) / a - 1.35) < 1e-9);
});
test('an old save keeps its heavy-slot damage as firearm damage', () => {
  const r = makeRun('requiem', 1); r.stats.slotDmg3 = 0.3; r.stats.slotDmg1 = 0.1; r.stats.hoard = 0.2; const u = unpackRun(JSON.parse(JSON.stringify(r))); assert.ok(u); assert.ok(Math.abs(u.stats.slotDmg1 - 0.4) < 1e-9); assert.equal(u.stats.hoard, undefined);
});
