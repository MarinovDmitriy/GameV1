// Vows: one personal challenge per location (plus a new one after each boss). Keep it and choose a boss-grade card.
// Every vow is a counter fed by game events; `need` grows a little with each vow kept so late ones stay a challenge.
const once = (f) => (V, e, x) => (f(e, x) ? 1 : 0);
export const VOWS = {
  blade:   { name: 'Vow of the Blade',     text: 'Slay {n} with a blade in hand',            need: 45, ev: once((e, x) => e === 'kill' && x.slot === 2) },
  scent:   { name: 'Vow of Untouched Skin', text: 'Slay {n} in a row without being wounded', need: 35, ev: (V, e) => (e === 'kill' ? 1 : e === 'hurt' ? -V.n : 0) },
  haste:   { name: 'Vow of Slaughter',     text: 'Reach a ×{n} kill combo',                  need: 40, ev: (V, e, x) => (e === 'combo' ? Math.max(0, x.n - V.n) : 0) },
  crown:   { name: 'Vow of Broken Crowns', text: 'Slay {n} elites',                          need: 5,  step: 1, ev: once((e, x) => e === 'kill' && x.elite) },
  frozen:  { name: 'Vow of the Frozen Hour', text: 'Slay {n} during Sandevistan',            need: 25, ev: once((e, x) => e === 'kill' && x.sande) },
  raven:   { name: 'Vow of the Raven',     text: 'Slay {n} while airborne',                  need: 20, ev: once((e, x) => e === 'kill' && x.air) },
  tide:    { name: 'Vow of the Tide',      text: 'Strike {n} foes with Vampiric Wave',       need: 60, ev: (V, e, x) => (e === 'wave' ? x.n : 0) },
  iron:    { name: 'Vow of Heavy Iron',    text: 'Slay {n} with your heavy weapon',          need: 60, ev: once((e, x) => e === 'kill' && x.slot === 3), ok: (run) => !!run.loadout[3] },
  pilgrim: { name: 'Vow of the Pilgrim',   text: 'Finish {n} errands of the dead',           need: 2,  step: 0, ev: once((e) => e === 'quest') },
  rites:   { name: 'Vow of the Place',     text: 'Prevail in {n} rites of this place',       need: 2,  step: 0, ev: once((e) => e === 'rite') },
  hubris:  { name: 'Vow of the Impatient', text: 'Ring the Bell while its boss resists 40% or more', need: 1, step: 0, ev: once((e, x) => e === 'ring' && x.armour >= 0.4) },
  jailer:  { name: 'Vow of the Headsman',  text: 'Slay {n} without leaving the ground',      need: 70, ev: (V, e, x) => (e === 'kill' ? (x.air ? -V.n : 1) : 0) },
  faith:   { name: 'Vow of the Six-Shooter', text: 'Slay {n} with revolvers',                need: 50, ev: once((e, x) => e === 'kill' && x.slot === 1) },
};
export function newVow(run, rng) {
  const ids = Object.keys(VOWS).filter((k) => k !== run.vow?.id && (VOWS[k].ok?.(run) ?? true)), id = rng.pick(ids), v = VOWS[id], k = run.vowsKept ?? 0;
  run.vow = { id, n: 0, need: v.step !== undefined ? v.need + v.step * k : Math.round(v.need * (1 + 0.15 * k)), done: false };
  return run.vow;
}
/** Feed an event; returns true exactly once, when the vow is fulfilled. */
export function vowEvent(run, e, x = {}) {
  const V = run.vow; if (!V || V.done) return false;
  V.n = Math.max(0, Math.min(V.need, V.n + VOWS[V.id].ev(V, e, x)));
  if (V.n < V.need) return false;
  V.done = true; run.vowsKept = (run.vowsKept ?? 0) + 1; return true;
}
export const vowText = (V) => VOWS[V.id].text.replace('{n}', V.need);
