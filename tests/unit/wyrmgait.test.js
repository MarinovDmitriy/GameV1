import test from 'node:test';
import assert from 'node:assert/strict';
import { footAt, rearing, slams, ripple, holds, headLife, STRIDE, TURN, FALLS } from '../../src/enemies/wyrmGait.js';

test('wyrm gait: a planted claw stands still on the floor, a lifted one swings forward', () => {
  for (const g of [1.25, 0.8, 0.35]) for (const side of [1, -1]) for (let i = 0; i < 27; i++) {
    let last = null, planted = 0;
    for (let w = 0; w < STRIDE * 2; w += 0.05) { const f = footAt(w, i, side, g), x = w + f.z; if (f.down) { planted++; if (last !== null) assert.ok(Math.abs(x - last) < 1e-9); last = x; assert.equal(f.h, 0); } else last = null; assert.ok(Math.abs(f.z) <= 0.72 * g + 1e-9 && f.h >= 0); }
    assert.ok(planted > 5);
  }
});
test('wyrm rearing: the skull is on the floor exactly at every blow, high just before it, and never jumps', () => {
  for (const mv of ['garden', 'thorns', 'crescents']) for (const red of [false, true]) {
    const hits = slams(mv, red); for (const [k, h] of hits.entries()) { assert.ok(rearing(mv, h - 1e-4, red).up < -0.15); assert.ok(rearing(mv, h - 0.18, red).up > 0.65); const r = rearing(mv, h + 0.001, red); assert.equal(r.hit, k); assert.ok(r.age < 0.01); }
    let up = 0, back = 0; for (let t = 0; t < hits[hits.length - 1] + 1; t += 1 / 240) { const r = rearing(mv, t, red); assert.ok(Math.abs(r.up - up) < 0.1 && Math.abs(r.back - back) < 0.1, `${mv} ${t}`); up = r.up; back = r.back; }
    assert.ok(Math.abs(up) < 0.01 && Math.abs(back) < 0.01);
  }
});
test('wyrm: the phase change ends on the floor, the shock runs down the body, death goes from the tail to the skull', () => {
  assert.ok(rearing(null, 0, false, 1.8).up > 0.9); assert.ok(rearing(null, 0, false, TURN - 1e-4).up < -0.15);
  const top = (age) => { let b = 0; for (let s = 0; s < 22; s += 0.1) if (ripple(age, s) > ripple(age, b)) b = s; return b; }; assert.ok(top(0.5) > top(0.2) + 3); assert.equal(ripple(3, 5), 0);
  assert.equal(holds(0), 1); assert.equal(holds(FALLS), 0); assert.ok(holds(0.5) > holds(0.9));
  for (let t = 0; t < 60; t += 0.03) for (const red of [false, true]) { const l = headLife(t, red); assert.ok(l.look >= 0.1 && l.look <= 1 && Math.abs(l.sweep) <= 1 && Math.abs(l.cock) <= 1 && l.chatter >= 0 && l.chatter <= 1); }
});
