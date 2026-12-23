// Errands of the dead: taken at a Restless Grave, each a short chain of steps with places to go. run.quest is plain data (saved, mirrored in co-op).
// Step kinds: hold (stand in the circle until it fills), touch (visit every point), slay (kill the marked), count (kill anything, `need` of them).
export const QUESTS = {
  vigil:  { name: 'A Vigil for the Dead', give: 'chest', t: 95, steps: [{ kind: 'hold', n: 1, r: 7, lo: 12, hi: 26, secs: 24, raid: 5, text: 'HOLD THE CIRCLE' }] },
  saint:  { name: 'The Scattered Saint',  give: 'card',  t: 120, steps: [{ kind: 'touch', n: 5, r: 2.4, lo: 12, hi: 42, text: 'GATHER THE BONES' }, { kind: 'hold', n: 1, r: 3, home: true, secs: 2.5, raid: 0, text: 'RETURN THEM TO THE GRAVE' }] },
  names:  { name: 'Three Names',          give: 'chest', t: 130, steps: [{ kind: 'slay', n: 3, r: 3, lo: 18, hi: 40, text: 'SLAY THE NAMED' }] },
  flame:  { name: 'Carry the Flame',      give: 'card',  t: 70, frail: 4, steps: [{ kind: 'touch', n: 1, r: 2.6, lo: 12, hi: 22, text: 'TAKE THE FLAME' }, { kind: 'touch', n: 1, r: 2.6, lo: 26, hi: 40, text: 'CARRY IT TO THE BRAZIER · WOUNDS SNUFF IT' }, { kind: 'touch', n: 1, r: 2.6, lo: 26, hi: 40, text: 'ONE MORE BRAZIER' }] },
  seals:  { name: 'Break the Seals',      give: 'chest', t: 120, steps: [{ kind: 'hold', n: 4, r: 3, lo: 12, hi: 38, secs: 2.2, burst: 5, text: 'BREAK THE SEALS' }] },
  tithe:  { name: 'The Blood Tithe',      give: 'card',  t: 50, steps: [{ kind: 'count', need: 40, grow: 8, text: 'PAY IN BLOOD' }] },
  road:   { name: 'The Pilgrim Road',     give: 'relic', t: 60, steps: [{ kind: 'touch', n: 6, r: 2.8, lo: 10, hi: 20, chain: true, text: 'WALK THE ROAD' }] },
};
export const QUEST = { first: 55, every: 85 };
export const stepOf = (Q) => QUESTS[Q.id].steps[Q.step];

// spot(x, z, lo, hi, angle, avoid) → {x, y, z}
function lay(Q, ctx) {
  const s = stepOf(Q), P = ctx.player; Q.pts = []; Q.n = 0; Q.need = s.kind === 'count' ? s.need + s.grow * ctx.run.stage : 0;
  const a0 = ctx.rng.next() * 6.283; let from = P;
  if (s.home) Q.pts.push({ ...Q.home, k: 0, r: s.r });
  else for (let i = 0; i < (s.n ?? 0); i++) { const p = ctx.spot(from.x, from.z, s.lo, s.hi, s.chain ? a0 + (ctx.rng.next() - 0.5) * 2 : a0 + (i / s.n) * 6.283, Q.pts); Q.pts.push({ x: p.x, y: p.y, z: p.z, k: 0, r: s.r }); if (s.chain) from = p; }
}
export function takeQuest(run, id, home, ctx) { const Q = run.quest = { id, step: 0, t: QUESTS[id].t, home, pts: [], n: 0, need: 0, raid: 0 }; lay(Q, ctx); return Q; }
export const nextQuestId = (run, rng) => rng.pick(Object.keys(QUESTS).filter((k) => k !== run.lastQuest));
/** Points still to be dealt with now: a chain shows only its next one. */
export function openPts(Q) { const left = Q.pts.filter((p) => p.k < 1); return stepOf(Q).chain ? left.slice(0, 1) : left; }

// ctx: { run, rng, players, player, spot, named(i, pt) → alive mob {x,z} or null (spawns it the first time), raid(pt, n), sync(), done(won) }
export function tickQuest(run, dt, ctx) {
  const Q = run.quest; if (!Q) return;
  const D = QUESTS[Q.id], s = stepOf(Q); let ch = false;
  if ((Q.t -= dt) <= 0) { ctx.done(false); return; }
  if (s.kind === 'hold' || s.kind === 'touch') for (const p of openPts(Q)) {
    if (!ctx.players.some((o) => Math.hypot(o.x - p.x, o.z - p.z) < p.r && o.y - p.y < 5)) continue;
    const k0 = p.k; p.k = Math.min(1, s.kind === 'touch' ? 1 : p.k + dt / s.secs);
    if (s.raid && (Q.raid -= dt) <= 0) { Q.raid = 5; ctx.raid(p, s.raid + run.stage); }
    if (p.k >= 1) { ctx.mark(p); if (s.burst) ctx.raid(p, s.burst + run.stage); }
    if (p.k >= 1 || Math.floor(k0 * 12) !== Math.floor(p.k * 12)) ch = true;
  }
  if (s.kind === 'slay') Q.pts.forEach((p, i) => { if (p.k >= 1) return; const m = ctx.named(i, p); if (m) { p.x = m.x; p.y = m.y; p.z = m.z; } else { p.k = 1; ch = true; ctx.mark(p); } });
  if (s.kind === 'count' ? Q.n >= Q.need : Q.pts.every((p) => p.k >= 1)) {
    if (++Q.step >= D.steps.length) { ctx.done(true); return; }
    lay(Q, ctx); ch = true; ctx.step(Q);
  }
  if (ch) ctx.sync();
}
export function questHurt(run) { const f = QUESTS[run.quest?.id]?.frail; if (f && run.quest.step > 0) run.quest.t -= f; }
export function questKill(run) { const Q = run.quest; if (Q && stepOf(Q).kind === 'count') Q.n++; }
export function questLine(Q) {
  const s = stepOf(Q), done = Q.pts.filter((p) => p.k >= 1).length;
  if (s.kind === 'count') return { text: s.text, n: `${Math.min(Q.n, Q.need)} / ${Q.need}`, k: Q.n / Q.need };
  if (s.kind === 'hold' && Q.pts.length === 1) return { text: s.text, n: `${Math.round(Q.pts[0].k * 100)}%`, k: Q.pts[0].k };
  return { text: s.text, n: `${done} / ${Q.pts.length}`, k: done / Q.pts.length };
}
