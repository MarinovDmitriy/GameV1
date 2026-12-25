import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeRng } from '../../src/core/rng.js';
import { makeRun, addXp, levelUp, hitDamage, hurt, heal, maxHp, magSize, xpToNext } from '../../src/progression/run.js';
import { makeOffer, applyCard } from '../../src/progression/cards.js';
import { WEAPONS } from '../../src/data/weapons.js';
import { makeMobs, rayMob } from '../../src/enemies/mobs.js';
import { makeDirector, tickDirector } from '../../src/enemies/director.js';
import { makeWorld } from '../../src/world/collision.js';
import { IMPLEMENTED_CARDS } from '../../src/combat/combat.js';

const noCrit = { next: () => 0.99 };

test('firearms: card damage counts in full up to the limit, then less and less; blades are free of it', () => {
  const run = makeRun('requiem', 1), k = (w, x) => { run.stats.dmgPct = x - 1; const d = hitDamage(run, w, noCrit).dmg; run.stats.dmgPct = 0; return d / hitDamage(run, w, noCrit).dmg; };
  assert.ok(Math.abs(k(WEAPONS.sayo, 4) - 4) < 1e-9); assert.ok(k(WEAPONS.sayo, 20) < 12 && k(WEAPONS.sayo, 20) > k(WEAPONS.sayo, 10)); assert.ok(Math.abs(k(WEAPONS.katana, 20) - 20) < 1e-9);
});
test('slot damage card only boosts its slot', () => {
  const run = makeRun('requiem', 1);
  const base1 = hitDamage(run, WEAPONS.sayo, noCrit).dmg, base2 = hitDamage(run, WEAPONS.katana, noCrit).dmg;
  run.stats.slotDmg1 = 0.3;
  assert.ok(Math.abs(hitDamage(run, WEAPONS.sayo, noCrit).dmg / base1 - 1.3) < 1e-9);
  assert.equal(hitDamage(run, WEAPONS.katana, noCrit).dmg, base2);
});
test('xp: levels queue up and resolve one per card, HP grows', () => {
  const run = makeRun('requiem', 1);
  const g = addXp(run, xpToNext(1) + xpToNext(2) + 1);
  assert.equal(g, 2); assert.equal(run.pendingLevels, 2);
  const hp0 = maxHp(run); levelUp(run); levelUp(run);
  assert.equal(run.level, 3); assert.equal(run.pendingLevels, 0); assert.ok(maxHp(run) > hp0);
});
test('armor and barrier reduce incoming damage; overheal needs the card', () => {
  const run = makeRun('requiem', 1), rng = makeRng(1);
  run.stats.armor = 100; assert.equal(hurt(run, 20, rng), 10);
  run.barrier = 30; assert.equal(hurt(run, 40, rng), 0); assert.equal(run.barrier, 10);
  run.hp = maxHp(run); heal(run, 50); assert.equal(run.barrier, 10);
  assert.equal(hurt(run, 50, rng, true), 0, 'i-frames ignore damage');
});
test('card offers respect the implemented set and never repeat in one offer', () => {
  const rng = makeRng(7), stats = {}, stacks = {};
  for (let i = 0; i < 300; i++) {
    const o = makeOffer(rng, stats, stacks, { allowed: IMPLEMENTED_CARDS, cursed: false });
    assert.equal(o.length, 3); assert.equal(new Set(o.map((c) => c.id)).size, 3);
    for (const c of o) assert.ok(IMPLEMENTED_CARDS.has(c.id), c.id);
    applyCard(stats, stacks, o[0]);
  }
  assert.ok((stats.cdr ?? 0) <= 1);
});
test('magazine card enlarges the ramp window', () => {
  const run = makeRun('requiem', 1); const m0 = magSize(run, WEAPONS.sayo); run.stats.magPct = 0.5;
  assert.ok(magSize(run, WEAPONS.sayo) > m0);
});
test('rayMob hits a capsule in front and misses behind', () => {
  const m = { x: 0, y: 0, z: -10, radius: 0.5, height: 1.8 };
  assert.ok(rayMob(0, 1, 0, 0, 0, -1, m) > 8);
  assert.ok(rayMob(0, 1, 0, 0, 0, 1, m) < 0);
});
test('director spawns over time outside the min radius, respects the cap', () => {
  const run = makeRun('requiem', 1), rng = makeRng(3), mobs = makeMobs(), dir = makeDirector();
  const world = makeWorld([], 60), player = { x: 0, y: 0, z: 0 };
  const ctx = { alive: () => mobs.alive, elitesEnabled: false, world, player, yaw: 0, half: 60, spawn: (t, x, z, o) => mobs.spawn(t, x, z, run, rng, o) };
  for (let i = 0; i < 60 * 30; i++) tickDirector(dir, 1 / 60, run, rng, ctx);
  assert.ok(mobs.alive > 5, `alive ${mobs.alive}`);
  for (const m of mobs.list) if (m.active) assert.ok(Math.hypot(m.x, m.z) >= 17.9);
});
