// The drawn side of the horde's wind-ups: curves that must end on the simulation's own moments.
import test from 'node:test';
import assert from 'node:assert/strict';
import { heave, windUp, MANNER, newBody, drive } from '../../src/enemies/bodyLanguage.js';
import { AI } from '../../src/enemies/mobs.js';
import { rear, gulp, spit } from '../../src/enemies/eyeMoves.js';

test('the bloater swells in three heaves, from nothing to full', () => {
  assert.equal(heave(0), 0); assert.ok(heave(1) > 0.9 && heave(1) < 1.15);
  assert.ok(heave(0.3) < heave(0.6) && heave(0.6) < heave(1)); for (let s = 0; s <= 1; s += 0.01) assert.ok(heave(s) >= 0 && heave(s) < 1.25);
});
test('a blow authored for the whole wind-up plays in real time and lands on it', () => {
  for (const [t, imp] of [['warden', 1], ['bloater', 0.95], ['wraith', 0.6]]) { const w = AI[t].windup; assert.ok(imp >= w - 1e-6, t); for (let left = w; left > 0; left -= 0.1) assert.ok(Math.abs(windUp(left, imp, w) - (imp - left)) < 1e-9); }
});
test('the belly stays on the body and nothing sinks through the floor', () => {
  const b = newBody(), o = { left: NaN, wu: 1, mv: 1, vf: 0.7, vs: 0, legs: 0, ph: 0, look: 0, lookP: 0, mad: 0, flash: 0, amp: 1, swell: 0 };
  for (let i = 0; i < 1200; i++) { o.ph += 0.09; o.mv = i % 300 < 200 ? 1 : 0; o.vf = o.mv * 0.7; o.flash = i % 170 === 0 ? 1 : 0; drive(b, MANNER.bloater, o, 1 / 60); assert.ok(b.ch.every(Number.isFinite)); assert.ok(Math.abs(b.ch[16]) < 0.4 && Math.abs(b.ch[17]) < 0.13 && Math.abs(b.ch[19]) < 0.6); assert.ok(b.ch[14] > -0.012, 'dy ' + b.ch[14]); }
});
test('eyes: rear back and hold, three gulps, a kick for every globe', () => {
  assert.equal(rear(0), 0); assert.equal(rear(0.6), 1); assert.equal(rear(1), 1); assert.equal(gulp(0), 0); assert.ok(gulp(1) > 0.9 && gulp(1) < 1.1);
  const g = AI.weeper.gap; assert.ok(spit(0, 3, g) > 0.99 && spit(g * 0.95, 3, g) < 0.2 && spit(2 * g + 1e-6, 3, g) > 0.99 && spit(3 * g + 1e-6, 3, g) < 0.2);
});
