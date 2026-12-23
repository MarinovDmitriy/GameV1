import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeRng } from '../../src/core/rng.js';
import { makeRun, maxHp, heal, passives, hurt } from '../../src/progression/run.js';
import { makeSkills, tickSkills, waveCooldown } from '../../src/combat/skills.js';
import { aimAssist } from '../../src/combat/aimAssist.js';
import { makeMobs } from '../../src/enemies/mobs.js';
import { makeDirector, tickDirector } from '../../src/enemies/director.js';
import { assignAffix, absorb } from '../../src/enemies/affixes.js';
import { makeWorld } from '../../src/world/collision.js';
import { spin } from '../../src/progression/reliquary.js';

const world = makeWorld([], 60);
const noInput = { wave: false, sande: false };
function skillCtx(run, mobs, player, scale) {
  return { run, player, mobs, damageMob: (m, d) => { m.hp -= d; }, setWorldScale: (k) => { scale.v = k; } };
}

test('vampiric wave: hits in radius, heals 2% per enemy, goes on cooldown', () => {
  const run = makeRun('requiem', 1), rng = makeRng(1), mobs = makeMobs(), player = { x: 0, y: 0, z: 0 }, scale = { v: 1 };
  for (let i = 0; i < 5; i++) { const m = mobs.spawn('ghoul', i * 2 - 4, 5, run, rng); m.state = 'move'; }
  const far = mobs.spawn('ghoul', 40, 0, run, rng); far.state = 'move';
  mobs.update(0, { player, world, events: {}, damageMob() {} });   // build the spatial grid
  run.hp = 50; const sk = makeSkills();
  tickSkills(sk, 1 / 60, { wave: true }, skillCtx(run, mobs, player, scale));
  assert.ok(Math.abs(run.hp - (50 + maxHp(run) * 0.02 * 5)) < 1e-6, `hp ${run.hp}`);
  assert.equal(far.hp, far.maxHp);
  assert.ok(Math.abs(sk.waveCd - waveCooldown(run)) < 1e-9);
});
test('sandevistan: slows the world 40% for 8 s, then 40 s cooldown (30% floor holds)', () => {
  const run = makeRun('requiem', 1), mobs = makeMobs(), scale = { v: 1 }, sk = makeSkills();
  const ctx = skillCtx(run, mobs, { x: 0, y: 0, z: 0 }, scale);
  tickSkills(sk, 1 / 60, { sande: true }, ctx); assert.equal(scale.v, 0.6);
  for (let i = 0; i < 8 * 60; i++) tickSkills(sk, 1 / 60, noInput, ctx);
  assert.equal(scale.v, 1); assert.ok(Math.abs(sk.sandeCd - 40) < 0.1, `cd ${sk.sandeCd}`);
  run.stats.cdr = 0.95; sk.sandeCd = 0; tickSkills(sk, 1 / 60, { sande: true }, ctx);
  for (let i = 0; i < 8 * 60 + 2; i++) tickSkills(sk, 1 / 60, noInput, ctx);
  assert.ok(sk.sandeCd >= 40 * 0.3 - 0.1, `floor ${sk.sandeCd}`);
});
test('aim assist pulls toward a target inside the cone, ignores ones outside', () => {
  const run = makeRun('requiem', 1), rng = makeRng(2), mobs = makeMobs();
  const m = mobs.spawn('ghoul', 1.2, -20, run, rng); m.state = 'move';
  mobs.update(0, { player: { x: 0, y: 0, z: 0 }, world, events: {}, damageMob() {} });
  const p = { yaw: 0, pitch: 0 }, eye = { x: 0, y: 1.65, z: 0 };
  const t = aimAssist(p, eye, mobs, world, 1 / 60, 1, true);
  assert.equal(t, m); assert.ok(p.yaw < 0, 'yaw turned toward +x target');
  const p2 = { yaw: Math.PI / 2, pitch: 0 };
  assert.equal(aimAssist(p2, eye, mobs, world, 1 / 60, 1, true), null);
});
test('stormbound shield absorbs first, hallowed ward halves', () => {
  const m = { maxHp: 100 }; assignAffix(m, 1, { pick: () => 'stormbound' });
  assert.equal(m.shield, 50); assert.equal(absorb(m, 30), 0); assert.equal(absorb(m, 30), 10);
  const w = { warded: 1, shield: 0 }; assert.equal(absorb(w, 40), 20);
});
test('cursed cards: Shattered Halo halves HP, Shroud blocks healing, Rot heals over time', () => {
  const run = makeRun('requiem', 1), h0 = maxHp(run);
  run.stats.cursed_halo = 1; assert.equal(maxHp(run), h0 / 2);
  const r2 = makeRun('requiem', 1); r2.stats.cursed_shroud = 1; r2.hp = 10; heal(r2, 50); assert.equal(r2.hp, 10);
  const r3 = makeRun('requiem', 1); r3.stats.cursed_rot = 1; r3.hp = 10; heal(r3, 20); assert.equal(r3.hp, 10);
  for (let i = 0; i < 60; i++) passives(r3, 1 / 60, false);
  assert.ok(r3.hp > 19 && r3.hp <= 10 + maxHp(r3) * 0.1 + 1e-6, `rot hp ${r3.hp}`);
});
test('dash i-frames and blight', () => {
  const run = makeRun('requiem', 1), rng = makeRng(1);
  assert.equal(hurt(run, 50, rng, true), 0);
  run.blightT = 4; run.hp = 10; heal(run, 20); assert.equal(run.hp, 20);
});
test('director: elites appear once credits pool up (late game)', () => {
  const run = makeRun('requiem', 1), rng = makeRng(5), mobs = makeMobs(), dir = makeDirector();
  run.C = 8; run.mobLevel = 20; let elites = 0;
  const ctx = { alive: () => mobs.alive, elitesEnabled: true, world, player: { x: 0, y: 0, z: 0 }, yaw: 0, half: 60,
    spawn: (t, x, z, o) => { const m = mobs.spawn(t, x, z, run, rng, o); if (o.elite) elites++; if (m) mobs.release(m); } };
  for (let i = 0; i < 60 * 60; i++) tickDirector(dir, 1 / 60, run, rng, ctx);
  assert.ok(elites > 10, `elites ${elites}`);
});
test('reliquary: early chests never give T3/T4; weapons first, never a duplicate', () => {
  const rng = makeRng(9);
  for (let i = 0; i < 500; i++) { const r = spin(rng, 0, false, { 1: 'sayo', 2: 'katana', 3: null }); assert.ok(r.tier <= 2); assert.ok(r.equip); assert.notEqual(r.weapon, 'katana'); }
  const owned = { 1: ['sayo'], 2: ['katana', 'daggers'], 3: ['shotgun'] };
  for (let i = 0; i < 300; i++) { const r = spin(rng, 0, false, { 1: 'sayo', 2: 'daggers', 3: 'shotgun' }, owned); assert.ok(!['sayo', 'katana', 'daggers', 'shotgun'].includes(r.weapon)); }
  // nothing new left in unlocked tiers → consolation card
  const all = { 1: ['hexnail'], 2: ['katana', 'daggers', 'maul', 'waveblade', 'twinkatana'], 3: ['shotgun', 'smg', 'crossbow', 'rifle', 'censer', 'harpoon', 'cinder', 'vesper', 'midwife', 'sunday', 'widow', 'locust', 'butcher'] };
  const r = spin(rng, 0, false, { 1: 'sayo', 2: 'twinkatana', 3: 'rifle' }, all); assert.equal(r.equip, false);
});
