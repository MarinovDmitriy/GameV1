import test from 'node:test';
import assert from 'node:assert/strict';
import { makeInterp } from '../../src/core/interp.js';
test('interp: halfway between steps while drawing, untouched afterwards', () => {
  const I = makeInterp(), m = { x: 0, y: 0, z: 0, yaw: 3.1 }; I.mark(m); Object.assign(m, { x: 0.1, z: -0.2, yaw: -3.1 });
  I.begin(m, 0.5); assert.ok(Math.abs(m.x - 0.05) < 1e-9 && Math.abs(m.z + 0.1) < 1e-9); assert.ok(Math.abs(Math.abs(m.yaw) - Math.PI) < 1e-6, 'turns the short way');
  I.end(); assert.deepEqual(m, { x: 0.1, y: 0, z: -0.2, yaw: -3.1 });
});
test('interp: teleports and fresh bodies are not smeared; no yaw stays no yaw', () => {
  const I = makeInterp(), m = { x: 0, y: 0, z: 0 }; I.begin(m, 0.5); I.end(); I.mark(m); m.x = 9; I.begin(m, 0.5); assert.equal(m.x, 9); I.end(); assert.deepEqual(m, { x: 9, y: 0, z: 0 });
});
