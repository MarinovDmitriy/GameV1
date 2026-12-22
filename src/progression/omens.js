// Omens: every few minutes the night does something out of the ordinary. The host (or solo player) rolls them; a co-op client only mirrors
// the effect table (run.omen) and the banner. Effects are plain multipliers read from run.omen.K, so an expired omen leaves nothing behind.
export const OMENS = {
  moon:     { name: 'Blood Moon',       t: 40, color: '#ff3048', text: 'TWICE THE DAMNED · TWICE THE EXPERIENCE', K: { credit: 2, xp: 2 } },
  gilded:   { name: 'The Gilded Hour',  t: 40, color: '#ffd77a', text: 'RELIQUARIES FALL FAR MORE OFTEN', K: { chest: 6 } },
  witching: { name: 'The Witching Hour', t: 35, color: '#a878ff', text: 'WAVE, SANDEVISTAN AND RELIC RECOVER THREE TIMES FASTER', K: { cd: 3 } },
  glass:    { name: 'The Glass Vigil',  t: 35, color: '#bfe4ff', text: 'YOU DEAL DOUBLE · YOU TAKE HALF AGAIN AS MUCH', K: { dmg: 2, hurt: 1.5 } },
  tempest:  { name: 'Tempest',          t: 35, color: '#8fd8ff', text: 'LIGHTNING HUNTS THE HORDE', K: {} },
  tollkeeper: { name: 'The Tollkeeper', t: 30, color: '#ffc94a', text: 'A GILDED THIEF RUNS WITH THE COLLECTION · CATCH IT', K: {}, hunt: 'thief' },
  hunt:     { name: 'The Wild Hunt',    t: 60, color: '#ff7a2a', text: 'CHAMPIONS HAVE YOUR SCENT · SLAY THEM ALL FOR A RELIQUARY', K: {}, hunt: 'pack' },
};
export const OMEN = { first: 110, every: [150, 200] };
export const omenK = (run, k) => run.omen?.K?.[k] ?? 1;
export function makeOmens() { return { next: OMEN.first, last: null, tick: 0, marks: [] }; }
export function setOmen(run, id, t) { run.omen = id ? { id, t: t ?? OMENS[id].t, K: OMENS[id].K } : null; }

// ctx: { rng, ok(), start(id) → marks?, end(id, done), strike() }.  marks = [[mob, gen], ...] for the hunts
export function tickOmens(S, dt, run, ctx) {
  const O = run.omen;
  if (O) {
    O.t -= dt;
    if (O.id === 'tempest' && (S.tick -= dt) <= 0) { S.tick = 0.3; ctx.strike(); }
    const won = S.marks.length > 0 && S.marks.every(([m, gen]) => !m.active || m.gen !== gen || m.state === 'dead');
    if (won || O.t <= 0) { const id = O.id, marks = S.marks; S.marks = []; setOmen(run, null); ctx.end(id, won, marks); }
    return;
  }
  if ((S.next -= dt) > 0) return;
  if (!ctx.ok()) { S.next = 8; return; }   // never over a boss or the holdout
  S.next = ctx.rng.range(...OMEN.every); S.tick = 0;
  const id = ctx.rng.pick(Object.keys(OMENS).filter((k) => k !== S.last)); S.last = id;
  setOmen(run, id); S.marks = ctx.start(id) ?? [];
}
