import test from 'node:test';
import assert from 'node:assert/strict';
import { makeRng } from '../../src/core/rng.js';
import { makeRun } from '../../src/progression/run.js';
import { makeMobs } from '../../src/enemies/mobs.js';
import { makeWorld } from '../../src/world/collision.js';
import { makeHazards } from '../../src/enemies/hazards.js';
import { spawnBoss, tickBoss } from '../../src/enemies/bossAI.js';

const DT = 1 / 60;
function setup() {
  const run = makeRun('requiem', 5), rng = makeRng(5), mobs = makeMobs(), player = { x: 0, y: 0, z: 16, yaw: 0, onGround: true, dash: { iframes: 0 } };
  const ctx = { run, rng, player, world: makeWorld([], 60), mobs, hazards: makeHazards(), half: 60, fx: null, setDark() {}, spawnMob() {} };
  const b = spawnBoss(ctx, 6, 0, 0), go = (s, f) => { for (let t = 0; t < s; t += DT) { tickBoss(b, DT, ctx); f?.(b); } };
  return { ctx, b, go };
}
const start = (b, mv) => { b.move = mv; b.mt = 0; b.mv = {}; };
test('wyrm: comes out of the floor and ends its arrival lying on it', () => {
  const { b, go } = setup(); assert.ok(b.m.y < -3); go(1.7); assert.ok(Math.abs(b.m.y) < 0.01); assert.ok(!b.m.hidden && !b.m.invuln);
});
test('wyrm: the head drives, it never slides sideways, and the body keeps its length at rest', () => {
  const { b, go } = setup(); go(1.7); b.cd = 1e9; let px = b.m.x, pz = b.m.z;
  go(8, () => { const dx = b.m.x - px, dz = b.m.z - pz, d = Math.hypot(dx, dz); if (d > 0.02) assert.ok((dx * Math.sin(b.m.yaw) + dz * Math.cos(b.m.yaw)) / d > 0.95); px = b.m.x; pz = b.m.z; });
  b.cfg = { ...b.cfg, speed: 0 }; go(20); const e = [b.m, ...b.parts]; let L = 0; for (let i = 1; i < e.length; i++) L += Math.hypot(e[i].x - e[i - 1].x, e[i].z - e[i - 1].z); assert.ok(L > 15, `body shrank to ${L}`);
});
test('wyrm: burrowing takes the whole body under, then it surfaces where the ring was', () => {
  const { b, go, ctx } = setup(); go(1.7); b.cd = 1e9; go(4); start(b, 'burrow'); go(2.85); assert.ok(b.parts.every((p) => p.hidden), b.parts.map((p) => p.y.toFixed(1)).join()); assert.ok(b.m.invuln);
  const { tx, tz } = b.mv; go(0.15); assert.ok(Math.hypot(b.m.x - tx, b.m.z - tz) < 2.5); go(1.2); assert.equal(b.move, null); assert.ok(!b.m.hidden && !b.m.invuln && Math.abs(b.m.y) < 0.01);
});
