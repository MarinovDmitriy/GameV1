import { test } from 'node:test'; import assert from 'node:assert/strict';
import { radialDeadzone, lookCurve, makeDoubleTap, makeChord } from '../../src/input/stick.js';
test('deadzone kills noise, no jump at edge, full at max', () => {
  assert.deepEqual(radialDeadzone(0.1, 0.05, 0.13), [0, 0]);
  const [x] = radialDeadzone(0.14, 0, 0.13); assert.ok(x > 0 && x < 0.02);
  assert.ok(Math.abs(radialDeadzone(1, 0, 0.13)[0] - 1) < 1e-9);
  const [dx, dy] = radialDeadzone(0.7, 0.7, 0.13); assert.ok(Math.abs(dx - dy) < 1e-9); // direction kept
});
test('look curve: slow center, full edge', () => {
  assert.ok(lookCurve(0.5, 0, 2)[0] - 0.25 < 1e-9); assert.equal(lookCurve(1, 0, 2)[0], 1); assert.deepEqual(lookCurve(0, 0, 2), [0, 0]);
});
test('double tap window', () => {
  const d = makeDoubleTap(260);
  assert.equal(d(true, 0), false); assert.equal(d(true, 200), true); assert.equal(d(true, 300), false); assert.equal(d(true, 700), false);
});
test('chord: simultaneous -> chord only; solo -> single after window', () => {
  const c = makeChord(70); let r;
  r = c(true, false, 0); assert.equal(r.chord, false);
  r = c(true, true, 30); assert.equal(r.chord, true);
  r = c(false, false, 200); assert.equal(r.a || r.b, false);
  r = c(false, true, 300); assert.equal(r.b, false);
  r = c(false, true, 380); assert.equal(r.b, true);       // fired once after window
  r = c(false, true, 400); assert.equal(r.b, false);
  r = c(false, false, 450); assert.equal(r.b, false);     // no double fire on release
});
