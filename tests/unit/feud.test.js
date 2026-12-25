import test from 'node:test'; import assert from 'node:assert/strict';
import { FEUD, feudMul, feudKill, tickFeud, swearFeud, endOath, feudOf, oathOf, marksOf } from '../../src/combat/feud.js';
import { makeRun } from '../../src/progression/run.js'; import { packRun, unpackRun } from '../../src/progression/save.js'; import { WEAPONS } from '../../src/data/weapons.js';
const W = WEAPONS.unburied, run = () => makeRun('requiem', 1), kills = (r, n) => { r.killsByWeapon.unburied = n; };
test('dull at first, sharper every ten kills, and there is an end to it', () => { const r = run(); assert.equal(feudMul(r, W), 1); kills(r, 9); assert.equal(marksOf(r), 0); kills(r, 10); assert.ok(Math.abs(feudMul(r, W) - 1.06) < 1e-9); kills(r, 9999); assert.ok(Math.abs(feudMul(r, W) - 3.4) < 1e-9); assert.ok(W.dmg * W.rate < WEAPONS.nocturne.dmg * WEAPONS.nocturne.rate * 0.55); assert.ok(W.dmg * W.rate * 3.4 > WEAPONS.nocturne.dmg * WEAPONS.nocturne.rate); });
test('the feud grows with kills, holds a while, then bleeds away', () => { const r = run(); r.t = 10; for (let i = 0; i < 50; i++) feudKill(r, W); assert.equal(feudOf(r), 30); r.t = 13; tickFeud(r, 1); assert.equal(feudOf(r), 30); r.t = 15; tickFeud(r, 1); assert.ok(feudOf(r) < 30 && feudOf(r) > 28); for (let i = 0; i < 60; i++) tickFeud(r, 1); assert.equal(feudOf(r), 0); });
test('the Bell swears it against the boss: it stands still, then half is left', () => {
  const r = run(); r.t = 1; for (let i = 0; i < 20; i++) feudKill(r, W); assert.equal(swearFeud(r), 20); assert.ok(feudMul(r, W, true) > feudMul(r, W) * 1.39); r.t = 90; tickFeud(r, 5); assert.equal(feudOf(r), 20);
  const b = unpackRun(JSON.parse(JSON.stringify(packRun(r)))); assert.equal(feudOf(b), 20); assert.ok([0, 20].includes(oathOf(b)));
  endOath(r); assert.equal(oathOf(r), 0); assert.equal(feudOf(r), 10); endOath(r); assert.equal(feudOf(r), 10); const e = run(); assert.equal(swearFeud(e), 0);
});
