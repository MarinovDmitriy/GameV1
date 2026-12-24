// Vika's report: the Hollow Bishop stood inside a pillar. Every boss, both phases, all its moves, in a hall full of columns: nobody may enter stone or get stuck.
import test from 'node:test'; import assert from 'node:assert/strict';
import { makeRng } from '../../src/core/rng.js'; import { makeWorld, pushOut } from '../../src/world/collision.js';
import { makeMobs } from '../../src/enemies/mobs.js'; import { makeRun } from '../../src/progression/run.js'; import { plainHazard, makeHazards, tickHazards } from '../../src/enemies/hazards.js';
import { spawnBoss, tickBoss, wallR } from '../../src/enemies/bossAI.js'; import { BOSSES } from '../../src/data/bosses.js';
const col = []; for (let x = -36; x <= 36; x += 12) for (let z = -36; z <= 36; z += 12) if (x || z) col.push(x % 24 ? { type: 'cyl', x, z, r: 1.6, top: 24, bottom: 0 } : { type: 'box', minX: x - 1.6, maxX: x + 1.6, minZ: z - 1.6, maxZ: z + 1.6, top: 24, bottom: 0 });
BOSSES.forEach((B, i) => test(`${B.id} keeps out of the columns and still reaches the player`, () => {
  const world = makeWorld(col, 50), run = makeRun('requiem', 1), mobs = makeMobs(), hazards = makeHazards(), player = { x: 5, y: 0, z: 5, yaw: 0, radius: 0.4 };
  const ctx = { run, rng: makeRng(i + 3), player, world, mobs, hazards, half: 50, spawnMob() {}, fx: null, setDark() {}, eclipse: 0 }, b = spawnBoss(ctx, i, 6, 0); let worst = 0, stuck = 0, ax = 0, az = 0, near = 0, n = 0;
  for (let s = 0; s < 70 * 60; s++) {
    const t = s / 60; player.x = 6 + Math.sin(t * 0.21) * 24; player.z = 6 + Math.cos(t * 0.17) * 24; for (const c of col) { const v = pushOut(c, player.x, player.z, 0.4); if (v) { player.x += v[0]; player.z += v[1]; } }
    if (s === 35 * 60) b.m.hp = b.m.maxHp * 0.45; tickBoss(b, 1 / 60, ctx); tickHazards(hazards, 1 / 60, { player, world, fx: null, hurt() {}, slow() {} });
    for (const m of [b.m, ...(B.id === 'choir' ? b.parts : [])]) { if (B.id === 'wyrm' && (m.hidden || m.y < 1)) continue; for (const c of col) if (m.y < 20) { const v = pushOut(c, m.x, m.z, 0.05); if (v) worst = Math.max(worst, Math.hypot(...v)); } }
    assert.ok(b.m.y < 20, `${B.id} stands on top of a column`); if (s % 60 === 0) { n++; if (Math.hypot(b.m.x - player.x, b.m.z - player.z) < 32) near++; }
  }
  assert.ok(worst < 0.06, `${B.id} is ${worst.toFixed(2)} m inside stone`); assert.ok(near / n > 0.6, `${B.id} was near only ${near}/${n} s`);
}));
