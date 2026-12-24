// Deeds (meta-progress): lifetime achievements kept in localStorage. Each one unlocks a sidegrade for the Armoury: another first revolver,
// another first blade, or a keepsake (one starting relic / two extra rerolls). Nothing here raises raw power over the default loadout's tier.
import { WEAPONS } from '../data/weapons.js';

export const META_KEY = 'lastbell.meta.v1';
export const DEEDS = [
  { id: 'first',   name: 'First Blood',        text: 'Slay 200 foes in total',              get: (m) => m.kills, need: 200,   give: { blade: 'daggers' } },
  { id: 'bell',    name: 'Bell-Ringer',        text: 'Slay your first boss',                get: (m) => m.bosses, need: 1,    give: { blade: 'maul' } },
  { id: 'nails',   name: 'Nailed Shut',        text: 'Slay 25 elites in total',             get: (m) => m.elites, need: 25,   give: { gun: 'hexnail' } },
  { id: 'survive', name: 'Long Night',         text: 'Survive 15 minutes in one run',       get: (m) => m.bestTime, need: 900, give: { keep: 'chalice' } },
  { id: 'combo',   name: 'Massacre',           text: 'Reach a ×50 combo',                   get: (m) => m.bestCombo, need: 50, give: { keep: 'blink' } },
  { id: 'vows',    name: 'True to Your Word',   text: 'Keep 5 vows in total',                get: (m) => m.vows, need: 5,      give: { keep: 'rerolls' } },
  { id: 'cov',     name: 'Sworn',              text: 'Complete a covenant (5 cards)',       get: (m) => m.covenants, need: 1, give: { keep: 'opus' } },
  { id: 'bosses',  name: 'Absolver',           text: 'Slay 10 bosses in total',             get: (m) => m.bosses, need: 10,   give: { blade: 'waveblade' } },
  { id: 'hit',     name: 'Hammer of Heaven',   text: 'Land a hit of 10,000 damage',         get: (m) => m.topHit, need: 10000, give: { keep: 'judgement' } },
  { id: 'horde',   name: 'Butcher of the Horde', text: 'Slay 5,000 foes in total',          get: (m) => m.kills, need: 5000,  give: { blade: 'twinkatana' } },
  { id: 'travel',  name: 'Pilgrim',            text: 'Reach the third location in one run', get: (m) => m.bestLocs, need: 2, give: { keep: 'missiles' } },
  { id: 'damn',    name: 'Damned and Proud',   text: 'Slay 3 bosses in one Damnation run',  get: (m) => m.damnBosses, need: 3, give: { keep: 'singular' } },
];
const ZERO = { kills: 0, bosses: 0, elites: 0, vows: 0, covenants: 0, bestTime: 0, bestCombo: 0, topHit: 0, bestLocs: 0, damnBosses: 0, runs: 0, time: 0, damage: 0, deaths: 0, chests: 0, byType: {}, killers: {}, byWeapon: {}, done: [], pick: { gun: 'sayo', blade: 'katana', keep: 'none' } };
export function loadMeta(storage) {
  let m = null; try { m = JSON.parse(storage.getItem(META_KEY) || 'null'); } catch { /* broken save: start clean */ }
  const out = { ...ZERO, ...(m && typeof m === 'object' ? m : {}) };
  out.done = Array.isArray(m?.done) ? [...m.done] : []   /* never hand out ZERO's own array */; out.pick = { ...ZERO.pick, ...(out.pick ?? {}) };
  for (const k of ['byType', 'killers', 'byWeapon']) out[k] = { ...(m?.[k] ?? {}) };
  if (m && m.time === undefined) backfill(out, storage);
  return out;
}
// Profiles from before 0.17 kept fewer totals: take what the run history still remembers
function backfill(m, storage) {
  let h = []; try { h = JSON.parse(storage.getItem('lastbell.history.v1') || '[]'); } catch { /* no history */ }
  if (Array.isArray(h)) for (const r of h) total(m, { t: r.time, damageDealt: r.damage, chests: r.chests, killsByType: r.killsByType }, r.outcome, r.cause);
}
const addAll = (to, from) => { for (const k in from ?? {}) to[k] = (to[k] ?? 0) + from[k]; };
function total(m, run, outcome, cause) {
  m.time += run.t ?? 0; m.damage += run.damageDealt ?? 0; m.chests += run.chests ?? 0; addAll(m.byType, run.killsByType); addAll(m.byWeapon, run.killsByWeapon);
  if (outcome === 'fallen') { m.deaths++; if (cause) m.killers[cause] = (m.killers[cause] ?? 0) + 1; }
}
export function saveMeta(storage, m) { try { storage.setItem(META_KEY, JSON.stringify(m)); } catch { /* storage full / private mode */ } }

/** A vigil touched by the Trials earns nothing: no history, no deeds, no totals. Anything that pays out (coins, souls) must ask here. */
export const counts = (run) => !run.tested;
/** Fold a finished run into the lifetime totals; returns the deeds it completed. */
export function recordRun(m, run, outcome = 'abandoned') {
  if (!counts(run)) return [];
  total(m, run, outcome, run.lastHitBy);
  m.runs++; m.kills += run.kills; m.bosses += run.bossKills ?? 0; m.elites += run.elites ?? 0; m.vows += run.vowsKept ?? 0;
  m.covenants += Object.values(run.cov ?? {}).filter((t) => t >= 2).length;
  m.bestTime = Math.max(m.bestTime, run.t); m.bestCombo = Math.max(m.bestCombo, run.bestCombo ?? 0, run.comboNow ?? 0);
  m.topHit = Math.max(m.topHit, run.topHit); m.bestLocs = Math.max(m.bestLocs, run.locsVisited ?? 0);
  if (run.D >= 3) m.damnBosses = Math.max(m.damnBosses, run.bossKills ?? 0);
  const fresh = DEEDS.filter((d) => !m.done.includes(d.id) && d.get(m) >= d.need);
  m.done.push(...fresh.map((d) => d.id)); return fresh;
}
/** guns: what the wallet has bought (wallet.js). */
export function unlocked(m, kind, guns = []) {
  const base = { gun: ['sayo'], blade: ['katana'], keep: ['none'] }[kind];
  const mine = kind === 'keep' ? [] : guns.filter((id) => WEAPONS[id]?.slot === (kind === 'gun' ? 1 : 2));
  return [...new Set([...base, ...DEEDS.filter((d) => d.give[kind] && m.done.includes(d.id)).map((d) => d.give[kind]), ...mine])];
}
/** Apply the Armoury choice to a fresh run (locked or unknown picks fall back to the default). */
export function applyArmoury(run, m, guns = []) {
  const ok = (kind) => (unlocked(m, kind, guns).includes(m.pick[kind]) ? m.pick[kind] : unlocked(m, kind, guns)[0]);
  const gun = ok('gun'), blade = ok('blade'), keep = ok('keep');
  run.loadout[1] = gun; run.loadout[2] = blade; run.owned[1] = [gun]; run.owned[2] = [blade];
  if (keep === 'rerolls') run.rerolls += 2; else if (keep !== 'none') run.relic = keep;
}
