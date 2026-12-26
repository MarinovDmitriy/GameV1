import test from 'node:test'; import assert from 'node:assert/strict';
import { HANG, hangmanAt, hangmanFor } from '../../src/combat/actTimes.js';
const body = (x, z, o = {}) => ({ active: true, state: 'move', x, z, ...o });
test('the headsman comes for the one in sight who carries most, and not for a small goodbye', () => {
  const a = body(0, -8), b = body(3, -9), behind = body(0, 9), near = body(0, -1);
  assert.equal(hangmanFor(new Map([[a, { n: 5 }], [b, { n: 6 }]]), 0, 0, 0, -1), null);
  assert.equal(hangmanFor(new Map([[a, { n: 9 }], [b, { n: 14 }]]), 0, 0, 0, -1), b);
  assert.equal(hangmanFor(new Map([[behind, { n: 15 }], [a, { n: 6 }]]), 0, 0, 0, -1), a);
  assert.equal(hangmanFor(new Map([[behind, { n: 15 }], [near, { n: 15 }]]), 0, 0, 0, -1), null);
  assert.equal(hangmanFor(new Map([[body(1, -9, { boss: true }), { n: 9 }]]), 0, 0, 0, -1)?.boss, true);
});
test('his hand is down when the blade is, and he is gone before the next one', () => {
  assert.equal(hangmanAt(0.7, -1, -1).fall, 0); assert.ok(hangmanAt(0.7, -1, -1).lift > 0.99); assert.ok(hangmanAt(0.8, 0.10, -1).fall > 0.95);
  assert.ok(hangmanAt(3, HANG.all, -1).here < 0.01); assert.ok(hangmanAt(1, -1, 0.36).here < 0.01);
  for (let c = 0; c < HANG.all; c += 0.01) for (const v of Object.values(hangmanAt(1 + c, c, -1))) assert.ok(v > -0.05 && v < 1.45);
});
