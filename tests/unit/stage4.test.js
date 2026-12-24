import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeRng } from '../../src/core/rng.js';
import { makeRun } from '../../src/progression/run.js';
import { makeMobs } from '../../src/enemies/mobs.js';
import { makeWorld } from '../../src/world/collision.js';
import { makeHazards, tickHazards, addProj, shootHazards } from '../../src/enemies/hazards.js';
import { spawnBoss, tickBoss, BOSS_CFG } from '../../src/enemies/bossAI.js';
import { makeBell, tickBell, ringBell, bellCreditMul, canRing } from '../../src/world/bell.js';
import { BOSSES } from '../../src/data/bosses.js';
import { BELL } from '../../src/data/balance.js';
import { damageMob } from '../../src/combat/combat.js';
import { makeDirector, tickDirector } from '../../src/enemies/director.js';

const world = makeWorld([], 60);
function setup(seed = 1) {
  const run = makeRun('requiem', seed), rng = makeRng(seed), mobs = makeMobs(), hazards = makeHazards();
  const player = { x: 0, y: 0, z: 14, yaw: 0, onGround: true, dash: { iframes: 0 } };
  const spawned = [], dmg = { n: 0, kinds: new Set() };
  const ctx = { run, rng, player, world, mobs, hazards, half: 60, fx: null, setDark: () => {}, eclipse: false,
    spawnMob: (type, x, z) => spawned.push(mobs.spawn(type, x, z, run, rng)) };
  const hctx = { player, world, fx: null, hurt: (d, k) => { dmg.n += d; dmg.kinds.add(k); }, slow: () => {} };
  return { run, rng, mobs, hazards, player, ctx, hctx, spawned, dmg };
}

test('every boss: config exists, all moves run, telegraphs hurt a stationary player, no NaN', () => {
  assert.ok(BOSSES.length >= 21);
  for (let i = 0; i < BOSSES.length; i++) {
    const S = setup(i + 1), b = spawnBoss(S.ctx, i, 0, 0), id = b.def.id;
    assert.ok(BOSS_CFG[id], id);
    const seen = new Set();
    for (let t = 0; t < 90; t += 1 / 60) {
      // walk the player in a slow circle so leaps / dashes have a real target
      S.player.x = Math.sin(t * 0.3) * 12; S.player.z = Math.cos(t * 0.3) * 12;
      if (b.move) seen.add(b.move);
      tickBoss(b, 1 / 60, S.ctx); tickHazards(S.hazards, 1 / 60, S.hctx);
      for (const e of [b.m, ...b.parts]) assert.ok(Number.isFinite(e.x + e.y + e.z), `${id} NaN at ${t.toFixed(2)}`);
      assert.ok(Math.abs(b.m.x) < 60 && Math.abs(b.m.z) < 60, `${id} left the arena`);
    }
    const unique = [...new Set(BOSS_CFG[id].moves)];
    for (const mv of unique) if (mv !== 'swipe') assert.ok(seen.has(mv), `${id} never used ${mv} (saw ${[...seen]})`);
    assert.ok(S.dmg.n > 0, `${id} never hurt the player`);
    assert.ok(!b.m.hidden && !b.m.invuln || b.move, `${id} stuck hidden/invulnerable`);
  }
});

test('boss HP scales with mob level and loops; parts share the master HP pool', () => {
  const S = setup();
  const b0 = spawnBoss(S.ctx, 0, 0, 0);
  assert.ok(Math.abs(b0.m.maxHp - BELL.bossHpBase * BELL.bossHpMul) < 1e-6);
  S.run.mobLevel = 11;
  const b1 = spawnBoss(S.ctx, BOSSES.length, 10, 0);   // loop 1 → bishop again, harder
  assert.equal(b1.def.id, 'bishop'); assert.equal(b1.def.loop, 1);
  assert.ok(b1.m.maxHp > b0.m.maxHp * 3);
  const choir = spawnBoss(S.ctx, 5, -10, 0); choir.intro = 0; choir.m.invuln = false; choir.m.arm = 0;
  const head2 = choir.parts[1], before = choir.m.hp;
  damageMob({ run: S.run, rng: S.rng, mobs: S.mobs, onKill() {} }, head2, 500);
  assert.equal(choir.m.hp, before - 500);
  assert.equal(head2.hp, 1);
});

test('boss spawned into a recycled pool slot gets full HP', () => {
  const S = setup(), g = S.mobs.spawn('ghoul', 0, 0, S.run, S.rng); S.mobs.kill(g); S.mobs.release(g);
  const b = spawnBoss(S.ctx, 0, 0, 0);
  assert.equal(b.m.hp, b.m.maxHp);
});
test('boss death kills its parts and is reported once', () => {
  const S = setup(), b = spawnBoss(S.ctx, 6, 0, 0);   // wyrm with 9 segments
  assert.equal(b.parts.length, 9);
  S.mobs.kill(b.m);
  assert.equal(tickBoss(b, 1 / 60, S.ctx), 'dead');
  for (const p of b.parts) assert.equal(p.state, 'dead');
});

test('bell: appears, auto-rings, a quarter of the horde while tolling, clears on boss death and queues the next', () => {
  const S = setup(), bell = makeBell(); let cleared = 0;
  const bctx = { rng: S.rng, run: S.run, player: S.player, groundY: () => 0, eclipse: false,
    spawnBoss: (i, x, z) => spawnBoss(S.ctx, i, x, z), onClear: () => cleared++ };
  tickBell(bell, BELL.appearAfter - 1, bctx); assert.equal(bell.phase, 'idle');
  tickBell(bell, 2, bctx); assert.equal(bell.phase, 'ready');
  assert.ok(Math.hypot(bell.x - S.player.x, bell.z - S.player.z) > 10, 'bell spawns away from the player');
  assert.equal(bellCreditMul(bell), 1);
  assert.ok(canRing(bell, bell.x + 1, bell.z));
  tickBell(bell, BELL.autoRingAfter + 1, bctx); assert.equal(bell.phase, 'tolling');
  assert.equal(bellCreditMul(bell), BELL.fightMobs);
  assert.equal(bell.boss.def.id, 'bishop');
  tickBell(bell, BELL.holdout + 1, bctx); assert.equal(bellCreditMul(bell), BELL.fightMobs);
  assert.equal(bell.phase, 'tolling', 'still tolling until the boss dies');
  S.mobs.kill(bell.boss.m); tickBell(bell, 0.1, bctx);
  assert.equal(cleared, 1); assert.equal(bell.phase, 'idle'); assert.equal(bell.bossIndex, 1);
  tickBell(bell, BELL.reappear + 1, bctx); assert.equal(bell.phase, 'ready');
  ringBell(bell, bctx); assert.equal(bell.boss.def.id, 'matriarch');
});

test('eclipse: the Bell comes sooner per stack, bosses tougher', () => {
  const S = setup(); S.ctx.eclipse = 1;
  const bell = makeBell(); bell.phase = 'ready';
  ringBell(bell, { rng: S.rng, run: S.run, player: S.player, groundY: () => 0, eclipse: 1, spawnBoss: (i, x, z) => spawnBoss(S.ctx, i, x, z) });
  assert.ok(Math.abs(bell.holdT - BELL.holdout * 0.55) < 1e-9);
  assert.ok(Math.abs(bell.boss.m.maxHp - BELL.bossHpBase * BELL.bossHpMul * 1.4) < 1e-6);
  // waits: one Eye → 0.55×, two → 0.3025×, and the idle Bell actually appears that much sooner
  for (const n of [0, 1, 2]) {
    const b = makeBell(), ctx = { rng: S.rng, run: S.run, player: S.player, groundY: () => 0, eclipse: n, spawnBoss: () => ({}) };
    let t = 0; while (b.phase === 'idle' && t < 400) { tickBell(b, 0.5, ctx); t += 0.5; }
    assert.ok(Math.abs(t - BELL.appearAfter * 0.55 ** n) <= 0.5, `eclipse ×${n}: appeared at ${t}`);
  }
});

test('director honours the bell credit multiplier', () => {
  const run = makeRun('requiem', 1), rng = makeRng(1), d1 = makeDirector(), d2 = makeDirector();
  const base = { alive: () => 0, world, player: { x: 0, y: 0, z: 0 }, yaw: 0, half: 60, spawn() {} };
  d1.wait = d2.wait = 99;
  tickDirector(d1, 1, run, rng, base); tickDirector(d2, 1, run, rng, { ...base, creditMul: () => 2 });
  assert.ok(Math.abs(d2.credits - 2 * d1.credits) < 1e-9);
});

test('moths are shootable, homing projectiles chase the player', () => {
  const S = setup();
  addProj(S.hazards, { kind: 'moth', x: 0, y: 1.5, z: -10, vx: 5, vy: 0, vz: 0, homing: 2, hp: 1, r: 0.45, life: 8, dmg: 5 });
  S.player.x = 0; S.player.z = 0; S.player.y = 0;
  for (let i = 0; i < 30; i++) tickHazards(S.hazards, 1 / 60, S.hctx);
  const p = S.hazards.projs[0]; assert.ok(p.vz > 0, 'turned toward the player');
  const dz = p.z, dy = p.y - 1.65, dx = p.x, L = Math.hypot(dx, dy, dz);
  const t = shootHazards(S.hazards, 0, 1.65, 0, dx / L, dy / L, dz / L, 100, 1, null);
  assert.ok(t > 0); assert.equal(S.hazards.projs.length, 0);
});

test('boss fortitude: a one-shot only takes the bucket + 15% overflow, and a boss survives ~minT s of absurd DPS', () => {
  const S = setup();
  const b = spawnBoss(S.ctx, 3, 0, 0); b.intro = 0; b.m.invuln = false;
  const dctx = { run: S.run, rng: S.rng, mobs: S.mobs, onKill() {} };
  tickBoss(b, 0.016, S.ctx);
  const M = b.m.maxHp;
  damageMob(dctx, b.m, M);
  assert.ok(M - b.m.hp < M * 0.1, `one-shot took ${((M - b.m.hp) / M * 100).toFixed(1)}%`);
  let t = 0; b.m.hp = M; b.m.fort = b.m.fortCap;
  while (b.m.hp > 0 && t < 400) { tickBoss(b, 0.1, S.ctx); damageMob(dctx, b.m, M * 0.5); t += 0.1; }
  assert.ok(t > 40 && t < 140, `melted in ${t.toFixed(1)} s`);
  // a modest build (2% maxHp/s) is untouched by the cap
  const b2 = spawnBoss(S.ctx, 3, 0, 0); b2.m.arm = 0; b2.intro = 0; b2.m.invuln = false; tickBoss(b2, 0.1, S.ctx);
  const h0 = b2.m.hp; for (let i = 0; i < 10; i++) { tickBoss(b2, 0.1, S.ctx); damageMob(dctx, b2.m, b2.m.maxHp * 0.002); }
  assert.ok(Math.abs(h0 - b2.m.hp - b2.m.maxHp * 0.02) < b2.m.maxHp * 1e-6);
});
