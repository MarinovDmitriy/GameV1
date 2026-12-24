// The Twin-Tailed Tyrant. Tail scythe: the simulation turns him once round in the half second before the blow; he goes down on his claws, the tails rise behind him, stand straight
// out through the turn and crash down on the hit. Cleave = overhand rakes; crescents = rips from the floor upwards.
import { claw, slam, rip } from './lib.mjs';
const scythe = (h, from) => ({ hit: h, from, aim: false, shake: from ? undefined : [0.3, 0.7, 1.2], keys: [
  ...(from ? [] : [[0.3, { P: [0, -0.05, 0], H: [6, 0, 0], S: [10, 0, 0], R: [50, -40, 0.85, 20], L: [50, -40, 0.85, 20], T: [0, 30] }]]),
  [h - 0.48, { P: [0, -0.15, -0.02], H: [16, 0, 0], S: [24, 0, 0], N: [6, 0, 0], R: [60, -60, 0.95, 25], L: [60, -60, 0.95, 25], T: [0, 190] }],
  [h - 0.22, { P: [0, -0.13, 0.02], H: [20, 0, 0], S: [18, 0, 0], N: [2, 0, 0], R: [84, -30, 0.97, 25], L: [84, -30, 0.97, 25], T: [0, 110] }],
  [h - 0.06, { P: [0, -0.12, 0.03], H: [14, 0, 0], S: [16, 0, 0], N: [2, 0, 0], R: [80, -30, 0.95, 25], L: [80, -30, 0.95, 25], T: [0, 130] }],
  [h + 0.03, { P: [0, -0.18, 0.04], H: [8, 0, 0], S: [24, 0, 0], N: [2, 0, 0], R: [50, -56, 0.97, 25], L: [50, -56, 0.97, 25], T: [0, -60] }],
  [h + 0.3, { P: [0, -0.14, 0.03], H: [8, 0, 0], S: [20, 0, 0], R: [50, -52, 0.92, 25], L: [50, -52, 0.92, 25], T: [0, 0] }], [h + 0.9, {}]] });
export default {
  base: 'u_idle', dyn: { tail: { k: 0.17, damp: 0.68, wind: 0.09, per: 2.5, lim: 40 } }, drop: ['u_a', 'u_b', 'u_c', 'u_four', 'u_cast'],
  clips: {
    q_t0: scythe(1.2), q_t1: scythe(0.805, ['q_t0', 1.545]),
    q_c0: claw(-1, 0.95, { up0: 82, mid: 20, up1: -50, sink: 0.13, lean: 26, twist: 36, T: 10 }), q_c1: claw(1, 0.53, { from: ['q_c0', 1.17], up0: 82, mid: 20, up1: -50, sink: 0.13, lean: 26, twist: 36, late: 0.02, T: 10 }), q_c2: slam(0.53, { from: ['q_c1', 0.755], down: 0.18, T: 20 }),
    q_r0: claw(-1, 0.65, { up0: -58, mid: -10, up1: 46, rise: 34, sink: 0.06, lean: 16, twist: 34, T: 10 }), q_r1: claw(1, 0.42, { from: ['q_r0', 0.83], up0: -58, mid: -10, up1: 46, rise: 34, sink: 0.06, lean: 16, twist: 34, late: 0.04, back2: [-10, 20, 0.75, 20], T: 0 }), q_r2: rip(0.42, { from: ['q_r1', 0.6], up: 48, in: -20, late: 0.05 }),
    q_sw: claw(1, 0.75, { up0: 6, mid: -6, up1: -14, step: 0.2, twist: 56, back: 140, T: 15 }),
  },
};
