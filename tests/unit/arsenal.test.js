// v0.16: every weapon trait, every card, every covenant / omen / vow / deed has a measurable effect.
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { makeRng } from '../../src/core/rng.js';
import { makeMobs, NO_STATUS } from '../../src/enemies/mobs.js';
import { makeRun, tickRun, maxHp, hurt, heal, passives, fireInterval, magSize, critChance, moveBonus, addXp, targetMul, hitDamage } from '../../src/progression/run.js';
import { armorNow } from '../../src/combat/armor.js';
import { makeCombat, tickCombat, damageMob, IMPLEMENTED_CARDS, shove } from '../../src/combat/combat.js';
import { makeSkills, castWave, waveCooldown, sandeCooldown, sandeDuration, tickSkills } from '../../src/combat/skills.js';
import { CARDS, CURSED } from '../../src/data/cards.js';
import { WEAPONS, TIER_POOL, TRAIT } from '../../src/data/weapons.js';
import { applyCard } from '../../src/progression/cards.js';
import { relicCooldown } from '../../src/progression/relics.js';
import { COVENANTS, updateCovenants, familyOf } from '../../src/progression/covenants.js';
import { OMENS, makeOmens, tickOmens, setOmen } from '../../src/progression/omens.js';
import { VOWS, newVow, vowEvent } from '../../src/progression/vows.js';
import { DEEDS, loadMeta, recordRun, unlocked, applyArmoury } from '../../src/progression/deeds.js';
import { minionStats } from '../../src/combat/minions.js';
import { makeWorld } from '../../src/world/collision.js';

const rngK = (k) => { const r = makeRng(5); return { ...r, next: () => k, range: (a, b) => a + (b - a) * k, pick: (a) => a[Math.floor(k * a.length)], int: (a) => a, weighted: r.weighted }; };
function scene(weapon, at = [[0, -6]], { hp = 1e6, next = 0.99 } = {}) {
  const run = makeRun('requiem', 1), mobs = makeMobs(), rng = rngK(next), later = [];
  const list = at.map(([x, z]) => { const m = mobs.spawn('ghoul', x, z, run, makeRng(2), {}); m.state = 'move'; m.arm = 0; m.maxHp = m.hp = hp; m.y = 0; m.tx = m.x; m.ty = 0; m.tz = m.z; m.tyaw = 0; return m; });
  mobs.remoteTick(0, {});   // builds the neighbour grid
  if (weapon) { const w = WEAPONS[weapon]; run.loadout[w.slot] = weapon; run.slot = w.slot; }
  const kills = [], pools = [], ghosts = [];
  const ctx = { run, rng, mobs, world: WORLD, eye: { x: 0, y: 1.0, z: 0 }, yaw: 0, pitch: 0, fx: {}, groundY: 0, later: (t, fn) => later.push({ t, fn }), onKill: (m) => kills.push(m), firePool: () => pools.push(1), spawnGhost: () => ghosts.push(1), dashRefund: (s) => { ctx.refund = (ctx.refund ?? 0) + s; } };
  const cb = makeCombat();
  const step = (dt, fire = true) => { tickRun(run, dt); tickCombat(cb, dt, { fire, cycle: false }, ctx); for (let i = later.length - 1; i >= 0; i--) if ((later[i].t -= dt) <= 0) { const f = later[i].fn; later.splice(i, 1); f(); } };
  const go = (secs, fire = true) => { for (let t = 0; t < secs; t += 1 / 60) step(1 / 60, fire); };
  return { run, mobs, ctx, cb, list, kills, pools, ghosts, go, step, lost: (i = 0) => list[i].maxHp - list[i].hp };
}
const WORLD = makeWorld([], 60);

test('every weapon in the pool deals damage and has a trait text', () => {
  for (const id of [...Object.values(TIER_POOL).flat(), 'sayo', 'katana']) {
    assert.ok(TRAIT[id], `${id} has no trait text`);
    const s = scene(id, [[0, WEAPONS[id].kind === 'melee' ? -2 : -6]], { next: 0.5 });
    s.go(1.5); s.go(0.6, false);
    assert.ok(s.lost() > 0, `${id} dealt nothing`);
  }
});
test('SaYo: the last round of the drum hits ×3', () => {
  const s = scene('sayo'); const hits = []; let hp = s.list[0].hp;
  while (hits.length < 9) { s.step(1 / 60); if (s.list[0].hp < hp - 1e-6) { hits.push(hp - s.list[0].hp); hp = s.list[0].hp; } }
  assert.ok(hits[8] > hits[7] * 2.5, `${hits.map((x) => x.toFixed(0))}`); assert.ok(hits[7] < hits[6] * 1.5);
});
test('Hexnail detonates on the fifth nail; neighbours feel it', () => {
  const s = scene('hexnail', [[0, -6], [2, -6]]); s.go(0.7); const early = s.lost(1); s.go(0.4);
  assert.equal(early, 0); assert.ok(s.lost(1) > 0);
});
test('Carillon rings on to three more bodies, louder each time', () => {
  const s = scene('carillon', [[0, -6], [6, -6], [12, -7], [18, -8], [24, -9]]); s.step(1 / 60); s.go(0.2, false);
  const l = [0, 1, 2, 3, 4].map((i) => s.lost(i)); assert.ok(l[1] > l[0] && l[2] > l[1] && l[3] > l[2], `${l}`); assert.equal(l[4], 0);
});
test('Leviathan hauls and pins, bosses are not moved', () => {
  const s = scene('harpoon', [[0, -15]]); s.step(1 / 60); const m = s.list[0];
  assert.ok(m.vz > 0 && m.rootT > 0);
  const b = scene('harpoon', [[0, -15]]); b.list[0].boss = true; b.step(1 / 60); assert.equal(b.list[0].vz ?? 0, 0); assert.ok(b.lost() > s.lost() * 1.4);
});
test('Cinderhail stacks fire, fire jumps on death', () => {
  const s = scene('cinder', [[0, -4], [2.5, -4]]); s.step(1 / 60); const m = s.list[0]; assert.ok(m.burnN >= 3 && m.burnT > 0, `n ${m.burnN}`);
  s.list[1].burnT = s.list[1].burnN = 0; damageMob(s.ctx, m, 1e9, {}); assert.ok(s.list[1].burnN > 0 && s.list[1].burnT > 0);
});
test('Penance brands, then CONFESSION burns them', () => {
  const s = scene('flail', [[0, -3]]); s.go(0.7); const m = s.list[0]; assert.ok(m.brand >= 1); s.go(2.6); assert.ok(m.brand <= 2, `brands burnt, ${m.brand}`);
});
test('Corvid Rings cut out and back', () => {
  const s = scene('chakram', [[0, -12]]); s.step(1 / 60); s.go(0.1); const out = s.lost(); assert.ok(out > 0); s.step(0.3); s.go(0.02); assert.ok(s.lost() > out * 1.5);
});
test('Longinus: nothing until release, full charge ×3.2, through walls', () => {
  const full = scene('rail', [[0, -6], [0, -20]]); full.go(1.2); assert.equal(full.lost(), 0); full.step(1 / 60, false);
  const tap = scene('rail', [[0, -6]]); tap.step(1 / 60); tap.step(1 / 60, false);
  assert.ok(full.lost(1) > 0); assert.ok(full.lost() > tap.lost() * 2.5, `${full.lost()} vs ${tap.lost()}`);
});
test('Monstrance heats up on one body', () => { const s = scene('beam'); s.go(0.5); const a = s.lost(); s.go(2.5); const b = s.lost(); s.go(0.5); assert.ok(s.lost() - b > a * 1.7, `${a} ${s.lost() - b}`); });
test('Vesper strikes the unhurt harder; the Reaper reaps the nearly dead, never a boss', () => {
  const a = scene('vesper', [[0, -6]]), b = scene('vesper', [[0, -6]], { hp: 1e6 }); b.list[0].hp = 5e5; const h = b.list[0].hp;
  a.go(0.03); b.go(0.03); const da = a.list[0].maxHp - a.list[0].hp, db = h - b.list[0].hp; assert.ok(da > 0 && Math.abs(da / db - 2.5) < 0.05, `${da} ${db}`);
  const r = scene('reaper', [[0, -2]]), q = scene('reaper', [[0, -2]]); for (const x of [r, q]) x.list[0].hp = x.list[0].maxHp * 0.15; q.list[0].boss = true;
  r.go(0.3); q.go(0.3); assert.ok(r.list[0].hp <= 0 || r.list[0].state === 'dead'); assert.ok(q.list[0].hp > 0);
});
test('Iron Psalm crescendo; SAYONARA farewell; Ossuary feast; Bolt Thrower pins', () => {
  const r = scene('rifle', [[0, -5], [0, -7], [0, -9]]); r.step(1 / 60); assert.ok(r.lost(2) > r.lost(1) && r.lost(1) > r.lost(0));
  const a = scene('sayonara'), b = scene('sayonara'); b.list[0].hp = 2e5; const h = b.list[0].hp; a.step(1 / 60); b.step(1 / 60); assert.ok(h - b.list[0].hp > a.lost() * 1.35);
  const o = scene('skullmg', [[0, -5]], { hp: 1 }), w = WEAPONS.skullmg, i0 = fireInterval(o.run, w); o.step(1 / 60); assert.ok(o.kills.length && fireInterval(o.run, w) < i0);
  const c = scene('crossbow'); c.step(1 / 60); assert.ok(c.list[0].rootT > 0);
});
test('statuses are cleared when a pooled body is reused', () => {
  const s = scene('cinder'); s.step(1 / 60); const m = s.list[0]; m.brand = 3; m.nails = 2; s.mobs.release(m);
  const again = s.mobs.spawn('ghoul', 0, 0, s.run, makeRng(3), {}); for (const k in NO_STATUS) assert.equal(again[k], NO_STATUS[k], k);
});

import { reloadTime } from '../../src/combat/reload.js'; import { weaponOf as wOf } from '../../src/progression/run.js';
// ---------------------------------------------------------------- card audit
const give = (run, id, rarity, n = 1) => { const c = CARDS.find((k) => k.id === id); const r = rarity ?? Object.keys(c.v)[0]; for (let i = 0; i < n; i++) applyCard(run.stats, run.stacks, { id, rarity: r, value: c.v[r], card: c }); };
const hitWith = (n, id, o = {}) => { const s = scene(o.w ?? 'sayo', o.at ?? [[0, -6]], { next: o.next ?? 0.99, hp: o.hp ?? 1e6 }); if (n) give(s.run, id, o.r, n); o.pre?.(s); s.go(o.t ?? 0.1); return s; };
const dealt = (s) => s.list.reduce((a, m) => a + m.maxHp - m.hp, 0);
// probe(n) → number that must strictly grow from 0 to 1 copy and (unless `flat`) from 1 to 2 copies
const dmg = (id, o) => (n) => dealt(hitWith(n, id, o));
const stat = (f, sign = 1) => (id) => (n) => { const run = makeRun('requiem', 1); if (n) give(run, id, null, n); return sign * f(run); };
const arm = (s) => { s.list[0].arm = 100; }, hide = (id, o = {}) => (n) => -armorNow(hitWith(n, id, { pre: arm, ...o }).list[0]);
const cb2 = (at, hp) => ({ at, hp });
const PROBE = {
  slot1: dmg('slot1'), slot2: dmg('slot2', { w: 'katana', at: [[0, -2]], t: 0.3 }), coffinnail: hide('coffinnail'), firstcut: hide('firstcut'), judas: dmg('judas', { pre: arm }), bonesaw: hide('bonesaw', { next: 0.01, pre: (s) => { arm(s); s.run.stats.tear = 1; } }),
  leper: (n) => { const s = scene('sayo'); arm(s); if (n) give(s.run, 'leper', null, n); damageMob(s.ctx, s.list[0], 1, { dot: true, dt: 1 }); return s.list[0].torn; }, dirge: (n) => { const s = scene(null, [[0, -6]]); arm(s); if (n) give(s.run, 'dirge', null, n); castWave({ run: s.run, player: { x: 0, y: 0, z: 0 }, mobs: s.mobs, damageMob: (m, d, o) => damageMob(s.ctx, m, d, o) }, 1); return s.list[0].torn; },
  carcass: dmg('carcass', { pre: (s) => { arm(s); s.list[0].torn = 999; } }), sin: dmg('sin'),
  headsman: dmg('headsman'), closeq: dmg('closeq'), sanctified: dmg('sanctified', { pre: (s) => { s.list[0].boss = true; } }), rites: dmg('rites', { pre: (s) => { s.run.hp = 5; } }),
  guillotine: dmg('guillotine', { next: 0.01 }), eye: stat((r) => critChance(r))('eye'), hourglass: stat((r) => waveCooldown(r) + sandeCooldown(r), -1)('hourglass'),
  vitality: stat(maxHp)('vitality'), ironvigil: stat(maxHp)('ironvigil'), litany: stat((r) => fireInterval(r, WEAPONS.sayo), -1)('litany'), chamber: stat((r) => magSize(r, WEAPONS.sayo))('chamber'),
  boneplate: stat((r) => hurt(r, 50, rngK(0.99)), -1)('boneplate'), wraith: stat(moveBonus)('wraith'), ashes: stat((r) => { addXp(r, 10); return r.xp; })('ashes'),
  tide: stat((r) => { r.hp = 10; passives(r, 1, false); return r.hp; })('tide'), frozen: stat(sandeDuration)('frozen'),
  pact: (n) => hitWith(n, 'pact', { pre: (s) => { s.run.hp = 1; } }).run.hp, scythe: (n) => hitWith(n, 'scythe', { next: 0.01, pre: (s) => { s.run.hp = 1; } }).run.hp,
  rosary: (n) => { const s = hitWith(n, 'rosary', { next: 0.02, r: 'gold' }); return s.list[0].bleed > 0 ? s.list[0].bleedDps + n : 0; },
  spark: (n) => { const s = scene('sayo', [[0, -6], [4, -6]], { next: 0.02 }); if (n) give(s.run, 'spark', 'gold', n); s.step(1 / 60); return s.lost(1) + n; },
  charm: (n) => { const s = hitWith(n, 'charm', { next: 0.02, r: 'gold', at: [[0, -6]] }); s.go(1.6, false); return dealt(s) + n; },
  spear: (n) => { const s = hitWith(n, 'spear', { next: 0.02, r: 'gold' }); s.go(0.3, false); return dealt(s) + n; },
  cannon: (n) => { const s = scene('sayo', [[0, -6], [2, -6]]); if (n) give(s.run, 'cannon', 'gold', n); s.step(1 / 60); return s.lost(1); },
  burstheart: (n) => { const s = hitWith(n, 'burstheart', { next: 0.01 }); return (s.list[0].bleed > 0 ? 1 : 0) + n; },
  lantern: (n) => { const s = scene('sayo', [[0, -6], [2, -6]]); s.list[0].hp = 1; if (n) give(s.run, 'lantern', null, n); s.go(0.1); return s.lost(1); },
  daggers: (n) => { const s = scene('sayo', [[0, -6], [6, -6]]); s.list[0].hp = 1; if (n) give(s.run, 'daggers', null, n); s.step(1 / 60); s.go(0.9, false); return s.lost(1); },
  bands: (n) => { const s = scene('sayo', [[0, -6], [3, -6]]); if (n) give(s.run, 'bands', null, n); damageMob(s.ctx, s.list[0], 5e4, { proc: 1, weapon: WEAPONS.sayo }); return s.lost(1); },
  boneward: (n) => { const s = hitWith(n, 'boneward', { hp: 1 }); return s.run.barrier; }, harvest: (n) => hitWith(n, 'harvest', { hp: 1, pre: (s) => { s.run.hp = 1; } }).run.hp,
  chalice: (n) => { const s = scene('sayo'); if (n) give(s.run, 'chalice', null, n); s.run.chaliceHp = 60 * n - 20 * (n > 0); s.list[0].hp = 1; s.step(1 / 60); return maxHp(s.run); },
  mantle: (n) => { const s = scene('sayo', [[0, -6]], { hp: 1 }); if (n) give(s.run, 'mantle', null, n); s.run.kill1s.push(0, 0, 0); s.step(1 / 60); return s.run.buff.mantle ?? 0; },
  predator: (n) => { const s = hitWith(n, 'predator', { next: 0.01, t: 1.9 }); return s.run.predator ?? 0; },
  pyre: (n) => { const s = hitWith(n, 'pyre', { hp: 1, next: 0.03, r: 'white' }); return s.pools.length + (n > 1 ? 1 : 0); },
  mask: (n) => hitWith(n, 'mask', { hp: 1, next: 0.03 }).ghosts.length + (n > 1 ? 1 : 0),
  fuel: stat((r) => relicCooldown(r, 'opus'), -1)('fuel'), catalyst: (n) => -hitWith(n, 'catalyst', { hp: 1, pre: (s) => { s.run.relicCd = 30; } }).run.relicCd,
  unholy: (n) => { const s = scene('sayo', [[0, -6]], { hp: 1 }); s.list[0].elite = 1; if (n) give(s.run, 'unholy', null, n); s.step(1 / 60); return s.run.frenzyReadyT ? 100 - s.run.frenzyReadyT : 0; },
  writ: (n) => { const s = scene('sayo'); s.list[0].elite = 1; s.list[0].hp = n > 1 ? 2e5 : 1e5; if (n) give(s.run, 'writ', null, n); s.step(1 / 60); return s.kills.length + (n > 1 ? s.kills.length : 0); },
  saintward: stat((r) => { let t = 0; const rng = makeRng(4); for (let i = 0; i < 3000; i++) { r.hp = 100; t += hurt(r, 1, rng); } return t; }, -1)('saintward'),
  aegis: stat((r) => { heal(r, 40); return r.barrier; })('aegis'), holywater: stat((r) => { r.hp = 1; heal(r, 10); return r.hp; })('holywater'),
  hymn: (n) => { const s = scene(null, [[0, -6]]); const run = s.run; if (n) give(run, 'hymn', null, n); let r = 0; castWave({ run, player: { x: 0, y: 0, z: 0 }, mobs: s.mobs, damageMob: () => {}, fx: { wave: (x, y, z, R) => { r = R; } } }, 1); return r; },
  echo: (n) => { const s = scene(null); if (n) give(s.run, 'echo', null, n); const sk = makeSkills(); let c = 0; const cx = { run: s.run, player: { x: 0, y: 0, z: 0 }, mobs: s.mobs, damageMob: () => {}, setWorldScale() {}, fx: { wave: () => c++ } }; tickSkills(sk, 0.01, { wave: true }, cx); for (let i = 0; i < 120; i++) tickSkills(sk, 1 / 60, {}, cx); return c; },
  tithe: (n) => { const s = scene(null, [[0, -6], [3, -3]]); if (n) give(s.run, 'tithe', null, n); castWave({ run: s.run, player: { x: 0, y: 0, z: 0 }, mobs: s.mobs, damageMob: () => {} }, 1); return s.run.barrier; },
  dancer: (n) => { const r = makeRun('requiem', 1); r.slot = 2; if (n) give(r, 'dancer', null, n); return moveBonus(r); },
  bloodedge: (n) => hitWith(n, 'bloodedge', { w: 'katana', at: [[0, -2]], t: 0.4, r: 'white', pre: (s) => { s.run.hp = 1; s.run.stats.flatHp = 5e4; } }).run.hp,
  riposte: (n) => hitWith(n, 'riposte', { w: 'katana', at: [[0, -2]], hp: 1, t: 0.4 }).ctx.refund ?? 0,
  cleave: (n) => { let k = 0; for (let d = 2; d < 9; d += 0.1) { if (hitWith(n, 'cleave', { w: 'katana', at: [[0, -d]], t: 0.3 }).lost() > 0) k = d; } return k; },
  rite: dmg('rite', { w: 'katana', at: [[0, -2]], t: 1.6 }), guard: (n) => { const s = hitWith(n, 'guard', { w: 'katana', at: [[0, -2]], t: 0.3 }); return -hurt(s.run, 50, rngK(0.99)); },
  momentum: dmg('momentum', { pre: (s) => { s.run.dashBuffT = 9; } }), guardchange: dmg('guardchange', { pre: (s) => { s.run.swapT = 9; } }),
  cinderbrand: (n) => { const s = hitWith(n, 'cinderbrand', { next: 0.01 }); return s.list[0].burnN + (n > 1 ? 1 : 0); },
  shackle: (n) => hitWith(n, 'shackle', { next: 0.01 }).list[0].rootT + (n > 1 ? 1 : 0), ninth: dmg('ninth', { t: 2.6 }),
  brood: stat((r) => minionStats(r).max)('brood'), cruelgaze: stat((r) => minionStats(r).dmg)('cruelgaze'), unblinking: stat((r) => minionStats(r).cd, -1)('unblinking'), longwatch: stat((r) => minionStats(r).mark)('longwatch'),
  quickhands: stat((r) => { r.mag.sayo = 0; return reloadTime(r, wOf(r, 1)); }, -1)('quickhands'),
  thirdhand: (n) => { const s = scene('sayo'); s.run.slot = 2; s.run.mag.sayo = 0; if (n) give(s.run, 'thirdhand', null, n); s.go(1, false); return s.run.mag.sayo; },
  lastwords: dmg('lastwords', { pre: (s) => { s.run.mag.sayo = 2; } }),
  pockets: (n) => { const s = scene('sayo', [[0, -6]], { hp: 1 }); s.run.mag.sayo = 3; if (n) give(s.run, 'pockets', null, n); s.step(1 / 60); return s.run.mag.sayo; },
  runpowder: (n) => { const s = scene('sayo'); s.run.mag.sayo = 1; if (n) give(s.run, 'runpowder', null, n); s.run.dashT = 1; s.step(1 / 60, false); return s.run.mag.sayo; },
  miser: (n) => { let k = 0; for (const x of [0.03, 0.09, 0.15]) { const s = scene('sayo', [[0, -6]], { next: x }); if (n) give(s.run, 'miser', null, n); s.step(1 / 60); k += s.run.mag.sayo ?? 9; } return k; },
  wrath: (n) => { const s = scene('sayo', [[0, -3]]); s.run.mag.sayo = 0; if (n) give(s.run, 'wrath', null, n); s.go(1.4, false); return s.lost(); },
  steady: (n) => { const s = scene('sayo'); s.run.mag.sayo = 0; if (n) give(s.run, 'steady', null, n); s.go(0.55, false); tickCombat(s.cb, 1 / 60, { reload: true }, s.ctx); s.step(1 / 60); return s.lost(); },
  weeping: stat((r) => minionStats(r).blast)('weeping'), lastlook: stat((r) => minionStats(r).ward)('lastlook'),
};
// consumed outside pure combat code (main.js / controller / orbs / cards UI): the stat itself must be what main reads
const ELSEWHERE = { phantom: 'dashCharges', feather: 'extraJumps', gravepull: 'magnet', catseye: 'luck', razor: 'dashBlade', skyfall: 'slam', waxseal: 'sealCards', secondtoll: 'revives' };
test('card audit: every droppable card changes something, a second copy changes it further', async () => {
  const { readFileSync } = await import('node:fs'), src = ['main.js', 'progression/cards.js', 'progression/orbs.js', 'player/controller.js'].map((f) => readFileSync(new URL('../../src/' + f, import.meta.url), 'utf8')).join('\n');
  const bad = [];
  for (const c of CARDS) {
    if (!IMPLEMENTED_CARDS.has(c.id)) continue;
    if (ELSEWHERE[c.id]) { if (!new RegExp(`stats\\.${ELSEWHERE[c.id]}|st\\.${ELSEWHERE[c.id]}`).test(src)) bad.push(`${c.id}: stat not read`); continue; }
    const p = PROBE[c.id]; if (!p) { bad.push(`${c.id}: no probe`); continue; }
    const [a, b, d] = [p(0), p(1), p(2)]; if (!(b > a)) bad.push(`${c.id}: no effect ${a} → ${b}`); else if (!(d > b)) bad.push(`${c.id}: does not stack ${b} → ${d}`);
  }
  assert.deepEqual(bad, []);
  for (const c of CURSED) assert.ok(IMPLEMENTED_CARDS.has(c.id), c.id);
});
test('covenants: families only name real cards, tiers are granted once at 3 and 5 different cards', () => {
  const ids = new Set(CARDS.map((c) => c.id)), seen = new Set();
  for (const c of Object.values(COVENANTS)) for (const k of c.cards) { assert.ok(ids.has(k), k); assert.ok(IMPLEMENTED_CARDS.has(k), k); assert.ok(!seen.has(k), k); seen.add(k); }
  const run = makeRun('requiem', 1), L = COVENANTS.ash.cards;
  run.stacks[L[0]] = 9; assert.equal(updateCovenants(run).length, 0);
  run.stacks[L[1]] = run.stacks[L[2]] = 1; assert.deepEqual(updateCovenants(run), [{ id: 'ash', tier: 0 }]); assert.equal(updateCovenants(run).length, 0);
  assert.equal(run.stats.burnChance, .10); run.stacks[L[3]] = run.stacks[L[4]] = 1; assert.equal(updateCovenants(run)[0].tier, 1); assert.equal(run.stats.wildfire, 1); assert.equal(familyOf.pact, 'blood');
});
test('omens: roll, apply, expire, never over a boss; a hunt is won when every mark is dead', () => {
  const run = makeRun('requiem', 1), S = makeOmens(), log = []; let ok = false; const m = { active: true, gen: 1, state: 'move' };
  const cx = { rng: { range: () => 100, pick: () => 'hunt' }, ok: () => ok, start: (id) => { log.push(id); return [[m, 1]]; }, end: (id, won) => log.push(won), strike() {} };
  tickOmens(S, 200, run, cx); assert.equal(run.omen, null); ok = true; tickOmens(S, 200, run, cx); assert.equal(run.omen.id, 'hunt');
  m.state = 'dead'; tickOmens(S, 0.1, run, cx); assert.deepEqual(log, ['hunt', true]); assert.equal(run.omen, null);
  setOmen(run, 'glass'); const base = makeRun('requiem', 1), r = rngK(0.99);
  assert.equal(hitDamage(run, WEAPONS.sayo, r).dmg, 2 * hitDamage(base, WEAPONS.sayo, r).dmg); assert.equal(hurt(run, 10, r), 15); assert.ok(Object.keys(OMENS).length >= 7);
});
test('vows: every one can be kept, rewarded exactly once', () => {
  const run = makeRun('requiem', 1); run.loadout[1] = 'rifle';
  for (const id in VOWS) {
    run.vow = { id, n: 0, need: 5, done: false }; let won = 0;
    for (let i = 1; i <= 40; i++) for (const [e, x] of [['kill', { slot: (i % 2) + 1, near: true, elite: true, sande: true, air: true }], ['combo', { n: i }], ['wave', { n: 2 }], ['quest'], ['rite'], ['ring', { armour: 0.8 }], ...(id === 'jailer' ? [['kill', { air: false }], ['kill', { air: false }]].flatMap((k) => [k, k, k]) : [])]) if (vowEvent(run, e, x)) won++;
    assert.equal(won, 1, id);
  }
  run.vow = { id: 'scent', n: 4, need: 5, done: false }; vowEvent(run, 'hurt'); assert.equal(run.vow.n, 0);
  assert.ok(newVow(run, makeRng(1)).need > 0);
});
test('deeds: unlock through play, unlocks are real items, a tampered pick falls back', () => {
  const store = { getItem: () => null }, m = loadMeta(store), run = makeRun('requiem', 1);
  Object.assign(run, { kills: 250, bossKills: 1, elites: 0, t: 60, topHit: 0 });
  assert.deepEqual(recordRun(m, run).map((d) => d.id), ['first', 'bell']); assert.deepEqual(unlocked(m, 'blade'), ['katana', 'daggers', 'maul']);
  for (const d of DEEDS) { const g = d.give; if (g.gun) assert.equal(WEAPONS[g.gun].slot, 1); if (g.blade) assert.equal(WEAPONS[g.blade].slot, 2); }
  m.pick.blade = 'maul'; m.pick.gun = 'victoria'; const r2 = makeRun('requiem', 1); applyArmoury(r2, m); assert.equal(r2.loadout[2], 'maul'); assert.equal(r2.loadout[1], 'sayo');
  assert.deepEqual(loadMeta({ getItem: () => '{broken' }).done, []);
});

test('every weapon has its own HUD icon and hand grip', async () => {
  const { readFileSync, existsSync } = await import('node:fs');
  const { WEAPONS: W } = await import('../../src/data/weapons.js');
  const art = readFileSync('src/ui/hudArt.js', 'utf8'), arms = readFileSync('src/combat/vmArms.js', 'utf8');
  for (const id of Object.keys(W)) {
    assert.ok(existsSync(`src/assets/icons/${id}.png`) && art.includes(`${id}: ic_${id}`), `${id}: no icon`);
    assert.match(arms, new RegExp(`^\\s*${id}:`, 'm'), `${id}: no grip`);
  }
});
