import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { FORGE, PARTS, tracksOf, at, forger } from '../../src/enemies/forge.js';

test('a pose for both sides is split, and turns are mirrored but directions are not (x counts outward there)', () => {
  const t = tracksOf([[0, { W: [1, 2, 3], U: [1, 2, 3], HL: [4, 5, 6] }], [1, { WR: [7, 8, 9] }]]);
  assert.deepEqual(t.WL, [[0, 1, 2, 3]]); assert.deepEqual(t.WR, [[0, 1, -2, -3], [1, 7, 8, 9]]);
  assert.deepEqual(t.UR, [[0, 1, 2, 3]]); assert.deepEqual(t.HL, [[0, 4, 5, 6]]); assert.equal(t.HR, undefined);
});
test('a track meets its keys, stays between them and does not jump', () => {
  const tr = [[0, 0, 5, 1], [0.4, -20, 5, 1], [0.6, 40, 5, 0], [1.5, 0, 5, 0]], o = [0, 0, 0]; let p = null;
  for (const [t, x] of tr) assert.ok(Math.abs(at(tr, t, o)[0] - x) < 1e-9);
  for (let t = -0.1; t < 1.7; t += 0.01) { at(tr, t, o); assert.ok(o[0] >= -20.001 && o[0] <= 40.001 && Math.abs(o[1] - 5) < 1e-9 && o[2] >= -1e-9 && o[2] <= 1 + 1e-9); if (p !== null) assert.ok(Math.abs(o[0] - p) < 6); p = o[0]; }
});
test('the clips written in code: keys in order, inside the clip, only parts the rig has, the blow after the wind-up', () => {
  for (const rig in FORGE) for (const n in FORGE[rig]) {
    const s = FORGE[rig][n], T = s.keys.map((k) => k[0]);
    assert.equal(T[0], 0, n); assert.ok(T.every((t, i) => !i || t > T[i - 1]) && Math.abs(T.at(-1) - s.dur) < 1e-9, `${rig}.${n}`);
    if (s.imp !== undefined) assert.ok(s.imp > 0.2 && s.imp < s.dur - 0.3, n);
    const tr = tracksOf(s.keys); for (const k in tr) { assert.ok(k === 'mv' || PARTS[rig][k], `${rig}.${n} ${k}`); for (const v of tr[k]) assert.ok(v.length === 4 && v.every(Number.isFinite), n); }
  }
});
test('an arm points where it is told in a turned and scaled model, and undo gives the pose back', () => {
  const root = new THREE.Group(); root.rotation.set(-Math.PI / 2, 0, 0.7); root.scale.setScalar(0.01);
  const bones = {}, add = (n, p, x, y, z) => { const b = bones[n] = new THREE.Bone(); b.name = n; b.position.set(x, y, z); b.rotation.set(0.3, 0.2, -0.4); p.add(b); };
  add('pelvis', root, 0, 0, 90);
  for (const s of ['l', 'r']) { add('upperarm_' + s, bones.pelvis, s === 'l' ? 20 : -20, 0, 50); add('lowerarm_' + s, bones['upperarm_' + s], 0, 0, 30); }
  root.updateMatrixWorld(true);
  const norm = new THREE.Matrix4().makeRotationY(1.1).multiply(new THREE.Matrix4().makeScale(2, 2, 2)), list = Object.values(bones), q0 = list.map((b) => b.quaternion.toArray());
  const f = forger({ keys: [[0, { U: [1, 0, 0.5], mv: [0, 0.25, 0] }], [1, {}]] }, 'witch', list, norm), pos = (n) => new THREE.Vector3().setFromMatrixPosition(bones[n].matrixWorld).applyMatrix4(norm), y0 = pos('pelvis').y;
  f.bend(0.5); root.updateMatrixWorld(true);
  for (const [s, x] of [['l', 1], ['r', -1]]) { const d = pos('lowerarm_' + s).sub(pos('upperarm_' + s)).normalize(); assert.ok(d.distanceTo(new THREE.Vector3(x, 0, 0.5).normalize()) < 1e-5, s); }
  assert.ok(Math.abs(pos('pelvis').y - y0 - 0.25) < 1e-6);
  f.undo(); list.forEach((b, i) => assert.deepEqual(b.quaternion.toArray(), q0[i]));
});
