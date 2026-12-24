import { test } from 'node:test';
import assert from 'node:assert/strict';
import { encodeSnap, decodeSnap, encodePose, decodePose } from '../../src/net/snapshot.js';
import { makeCode, normCode, peerOptions } from '../../src/net/net.js';
import { makeMobs } from '../../src/enemies/mobs.js';
import { makeHazards, addProj, addSweep, mirrorHazard, tickHazards } from '../../src/enemies/hazards.js';
import { makeRun } from '../../src/progression/run.js';
import { makeRng } from '../../src/core/rng.js';
import { makeCombat, damageMob } from '../../src/combat/combat.js';

test('snapshot round-trip: positions, state, hp, aim, boss section', () => {
  const mobs = makeMobs(), run = makeRun('requiem', 7), rng = makeRng(7);
  const a = mobs.spawn('ghoul', 12.345, -40.5, run, rng); a.y = 1.25; a.state = 'windup'; a.hp = a.maxHp * 0.25; a.yaw = 1.0;
  const b = mobs.spawn('acolyte', -3, 5, run, rng); b.state = 'windup'; b.aimX = 1.5; b.aimY = 2; b.aimZ = -7.25; b.hidden = true;
  const buf = encodeSnap(123.5, 3, 1, mobs.list, { phase: 2, move: 4, mt: 1.23, intro: 0, cx: 4, cz: -5, glaiveOut: true });
  const s = decodeSnap(buf);
  assert.equal(s.stage, 3); assert.ok(Math.abs(s.t - 123.5) < 1e-3); assert.equal(s.dark, 1);
  assert.deepEqual({ ...s.boss, mt: Math.round(s.boss.mt * 100) }, { phase: 2, move: 4, mt: 123, intro: 0, cx: 4, cz: -5, glaiveOut: true });
  assert.equal(s.mobs.length, 2);
  const A = s.mobs.find((m) => m.i === a.i), B = s.mobs.find((m) => m.i === b.i);
  assert.ok(Math.abs(A.x - 12.345) < 0.01 && Math.abs(A.z + 40.5) < 0.01 && Math.abs(A.y - 1.25) < 0.01);
  assert.equal(A.state, 'windup'); assert.ok(Math.abs(A.hpK - 0.25) < 1e-3); assert.ok(Math.abs(A.yaw - 1.0) < 0.03);
  assert.equal(B.hidden, true); assert.equal(B.aimZ, -7.25);
  assert.ok(buf.byteLength < 60, `compact: ${buf.byteLength} B`);
});

test('pose round-trip', () => {
  const p = decodePose(encodePose({ x: 1.5, y: 2, z: -3, yaw: 0.7, pitch: -0.2, hpK: 0.5, alive: false, firing: true }));
  assert.equal(p.x, 1.5); assert.equal(p.alive, false); assert.equal(p.firing, true); assert.ok(Math.abs(p.hpK - 0.5) < 0.01);
});

test('lobby codes: 5 chars, no ambiguous letters, normalised input', () => {
  for (let i = 0; i < 200; i++) assert.match(makeCode(), /^[A-HJ-NP-Z2-9]{5}$/);
  assert.equal(normCode(' ab-c d9xx '), 'ABCD9');
  const o = peerOptions('?peer=localhost:9123', { urls: 'turn:x:443', username: 'u', credential: 'c' });
  assert.equal(o.host, 'localhost'); assert.equal(o.port, 9123); assert.equal(o.config.iceServers.length, 3); assert.equal(o.config.iceServers[2].urls, 'turn:x:443');
});

test('client damage goes to the host, not into a local kill', () => {
  const mobs = makeMobs(), run = makeRun('requiem', 1), rng = makeRng(1), sent = [];
  const m = mobs.spawn('ghoul', 0, 0, run, rng); m.state = 'move';
  let kills = 0;
  const ctx = { run, rng, mobs, remoteHit: (mm, d) => sent.push([mm.i, d]), onKill: () => kills++ };
  damageMob(ctx, m, m.maxHp * 5, {});
  assert.equal(kills, 0); assert.notEqual(m.state, 'dead'); assert.equal(sent.length, 1); assert.ok(sent[0][1] >= m.maxHp * 5);
});

test('mirrored hazards: sweep origin and boomerang home rebuilt from tags; homing picks the nearest player', () => {
  const host = makeHazards(), cli = makeHazards(), boss = { x: 10, y: 0, z: 0, height: 4, yaw: 0 };
  const wire = [];
  host.onAdd = (kind, o) => wire.push([kind, JSON.parse(JSON.stringify(Object.fromEntries(Object.entries(o).filter(([, v]) => typeof v !== 'function'))))]);
  addSweep(host, { yaw0: 0, yaw1: 1, len: 20, dur: 1, dmg: 5, org: 'eye', getOrigin: () => boss });
  addProj(host, { kind: 'glaive', x: 10, y: 1.3, z: 0, boom: { ox: 10, oz: 0, tx: 30, tz: 0 }, home: 'boss', getHome: () => boss, pierce: true, dmg: 1 });
  addProj(host, { kind: 'orb', x: 0, y: 1, z: 0, vx: 0, vy: 0, vz: 5, homing: 3, dmg: 1 });
  for (const [k, o] of wire) mirrorHazard(cli, k, o, (tag) => (tag === 'eye' || tag === 'boss' ? boss : null));
  assert.equal(cli.sweeps[0].getOrigin(), boss); assert.equal(cli.projs[0].getHome(), boss);
  assert.equal(cli.projs[0].id, host.projs[0].id);
  const far = { x: 0, y: 0, z: 500, onGround: true }, near = { x: 8, y: 0, z: 0 };
  tickHazards(cli, 0.2, { player: far, targets: [far, near], world: { colliders: [] }, hurt: () => {} });
  assert.ok(cli.projs.find((p) => p.kind === 'orb').vx > 0, 'homes toward the nearer target');
});

test('acolyte beam: cover blocks it even when hugging the wall', async () => {
  const { makeMobs } = await import('../../src/enemies/mobs.js');
  const { makeRun } = await import('../../src/progression/run.js');
  const { makeRng } = await import('../../src/core/rng.js');
  const world = { half: 60, colliders: [{ type: 'box', minX: -3, maxX: 3, minZ: -0.5, maxZ: 0.5, top: 6 }], near: () => [] };
  for (const [pz, expect] of [[1.0, false], [-6, true]]) {
    const mobs = makeMobs(), run = makeRun('requiem', 3), rng = makeRng(3);
    const m = mobs.spawn('acolyte', 0, -15, run, rng); m.state = 'windup'; m.t = 1.145; m.aimX = 0; m.aimY = 1.1; m.aimZ = pz; m.cd = 0;
    const P = { x: 0, y: 0, z: pz, onGround: true }; let hit = false;
    mobs.update(0.016, { player: P, world, events: { onHitPlayer: () => { hit = true; }, beam: () => {} }, damageMob: () => {}, telegraph: () => {} });
    assert.equal(hit, expect, `player at z=${pz}`);
  }
});

test('boss beam lanes and projectiles are stopped by cover', async () => {
  const { makeHazards, addLine, addProj, tickHazards } = await import('../../src/enemies/hazards.js');
  const world = { half: 60, colliders: [{ type: 'box', minX: -3, maxX: 3, minZ: -0.5, maxZ: 0.5, top: 6 }] };
  let hits = 0; const ctx = (P) => ({ player: P, world, hurt: () => hits++ });
  const h = makeHazards();
  addLine(h, 0, 1, -15, 0, 1, 15, 0.8, 0.01, 10);
  tickHazards(h, 0.05, ctx({ x: 0, y: 0, z: 1.2 }));
  assert.equal(hits, 0, 'lane blocked by the wall');
  addLine(h, 0, 1, -15, 0, 1, 15, 0.8, 0.01, 10);
  tickHazards(h, 0.05, ctx({ x: 0, y: 0, z: -6 }));
  assert.equal(hits, 1, 'lane hits in the open');
  addProj(h, { kind: 'orb', x: 0, y: 1, z: -3, vx: 0, vy: 0, vz: 20, dmg: 5 });
  for (let i = 0; i < 30; i++) tickHazards(h, 0.016, ctx({ x: 0, y: 0, z: 3 }));
  assert.equal(h.projs.length, 0); assert.equal(hits, 1, 'orb broke on the wall');
});

test('acolytes: no more than 3 charge a beam at once', async () => {
  const { makeMobs } = await import('../../src/enemies/mobs.js');
  const { makeRun } = await import('../../src/progression/run.js');
  const { makeRng } = await import('../../src/core/rng.js');
  const world = { half: 60, colliders: [], near: () => [] };
  const mobs = makeMobs(), run = makeRun('damnation', 5), rng = makeRng(5);
  for (let i = 0; i < 10; i++) { const m = mobs.spawn('acolyte', Math.cos(i) * 18, Math.sin(i) * 18, run, rng); m.state = 'move'; m.cd = 0; }
  const P = { x: 0, y: 0, z: 0, onGround: true }; let peak = 0;
  for (let k = 0; k < 120; k++) {
    mobs.update(1 / 60, { player: P, world, events: { onHitPlayer: () => {}, beam: () => {} }, damageMob: () => {}, telegraph: () => {} });
    peak = Math.max(peak, mobs.list.filter((m) => m.active && m.type === 'acolyte' && m.state === 'windup').length);
  }
  assert.ok(peak >= 1 && peak <= 3, `peak shooters ${peak}`);
});
