// The two signature guns.
// VICTORIA (Vika's gun): the Cursed Eye. Kills in a row wake it, five times over, and each time it gives more and takes more.
// A miss, a reload or a swap never costs a kill of the row. It melts slowly after a pause, slower than the feud of the Unburied; before a boss it stands still.
//   20 it opens. 40 it drinks, and hides the lower part of the interface. 60 it hides all of it; a longer magazine, faster hands, every kill feeds you, and HUNGER begins: whoever does not kill in time is eaten.
//   80 you bleed. 100 gluttony: more harm, and the damage to go with it.
//   There is no end to the row: every hundred after the first makes all of it a little worse, and a little stronger (over()).
// You hold its HEART in the other hand, that is why it shoots for you. While you fire it waits for its moment and tears at the hand (REVOLT): the reload key squeezes the heart and it obeys, the next round is a VERDICT.
//   Whoever is late is bitten, and for a moment it does not shoot. Before a boss as well: there it is afraid, and gives only half of what it adds.
// She may be laid down at any time, the curse may not: with another weapon in the hand the hunger runs slower (JUDGE.away seconds for all of it), but the longer she is on your back the more of it gets into your eyes (judged.away).
// Any kill feeds the hunger, whatever you do it with; before a boss every blow that lands on it feeds it a little. It rests while you are untouchable, while the Bell tolls and while nobody is left to kill. Before a boss gluttony itself sleeps (stage 4 at most).
export const EYE_AT = [20, 40, 60, 80, 100];
/** By stage 0..5. dmg: on top of the base, hurt: more harm to you, sip: share of max HP per round that lands, kill: per kill, mag, load: share of the reload time, bleed: share of max HP a second, hunger: seconds without a kill. */
export const CURSE = [
  { dmg: 0,   hurt: 0,   sip: 0,      kill: 0,     mag: 0,    load: 1,   bleed: 0,     hunger: 0 },
  { dmg: 0.15, hurt: 0.4, sip: 0,     kill: 0,     mag: 0,    load: 1,   bleed: 0,     hunger: 0 },
  { dmg: 0.4, hurt: 0.7, sip: 0.0015, kill: 0,     mag: 0,    load: 1,   bleed: 0,     hunger: 0 },
  { dmg: 0.5, hurt: 1.1, sip: 0.0025, kill: 0.015, mag: 0.55, load: 0.8, bleed: 0,     hunger: 15 },
  { dmg: 0.9, hurt: 1.3, sip: 0.0025, kill: 0.012, mag: 0.55, load: 0.8, bleed: 0.008, hunger: 15 },
  { dmg: 1.6, hurt: 1.6, sip: 0.004,  kill: 0.012, mag: 0.55, load: 0.8, bleed: 0.012, hunger: 15 },
];
/** base: her damage while the eye sleeps. last, crumb: a kill in the last moment of the hunger heals this share. hold, fade, more: how the row melts. awake: judged.rage while it does not let go (the gun flies). */
export const JUDGE = { base: 1, boss: 0.5, away: 35, blow: 0.4, blur: 22, full: 100, last: 1.5, crumb: 0.1, hold: 6, fade: 0.5, more: 0.01, rage: 5, awake: 9, land: 0.42 };
/** By stage: every how many seconds of firing it tears at the hand, and the share of max HP it bites off (that alone never kills). window: seconds to squeeze, mute: seconds it does not shoot after a bite, still: how long after the last round it stops waiting. */
export const REVOLT = { every: [0, 16, 13, 11, 9, 7.5], bite: [0, 0.10, 0.12, 0.15, 0.18, 0.22], window: 1.4, mute: 1.5, still: 1.2 };
/** What the viewmodel reads: the row (it has no end), the stage, whether it holds you (rage), how hungry it is 0..1. */
export const judged = { n: 0, rage: 0, petals: 0, load: 1, stage: 0, hunger: 0, aloft: 0, pull: 0, bit: 0, bow: 0, away: 0, left: 0, waits: false };   // load: how full the magazine in the hand is, 0..1; aloft: seconds of the flight that are left; pull: 0..1 how long it has been tearing at the hand; bit, bow: how many times it won and lost; away: 0..1 how long she has not been in the hand; left: seconds until it eats you (0: it is not hungry), waits: the hunger stands still

export const streakOf = (run) => run.streak ?? 0;
export function stageOf(run) { const n = streakOf(run) + 1e-6; let k = 0; while (k < 5 && n >= EYE_AT[k]) k++; return run.eyeBoss ? Math.min(4, k) : k; }
export const curseOf = (run) => CURSE[stageOf(run)];
/** Fully awake: the gun tears loose, nothing that asks for a calm hand begins. */
export const bound = (run) => stageOf(run) >= 4;
/** How far past the hundred the row is, in hundreds, five at most. */
export const over = (run) => Math.min(5, Math.max(0, streakOf(run) - JUDGE.full) / 100);
export const judgeMul = (run) => JUDGE.base * (1 + (curseOf(run).dmg + 0.1 * over(run)) * (run.eyeBoss ? JUDGE.boss : 1));
export const hurtOf = (run) => curseOf(run).hurt + 0.15 * over(run);
/** One step of the struggle for the heart. o: { fired: seconds since the last round, squeeze: the key was pressed, rest: nothing runs }. Returns 'pull' when it begins, 'bow' when it obeys, 'bite' when it has won. */
export function tickHeart(run, dt, { fired = 9, squeeze = false, rest = false } = {}) {
  const k = stageOf(run), H = run.heart ??= { t: 0, on: 0, mute: 0 }; if (rest) return null; H.mute = Math.max(0, H.mute - dt); if (!k) { H.on = H.t = judged.pull = 0; return null; }
  if (H.on > 0) {
    if (squeeze) { H.on = H.t = judged.pull = 0; judged.bow++; return 'bow'; } H.on -= dt; judged.pull = Math.min(1, 1 - H.on / REVOLT.window); if (H.on > 0) return null;
    H.on = H.t = judged.pull = 0; H.mute = REVOLT.mute; judged.bit++; if (run.hp > 0) run.hp = Math.max(Math.min(run.hp, 1), run.hp - (run.maxHpNow ?? 100) * REVOLT.bite[k] * (1 + 0.1 * over(run))); return 'bite';
  }
  if (fired < REVOLT.still && !H.mute) H.t += dt * (1 + 0.15 * over(run)); if (H.t < REVOLT.every[k]) return null; H.on = REVOLT.window; H.t = 0; judged.pull = 1e-3; return 'pull';
}
/** Every how many rounds a VERDICT falls. */
export const verdictEvery = (run, w) => w.judge && (stageOf(run) >= 5 || run.aloft > 0) ? Math.ceil(w.verdict.every / 2) : w.verdict.every;
/** Seconds left before the hunger kills; Infinity: it is not hungry. */
export const hungerLeft = (run) => { const h = curseOf(run).hunger; return h ? Math.max(0, h - (run.eyeT ?? 0)) * (inHand(run) ? 1 : JUDGE.away / h) : Infinity; };
/** Is it she who is in the hand. */
export const inHand = (run) => !run.loadout || run.loadout[run.slot] === 'victoria';
/** Something has died, or a boss was struck: it swallows. s: seconds of the hunger that are taken back. */
export const feedEye = (run, s = 99) => { if (run.eyeT > 0) run.eyeT = Math.max(0, run.eyeT - s); };
const show = (run) => { const h = curseOf(run).hunger; judged.n = streakOf(run); judged.rage = run.rage ?? 0; judged.stage = stageOf(run); judged.hunger = h ? Math.min(1, (run.eyeT ?? 0) / h) : 0; judged.left = h ? hungerLeft(run) : 0; judged.away = Math.min(1, (run.eyeAway ?? 0) / JUDGE.blur); };
/** A kill with her. Returns { up: the stage it woke to or 0, saved: it was the last moment }. */
export function judge(run) {
  const was = stageOf(run), saved = hungerLeft(run) < JUDGE.last; run.streak = Math.floor(streakOf(run)) + 1; run.eyeT = 0; run.eyeQuiet = 0;
  const now = stageOf(run); if (now >= 4) run.rage = JUDGE.awake; show(run); return { up: now > was ? now : 0, saved };
}
/** One step. rest: untouchable (cards, 777, the bag), nothing runs; boss: the Bell has brought one; prey: is anybody left to kill. Returns 'starved' once when the hunger is over. */
export function tickJudge(run, dt, { rest = false, boss = false, prey = true } = {}) {
  judged.waits = rest || !prey;
  if (!streakOf(run) && !run.rage) { judged.n = judged.stage = judged.hunger = judged.rage = judged.away = judged.left = 0; run.eyeAway = 0; run.eyeBoss = boss; return null; }
  if (!Object.values(run.loadout ?? { 1: 'victoria' }).includes('victoria')) { calm(run); return null; }
  run.eyeBoss = boss; let end = null;
  if (!rest) {
    const held = bound(run); if (!boss) run.eyeQuiet = (run.eyeQuiet ?? 0) + dt;
    if (!boss && run.eyeQuiet > JUDGE.hold && !((held || curseOf(run).hunger) && prey)) run.streak = Math.max(0, streakOf(run) - (JUDGE.fade + JUDGE.more * Math.min(300, streakOf(run))) * dt);   // while it holds you there is no waiting it out, unless nobody is left
    const c = curseOf(run); if (c.bleed && run.hp > 0 && run.maxHpNow) run.hp = Math.max(Math.min(run.hp, 1), run.hp - run.maxHpNow * c.bleed * dt);   // by itself the wound does not kill
    if (!c.hunger) run.eyeT = 0; else if (prey) { run.eyeT = (run.eyeT ?? 0) + dt * (inHand(run) ? 1 : c.hunger / JUDGE.away); if (run.eyeT >= c.hunger) end = 'starved'; }
    run.eyeAway = stageOf(run) && !inHand(run) ? Math.min(JUDGE.blur, (run.eyeAway ?? 0) + dt) : Math.max(0, (run.eyeAway ?? 0) - 6 * dt);
  }
  run.rage = bound(run) ? JUDGE.awake : Math.max(0, Math.min(run.rage ?? 0, JUDGE.land) - dt);
  if (end) calm(run); show(run); return end;
}
/** It sleeps again: after a death, or when she is no longer carried. */
export function calm(run) { run.streak = 0; run.rage = 0; run.eyeT = 0; run.eyeQuiet = 0; run.heart = null; run.eyeAway = 0; judged.pull = 0; show(run); }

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
