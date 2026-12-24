// Player reports: each test is one thing somebody ran into.
import { armorMul, bossArmor } from '../../src/combat/armor.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeMobs } from '../../src/enemies/mobs.js';
import { spawnBoss, tickBoss, bossHpAfter } from '../../src/enemies/bossAI.js';
import { absorb } from '../../src/enemies/affixes.js';
import { makeHazards } from '../../src/enemies/hazards.js';
import { makeRun } from '../../src/progression/run.js';
import { makePlayer, updatePlayer } from '../../src/player/controller.js';
import { makeBell, tickBell, ringBell } from '../../src/world/bell.js';
import { CARDS } from '../../src/data/cards.js';
import { makeOffer } from '../../src/progression/cards.js';
import { detectPreset, PRESETS } from '../../src/core/gfx.js';
import { makeWorld } from '../../src/world/collision.js';
import { makeRng } from '../../src/core/rng.js';
import { PLAYER, BELL, ELITES } from '../../src/data/balance.js';
import { MOBS, AFFIXES } from '../../src/data/enemies.js';
import { mobHpMul } from '../../src/progression/difficulty.js';

const world = makeWorld([], 60);
test('a mob in a dead boss\'s slot takes full damage', () => {
  const mobs = makeMobs(), run = makeRun('requiem', 1), rng = makeRng(1), player = { x: 0, y: 0, z: 0, vx: 0, vz: 0 };
  const ctx = { run, rng, player, world, mobs, hazards: makeHazards(), half: 60, spawnMob() {} };
  const b = spawnBoss(ctx, 0, 10, 10); tickBoss(b, 1 / 60, ctx); assert.ok(b.m.fort > 0);
  assert.ok(b.m.arm > 0); absorb(b.m, 1e12); const slot = b.m.i; mobs.release(b.m);
  const m = mobs.spawn('ghoul', 5, 5, run, rng, {}); assert.equal(m.i, slot); m.arm = 0; assert.equal(absorb(m, 1000), 1000);
  mobs.release(m); assert.equal(mobs.spawnCustom({ maxHp: 10 }).fort, undefined);
});
test('each Bell boss has more HP than the last, also right after a Grand one', () => {
  const run = makeRun('requiem', 1); let last = 0;
  for (let i = 0, base = 1000; i < 14; i++, base *= 1.2) { const hp = bossHpAfter(run, base * (i % 2 ? 2 : 1)); assert.ok(hp > last * 1.11, `stage ${i + 1}: ${hp} after ${last}`); last = hp; }
});
const fly = (pitch, move, air = true) => {
  const p = makePlayer({ x: 0, y: air ? 20 : 0, z: 0 }), idle = { move, look: [0, 0], jump: false, jumpHeld: false, dash: false };
  p.pitch = pitch; p.onGround = !air; const y0 = p.y; for (let i = 0; i < 12; i++) updatePlayer(p, { ...idle, dash: i === 0 }, world, 1 / 60); return { dy: p.y - y0, flat: Math.hypot(p.x, p.z), p };
};
test('air dash follows the look while W is held; strafing stays level; the ground dash is horizontal', () => {
  assert.ok(fly(0.8, [0, 1]).dy > 6, 'up'); assert.ok(fly(-0.8, [0, 1]).dy < -6, 'down');
  const s = fly(0.8, [1, 0]); assert.ok(Math.abs(s.dy) < 0.5 && s.flat > PLAYER.dash.dist * 0.9, 'strafe');
  assert.ok(fly(0.3, [0, 1], false).dy < 0.1, 'ground'); assert.ok(fly(0.9, [0, 1], false).dy > 6, 'ground, eyes on the sky');
});

test('no elite is tougher than an ordinary boss of the same level, even shielded and warded', () => {
  const rng = makeRng(3), run = makeRun('requiem', 1); run.mobLevel = 20;
  for (const type of Object.keys(MOBS)) for (const [tier, k] of [[1, ELITES.t1.hp], [2, ELITES.t2.hp]]) for (const id of Object.keys(AFFIXES)) {
    const mobs = makeMobs(), m = mobs.spawn(type, 0, 0, run, rng, { elite: tier, hpMul: k }); m.state = 'move'; m.yaw = 0; m.affix = id;
    const shield = id === 'stormbound' ? m.maxHp * 0.5 : 0; m.warded = 1;
    const through = absorb(m, 1000, { x: 0, z: 5 }), need = (m.maxHp + shield) * 1000 / through, boss = BELL.bossHpBase * BELL.bossHpMul * mobHpMul(20) / armorMul(bossArmor(run));
    assert.ok(need <= boss * 1.4, `${id} ${m.type} T${tier}: ${(need / boss).toFixed(2)} bosses`);
  }
});

test('Bell armour: 80% a minute in, a step less every minute, gone when it tolls on its own', () => {
  const run = makeRun('requiem', 1), ctx = () => ({ rng: makeRng(2), run, player: { x: 0, y: 0, z: 0 }, groundY: () => 0, eclipse: 0, spawnBoss: () => ({ m: { active: true, state: 'move' } }) });
  for (const [waited, dr] of [[0, 0.8], [59, 0.8], [61, 0.6], [121, 0.4], [181, 0.2]]) { const b = makeBell(), c = ctx(); tickBell(b, 60, c); assert.equal(b.phase, 'ready'); b.t = waited; ringBell(b, c); assert.equal(b.boss.m.dr, dr, `${waited}s`); }
  const b = makeBell(), c = ctx(); let t = 0; while (b.phase !== 'tolling' && t < 999) { tickBell(b, 0.5, c); t += 0.5; } assert.equal(t, 300); assert.equal(b.boss.m.dr, 0);
  assert.ok(Math.abs(absorb({ dr: 0.8 }, 100) - 20) < 1e-9);
});
test('a card at its cap is never offered again, at any rarity', () => {
  const rng = makeRng(5), stats = {}, stacks = {}, full = CARDS.filter((c) => c.cap != null || c.capStacks != null);
  for (const c of full) { if (c.cap != null) stats[c.stat] = c.cap - 1e-9; stacks[c.id] = c.capStacks ?? 9; }
  const ids = new Set(full.map((c) => c.id)); for (let i = 0; i < 4000; i++) for (const o of makeOffer(rng, stats, stacks, { boss: i % 3 === 0 })) assert.ok(!ids.has(o.id), `${o.id} (${o.rarity})`);
  // even when a rarity has nothing else left
  const only = new Set([...ids].filter((id) => CARDS.find((c) => c.id === id).v.gold != null).concat('sin')); for (let i = 0; i < 300; i++) for (const o of makeOffer(rng, stats, stacks, { boss: true, allowed: only })) assert.ok(!ids.has(o.id), o.id);
});
test('phones get the light preset, a preset chosen by hand is kept', () => {
  const nav = { userAgent: 'Mozilla/5.0 (Linux; Android 14) Chrome/140 Mobile Safari/537.36' }; assert.equal(detectPreset('Mali-G615 MC6', nav), 'phone'); assert.equal(detectPreset('NVIDIA GeForce RTX 4090', { userAgent: 'Windows' }), 'high');
  for (const p of Object.values(PRESETS)) assert.deepEqual(Object.keys(p).sort(), Object.keys(PRESETS.high).sort());
});
