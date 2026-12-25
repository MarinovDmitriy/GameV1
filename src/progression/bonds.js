// Bonds (v0.28): every weapon belongs to one card family. Holding 3 / 5 different cards of that family (the covenant thresholds) awakens the weapon's
// own trait; and the weapon that hurts bosses the most grows a little (temper). `forge` returns the weapon as it is right now.
import { WEAPONS } from '../data/weapons.js';
import { COV_AT, covCount } from './covenants.js';

export const BONDS = {
  sayo:      { f: 'powder',    t: [{ give: { knell: 4 }, text: 'the death knell hits for ×4' }, { give: { knellPierce: true }, text: 'the knell is always a crit and goes through everyone' }] },
  sayonara:  { f: 'eye',    t: [{ give: { farewell: { below: 0.45 } }, text: 'the farewell begins below 45% HP' }, { give: { farewell: { mul: 1.8 } }, text: 'the farewell hits for +80%' }] },
  rail:      { f: 'eye',    t: [{ give: { charge: { t: 0.55 } }, text: 'charges in 0.55 s' }, { give: { charge: { mul: 4.2 } }, text: 'a full charge hits for ×4.2' }] },
  absolver:  { f: 'rust',   t: [{ give: { nails: { max: 5 }, tear: 2 }, text: 'the 5th hit carries out the sentence, every hit tears 2 armor off' }, { give: { nails: { mul: 4.5 }, tear: 4 }, text: 'the sentence hits for 450%, every hit tears 4' }] },
  widow:     { f: 'eye',    t: [{ give: { sting: { every: 3 } }, text: 'every 3rd round is a sure crit' }, { give: { sting: { pierce: true } }, text: 'those rounds go through everyone' }] },
  unburied:  { f: 'blood',  t: [{ give: { feud: { every: 8 } }, text: 'every 8 kills sharpen it' }, { give: { feud: { bite: 45 } }, text: 'the first 45 of the feud bite' }] },
  katana:    { f: 'steel',  t: [{ give: { finisher: { line: 13 } }, text: 'IAIDO cuts a 13 m line' }, { give: { dashCdr: 0.4 }, text: 'every kill brings the next dash 0.4 s closer' }] },
  twinkatana:{ f: 'steel',  t: [{ give: { finisher: { line: 14 } }, text: 'CROSS REQUIEM runs 14 m' }, { give: { finisher: { xcut: 2.1 } }, text: 'the X detonates for +50% more' }] },
  waveblade: { f: 'steel',  t: [{ give: { wave: { range: 42, width: 3.6 } }, text: 'crescents fly 42 m and are wider' }, { give: { wave: { dmg: 1.1 } }, text: 'crescents hit for 110%' }] },
  rifle:     { f: 'rust',   t: [{ give: { pierce: 4, pen: 0.25 }, text: 'goes through five bodies and a quarter of any armor' }, { give: { crescendo: 0.7, pen: 0.5 }, text: '+70% for each body behind, ignores half of any armor' }] },
  sunday:    { f: 'steel',  t: [{ give: { opening: { n: 22 } }, text: 'the opening lasts 22 rounds' }, { give: { opening: { mul: 2.4 } }, text: 'the opening hits for ×2.4' }] },
  shotgun:   { f: 'bone',   t: [{ give: { push: { d: 3.4, range: 12 }, pellets: 9 }, text: 'one more pellet, throws them back further' }, { give: { pellets: 11, plate: { hit: 0.006, cap: 0.15 } }, text: 'three more pellets; every hit plates you with barrier' }] },
  maul:      { f: 'bone',   t: [{ give: { quake: { r: 7 } }, text: 'the shockwave reaches 7 m' }, { give: { quake: { dmg: 0.85 }, plate: { hit: 0.015, cap: 0.2 } }, text: 'it hits for 85%, and every hit plates you with barrier' }] },
  skullmg:   { f: 'bone',   t: [{ give: { feast: { max: 16 } }, text: 'feast stacks up to +64%' }, { give: { wallKill: { hit: 0.03, cap: 0.3 } }, text: 'every kill gives 3% of your max HP as barrier' }] },
  crossbow:  { f: 'rust',   t: [{ give: { pin: 1.5, tear: 6 }, text: 'pins for 1.5 s, every bolt tears 6 armor off' }, { give: { pierce: 5, pinned: 1.4 }, text: 'runs through six bodies, +40% to the pinned' }] },
  pallbearer:{ f: 'bone',   t: [{ give: { plate: { cap: 0.35 } }, text: 'barrier builds up to 35% of max HP' }, { give: { plate: { hit: 0.009 } }, text: 'half as much barrier again per hit' }] },
  cinder:    { f: 'ash',    t: [{ give: { burn: { spread: 8, max: 16 } }, text: 'fire jumps 8 m and stacks to 16' }, { give: { pyre: { r: 4, mul: 3 } }, text: 'burning bodies explode when they die' }] },
  runecannon:{ f: 'ash',    t: [{ give: { blast: { r: 6 } }, text: 'the blast reaches 6 m' }, { give: { blast: { burn: 0.12 } }, text: 'the blast sets everyone on fire' }] },
  victoria:  { f: 'ash',    t: [{ give: { splash: { r: 4.5 }, verdict: { every: 6 } }, text: 'VERDICT every 6th round, wider splash' }, { give: { verdict: { burn: 0.5 } }, text: 'VERDICT sets the whole line on fire' }] },
  autodafe:  { f: 'ash',    t: [{ give: { vsBurn: 1.8, kindle: { every: 3 } }, text: 'every 3rd round ignites, +80% to the burning' }, { give: { pyre: { r: 4, mul: 5 } }, text: 'burning bodies explode when they die' }] },
  doomsday:  { f: 'powder',    t: [{ give: { cluster: { n: 7 } }, text: 'seven bomblets' }, { give: { blast: { r: 7.5, burn: 0.08 } }, text: 'the blast reaches 7.5 m and sets everyone on fire' }] },
  censer:    { f: 'storm',  t: [{ give: { chain: { jumps: 7 } }, text: 'leaps to seven more bodies' }, { give: { chain: { home: true } }, text: 'the bolt comes back and strikes the first body again' }] },
  smg:       { f: 'powder',  t: [{ give: { splinter: { p: 0.35, n: 3 } }, text: 'one hit in three splinters, into three neighbours' }, { give: { splinter: { mul: 1, p: 0.5 } }, text: 'every second hit splinters, at full damage' }] },
  organ:     { f: 'storm',  t: [{ give: { spin: { t: 0.6 } }, text: 'spins up in 0.6 s' }, { give: { thunder: { every: 40, mul: 8, r: 4 } }, text: 'every 40th hit calls down thunder' }] },
  carillon:  { f: 'storm',  t: [{ give: { ricochet: { jumps: 5 } }, text: 'rings on to five more bodies' }, { give: { ricochet: { gain: 1.35 } }, text: '+35% louder with every bounce' }] },
  stormcrow: { f: 'storm',  t: [{ give: { thunder: { every: 10 } }, text: 'thunder every 10th hit' }, { give: { thunder: { mul: 7.5, r: 5 } }, text: 'thunder hits for ×7.5 across 5 m' }] },
  vesper:    { f: 'shadow', t: [{ give: { ambush: { above: 0.7 } }, text: 'ambush works above 70% HP' }, { give: { ambush: { dash: 1.5 } }, text: 'for 1.5 s after a dash every hit is an ambush' }] },
  daggers:   { f: 'shadow', t: [{ give: { finisher: { flurry: 7 } }, text: 'a flurry of seven' }, { give: { dashCdr: 0.35 }, text: 'every kill brings the next dash 0.35 s closer' }] },
  chakram:   { f: 'shadow', t: [{ give: { thrown: { range: 26 } }, text: 'rings fly 26 m' }, { give: { thrown: { home: 1.6 } }, text: 'returning rings cut for +60%' }] },
  harpoon:   { f: 'rust',   t: [{ give: { pierce: 5, pen: 0.35 }, text: 'runs six bodies through, ignores a third of any armor' }, { give: { skillCdr: 0.3, tear: 10 }, text: 'tears 10 armor off a hit; every kill takes 0.3 s off your relic' }] },
  digger:    { f: 'shadow', t: [{ give: { skillCdr: 0.25 }, text: 'every kill takes 0.25 s off your relic' }, { give: { dashCdr: 0.2 }, text: 'and 0.2 s off your dash' }] },
  // blood and brood: the most modest gifts, they already carry whole builds
  reaper:    { f: 'blood',  t: [{ give: { harvest: { below: 0.23 } }, text: 'harvests below 23% HP' }, { give: { harvest: { over: 0.15 } }, text: 'healing you have no room for becomes barrier, up to 15% of max HP' }] },
  nocturne:  { f: 'blood',  t: [{ give: { finisher: { rift: { r: 8 } } }, text: 'the rift erupts 8 m wide' }, { give: { finisher: { rift: { drink: 0.0056 } } }, text: 'every body the rift takes heals 0.6% HP, five at most' }] },
  beam:      { f: 'blood',  t: [{ give: { focus: { t: 1.4 } }, text: 'reaches full heat in 1.4 s' }, { give: { focus: { drink: 0.00042 } }, text: 'at full heat it feeds you a little' }] },
  butcher:   { f: 'powder',  t: [{ give: { drink: { range: 9 } }, text: 'drinks from 9 m away' }, { give: { pellets: 11 }, text: 'three more pellets' }] },
  martyr:    { f: 'blood',  t: [{ give: { tithe: { back: 0.055 } }, text: 'a kill gives back 5.5% HP' }, { give: { pierce: 99 }, text: 'goes through everyone' }] },
  hexnail:   { f: 'brood',  t: [{ give: { nails: { mul: 4.5 } }, text: 'the hex hits for 450%' }, { give: { nails: { hatch: 5 } }, text: 'the hex hatches a blood-eye, once in 5 s' }] },
  flail:     { f: 'brood',  t: [{ give: { brand: { per: 0.1 } }, text: 'brands bite for 10% each' }, { give: { brand: { max: 7 } }, text: 'up to seven brands' }] },
  midwife:   { f: 'brood',  t: [{ give: { hatch: { every: 14 } }, text: 'a blood-eye every 14 kills' }, { give: { bite: { v: 0.12 } }, text: 'the bitten take 12% more from you' }] },
  locust:    { f: 'brood',  t: [{ give: { swarm: { every: 7 } }, text: 'a locust every 7th hit' }, { give: { swarm: { mul: 2 } }, text: 'locusts bite for ×2' }] },
};
export const bondFamily = (id) => BONDS[id]?.f ?? null;
/** Cards of the weapon's family you hold and how many of its two gifts are awake. */
export function bondOf(run, id) {
  const B = BONDS[id]; if (!B) return { n: 0, tier: 0 };
  const n = covCount(run.stacks ?? {}, B.f); return { n, tier: COV_AT.filter((k) => n >= k).length };
}

// Temper: a favourite keeps up, it does not take over. Every second boss a weapon leads on makes it grow, three times at most; the better the weapon, the smaller the step.
export const TEMPER = { every: 2, max: 3, step: [0.15, 0.15, 0.15, 0.12, 0.08, 0.08] };
// The guns wake with the bosses: you keep the one you walked in with, so it grows with the vigil. `power` is what a tier really does (measured), and the vigil
// moves from tier 1 to tier 4 over four bosses; k < 1 leaves the better gun an edge (about a third between the first revolver and the best).
export const WAKE = { power: [1, 1.25, 1.9, 2.5, 3.1, 3.1], from: 1, per: 0.75, k: 0.75, full: 4 };
export function wakeMul(tier, stage = 0) { const P = WAKE.power, x = Math.min(P.length - 1, WAKE.from + WAKE.per * Math.max(0, stage)), i = Math.floor(x), v = P[i] + (x - i) * ((P[i + 1] ?? P[i]) - P[i]); return (v / P[tier]) ** WAKE.k; }
export const temperMul = (tier, n = 0) => 1 + TEMPER.step[tier] * Math.min(TEMPER.max, n);
/** A boss fell: the weapon that hurt it most takes the credit. Returns its id when that made it grow, else null. */
export function temper(run) {
  const d = run.bossDmg ?? {}, id = Object.keys(d).filter((k) => WEAPONS[k]).sort((a, b) => d[b] - d[a])[0] ?? run.loadout[run.slot];
  run.bossDmg = {}; if (!id || !WEAPONS[id]) return null;
  run.temper ??= {}; run.temperWins ??= {}; if ((run.temper[id] ?? 0) >= TEMPER.max) return null;
  if ((run.temperWins[id] = (run.temperWins[id] ?? 0) + 1) < TEMPER.every) return null;
  run.temperWins[id] = 0; run.temper[id] = (run.temper[id] ?? 0) + 1; return id;
}

const merge = (a, b) => { const o = { ...a }; for (const k in b) o[k] = b[k] && typeof b[k] === 'object' ? merge(o[k] ?? {}, b[k]) : b[k]; return o; };
const cache = new Map();
/** The weapon as it is in this run's hands: base + awakened bonds + temper + how far the vigil has woken it. Cached: same state, same object. */
export function forge(run, id) {
  const { tier } = bondOf(run, id), n = run.temper?.[id] ?? 0, S = Math.min(WAKE.full, run.stage ?? 0), key = `${id}|${tier}|${n}|${S}`;
  let w = cache.get(key);
  if (!w) {
    w = { ...WEAPONS[id], id }; for (let k = 0; k < tier; k++) w = merge(w, BONDS[id].t[k].give);
    w.dmg = WEAPONS[id].dmg * temperMul(w.tier, n) * wakeMul(w.tier, S); cache.set(key, w);
  }
  return w;
}
