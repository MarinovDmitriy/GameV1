import test from 'node:test';
import assert from 'node:assert/strict';
import { ACT, CUT, FLY, flight, lastKill, ringAt, wingsAt } from '../../src/combat/actTimes.js';
import { judge, judged, tickJudge } from '../../src/combat/judge.js';
import { ENGRAVE, tickEngrave } from '../../src/combat/vmEngrave.js';
import { SHOW, showOf } from '../../src/combat/vmShow.js';

const within = (f, T) => { for (let t = 0; t <= T; t += 0.01) for (const [k, v] of Object.entries(f(t))) assert.ok(Number.isFinite(v) && v >= -0.001 && v < 6, `${k} at ${t}: ${v}`); };
test('the wings behind the judged: they open, look, close over them and are gone', () => {
  within(wingsAt, ACT.wings); assert.ok(wingsAt(0).here < 0.01); const m = wingsAt(0.7); assert.ok(m.here > 0.98 && m.open > 0.98 && m.shut < 0.02, 'open and looking'); assert.ok(wingsAt(1.35).shut > 0.98, 'closed over them'); assert.ok(wingsAt(ACT.wings).here < 0.01);
});
test('the ring of gloves: up, faster and faster, and all down at once', () => {
  within(ringAt, ACT.ring); assert.ok(ringAt(0).rise < 0.01); assert.ok(ringAt(1.5).rise > 1.3 && ringAt(1.5).lit > 0.98); assert.ok(ringAt(1.5).rate > ringAt(0.3).rate); assert.ok(ringAt(1.98).rise > 1.3 && ringAt(2.18).rise < 0.01, 'they drop within a sixth of a second'); assert.ok(ringAt(ACT.ring).lit < 0.01);
});
test('she is loose for as long as the eye holds the hand, once, and lands when it lets go', () => {
  const run = { streak: 79 }; judge(run); let out = false, back = -1, starts = 0, home = 0; for (let t = 0; t < 14; t += 1 / 60) { if (t > 8 && t < 8.02) run.streak = 70; tickJudge(run, 1 / 60); const c = flight(judged.rage, out, back); if (c === 'out') { out = true; starts++; } else if (c === 'home') { back = 0; home = t; } else if (back >= 0 && (back += 1 / 60) > FLY.home + 0.25) { out = false; back = -1; } }
  assert.equal(starts, 1); assert.ok(home > 8 && home < 8.1, String(home)); assert.equal(out, false); assert.ok(CUT <= 0.15); assert.ok(lastKill(0.5) && !lastKill(3) && !lastKill(0));
});
test('the name wakes with the row and is wholly awake while the eye holds', () => {
  const at = (n) => { const run = { streak: n }; for (let i = 0; i < 180; i++) { tickJudge(run, 1 / 60, { rest: true }); tickEngrave(1 / 60); } return ENGRAVE.victoria.value; }; const a = at(20), b = at(60), c = at(100); assert.ok(a < b && b < c && c > 8, `${a} ${b} ${c}`);
});
test('each Condemned of hers has a scene of 4 to 6 seconds of its own, every other skin the one of the gun', () => {
  for (const id of ['victoria.x', 'victoria.y']) { assert.equal(showOf('victoria', id), id); assert.ok(SHOW[id].T >= 4 && SHOW[id].T <= 6); } assert.equal(showOf('victoria', 'victoria.b'), 'victoria'); assert.equal(showOf('sayonara', 'sayonara.x'), SHOW['sayonara.x'] ? 'sayonara.x' : 'sayonara');
});
