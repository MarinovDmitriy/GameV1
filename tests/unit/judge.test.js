import test from 'node:test'; import assert from 'node:assert/strict';
import { judge, judgeMul, tickJudge, verdictEvery, streakOf, stageOf, bound, hungerLeft, curseOf, CURSE, EYE_AT, JUDGE } from '../../src/combat/judge.js';
import { WEAPONS } from '../../src/data/weapons.js'; import { makeRng } from '../../src/core/rng.js';

const V = WEAPONS.victoria, H = 1 / 60;
const fight = (n = 0) => {
  const run = makeRun('requiem', 3), mobs = makeMobs(), said = []; run.loadout = { 1: 'victoria', 2: 'unburied' }; run.slot = 1; run.stats = {}; run.streak = n; const m = mobs.spawnCustom({ x: 0, y: 0, z: -8, radius: 0.6, height: 2, maxHp: 1e9, arm: 0 }); m.state = 'move';
  const cb = makeCombat(), ctx = { run, rng: makeRng(9), mobs, world: makeWorld([], 60), eye: { x: 0, y: 1.6, z: 0 }, yaw: 0, pitch: -0.06, fx: { starved: () => said.push('starved') }, groundY: 0, later() {}, onKill() {}, firePool() {}, spawnGhost() {}, dashRefund() {} };
  return { run, cb, ctx, m, said, go(sec, inp = {}) { for (let t = 0; t < sec - 1e-9; t += H) { run.t += H; tickCombat(cb, H, { fire: false, cycle: false, reload: false, ...inp }, ctx); } } };
};
test('the Cursed Eye: five stages by kills in a row, each gives more and takes more', () => {
  const run = {}; const ups = []; for (let i = 1; i <= 120; i++) { const r = judge(run); if (r.up) ups.push(i); } assert.deepEqual(ups, EYE_AT); assert.equal(streakOf(run), 100); assert.equal(stageOf(run), 5);
  for (let k = 1; k < 6; k++) assert.ok(CURSE[k].dmg >= CURSE[k - 1].dmg && CURSE[k].hurt >= CURSE[k - 1].hurt && CURSE[k].sip >= CURSE[k - 1].sip);
  assert.ok(Math.abs(judgeMul(run) - 3.2 * JUDGE.base) < 1e-9); assert.equal(verdictEvery(run, V), 4); assert.equal(verdictEvery({}, V), 8);
  const a = fight(0).run, b = fight(100).run; a.hp = b.hp = 1000; assert.ok(Math.abs(hurt(b, 10, makeRng(1)) / hurt(a, 10, makeRng(1)) - 2.3) < 1e-6);
});
test('a miss, a reload and a swap leave the row alone; a pause melts it slowly', () => {
  const f = fight(30); f.ctx.yaw = 2; f.go(3, { fire: true }); f.go(0.1, { reload: true }); f.go(2.6); f.go(H, { cycle: true }); assert.equal(f.run.slot, 2); assert.equal(streakOf(f.run), 30);
  f.go(4); assert.ok(streakOf(f.run) < 30 && streakOf(f.run) > 25, String(streakOf(f.run))); f.ctx.eyeBoss = true; const n = streakOf(f.run); f.go(5); assert.equal(streakOf(f.run), n);
});
test('60: a longer magazine and faster hands', () => { const a = fight(0).run, b = fight(60).run; assert.equal(magSize(a, V), 50); assert.equal(magSize(b, V), 78); b.mag = { victoria: 0 }; assert.ok(Math.abs(reloadTime(b, V) / reloadTime(a, V) - 0.8) < 1e-9); });
test('it drinks: every round that lands and every kill heals', () => { const f = fight(40); f.run.hp = 50; f.go(1, { fire: true }); const got = f.run.hp - 50; assert.ok(got > 1.5 && got < 2.7, String(got)); });
test('80: the gun does not leave the hand, you bleed, and fifteen seconds without a kill are death', () => {
  const f = fight(80); assert.ok(bound(f.run)); f.go(1, { cycle: true }); assert.equal(f.run.slot, 1); f.run.slot = 2; f.go(H); assert.equal(f.run.slot, 1);
  assert.ok(f.run.hp < maxHp(f.run) - 0.4); f.go(12.5); assert.ok(f.run.hp > 0); assert.equal(f.said.length, 0); f.go(2); assert.equal(f.run.hp, 0); assert.deepEqual(f.said, ['starved']); assert.equal(streakOf(f.run), 0);
  const g = fight(100); g.go(14.5); assert.ok(g.run.hp > 0); g.go(1); assert.equal(g.run.hp, 0);
  const h = fight(100); h.go(14); assert.ok(judge(h.run).saved); assert.equal(hungerLeft(h.run), 15);
});
test('the hunger rests: before a boss, while untouchable, and when nobody is left', () => {
  const b = fight(100); b.ctx.eyeBoss = true; b.go(30); assert.ok(b.run.hp > 0); assert.equal(streakOf(b.run), 100); assert.equal(stageOf(b.run), 4); assert.equal(curseOf(b.run), CURSE[4]);
  const r = fight(100); r.ctx.eyeRest = true; const hp = r.run.hp; r.go(30); assert.equal(r.run.hp, hp); assert.equal(streakOf(r.run), 100);
  const e = fight(100); e.m.active = false; e.go(60); assert.ok(e.run.hp > 0); assert.ok(!bound(e.run), 'an empty hall lets it sleep');
});
import { reloadTime } from '../../src/combat/reload.js';
import { plant, tickMarks, makeMarks, farewellMul, DUEL } from '../../src/combat/judge.js';
import { makeCombat, tickCombat } from '../../src/combat/combat.js'; import { makeRun, hurt, magSize, maxHp } from '../../src/progression/run.js'; import { makeMobs } from '../../src/enemies/mobs.js'; import { makeWorld } from '../../src/world/collision.js';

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
  assert.ok(T.wild < T.good && T.good < T.timed && T.spray < T.timed && T.timed < T.perfect); assert.ok(T.perfect > 700 && T.perfect < 1600, JSON.stringify(T));
});
test('petals: they grow, stand, wither, and pass on to the nearest when the body dies', () => {
  const M = makeMarks(), a = { active: true, state: 'chase', x: 0, z: 0, gen: 1 }, b = { ...a, x: 3, gen: 2 }, far = { ...a, x: 30, gen: 3 }, all = [a, b, far];
  assert.equal(plant(M, a, 40), DUEL.max); M.map.clear(); assert.equal(plant(M, a, 13), 13);
  tickMarks(M, 10, true, all); assert.equal(M.map.get(a).n, 13);   // a running reload holds them
  a.state = 'dead'; tickMarks(M, 0.01, false, all); assert.ok(!M.map.has(a)); assert.equal(M.map.get(b).n, Math.floor(13 * DUEL.pass)); assert.ok(!M.map.has(far)); assert.equal(tickMarks(M, 0.01, false, all), 7);
  for (let i = 0; i < 600; i++) tickMarks(M, 1 / 60, false, all); assert.equal(M.map.size, 0);
  assert.equal(farewellMul(DUEL.max), DUEL.bye); assert.equal(farewellMul(0), 0);
});
