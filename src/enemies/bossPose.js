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

const OUT = { clip: '', t: 0, k: 0, done: false, left: NaN, wu: 1, more: false };
/** clips: name → { dur, imp }; impacts: overrides. Returns a shared object { clip, t, k (beat), done (clip is over), left (seconds to the
 *  nearest blow, negative after it, NaN: no blow), wu (how long the wind-up of that blow is), more (another clip of the same move follows soon) }. */
export function bossPose(spec, move, mt, red, clips, impacts) {
  const imp = (c) => impacts?.[c] ?? clips[c]?.imp ?? 0;
  if (typeof spec === 'object' && !Array.isArray(spec)) {
    const R = MOVE_RELEASE[move]?.[red ? 1 : 0] ?? 2, [a, b] = spec.h, end = spec.out ?? spec.c, ie = spec.i ?? (spec.out ? imp(spec.out) : Math.max(b, imp(spec.c)));
    const lead = spec.out ? Math.min(ie, 1.1) : ie - b, t0 = R - lead;   // from t0 on the release plays
    OUT.k = 0; OUT.more = !!spec.out && mt < t0 && mt > t0 - 0.3; OUT.left = R - mt; OUT.wu = Math.min(R, Math.max(1.2, lead));
    if (mt >= t0) { OUT.clip = end; OUT.t = ie + (mt - R); OUT.k = spec.out ? 1 : 0; }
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
      OUT.clip = c; OUT.k = k; OUT.more = k < n - 1 && mt > at; OUT.left = at - mt; OUT.wu = wind; OUT.t = windUp(at - mt, i, wind);
    }
  }
  OUT.done = OUT.t >= (clips[OUT.clip]?.dur ?? 0) - 0.03;
  return OUT;
}
