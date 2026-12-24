// Models and clips of the v0.25 bosses (fields: see SKINNED_BOSS in skinnedMobs.js). The clips are Paragon ones, one hero per boss,
// retargeted onto our own rigs by tools/pipeline/py/sculpt_anim.py; tails, gowns and veils are simulated in the clip.
import stagGlb from '../assets/mobs/stag.glb';
import widowGlb from '../assets/mobs/widow.glb';
import sixfoldGlb from '../assets/mobs/sixfold.glb';
import countGlb from '../assets/mobs/count.glb';
import hornGlb from '../assets/mobs/horn.glb';
import wingGlb from '../assets/mobs/wing.glb';
import dukeGlb from '../assets/mobs/duke.glb';
import clutchGlb from '../assets/mobs/clutch.glb';
import hunterGlb from '../assets/mobs/hunter.glb';
import tyrantGlb from '../assets/mobs/tyrant.glb';

const base = { bakeH: 1, yaw: 0, girth: 1, veins: 0, edge: 0.68, variants: [[1, 1, 1]] };
export const NEW_SKINS = {
  // A black ape-beast under four antlers (Steel): claws, leaps, runs you down
  stag: { ...base, glb: stagGlb, idle: 's_idle', height: 6, rim: [0.3, 0.07, 0.03, 0.25], pat: 6, veinC: [0.9, 0.25, 0.06], mats: { hide: { tint: [2.4, 2.1, 2.0], rough: 0.5 }, ember: { veins: 0 }, rags: { tint: [0.45, 0.4, 0.42] } },
    move: { idle: 's_idle', run: ['s_walk', 3.6], sprint: ['s_run', 6] },
    moves: { hunt: ['b_h0', 'b_h1', 'b_h0'], leapSlam: 's_dive', swipe: 's_a', stomp: 's_smash', cleave: ['s_a', 's_b', 's_c'], thorns: 's_smash', crescents: ['s_b', 's_break', 's_a'], turn: { c: 's_roar', h: [1.3, 2.2], out: 's_smash' } },
    impacts: { b_h0: 0.95, b_h1: 1.12 }, die: ['s_die'], hit: 's_hit' },
  // A mourner in black crepe, face behind the veil, a crystal circling at her left that blazes when she strikes (Fey)
  widow: { ...base, glb: widowGlb, idle: 'm_idle', height: 5.4, rim: [0.1, 0.05, 0.2, 0.25], mats: { crepe: { tint: [0.9, 0.8, 1] }, veil: { tint: [0.9, 0.8, 1] } }, stride: false,
    move: { idle: 'm_idle', run: ['m_glide', 3.6], sprint: ['m_glide', 3.6] },
    moves: { dirge: ['w_d0', 'w_d1'], orbs: 'm_cast', gravebloom: { c: 'w_gb', h: [0.94, 1.66], i: 2.4 }, voidWell: { c: 'w_vw', h: [0.7, 1.6], i: 2.8 }, crescents: ['w_c0', 'w_c1', 'w_c2'], bloodCage: { c: 'w_vw', h: [0.7, 1.6], i: 2.8 }, thorns: 'm_e', turn: { c: 'm_wail', h: [0.2, 2.4], out: 'w_d0' } },
    impacts: { w_d0: 1.15, w_d1: 0.735, w_c0: 0.65, w_c1: 0.42, w_c2: 0.42 },
    die: ['m_die'], hit: 'm_hit' },
  // A flayed saint with three pairs of arms and a skull for a face, sweeping the floor with his skirts (Phase)
  sixfold: { ...base, glb: sixfoldGlb, idle: 'x_idle', height: 6.2, rim: [0.25, 0.12, 0.1, 0.2], mats: { saint: { tint: [0.5, 0.42, 0.37] } }, stride: false,
    move: { idle: 'x_idle', run: ['x_glide', 3], sprint: ['x_glide', 3] },
    moves: { sixHands: 'z_six', halo: ['z_h0', 'z_h1'], orbs: 'x_throw', crossCut: ['z_x0', 'z_x1', 'z_x2'], umbral: ['z_u0', 'z_u1'], bloodWheel: { c: 'z_wh', h: [0.5, 2.6], out: 'z_h0' }, lanceMarch: ['z_u0', 'z_h0'], turn: { c: 'x_ri', h: [0.2, 1.2], out: 'x_q' } },
    impacts: { x_q: 0.6, z_x0: 0.9, z_x1: 0.56, z_x2: 0.56, z_h0: 1.25, z_h1: 0.875, z_u0: 1.1, z_u1: 0.665 }, die: ['x_die'], hit: 'x_hit' },
  // The old count in a floor-length coat (Yin): the coat's tails are simulated, bats leave from under it
  count: { ...base, glb: countGlb, idle: 'y_idle', height: 4.9, rim: [0.3, 0.05, 0.06, 0.25], mats: { coat: { tint: [0.6, 0.55, 0.55] }, ember: { veins: 0 }, rags: { tint: [0.45, 0.4, 0.42] } },
    move: { idle: 'y_idle', run: ['y_walk', 5], sprint: ['y_walk', 5] },
    moves: { swarm: ['v_sw0', 'v_sw1', 'v_sw2'], teleportStrike: 'y_r', crescents: ['v_c0', 'v_c1', 'v_c2'], gravebloom: { c: 'v_gb', h: [1.2, 1.68], i: 2.4 }, crossCut: ['v_x0', 'v_x1', 'v_x2'], bloodCage: { c: 'v_cage', h: [1.15, 2.2], i: 3.4 }, umbral: ['v_x0', 'v_sw1'], turn: { c: 'v_cage', h: [1.15, 2.2], out: 'y_r' } },
    impacts: { v_sw0: 0.8, v_sw1: 1.05, v_sw2: 1.05, v_c0: 0.65, v_c1: 0.42, v_c2: 0.42, v_x0: 0.9, v_x1: 0.56, v_x2: 0.56 },
    die: ['y_die'], hit: 'y_hit' },
  // Black muscle under a ring of horns (Terra)
  horn: { ...base, glb: hornGlb, idle: 't_idle', height: 5.8, rim: [0.32, 0.14, 0.03, 0.25], mats: { hide: { tint: [1.6, 1.45, 1.4], rough: 0.5 }, ember: { veins: 0 }, rags: { tint: [0.45, 0.4, 0.42] } },
    move: { idle: 't_idle', run: ['t_walk', 5], sprint: ['t_walk', 5] },
    moves: { crescentFan: ['h_f0', 'h_f1'], leapSlam: 't_q', cleave: ['t_a', 't_b', 't_c'], stomp: 't_ri', shockwave: 'h_sw', thorns: 't_ri', bloodWheel: { c: 't_ri', h: [0.9, 1.3], out: 't_q' }, turn: { c: 't_ri', h: [0.8, 1.3], out: 't_q' } },
    impacts: { h_f0: 1.15, h_f1: 0.735, h_sw: 0.9 }, die: ['t_die'], hit: 't_hit' },
  // A flayed angel, wings and tail alive (Aurora)
  wing: { ...base, glb: wingGlb, idle: 'a_idle', height: 5.6, rim: [0.4, 0.08, 0.03, 0.25], mats: { flesh: { tint: [0.75, 0.6, 0.58], rough: 0.45 }, ember: { veins: 0 }, rags: { tint: [0.45, 0.4, 0.42] } },
    move: { idle: 'a_idle', run: ['a_walk', 5], sprint: ['a_walk', 5] },
    moves: { bloodSpiral: { c: 'n_sp', h: [1.05, 2.0], i: 2.9 }, dive: 'a_e', crossCut: ['a_a', 'a_b', 'a_c', 'a_d'], crescents: ['a_a', 'a_c', 'a_b'], orbs: 'n_or', lanceMarch: ['a_q', 'a_d'], gravebloom: { c: 'a_cast', h: [0.35, 0.75], out: 'a_q' }, turn: { c: 'a_cast', h: [0.35, 0.75], out: 'a_r' } },
    impacts: { a_r: 1.15, n_or: 0.3 }, die: ['a_die'], hit: 'a_hit' },
  // A horned lord in plate and rags who fights in measure (Greystone)
  duke: { ...base, glb: dukeGlb, idle: 'g_idle', height: 5.4, rim: [0.22, 0.03, 0.05, 0.22], mats: { plate: { tint: [0.42, 0.4, 0.42], rough: 0.5 }, ember: { veins: 0 }, rags: { tint: [0.45, 0.4, 0.42] } },
    move: { idle: 'g_idle', run: ['g_walk', 5], sprint: ['g_walk', 5] },
    moves: { drums: ['d_dr0', 'd_dr1', 'd_dr2', 'd_dr1'], cleave: ['d_cl0', 'd_cl1', 'd_cl2'], leapSlam: 'd_leap', crossCut: ['d_x0', 'd_x1', 'd_x0'], stomp: 'd_st', crescents: ['d_cl0', 'd_cl1', 'd_x1'], thorns: 'd_st', turn: { c: 'g_q', h: [0.4, 1.0], out: 'g_e' } },
    impacts: { d_dr0: 0.95, d_dr1: 0.6, d_dr2: 0.6, d_cl0: 0.95, d_cl1: 0.53, d_cl2: 0.53, d_x0: 0.9, d_x1: 0.56, d_st: 1, d_leap: 1.5 },
    die: ['g_die'], hit: 'g_hit' },
  // A hill of thorns with a second pair of arms at the belly (Crunch)
  clutch: { ...base, glb: clutchGlb, idle: 'c_idle', height: 5.4, rim: [0.1, 0.15, 0.03, 0.2], mats: { chitin: { tint: [0.45, 0.47, 0.42], rough: 0.45 }, ember: { veins: 0 }, rags: { tint: [0.45, 0.4, 0.42] } },
    move: { idle: 'c_idle', run: ['c_walk', 5], sprint: ['c_walk', 5] },
    moves: { grasp: { c: 'k_gr', h: [0.8, 1.5], i: 2 }, swipe: 'c_hook', stomp: 'k_st', leapSlam: 'c_dash', shockwave: 'k_sw', voidWell: { c: 'k_gr', h: [0.8, 1.5], i: 2 }, thorns: 'k_st', turn: { c: 'k_gr', h: [0.8, 1.5], out: 'c_up' } },
    impacts: { k_st: 1, k_sw: 0.9 }, die: ['c_die'], hit: 'c_hit' },
  // A grey hunter in a red-lined coat with a long gun (Revenant)
  hunter: { ...base, glb: hunterGlb, idle: 'r_idle', height: 4.5, rim: [0.16, 0.18, 0.28, 0.22], mats: { ember: { veins: 0 }, rags: { tint: [0.45, 0.4, 0.42] } },
    move: { idle: 'r_idle', run: ['r_walk', 5], sprint: ['r_walk', 5] },
    moves: { volley: ['g_v0', 'g_v1'], lanceMarch: ['r_r', 'r_e'], crossCut: ['g_x0', 'g_x1', 'g_x2'], orbs: 'r_cast', gravebloom: { c: 'r_rl', h: [0.2, 1.4], out: 'r_q' }, bloodCage: { c: 'r_rl', h: [0.2, 1.4], out: 'r_r' }, halo: ['g_ha', 'g_ha'], turn: { c: 'r_rl', h: [0.2, 1.4], out: 'r_r' } },
    impacts: { g_v0: 0.95, g_v1: 0.49, g_x0: 0.9, g_x1: 0.56, g_x2: 0.56, g_ha: 1.25 }, die: ['r_die'], hit: 'r_hit' },
  // A dragon's hunch in bone plate and chains, two tails (Grux)
  tyrant: { ...base, glb: tyrantGlb, idle: 'u_idle', height: 5.2, rim: [0.25, 0.07, 0.02, 0.2], mats: { scale: { tint: [0.45, 0.4, 0.4], rough: 0.5 }, ember: { veins: 0 }, rags: { tint: [0.45, 0.4, 0.42] } },
    move: { idle: 'u_idle', run: ['u_walk', 5], sprint: ['u_walk', 5] },
    moves: { tailScythe: ['q_t0', 'q_t1', 'q_t1', 'q_t1'], leapSlam: 'u_ko', cleave: ['q_c0', 'q_c1', 'q_c2'], swipe: 'q_sw', crescents: ['q_r0', 'q_r1', 'q_r2'], bloodWheel: { c: 'u_roar', h: [0.7, 1.4], out: 'u_pain' }, shockwave: 'u_pain', turn: { c: 'u_roar', h: [0.7, 1.4], out: 'u_ko' } },
    impacts: { q_t0: 1.2, q_t1: 0.805, q_c0: 0.95, q_c1: 0.53, q_c2: 0.53, q_r0: 0.65, q_r1: 0.42, q_r2: 0.42, q_sw: 0.75, u_ko: 0.73 }, die: ['u_die'], hit: 'u_hit' },
};
