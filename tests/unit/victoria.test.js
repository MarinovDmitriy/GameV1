import test from 'node:test';
import assert from 'node:assert/strict';
import { ACT, CUT, FLY, flight, lastKill, ringAt, wingsAt } from '../../src/combat/actTimes.js';
import { JUDGE, judge, judged, tickJudge } from '../../src/combat/judge.js';
import { ENGRAVE, tickEngrave } from '../../src/combat/vmEngrave.js';
import { SHOW, showOf } from '../../src/combat/vmShow.js';

const within = (f, T) => { for (let t = 0; t <= T; t += 0.01) for (const [k, v] of Object.entries(f(t))) assert.ok(Number.isFinite(v) && v >= -0.001 && v < 6, `${k} at ${t}: ${v}`); };
test('the wings behind the judged: they open, look, close over them and are gone', () => {
  within(wingsAt, ACT.wings); assert.ok(wingsAt(0).here < 0.01); const m = wingsAt(0.7); assert.ok(m.here > 0.98 && m.open > 0.98 && m.shut < 0.02, 'open and looking'); assert.ok(wingsAt(1.35).shut > 0.98, 'closed over them'); assert.ok(wingsAt(ACT.wings).here < 0.01);
});
test('the ring of gloves: up, faster and faster, and all down at once', () => {
  within(ringAt, ACT.ring); assert.ok(ringAt(0).rise < 0.01); assert.ok(ringAt(1.5).rise > 1.3 && ringAt(1.5).lit > 0.98); assert.ok(ringAt(1.5).rate > ringAt(0.3).rate); assert.ok(ringAt(1.98).rise > 1.3 && ringAt(2.18).rise < 0.01, 'they drop within a sixth of a second'); assert.ok(ringAt(ACT.ring).lit < 0.01);
});
/** A whole VIOLENCE at 60 steps a second; kills: at which seconds. → [when she was let go, when she was called, when the hands had her], turns */
function violence(kills = []) {
  const run = { streak: JUDGE.full - 0.01 }; assert.ok(judge(run)); let out = false, back = -1, turns = 0, starts = 0, t = 0, home = -1; const T = [], K = [...kills];
  while (t < 14) {
    if (K.length && t >= K[0]) { K.shift(); judge(run, true); } tickJudge(run, 1 / 60); const c = flight(judged.rage, out, back);
    if (c === 'out') { out = true; back = -1; starts++; } else if (c === 'home') { back = 0; home = t; } else if (c === 'turn') { back = -1; turns++; } else if (back >= 0 && (back += 1 / 60) > FLY.home + 0.25) { out = false; back = -1; }
    t += 1 / 60; T.push([t, judged.rage, out, back]);
  } return { T, turns, starts, home, end: T.find((x) => x[1] <= 0)[0] };
}
test('she is loose for as long as VIOLENCE lasts, once, and in the hands when it is over', () => {
  for (const kills of [[], [1, 2, 3], Array.from({ length: 30 }, (_, i) => 0.3 + i * 0.25)]) { const v = violence(kills); assert.equal(v.starts, 1); assert.equal(v.turns, 0); assert.ok(Math.abs(v.end - v.home - FLY.lead) < 0.05, `called ${v.home}, over ${v.end}`); assert.equal(v.T.at(-1)[2], false); }
  assert.ok(violence([]).end < violence([1, 2, 3]).end, 'kills keep her out longer'); assert.equal(flight(0.8, false, -1), null, 'too little left to let go once more'); assert.equal(flight(1.0, true, 0.1), 'turn'); assert.equal(flight(0.45, true, 0.1), null);
  assert.ok(CUT <= 0.15, 'a shot cuts a scene at once'); assert.ok(ACT.wings < JUDGE.rage - 1 && ACT.ring < JUDGE.rage - 1, 'the first act is over before the last kill'); assert.ok(lastKill(0.5) && !lastKill(3) && !lastKill(0));
});
test('the name is wholly awake in VIOLENCE and dims as the time runs out', () => {
  const run = { streak: JUDGE.full }; judge(run); const go = (s) => { for (let i = 0; i < s * 60; i++) { tickJudge(run, 1 / 60); tickEngrave(1 / 60); } return ENGRAVE.victoria.value; };
  const a = go(1.2), b = go(2.6); assert.ok(a > 8.5 && a <= 9, `${a}`); assert.ok(b < a && b > 8, `${b}`); assert.ok(go(4) < 0.2);
});
test('each Condemned of hers has a scene of 4 to 6 seconds of its own, every other skin the one of the gun', () => {
  for (const id of ['victoria.x', 'victoria.y']) { assert.equal(showOf('victoria', id), id); assert.ok(SHOW[id].T >= 4 && SHOW[id].T <= 6); } assert.equal(showOf('victoria', 'victoria.b'), 'victoria'); assert.equal(showOf('sayonara', 'sayonara.x'), SHOW['sayonara.x'] ? 'sayonara.x' : 'sayonara');
});
