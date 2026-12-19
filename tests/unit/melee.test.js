// Blade style II: dash-strike along the path, plunge AoE, charged heavy, dual-wield alternation, new blades.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeMobs } from '../../src/enemies/mobs.js';
import { makeRun } from '../../src/progression/run.js';
import { makeRng } from '../../src/core/rng.js';
import { makeCombat, tickCombat } from '../../src/combat/combat.js';
import { makeWorld } from '../../src/world/collision.js';
import { WEAPONS, TIER_POOL, MELEE } from '../../src/data/weapons.js';

function setup(wid, mobsAt = []) {
  const run = makeRun('requiem', 3), rng = makeRng(3), mobs = makeMobs(), world = makeWorld([], 200);
  run.loadout[2] = wid; run.slot = 2;
  const list = mobsAt.map(([x, z]) => { const m = mobs.spawn('ghoul', x, z, run, rng); m.state = 'move'; m.y = 0; m.maxHp = m.hp = 1e7; return m; });
  for (const m of list) { m.tx = m.x; m.ty = m.y; m.tz = m.z; m.tyaw = 0; } mobs.remoteTick(0, {});
  const player = { x: 0, y: 0, z: 0, vy: 0, onGround: true, dash: { t: 0, id: 0, iframes: 0 } };
  const events = [];
  const ctx = { run, rng, mobs, world, eye: { x: 0, y: 1.6, z: 0 }, yaw: 0, pitch: 0, player, groundY: 0, onKill() {},
    fx: { melee: (e) => events.push(e), hitstop: (ms) => events.push({ mode: 'hitstop', ms }) } };
  const cb = makeCombat();
  const step = (fire, n = 1, dt = 1 / 60) => { for (let i = 0; i < n; i++) { run.t += dt; ctx.eye.x = player.x; ctx.eye.z = player.z; ctx.eye.y = player.y + 1.6; tickCombat(cb, dt, { fire }, ctx); } };
  return { run, mobs, ctx, cb, player, list, events, step };
}
const hurt = (m) => m.maxHp - m.hp;

test('tap strikes once, mashing chains the 3-strike combo with the finisher on the 3rd', () => {
  const { cb, step, events } = setup('katana', [[0, -2]]);
  for (let i = 0; i < 3; i++) { step(true); step(false, 30); }
  const strikes = events.filter((e) => e.mode === 'strike');
  assert.equal(strikes.length, 3);
  assert.deepEqual(strikes.map((e) => e.combo), [0, 1, 2]);
  assert.equal(strikes[2].fin, true);
  assert.ok(events.some((e) => e.mode === 'hitstop' && e.ms >= 100), 'finisher hitstop is longer');
  assert.equal(cb.charge, 0);
});

test('holding charges a heavy; release when full = 360° spin that hits behind you', () => {
  const { step, events, list } = setup('waveblade', [[0, 2.5]]);   // enemy behind (yaw 0 looks toward -z)
  step(true, 1); assert.equal(hurt(list[0]), 0, 'the opening tap only cuts in front');
  step(true, Math.ceil((MELEE.heavy.tap + MELEE.heavy.t) * 60) + 2);
  step(false);
  const h = events.find((e) => e.mode === 'heavy');
  assert.ok(h, 'heavy released'); assert.equal(h.heavy, 'spin');
  assert.ok(hurt(list[0]) > 0, 'spin hits behind');
});

test('releasing before the charge is full does not fire a heavy', () => {
  const { step, events } = setup('katana', [[0, -2]]);
  step(true, 1); step(true, 20); step(false, 2);
  assert.equal(events.filter((e) => e.mode === 'heavy').length, 0);
});

test('dash-strike hits enemies along the whole dash path', () => {
  const { step, player, list, events } = setup('katana', [[0.6, -3], [-0.5, -7], [0, -40]]);
  // dash from z=0 to z=-10 over 12 steps
  player.dash.id = 1; player.dash.t = 0.2;
  for (let i = 0; i < 12; i++) { player.z -= 10 / 12; step(false); }
  player.dash.t = 0; step(false); step(true);
  const e = events.find((x) => x.mode === 'dash');
  assert.ok(e, 'dash-strike fired');
  assert.ok(hurt(list[0]) > 0 && hurt(list[1]) > 0, 'both enemies the dash passed are cut');
  assert.equal(hurt(list[2]), 0, 'far enemy untouched');
});

test('dash-strike window closes; a later tap is a normal strike', () => {
  const { step, player, events } = setup('katana', []);
  player.dash.id = 1; player.dash.t = 0.2; step(false, 3); player.dash.t = 0; step(false, 40); step(true);
  assert.equal(events.filter((e) => e.mode === 'dash').length, 0);
  assert.equal(events.filter((e) => e.mode === 'strike').length, 1);
});

test('plunge: attacking high in the air slams down, AoE on landing scales with the fall', () => {
  const { step, player, list, events } = setup('maul', [[3, 0], [-2, 2], [12, 0]]);
  player.y = 6; player.onGround = false; player.vy = 0;
  step(true);
  assert.ok(events.some((e) => e.mode === 'plunge')); assert.ok(player.vy <= MELEE.plunge.vy);
  for (let i = 0; i < 30 && !events.some((e) => e.mode === 'plungeLand'); i++) { player.y = Math.max(0, player.y + player.vy / 60); if (player.y === 0) player.onGround = true; step(false); }
  const land = events.find((e) => e.mode === 'plungeLand');
  assert.ok(land, 'landed'); assert.ok(land.r > MELEE.plunge.r, 'fall height widens the AoE');
  assert.ok(hurt(list[0]) > 0 && hurt(list[1]) > 0); assert.equal(hurt(list[2]), 0);
});

test('a hop below the plunge height is a normal strike', () => {
  const { step, player, events } = setup('katana', []);
  player.y = 0.8; player.onGround = false; step(true);
  assert.equal(events.filter((e) => e.mode === 'plunge').length, 0);
});

test('dual-wield blades alternate hands every strike', () => {
  const { step, events } = setup('daggers', [[0, -1.5]]);
  for (let i = 0; i < 4; i++) { step(true); step(false, 12); }
  const hands = events.filter((e) => e.mode === 'strike').map((e) => e.hand);
  assert.equal(hands.length, 4); assert.deepEqual(hands, [1, 0, 1, 0]);
});

test('Twin Fangs finisher flurry adds extra cuts; Gemini X-cut and Nocturne rift land along the line', () => {
  for (const [wid, at] of [['daggers', [0, -1.5]], ['twinkatana', [0, -8]], ['nocturne', [0.5, -13]]]) {
    const { step, list } = setup(wid, [at]);
    for (let i = 0; i < 2; i++) { step(true); step(false, 36); }
    const before = hurt(list[0]); step(true); step(false, 30);
    assert.ok(hurt(list[0]) > before, `${wid} finisher hits`);
  }
});

test('blade leech heals and is capped per swing', () => {
  const { run, step } = setup('nocturne', [[0, -2], [1, -2], [-1, -2], [0, -3]]);
  run.hp = 10; step(true);
  assert.ok(run.hp > 10); assert.ok(run.hp - 10 <= 100 * (MELEE.leechCap + 0.001) + 1e-6 || run.hp - 10 <= run.maxHp * MELEE.leechCap + 1);
});

test('new blades are in the tier pools with sane DPS', () => {
  assert.ok(TIER_POOL[1].includes('daggers') && TIER_POOL[2].includes('twinkatana') && TIER_POOL[4].includes('nocturne'));
  const dps = (id) => WEAPONS[id].dmg * WEAPONS[id].rate;
  assert.ok(dps('daggers') > dps('katana') && dps('daggers') < 180);
  assert.ok(dps('twinkatana') > 150 && dps('twinkatana') < 260);
  assert.ok(dps('nocturne') >= 450 && dps('nocturne') <= 600);
  for (const id of ['daggers', 'twinkatana']) assert.equal(WEAPONS[id].dual, true);
});
