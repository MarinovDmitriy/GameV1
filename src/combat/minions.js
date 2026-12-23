// The Summoner's side of the numbers: how many blood-eyes, how long, how hard. Pure, so tests and the HUD read the same truth as the game.
import { playerDmgMul } from '../progression/xp.js';
import { omenK } from '../progression/omens.js';
export const MINION = { base: 5, cap: 16, life: 15, cd: 0.8, dmg: 5.8, perLevel: 0.07, own: 5, splash: 0.6 };   // own: seconds between eyes that open by themselves; perLevel: eyes have no weapon tiers to climb, so they grow with you instead
export const SUMMON_STATS = ['ghostChance', 'minionMax', 'minionDmg', 'minionRate', 'minionLife', 'minionBlast', 'minionBurst'];
export function minionStats(run) {
  const s = run.stats, oath = s.cursed_shepherd ?? 0;
  return {
    on: !!oath || SUMMON_STATS.some((k) => s[k] > 0),
    max: Math.min(MINION.cap, MINION.base + (s.minionMax ?? 0) + 2 * oath),
    life: MINION.life + (s.minionLife ?? 0),
    cd: MINION.cd / (1 + (s.minionRate ?? 0)),
    dmg: MINION.dmg * (1 + MINION.perLevel * run.level) * playerDmgMul(run.level) * (1 + (s.dmgPct ?? 0)) * (1 + (s.minionDmg ?? 0)) * (1 + 1.2 * oath) * omenK(run, 'dmg'),
    blast: s.minionBlast ?? 0, burst: s.minionBurst ?? 0,
  };
}
