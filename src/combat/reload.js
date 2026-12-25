// The magazine. A gun holds what it holds: rounds are counted per weapon in run.mag, an empty gun loads itself, a full hand of cards can load it in other ways.
// Pure: no rendering here, the hands do their part in vmReload.js. There is no damage ramp any more: what a round does comes from the weapon, the cards and the moment.
import { magSize, maxHp, weaponOf } from '../progression/run.js';
import { DUEL, curseOf } from './judge.js';

export const RELOAD = {
  beat: [0.40, 0.56], jam: 0.55,   // Steady Hands: the window of the second press (share of the reload), seconds lost by missing it
  last: 0.25,                      // Last Words: the share of the magazine that counts as its end
  vein: 0.3, veinStop: 0.1,        // The Open Vein: a whole magazine out of your own body costs this share of max HP; below veinStop it closes
  floor: 0.35,                     // however fast the hands, never under this share of the base time
};
export const isGun = (w) => !!w && w.kind !== 'melee';
export const roundsOf = (run, w) => Math.min(magSize(run, w), run.mag?.[w.id] ?? magSize(run, w));
export const setRounds = (run, w, n) => { (run.mag ??= {})[w.id] = Math.max(0, Math.min(magSize(run, w), n)); };
export const addShare = (run, w, share) => isGun(w) && setRounds(run, w, roundsOf(run, w) + magSize(run, w) * share);
export const handsOf = (run) => Math.max(RELOAD.floor, 1 / (1 + (run.stats.reloadSpeed ?? 0)));   // share of the base time
/** Seconds for what is missing: guns fed shell by shell take their time per shell, the others the same time for any magazine. */
export function reloadTime(run, w) {
  const k = handsOf(run) * (w.judge ? curseOf(run).load : 1);
  return (w.shells ? w.reload * Math.max(1, Math.ceil(magSize(run, w) - roundsOf(run, w)) / Math.max(1, magSize(run, w) / w.mag)) : w.reload) * k;
}
export function startReload(cb, run, w, fx) {
  if (cb.reload || !isGun(w) || roundsOf(run, w) >= magSize(run, w)) return false;
  const T = reloadTime(run, w), from = roundsOf(run, w);
  cb.reload = { id: w.id, t: 0, T, from, spent: 1 - from / magSize(run, w), tried: false, jam: 0 }; cb.railT = 0; run.hotMag = 0;
  fx?.reload?.(w, T, Math.ceil(from), magSize(run, w)); return true;
}
export function stopReload(cb, fx) { if (cb.reload) { cb.reload = null; fx?.reloadStop?.(); } }
function finish(cb, run, w, ctx, hot) {
  const spent = cb.reload.spent; cb.reload = null; setRounds(run, w, 1e9);
  run.hotMag = hot ? run.stats.steady ?? 0 : 0; ctx.fx?.reloadDone?.(w, hot);
  if (run.stats.reloadBlast) cb.burst = run.stats.reloadBlast * spent;   // Empty Shells: combat.js lets it go
}
/** One step. input.reload = the key was pressed. Returns true while the gun cannot fire. */
export function tickReload(cb, dt, input, ctx, w) {
  const { run } = ctx, s = run.stats;
  if (s.dashLoad && (run.dashT ?? -9) > (cb.dashSeen ?? -9)) { addShare(run, weaponOf(run, 1), s.dashLoad); }
  cb.dashSeen = run.dashT ?? -9;
  if (!isGun(w)) { stopReload(cb, ctx.fx); return false; }
  let r = cb.reload; if (r && r.id !== w.id) { stopReload(cb, ctx.fx); r = null; }
  if (!r) {
    const n = roundsOf(run, w);
    if (input.reload && n < magSize(run, w)) startReload(cb, run, w, ctx.fx);
    else if (n < 1 && cb.sinceShot > 0.12 && !veinOpen(run)) startReload(cb, run, w, ctx.fx);
    return n < 1 && !veinOpen(run) || !!cb.reload;
  }
  if (r.jam > 0) { r.jam -= dt; return true; }
  if (w.shells && input.fire && !cb.fireHeld && roundsOf(run, w) >= 1) { stopReload(cb, ctx.fx); return false; }   // a shell gun fires with whatever is already in it
  r.t += dt; const k = r.t / r.T;
  if (w.duel && !r.said) { const beat = input.reload && !r.tried && k >= RELOAD.beat[0] && k <= RELOAD.beat[1]; if (input.reload && k > 0.08 && !beat) r.late = true; if (beat && !r.late || k > RELOAD.beat[1]) { r.said = true; cb.bye = beat && !r.late ? DUEL.beat : 1; } }   // the goodbye: on the beat it weighs more, and one press is all you get
  if (input.reload && s.steady && !r.tried) {
    r.tried = true; if (k >= RELOAD.beat[0] && k <= RELOAD.beat[1]) { finish(cb, run, w, ctx, true); return false; }
    r.jam = RELOAD.jam; ctx.fx?.reloadJam?.(r.jam); return true;
  }
  if (w.shells) { const M = magSize(run, w), n = Math.min(M, r.from + Math.floor((M - r.from) * Math.min(1, k) + 1e-6)); if (n > roundsOf(run, w)) { setRounds(run, w, n); ctx.fx?.shellIn?.(); } }
  if (k >= 1) { finish(cb, run, w, ctx, false); return false; }
  return true;
}
/** While a blade is out the gun on your back loads itself (A Third Hand). */
export function sheathLoad(run, dt) { const p = run.stats.sheathLoad; if (p) addShare(run, weaponOf(run, 1), p * dt); }
export const veinOpen = (run) => !!run.stats.cursed_vein && run.hp > maxHp(run) * RELOAD.veinStop;
/** A round leaves. Returns what the round is worth: { left: rounds that were in the gun, k: damage multiplier of the magazine cards }. */
export function spend(run, w, rng) {
  const M = magSize(run, w), left = roundsOf(run, w), s = run.stats; let k = 1 + (run.hotMag ?? 0);
  if (left < 1) { run.hp = Math.max(1, run.hp - maxHp(run) * RELOAD.vein / M); return { left: 0, k }; }   // out of the vein
  if (s.lastRounds && left <= Math.max(1, Math.ceil(M * RELOAD.last))) k *= 1 + s.lastRounds;
  if (!(s.freeRound && left >= 2 && rng.next() < s.freeRound)) setRounds(run, w, left - 1);   // the last round is always paid for
  return { left: Math.ceil(left), k };
}
