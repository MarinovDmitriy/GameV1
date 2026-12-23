// Flying eyes: the Gazer's charge, the Weeper's volley, walls, arena bounds, blade reach, caps, co-op, affixes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeRng } from '../../src/core/rng.js';
import { makeRun } from '../../src/progression/run.js';
import { makeMobs, rayMob, AI } from '../../src/enemies/mobs.js';
import { makeWorld, pushOut } from '../../src/world/collision.js';
import { makeHazards, tickHazards, shootHazards } from '../../src/enemies/hazards.js';
import { makeDirector, tickDirector, FLYER_CAP } from '../../src/enemies/director.js';
import { makeAffixes, assignAffix, tickAffixes, onEliteDeath } from '../../src/enemies/affixes.js';
import { encodeSnap, decodeSnap } from '../../src/net/snapshot.js';
import { MOBS } from '../../src/data/enemies.js';

const DT = 1 / 60, EYES = ['gazer', 'weeper'];
function setup(boxes = [], half = 60, seed = 1) {
  const run = makeRun('requiem', seed), rng = makeRng(seed), mobs = makeMobs(), hazards = makeHazards(), world = makeWorld(boxes, half);
  const player = { x: 0, y: 0, z: 0, onGround: true }, hits = [], bonks = [];
  const ctx = { player, world, hazards, events: { onHitPlayer: (m, d, k) => hits.push({ m, d, k }), bonk: (...a) => bonks.push(a) }, damageMob() {}, telegraph() {} };
  const add = (t, x, z, y = 2) => { const m = mobs.spawn(t, x, z, run, rng, { scale: 1 }); m.state = 'move'; m.spawnT = 0; m.cd = 0; m.y = y; return m; };
  return { run, rng, mobs, hazards, world, player, ctx, hits, bonks, add, step: () => mobs.update(DT, ctx) };
}
const until = (S, f, max = 1200) => { for (let i = 0; i < max; i++) { S.step(); if (f()) return i * DT; } return -1; };

test('gazer: rears back, then charges through the player and out the other side', () => {
  const S = setup(), m = S.add('gazer', 0, -9);
  assert.ok(until(S, () => m.state === 'windup') >= 0); const t = until(S, () => m.diving);
  assert.ok(t >= 0.6, `warning ${t.toFixed(2)} s`);
  const x0 = m.x, z0 = m.z; until(S, () => !m.diving);
  assert.equal(S.hits.length, 1, 'one hit per charge'); assert.equal(S.hits[0].k, 'ram');
  assert.ok(x0 * m.x + z0 * m.z < 0, 'ends beyond the player'); assert.ok(Math.hypot(m.x, m.z) > 3, 'overshoots');
});

test('gazer: a side step after the lock dodges it', () => {
  const S = setup(), m = S.add('gazer', 0, -9);
  until(S, () => m.state === 'windup' && m.t > AI.gazer.windup - 0.1);
  const L = Math.hypot(m.x, m.z); S.player.x = m.z / L * 2.2; S.player.z = -m.x / L * 2.2;
  until(S, () => m.diving); until(S, () => !m.diving); assert.equal(S.hits.length, 0);
});

test('gazer: a wall stops the charge and stuns it close to the floor', () => {
  const S = setup([{ type: 'box', minX: -12, maxX: 12, minZ: 2, maxZ: 3.5, top: 9 }]), m = S.add('gazer', 0, -7);
  until(S, () => m.state === 'windup'); m.x = 0; m.z = -7; m.vx = m.vz = 0;
  until(S, () => m.diving); until(S, () => !m.diving);
  assert.equal(S.bonks.length, 1); assert.ok(m.stunT > 1); assert.ok(m.z < 2);
  const z = m.z, x = m.x; for (let i = 0; i < 60; i++) S.step();
  assert.equal(m.state, 'recover'); assert.ok(Math.hypot(m.x - x, m.z - z) < 1.5); assert.ok(m.y < 0.9, `hangs low: ${m.y.toFixed(2)}`);
  assert.ok(until(S, () => m.state === 'move') >= 0, 'comes round');
});

test('weeper: three slow globes that a walking player leaves behind, a standing one does not', () => {
  for (const walk of [false, true]) {
    const S = setup(), m = S.add('weeper', 0, -15); let hurt = 0, n = 0; S.hazards.onAdd = (k, o) => { if (o.kind === 'globe') { n++; assert.ok(Math.hypot(o.vx, o.vy, o.vz) < 11); assert.ok(o.r > 0.3); } };
    assert.ok(until(S, () => m.state === 'windup') >= 0); assert.ok(until(S, () => n > 0) >= 1, 'a full second of warning');
    m.cd = 99;
    for (let i = 0; i < 260; i++) { if (walk) { const L = Math.hypot(m.x - S.player.x, m.z - S.player.z); S.player.x += (m.z - S.player.z) / L * 6.5 * DT; S.player.z -= (m.x - S.player.x) / L * 6.5 * DT; } S.step(); tickHazards(S.hazards, DT, { player: S.player, world: S.world, hurt: (d, k, who) => { assert.equal(who, 'Weeper'); hurt++; } }); }
    assert.equal(n, 3); assert.equal(S.hazards.projs.length, 0); assert.ok(walk ? hurt === 0 : hurt >= 1, `walk ${walk}: ${hurt} hits`);
  }
});

test('weeper globes can be shot down', () => {
  const S = setup(), m = S.add('weeper', 0, -15); until(S, () => S.hazards.projs.length > 0); const o = S.hazards.projs[0], L = Math.hypot(o.x, o.y - 1.6, o.z);
  assert.ok(shootHazards(S.hazards, 0, 1.6, 0, o.x / L, (o.y - 1.6) / L, o.z / L, 60, 5, null) > 0); assert.ok(!S.hazards.projs.includes(o)); assert.ok(m.active);
});

test('eyes do not get stuck and do not leave the arena', () => {
  for (let seed = 1; seed <= 6; seed++) {
    const r = makeRng(seed * 77), boxes = [];
    for (let i = 0; i < 46; i++) { const x = r.range(-32, 32), z = r.range(-32, 32); if (Math.hypot(x, z) < 4) continue; boxes.push(r.next() < 0.5 ? { type: 'cyl', x, z, r: r.range(0.6, 1.6), top: r.range(1, 14) } : { type: 'box', minX: x, maxX: x + r.range(1, 7), minZ: z, maxZ: z + r.range(1, 3), top: r.range(1, 14) }); }
    boxes.push({ type: 'box', minX: -36, maxX: 36, minZ: -6, maxZ: -4.6, top: 5, bottom: 4 });   // an arch overhead
    const S = setup(boxes, 36, seed), eyes = [];
    for (let i = 0; i < 6; i++) { let x, z; do { x = r.range(-33, 33); z = r.range(-33, 33); } while (boxes.some((c) => pushOut(c, x, z, 0.9)) || Math.hypot(x, z) < 6); eyes.push(S.add(EYES[i % 2], x, z)); }
    const acted = eyes.map(() => 0), was = eyes.map((m) => m.state);
    for (let i = 0; i < 60 * 40; i++) {
      S.player.x = Math.sin(i * 0.004) * 1.5; S.step(); if (i % 4 === 0) tickHazards(S.hazards, DT * 4, { player: S.player, world: S.world, hurt() {} });
      eyes.forEach((m, k) => {
        assert.ok(Number.isFinite(m.x + m.y + m.z)); assert.ok(Math.abs(m.x) <= 36 && Math.abs(m.z) <= 36, 'inside'); assert.ok(m.y >= 0 && m.y < 9, `height ${m.y.toFixed(1)}`);
        if (m.state === 'windup' && was[k] !== 'windup') acted[k]++; was[k] = m.state;
      });
    }
    acted.forEach((n, k) => assert.ok(n >= 1, `seed ${seed}: ${eyes[k].type} at ${eyes[k].x.toFixed(1)}, ${eyes[k].z.toFixed(1)} never attacked`));
  }
});

test('eyes hover within reach of a blade and are hit where they are drawn', () => {
  for (const t of EYES) for (const py of [0, 2.5]) {
    const S = setup(py ? [{ type: 'box', minX: -5, maxX: 5, minZ: -5, maxZ: 5, top: py }] : []); S.player.y = py; const m = S.add(t, 0, -10, py + 2); m.cd = 99;
    for (let i = 0; i < 400; i++) { S.step(); if (i > 200 && !(m.lift > 0)) assert.ok(Math.abs(m.y + m.height / 2 - (py + 1.6)) <= m.height / 2 + 1.2, `${t} at ${m.y.toFixed(2)}`); }
    const cy = m.y + m.height / 2, r = m.height / 2; const dir = (y) => { const L = Math.hypot(m.x, y - 9, m.z - 30); return [m.x / L, (y - 9) / L, (m.z - 30) / L]; };
    assert.ok(rayMob(0, 9, 30, ...dir(cy), m) > 0, 'centre'); assert.ok(rayMob(0, 9, 30, ...dir(cy + r * 2.6), m) < 0, 'not the air above');
  }
});

test(`the director keeps at most ${FLYER_CAP} eyes in the air, and none before their stage`, () => {
  for (const stage of [0, 5]) {
    const run = makeRun('requiem', 3), rng = makeRng(3), dir = makeDirector(), up = []; run.stage = stage; run.C = 20;
    const ctx = { alive: () => up.length % 100, elitesEnabled: false, world: makeWorld([], 60), player: { x: 0, y: 0, z: 0 }, yaw: 0, half: 60, spawn: (t) => up.push(t), countType: (t) => up.filter((x) => x === t).length, hordeOk: () => false };
    for (let i = 0; i < 4000; i++) { dir.credits = 400; tickDirector(dir, 0.2, run, rng, ctx); }
    const n = up.filter((t) => EYES.includes(t)).length; assert.ok(up.length > 300); assert.equal(n, stage ? FLYER_CAP : 0);
  }
  assert.ok(MOBS.gazer.fromStage < MOBS.weeper.fromStage);
});

test('elite eyes: fire and frost land on the floor, not in the air', () => {
  const S = setup(), af = makeAffixes(), m = S.add('gazer', 0, -9); assignAffix(m, 1, { pick: () => 'ashen' });
  for (let i = 0; i < 90; i++) { S.step(); tickAffixes(af, DT, { player: S.player, mobs: S.mobs, hurtPlayer() {}, run: S.run }); }
  assert.ok(af.fires.length > 0 && af.fires.every((f) => f.y === 0)); m.affix = 'rimebound'; onEliteDeath(af, m); assert.equal(af.bursts[0].y, 0);
});

test('co-op: a mirrored eye flies where the host says; a reused slot forgets it could fly', () => {
  const A = setup(), B = setup(), m = A.add('gazer', 4, -9, 2.5); until(A, () => m.diving);
  const d = decodeSnap(encodeSnap(1, 1, 0, A.mobs.list, null)).mobs[0]; assert.equal(d.state, 'recover'); assert.ok(Math.abs(d.y - m.y) < 0.02);
  const c = B.mobs.setRemote(m.i, { type: m.type, x: m.x, y: m.y, z: m.z, yaw: 0, radius: m.radius, height: m.height, maxHp: 10, state: 'move' }); for (let i = 0; i < 30; i++) B.mobs.remoteTick(DT, B.ctx); assert.ok(c.y > 0.1); assert.equal(c.gy, 0);
  const S = setup(), e = S.add('weeper', 0, -9); e.shots = 3; S.mobs.kill(e); for (let i = 0; i < 30; i++) S.step(); const g = S.mobs.spawn('ghoul', 5, 5, S.run, S.rng, { scale: 1 }); assert.equal(g.i, e.i); assert.equal(g.gy, undefined); assert.equal(g.shots, 0); assert.equal(g.y, 0);
});
