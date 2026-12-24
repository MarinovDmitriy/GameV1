import test from 'node:test';
import assert from 'node:assert/strict';
import { bossPose, MOVE_HIT, MOVE_BEAT, MOVE_RELEASE } from '../../src/enemies/bossPose.js';
import { BOSS_CFG, MOVE_NAMES } from '../../src/enemies/bossAI.js';

const clips = { a: { dur: 1.2, imp: 0.5 }, b: { dur: 1.0, imp: 0.4 }, long: { dur: 3, imp: 1.8 } };
test('one swing: the impact frame falls on the hit, whatever the clip length', () => {
  for (const c of ['a', 'long']) { const p = bossPose(c, 'swipe', MOVE_HIT.swipe, false, clips); assert.equal(p.clip, c); assert.ok(Math.abs(p.t - clips[c].imp) < 1e-9); }
});
test('a series gives every hit its own swing', () => {
  for (const mv of Object.keys(MOVE_BEAT)) for (const red of [false, true]) {
    const [beat, n1, n2] = MOVE_BEAT[mv];
    for (let k = 0; k < (red ? n2 : n1); k++) {
      const p = bossPose(['a', 'b'], mv, MOVE_HIT[mv] + k * beat, red, clips), c = k % 2 ? 'b' : 'a';
      assert.equal(p.clip, c, `${mv} hit ${k}`); assert.equal(p.k, k); assert.ok(Math.abs(p.t - clips[c].imp) < 1e-9);
    }
  }
});
test('a channelled move never jumps while it is held and hits on the release', () => {
  const spec = { c: 'long', h: [0.4, 1.2], out: 'a' };
  for (const mv of Object.keys(MOVE_RELEASE)) for (const red of [false, true]) {
    const R = MOVE_RELEASE[mv][red ? 1 : 0]; let last = 0;
    for (let t = 0; t < R; t += 1 / 60) { const p = bossPose(spec, mv, t, red, clips); if (p.clip !== 'long') break; assert.ok(Math.abs(p.t - last) < 0.1, `${mv} at ${t}`); last = p.t; }
    const p = bossPose(spec, mv, R, red, clips); assert.equal(p.clip, 'a'); assert.ok(Math.abs(p.t - 0.5) < 1e-9);
  }
});
test('every move of every boss has a time to hit, a release or plays from its start on purpose', () => {
  const free = new Set(['burrow', 'coil', 'spiral', 'eyeLaser', 'harmony']);
  for (const id in BOSS_CFG) for (const mv of [...BOSS_CFG[id].moves, ...BOSS_CFG[id].rage]) { assert.ok(MOVE_NAMES.includes(mv)); assert.ok(MOVE_HIT[mv] !== undefined || MOVE_RELEASE[mv] || free.has(mv), `${id}.${mv}`); }
});
test('the legs are told only shortly before the clip of a move changes', () => {
  const [beat, n] = MOVE_BEAT.cleave, h = MOVE_HIT.cleave;
  assert.equal(bossPose(['a', 'b'], 'cleave', h - 0.1, false, clips).more, false);
  assert.equal(bossPose(['a', 'b'], 'cleave', h + 0.05, false, clips).more, true);
  assert.equal(bossPose(['a', 'b'], 'cleave', h + (n - 1) * beat + 0.05, false, clips).more, false);
  const spec = { c: 'long', h: [0.4, 1.2], out: 'a' }, R = MOVE_RELEASE.requiem[0];   // the release winds up over the last 1.125 s
  assert.equal(bossPose(spec, 'requiem', R - 2, false, clips).more, false);
  assert.equal(bossPose(spec, 'requiem', R - 1.2, false, clips).more, true);
  assert.equal(bossPose(spec, 'requiem', R - 0.4, false, clips).more, false);
});
test('the wind-up never stands still: pose or clip moves on in every tenth of a second, and the old pose is gone before the blow', () => {
  const quickClip = { k: { dur: 1.2, imp: 0.18 }, m: { dur: 2, imp: 0.9 } };
  for (const c of ['k', 'm']) for (const mv of ['swipe', 'stomp', 'bellDrop', 'leapSlam']) {
    const R = MOVE_HIT[mv]; let f0 = 1, t0 = 0;
    for (let mt = 0.1; mt < R; mt += 0.1) { const p = bossPose(c, mv, mt, false, quickClip), f = p.fade; assert.ok(f <= f0 + 1e-9 && p.t >= t0); assert.ok(f0 - f > 0.004 || p.t - t0 > 0.004, `${mv} ${c} at ${mt}`); f0 = f; t0 = p.t; }
    assert.ok(bossPose(c, mv, R - 0.05, false, quickClip).fade < 0.02);
  }
});
