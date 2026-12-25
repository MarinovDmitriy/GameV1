// First-person hands: the elbow solver, the fitted swing keys, the framing of pairs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { armFit, easeFit, keepFit } from '../../src/combat/armFit.js';
import { SOLVED } from '../../src/combat/melee/solved.js';

const none = Object.fromEntries(['.glb', '.webp', '.png', '.jpg', '.ktx2'].map((k) => [k, 'empty']));
const load = async (src) => { const r = await build({ stdin: { contents: src, resolveDir: process.cwd() }, bundle: true, format: 'esm', platform: 'node', write: false, loader: none, logLevel: 'error' }); return import('data:text/javascript;base64,' + Buffer.from(r.outputFiles[0].contents).toString('base64')); };
const M = await load("export { SHAPES, SPEC, shapesOf, pairX } from './src/combat/melee/anim.js'; export { VM_RANGE, VM_PRESETS, VM_DUAL_PRESETS, vmPlace } from './src/combat/viewmodelLayer.js';");

const hand = (side) => ({ T: [0.25 * side, -0.2, -0.45], F: [0, 0, -1], B: [side, 0, 0], U: [0, 1, 0], S: [0.25 * side, -0.3, 0.12], side, l1: 0.27, l2: 0.27, pole: { x: 0.6 * side, y: -0.8, z: 0 } });
test('a plain fist in front of the shoulder keeps a nearly straight wrist, the same on both sides', () => {
  const r = { ...armFit(hand(1)) }, l = { ...armFit(hand(-1)) };
  assert.ok(-r.z > Math.cos(0.7), `forearm ${r.x} ${r.y} ${r.z}`); assert.ok(Math.abs(r.x + l.x) < 0.06 && Math.abs(r.y - l.y) < 0.06 && Math.abs(r.z - l.z) < 0.06, 'mirrored');
});
test('the forearm never jumps: a new answer far away is walked to', () => {
  const o = hand(1); keepFit(o, { x: 0, y: 0, z: -1, th: 0 }); const r = easeFit(o, { x: 1, y: 0, z: 0, th: 0 }, 0, 1 / 60); assert.ok(Math.acos(-r.z) < 0.2 && r.x > 0 && Math.abs(Math.hypot(r.x, r.y, r.z) - 1) < 1e-6);
});
test('every key of every swing is fitted, and is still the drawn swing', () => {
  for (const [id, sp] of Object.entries(M.SPEC)) {
    if (id === 'unburied') continue;   // not held: melee/flying.js, tests/unit/flying.test.js
    const off = sp.off ?? [0, 0, 0]; assert.ok(SOLVED[id]?.rest && SOLVED[id].charge, `${id}: run tools/swing-solve.mjs`);
    for (const n of M.shapesOf(id)) {
      const keys = M.SHAPES[n]().filter((k) => k.p !== 'REST'), S = SOLVED[id][n]; assert.equal(S?.length, keys.length, `${id} ${n}: run tools/swing-solve.mjs`);
      keys.forEach((k, i) => {
        const p = k.p.map((v, a) => v + off[a]), s = S[i], [x, y, z, w] = s.slice(3); if (sp.dual) p[0] = M.pairX(p[0]);
        assert.ok(Math.hypot(p[0] - s[0], p[1] - s[1], p[2] - s[2]) < 0.17, `${id} ${n} key ${i} moved away from the drawing`);
        const d = [2 * (x * y - w * z), 1 - 2 * (x * x + z * z), 2 * (y * z + w * x)], l = Math.hypot(...k.d); assert.ok((d[0] * k.d[0] + d[1] * k.d[1] + d[2] * k.d[2]) / l > 0.8, `${id} ${n} key ${i} points elsewhere`);
        if (sp.dual) assert.ok(s[0] > 0.05, `${id} ${n} key ${i}: fists of a pair cross`);
      });
    }
  }
});
test('pairs have presets of their own under the same ids, all inside the sliders', () => {
  assert.deepEqual(Object.keys(M.VM_DUAL_PRESETS), Object.keys(M.VM_PRESETS));
  for (const P of [M.VM_PRESETS, M.VM_DUAL_PRESETS]) for (const [id, v] of Object.entries(P)) for (const [k, x] of Object.entries(M.vmPlace(v))) assert.equal(x, v[k], `${id}.${k}`);
  assert.deepEqual(M.vmPlace(undefined), { x: 0, y: 0, z: 0, fov: 0 });
});
