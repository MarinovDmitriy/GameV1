import test from 'node:test';
import assert from 'node:assert/strict';
import { stickOf, hitOf, makePresses, layoutOf, PLACE } from '../../src/input/touch.js';
test('the thumb stick: dead in the middle, whole at the rim, up is forward', () => {
  assert.deepEqual(stickOf(3, -3, 50), [0, 0]); const [x, y] = stickOf(0, -50, 50); assert.equal(x, 0); assert.equal(y, 1); const d = stickOf(300, 300, 50); assert.ok(Math.abs(Math.hypot(...d) - 1) < 1e-9 && d[1] < 0);
});
test('a finger between two buttons takes the nearer one, outside all of them none', () => { const L = [['a', 0, 0, 20], ['b', 44, 0, 20]]; assert.equal(hitOf(L, 21, 0), 'a'); assert.equal(hitOf(L, 23, 0), 'b'); assert.equal(hitOf(L, 0, 40), null); });
test('a tap shorter than a step is still seen, once', () => { const P = makePresses(); P.down('jump'); P.up('jump'); assert.ok(P.edge('jump') && P.on('jump')); P.seen(); assert.ok(!P.edge('jump') && !P.on('jump')); P.down('fire'); P.seen(); assert.ok(P.on('fire') && !P.edge('fire')); P.up('fire'); assert.ok(!P.on('fire')); });
test('the arrangement: ours by default, theirs where it makes sense, never broken by what was saved', () => {
  assert.deepEqual(layoutOf(null).p, PLACE); const L = layoutOf({ a: 9, p: { fire: [30, 30, 500], jump: ['x', 1, 2], nope: [1, 2, 3] } }); assert.equal(L.a, 1); assert.deepEqual(L.p.fire, [30, 30, 36]); assert.deepEqual(L.p.jump, PLACE.jump); assert.ok(!L.p.nope); L.p.dash[0] = 0; assert.notEqual(PLACE.dash[0], 0);
});
