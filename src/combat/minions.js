// The blood-eyes: a support class to mix into any build. Few of them, modest fire of their own; what they strike hurts more from YOUR hand.
// How many, how long, how hard. Pure, so tests and the HUD read the same truth as the game.
import { playerDmgMul } from '../progression/xp.js';
import { omenK } from '../progression/omens.js';
export const MINION = { base: 2, cap: 6, oath: 2, life: 15, cd: 0.8, dmg: 5.8, perLevel: 0.07, own: 5, splash: 0.6, mark: 0.06, markT: 4 };   // own: seconds between eyes that open by themselves; perLevel: eyes have no weapon tiers to climb, so they grow with you instead; mark: extra damage a struck foe takes from everything but the eyes
export const SUMMON_STATS = ['ghostChance', 'minionMax', 'minionDmg', 'minionRate', 'minionMark', 'minionBlast', 'minionWard'];
export function minionStats(run) {
  const s = run.stats, oath = s.cursed_shepherd ?? 0;
  return {
    on: !!oath || SUMMON_STATS.some((k) => s[k] > 0),
    max: Math.min(MINION.cap, MINION.base + (s.minionMax ?? 0)) + MINION.oath * Math.min(1, oath),
    life: MINION.life, mark: MINION.mark + (s.minionMark ?? 0), ward: s.minionWard ?? 0,
    cd: MINION.cd / (1 + (s.minionRate ?? 0)),
    dmg: MINION.dmg * (1 + MINION.perLevel * run.level) * playerDmgMul(run.level) * (1 + (s.dmgPct ?? 0)) * (1 + (s.minionDmg ?? 0)) * (1 + 1.2 * oath) * Math.sqrt(omenK(run, 'dmg')),   // bargains and omens reach the eyes only in part
    blast: s.minionBlast ?? 0,
  };
}
