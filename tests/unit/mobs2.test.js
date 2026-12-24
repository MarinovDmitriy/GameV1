// New archetypes: shieldbearer guard, bloater blast, plague-priest flasks, imp packs, elite-only forms.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeRng } from '../../src/core/rng.js';
import { makeRun } from '../../src/progression/run.js';
import { makeMobs, guardMul, AI } from '../../src/enemies/mobs.js';
import { absorb } from '../../src/enemies/affixes.js';
import { makeWorld } from '../../src/world/collision.js';
import { makeHazards, tickHazards } from '../../src/enemies/hazards.js';
import { pickCard } from '../../src/enemies/director.js';
import { MOBS } from '../../src/data/enemies.js';

const open = makeWorld([], 60);
// a tall wall across x ∈ [-10,10] at z ∈ [4,5]
const walled = makeWorld([{ type: 'box', minX: -10, maxX: 10, minZ: 4, maxZ: 5, top: 6 }], 60);

function setup(world = open, seed = 1) {
  const run = makeRun('requiem', seed), rng = makeRng(seed), mobs = makeMobs(), hazards = makeHazards();
  const player = { x: 0, y: 0, z: 10, onGround: true };
  const hits = [], mobHits = [];
  const ctx = { player, world, hazards, events: { onHitPlayer: (m, d, k) => hits.push({ d, k }), slam() {}, beam() {} },
    damageMob: (o, d) => { mobHits.push({ o, d }); o.hp -= d; }, telegraph() {} };
  const live = (m) => { m.state = 'move'; m.spawnT = 0; m.cd = 0; return m; };
  return { run, rng, mobs, hazards, player, ctx, hits, mobHits, live };
}

test('shieldbearer: frontal hits are blocked, flank/rear hits land', () => {
  const S = setup(), m = S.mobs.spawn('shieldbearer', 0, 0, S.run, S.rng);
  m.yaw = 0; m.state = 'move'; m.arm = 0;   // facing +z
  assert.ok(guardMul(m, 0, 10) < 0.2, 'front');
  assert.ok(m.blockT > 0, 'block flash');
  assert.equal(guardMul(m, 0, -10), 1, 'rear');
  assert.equal(guardMul(m, 10, 0), 1, 'flank');
  assert.ok(absorb(m, 100, { x: 0, z: 10 }) < 20);
  assert.equal(absorb(m, 100, { x: 0, z: -10 }), 100);
  assert.equal(absorb(m, 100, null), 100, 'dots ignore the shield');
  const g = S.mobs.spawn('ghoul', 3, 3, S.run, S.rng);
  assert.equal(guardMul(g, 0, 10), 1, 'other mobs have no guard');
});

test('bloater: blast hurts nearby mobs and the player, not mobs far away', () => {
  const S = setup();
  S.player.z = 2;
  const b = S.live(S.mobs.spawn('bloater', 0, 0, S.run, S.rng));
  const near = S.live(S.mobs.spawn('ghoul', 2, 0, S.run, S.rng));
  const far = S.live(S.mobs.spawn('ghoul', 20, 0, S.run, S.rng));
  for (let t = 0; t < 3 && b.state !== 'dead'; t += 1 / 60) S.mobs.update(1 / 60, S.ctx);
  assert.equal(b.state, 'dead', 'bloater detonated');
  assert.ok(S.mobHits.some((h) => h.o === near), 'nearby mob hit');
  assert.ok(!S.mobHits.some((h) => h.o === far), 'far mob untouched');
  assert.ok(S.hits.some((h) => h.k === 'burst'), 'player hit');
});

test('bloater: killed → bursts after a fuse; wall shields the player', () => {
  const S = setup(walled);
  S.player.z = 6.5;   // just behind the wall, within blast radius
  const b = S.live(S.mobs.spawn('bloater', 0, 3, S.run, S.rng));
  const near = S.live(S.mobs.spawn('ghoul', 1.5, 2, S.run, S.rng));
  S.mobs.kill(b);
  assert.ok(b.dieT > 0.3, 'fuse');
  for (let t = 0; t < 1; t += 1 / 60) S.mobs.update(1 / 60, S.ctx);
  assert.ok(b.burst && !b.active, 'burst then released');
  assert.ok(S.mobHits.some((h) => h.o === near), 'chain damage to mobs');
  assert.equal(S.hits.length, 0, 'cover blocked the blast');
});

function runPriest(world, pz) {
  const S = setup(world, 3);
  S.player.z = pz;
  const hurt = [];
  const hctx = { player: S.player, world, hurt: (d, k) => hurt.push(k), slow() {} };
  const p = S.live(S.mobs.spawn('priest', 0, -6, S.run, S.rng));
  let thrown = false;
  for (let t = 0; t < 6; t += 1 / 60) {
    S.mobs.update(1 / 60, S.ctx); tickHazards(S.hazards, 1 / 60, hctx);
    if (S.hazards.projs.some((q) => q.kind === 'flask')) thrown = true;
    p.x = 0; p.z = -6;   // pin him so the geometry stays fixed
  }
  return { thrown, hurt, S };
}

test('plague priest: lobbed flask splashes a standing player; a wall stops it', () => {
  const a = runPriest(open, 8);
  assert.ok(a.thrown, 'threw a flask');
  assert.ok(a.hurt.some((k) => k === 'ring' || k === 'flask' || k === 'pool'), `hurt in the open (${a.hurt})`);
  const b = runPriest(walled, 8);
  assert.ok(!b.hurt.length, `no damage behind the wall (${b.hurt})`);
});

test('telegraph ring alone never hurts', () => {
  const h = makeHazards(), hurt = [];
  h.rings.push({ x: 0, y: 0, z: 0, r: 3, t: 0.01, max: 1, dmg: 0 });
  tickHazards(h, 0.05, { player: { x: 0, y: 0, z: 0 }, hurt: (d) => hurt.push(d) });
  assert.equal(hurt.length, 0);
});

test('imps spawn in packs of 5–8 that split the card cost', () => {
  const S = setup();
  for (let k = 0; k < 6; k++) {
    S.mobs.reset();
    S.mobs.spawn('imp', 0, 0, S.run, S.rng);
    const imps = S.mobs.list.filter((m) => m.active && m.type === 'imp');
    assert.ok(imps.length >= 5 && imps.length <= 8, `pack size ${imps.length}`);
    const cost = imps.reduce((a, m) => a + m.cost, 0);
    assert.ok(Math.abs(cost - MOBS.imp.cost) < 1e-6, `cost ${cost}`);
  }
});

test('elite-only forms never come from the card deck; ghoul elites can become champions', () => {
  const rng = makeRng(9);
  for (let i = 0; i < 4000; i++) assert.ok(!MOBS[pickCard(rng, 6)].eliteOnly);
  const S = setup();
  let champ = 0;
  for (let i = 0; i < 40; i++) { const m = S.mobs.spawn('ghoul', 0, 0, S.run, S.rng, { elite: 1 }); if (m.type === 'champion') champ++; S.mobs.release(m); }
  assert.ok(champ > 10 && champ < 35, `champions ${champ}`);
  const sb = S.mobs.spawn('shieldbearer', 0, 0, S.run, S.rng, { elite: 1 });
  assert.ok(sb.bastion && sb.variant === 3);
});

test('wraith: phases out and back, dives, no NaN', () => {
  const S = setup();
  S.player.z = 7;
  const w = S.live(S.mobs.spawn('wraith', 0, -4, S.run, S.rng));
  let hid = false, dove = false;
  for (let t = 0; t < 12; t += 1 / 60) {
    S.mobs.update(1 / 60, S.ctx);
    if (w.hidden) hid = true; if (w.diving) dove = true;
    assert.ok(Number.isFinite(w.x + w.y + w.z));
  }
  assert.ok(hid && dove, `hid ${hid} dove ${dove}`);
  assert.ok(S.hits.some((h) => h.k === 'dive'), 'dive connected');
});

test('a dash that ends inside a pack: the crowd slides aside, softly', () => {
  const S = setup(); S.player.z = 0;
  const pack = Array.from({ length: 8 }, (_, i) => S.live(S.mobs.spawn('ghoul', Math.cos(i * 0.785) * 0.5, Math.sin(i * 0.785) * 0.5, S.run, S.rng)));
  for (const m of pack) m.cd = 9;
  S.player.breathT = 0.5;
  let step = 0;
  S.mobs.update(1 / 60, S.ctx);
  for (let t = 0; t < 0.45; t += 1 / 60) {
    const was = pack.map((m) => [m.x, m.z]);
    S.mobs.update(1 / 60, S.ctx);
    pack.forEach((m, i) => { step = Math.max(step, Math.hypot(m.x - was[i][0], m.z - was[i][1])); });
  }
  const near = Math.min(...pack.map((m) => Math.hypot(m.x, m.z)));
  assert.ok(near > 1.5, `nearest ${near.toFixed(2)}`);
  assert.ok(step < 0.4, `no teleport: ${step.toFixed(2)} m per tick`);
});
