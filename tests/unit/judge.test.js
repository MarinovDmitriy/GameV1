import test from 'node:test'; import assert from 'node:assert/strict';
import { judge, judgeMul, landed, streakOf, JUDGE } from '../../src/combat/judge.js';
import { WEAPONS } from '../../src/data/weapons.js'; import { makeRng } from '../../src/core/rng.js';

const V = WEAPONS.victoria, at = (id, a) => WEAPONS[id].dmg * (WEAPONS[id].pellets ?? 1) * WEAPONS[id].rate * a;
// landed DPS on one body for a hand that hits with chance `a`
function vic(a) { const run = {}, r = makeRng(7); let d = 0; const N = 40000; for (let i = 1; i <= N; i++) { const n = streakOf(run), hit = r.next() < a; if (hit) d += V.dmg * judgeMul(n) * (i % V.verdict.every === 0 && n >= JUDGE.verdict ? V.verdict.mul : 1); judge(run, hit ? 1 : -1); } return d / N * V.rate; }

test('Victoria: worst in bad hands, best in perfect ones', () => {
  const T = [0.3, 0.5, 0.7, 0.85, 0.95, 1].map((a) => [a, Math.round(vic(a))]); console.log('victoria landed DPS', JSON.stringify(T));
  for (const id in WEAPONS) if (WEAPONS[id].kind !== 'melee' && WEAPONS[id].tier >= 2 && id !== 'victoria') assert.ok(vic(0.5) < at(id, 0.5), id);
  assert.ok(vic(0.7) < at('skullmg', 0.7)); for (const id in WEAPONS) if (WEAPONS[id].kind !== 'melee' && id !== 'victoria') assert.ok(vic(1) > at(id, 1), id);
  assert.ok(vic(1) < 1.6 * at('sayonara', 1)); assert.ok(V.judge);
});
test('the streak: +1 a hit up to the cap, a miss halves it, three misses end it', () => {
  const run = {}; assert.equal(judgeMul(0), JUDGE.base); for (let i = 0; i < 50; i++) judge(run, 1); assert.equal(run.streak, JUDGE.full); assert.equal(judgeMul(run.streak), JUDGE.max);
  judge(run, -1); assert.equal(run.streak, 15); judge(run, 0); assert.equal(run.streak, 15); judge(run, -1); judge(run, -1); assert.ok(run.streak < 5);
});
test('a boss has to be hit in the middle, its edge does not count', () => {
  const eye = { x: 0, y: 1.6, z: 0 }, boss = { boss: true, x: 0, z: -10, radius: 2 }, at2 = (dx) => { const l = Math.hypot(dx, 10); return [dx / l, 0, -10 / l]; };
  assert.equal(landed(eye, at2(0.3), boss), 1); assert.equal(landed(eye, at2(1.7), boss), 0); assert.equal(landed(eye, at2(1.7), { x: 0, z: -10, radius: 2 }), 1); assert.equal(landed(eye, at2(0), null), -1);
});
