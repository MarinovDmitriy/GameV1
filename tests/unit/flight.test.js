import test from 'node:test';
import assert from 'node:assert/strict';
import { makeRun, maxHp, heal } from '../../src/progression/run.js';
import { makeSkills, tickSkills, waveArt, waveCooldown, WAVE_BASE_DMG } from '../../src/combat/skills.js';
import { FLIGHT } from '../../src/combat/ascent.js';
import { verdictEvery } from '../../src/combat/judge.js';
import { makePlayer, updatePlayer } from '../../src/player/controller.js';
import { WEAPONS } from '../../src/data/weapons.js';

const world = { half: 100, near: () => [] }, still = { look: [0, 0], move: [0, 0] };
const body = (i, x, o = {}) => ({ i, x, y: 0, z: 0, height: 1.8, radius: 0.5, active: true, state: 'move', gen: 1, hp: 1e6, ...o });
function rig(bodies = [], gun = 'victoria') {
  const run = makeRun('requiem', 1); run.loadout = { 1: gun, 2: 'katana' }; const player = makePlayer({ x: 0, y: 0, z: 0 }), sk = makeSkills(), hits = new Map(), pushed = [], fx = [];
  const ctx = { run, player, mobs: { near: () => bodies }, damageMob: (m, d) => hits.set(m.i, (hits.get(m.i) ?? 0) + d), shove: (m, dx, dz, s) => pushed.push([m.i, Math.hypot(dx, dz), s]), setWorldScale() {}, fx: { ascend: () => fx.push('up'), refused: () => fx.push('no'), slam: () => fx.push('slam'), wave: () => fx.push('wave') } };
  const step = (n, inp = {}) => { for (let i = 0; i < n; i++) { updatePlayer(player, { ...still, ...inp }, world, 1 / 60, {}, 1); tickSkills(sk, 1 / 60, i ? {} : inp, ctx); } };
  step(2); return { run, player, sk, ctx, hits, pushed, fx, step };
}

test('the flight stands in the place of the wave, costs a quarter and lasts four seconds', () => {
  const f = rig(), hp = maxHp(f.run); f.run.hp = hp; assert.equal(waveArt(f.run), FLIGHT); assert.equal(waveCooldown(f.run), 40);
  f.step(1, { wave: true }); assert.ok(Math.abs(f.run.hp - hp * 0.75) < 1e-6); assert.ok(f.run.aloft > 0); f.step(120); assert.ok(f.player.y > 2 && f.player.y <= FLIGHT.top + 0.5); assert.equal(f.sk.waveCd, 0);
  f.step(125); assert.equal(f.run.aloft, 0); f.step(60); assert.equal(f.player.y, 0); assert.ok(f.sk.waveCd > 38 && f.sk.waveCd <= 40); assert.deepEqual(f.fx, ['up', 'slam']); f.step(1, { wave: true }); assert.equal(f.run.aloft, 0);
});
test('the price grows with the eye, and without the blood for it nothing happens', () => {
  for (const [n, k] of [[0, 0.25], [59, 0.25], [60, 0.35], [99, 0.35], [100, 0.45]]) { const f = rig(); f.run.streak = n; const hp = f.run.hp = maxHp(f.run); f.step(1, { wave: true }); assert.ok(Math.abs(hp - f.run.hp - hp * k) < 1e-6, `${n}`); }
  const f = rig(); f.run.hp = maxHp(f.run) * 0.25; const hp = f.run.hp; f.step(1, { wave: true }); assert.equal(f.run.hp, hp); assert.equal(f.sk.fly, null); assert.deepEqual(f.fx, ['no']);
});
test('nothing heals up there, and VERDICT comes twice as often', () => {
  const f = rig(); f.run.hp = maxHp(f.run); assert.equal(verdictEvery(f.run, WEAPONS.victoria), 8); f.step(1, { wave: true }); const hp = f.run.hp; heal(f.run, 50); heal(f.run, 50, true); assert.equal(f.run.hp, hp); assert.equal(verdictEvery(f.run, WEAPONS.victoria), 4);
  f.step(330); assert.equal(verdictEvery(f.run, WEAPONS.victoria), 8); heal(f.run, 5); assert.ok(f.run.hp > hp);
});
test('the landing: twice the wave and a stun near, a wave and a push further, a boss only takes the harm; half a second untouchable', () => {
  const B = [body(1, 3), body(2, 10), body(3, 3, { boss: true }), body(4, 40)], f = rig(B); f.run.hp = maxHp(f.run); f.step(1, { wave: true }); f.step(238); let safe = 0; for (let i = 0; i < 90; i++) { f.step(1); safe = Math.max(safe, f.player.dash.iframes); }
  const one = f.hits.get(2); assert.ok(one >= WAVE_BASE_DMG * 0.99); assert.ok(Math.abs(f.hits.get(1) / one - 2) < 1e-6); assert.ok(Math.abs(f.hits.get(3) / one - 2) < 1e-6); assert.ok(!f.hits.has(4));
  assert.deepEqual(f.pushed.map((p) => p[0]), [1, 2]); assert.ok(f.pushed[0][1] > f.pushed[1][1]); assert.ok(f.pushed[0][2] > 0.99); assert.equal(f.pushed[1][2], 0); assert.ok(safe <= 0.5 && safe > 0.4);
});
test('the second press lets go sooner, and the blow is weaker; Unholy Frenzy does not take the wait away', () => {
  const a = body(1, 10), f = rig([a]); f.run.hp = maxHp(f.run); f.step(1, { wave: true }); f.step(40); f.step(1, { wave: true }); assert.equal(f.run.aloft, 0); f.step(80); assert.ok(f.hits.get(1) < WAVE_BASE_DMG * 0.6); f.run.noCdT = 5; const cd = f.sk.waveCd; f.step(10); assert.ok(f.sk.waveCd > cd - 1 && f.sk.waveCd > 30);
});
test('other guns keep the wave and its heal', () => { const f = rig([body(1, 3)], 'sayo'); f.run.hp = 10; f.step(1, { wave: true }); assert.deepEqual(f.fx, ['wave']); assert.ok(f.run.hp > 10); });
