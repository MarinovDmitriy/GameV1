// The co-op partner's body: bones really move, strides are paid for with distance, the cadence follows the speed stat, feet do not slide.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { makePartnerPose, BONES, cadence, STRIDE } from '../../src/net/partnerPose.js';
import { encodePose, decodePose } from '../../src/net/snapshot.js';
import { PLAYER } from '../../src/data/balance.js';

// joints of src/assets/partner.glb, rounded
const J = { hips: [0, .93, 0], spine: [0, 1.08, .01], chest: [0, 1.23, .01], head: [0, 1.48, .01], uarm: [.17, 1.37, .01], farm: [.26, 1.14, .04], hand: [.17, 1.03, -.17], thigh: [.1, .9, 0], shin: [.13, .51, 0], foot: [.15, .15, .04], coatB: [.09, .98, .08], coatB2: [.12, .65, .15], coatF: [.18, .96, -.02], coatF2: [.25, .61, -.02] };
const rest = Object.fromEntries(BONES.map((b) => { const m = b.match(/^(uarm|farm|hand|thigh|shin|foot|coat[BF])([RL])(2?)$/), v = m ? J[m[1] + m[3]] : J[b]; return [b, new Vector3((m?.[2] === 'L' ? -1 : 1) * v[0], v[1], v[2])]; }));
const DT = 1 / 60, base = { dt: DT, dist: 0, lx: 0, lz: 0, pitch: 0, ground: true, dash: false, dead: false, kind: 'gun', act: false, cast: false, firing: false };
const run = (pose, v, sec, o = {}, each) => { for (let t = 0; t < sec; t += DT) { pose.step({ ...base, dist: v * DT, lz: -v, ...o }); each?.(); } };

test('cadence: normal at the base speed, exactly proportional above it, slower below it', () => {
  const b = PLAYER.moveSpeed, c = cadence(b); assert.ok(Math.abs(c - b / STRIDE) < 1e-9);
  assert.ok(Math.abs(cadence(b * 1.5) / c - 1.5) < 1e-9); assert.ok(Math.abs(cadence(b * 2) / c - 2) < 1e-9);
  assert.ok(cadence(b * 0.5) < c && cadence(b * 0.5) > 0.4 * c); assert.ok(cadence(b * 9) <= c * 2.5 + 1e-9);
});
test('steps counted on the body follow movePct 0 / 0.5 / 1', () => {
  const count = (k) => { const p = makePartnerPose(rest); run(p, 7.5 * k, 1); let n = 0, was = p.state.ph; run(p, 7.5 * k, 4, {}, () => { n += (p.state.ph - was + 1) % 1; was = p.state.ph; }); return n; };
  const a = count(1); assert.ok(a >= 9 && a <= 11, a); assert.ok(Math.abs(count(1.5) / a - 1.5) < 0.12); assert.ok(Math.abs(count(2) / a - 2) < 0.12);
});
test('running, strafing and backing move every limb, and nothing turns into NaN', () => {
  for (const o of [{}, { lx: 7.5, lz: 0 }, { lz: 6 }]) {
    const p = makePartnerPose(rest); run(p, 7.5, 0.6, o); const lo = {}, first = {}; for (const b of BONES) { first[b] = p.D[b].clone(); lo[b] = 0; }
    run(p, 7.5, 0.5, o, () => { for (const b of BONES) { assert.ok(Number.isFinite(p.D[b].x + p.D[b].w + p.P[b].y), b); lo[b] = Math.max(lo[b], p.D[b].angleTo(first[b])); } });
    for (const b of ['thighR', 'thighL', 'shinR', 'shinL', 'footR', 'uarmL', 'farmL']) assert.ok(lo[b] > 0.25, `${b} ${lo[b]}`);
  }
});
test('a planted foot stays put on the ground while the body runs over it', () => {
  for (const v of [3, 7.5, 12]) {
    const p = makePartnerPose(rest); run(p, v, 1); let z = 0, prev = null, worst = 0, n = 0;
    run(p, v, 1, {}, () => { z -= v * DT; const f = p.P.footR, w = f.z + z, planted = p.state.ph > 0.03 && p.state.ph < (0.55 - 0.29 * Math.min(1, v / 7.5)) - 0.05; if (planted && prev !== null) { worst = Math.max(worst, Math.abs(w - prev)); n++; } prev = planted ? w : null; });
    assert.ok(n > 5); assert.ok(worst < v * DT * 0.35, `v ${v}: the foot slips ${worst.toFixed(3)} m a frame of ${(v * DT).toFixed(3)}`);
  }
});
test('shots kick, cuts sweep, jumps tuck, the dead fall and the raised get up', () => {
  const p = makePartnerPose(rest); run(p, 0, 1, { firing: true }); const y = p.P.handR.y, h0 = p.palm.R.clone(); p.step({ ...base, act: true, firing: true }); assert.ok(p.palm.R.distanceTo(h0) > 0.03 && p.P.handR.y > y);
  run(p, 0, 1, { kind: 'blade' }); let lo = 9, hi = -9; p.step({ ...base, kind: 'blade', act: true }); run(p, 0, 0.45, { kind: 'blade' }, () => { lo = Math.min(lo, p.palm.R.x); hi = Math.max(hi, p.palm.R.x); }); assert.ok(hi - lo > 0.45, hi - lo);
  run(p, 0, 0.6); const f = p.P.footR.y; run(p, 0, 0.4, { ground: false }); assert.ok(p.P.footR.y > f + 0.15);
  run(p, 0, 1.2, { dead: true }); assert.equal(p.state.dead, 1); run(p, 0, 1.4); assert.equal(p.state.dead, 0);
});
test('pose packet carries the animation, and a packet from an older build still reads', () => {
  const o = { x: 1, y: 2, z: 3, yaw: 1, pitch: 0.5, hpK: 1, alive: true, firing: true, onGround: false, dashing: true, sande: true, weapon: 'katana', act: 258, cast: 3, look: true }, b = encodePose(o), d = decodePose(b);
  assert.deepEqual([d.onGround, d.dashing, d.sande, d.weapon, d.act, d.cast, d.firing, d.look], [false, true, true, 'katana', 2, 3, true, true]);
  assert.equal(decodePose(encodePose({ ...o, look: false })).look, false);
  const old = decodePose(b.slice(0, 23)); assert.deepEqual([old.x, old.alive, old.onGround, old.weapon], [1, true, true, undefined]);
});
