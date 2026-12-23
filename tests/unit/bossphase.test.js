import test from 'node:test';
import assert from 'node:assert/strict';
import { makeWorld } from '../../src/world/collision.js';
import { makeRun } from '../../src/progression/run.js';
import { makeRng } from '../../src/core/rng.js';
import { makeMobs } from '../../src/enemies/mobs.js';
import { makeHazards, tickHazards } from '../../src/enemies/hazards.js';
import { spawnBoss, tickBoss, BOSS_CFG, PHASE2, MOVE_NAMES } from '../../src/enemies/bossAI.js';
import { MOVE_CALL } from '../../src/enemies/bossMoves.js';
import { damageMob } from '../../src/combat/combat.js';
import { BOSSES } from '../../src/data/bosses.js';

const world = makeWorld([], 60);
function fight(i) {
  const run = makeRun('requiem', i + 1), rng = makeRng(i + 1), mobs = makeMobs(), hazards = makeHazards(), player = { x: 0, y: 0, z: 14, yaw: 0, onGround: true, dash: { iframes: 0 } }, kinds = new Set();
  const ctx = { run, rng, player, world, mobs, hazards, half: 60, fx: null, setDark() {}, eclipse: false, spawnMob: (t) => kinds.add(t) };
  const b = spawnBoss(ctx, i, 0, 0), hit = { n: 0 }, h = { player, world, fx: null, hurt: (d) => { hit.n += d; }, slow() {} };
  const step = (sec, seen) => { for (let t = 0; t < sec; t += 1 / 60) { ctx.T = (ctx.T ?? 0) + 1 / 60; player.x = Math.sin(ctx.T * 0.3) * 12; player.z = Math.cos(ctx.T * 0.3) * 12; tickBoss(b, 1 / 60, ctx); tickHazards(hazards, 1 / 60, h); if (b.move) seen?.add(b.move); } };
  return { b, run, rng, mobs, step, hit, kinds, hurt: (d) => damageMob({ run, rng, mobs, onKill() {} }, b.m, d) };
}

test('second phase: every boss stops at half health, cannot be hurt while it turns, then fights with its rage moves', () => {
  for (let i = 0; i < BOSSES.length; i++) {
    const F = fight(i), { b } = F, { m } = b, id = b.def.id; F.step(2);
    let t = 0; while (b.phase === 1 && t < 200) { m.fort = m.fortCap; F.hurt(m.maxHp * 0.2); if (b.phase === 1) assert.ok(m.hp >= m.maxHp * 0.5 - 1e-6, `${id} was carried past half`); F.step(0.1); t += 0.1; }
    assert.equal(b.phase, 2, id); assert.ok(b.turn > 0 && m.invuln && !m.hidden, `${id} turns`);
    const hp = m.hp, dmg = m.dmg; F.hurt(1e9); assert.equal(m.hp, hp, `${id} hurt while turning`);
    F.step(PHASE2.turn + 0.1); assert.ok(b.move || !m.invuln, `${id} stays invulnerable`); assert.equal(m.dmg, dmg);
    const seen = new Set(); F.step(110, seen); for (const mv of BOSS_CFG[id].rage) assert.ok(seen.has(mv), `${id} never used ${mv}: ${[...seen]}`);
    assert.ok(Number.isFinite(m.x + m.y + m.z) && F.hit.n > 0, id); assert.ok(!F.kinds.has('acolyte'), `${id} calls mages`);
    b.move = null; m.invuln = false; for (let k = 0; k < 4000 && m.state !== 'dead' && m.hp > 0; k++) { m.fort = m.fortCap; F.hurt(m.maxHp); } assert.ok(m.hp <= 0, `${id} can die`);
  }
});

test('every boss move is announced and exists', () => {
  for (const c of Object.values(BOSS_CFG)) for (const mv of [...c.moves, ...c.rage]) { assert.ok(MOVE_NAMES.includes(mv), mv); if (mv !== 'douse') assert.ok(MOVE_CALL[mv], `${mv} has no call`); }
});
