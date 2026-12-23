// Models and clips of the v0.25 bosses (fields: see SKINNED_BOSS in skinnedMobs.js). The clips are Paragon ones, one hero per boss,
// retargeted onto our own rigs by tools/pipeline/py/sculpt_anim.py; tails, gowns and veils are simulated in the clip.
import stagGlb from '../assets/mobs/stag.glb';
import widowGlb from '../assets/mobs/widow.glb';
import sixfoldGlb from '../assets/mobs/sixfold.glb';

const base = { bakeH: 1, yaw: 0, girth: 1, veins: 0, edge: 0.68, variants: [[1, 1, 1]] };
export const NEW_SKINS = {
  // A black ape-beast under four antlers (Steel): claws, leaps, runs you down
  stag: { ...base, glb: stagGlb, idle: 's_idle', height: 6, rim: [0.3, 0.07, 0.03, 0.25], pat: 6, veinC: [0.9, 0.25, 0.06], mats: { hide: { tint: [2.4, 2.1, 2.0], rough: 0.5 }, ember: { veins: 0 } },
    move: { idle: 's_idle', run: ['s_walk', 3.6], sprint: ['s_run', 6] },
    moves: { hunt: ['s_bash', 's_break', 's_bash'], leapSlam: 's_dive', swipe: 's_a', stomp: 's_smash', cleave: ['s_a', 's_b', 's_c'], thorns: 's_smash', crescents: ['s_b', 's_break', 's_a'], turn: { c: 's_roar', h: [1.3, 2.2], out: 's_smash' } },
    impacts: { s_dive: 0.9, s_smash: 0.2, s_c: 0.4 }, die: ['s_die'], hit: 's_hit' },
  // A mourner in black crepe, face behind the veil, a crystal circling at her left that blazes when she strikes (Fey)
  widow: { ...base, glb: widowGlb, idle: 'm_idle', height: 5.4, rim: [0.1, 0.05, 0.2, 0.25], mats: { crepe: { tint: [0.9, 0.8, 1] }, veil: { tint: [0.9, 0.8, 1] } }, stride: false,
    move: { idle: 'm_idle', run: ['m_glide', 3.6], sprint: ['m_glide', 3.6] },
    moves: { dirge: ['m_a', 'm_b', 'm_e'], orbs: 'm_cast', gravebloom: { c: 'm_ri', h: [0.6, 1.1], out: 'm_r' }, voidWell: { c: 'm_ri', h: [0.6, 1.1], out: 'm_r' }, crescents: ['m_b', 'm_a', 'm_e'], bloodCage: 'm_rmb', thorns: 'm_e', turn: { c: 'm_wail', h: [0.2, 2.4], out: 'm_r' } },
    impacts: { m_a: 0.3, m_b: 0.3, m_cast: 0.3 }, die: ['m_die'], hit: 'm_hit' },
  // A flayed saint with three pairs of arms and a skull for a face, sweeping the floor with his skirts (Phase)
  sixfold: { ...base, glb: sixfoldGlb, idle: 'x_idle', height: 6.2, rim: [0.25, 0.12, 0.1, 0.2], mats: { saint: { tint: [0.5, 0.42, 0.37] } }, stride: false,
    move: { idle: 'x_idle', run: ['x_glide', 3], sprint: ['x_glide', 3] },
    moves: { sixHands: { c: 'x_loop', h: [0.2, 2.2], out: 'x_q' }, halo: ['x_c', 'x_d'], orbs: 'x_throw', crossCut: ['x_a', 'x_b', 'x_c', 'x_d'], umbral: ['x_pull', 'x_throw'], bloodWheel: { c: 'x_loop', h: [0.2, 2.2], out: 'x_alt' }, lanceMarch: ['x_q', 'x_alt'], turn: { c: 'x_ri', h: [0.2, 1.2], out: 'x_q' } },
    impacts: { x_q: 0.6 }, die: ['x_die'], hit: 'x_hit' },
};
