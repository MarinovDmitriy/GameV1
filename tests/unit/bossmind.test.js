// "They just stand and cast, I step left and right, dodged." A boss has to move while it casts, aim ahead, throw quick strikes, and hit a player who only walks in circles.
import test from 'node:test'; import assert from 'node:assert/strict';
import { makeRng } from '../../src/core/rng.js'; import { makeWorld } from '../../src/world/collision.js'; import { makeMobs } from '../../src/enemies/mobs.js'; import { makeRun } from '../../src/progression/run.js';
import { makeHazards, tickHazards } from '../../src/enemies/hazards.js'; import { spawnBoss, tickBoss } from '../../src/enemies/bossAI.js'; import { MIND, WALK_CAST } from '../../src/enemies/bossMind.js'; import { BOSSES } from '../../src/data/bosses.js';
const DT = 1 / 60;
// walk: how the player dodges. 'line' = keeps circling at a run, 'sway' = left, right, left
function fight(i, diff, walk, sec = 80) {
  const world = makeWorld([], 50), run = makeRun(diff, 1), mobs = makeMobs(), hazards = makeHazards(), player = { x: 0, y: 0, z: 14, yaw: 0, onGround: true, radius: 0.4 };
  const ctx = { run, rng: makeRng(i * 7 + 5), get player() { return player; }, world, mobs, hazards, half: 50, spawnMob() {}, fx: null, setDark() {}, eclipse: 0 }, b = spawnBoss(ctx, i, 0, 0); let hits = 0, moved = 0, cast = 0, safe = 0, proj = 0;
  for (let t = 0; t < sec; t += DT) {
    if (walk === 'line') { const a = t * 0.55; player.x = Math.sin(a) * 14; player.z = Math.cos(a) * 14; } else player.x = Math.asin(Math.sin(t * 1.9)) * 3;
    if (t > sec / 2 && b.phase === 1) b.m.hp = b.m.maxHp * 0.45; const x = b.m.x, z = b.m.z; tickBoss(b, DT, ctx);
    if (WALK_CAST.has(b.move)) { cast += DT; moved += Math.hypot(b.m.x - x, b.m.z - z); }
    safe -= DT; tickHazards(hazards, DT, { player, world, fx: null, hurt() { if (safe <= 0) { hits++; safe = 0.6; } }, slow() {} });
  }
  return { id: b.def.id, hits, v: cast ? moved / cast : null };
}
test('a boss is never a statue and simple footwork does not save you', () => {
  const T = {}; let still = [];
  for (const d of ['vigil', 'requiem', 'grave']) for (const w of ['line', 'sway']) { let n = 0; for (let i = 0; i < BOSSES.length; i++) { const r = fight(i, d, w); n += r.hits; if (d === 'requiem' && r.v != null && r.v < 0.5 && !['wyrm', 'choir'].includes(r.id)) still.push(`${r.id} ${r.v.toFixed(2)}`); if (d === 'requiem') (T.b ??= {})[r.id] = [...(T.b[r.id] ?? []), r.hits]; } T[d + ' ' + w] = +(n / BOSSES.length / 80 * 60).toFixed(1); }
  console.log('hits per minute', JSON.stringify(T)); assert.deepEqual(still, []);
  assert.ok(T['grave line'] > T['vigil line'] * 1.3 && T['requiem line'] > T['vigil line']);
});
test('harder nights think faster', () => { let p = null; for (const k of ['vigil', 'requiem', 'damnation', 'perdition', 'grave']) { const m = MIND[k]; if (p) assert.ok(m.jab[1] < p.jab[1] && m.lead[0] > p.lead[0] && m.walk[0] > p.walk[0]); assert.ok(m.lead[1] < 0.9, 'it must stay a gamble'); p = m; } });
