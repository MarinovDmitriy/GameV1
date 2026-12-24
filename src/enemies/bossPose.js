// Which clip a boss shows at a moment of a move, and where in that clip: the frame where the clip hits falls on the
// moment the move's hazard goes off. Pure (no three.js), so the timing is unit-tested.
// moves[move] is one of:
//   'clip'                        one swing (its own clip for the move)
//   ['a', 'b', …]                 a series: every beat of the move gets the next swing of the list
//   { c: 'clip', h: [a, b], out } a channelled move: play up to b, breathe between a and b while the effect lasts, then let
//                                 go (or cut to the clip `out`, hitting on the release; i = the frame, in s, meant by "hitting")
import { NEW_HIT, NEW_BEAT, NEW_RELEASE } from './newBosses.js';
import { windUp } from './bodyLanguage.js';
export const MOVE_HIT = { swipe: 0.75, stomp: 1.0, leapSlam: 1.5, tailSting: 0.72, shockwave: 0.9, glaiveDash: 0.85, dive: 1.0, arcLeap: 1.8, cleave: 0.95, chainWell: 2.6, furnace: 0.9, requiem: 3.2, bellDrop: 1.35, gravebloom: 0.7, mortar: 1.0, gasLanes: 1.1, umbral: 1.1, voidWell: 1.6, garden: 0.8, crossCut: 0.9, thorns: 1.25, crescents: 0.65, lanceMarch: 1.2, bloodCage: 0.9, bloodWheel: 1.1,
  halo: 1.25, canon: 0.4, holyBeams: 1.25, teleportStrike: 1.45, flasks: 0.35, orbs: 0.3, boomerang: 0.45, douse: 0.5, poisonPools: 1.0, mothSwarm: 0.3, darkPatches: 0.9, crossBeams: 1.0, brood: 0.5, turn: 2.2, ...NEW_HIT };
// [seconds between hits, hits in phase 1, hits in phase 2]
export const MOVE_BEAT = { crescents: [0.6, 3, 5], cleave: [0.75, 3, 4], crossCut: [0.8, 3, 4], bellDrop: [0.85, 3, 5], halo: [1.25, 3, 4], canon: [1.45, 3, 4], shockwave: [0.7, 1, 2], lanceMarch: [2.5, 1, 2], teleportStrike: [1.7, 1, 2], flasks: [0.6, 2, 3], umbral: [0.95, 2, 3], ...NEW_BEAT };
// when a channelled move lets go, phase 1 / phase 2
export const MOVE_RELEASE = { requiem: [3.4, 2.9], furnace: [3.2, 3.2], bloodWheel: [4.7, 5.3], eyeLaser: [3.5, 3.5], harmony: [5.1, 5.1], chainWell: [2.6, 2.6], bloodCage: [3.4, 4.9], gravebloom: [2.4, 3.6], voidWell: [2.8, 2.8], spiral: [2.6, 3.35], turn: [2.6, 2.6], ...NEW_RELEASE };

const OUT = { clip: '', t: 0, k: 0, done: false, left: NaN, wu: 1, more: false, hold: 0, fade: -1 };
const quick = (i) => (i < 0.2 ? 1 : 0.8);   // big things swing slower than small ones; a clip that hits at once has nothing to slow down
// Most clips begin with the weapon already drawn back. So the pose itself is wound up: the change from what it did before into the clip is spread over
// the whole wind-up: gathers itself, goes on drawing, and pulls back hard at the end. Returns what is left of the old pose (1 … 0), as the
// running value of a smoothstep fade.
const sm = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
function drawn(left, i, wind, soft) {   // soft: the last swing is still going on, so there is no need to be off at once
  if (wind < 0.46) return -1;   // no time for it: a plain short fade
  const f = Math.min(i, 0.3), rest = wind - Math.min(wind * 0.8, f / quick(i)), span = Math.max(Math.min(0.34, wind * 0.75), i - f > 0.35 ? rest * 0.5 : rest);   // a clip with a wind-up of its own takes over sooner
  const x = Math.min(1, Math.max(0, (wind - left) / span)), p = 0.24 * Math.min(1, Math.max(0, wind - 0.5));
  return 0.5 - Math.sin(Math.asin(2 * (0.5 * sm(x / 0.6) + (0.5 - p) * (soft ? x * sm(0.25 + x / 0.4) : x) + p * sm((x - 0.65) / 0.35)) - 1) / 3);
}
export const after = (x) => (x < 0.12 ? x : 0.12 + (x - 0.12) * 0.82);   // and take their time to come out of it
/** clips: name → { dur, imp }; impacts: overrides. Returns a shared object { clip, t, k (beat), done (clip is over), left (seconds to the
 *  nearest blow, negative after it, NaN: no blow), wu (how long the wind-up of that blow is), more (another clip of the same move follows soon), hold (0, or how far a held cast has come, up to 1), fade (how much of the pose before it is still there, -1: does not say) }. */
export function bossPose(spec, move, mt, red, clips, impacts) {
  const imp = (c) => impacts?.[c] ?? clips[c]?.imp ?? 0; OUT.hold = 0; OUT.fade = -1;
  if (typeof spec === 'object' && !Array.isArray(spec)) {
    const R = MOVE_RELEASE[move]?.[red ? 1 : 0] ?? 2, [a, b] = spec.h, end = spec.out ?? spec.c, ie = spec.i ?? (spec.out ? imp(spec.out) : Math.max(b, imp(spec.c)));
    const lead = spec.out ? Math.min(R * 0.4, Math.min(ie, 1.1) / quick(ie) + 0.5) : ie - b, t0 = R - lead;   // from t0 on the release plays
    OUT.k = 0; OUT.more = !!spec.out && mt < t0 && mt > t0 - 0.3; OUT.left = R - mt; OUT.wu = Math.min(R, Math.max(1.2, lead));
    if (mt < R) OUT.hold = Math.min(1, mt / Math.max(0.1, t0)) * Math.min(1, (R - mt) / 0.25);
    if (mt >= t0) { OUT.clip = end; if (mt >= R) OUT.t = ie + after(mt - R); else if (spec.out) { OUT.t = windUp(R - mt, ie, lead, quick(ie)); OUT.fade = drawn(R - mt, ie, lead); } else OUT.t = ie + (mt - R); OUT.k = spec.out ? 1 : 0; }
    else {
      OUT.clip = spec.c;
      if (mt < a) OUT.t = mt;
      else {   // a whole odd number of half-breaths, so it ends exactly at b
        const H = Math.max(1e-3, t0 - a), half = Math.max(0.05, b - a); let n = Math.max(1, Math.round(H / half)); if (n % 2 === 0) n++;
        OUT.t = a + (b - a) * (0.5 - 0.5 * Math.cos(Math.PI * n * (mt - a) / H));
      }
    }
  } else {
    const list = Array.isArray(spec) ? spec : null, h0 = MOVE_HIT[move], bt = list && MOVE_BEAT[move];
    if (h0 === undefined) { OUT.clip = list ? list[0] : spec; OUT.t = mt; OUT.k = 0; OUT.left = NaN; OUT.more = false; }
    else {
      const n = bt ? bt[red ? 2 : 1] : 1, k = n > 1 ? Math.max(0, Math.min(n - 1, Math.ceil((mt - h0) / bt[0] - 0.3))) : 0;
      const c = list ? list[k % list.length] : spec, at = h0 + k * (bt ? bt[0] : 0), wind = k ? bt[0] * 0.7 : h0, i = imp(c);
      OUT.clip = c; OUT.k = k; OUT.more = k < n - 1 && mt > at; OUT.left = at - mt; OUT.wu = wind; OUT.t = mt < at ? windUp(at - mt, i, wind, quick(i)) : i + after(mt - at); if (mt < at) OUT.fade = drawn(at - mt, i, wind, k > 0);
    }
  }
  OUT.done = OUT.t >= (clips[OUT.clip]?.dur ?? 0) - 0.03;
  return OUT;
}
