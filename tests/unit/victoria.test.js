import test from 'node:test';
import assert from 'node:assert/strict';
import { ACT, CUT, FLY, ringAt, wingsAt } from '../../src/combat/actTimes.js';
import { SHOW, showOf } from '../../src/combat/vmShow.js';

const within = (f, T) => { for (let t = 0; t <= T; t += 0.01) for (const [k, v] of Object.entries(f(t))) assert.ok(Number.isFinite(v) && v >= -0.001 && v < 6, `${k} at ${t}: ${v}`); };
test('the wings behind the judged: they open, look, close over them and are gone', () => {
  within(wingsAt, ACT.wings); assert.ok(wingsAt(0).here < 0.01); const m = wingsAt(0.7); assert.ok(m.here > 0.98 && m.open > 0.98 && m.shut < 0.02, 'open and looking'); assert.ok(wingsAt(1.35).shut > 0.98, 'closed over them'); assert.ok(wingsAt(ACT.wings).here < 0.01);
});
test('the ring of gloves: up, faster and faster, and all down at once', () => {
  within(ringAt, ACT.ring); assert.ok(ringAt(0).rise < 0.01); assert.ok(ringAt(1.5).rise > 1.3 && ringAt(1.5).lit > 0.98); assert.ok(ringAt(1.5).rate > ringAt(0.3).rate); assert.ok(ringAt(1.98).rise > 1.3 && ringAt(2.18).rise < 0.01, 'they drop within a sixth of a second'); assert.ok(ringAt(ACT.ring).lit < 0.01);
});
test('the act comes before the flight, and both rest longer than they last', () => { assert.ok(ACT.wait < FLY.wait); assert.ok(ACT.rest > ACT.ring && ACT.rest > ACT.wings); assert.ok(CUT <= 0.15, 'a shot cuts the scene at once'); });
test('each Condemned of hers has a scene of 4 to 6 seconds of its own, every other skin the one of the gun', () => {
  for (const id of ['victoria.x', 'victoria.y']) { assert.equal(showOf('victoria', id), id); assert.ok(SHOW[id].T >= 4 && SHOW[id].T <= 6); } assert.equal(showOf('victoria', 'victoria.b'), 'victoria'); assert.equal(showOf('sayonara', 'sayonara.x'), SHOW['sayonara.x'] ? 'sayonara.x' : 'sayonara');
});
