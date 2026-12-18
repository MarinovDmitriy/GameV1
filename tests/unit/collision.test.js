import { test } from 'node:test'; import assert from 'node:assert/strict';
import { makeWorld, groundAt, resolve, pushOut, rayBlocked } from '../../src/world/collision.js';
import { makePlayer, updatePlayer } from '../../src/player/controller.js';
import { PLAYER } from '../../src/data/balance.js';

const world = makeWorld([
  { type: 'cyl', x: 0, z: -10, r: 1.5, top: 26 },
  { type: 'box', minX: 5, maxX: 9, minZ: -2, maxZ: 2, top: 0.5 },   // step
  { type: 'box', minX: 5, maxX: 9, minZ: 6, maxZ: 10, top: 2.0 },   // needs a jump
], 60);
const idle = () => ({ move: [0, 0], look: [0, 0], jump: false, jumpHeld: false, dash: false });
const run = (p, inp, sec) => { for (let i = 0; i < sec * 60; i++) updatePlayer(p, typeof inp === 'function' ? inp(i) : inp, world, 1 / 60); };

test('pushOut cylinder & box', () => {
  assert.equal(pushOut(world.colliders[0], 5, -10, 0.4), null);
  const v = pushOut(world.colliders[0], 1.6, -10, 0.4); assert.ok(v[0] > 0.29 && v[0] < 0.31);
});
test('ground: step is walkable, tall box is not', () => {
  assert.equal(groundAt(world, 7, 0, 0.4, 0), 0.5);
  assert.equal(groundAt(world, 7, 8, 0.4, 0), 0);
  assert.equal(groundAt(world, 7, 8, 0.4, 2.0), 2.0);
});
test('player walks forward and cannot pass through a column', () => {
  const p = makePlayer({ x: 0, y: 0, z: 0 });
  run(p, { ...idle(), move: [0, 1] }, 4);
  assert.ok(p.z > -10 + 1.5 + 0.39 - 0.01 && p.z < -8, `z=${p.z}`);   // stopped by column (yaw 0 => -Z)
  assert.ok(Math.abs(p.x) < 0.5);
});
test('player steps up 0.5 without jumping, but not 2.0', () => {
  const p = makePlayer({ x: 2, y: 0, z: 0 }); p.yaw = -Math.PI / 2; // face +X
  run(p, { ...idle(), move: [0, 1] }, 0.8); assert.equal(p.y, 0.5); assert.ok(p.x > 5 && p.x < 9);
  const q = makePlayer({ x: 7, y: 0, z: 3 }); q.yaw = Math.PI; // face +Z towards tall box
  run(q, { ...idle(), move: [0, 1] }, 1.5); assert.equal(q.y, 0); assert.ok(q.z < 6 - 0.39 + 0.01, `z=${q.z}`);
});
test('jump apex ~ v^2/2g and lands', () => {
  const p = makePlayer({ x: 20, y: 0, z: 20 }); run(p, idle(), 0.2);
  let maxY = 0; run(p, (i) => { maxY = Math.max(maxY, p.y); return { ...idle(), jump: i === 0, jumpHeld: i < 40 }; }, 2);
  const apex = PLAYER.jumpVel ** 2 / (2 * PLAYER.gravity);
  assert.ok(Math.abs(maxY - apex) < 0.15, `apex ${maxY} vs ${apex}`); assert.equal(p.y, 0); assert.ok(p.onGround);
});
test('dash covers ~8 m horizontally even when looking down, uses a charge, recharges in 5 s', () => {
  const p = makePlayer({ x: 20, y: 0, z: 30 }); run(p, idle(), 0.2); p.pitch = -1.4;
  const z0 = p.z; run(p, (i) => ({ ...idle(), dash: i === 0 }), 0.5);
  assert.ok(Math.abs(z0 - p.z - PLAYER.dash.dist) < 1.2, `dash dist ${z0 - p.z}`); assert.equal(p.y, 0);
  assert.equal(p.dash.charges, 0); run(p, idle(), 5.1); assert.equal(p.dash.charges, 1);
});
test('dash charges card: 3 charges chain', () => {
  const p = makePlayer({ x: 30, y: 0, z: 40 });
  for (let i = 0; i < 700; i++) updatePlayer(p, idle(), world, 1 / 60, { dashCharges: 2 });
  assert.equal(p.dash.charges, 3);
  for (let k = 0; k < 3; k++) { for (let i = 0; i < 20; i++) updatePlayer(p, { ...idle(), dash: i === 0 }, world, 1 / 60, { dashCharges: 2 }); }
  assert.equal(p.dash.charges, 0); assert.ok(40 - p.z > 22, `chain ${40 - p.z}`);
});
test('rayBlocked stops at column', () => {
  const d = rayBlocked(world, 0, 1.6, 0, 0, 0, -1, 100); assert.ok(Math.abs(d - 8.5) < 1e-6);
});
