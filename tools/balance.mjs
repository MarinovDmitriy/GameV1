// Balance bench: whole runs without a browser. Builds are drafted by the game's own rules (makeOffer, spin, covenants, unions, temper),
// then every Bell boss is fought with the real combat code. node tools/balance.mjs [difficulty|all] [seeds] [coop]
import { makeRng } from '../src/core/rng.js';
import { makeMobs } from '../src/enemies/mobs.js';
import { makeRun, tickRun, maxHp, heal, passives, critChance, fireInterval, weaponOf, magSize } from '../src/progression/run.js';
import { makeCombat, tickCombat, damageMob, IMPLEMENTED_CARDS } from '../src/combat/combat.js';
import { CURSED } from '../src/data/cards.js';
import { WEAPONS } from '../src/data/weapons.js';
import { makeOffer, applyCard } from '../src/progression/cards.js';
import { updateCovenants } from '../src/progression/covenants.js';
import { updateUnions } from '../src/progression/unions.js';
import { temper } from '../src/progression/bonds.js';
import { spin, reel } from '../src/progression/reliquary.js';
import { killXp, xpToNext, playerDmgMul } from '../src/progression/xp.js';
import { mobHpMul, mobDmgMul, coeff, mobLevel } from '../src/progression/difficulty.js';
import * as B from '../src/data/balance.js';
import * as AI from '../src/enemies/bossAI.js';
import { makeWorld } from '../src/world/collision.js';

import * as AR from '../src/combat/armor.js';
const { BELL } = B, WORLD = makeWorld([], 60);
export const BELLS = 14, EVERY = 2.6, UPTIME = 0.6;   // bells of the first seven places, minutes between them, share of the time you really shoot
const allowed = new Set([...IMPLEMENTED_CARDS, ...CURSED.map((c) => c.id)]);

// expected damage per second against a boss, for the greedy drafts
export function dps(run, slot = run.slot) {
  const w = weaponOf(run, slot); if (!w) return 0; const s = run.stats, crit = Math.min(1, critChance(run)), was = run.slot; run.slot = slot;
  let hit = w.dmg * (w.pellets ?? 1) * playerDmgMul(run.level) * (1 + (s[w.slot === 2 ? 'slotDmg2' : 'slotDmg1'] ?? 0)) * (1 + (s.dmgPct ?? 0)) * (1 + (s.dmgBoss ?? 0)) * (1 + 0.6 * (s.dmgClose ?? 0)) * (1 + 0.35 * (s.dashDmg ?? 0));
  hit *= 1 + B0(magSize(run, w)) * 0.01; hit *= 2 ** (s.cursed_halo ?? 0) * (1 + 0.6 * (s.cursed_duel ?? 0));
  hit *= 1 + crit * (1 + (s.critDmg ?? 0) + Math.max(0, critChance(run) - 1)); if (w.kind === 'melee') hit *= 1 + 0.3 * (s.finisherDmg ?? 0);
  const rate = 1 / fireInterval(run, w), p = w.kind === 'pellets' ? 0.5 : 1, base = w.dmg * playerDmgMul(run.level);
  const proc = base * (w.pellets ?? 1) * p * (2.4 * (s.bleedChance ?? 0) + 1.5 * (s.burnChance ?? 0) + 1.8 * (s.bombChance ?? 0) + 3 * (s.spearChance ?? 0) + (s.ninth ?? 0) / 9);
  const k = armourK(run); run.slot = was; return (hit * k + proc * k) * rate * (1 + 0.24 * (s.predator ?? 0) * crit * 0.33);
}
const B0 = (n) => n;
// the drafter's guess at a boss's hide: half torn in a fight by one more point of tear a hit, first cut and needle straight away
function armourK(run) {
  const w = weaponOf(run), A = AR.bossArmor(run) * (1 - Math.min(0.6, run.stats.flay ?? 0)), T = AR.tearOf(run, w) * (w.pellets ?? 1) * (w.kind === 'pellets' ? 0.5 : 1) / fireInterval(run, w) * UPTIME, pen = AR.penOf(run, w), H = 50;
  let s = 0; for (let k = 0; k < 10; k++) s += AR.armorMul(Math.max(-25, A - T * H * (k + 0.5) / 10) * (1 - Math.min(1, pen))) / 10; return s;
}

// what each player is like
const DRAFT = {
  strongest: { slot: null, card: (run, o) => { const s = clone(run); take(s, o); return Math.max(dps(s, 1), dps(s, 2) * 0.8); } },
  sensible:  { slot: null, card: (run, o, r) => { const s = clone(run); take(s, o); const d = dps(s, 1) / dps(run, 1) - 1, h = maxHp(s) / maxHp(run) - 1; return d + 1.2 * h + 0.004 * ((s.stats.armor ?? 0) - (run.stats.armor ?? 0)) + r.next() * 0.12; } },
  blade:     { slot: 2, card: (run, o) => { const s = clone(run); take(s, o); return dps(s, 2); } },
  random:    { slot: null, card: (run, o, r) => r.next() },
  weakest:   { slot: null, card: (run, o, r) => { const s = clone(run); take(s, o); return -dps(s, 1) + r.next() * 0.01; } },
};
const clone = (run) => ({ ...run, stats: { ...run.stats }, stacks: { ...run.stacks }, cov: { ...run.cov }, unions: [...run.unions], loadout: run.loadout });
function take(run, o) { applyCard(run.stats, run.stacks, o); updateCovenants(run); updateUnions(run); }
function draft(run, rng, D, boss) {
  let best = null; const tries = run.rerolls > 0 && D !== DRAFT.random && rng.next() < 0.15 ? (run.rerolls--, 2) : 1;
  for (let t = 0; t < tries; t++) for (const o of makeOffer(rng, run.stats, run.stacks, { boss, luck: run.stats.luck ?? 0, count: 3 + (run.stats.sealCards ?? 0), allowed, cursed: true, bias: D.slot === 2 ? { melee: 3 } : null })) {
    if (o.rarity === 'cursed' && (D !== DRAFT.strongest || !['halo', 'duel', 'naked'].includes(o.id))) { if (D !== DRAFT.random) continue; if (['famine', 'heresy', 'shroud'].includes(o.id)) continue; }
    const v = D.card(run, o, rng); if (!best || v > best.v) best = { v, o };
  }
  if (best) { take(run, best.o); run.picks.push(best.o.id); }
}
function gear(run, rng, stage, boss, D) {   // a 777: a card, or a gun on loan
  const kind = process.env.NOLOAN ? 'card' : reel(rng, boss); if (kind === 'relic') return; if (kind === 'card') { draft(run, rng, D, false); return; }
  const r = spin(rng, stage, boss, run.loadout, run.owned, run.stacks), s = WEAPONS[r.weapon].slot; if (run.owned[s].includes(r.weapon)) return; run.owned[s].push(r.weapon);
  const old = run.loadout[s]; if (!old) { run.loadout[s] = r.weapon; return; }
  if (D === DRAFT.random) { if (r.equip) run.loadout[s] = r.weapon; return; }
  const a = dps(run, s); run.loadout[s] = r.weapon; const b = dps(run, s); if (D === DRAFT.weakest ? b > a : b < a) run.loadout[s] = old;
}
// one fight with the real trigger, the real procs and the real absorb()
export function fight(run, rng, { hp, armor = 0, coop = 1, n = 1, cap = 400 }) {
  const mobs = makeMobs(), later = [], m = mobs.spawn('ghoul', 0, -6, run, makeRng(2), {}); m.state = 'move'; m.boss = true; m.radius = 1.5; m.height = 4; m.maxHp = m.hp = hp; m.y = 0; m.arm = armor;
  const pin = (z) => { m.x = m.tx = 0; m.z = m.tz = z; m.y = m.ty = 0; m.tyaw = 0; m.vx = m.vz = 0; }; pin(-6); mobs.remoteTick(0, {}); let done = false; const cb = makeCombat(), hp0 = run.hp;
  const ctx = { run, rng, mobs, world: WORLD, eye: { x: 0, y: 1.6, z: 0 }, yaw: 0, pitch: 0, fx: {}, groundY: 0, later: (t, fn) => later.push({ t, fn }), onKill: () => { done = true; }, firePool() {}, spawnGhost() {}, dashRefund() {} };
  let t = 0; const dt = 1 / 60; if (coop > 1) m.hp = m.maxHp = hp; const z = WEAPONS[run.loadout[run.slot]].kind === 'melee' ? -2.6 : -6;
  while (!done && t < cap) {
    t += dt; pin(z); AI.refillFort(m, dt, run, n); if (!done && !m.ph && m.hp <= m.maxHp / 2) { m.ph = 1; AR.strip(m, Math.max(0, AR.armorNow(m)) * B.ARMOR.phase2); } mobs.remoteTick(dt, { damageMob: (o, d, q) => damageMob(ctx, o, d, q) }); pin(z);
    tickRun(run, dt); passives(run, dt, false); run.hp = Math.max(run.hp, hp0); tickCombat(cb, dt, { fire: t % 5 < 5 * UPTIME, cycle: false }, ctx);
    for (let i = later.length - 1; i >= 0; i--) if ((later[i].t -= dt) <= 0) { const f = later[i].fn; later.splice(i, 1); f(); }
  }
  return t;
}

export function play(name, diff, seed, { coop = 1 } = {}) {
  const D = DRAFT[name], rng = makeRng(seed * 7919 + 13), run = makeRun(diff, seed), out = []; let lastT = 0; const KPM = { strongest: 85, sensible: 72, blade: 78, random: 62, weakest: 50 }[name];
  for (let n = 0; n < BELLS; n++) {
    const T = (n + 1) * EVERY * 60; run.stage = n;
    let xp = 0; for (let t = lastT; t < T; t += 10) { const C = coeff(t, n, run.D); xp += KPM / 6 * killXp(13, C, run.stats.xpPct ?? 0); }
    if (n) xp += killXp(600, run.C, 0); run.xp += xp; let g = 0; while (run.xp >= xpToNext(run.level)) { run.xp -= xpToNext(run.level); run.level++; g++; }
    for (let i = 0; i < g; i++) draft(run, rng, D, false);
    gear(run, rng, n, false, D); if (n % 2) gear(run, rng, n, false, D);            // reliquaries found on the way
    run.t = T; tickRun(run, 0); run.hp = maxHp(run); lastT = T;
    run.slot = D.slot ?? [1, 2].filter((s) => run.loadout[s] && (s !== 2 || name === 'strongest')).sort((a, b) => dps(run, b) * (b === 2 ? 0.8 : 1) - dps(run, a) * (a === 2 ? 0.8 : 1))[0]; if (name === 'random') run.slot = 1;
    const lvl = run.mobLevel; let hp = BELL.bossHpBase * BELL.bossHpMul * mobHpMul(lvl) * (coop > 1 ? 2 : 1); hp = AI.bossHpAfter(run, hp); if (n % 2 && name === '-') hp *= 2;
    const armor = B.ARMOR ? AR.bossArmor(run) : 0, t = fight(run, rng, { hp, armor, n: 1 });
    out.push({ n, lvl: run.level, w: run.loadout[run.slot], t, dps: dps(run), hp, php: maxHp(run), dmg: 26 * mobDmgMul(lvl) * (B.DIFFICULTIES[diff].bossDmg ?? 1) });
    run.bossDmg = { [run.loadout[run.slot]]: 1 }; temper(run); draft(run, rng, D, true); if (n % 2) draft(run, rng, D, true); gear(run, rng, n + 1, true, D); run.rerolls++;
  }
  return out;
}
if (process.argv[1]?.endsWith('balance.mjs')) {
  const which = process.argv[2] ?? 'requiem', seeds = +(process.argv[3] ?? 3), ds = which === 'all' ? Object.keys(B.DIFFICULTIES) : [which];
  for (const d of ds) {
    console.log(`\n${d}: seconds to kill the boss (median of ${seeds}); last column: how many of its ordinary blows kill you`);
    console.log('build     ' + Array.from({ length: BELLS }, (_, i) => String(i + 1).padStart(6)).join(''));
    for (const name of Object.keys(DRAFT)) {
      const R = Array.from({ length: seeds }, (_, i) => play(name, d, i + 1)), med = (n, k) => R.map((r) => r[n][k]).sort((a, b) => a - b)[Math.floor(seeds / 2)];
      console.log(name.padEnd(10) + Array.from({ length: BELLS }, (_, n) => med(n, 't').toFixed(0).padStart(6)).join('') + `   lv ${med(BELLS - 1, 'lvl')} ${R[0][BELLS - 1].w} blows ${(med(4, 'php') / med(4, 'dmg')).toFixed(1)}→${(med(BELLS - 1, 'php') / med(BELLS - 1, 'dmg')).toFixed(1)}  raw×${(med(BELLS - 1, 'dps') * UPTIME / med(BELLS - 1, 'hp') * 60).toFixed(1)}/min`);
    }
  }
}
