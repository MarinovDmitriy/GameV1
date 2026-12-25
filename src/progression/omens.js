// Omens: every few minutes the night does something out of the ordinary. The host (or solo player) rolls them; a co-op client only mirrors
// the effect table (run.omen) and the banner. Effects are plain multipliers read from run.omen.K, so an expired omen leaves nothing behind.
import { PACTS } from './pacts.js';
export const OMENS = {
  moon:     { name: 'Blood Moon',       t: 40, color: '#ff3048', text: 'TWICE THE DAMNED · TWICE THE EXPERIENCE', K: { credit: 2, xp: 2 } },
  gilded:   { name: 'The Gilded Hour',  t: 40, color: '#ffd77a', text: 'RELIQUARIES FALL FAR MORE OFTEN', K: { chest: 6 } },
  witching: { name: 'The Witching Hour', t: 35, color: '#a878ff', text: 'WAVE, SANDEVISTAN AND RELIC RECOVER THREE TIMES FASTER', K: { cd: 3 } },
  glass:    { name: 'The Glass Vigil',  t: 35, color: '#bfe4ff', text: 'YOU DEAL DOUBLE · YOU TAKE HALF AGAIN AS MUCH', K: { dmg: 2, hurt: 1.5 } },
  tempest:  { name: 'Tempest',          t: 35, color: '#8fd8ff', text: 'LIGHTNING HUNTS THE HORDE', K: {}, beat: 0.3 },
  tollkeeper: { name: 'The Tollkeeper', t: 30, color: '#ffc94a', text: 'A GILDED THIEF RUNS WITH THE COLLECTION · CATCH IT', K: {}, hunt: 'thief' },
  hunt:     { name: 'The Wild Hunt',    t: 60, color: '#ff7a2a', text: 'CHAMPIONS HAVE YOUR SCENT · SLAY THEM ALL FOR A RELIQUARY', K: {}, hunt: 'pack' },
  crows:    { name: 'Feast of Crows',   t: 35, color: '#d0142a', text: 'EVERY KILL CLOSES YOUR WOUNDS', K: { leech: 0.018, credit: 1.4 } },
  stars:    { name: 'Falling Stars',    t: 28, color: '#cfe0ff', text: 'THE SKY COMES DOWN ON EVERYONE · LEAD THEM UNDER IT', K: { xp: 1.5 }, beat: 0.55 },
  duel:     { name: 'The Pale Duellist', t: 75, color: '#e8e0ff', text: 'ONE CHALLENGER, WORTH AN ARMY · BRING IT DOWN', K: {}, hunt: 'duel' },
  unburied: { name: 'The Unburied',     t: 25, color: '#b8c890', text: 'THE FLOOR GIVES UP ITS DEAD ALL AROUND YOU', K: { xp: 1.6 }, beat: 1.6 },
  answer:   { name: 'The Answering Bells', t: 30, color: '#ffb03a', text: 'WAVES ROLL OUT OF THE DARK · JUMP THEM, LET THE HORDE DROWN', K: { credit: 1.4 }, beat: 3.1 },
  kin:      { name: 'Night of Kin',     t: 45, color: '#c86a4a', text: 'ONE BROOD HAS THE NIGHT TO ITSELF', K: { credit: 1.3, xp: 1.6 }, kin: ['ghoul', 'imp', 'flayed', 'wraith', 'bloater', 'juggernaut'] },
};
export const OMEN = { first: 110, every: [130, 180] };
/** Product of one multiplier over everything that is on: omen, rite, blessing, pacts. Additive keys (leech, drain, low) use omenSum. */
export function omenK(run, k) {
  let v = (run.omen?.K?.[k] ?? 1) * (run.rite?.K?.[k] ?? 1) * (run.bless?.K?.[k] ?? 1);
  if (run.pacts) for (const id of run.pacts) v *= PACTS[id]?.K[k] ?? 1;
  return v;
}
export function omenSum(run, k) {
  let v = (run.omen?.K?.[k] ?? 0) + (run.rite?.K?.[k] ?? 0) + (run.bless?.K?.[k] ?? 0);
  if (run.pacts) for (const id of run.pacts) v += PACTS[id]?.K[k] ?? 0;
  return v;
}
export function makeOmens() { return { next: OMEN.first, last: null, tick: 0, marks: [] }; }
export function setOmen(run, id, t) { run.omen = id ? { id, t: t ?? OMENS[id].t, K: OMENS[id].K } : null; }

// ctx: { rng, ok(), start(id) → marks?, end(id, done), strike(id) }.  marks = [[mob, gen], ...] for the hunts
export function tickOmens(S, dt, run, ctx) {
  const O = run.omen;
  if (O) {
    O.t -= dt;
    const beat = OMENS[O.id].beat;
    if (beat && (S.tick -= dt) <= 0) { S.tick = beat; ctx.strike(O.id); }
    const won = S.marks.length > 0 && S.marks.every(([m, gen]) => !m.active || m.gen !== gen || m.state === 'dead');
    if (won || O.t <= 0) { const id = O.id, marks = S.marks; S.marks = []; setOmen(run, null); ctx.end(id, won, marks); }
    return;
  }
  if ((S.next -= dt * omenK(run, 'events')) > 0) return;
  if (!ctx.ok()) { S.next = 8; return; }   // never over a boss or the holdout
  S.next = ctx.rng.range(...OMEN.every); S.tick = 0;
  const id = ctx.rng.pick(Object.keys(OMENS).filter((k) => k !== S.last)); S.last = id;
  setOmen(run, id); S.marks = ctx.start(id) ?? [];
}
