// The saved vigil: one solo run in localStorage, written every few seconds and picked up from the title ("Continue").
// Pure: the game hands over plain state (main.js packs / applies it), this file stores it and refuses anything broken.
// Living foes are not stored (the director sends new ones); a boss fight never is: you come back to before the Bell was rung.
import { makeRun } from './run.js';
import { WEAPONS, SLOTS } from '../data/weapons.js';
import { DIFFICULTIES } from '../data/balance.js';
import { RELICS } from './relics.js';
import { PACTS } from './pacts.js';
import { QUESTS } from './quests.js';
import { RITES } from '../world/rites.js';

export const SAVE_KEY = 'lastbell.save.v1';
const DROP = new Set(['burstBuf', 'burstIdx', 'newDeeds', 'omen']);   // scratch buffers and things rebuilt on load

/** Deep copy of plain data only (numbers, strings, booleans, arrays, plain objects); everything else is left out. */
export function plain(v) {
  if (v === null || typeof v === 'string' || typeof v === 'boolean') return v;
  if (typeof v === 'number') return Number.isFinite(v) ? v : undefined;
  if (Array.isArray(v)) return v.map((x) => plain(x) ?? null);
  if (typeof v !== 'object' || Object.getPrototypeOf(v) !== Object.prototype) return undefined;
  const o = {}; for (const k in v) { const x = plain(v[k]); if (x !== undefined) o[k] = x; } return o;
}
export function packRun(run) { const r = {}; for (const k in run) if (!DROP.has(k)) { const x = plain(run[k]); if (x !== undefined) r[k] = x; } return r; }

/** Rebuild a run from saved data over a fresh one, so fields added by later versions keep their defaults. Null if it cannot be played. */
export function unpackRun(r) {
  if (!r || typeof r !== 'object' || !DIFFICULTIES[r.difficulty] || !(r.hp > 0) || !(r.t >= 0) || !(r.level >= 1)) return null;
  const run = makeRun(r.difficulty, r.seed >>> 0);
  for (const k in r) if (!DROP.has(k) && !(r[k] === null && run[k] !== null && run[k] !== undefined) && (run[k] == null || typeof run[k] === typeof r[k])) run[k] = r[k];
  if (run.owned?.[3] || run.loadout?.[3]) {   // a vigil from the days of three slots: heavy guns moved in with the revolvers, the heavy one stays in the hand
    run.owned = { 1: [...new Set([...(run.owned[1] ?? []), ...(run.owned[3] ?? [])])], 2: run.owned[2] ?? [] }; const heavy = run.loadout[3];
    run.loadout = { 1: WEAPONS[heavy] ? heavy : run.loadout[1], 2: run.loadout[2] }; if (run.slot === 3) run.slot = 1;
  }
  delete run.loadout[3]; delete run.owned[3];
  for (const s of SLOTS) {   // a weapon that no longer exists quietly disappears
    run.owned[s] = (run.owned[s] ?? []).filter((id) => WEAPONS[id]?.slot === s);
    if (WEAPONS[run.loadout[s]]?.slot !== s) run.loadout[s] = run.owned[s][0] ?? null;
  }
  if (run.stats?.slotDmg3) { run.stats.slotDmg1 = (run.stats.slotDmg1 ?? 0) + run.stats.slotDmg3; delete run.stats.slotDmg3; }   // two hands now: firearms and blades
  if (run.stats) delete run.stats.hoard;
  const base = makeRun(r.difficulty);
  for (const s of SLOTS) if (!run.loadout[s]) { run.loadout[s] = base.loadout[s]; run.owned[s] = [base.loadout[s]]; }
  if (!run.loadout[run.slot]) run.slot = 1;
  if (run.wager && !(WEAPONS[run.wager.id]?.slot === run.wager.slot && run.wager.need > 0)) run.wager = null;
  run.pacts = (Array.isArray(run.pacts) ? run.pacts : []).filter((id) => PACTS[id]);
  if (run.quest && !(QUESTS[run.quest.id]?.steps[run.quest.step] && Array.isArray(run.quest.pts))) run.quest = null;
  if (run.rite && !(RITES[run.rite.id] && Array.isArray(run.rite.zones))) run.rite = null;
  if (run.relic && !RELICS[run.relic]) run.relic = null;
  return run;
}

export function writeSave(storage, data) { try { storage.setItem(SAVE_KEY, JSON.stringify({ v: 1, ...data })); return true; } catch { return false; } }
export function clearSave(storage) { try { storage.removeItem(SAVE_KEY); } catch { /* storage blocked */ } }
/** The saved vigil with its run rebuilt, or null (none / broken / from an unknown version). */
export function loadSave(storage, locations = 8) {
  try {
    const d = JSON.parse(storage.getItem(SAVE_KEY) || 'null'); if (d?.v !== 1) return null;
    const run = unpackRun(d.run); if (!run || !Number.isInteger(d.loc) || d.loc < 0 || d.loc >= locations) return null;
    return { ...d, run };
  } catch { return null; }
}
