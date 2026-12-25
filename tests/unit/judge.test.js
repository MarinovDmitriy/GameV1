import test from 'node:test'; import assert from 'node:assert/strict';
import { judge, newMag, judgeMul, landed, streakOf, JUDGE } from '../../src/combat/judge.js';
import { WEAPONS } from '../../src/data/weapons.js'; import { makeRng } from '../../src/core/rng.js';

// share of the time a gun really fires: the rest is spent loading it
const duty = (id) => { const w = WEAPONS[id], t = w.mag / w.rate; return t / (t + w.reload * (w.shells ? w.mag : 1)); };
const V = WEAPONS.victoria, at = (id, a) => duty(id) * WEAPONS[id].dmg * (WEAPONS[id].pellets ?? 1) * WEAPONS[id].rate * a;
// landed DPS on one body for a hand that hits with chance `a`
function vic(a) { const run = {}, r = makeRng(7); let d = 0; const N = 40000; for (let i = 1; i <= N; i++) { if (i % V.mag === 1) newMag(run); const n = streakOf(run), hit = r.next() < a; if (hit) d += V.dmg * judgeMul(n) * (i % V.verdict.every === 0 && n >= JUDGE.verdict ? V.verdict.mul : 1); judge(run, hit ? 1 : -1); } return d / N * V.rate * duty('victoria'); }

test('Victoria: worst in bad hands, best in perfect ones', () => {
  const T = [0.3, 0.5, 0.7, 0.85, 0.95, 1].map((a) => [a, Math.round(vic(a))]); console.log('victoria landed DPS', JSON.stringify(T));
  for (const id in WEAPONS) if (WEAPONS[id].kind !== 'melee' && WEAPONS[id].tier >= 2 && id !== 'victoria') assert.ok(vic(0.5) < at(id, 0.5), id);
  assert.ok(vic(0.7) < at('skullmg', 0.7)); for (const id in WEAPONS) if (WEAPONS[id].kind !== 'melee' && id !== 'victoria') assert.ok(vic(1) > at(id, 1), id);
  assert.ok(vic(1) < 1.55 * at('sayonara', 1)); assert.ok(V.judge); assert.equal(V.mag, 50);
});
test('the streak: +1 a hit up to the cap, a miss halves it, three misses end it', () => {
  const run = {}; assert.equal(judgeMul(0), JUDGE.base); for (let i = 0; i < 50; i++) judge(run, 1); assert.equal(run.streak, JUDGE.full); assert.equal(judgeMul(run.streak), JUDGE.max);
  judge(run, -1); assert.equal(run.streak, 15); judge(run, 0); assert.equal(run.streak, 15); judge(run, -1); judge(run, -1); assert.ok(run.streak < 5);
});
test('a boss has to be hit in the middle, its edge does not count', () => {
  const eye = { x: 0, y: 1.6, z: 0 }, boss = { boss: true, x: 0, z: -10, radius: 2 }, at2 = (dx) => { const l = Math.hypot(dx, 10); return [dx / l, 0, -10 / l]; };
  assert.equal(landed(eye, at2(0.3), boss), 1); assert.equal(landed(eye, at2(1.7), boss), 0); assert.equal(landed(eye, at2(1.7), { x: 0, z: -10, radius: 2 }), 1); assert.equal(landed(eye, at2(0), null), -1);
});
import { plant, slip, tickMarks, makeMarks, farewellMul, DUEL } from '../../src/combat/judge.js';
import { makeCombat, tickCombat } from '../../src/combat/combat.js'; import { makeRun } from '../../src/progression/run.js'; import { makeMobs } from '../../src/enemies/mobs.js'; import { makeWorld } from '../../src/world/collision.js';

// the real trigger against a body that never dies: `miss` of the rounds go past; `stop` = reload after so many shots (0 = empty the drum); `beat` = the second press on time
function sayo(miss, stop, beat, sec = 40) {
  const run = makeRun('requiem', 3), rng = makeRng(9), mobs = makeMobs(), r = makeRng(5); run.loadout[1] = 'sayonara'; run.slot = 1; run.stage = 4; run.stats = {}; let sum = 0;
  const m = mobs.spawnCustom({ x: 0, y: 0, z: -8, radius: 0.6, height: 2, maxHp: 1e9, boss: true, arm: 0 }); m.dummy = (d) => { sum += d; m.hp = m.maxHp; };
  const cb = makeCombat(), ctx = { run, rng, mobs, world: makeWorld([], 60), eye: { x: 0, y: 1.6, z: 0 }, yaw: 0, pitch: -0.1, fx: {}, groundY: 0, later() {}, onKill() {}, firePool() {}, spawnGhost() {}, dashRefund() {} };
  for (let t = 0; t < sec; t += 1 / 60) {
    ctx.yaw = r.next() < miss ? 0.6 : 0; const q = cb.reload, left = run.mag?.sayonara ?? 30, reload = q ? beat && !q.tapped && q.t / q.T > 0.45 : stop && left <= 30 - stop; if (q && reload) q.tapped = true;
    run.t += 1 / 60; tickCombat(cb, 1 / 60, { fire: true, cycle: false, reload }, ctx);
  } return sum / sec;
}
test('SAYONARA: spraying the drum is weak, saying goodbye in time is the best pistol in the game', () => {
  const T = { wild: sayo(0.5, 0), spray: sayo(0, 0), good: sayo(0.1, 20), timed: sayo(0, 21), perfect: sayo(0, 21, true) }; console.log('sayonara', JSON.stringify(Object.fromEntries(Object.entries(T).map(([k, x]) => [k, Math.round(x)]))));
  assert.ok(T.wild < T.good && T.spray < T.good && T.good < T.timed && T.timed < T.perfect); assert.ok(T.perfect > 700 && T.perfect < 1600, JSON.stringify(T));
});
test('petals: they grow, stand, shed, wither, and pass on to the nearest when the body dies', () => {
  const M = makeMarks(), a = { active: true, state: 'chase', x: 0, z: 0, gen: 1 }, b = { ...a, x: 3, gen: 2 }, far = { ...a, x: 30, gen: 3 }, all = [a, b, far];
  assert.equal(plant(M, a, 40), DUEL.max - (40 - DUEL.max - DUEL.ripe) > 0 ? DUEL.max - (40 - DUEL.max - DUEL.ripe) : 0);
  M.map.clear(); assert.equal(plant(M, a, DUEL.max + DUEL.ripe), DUEL.max); slip(M); assert.equal(M.map.get(a).n, DUEL.max - DUEL.miss);
  tickMarks(M, 10, true, all); assert.equal(M.map.get(a).n, 13);   // a running reload holds them
  a.state = 'dead'; tickMarks(M, 0.01, false, all); assert.ok(!M.map.has(a)); assert.equal(M.map.get(b).n, Math.floor(13 * DUEL.pass)); assert.ok(!M.map.has(far)); assert.equal(tickMarks(M, 0.01, false, all), 7);
  for (let i = 0; i < 600; i++) tickMarks(M, 1 / 60, false, all); assert.equal(M.map.size, 0);
  assert.equal(farewellMul(DUEL.max), DUEL.bye); assert.equal(farewellMul(0), 0);
});
