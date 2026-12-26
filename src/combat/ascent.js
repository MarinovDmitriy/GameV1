// The Cursed Flight: what VICTORIA has in the place of the wave (E). The eye takes blood and lifts you by the scruff; for as long as it lasts nothing heals you, and every fourth round is a VERDICT.
// Then it lets go. Whoever holds out to the end comes down the hardest; the second press lets go sooner. Bosses take the harm of it and nothing else.
import { stageOf, judged } from './judge.js';

export const FLIGHT = Object.freeze({
  id: 'flight', name: 'Cursed Flight', cd: 40, time: 4, price: [0.25, 0.25, 0.25, 0.35, 0.35, 0.45],      // price: share of max HP by the stage of the eye
  speed: 9.5, lift: 7.5, rise: 0.55, top: 9, drop: 36,                                                      // m/s; top: metres over the ground under you
  near: 6, far: 15, twice: 2, push: 5, nudge: 1.2, stun: 1, safe: 0.5, early: 0.4,                         // early: the share of the blow that is left if you let go at once
  icon: '<svg viewBox="0 0 100 100"><path fill="url(#hgBone)" d="M50 40c-8-18-26-26-44-24 7 3 11 7 13 12-5-1-9 0-13 2 8 2 13 5 16 10-4 0-8 2-11 5 10-1 18 2 24 7 4-6 9-10 15-12zM50 40c8-18 26-26 44-24-7 3-11 7-13 12 5-1 9 0 13 2-8 2-13 5-16 10 4 0 8 2 11 5-10-1-18 2-24 7-4-6-9-10-15-12z"/><path fill="#0b0609" stroke="url(#hgBone)" stroke-width="3" d="M22 60q28-24 56 0q-28 24-56 0z"/><circle cx="50" cy="60" r="10.5" fill="#b03a62"/><path fill="#050208" d="M50 49q6 11 0 22q-6-11 0-22z"/><path d="M50 76v16M40 78l-3 9M60 78l3 9" stroke="#c8142a" stroke-width="2.4" stroke-linecap="round"/></svg>',
});
export const priceOf = (run) => FLIGHT.price[stageOf(run)];
/** In the air: nothing heals (run.js), VERDICT comes twice as often (judge.js), the body is steered by the look (controller.js). */
export const aloft = (run) => (run.aloft ?? 0) > 0;

/** It lets go. fallen: without the blow (death, another place). */
export function letGo(sk, ctx, fallen = false) {
  const f = sk.fly; if (!f) return; sk.fly = null; ctx.run.aloft = judged.aloft = 0; const p = ctx.player; p.air = null;
  if (!fallen) { p.air = { mode: 'drop', t: 0 }; sk.drop = { k: Math.min(1, FLIGHT.early + (1 - FLIGHT.early) * f.t / FLIGHT.time), t: 0 }; } else sk.drop = null; ctx.fx?.descend?.(fallen);
}
/** One step of it. press: E; ready: the cooldown is over. blow(k): the landing (skills.js). Returns 'began' | 'ended' | null. */
export function tickFlight(sk, dt, press, ctx, blow) {
  const { run, player: p } = ctx; let said = null;
  if (sk.fly) {
    const f = sk.fly; f.t += dt; run.aloft = judged.aloft = Math.max(0.001, FLIGHT.time - f.t); if (press && f.t > 0.35 || f.t >= FLIGHT.time) { letGo(sk, ctx); said = 'ended'; }
  } else if (sk.drop) {
    const d = sk.drop; d.t += dt; if (p.onGround && d.t > 0.02 || d.t > 3) { const k = d.k; sk.drop = null; p.air = null; if (p.dash) p.dash.iframes = Math.max(p.dash.iframes, FLIGHT.safe); blow(k); }
  } else if (press && sk.waveCd <= 0) {
    const cost = ctx.maxHp * priceOf(run); if (run.hp <= cost) { ctx.fx?.refused?.(); return null; }
    run.hp -= cost; run.aloft = judged.aloft = FLIGHT.time; sk.fly = { t: 0 }; p.air = { mode: 'fly', t: 0 }; p.onGround = false; ctx.fx?.ascend?.(cost); said = 'began';
  }
  return said;
}
