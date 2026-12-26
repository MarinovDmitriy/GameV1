// The two signature guns.
// VICTORIA (Vika's gun): the Cursed Eye. Kills in a row wake it, five times over, and each time it gives more and takes more.
// A miss, a reload or a swap never costs a kill of the row. It melts slowly after a pause, slower than the feud of the Unburied; before a boss it stands still.
//   20 it opens. 40 it drinks, and hides the lower part of the interface. 60 it hides all of it; a longer magazine, faster hands, every kill feeds you.
//   80 it does not let go: no other weapon, you bleed, and HUNGER kills whoever does not kill in time. 100 gluttony: more harm, and the damage to go with it.
// The hunger rests while you are untouchable, while nobody is left to kill and while the Bell has a boss here; before a boss gluttony itself sleeps (stage 4 at most).
export const EYE_AT = [20, 40, 60, 80, 100];
/** By stage 0..5. dmg: on top of the base, hurt: more harm to you, sip: share of max HP per round that lands, kill: per kill, mag, load: share of the reload time, bleed: share of max HP a second, hunger: seconds without a kill. */
export const CURSE = [
  { dmg: 0,   hurt: 0,   sip: 0,      kill: 0,     mag: 0,    load: 1,   bleed: 0,     hunger: 0 },
  { dmg: 0.2, hurt: 0.3, sip: 0,      kill: 0,     mag: 0,    load: 1,   bleed: 0,     hunger: 0 },
  { dmg: 0.6, hurt: 0.5, sip: 0.002,  kill: 0,     mag: 0,    load: 1,   bleed: 0,     hunger: 0 },
  { dmg: 0.6, hurt: 1,   sip: 0.0035, kill: 0.015, mag: 0.55, load: 0.8, bleed: 0,     hunger: 0 },
  { dmg: 1.2, hurt: 1,   sip: 0.0035, kill: 0.015, mag: 0.55, load: 0.8, bleed: 0.005, hunger: 15 },
  { dmg: 2.2, hurt: 1.3, sip: 0.008,  kill: 0.015, mag: 0.55, load: 0.8, bleed: 0.005, hunger: 15 },
];
/** base: her damage while the eye sleeps. last, crumb: a kill in the last moment of the hunger heals this share. hold, fade, more: how the row melts. awake: judged.rage while it does not let go (the gun flies). */
export const JUDGE = { base: 1, full: 100, last: 1.5, crumb: 0.1, hold: 6, fade: 0.5, more: 0.01, rage: 5, awake: 9, land: 0.42 };
/** What the viewmodel reads: the row 0..100, the stage, whether it holds you (rage), how hungry it is 0..1. */
export const judged = { n: 0, rage: 0, petals: 0, load: 1, stage: 0, hunger: 0, aloft: 0 };   // load: how full the magazine in the hand is, 0..1; aloft: seconds of the flight that are left

export const streakOf = (run) => run.streak ?? 0;
export function stageOf(run) { const n = streakOf(run) + 1e-6; let k = 0; while (k < 5 && n >= EYE_AT[k]) k++; return run.eyeBoss ? Math.min(4, k) : k; }
export const curseOf = (run) => CURSE[stageOf(run)];
/** It does not let go of the hand. */
export const bound = (run) => stageOf(run) >= 4;
export const judgeMul = (run) => JUDGE.base * (1 + curseOf(run).dmg);
/** Every how many rounds a VERDICT falls. */
export const verdictEvery = (run, w) => w.judge && (bound(run) || run.aloft > 0) ? Math.ceil(w.verdict.every / 2) : w.verdict.every;
/** Seconds left before the hunger kills; Infinity: it is not hungry. */
export const hungerLeft = (run) => { const h = curseOf(run).hunger; return h && !run.eyeBoss ? Math.max(0, h - (run.eyeT ?? 0)) : Infinity; };
const show = (run) => { const h = curseOf(run).hunger; judged.n = streakOf(run); judged.rage = run.rage ?? 0; judged.stage = stageOf(run); judged.hunger = h && !run.eyeBoss ? Math.min(1, (run.eyeT ?? 0) / h) : 0; };
/** A kill with her. Returns { up: the stage it woke to or 0, saved: it was the last moment }. */
export function judge(run) {
  const was = stageOf(run), saved = hungerLeft(run) < JUDGE.last; run.streak = Math.min(JUDGE.full, Math.floor(streakOf(run)) + 1); run.eyeT = 0; run.eyeQuiet = 0;
  const now = stageOf(run); if (now >= 4) run.rage = JUDGE.awake; show(run); return { up: now > was ? now : 0, saved };
}
/** One step. rest: untouchable (cards, 777, the bag), nothing runs; boss: the Bell has brought one; prey: is anybody left to kill. Returns 'starved' once when the hunger is over. */
export function tickJudge(run, dt, { rest = false, boss = false, prey = true } = {}) {
  if (!streakOf(run) && !run.rage) { judged.n = judged.stage = judged.hunger = judged.rage = 0; run.eyeBoss = boss; return null; }
  if (!Object.values(run.loadout ?? { 1: 'victoria' }).includes('victoria')) { calm(run); return null; }
  run.eyeBoss = boss; let end = null;
  if (!rest) {
    const held = bound(run); if (!boss) run.eyeQuiet = (run.eyeQuiet ?? 0) + dt;
    if (!boss && run.eyeQuiet > JUDGE.hold && !(held && prey)) run.streak = Math.max(0, streakOf(run) - (JUDGE.fade + JUDGE.more * streakOf(run)) * dt);   // while it holds you there is no waiting it out, unless nobody is left
    const c = curseOf(run); if (c.bleed && run.hp > 0 && run.maxHpNow) run.hp = Math.max(Math.min(run.hp, 1), run.hp - run.maxHpNow * c.bleed * dt);   // by itself the wound does not kill
    if (c.hunger && !boss && prey) { run.eyeT = (run.eyeT ?? 0) + dt; if (run.eyeT >= c.hunger) end = 'starved'; } else if (!c.hunger || boss) run.eyeT = 0;
  }
  run.rage = bound(run) ? JUDGE.awake : Math.max(0, Math.min(run.rage ?? 0, JUDGE.land) - dt);
  if (end) calm(run); show(run); return end;
}
/** It sleeps again: after a death, or when she is no longer carried. */
export function calm(run) { run.streak = 0; run.rage = 0; run.eyeT = 0; run.eyeQuiet = 0; show(run); }

// SAYONARA says goodbye. A round is a scratch, but every hit plants a petal on the one it struck; the reload tears them all off at once, and that is what kills.
// A flower is in full bloom at DUEL.max petals and stays so; a miss costs nothing, only one left alone withers. The goodbye bursts: those who stand close hear a share of it.
// Whoever dies with petals on hands a share of them to the nearest: see you in the next one.
// The second press of the reload on the beat (reload.js) makes the goodbye heavier.
export const DUEL = { body: 0.4, bye: 22, curve: 1.15, max: 15, keep: 4, wither: 0.15, pass: 0.6, near: 7, beat: 1.25, burst: 0.8, r: 4 };
/** Of her small bursts (every hit) and of VERDICT: main.js draws them as splinters and a line on the floor, never as a ball in front of the one she shoots at. */
export const HER = { hit: 0x5a2a9c, verdict: 0x8a5ae0 };
export const BYE_COLOR = 0x6a0a18;   // of the burst
export const petalsOf = (run) => run.petals ?? 0;
/** What n petals do when they are torn off, in rounds of this gun. */
export const farewellMul = (n) => DUEL.bye * (Math.min(n, DUEL.max) / DUEL.max) ** DUEL.curve;
/** The flowers of one hunter: marks = Map(body → { n, over, t, gen }). */
export const makeMarks = () => ({ map: new Map(), last: null });
const alive = (m, k) => m.active && m.state !== 'dead' && (m.gen ?? 0) === k.gen;
export function plant(M, m, n = 1) {
  m = m.linkTo ?? m; let k = M.map.get(m); if (!k || !alive(m, k)) M.map.set(m, k = { n: 0, t: 0, gen: m.gen ?? 0, x: m.x, z: m.z }); M.last = m; k.t = 0;
  return k.n = Math.min(DUEL.max, k.n + n);
}
/** One step. held: a reload is running, nothing withers. */
export function tickMarks(M, dt, held, bodies) {
  for (const [m, k] of M.map) {
    if (!alive(m, k)) { M.map.delete(m); const n = Math.floor(k.n * DUEL.pass); let to = null, d0 = DUEL.near; if (n) for (const o of bodies) { if (o === m || !o.active || o.state === 'dead' || o.state === 'spawn' || o.hidden || o.linkTo) continue; const d = Math.hypot(o.x - k.x, o.z - k.z); if (d < d0) { d0 = d; to = o; } } if (to) { const q = M.map.get(to); if (!q || q.n < DUEL.max) plant(M, to, Math.min(n, DUEL.max - (q?.n ?? 0))); } continue; }
    k.x = m.x; k.z = m.z; if (!held) { k.t += dt; while (k.t > DUEL.keep + DUEL.wither && k.n > 0) { k.t -= DUEL.wither; k.n--; } } if (k.n <= 0 && !(M.last === m && k.t < DUEL.keep)) M.map.delete(m);
  }
  if (M.last && !M.map.has(M.last)) { M.last = null; for (const [m, k] of M.map) if (!M.last || k.n > M.map.get(M.last).n) M.last = m; }
  return M.map.get(M.last)?.n ?? 0;
}
