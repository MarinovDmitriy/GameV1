// 0.18: signature moves, the pack on the last map, rites, errands, bargains.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeRng } from '../../src/core/rng.js';
import { makeRun, maxHp, moveBonus, hitDamage, passives, heal } from '../../src/progression/run.js';
import { makeMobs } from '../../src/enemies/mobs.js';
import { makeWorld } from '../../src/world/collision.js';
import { makeHazards, tickHazards, addRing, addShock, addCone, addNova, addPool, inGap } from '../../src/enemies/hazards.js';
import { spawnBoss, tickBoss, BOSS_CFG, MOVE_NAMES } from '../../src/enemies/bossAI.js';
import { BOSSES } from '../../src/data/bosses.js';
import { BELL } from '../../src/data/balance.js';
import { makeBell, ringBell, tickBell, bossesOf, bellArmour } from '../../src/world/bell.js';
import { PACTS, offerPacts, strikePact } from '../../src/progression/pacts.js';
import { QUESTS, takeQuest, tickQuest, questHurt, questKill, questLine } from '../../src/progression/quests.js';
import { RITES, LAWS, startRite, tickRite } from '../../src/world/rites.js';
import { omenK } from '../../src/progression/omens.js';
import { packRun, unpackRun } from '../../src/progression/save.js';
import { WEAPONS } from '../../src/data/weapons.js';

const world = makeWorld([], 80);
const hctx = (P, out, more = {}) => ({ player: { y: 0, onGround: true, ...P }, world, fx: null, hurt: (d, k) => out.push(k), ...more });
const fire = (h, P, more) => { const out = []; for (let i = 0; i < 40; i++) tickHazards(h, 0.05, hctx(P, out, more)); return out; };

test('new hazards: safe middles, cleaves, sanctuaries, doors, pulls', () => {
  const at = (add, P) => { const h = makeHazards(); add(h); return fire(h, P).length; };
  const donut = (h) => addRing(h, 0, 0, 0, 10, 0.2, 5, { inner: 4 });
  assert.equal(at(donut, { x: 2, z: 0 }), 0); assert.equal(at(donut, { x: 7, z: 0 }), 1);
  const cone = (h) => addCone(h, 0, 0, 0, 0, 0.6, 10, 0.2, 5);
  assert.equal(at(cone, { x: 0, z: 6 }), 1); assert.equal(at(cone, { x: 0, z: -6 }), 0);
  const nova = (h) => addNova(h, 0, 0, 0, 50, [[8, 0, 3]], 0.2, 5);
  assert.equal(at(nova, { x: 8, z: 1 }), 0); assert.equal(at(nova, { x: 0, z: 0 }), 1);
  const wall = (h) => addShock(h, 0, 0, 0, 20, 12, 5, { gaps: 4, gapYaw: 0, gapHalf: 0.3 });
  assert.equal(at(wall, { x: 0, z: 9 }), 0, 'through the door'); assert.equal(at(wall, { x: 6, z: 6, y: 1.5 }), 1, 'too tall to jump');
  assert.ok(inGap({ gaps: 4, gapYaw: 0, gapHalf: 0.3 }, Math.PI / 2 + 0.1));
  const h = makeHazards(); let px = 0; addPool(h, 10, 0, 0, 20, 1, 0, { pull: 5 }); fire(h, { x: 0, z: 0 }, { pull: (dx) => { px += dx; } }); assert.ok(px > 4 && px < 6);
  const k = makeHazards(); let foe = 0; addRing(k, 0, 0, 0, 5, 0.1, 5, { foe: 0.5 }); fire(k, { x: 30, z: 0 }, { foes: (t, f) => { if (t({ x: 3, z: 0, radius: 0.5 }) && !t({ x: 9, z: 0, radius: 0.5 })) foe = f; } }); assert.equal(foe, 0.5);
});

test('every boss has a signature and opens its second half with it', () => {
  for (let i = 0; i < BOSSES.length; i++) {
    const run = makeRun('requiem', 1), rng = makeRng(i), mobs = makeMobs(), hazards = makeHazards(), player = { x: 0, y: 0, z: 14, yaw: 0, onGround: true };
    const ctx = { run, rng, player, world, mobs, hazards, half: 80, fx: null, spawnMob() {} }, b = spawnBoss(ctx, i, 0, 0), cfg = BOSS_CFG[b.def.id];
    assert.ok(MOVE_NAMES.includes(cfg.sig) && cfg.moves.includes(cfg.sig), b.def.id); assert.ok(cfg.moves.length >= 4);
    b.m.hp = b.m.maxHp * 0.4; let first = null; for (let t = 0; t < 6 && !first; t += 1 / 60) { tickBoss(b, 1 / 60, ctx); first = b.move; } assert.equal(first, cfg.sig, b.def.id);
  }
  assert.ok(MOVE_NAMES.length < 255);
});

test('the last place: 2, 3, 5 bosses; the Bell clears only when all are down', () => {
  for (const [here, n] of BELL.pack.entries()) {
    const run = makeRun('requiem', 1), mobs = makeMobs(), ctx = { run, rng: makeRng(2), player: { x: 0, y: 0, z: 14 }, world, mobs, hazards: makeHazards(), half: 80, fx: null, spawnMob() {} };
    const b = makeBell(); b.here = here; b.bossIndex = 4; let cleared = 0, downs = 0;
    const bctx = { rng: ctx.rng, run, player: ctx.player, groundY: () => 0, grandAt: 3, packAt: (h) => BELL.pack[h], spawnBoss: (i, x, z) => spawnBoss(ctx, i, x, z), onDown: () => downs++, onClear: () => cleared++ };
    ringBell(b, bctx); assert.equal(bossesOf(b).length, n); assert.equal(new Set(bossesOf(b).map((x) => x.def.id)).size, n, 'all different'); assert.ok(bossesOf(b).every((x) => x.m.dr === BELL.armour[0]));
    assert.equal(b.grand, here === 2);
    for (let i = 0; i < n; i++) { assert.equal(cleared, 0); mobs.kill(bossesOf(b)[i % 2 ? bossesOf(b).length - 1 : 0].m); tickBell(b, 0.1, bctx); }
    assert.equal(cleared, 1); assert.equal(downs, n - 1); assert.equal(b.bossIndex, 4 + n); assert.equal(b.phase, 'idle');
  }
});

test('resistance: 80 → 0% in four minutes, then the Bell rings by itself', () => {
  const run = makeRun('requiem', 1), b = makeBell(); b.phase = 'ready'; const c = { run };
  assert.deepEqual([0, 60, 120, 180, 240].map((t) => { b.t = t; return bellArmour(b, c); }), [0.8, 0.6, 0.4, 0.2, 0]); assert.equal(BELL.autoRingAfter, 240);
});

test('bargains: three on offer, never twice, all of them do something', () => {
  const run = makeRun('requiem', 1), rng = makeRng(3), hp0 = maxHp(run), mv0 = moveBonus(run);
  const o = offerPacts(run, rng); assert.equal(new Set(o.map((x) => x.id)).size, 3);
  for (const id in PACTS) { assert.ok(strikePact(run, id)); assert.ok(!strikePact(run, id)); assert.ok(Object.values(PACTS[id].K).some((v) => v !== 1), id); }
  assert.equal(offerPacts(run, rng).length, 0);
  run.pacts = ['glass', 'gallop']; assert.ok(Math.abs(maxHp(run) - hp0 * 0.35) < 1e-6); assert.ok(moveBonus(run) > mv0 + 0.25);
  const hit = (p, hp = 1) => { const r = makeRun('requiem', 1); r.pacts = p; r.hp = maxHp(r) * hp; return hitDamage(r, WEAPONS.sayo, 0, { next: () => 0.999 }).dmg; };
  assert.ok(Math.abs(hit(['glass']) / hit([]) - 3) < 1e-6); assert.ok(hit(['martyr'], 0.1) > hit(['martyr'], 1) * 2);
  const r = makeRun('requiem', 1); r.pacts = ['thirst']; r.hp = 1; for (let i = 0; i < 100; i++) passives(r, 0.1, false); assert.ok(r.hp >= 1, 'thirst does not kill');
  r.pacts = ['martyr']; r.hp = 10; heal(r, 10); assert.equal(r.hp, 15);
  const e = makeRun('requiem', 1), m1 = makeMobs().spawn('ghoul', 0, 0, e, makeRng(5)); e.pacts = ['legion']; const m2 = makeMobs().spawn('ghoul', 0, 0, e, makeRng(5)); assert.ok(Math.abs(m2.maxHp / m1.maxHp - 0.55) < 1e-6);
  const back = unpackRun(JSON.parse(JSON.stringify(packRun({ ...e, pacts: ['legion', 'gone'] })))); assert.deepEqual(back.pacts, ['legion']); assert.equal(omenK(back, 'credit'), 2);
});

const spot = (x, z, lo, hi, a) => ({ x: x + Math.sin(a) * (lo + hi) / 2, y: 0, z: z + Math.cos(a) * (lo + hi) / 2 });
test('rites: one per place, each can be won and (where it judges) lost', () => {
  assert.equal(Object.keys(RITES).length, 7);
  const play = (id, how, law) => {
    const run = makeRun('requiem', 1), P = { x: 0, y: 0, z: 0, onGround: true }, h = makeHazards(); run.mobLevel = 1; let res = null;
    const ctx = { host: true, run, rng: makeRng(4), player: P, players: [P], hazards: h, spot, floor: () => 0, maxHp: 100, foe: 0.5, moving: how === 'good', slow() {}, hurt() {}, drown() {}, hang: () => (how === 'good' ? 1 : 0), judge() {}, sync() {}, done: (R, w) => { res = w; } };
    const R = startRite(id, ctx); if (law) R.law = law;
    for (let t = 0; t < 60 && res === null; t += 1 / 30) {
      if (how === 'good') { run.kills++; const z = R.zones.find((o) => o.k < 1) ?? R.zones[0]; if (z && id !== 'hangedwood') { P.x = z.x; P.z = z.z; } } else { P.x = P.z = 300; P.onGround = law !== 'earth'; }
      tickRite(R, 1 / 30, ctx); tickHazards(h, 1 / 30, { player: { x: 999, y: 0, z: 0 }, world, fx: null, hurt() {} });
      JSON.parse(JSON.stringify(R));
    }
    return res;
  };
  for (const id in RITES) { assert.equal(play(id, 'good'), true, id); if (!['cathedral', 'foundry', 'throne'].includes(id)) assert.equal(play(id, 'bad'), false, id); }
  for (const l in LAWS) { assert.equal(play('throne', 'good', l), true, l); assert.equal(play('throne', 'bad', l), false, l); }
});

test('errands: every one can be finished, saved halfway, and failed', () => {
  for (const id in QUESTS) {
    const run = makeRun('requiem', 1), P = { x: 0, y: 0, z: 0 }; let won = null, raids = 0; const dead = new Set();
    const ctx = { run, rng: makeRng(6), player: P, players: [P], spot, named: (i, p) => (dead.has(i) ? null : p), raid: () => raids++, mark() {}, step() {}, sync() {}, done: (w) => { won = w; run.quest = null; } };
    takeQuest(run, id, { x: 3, y: 0, z: 3 }, ctx);
    for (let t = 0; t < 200 && won === null; t += 0.05) {
      const p = run.quest.pts.find((o) => o.k < 1); if (p) { P.x = p.x; P.z = p.z; } questKill(run); if (id === 'names') dead.add(Math.floor(t)); assert.ok(questLine(run.quest).text);
      tickQuest(run, 0.05, ctx); if (won === null) { const r = unpackRun(JSON.parse(JSON.stringify(packRun(run)))); assert.ok(r.quest, id); run.quest = r.quest; }
    }
    assert.equal(won, true, id);
    takeQuest(run, id, { x: 0, y: 0, z: 0 }, ctx); run.quest.t = 0.01; won = null; tickQuest(run, 0.05, ctx); assert.equal(won, false);
  }
  const run = makeRun('requiem', 1); run.quest = { id: 'flame', step: 1, t: 30, pts: [] }; questHurt(run); assert.equal(run.quest.t, 26);
});

test('unions: both halves at three copies, forged once, saved', async () => {
  const { UNIONS, UNION_AT, updateUnions, unionHint } = await import('../../src/progression/unions.js'); const { CARDS } = await import('../../src/data/cards.js');
  const stats = new Set(CARDS.map((c) => c.stat));
  for (const id in UNIONS) {
    const U = UNIONS[id], run = makeRun('requiem', 1); for (const c of U.cards) assert.ok(CARDS.some((k) => k.id === c), c); for (const k in U.give) assert.ok(stats.has(k), k);
    run.stacks[U.cards[0]] = UNION_AT; run.stacks[U.cards[1]] = UNION_AT - 1; assert.deepEqual(updateUnions(run), []); assert.equal(unionHint(run.stacks, U.cards[1]).id, id);
    run.stacks[U.cards[1]]++; assert.deepEqual(updateUnions(run), [id]); assert.deepEqual(updateUnions(run), []); for (const k in U.give) assert.ok(run.stats[k] >= U.give[k]);
    assert.deepEqual(unpackRun(JSON.parse(JSON.stringify(packRun(run)))).unions, [id]);
  }
});
test('the Press takes exactly what a card gave, and never a capped or missing one', async () => {
  const { applyCard, removeCard, sacrificial } = await import('../../src/progression/cards.js'); const { CARDS } = await import('../../src/data/cards.js');
  const run = makeRun('requiem', 1), take = (id, rarity) => { const c = CARDS.find((k) => k.id === id); applyCard(run.stats, run.stacks, { id, rarity, value: c.v[rarity], card: c }); run.picks.push(id); const r = (run.cardRar[id] ??= {}); r[rarity] = (r[rarity] ?? 0) + 1; };
  take('sin', 'blue'); take('hourglass', 'blue'); const before = { ...run.stats }; take('sin', 'blue'); take('hourglass', 'blue');
  for (const id of ['sin', 'hourglass']) removeCard(run, sacrificial(run, 'blue').find((c) => c.id === id));
  for (const k in before) assert.ok(Math.abs(run.stats[k] - before[k]) < 1e-9, k); assert.equal(run.stacks.sin, 1); assert.deepEqual(run.picks, ['sin', 'hourglass']);
  assert.equal(sacrificial(run, 'gold').length, 0); run.stats.cdr = 0.7; assert.ok(!sacrificial(run, 'blue').some((c) => c.id === 'hourglass')); assert.ok(!sacrificial(run, 'blue', 'sin').length);
});

test('Night of Kin only calls broods that exist and walk', async () => {
  const { OMENS } = await import('../../src/progression/omens.js'); const { MOBS } = await import('../../src/data/enemies.js');
  for (const k of OMENS.kin.kin) { assert.ok(MOBS[k], k); assert.ok(!['gazer', 'weeper'].includes(k), 'flyers have their own cap'); }
});
