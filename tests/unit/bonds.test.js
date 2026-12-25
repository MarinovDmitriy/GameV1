// v0.28: weapon bonds (weapon <-> card family), temper, and the eleven guns of the idle collection.
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { makeRng } from '../../src/core/rng.js';
import { makeMobs } from '../../src/enemies/mobs.js';
import { makeRun, tickRun, maxHp, weaponOf } from '../../src/progression/run.js';
import { makeCombat, tickCombat, damageMob, ignite } from '../../src/combat/combat.js';
import { WEAPONS, TIER_POOL, TRAIT } from '../../src/data/weapons.js';
import { COVENANTS, COV_AT } from '../../src/progression/covenants.js';
import { BONDS, bondOf, forge, temper, temperMul } from '../../src/progression/bonds.js';
import { spin } from '../../src/progression/reliquary.js';
import { packRun, unpackRun } from '../../src/progression/save.js';
import { useRelic, shaveRelic, makeRelicState } from '../../src/progression/relics.js';
import { makeWorld } from '../../src/world/collision.js';

const WORLD = makeWorld([], 60);
const rngK = (k) => { const r = makeRng(5); return { ...r, next: () => k, range: (a, b) => a + (b - a) * k, pick: (a) => a[Math.floor(k * a.length)], int: (a) => a, weighted: r.weighted }; };
const swear = (run, f, n) => COVENANTS[f].cards.slice(0, n).forEach((c) => { run.stacks[c] = 1; });
function scene(id, { at = [[0, -6]], hp = 1e6, bond = 0, next = 0.99 } = {}) {
  const run = makeRun('requiem', 1), mobs = makeMobs(), rng = rngK(next), later = [], ghosts = [], w = WEAPONS[id];
  const list = at.map(([x, z]) => { const m = mobs.spawn('ghoul', x, z, run, makeRng(2), {}); m.state = 'move'; m.maxHp = m.hp = hp; m.y = 0; m.tx = m.x; m.ty = 0; m.tz = m.z; m.tyaw = 0; return m; });
  mobs.remoteTick(0, {}); run.loadout[w.slot] = id; run.slot = w.slot; if (bond) swear(run, BONDS[id].f, COV_AT[bond - 1]);
  const refunds = [], ctx = { run, rng, mobs, world: WORLD, eye: { x: 0, y: 1, z: 0 }, player: { x: 0, y: 0, z: 0, dash: {}, onGround: true }, yaw: 0, pitch: 0, fx: {}, groundY: 0, later: (t, fn) => later.push({ t, fn }), onKill() {}, firePool() {}, spawnGhost: (...a) => ghosts.push(a), dashRefund: (s) => refunds.push(s) };
  const cb = makeCombat(), step = (fire = true, cycle = false) => { tickRun(run, 1 / 60); tickCombat(cb, 1 / 60, { fire, cycle }, ctx); for (let i = later.length - 1; i >= 0; i--) if ((later[i].t -= 1 / 60) <= 0) later.splice(i, 1)[0].fn(); };
  return { run, ctx, cb, list, ghosts, refunds, step, go: (s, fire = true) => { for (let t = 0; t < s; t += 1 / 60) step(fire); }, lost: (i = 0) => list[i].maxHp - list[i].hp };
}
const kill = (s, w = weaponOf(s.run)) => { const m = s.list.find((x) => x.active && x.state !== 'dead'); damageMob(s.ctx, m, 1e12, { weapon: w }); };

test('every weapon has a family and two gifts that really change it', () => {
  const run = makeRun('requiem', 1);
  for (const id in WEAPONS) {
    const B = BONDS[id]; assert.ok(B && COVENANTS[B.f] && B.t.length === 2, id); assert.ok(TRAIT[id], `${id} trait`);
    run.stacks = {}; const a = JSON.stringify(forge(run, id));
    swear(run, B.f, 3); assert.equal(bondOf(run, id).tier, 1); const b = JSON.stringify(forge(run, id));
    swear(run, B.f, 5); const c = JSON.stringify(forge(run, id)); assert.ok(a !== b && b !== c, `${id}: a gift does nothing`);
    const known = (base, give, path) => { for (const k in give) if (give[k] && typeof give[k] === 'object' && base?.[k]) known(base[k], give[k], `${path}.${k}`); };
    known(WEAPONS[id], B.t[0].give, id);
  }
  const per = {}; for (const id in BONDS) per[BONDS[id].f] = (per[BONDS[id].f] ?? 0) + 1;
  for (const f in COVENANTS) assert.ok(per[f] >= 3, `${f}: ${per[f]} weapons`);
  assert.equal(WEAPONS.sayo.knell, 3, 'the table itself is never touched');
});
test('awakened guns hit harder in play, not only on paper', () => {
  for (const id of ['smg', 'rifle', 'censer', 'runecannon', 'carillon', 'sunday', 'widow', 'doomsday', 'stormcrow', 'crossbow', 'martyr']) {
    const at = [[0, -5], [0.3, -6.5], [-0.3, -8], [0.2, -9.5], [0, -11], [0.2, -12.5]], sum = (b) => { const s = scene(id, { at, bond: b, next: 0.3 }); s.go(6); s.go(0.8, false); return s.list.reduce((a, _, i) => a + s.lost(i), 0); };
    const a = sum(0), c = sum(2); assert.ok(c > a * 1.05, `${id}: ${a.toFixed(0)} -> ${c.toFixed(0)}`);
  }
});
test('temper: every second boss, three times at most, small steps, survives a save', () => {
  const run = makeRun('requiem', 1); run.loadout[1] = 'smg'; run.owned[1] = ['smg']; run.bossDmg = { sayo: 10, smg: 500 };
  assert.equal(temper(run), null, 'one boss is not enough'); run.bossDmg = { sayo: 10, smg: 500 };
  assert.equal(temper(run), 'smg'); assert.equal(run.temper.smg, 1); assert.deepEqual(run.bossDmg, {});
  assert.ok(forge(run, 'smg').dmg > forge(makeRun('requiem', 1), 'smg').dmg * 1.1);
  const back = unpackRun(JSON.parse(JSON.stringify(packRun(run)))); assert.equal(forge(back, 'smg').dmg, forge(run, 'smg').dmg);
  assert.equal(temperMul(3, 0), 1); assert.ok(temperMul(1, 3) < 1.5 && temperMul(4, 3) < 1.25); assert.equal(temperMul(1, 9), temperMul(1, 3), 'an old save with more is held to the cap');
  for (let i = 0; i < 20; i++) { back.bossDmg = { smg: 5 }; temper(back); } assert.equal(back.temper.smg, 3);
  const s = scene('smg'); s.list[0].boss = true; s.go(0.5); assert.ok(s.run.bossDmg.smg > 0);
});
test('the reliquary leans toward your families', () => {
  const count = (stacks) => { const rng = makeRng(3); let n = 0; for (let i = 0; i < 1500; i++) if (BONDS[spin(rng, 3, false, { 1: 'sayo', 2: 'katana' }, null, stacks).weapon].f === 'storm') n++; return n; };
  const st = {}; COVENANTS.storm.cards.slice(0, 5).forEach((c) => { st[c] = 1; }); assert.ok(count(st) > count({}) * 1.6, `${count({})} -> ${count(st)}`);
});
test('Midwife: 20 kills hatch an eye, the bitten hurt more', () => {
  const s = scene('midwife', { at: Array.from({ length: 21 }, (_, i) => [i - 10, -8]) }); for (let i = 0; i < 20; i++) kill(s); assert.equal(s.ghosts.length, 1);
  const q = scene('midwife'); q.go(0.3); assert.ok(q.list[0].mark > 0 && q.list[0].markT > q.run.t);
});
test('Black Sunday: the opening comes back after a swap and after a dash', () => {
  const s = scene('sunday'); const per = (n) => { const a = s.lost(); for (let i = 0; i < n; i++) s.step(); return s.lost() - a; };
  s.go(0.1); s.cb.open = 0; const dull = per(30); s.run.dashT = s.run.t; const hot = per(30); assert.ok(hot > dull * 1.5, `${dull} ${hot}`);
});
test('Widowmaker crits on schedule; Locust and Stormcrow send something extra', () => {
  const s = scene('widow'), hits = []; let hp = s.lost(); while (hits.length < 8) { s.step(); if (s.lost() > hp) { hits.push(s.lost() - hp); hp = s.lost(); } }
  assert.ok(hits[3] > hits[2] * 1.7 && hits[7] > hits[6] * 1.7, hits.map(Math.round).join());
  for (const id of ['locust', 'stormcrow']) { const q = scene(id, { at: [[0, -6], [2.5, -6]] }); q.go(2.5); assert.ok(id === 'locust' ? q.lost(0) > 0 : q.lost(1) > 0, id); }
});
test('Butcher and Martyr: blood in, blood out, never immortal', () => {
  const s = scene('butcher', { at: [[0, -3]] }); s.run.hp = maxHp(s.run) * 0.5; const h0 = s.run.hp; s.go(4); const per = (s.run.hp - h0) / maxHp(s.run) / 4; assert.ok(per > 0.002 && per < 0.02, `${per}`);
  const far = scene('butcher', { at: [[0, -14]] }); far.run.hp = 50; far.go(2); assert.equal(far.run.hp, 50);
  const m = scene('martyr'); m.run.hp = 3; m.go(12); assert.ok(m.run.hp >= 1); const k = scene('martyr', { at: [[0, -6], [0, -8]] }); k.run.hp = 50; k.go(0.1); const low = k.run.hp; assert.ok(low < 50); kill(k); const one = k.run.hp; kill(k); assert.ok(one > low); assert.equal(k.run.hp, one, 'one reward per shot');
});
test('Pallbearer: barrier has a ceiling; Gravedigger digs time; Auto-da-Fé feeds on fire; Doomsday scatters', () => {
  const s = scene('pallbearer'); s.go(8); assert.ok(s.run.barrier > maxHp(s.run) * 0.15 && s.run.barrier <= maxHp(s.run) * 0.2 + 1e-6);
  const d = scene('digger', { bond: 2 }); d.run.relicCd = 10; kill(d); assert.ok(Math.abs(d.run.relicCd - 9.75) < 1e-9); assert.deepEqual(d.refunds, [0.2]);
  const a = scene('autodafe'); a.step(); const cold = a.lost(); const b = scene('autodafe'); ignite(b.list[0], 0.0001, { max: 1, t: 99 }); b.step(); assert.ok(b.lost() > cold * 1.4);
  const o = scene('doomsday', { at: [[0, -10], [4, -10]] }); o.run.stage = 4; o.step(); o.go(1.2, false); assert.ok(o.lost(1) > 0 && o.lost(0) > 300, `${o.lost(0)} ${o.lost(1)}`);
});
test('kills shave a relic only down to 30% of its base cooldown', () => {
  const run = makeRun('requiem', 1); run.relic = 'blink'; useRelic(makeRelicState(), { run, player: { x: 0, y: 0, z: 0 }, yaw: 0, world: WORLD, mobs: { near: () => [] }, iframes() {}, later() {} });
  const full = run.relicCd; for (let i = 0; i < 500; i++) shaveRelic(run, 0.5); assert.ok(Math.abs(run.relicCd - full * 0.3) < 1e-6, `${run.relicCd} of ${full}`);
});
test('The Unburied cuts when the steel arrives, not when the order goes out; a long feud lets it reach further', () => {
  const s = scene('unburied', { at: [[0, -5]] }); s.go(0.15); assert.equal(s.lost(), 0); s.go(0.15); assert.ok(s.lost() > 0); const one = s.lost(); s.go(0.2, false); assert.equal(s.lost(), one, 'one order, one cut');
  const far = [[0, -13]], a = scene('unburied', { at: far }), b = scene('unburied', { at: far }); a.go(0.5); assert.equal(a.lost(), 0); b.run.feudN = 100; b.run.feudT = 1e9; b.go(0.5); assert.ok(b.lost() > 0);
  const d = scene('unburied', { at: [[0, -5], [0, -5.5], [1, -5]] }); d.go(3); assert.ok(d.list.every((m) => m.hp < m.maxHp)); const e = scene('unburied', { at: [[0, -5]] }); e.go(0.05); e.run.hp = 0; e.go(0.4, false); assert.equal(e.lost(), 0, 'the dead give no orders');
});
