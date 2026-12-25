// The magazine: every gun runs dry and fills again, the hands cannot be cheated, and the cards of the Powder do what they say.
import test from 'node:test'; import assert from 'node:assert/strict';
import { makeRng } from '../../src/core/rng.js'; import { makeRun, magSize, maxHp, weaponOf } from '../../src/progression/run.js'; import { makeMobs } from '../../src/enemies/mobs.js';
import { makeCombat, tickCombat } from '../../src/combat/combat.js'; import { WEAPONS } from '../../src/data/weapons.js'; import { makeWorld } from '../../src/world/collision.js'; import { roundsOf, reloadTime, RELOAD } from '../../src/combat/reload.js';
import { packRun, unpackRun } from '../../src/progression/save.js';
const DT = 1 / 60, W = makeWorld([], 60);
function hand(id, stats = {}) {
  const run = makeRun('requiem', 1), cb = makeCombat(), mobs = makeMobs(), log = []; mobs.remoteTick(0, {}); run.loadout[1] = id; run.slot = 1; Object.assign(run.stats, stats); let shots = 0;
  const ctx = { run, rng: makeRng(1), mobs, world: W, eye: { x: 0, y: 1, z: 0 }, yaw: 0, pitch: 0, groundY: 0, later() {}, onKill() {}, fx: { shot: () => shots++, reload: (w, T) => log.push(['go', T]), reloadDone: (w, hot) => log.push(['done', hot]), reloadStop: () => log.push(['stop']), reloadJam: () => log.push(['jam']), shellIn: () => log.push(['in']) } };
  const tick = (sec, inp = {}) => { const a = shots; for (let t = 0; t < sec - 1e-9; t += DT) { run.t += DT; tickCombat(cb, DT, inp, ctx); inp = { ...inp, reload: false, cycle: false, slot: 0 }; } return shots - a; };
  return { run, cb, ctx, log, tick, w: () => weaponOf(run, 1), n: () => roundsOf(run, weaponOf(run, 1)) };
}
const guns = Object.keys(WEAPONS).filter((k) => WEAPONS[k].slot === 1);
test('every gun has a reload time, runs dry, loads itself and goes on', () => {
  for (const g of guns) { const w = WEAPONS[g]; assert.ok(w.reload > 0 && w.mag > 0, g); if (w.kind === 'rail') continue; const h = hand(g); let t = 0; while (!h.cb.reload && t < 60) { h.tick(DT, { fire: true }); t += DT; } assert.ok(h.cb.reload, `${g} never ran dry`); assert.ok(h.n() < 1, g);
    const T = h.cb.reload.T; assert.equal(h.tick(T - 0.1, {}), 0); h.tick(0.2, {}); assert.equal(h.n(), magSize(h.run, h.w()), g); assert.ok(h.tick(1.5, { fire: true }) >= 1, g); }
});
test('the lance counts too', () => { const h = hand('rail'); for (let i = 0; i < 40 && !h.cb.reload; i++) { h.tick(1.2, { fire: true }); h.tick(0.05, {}); } assert.ok(h.cb.reload); });
test('by hand: only when something is missing; a swap throws it away, the rounds stay as they were', () => {
  const h = hand('smg'); h.tick(DT, { reload: true }); assert.ok(!h.cb.reload); h.tick(0.5, { fire: true }); const n = h.n(); h.tick(DT, { reload: true }); assert.ok(h.cb.reload);
  h.tick(0.3, {}); h.tick(DT, { slot: 2 }); assert.equal(h.run.slot, 2); assert.ok(!h.cb.reload); h.tick(1, {}); h.tick(DT, { slot: 1 }); assert.equal(h.run.slot, 1); assert.equal(h.n(), n); h.tick(DT, { slot: 1 }); assert.equal(h.run.slot, 1);
});
test('shells go in one by one and a shot cuts it short', () => {
  const h = hand('shotgun'); h.run.mag.shotgun = 0; const T = reloadTime(h.run, h.w()); assert.ok(Math.abs(T - 0.42 * WEAPONS.shotgun.mag) < 1e-9); h.tick(0.42 * 2.5, {}); assert.equal(h.n(), 2); assert.equal(h.tick(DT * 2, { fire: true }), 1); assert.equal(h.n(), 1); assert.ok(!h.cb.reload);
});
test('Steady Hands: the mark loads at once, a miss jams, one try a reload', () => {
  const a = hand('smg', { steady: 0.35 }); a.run.mag.smg = 0; a.tick(0.2, {}); a.tick(a.cb.reload.T * 0.48 - a.cb.reload.t, {}); a.tick(DT, { reload: true }); assert.equal(a.n(), magSize(a.run, a.w())); assert.equal(a.run.hotMag, 0.35);
  const b = hand('smg', { steady: 0.35 }); b.run.mag.smg = 0; b.tick(0.3, {}); b.tick(DT, { reload: true }); assert.ok(b.cb.reload.jam > 0); assert.ok(b.log.some((x) => x[0] === 'jam')); b.tick(b.cb.reload.T + RELOAD.jam + 0.1, { reload: true }); assert.equal(b.run.hotMag, 0); assert.equal(b.n(), magSize(b.run, b.w()));
});
test('The Open Vein fires blood, never kills, closes near the end', () => {
  const h = hand('smg', { cursed_vein: 1 }); h.run.mag.smg = 0; const hp = h.run.hp; assert.ok(h.tick(1, { fire: true }) > 3); assert.ok(h.run.hp < hp); h.run.hp = maxHp(h.run) * 0.09; h.tick(0.3, { fire: true }); assert.ok(h.run.hp >= 1 && h.cb.reload);
});
test('hands are never faster than the floor; the magazine is saved with the vigil', () => {
  const h = hand('victoria', { reloadSpeed: 50 }); h.run.mag.victoria = 0; assert.ok(Math.abs(reloadTime(h.run, h.w()) - WEAPONS.victoria.reload * RELOAD.floor) < 1e-9);
  h.run.mag.victoria = 17; const r = unpackRun(JSON.parse(JSON.stringify(packRun(h.run)))); assert.equal(r.mag.victoria, 17);
});
