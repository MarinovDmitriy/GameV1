import test from 'node:test'; import assert from 'node:assert/strict';
import { judge, judgeMul, raging, tickJudge, verdictEvery, streakOf, JUDGE } from '../../src/combat/judge.js';
import { WEAPONS } from '../../src/data/weapons.js'; import { makeRng } from '../../src/core/rng.js';

// share of the time a gun really fires: the rest is spent loading it
const duty = (id) => { const w = WEAPONS[id], t = w.mag / w.rate; return t / (t + w.reload * (w.shells ? w.mag : 1)); };
const V = WEAPONS.victoria, at = (id, a) => duty(id) * WEAPONS[id].dmg * (WEAPONS[id].pellets ?? 1) * WEAPONS[id].rate * a;
// landed DPS on one body that never dies, for a hand that hits with chance `a`: the real clock, reloads included, rounds free in VIOLENCE
function vic(a, kills = 0) {
  const run = {}, r = makeRng(7), dt = 1 / V.rate; let d = 0, mag = V.mag, load = 0, shots = 0, T = 0, hot = 0, longest = 0, cur = 0;
  for (; T < 4000; T += dt) {
    const on = raging(run); if (on) { hot += dt; cur += dt; longest = Math.max(longest, cur); } else cur = 0;
    if (load > 0) load -= dt; else { const hit = r.next() < a, ver = shots++ % verdictEvery(run, V) === 0; if (hit) { d += V.dmg * judgeMul(run) * (ver ? V.verdict.mul : 1); if (judge(run)) mag = V.mag; } if (raging(run)) mag = V.mag; else if (--mag <= 0) { mag = V.mag; load = V.reload; } }
    if (r.next() < kills * dt && judge(run, true)) mag = V.mag; tickJudge(run, dt);
  } return { dps: d / T, hot: hot / T, longest };
}
test('Victoria: strong in every hand, better in a good one, never at her peak for long', () => {
  const T = [0.3, 0.5, 0.7, 0.85, 1].map((a) => [a, Math.round(vic(a).dps), +vic(a).hot.toFixed(2)]); console.log('victoria landed DPS, share of VIOLENCE', JSON.stringify(T), 'in a horde', JSON.stringify(vic(0.5, 3)));
  for (const a of [0.3, 0.5, 0.7, 1]) for (const id in WEAPONS) if (WEAPONS[id].kind !== 'melee' && id !== 'victoria') assert.ok(vic(a).dps > at(id, a), `${id} ${a}`);   // the fifth tier is the fifth tier
  assert.ok(vic(1).dps < 1.95 * at('organ', 1)); assert.ok(vic(0.9).dps > vic(0.4).dps * 1.6);
  const horde = vic(0.6, 6); assert.ok(horde.longest <= JUDGE.most + 0.2, String(horde.longest)); assert.ok(horde.hot < 0.75);
});
test('she is only ever fed: hits and kills fill her, VIOLENCE empties her, kills prolong it up to a limit', () => {
  const run = {}; assert.equal(judgeMul(run), JUDGE.base); let n = 0; while (!judge(run)) n++; assert.equal(n + 1, JUDGE.full / JUDGE.hit); assert.ok(raging(run)); assert.equal(judgeMul(run), JUDGE.max); assert.equal(verdictEvery(run, V), 4);
  for (let i = 0; i < 100; i++) judge(run, true); assert.ok(Math.abs(run.rage - JUDGE.most) < 1e-6);
  for (let i = 0; i < 60 * 10; i++) tickJudge(run, 1 / 60); assert.ok(!raging(run)); assert.equal(streakOf(run), 0); assert.equal(verdictEvery(run, V), 8);
});
test('VIOLENCE in the real fight: no rounds spent, less harm, a miss and a reload take nothing', () => {
  const run = makeRun('requiem', 3), mobs = makeMobs(); run.loadout[1] = 'victoria'; run.slot = 1; run.stats = {}; const m = mobs.spawnCustom({ x: 0, y: 0, z: -8, radius: 0.6, height: 2, maxHp: 1e9, boss: true, arm: 0 }); m.dummy = () => { m.hp = m.maxHp; }; let began = 0;
  const cb = makeCombat(), ctx = { run, rng: makeRng(9), mobs, world: makeWorld([], 60), eye: { x: 0, y: 1.6, z: 0 }, yaw: 0, pitch: -0.06, fx: { violence: () => began++ }, groundY: 0, later() {}, onKill() {}, firePool() {}, spawnGhost() {}, dashRefund() {} };
  const go = (sec, fire = true, reload = false) => { for (let t = 0; t < sec; t += 1 / 60) { run.t += 1 / 60; tickCombat(cb, 1 / 60, { fire, cycle: false, reload }, ctx); } };
  go(2); const n = streakOf(run); assert.ok(n > 5); go(0.02, false, true); ctx.yaw = 1; go(3); assert.equal(streakOf(run), n); ctx.yaw = 0; const soft = hurt(run, 10, makeRng(1)); for (let i = 0; i < 900 && !began; i++) go(1 / 60); assert.equal(began, 1);
  go(1); assert.ok(raging(run)); assert.ok(run.mag.victoria >= 49, String(run.mag.victoria)); run.hp = 100; assert.ok(Math.abs(hurt(run, 10, makeRng(1)) - soft * (1 - JUDGE.guard)) < 1e-6);
});
import { plant, slip, tickMarks, makeMarks, farewellMul, DUEL } from '../../src/combat/judge.js';
import { makeCombat, tickCombat } from '../../src/combat/combat.js'; import { makeRun, hurt } from '../../src/progression/run.js'; import { makeMobs } from '../../src/enemies/mobs.js'; import { makeWorld } from '../../src/world/collision.js';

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
