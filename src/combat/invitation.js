// The Last Invitation belongs to slot I only. It replaces R1/E, NOT the dash, relic or sword art.
// Tuning: no extra wave damage or healing, only +2 petals on at most 8 already marked living bodies.
import { DUEL, plant } from './judge.js';
import { FLIGHT } from './ascent.js';

export const INVITATION = Object.freeze({ id: 'invitation', name: 'The Last Invitation', icon: '❀', petals: 2, maxTargets: 8, minBonusInterval: 0.65 });
export const waveArt = (run) => ({ sayonara: INVITATION, victoria: FLIGHT })[run?.loadout?.[1]] ?? null;   // what stands in the place of the wave

/** Work on the actual marked root body, not its linked boss parts; pooled generations must match. */
export function inviteMarked(marks, struck, player) {
  if (!marks?.map || !struck) return [];
  const seen = new Set(), targets = [];
  for (const hit of struck) {
    const m = hit.linkTo ?? hit, k = marks.map.get(m);
    if (seen.has(m) || !m.active || m.hidden || m.state === 'dead' || m.state === 'spawn' || !k || k.gen !== (m.gen ?? 0) || k.n <= 0 || k.n >= DUEL.max) continue;
    seen.add(m); targets.push(m);
  }
  // Nearest first, deterministic even when the director's grid changes ordering.
  targets.sort((a, b) => ((a.x - player.x) ** 2 + (a.z - player.z) ** 2) - ((b.x - player.x) ** 2 + (b.z - player.z) ** 2) || (a.i ?? 0) - (b.i ?? 0));
  targets.length = Math.min(targets.length, INVITATION.maxTargets);
  for (const m of targets) plant(marks, m, INVITATION.petals);
  return targets;
}
