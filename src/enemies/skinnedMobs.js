// Real skinned monsters (Blender-built GLB: decimated character + Paragon clips, see tools/blender/build_mob.py).
// Rendering cost stays flat for hundreds of mobs: every clip is BAKED once at load into a float texture of bone
// matrices (one row per frame, 4 texels per bone), and each type × skin draws as ONE InstancedMesh whose vertex
// shader skins from that texture. Per instance the CPU only writes: two clip rows + fraction (current clip and
// the one it is cross-fading from), the fade weight, and a few FX scalars (hit flash, spawn reveal, death dissolve).
// Sim → animation: move = idle/run/sprint by speed (playback rate follows speed), windup = attack clip up to its
// impact frame, recover = the rest of the swing, death = a death clip on a renderer-owned corpse, then sink + dissolve.
// Until a GLB is parsed, mobRender's procedural model keeps drawing that type (has(type) is false).
import { GORE, GORE_HEAD, GORE_MAP, GORE_ROUGH, GORE_METAL } from './gore.js';
import * as THREE from 'three';
import { bossPose } from './bossPose.js';
import { FORGE, forger } from './forge.js';
import { CH, IN, MANNER, DEFAULT, POSE_W, RT, bodyMatrices, drive, heave, diveEta, newBody, resetBody, windUp } from './bodyLanguage.js';
import { gltfLoader } from '../core/gltf.js';
import { capTexture } from '../core/texcap.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { assetBuffer, assetUrl } from '../core/assets.js';
import { GFX } from '../core/gfx.js';
import { AI, MAX_MOBS } from './mobs.js';
import { groundAt } from '../world/collision.js';
import { ANIM } from './mobRender.js';
import mutantGlb from '../assets/mobs/mutant.glb';
import goblinGlb from '../assets/mobs/goblin.glb';
import knightGlb from '../assets/mobs/knight.glb';
import witchGlb from '../assets/mobs/witch.glb';
import ghostGlb from '../assets/mobs/ghost.glb';
import mutantLod from '../assets/mobs/mutant_lod.glb';
import queenGlb from '../assets/mobs/queen.glb';
import reaperGlb from '../assets/mobs/reaper.glb';
import goblinLod from '../assets/mobs/goblin_lod.glb';
import knightLod from '../assets/mobs/knight_lod.glb';
import witchLod from '../assets/mobs/witch_lod.glb';
import orkGlb from '../assets/mobs/ork.glb'; import orkLod from '../assets/mobs/ork_lod.glb';
import necroGlb from '../assets/mobs/necro.glb'; import necroLod from '../assets/mobs/necro_lod.glb';
import flayedGlb from '../assets/mobs/flayed.glb'; import flayedLod from '../assets/mobs/flayed_lod.glb';
import zombieGlb from '../assets/mobs/zombie.glb';
import demonGlb from '../assets/mobs/demon.glb';
import stalkerGlb from '../assets/mobs/stalker.glb';
import { NEW_SKINS } from './newBossSkins.js';
import { buildDetails, appendDetails } from './mobDetails.js';
import m1d1 from '../assets/mobs/mutant_s1_d_q1.webp'; import m1d2 from '../assets/mobs/mutant_s1_d_q2.webp';
import m1n1 from '../assets/mobs/mutant_s1_n_q1.webp'; import m1n2 from '../assets/mobs/mutant_s1_n_q2.webp';
import m1o from '../assets/mobs/mutant_s1_orm.webp';
import m2d1 from '../assets/mobs/mutant_s2_d_q1.webp'; import m2d2 from '../assets/mobs/mutant_s2_d_q2.webp';
import m2n1 from '../assets/mobs/mutant_s2_n_q1.webp'; import m2n2 from '../assets/mobs/mutant_s2_n_q2.webp';
import m2o from '../assets/mobs/mutant_s2_orm.webp';
import m3d1 from '../assets/mobs/mutant_s3_d_q1.webp'; import m3d2 from '../assets/mobs/mutant_s3_d_q2.webp';
import m3n1 from '../assets/mobs/mutant_s3_n_q1.webp'; import m3n2 from '../assets/mobs/mutant_s3_n_q2.webp';
import m3o from '../assets/mobs/mutant_s3_orm.webp';

const FPS = 30;
const MUTANT_SKINS = [[m1d1, m1d2, m1n1, m1n2, m1o], [m2d1, m2d2, m2n1, m2n2, m2o], [m3d1, m3d2, m3n1, m3n2, m3o]];
// type → model. height: target standing height (m) at scale 1. yaw: model forward correction (rad).
// move: [clip, native ground speed m/s] by speed band. atk: attack clips; the frame that hits is found by the bake (impacts: { clip: share of its length } overrides it). die: death clips.
// Types sharing a glb share one bake (normalised to bakeH); height/girth then scale the instance, tint/rim/veins restyle it,
// and each type drives its own clip set (different Paragon heroes) so the horde never reads as one rig copy-pasted.
const MUTANT = { planted: /^(c_)?(run|sprint)$/, glb: mutantGlb, lod: mutantLod, skins: MUTANT_SKINS, bakeH: 1.75, yaw: 0, idle: 'idle', fly: 0.8 };
export const SKINNED = {
  ghoul: { ...MUTANT, height: 1.75, girth: 1, tint: [1, 1, 1], rim: null, veins: 0.7, pat: 1, veinC: [0.75, 0.06, 0.05],
    move: { idle: 'idle', run: ['run', 3.6], sprint: ['sprint', 6.5] }, atk: ['atkA', 'atkB', 'atkC'], die: ['dieA', 'dieB', 'dieC', 'dieD'], hit: 'hit' },
  // juggernaut: a hulking war-brute in hide and iron with a great axe, charred skin cracked with molten veins; overhead and
  // diagonal axe slams (own Maya clip set)
  juggernaut: { planted: /^run$/, glb: orkGlb, lod: orkLod, bakeH: 1, yaw: 0, idle: 'idle', height: 3.2, girth: 1.1, veins: 0.7, rim: [0.45, 0.06, 0.04, 0.18], pat: 2, veinC: [0.95, 0.22, 0.05],
    variants: [[1, 1, 1], [0.8, 0.74, 0.72]],
    mats: { lambert1: { tint: [0.55, 0.47, 0.45] }, lambert2: { tint: [0.6, 0.55, 0.52] } },
    move: { idle: 'idle', run: ['run', 2.1], sprint: ['run', 2.1] }, atk: ['atkB', 'atkC'], die: ['die'], dieSkip: { die: 1.6 }, dieRate: 1.35, hit: 'wound' },
  // flayed ("Nailbound"): a skinned penitent with planks nailed through its back; jogs in, flails with both arms and
  // goes into a frenzied sprint once it is half dead (Grux clips, retargeted)
  flayed: { planted: /^(run|sprint)$/, fly: 0.7, glb: flayedGlb, lod: flayedLod, bakeH: 1, yaw: 0, idle: 'idle', height: 2.35, girth: 1.05, veins: 0.85, rim: [0.5, 0.08, 0.05, 0.16], pat: 3, veinC: [0.7, 0.04, 0.05],
    variants: [[1, 1, 1], [0.82, 0.74, 0.72]],
    mats: { m_body: { tint: [0.85, 0.72, 0.7] }, m_plank: { tint: [0.6, 0.52, 0.46] } },
    move: { idle: 'idle', run: ['run', 4.3], sprint: ['sprint', 7.7] }, atk: ['atkA', 'atkB', 'atkC'], die: ['dieA', 'dieB'], hit: 'hit' },
  // bloater: a swollen grey-violet corpse laced with blood veins; walks with both hands under its belly (Feng Mao), doubles over, is thrown open and swells during its windup, always bursts
  bloater: { ...MUTANT, height: 2.1, girth: 1.5, tint: [0.42, 0.34, 0.38], rim: [0.5, 0.1, 0.05, 0.15], veins: 1.0, swell: 0.1, belly: { y: 0.3, z: 0, r: 0.26, out: 0.13 }, pat: 9, veinC: [0.85, 0.28, 0.06],
    move: { idle: 'b_idle', run: ['b_walk', 2.6], sprint: ['b_walk', 2.6] }, atk: ['b_burst'], impacts: { b_burst: 0.95 / 1.1 }, die: [], hit: 'b_hit', cad: [0.68, 1.6, 0.5], warp: [0.6, 1.5] },
  // champion: flayed-red brawler, fast boxing combos and an uppercut (Crunch)
  champion: { ...MUTANT, height: 2.3, girth: 1.08, tint: [0.5, 0.33, 0.31], rim: [0.45, 0.05, 0.06, 0.15], veins: 1.0, pat: 3, veinC: [0.55, 0.02, 0.09],
    move: { idle: 'c_idle', run: ['c_run', 4.0], sprint: ['c_sprint', 7.0] }, atk: ['c_atkA', 'c_atkB', 'c_atkC', 'c_atkD'], quick: 1.5, impacts: { c_atkD: 0.4 },   // D is a leap: it comes down on the hit
    die: ['c_die', 'c_dieB', 'c_dieC'], hit: 'c_hit' },
  // imp: the goblin re-skinned into a soot-black hell-imp with ember veins — skirmisher: frenzied stabs, slash, pounce (Bento Goblin)
  imp: { fly: 1, glb: goblinGlb, lod: goblinLod, bakeH: 1, yaw: 0, idle: 'idle', height: 1.09, girth: 1.05, veins: 0.9, rim: [0.5, 0.06, 0.04, 0.15], pat: 4, veinC: [0.85, 0.06, 0.04],
    variants: [[1, 1, 1], [0.8, 0.72, 0.72]],
    mats: { Body: { tint: [0.3, 0.16, 0.15] }, Neck: { tint: [0.3, 0.16, 0.15] }, Helmet: { tint: [0.32, 0.28, 0.28] },
      Gauntlet: { tint: [0.34, 0.3, 0.3] }, Spear: { tint: [0.4, 0.36, 0.36] }, LipRim: { tint: [0.35, 0.12, 0.1] }, Mouth: { tint: [0.6, 0.15, 0.12] } },
    move: { idle: 'idle', run: ['lope_run', 4.7], sprint: ['lope_run', 4.7] }, cad: [0.8, 1.7, 0.5], warp: [0.6, 1.6], atk: ['clawA', 'clawB', 'pounce'], die: ['dieA', 'dieB'], dieSkip: { dieA: 0.8, dieB: 0.7 }, dieRate: 1.25, hit: 'hit' },
  // shieldbearer: the knight in blackened, blood-rusted plate — slow guard-walk, raises its blade guard while blocking (Bento Knight)
  shieldbearer: { glb: knightGlb, forge: 'knight', lod: knightLod, bakeH: 1, yaw: 0, idle: 'idle', height: 2.5, girth: 1.12, veins: 0.8, rim: [0.4, 0.42, 0.48, 0.15], pat: 5, veinC: [0.2, 0.2, 0.24],
    variants: [[1, 1, 1], [0.85, 0.8, 0.8]],
    mats: { Body: { tint: [0.36, 0.33, 0.33] }, Helmet: { tint: [0.3, 0.27, 0.27] }, Gauntlet: { tint: [0.34, 0.31, 0.31] }, Longsword: { tint: [0.55, 0.5, 0.5] } },
    move: { idle: 'idle', run: ['run', 1.6], sprint: ['run', 1.6] }, atk: ['atkA', 'atkB', 'atkC'], die: ['dieA', 'dieB'], hit: 'hit', block: 'block' },
  // warden: the same plate rig blown up into a 4.6 m tarnished-gold executioner — planted guard; three slams made for its wind-up of exactly 1 s (mixclips.mjs): coil, haul the blade up, hold, strike
  warden: { glb: knightGlb, forge: 'knight', lod: knightLod, bakeH: 1, yaw: 0, idle: 'idle', height: 4.6, girth: 1.3, veins: 0.6, rim: [0.5, 0.45, 0.35, 0.15], pat: 6, veinC: [0.5, 0.32, 0.08],
    variants: [[1, 1, 1], [0.85, 0.8, 0.75]],
    mats: { Body: { tint: [0.42, 0.32, 0.18] }, Helmet: { tint: [0.38, 0.28, 0.15] }, Gauntlet: { tint: [0.3, 0.24, 0.15] }, Longsword: { tint: [0.5, 0.42, 0.32] } },
    move: { idle: 'w_idle', run: ['w_run', 3.3], sprint: ['w_run', 3.3] }, atk: ['w_slam', 'w_smash', 'w_leap'], impacts: { w_slam: 1 / 2.1, w_smash: 1 / 2.1, w_leap: 1 / 2.1 }, die: ['dieA', 'dieB'], hit: 'w_hit' },
  // acolyte: the witch as a gaunt black-robed blood-caster gliding over the floor; channels the beam with both hands (Bento Witch)
  acolyte: { glb: witchGlb, forge: 'witch', lod: witchLod, bakeH: 1, yaw: 0, idle: 'idle', height: 2.25, girth: 1, veins: 0.9, rim: [0.5, 0.05, 0.06, 0.18], outline: 0x9a0f1c, pat: 7, veinC: [0.85, 0.06, 0.04],
    variants: [[1, 1, 1], [0.8, 0.75, 0.8]],
    mats: { Body: { tint: [0.24, 0.2, 0.22] }, Helmet: { tint: [0.5, 0.42, 0.4] }, Gauntlet: { tint: [0.3, 0.25, 0.25] }, Staff: { tint: [0.35, 0.28, 0.26] },
      LipRim: { tint: [0.4, 0.1, 0.1] }, Mouth: { tint: [0.5, 0.1, 0.1] } },
    stride: false, hover: 0.075,
    move: { idle: 'idle', run: ['b_glide', 2.4], sprint: ['b_glide', 2.4] }, atk: ['bi_ring', 'b_rift'], die: ['dieA', 'dieB', 'dieC'], dieRate: 1.6, hit: 'hit' },   // arms flung up or head thrown back, then thrust as the beam fires
  // priest: a hooded plague necromancer with a scythe-staff (own clip set; walk = FengMao legs + its own staff arm)
  priest: { fade: 0.3, glb: necroGlb, lod: necroLod, bakeH: 1, yaw: 0, idle: 'idle', height: 2.4, girth: 1.0, veins: 1.0, rim: [0.45, 0.08, 0.1, 0.18], pat: 10, veinC: [0.55, 0.02, 0.09],
    variants: [[1, 1, 1], [0.85, 0.82, 0.78]],
    mats: { phong1: { tint: [0.3, 0.26, 0.24], rough: 0.85, metal: 0 }, phong3: { tint: [0.75, 0.62, 0.42], rough: 0.4, metal: 0.6 } },
    hold: { from: 'roar', t: 0, clips: ['idle', 'cast'], bones: /^(scythe_\d|transform1|Necromancer_RightHand(Thumb|Index|Middle|Ring|Pinky)\d)$/ },   // those clips let the scythe hover behind the head
    move: { idle: 'idle', run: ['run', 2.0], sprint: ['run', 2.0] }, atk: ['atkA', 'cast'], die: ['die'], dieSkip: { die: 2.3 }, hit: 'hit' },
  // wraith: a drowned-bride ghost in ash-grey with a pale blood rim; stalks, then dives. Always floats → dies as mist (no death clip)
  wraith: { glb: ghostGlb, bakeH: 1, yaw: 0, idle: 'idle', height: 2.2, girth: 1, veins: 0.55, rim: [0.55, 0.55, 0.62, 0.3], pat: 8, veinC: [0.34, 0.35, 0.4],
    variants: [[1, 1, 1], [0.8, 0.8, 0.9]],
    mats: { Body: { tint: [0.34, 0.31, 0.36] }, Dress: { tint: [0.16, 0.14, 0.17] }, Hair: { tint: [0.1, 0.09, 0.1] } }, yOff: -0.45,
    move: { idle: 'hover_hang', run: ['hover_fly', 5.0], sprint: ['hover_fly', 5.0] }, atk: ['g_dive', 'g_dive2'], impacts: { g_dive: 0.6 / 1.85, g_dive2: 0.6 / 1.85 }, grab: 1, die: [], hit: 'hit', stride: false },
};
// seconds into each boss move at which its hazard lands (bossAI MOVES): the clip's impact frame is put there
// Bosses (bossAI masters, m.boss && !m.part). moves: boss move → clip (played once from the move's start). H = BOSS_CFG height × 1.25.
const KNIGHT = { glb: knightGlb, forge: 'knight', bakeH: 1, yaw: 0, idle: 'idle' }, WITCH = { glb: witchGlb, forge: 'witch', bakeH: 1, yaw: 0, idle: 'idle' };
export const SKINNED_BOSS = {
  // The Iron Penitent: a 10 m masked colossus in riveted iron with a cleaver (own clip set): overhead slam, screaming
  // chest-laser, leaping stomp
  penitent: { glb: zombieGlb, forge: 'zombie', bakeH: 1, yaw: 0, idle: 'idle', height: 7, girth: 1.1, veins: 0.6, rim: [0.5, 0.08, 0.04, 0.2], variants: [[1, 1, 1]], pat: 6, veinC: [0.85, 0.06, 0.04],
    mats: { Mat_Armor: { tint: [0.55, 0.5, 0.48] }, Mat_Mask: { tint: [0.7, 0.62, 0.5] }, Mat_Weapon: { tint: [0.6, 0.55, 0.5] }, Mat_Body: { tint: [0.6, 0.5, 0.48] } },
    move: { idle: 'n_idle', run: ['walk', 3.9], sprint: ['walk', 3.9] },
    moves: { shockwave: ['n_1', 'n_2'], eyeLaser: { c: 'p_stare', h: [1.0, 1.8] }, stomp: 'n_2', chainWell: { c: 'n_stun', h: [0.9, 1.5], out: 'n_1' }, furnace: { c: 'p_forge', h: [1.0, 1.8] }, bloodWheel: { c: 'n_stun', h: [0.9, 1.5], out: 'n_2' }, lanceMarch: ['n_1', 'n_2'], turn: { c: 'n_stun', h: [0.8, 1.5], out: 'n_3', i: 1.0 } }, die: ['dieA', 'dieB'], dieSkip: { dieA: 2.7, dieB: 1.2 }, hit: 'dmg' },
  // The Unlit King: a pitch-black horned demon lord with a burning orb (own clip set): douse cast, blink claw, kick
  unlit: { glb: demonGlb, forge: 'demon', bakeH: 1, yaw: 0, idle: 'idle', height: 5.6, girth: 1, veins: 1.0, rim: [0.5, 0.05, 0.05, 0.2], variants: [[1, 1, 1]], pat: 8, veinC: [0.2, 0.2, 0.25],
    mats: { Demon: { tint: [0.13, 0.11, 0.12], rough: 0.55 }, Ball: { tint: [1.6, 0.45, 0.15], rough: 0.3, veins: 0 } },
    move: { idle: 'l_idle', run: ['l_walk', 5.1], sprint: ['l_walk', 5.1] },
    moves: { douse: 'l_cast', teleportStrike: ['l_c', 'l_a'], swipe: 'l_b', voidWell: { c: 'u_draw', h: [1.0, 1.5], out: 'u_rend' }, umbral: ['l_ult', 'l_c', 'l_b'], crescents: ['l_b', 'l_c', 'l_mark'], bloodCage: 'l_mark', turn: { c: 'l_rec', h: [0.02, 0.6], out: 'l_cast' } }, die: ['l_dieB'], hit: 'hit' },
  // The Bellwarden: bone-white plate streaked with blood (knight): shoulder-charge dash, riposte throw, full combo
  bellwarden: { ...KNIGHT, height: 5.0, girth: 1.12, veins: 1.0, rim: [0.55, 0.1, 0.08, 0.18], variants: [[1, 1, 1]], pat: 5, veinC: [0.55, 0.02, 0.09],
    mats: { Body: { tint: [0.78, 0.72, 0.66] }, Helmet: { tint: [0.7, 0.62, 0.55] }, Gauntlet: { tint: [0.55, 0.2, 0.18] }, Longsword: { tint: [0.6, 0.55, 0.5] } },
    move: { idle: 'k_idle', run: ['k_walk', 4.6], sprint: ['k_walk', 4.6] },
    moves: { glaiveDash: 'k_ram', boomerang: 'k_throw', swipe: 'k_a', bellDrop: ['k_toll'], crossCut: ['k_a', 'k_b', 'k_c'], crescents: ['k_c', 'k_d', 'k_a'], bloodCage: 'k_r', bloodWheel: { c: 'k_r', h: [0.95, 1.2], out: 'k_d' }, turn: { c: 'k_r', h: [0.95, 1.2], out: 'k_c' } }, gripClip: 'k_idle', impacts: { k_throw: 0.35 }, die: ['dieB'], hit: 'w_hit' },
  // The Hollow Bishop: a towering levitating prelate in bone and gold (witch): summoning circle, overhead storm, push
  bishop: { ...WITCH, height: 5.4, girth: 1.1, veins: 0.9, rim: [0.8, 0.6, 0.25, 0.2], variants: [[1, 1, 1]], pat: 7, veinC: [0.9, 0.5, 0.15],
    mats: { Body: { tint: [0.82, 0.76, 0.62] }, Helmet: { tint: [0.9, 0.82, 0.62] }, Gauntlet: { tint: [0.6, 0.45, 0.2] }, Staff: { tint: [0.7, 0.55, 0.25] },
      LipRim: { tint: [0.4, 0.1, 0.1] }, Mouth: { tint: [0.4, 0.1, 0.1] } },
    move: { idle: 'b_idle', run: ['b_glide', 3.0], sprint: ['b_glide', 3.0] },
    moves: { lanceMarch: ['b_slam', 'b_thrust'], bloodCage: 'b_thrust', thorns: 'b_rift', holyBeams: 'b_rift', orbs: 'b_cast', requiem: { c: 'w_mass', h: [1.0, 1.55], out: 'b_rift' }, halo: ['w_halo', 'b_slam'], turn: { c: 'w_mass', h: [1.0, 1.55], out: 'b_rift' } }, die: ['b_die'], hit: 'hit', gripClip: 'b_idle', stride: false },
  // Lady Verdigris: a poisoner in tarnished copper-green and black (witch): brewing idle, curse, sweeping fling, ritual
  verdigris: { ...WITCH, height: 4.8, girth: 1, veins: 1.0, rim: [0.3, 0.5, 0.4, 0.18], variants: [[1, 1, 1]], pat: 1, veinC: [0.15, 0.45, 0.25],
    mats: { Body: { tint: [0.2, 0.32, 0.27] }, Helmet: { tint: [0.4, 0.55, 0.45] }, Gauntlet: { tint: [0.15, 0.2, 0.18] }, Staff: { tint: [0.3, 0.42, 0.33] },
      LipRim: { tint: [0.2, 0.3, 0.25] }, Mouth: { tint: [0.3, 0.1, 0.1] } },
    move: { idle: 'v_idle', run: ['v_walk', 3.3], sprint: ['v_walk', 3.3] },
    moves: { flasks: ['v_flingA', 'v_flingB'], poisonPools: 'v_hex', orbs: 'v_flingB', gasLanes: 'v_heave', gravebloom: { c: 'w_grow', h: [1.0, 1.7] }, bloodCage: 'v_hex', thorns: 'v_heave', turn: { c: 'v_brew', h: [0.5, 1.1], out: 'v_heave' } }, die: ['dieC'], hit: 'hit' },
  // Carrion Matriarch: the vampiric blight queen spider: leap, egg-laying brood, abdomen sweep; burrows away when slain
  matriarch: { glb: queenGlb, bakeH: 1, yaw: 0, idle: 'idle', height: 4.2, girth: 1, veins: 1.0, rim: [0.6, 0.08, 0.05, 0.2], variants: [[1, 1, 1]], pat: 2, veinC: [0.55, 0.02, 0.09],
    mats: { Body: { tint: [0.75, 0.6, 0.6] }, Legs: { tint: [0.6, 0.5, 0.5] } },
    impacts: { swipe: 2.85 }, move: { idle: 'idle', run: ['run', 4.5], sprint: ['run', 4.5] }, moves: { leapSlam: 'leap', brood: 'brood', swipe: 'swipe', gravebloom: 'brood', cleave: ['swipe', 'lash'], thorns: 'brood', crescents: ['lash', 'swipe'], turn: 'brood' }, die: ['die'], hit: 'hit', stride: false, feet: /^Leg_(Back|Fore|Mid)_2_[LR]$/, legs: /^Leg_/, tread: { run: { cyc: 3, duty: 0.62, reach: 0.52, lift: 0.2 } }, alias: { lash: ['swipe', 0.37] } },
  // The Choir: three levitating cantors in bone-white and dried-blood robes (witch rig, one per head; the master and
  // its two linked parts each draw one). Moves are sung in unison.
  choir: { ...WITCH, height: 4.6, girth: 1, veins: 0.7, rim: [0.9, 0.75, 0.5, 0.25], pat: 7, veinC: [0.6, 0.05, 0.08], yOff: -2.2,
    variants: [[1, 1, 1], [0.92, 0.86, 0.8], [0.84, 0.78, 0.76]],
    mats: { Body: { tint: [0.86, 0.8, 0.72] }, Helmet: { tint: [0.5, 0.08, 0.08] }, Gauntlet: { tint: [0.7, 0.55, 0.3] }, Staff: { tint: [0.75, 0.6, 0.3] },
      LipRim: { tint: [0.35, 0.05, 0.05] }, Mouth: { tint: [0.3, 0.02, 0.02] } }, stride: false,
    move: { idle: 'c_idle', run: ['c_idle', 3], sprint: ['c_idle', 3] }, impacts: { c_sing: 0.03 },
    moves: { crossBeams: 'w_cross', harmony: { c: 'w_pray', h: [1.0, 2.0], out: 'w_fall' }, orbs: 'w_spit', canon: ['w_tollA', 'w_tollB'], requiem: { c: 'w_weep', h: [1.0, 1.6], out: 'w_scream' }, lanceMarch: 'w_judge', thorns: 'w_raise', turn: { c: 'w_weep', h: [1.0, 1.6], out: 'w_scream' } }, die: ['dieC'], hit: 'hit' },
  // Mother of Moths: the winged reaper rig gone dusty ash-ivory and brown, hovering high (Serath clips)
  moths: { glb: reaperGlb, forge: 'reaper', bakeH: 1, yaw: 0, idle: 'idle', height: 5.0, girth: 1.05, veins: 0.6, rim: [0.75, 0.6, 0.4, 0.25], variants: [[1, 1, 1]], pat: 3, veinC: [0.55, 0.4, 0.2],
    mats: { Material: { tint: [0.92, 0.82, 0.66] } }, stride: false,
    move: { idle: 'hover', run: ['hover', 5], sprint: ['hover', 5] },
    moves: { mothSwarm: 'r_burst', darkPatches: 'r_sow', dive: 'r_plunge', spiral: 'r_spiral', canon: ['atkB', 'atkA'], bloodCage: 'atkC', lanceMarch: ['flap', 'atkB'], turn: { c: 'r_pass', h: [1.0, 2.1], out: 'r_clap' } }, die: ['die'], hit: 'hit' },
  // The Iron Stalker: blackened clockwork scorpion, brass-lit joints. Six-leg tripod walk + sting / scythes / leap / roar
  // (all authored procedurally with IK in tools/blender/stalker_anim.py; stride measured there: 2.5 model-m/s at bakeH)
  stalker: { glb: stalkerGlb, forge: 'stalker', bakeH: 1, yaw: Math.PI, idle: 'idle', height: 7, girth: 1, veins: 0.4, rim: [0.9, 0.5, 0.18, 0.3], variants: [[1, 1, 1]], pat: 6, veinC: [0.9, 0.45, 0.1],
    mats: { Body: { tint: [1.5, 1.38, 1.25] }, 'Tail Teeth and gear.002': { tint: [1.6, 1.45, 1.25] } }, stride: false,
    move: { idle: 'idle', run: ['walk', 4.0], sprint: ['walk', 4.0] }, moves: { tailSting: 's_sting', swipe: 's_reap', leapSlam: 's_leap', glaiveDash: 's_ram', shockwave: ['s_pound'], mortar: 's_lob', cleave: ['s_hewL', 's_hewR', 's_sting'], crescents: ['s_hewL', 's_hewR'], bloodWheel: { c: 's_wheel', h: [0.9, 1.6], out: 's_pound' }, turn: 'roar' },
    die: ['die'], hit: 'hit', feet: /^(LegBone1L003|LegBone2L003|Leg3L003|RegBone1031R|RegBone2003R|RegBone3R)$/ },
  // Herald of the Last Bell: the winged scythe-reaper, hovering on beating wings (Serath clips retargeted onto its rig)
  herald: { glb: reaperGlb, forge: 'reaper', bakeH: 1, yaw: 0, idle: 'idle', height: 6.5, girth: 1, veins: 0.9, rim: [0.7, 0.12, 0.08, 0.25], variants: [[1, 1, 1]], pat: 8, veinC: [0.85, 0.06, 0.04],
    mats: { Material: { tint: [0.55, 0.45, 0.45] } }, stride: false,
    impacts: { f_mb: 0.15 }, move: { idle: 'hover', run: ['hover', 4], sprint: ['hover', 4] },
    moves: { holyBeams: 'r_cross', bloodCage: 'f_cast', thorns: 'f_mb', bloodWheel: { c: 'f_slow', h: [0.3, 0.5], out: 'f_a' }, lanceMarch: ['f_slow', 'f_mb'], eyeLaser: { c: 'r_stare', h: [1.0, 1.8] }, shockwave: ['f_mb', 'f_c'], boomerang: 'f_ma', flasks: ['f_b', 'f_c'], leapSlam: 'r_meteor', teleportStrike: ['f_c', 'f_ma'], stomp: 'land', mothSwarm: 'r_burst', requiem: { c: 'r_pass', h: [1.0, 2.1], out: 'r_clap' }, bellDrop: ['f_slow', 'f_a', 'f_d'], canon: ['f_a', 'f_d'], voidWell: { c: 'f_slow', h: [0.3, 0.5], out: 'f_mb' }, cleave: ['f_a', 'f_b', 'f_d'], turn: { c: 'r_pass', h: [1.0, 2.1], out: 'r_clap' } }, 
    die: ['die'], hit: 'hit' },
  ...NEW_SKINS,
};
for (const id in SKINNED_BOSS) { SKINNED_BOSS[id].boss = true; SKINNED_BOSS[id].outline = 0xff1626; }   // the line shows in the second phase only
const CORPSE_HOLD = 0.6, CORPSE_SINK = 0.9, BURST_T = 0.42, G = 22;
const BLOOD = 0x8a0710, BLOOD_HI = 0xd01822;

const VERT_HEAD = `
uniform sampler2D uBones; uniform float uNow; attribute vec3 restPos; attribute vec3 anat; varying vec3 vAn;
attribute vec4 skinIndex; attribute vec4 skinWeight;
attribute vec4 iA; attribute vec4 iB; attribute vec4 iC; attribute vec4 iRim; attribute vec4 grp; uniform highp sampler2D uPose; uniform float uH; uniform vec3 uLeg[6]; 
varying vec4 vFx; varying vec4 vRimC; varying vec3 vObj; varying float vH;
mat4 bAt(float row, int b) { int x = b * 4, y = int(row);
  return mat4(texelFetch(uBones, ivec2(x, y), 0), texelFetch(uBones, ivec2(x + 1, y), 0), texelFetch(uBones, ivec2(x + 2, y), 0), texelFetch(uBones, ivec2(x + 3, y), 0)); }
mat4 mixM(mat4 a, mat4 b, float t) { return mat4(mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t), mix(a[3], b[3], t)); }
// iA.w = cross-fade of the body + 2 × (cross-fade of the legs in 1/64): the legs may run while the body still strikes
float fadeW = 0.0;
mat4 boneM(int b) {
  mat4 a = mixM(bAt(iA.x, b), bAt(iA.y, b), iA.z);
  if (fadeW > 0.002) {   // between poses that face apart the plain mean would shrivel the limbs: the axes get their length back
    mat4 c = mixM(bAt(iB.x, b), bAt(iB.y, b), iB.z), m = mixM(a, c, fadeW);
    vec4 j = texelFetch(uBones, ivec2(b * 4, textureSize(uBones, 0).y - 1), 0); vec3 p = (m * j).xyz;
    for (int i = 0; i < 3; i++) m[i].xyz *= min(2.0, mix(length(a[i].xyz), length(c[i].xyz), fadeW) / max(1e-6, length(m[i].xyz)));
    m[3].xyz += p - (m * j).xyz; a = m;   // about the joint, which stays
  }
  return a;
}
// body language (bodyLanguage.js): grp = (matrix a, matrix b, share of b, legs). iC.w: length of the stride, iC.z: row of the pose texture + 1
vec3 poseAt(int g, int row, vec4 p) { if (g < 1) return p.xyz; int x = (g - 1) * 3; return vec3(dot(texelFetch(uPose, ivec2(x, row), 0), p), dot(texelFetch(uPose, ivec2(x + 1, row), 0), p), dot(texelFetch(uPose, ivec2(x + 2, row), 0), p)); }
mat4 gSK;
vec3 bodyV(vec4 p) {
  if (p.w > 0.5 && iC.w > 0.0) {   // longer or shorter steps: every limb of the leg is moved by where its axis is, so it keeps its thickness
    int part = int(grp.x * 0.1 + 0.05);
    if (part > 0) {
      int o = part % 2 == 1 ? 0 : 3; vec3 q = uLeg[o + 2];
      if (part < 5) { vec3 a = uLeg[part < 3 ? o : o + 1], d = uLeg[part < 3 ? o + 1 : o + 2] - a; q = a + d * clamp(dot(position - a, d) / dot(d, d), 0.0, 1.0); }
      float z = (gSK * vec4(q, 1.0)).z; p.z += (iC.w - 1.0) * grp.w * z;
    } else p.z *= mix(1.0, iC.w, grp.w);
  }
  if (iC.z < 0.5) return p.xyz;
  int row = int(iC.z - 0.5), a = int(grp.x + 0.5) % 10, b = int(grp.y + 0.5); vec3 v = poseAt(a, row, p); return grp.z > 0.004 ? mix(v, poseAt(b, row, p), grp.z) : v;
}
mat4 skinM() {
  float lf = floor(iA.w * 0.5); fadeW = mix(iA.w - lf * 2.0, lf / 64.0, grp.w);
  return gSK = skinWeight.x * boneM(int(skinIndex.x)) + skinWeight.y * boneM(int(skinIndex.y))
       + skinWeight.z * boneM(int(skinIndex.z)) + skinWeight.w * boneM(int(skinIndex.w));
}
`;
// A thin line around the silhouette, the same width on screen at any distance (cfg.outline): back faces of the body pushed out in screen space.
const outlineMat = (baked, color, pose) => new THREE.ShaderMaterial({
  side: THREE.BackSide, uniforms: { uBones: { value: baked.tex }, uPose: { value: pose }, uH: { value: 1 }, uLeg: { value: baked.rig.leg }, uNow: { value: 0 }, uC: { value: new THREE.Color(color) } },
  vertexShader: VERT_HEAD + `
void main() {
  mat4 SK = skinM(); vec4 p = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(bodyV(vec4((SK * vec4(position, 1.0)).xyz, 1.0)), 1.0);
  vec2 n = (projectionMatrix * modelViewMatrix * instanceMatrix * vec4(normalize(bodyV(vec4(mat3(SK) * normal, 0.0))), 0.0)).xy, k = vec2(projectionMatrix[0][0] / projectionMatrix[1][1], 1.0);
  p.xy += normalize(n / k + 1e-5) * k * 0.0055 * p.w; gl_Position = iB.w > 0.0 || iC.y > 0.02 ? vec4(0.0, 0.0, 9.0, 1.0) : p;   // none while it rises or falls apart
}`,
  fragmentShader: 'uniform vec3 uC; void main() { gl_FragColor = vec4(uC, 1.0);\n#include <colorspace_fragment>\n}',
});
const FRAG_HEAD = `
varying vec4 vFx; varying vec4 vRimC; varying vec3 vObj; varying float vH; varying vec3 vAn;
float h31(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vnoise(vec3 x) {
  vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h31(i), h31(i + vec3(1, 0, 0)), f.x), mix(h31(i + vec3(0, 1, 0)), h31(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(h31(i + vec3(0, 0, 1)), h31(i + vec3(1, 0, 1)), f.x), mix(h31(i + vec3(0, 1, 1)), h31(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
// cellular edges (F2 - F1): cracks / cells
float cellEdge(vec3 p) {
  vec3 i = floor(p), f = fract(p); float d1 = 9.0, d2 = 9.0;
  for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec3 g = vec3(float(x), float(y), float(z)), o = vec3(h31(i + g), h31(i + g + 17.3), h31(i + g + 41.9));
    vec3 r = g + o - f; float d = dot(r, r); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
  }
  return sqrt(d2) - sqrt(d1);
}
float lineOf(float v, float w) { float fw = fwidth(v) + 1e-5; return (1.0 - smoothstep(w * 0.5, w + fw * 1.5, v)) * clamp(w / (fw * 2.5), 0.0, 1.0); }   // AA; sub-pixel lines fade instead of sparkling
// Per-class markings that follow the anatomy (vAn: x angle round the owning bone, y along it, z body part):
// veins run along the limbs and thin out toward hands and feet, each class has its own sigil over the heart,
// spine runes down the back, tears from the eyes... (p: rest pose, metres, feet at 0, +Z front; H: model height)
float along(float ang, float k, vec3 p, float H, float wob, float w) {   // thin lines parallel to the bone axis, meandering
  float v = ang * k + (vnoise(p / H * 9.0) - 0.5) * wob + (vnoise(p / H * 23.0) - 0.5) * wob * 0.35;
  return lineOf(abs(fract(v) - 0.5), w) * smoothstep(0.25, 0.45, vnoise(p / H * 4.0 + k));   // broken, not ringed
}
float veins(float ang, vec3 p, float H, float w) {   // trunk lines + finer branches that come and go
  return max(along(ang, 4.0, p, H, 1.2, w), along(ang, 9.0, p * 1.3, H, 2.0, w * 0.6) * step(0.58, vnoise(p / H * 6.0)));
}
float cellF1(vec3 p) {
  vec3 i = floor(p), f = fract(p); float d1 = 9.0;
  for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec3 g = vec3(float(x), float(y), float(z)), o = vec3(h31(i + g), h31(i + g + 17.3), h31(i + g + 41.9)); vec3 r = g + o - f; d1 = min(d1, dot(r, r));
  }
  return sqrt(d1);
}
float sigil(int kind, vec3 p, float H) {   // over the heart (left of the sternum), on the front of the torso
  vec2 d = vec2(p.x - 0.035 * H, p.y - 0.71 * H) / H * 1.4; float r = length(d), a = atan(d.y, d.x);
  float m = 0.0;
  if (kind == 0) {        // cracks radiating from the heart
    float c = abs(fract(a * 1.1459 + vnoise(vec3(r * 30.0, a, 1.0)) * 0.35) - 0.5);
    m = lineOf(c, 0.06 * (1.0 - r / 0.15)) * step(r, 0.15) + (1.0 - smoothstep(0.012, 0.02, r));
  } else if (kind == 1) { // ring and a cross: a brand
    m = lineOf(abs(r - 0.055), 0.006) + lineOf(abs(d.x + 0.035 * 0.0), 0.005) * step(abs(d.y), 0.075) + lineOf(abs(d.y - 0.015), 0.005) * step(abs(d.x), 0.045);
  } else if (kind == 2) { // runic ring: two circles with ticks between
    float tick = lineOf(abs(fract(a * 1.9099) - 0.5), 0.12) * step(0.05, r) * step(r, 0.07);
    m = lineOf(abs(r - 0.048), 0.004) + lineOf(abs(r - 0.072), 0.004) + tick;
  } else if (kind == 3) { // casters: a rune line down the sternum with crossed ticks and a collar dot
    float x = abs(d.x + 0.035 * 1.4);
    m = lineOf(x, 0.004) * step(-0.12, d.y) * step(d.y, 0.1) + lineOf(abs(fract(d.y * 22.0) - 0.5), 0.12) * step(x, 0.018) * step(-0.12, d.y) * step(d.y, 0.1) * 0.7
      + (1.0 - smoothstep(0.008, 0.013, length(vec2(x, d.y - 0.12))));
  } else {                // inverted cross (priests)
    m = lineOf(abs(d.x), 0.006) * step(-0.08, d.y) * step(d.y, 0.05) + lineOf(abs(d.y + 0.045), 0.006) * step(abs(d.x), 0.03);
  }
  return min(m, 1.0) * step(0.0, p.z) * 0.7;
}
float spine(vec3 p, float H, float t) {    // runes down the back
  float y = p.y / H, x = abs(p.x) / H;
  float seg = fract(y * 18.0), node = (1.0 - smoothstep(0.012, 0.02, length(vec2(x, (seg - 0.5) / 18.0))));
  return (lineOf(x, 0.004) * 0.6 + node) * step(p.z, 0.0) * smoothstep(0.45, 0.5, y) * (1.0 - smoothstep(0.76, 0.8, y));
}
float markings(float pat, vec3 p, float H, float t) {
  float part = floor(vAn.z + 0.5), ang = vAn.x, u = vAn.y;
  if (part > 4.5) return 0.0;   // weapons, props, cloth: clean
  float torso = 1.0 - step(0.5, part), arm = step(0.5, part) * (1.0 - step(1.5, part)), leg = step(1.5, part) * (1.0 - step(2.5, part));
  float head = step(2.5, part) * (1.0 - step(3.5, part)), ext = step(3.5, part);
  float limb = arm + leg, y = p.y / H;
  // taper: veins are thickest near the heart and fade toward hands and feet
  float fromHeart = length(vec2(p.x, p.y - 0.7 * H)) / H, taper = 1.0 - smoothstep(0.2, 0.75, fromHeart);
  float m = 0.0;
  if (pat < 1.5) {          // 1 ghoul: thin dark-red veins along the limbs, branching, cracks out of the heart
    m = veins(ang, p, H, 0.03) * (limb + torso * 0.6) * taper * (1.0 - ext) + sigil(0, p, H) * torso;
  } else if (pat < 2.5) {   // 2 juggernaut: molten cracks across chest and arms, a burning heart
    float c = lineOf(cellEdge(p / H * 6.0 + vnoise(p / H * 12.0) * 0.6), 0.02);
    m = c * (torso + arm) * smoothstep(0.35, 0.55, y) * smoothstep(0.3, 0.55, vnoise(p / H * 3.0)) + sigil(0, p, H) * torso;
  } else if (pat < 3.5) {   // 3 flayed / champion: thick cords of muscle-light along the limbs + spine
    m = veins(ang, p, H, 0.045) * limb * (0.3 + 0.7 * taper) + spine(p, H, t) * torso + sigil(0, p, H) * torso * 0.7;
  } else if (pat < 4.5) {   // 4 imp: ember brands — dotted rows along the limbs, a ring brand on the chest
    vec2 g = vec2(ang * 4.0, u * 6.0); vec2 f = fract(g) - 0.5;
    m = (1.0 - smoothstep(0.12, 0.2, length(f))) * step(0.4, h31(vec3(floor(g), part))) * limb + sigil(1, p, H) * torso;
  } else if (pat < 5.5) {   // 5 shieldbearer: engraved filigree on the arms, a cross brand on the breastplate
    float flute = lineOf(abs(fract(ang * 7.0) - 0.5), 0.03) * smoothstep(0.55, 0.6, y) * (1.0 - smoothstep(0.78, 0.82, y)) * 0.6;   // engraved fluting on the breastplate
    m = lineOf(abs(fract(ang * 2.0) - 0.5), 0.015) * arm * step(0.15, u) * step(u, 0.85) + lineOf(abs(fract(u * 4.0) - 0.5), 0.02) * arm * step(0.5, fract(ang * 2.0 + 0.25)) * 0.6 + flute * torso;
  } else if (pat < 6.5) {   // 6 warden / penitent / stalker: runic heart ring + runes down the spine, rune bands on the arms
    float band = lineOf(abs(fract(u * 3.0) - 0.5), 0.025) * step(0.5, h31(vec3(floor(u * 3.0), ang * 3.0, part)));
    m = sigil(2, p, H) * torso + spine(p, H, t) * torso + band * arm;
  } else if (pat < 7.5) {   // 7 casters: glyphs scrolling up the sleeves, a star over the heart
    vec2 g = vec2(ang * 6.0, u * 8.0 - t * 0.6); vec2 f = fract(g) - 0.5; float cell = h31(vec3(floor(g), 3.0));
    float glyph = cell < 0.33 ? lineOf(abs(f.x), 0.05) : cell < 0.66 ? lineOf(abs(f.y), 0.05) : lineOf(abs(abs(f.x) - abs(f.y)), 0.06);
    m = glyph * step(0.45, fract(u * 2.0)) * arm + sigil(3, p, H) * torso;
  } else if (pat < 8.5) {   // 8 wraith / unlit / herald: threads of light flowing out along the limbs
    float v = abs(fract(ang * 3.0 + vnoise(vec3(ang * 4.0, u * 2.0 - t * 0.4, part)) * 0.9) - 0.5);
    m = lineOf(v, 0.02) * (limb + torso * 0.5 + head * 0.3) * (0.3 + 0.7 * taper);
  } else if (pat < 9.5) {   // 9 bloater: swollen glowing pustules on the belly, veins on the limbs
    float f1 = cellF1(p / H * 14.0);
    m = ((1.0 - smoothstep(0.12, 0.2, f1)) * step(0.55, vnoise(p / H * 9.0)) + lineOf(abs(f1 - 0.24), 0.03) * 0.5 * step(0.55, vnoise(p / H * 9.0))) * torso * smoothstep(0.3, 0.45, y) * (1.0 - smoothstep(0.7, 0.8, y))
      + veins(ang, p, H, 0.03) * limb * taper;
  } else {                  // 10 priest: blood tears from the eyes, an inverted cross over the heart
    float tear = lineOf(abs(abs(p.x) / H - 0.024), 0.004 + 0.003 * fract(u * 2.0 + t * 0.15)) * step(0.0, p.z) * step(0.15, u) * step(u, 0.6);
    m = tear * head + sigil(4, p, H) * torso + veins(ang, p, H, 0.025) * arm * taper * 0.6;
  }
  return clamp(m, 0.0, 1.0);
}
`;

const KEEP = ['position', 'normal', 'uv', 'skinIndex', 'skinWeight', 'restPos', 'anat'];
// rest-pose position of every vertex (skeleton in bind pose, skinning applied, world space, then M): a stable
// model-space coordinate for procedural skin markings, whatever unit/axis the source rig used
function addRestPos(subs, M = null) {
  const v = new THREE.Vector3();
  for (const o of subs) {
    o.skeleton.pose(); o.skeleton.update(); o.updateMatrixWorld(true);
    const ps = o.geometry.attributes.position, out = new Float32Array(ps.count * 3);
    for (let i = 0; i < ps.count; i++) { o.getVertexPosition(i, v); v.applyMatrix4(o.matrixWorld); if (M) v.applyMatrix4(M); out[i * 3] = v.x; out[i * 3 + 1] = v.y; out[i * 3 + 2] = v.z; }
    o.geometry.setAttribute('restPos', new THREE.BufferAttribute(out, 3));
    addAnatomy(o, out, M);
  }
}
// Anatomy of every vertex, for markings that follow the body: the bone that owns it (max weight) gives
//   x = angle round that bone's axis (0..1, a stable per-bone reference), y = position along the bone (0 joint .. 1 next joint),
//   z = body part: 0 torso, 1 arm, 2 leg, 3 head/neck, 4 hand/foot, 5 not flesh (weapon, prop, cloth, wing, tail tip)
const PART = [[/weapon|sword|axe|shield|prop|staff|spear|bow|lantern|book|chain|rope|cape|cloak|cloth|robe|skirt|hair|wing|feather|tail(?!.*0?1)|bag|holster|scabbard|ik|target|pole/i, 5],
  [/hand|finger|thumb|index|middle|ring|pinky|toe|foot|ball|palm/i, 4], [/head|neck|jaw|eye|brow|lip|ear|skull|nose|tongue/i, 3],
  [/thigh|calf|leg|knee|shin|ankle/i, 2], [/arm|clav|shoulder|elbow|wrist|bicep|radius/i, 1]];
function addAnatomy(o, rest, M) {
  const sk = o.skeleton, bones = sk.bones, nb = bones.length, wp = new THREE.Vector3();
  const head = [], tail = [], part = [];
  for (let b = 0; b < nb; b++) { head.push(bones[b].getWorldPosition(new THREE.Vector3())); if (M) head[b].applyMatrix4(M); }
  for (let b = 0; b < nb; b++) {
    const kids = bones[b].children.filter((c) => c.isBone).map((c) => bones.indexOf(c)).filter((k) => k >= 0);
    // tail: the child farthest from this joint (the limb continues there); a leaf extends its parent's direction
    let t = null; for (const k of kids) if (!t || head[k].distanceTo(head[b]) > t.distanceTo(head[b])) t = head[k];
    if (!t || t.distanceTo(head[b]) < 1e-6) { const pi = bones.indexOf(bones[b].parent); t = pi >= 0 ? head[b].clone().multiplyScalar(2).sub(head[pi]) : head[b].clone().add(new THREE.Vector3(0, 0.1, 0)); }
    tail.push(t);
    let pt = 0; for (const [re, k] of PART) if (re.test(bones[b].name)) { pt = k; break; }
    part.push(pt);
  }
  const si = o.geometry.attributes.skinIndex, sw = o.geometry.attributes.skinWeight, n = rest.length / 3, out = new Float32Array(n * 3);
  const ax = new THREE.Vector3(), r = new THREE.Vector3(), ref = new THREE.Vector3(), ref2 = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    let b = 0, bw = -1; for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (w > bw) { bw = w; b = si.getComponent(i, k); } }
    ax.subVectors(tail[b], head[b]); const L = ax.length() || 1; ax.divideScalar(L);
    r.set(rest[i * 3], rest[i * 3 + 1], rest[i * 3 + 2]).sub(head[b]);
    const u = r.dot(ax) / L; r.addScaledVector(ax, -r.dot(ax) * 1);
    ref.crossVectors(ax, Math.abs(ax.y) < 0.9 ? wp.set(0, 1, 0) : wp.set(1, 0, 0)).normalize(); ref2.crossVectors(ax, ref);
    out[i * 3] = (Math.atan2(r.dot(ref2), r.dot(ref)) / (2 * Math.PI) + 1) % 1; out[i * 3 + 1] = Math.max(-0.5, Math.min(1.5, u)); out[i * 3 + 2] = part[b];
  }
  o.geometry.setAttribute('anat', new THREE.BufferAttribute(out, 3));
}
function mergeSubs(subs) {
  const geos = subs.map((o) => { const g = o.geometry.clone(); for (const k of Object.keys(g.attributes)) if (!KEEP.includes(k)) g.deleteAttribute(k);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g; });
  return geos.length > 1 ? mergeGeometries(geos, true) : geos[0];
}
// what a creature strikes with
const FOOT = /foot|ankle/i, NOFOOT = /toe|ball|end|twist|ik|index|finger|thumb|pinky|middle|ring/i;
export const EXT = /hand|weapon|axe|scythe|head$|tail.*\d|foot|jaw|leg_fore_2|^bone_wing.*(14|06)$|s\.?[lr]\.?00[23]|bone\.?005\.?[lr]|tailbone\.?030|crystal|ball-root/i, NOEXT = /ik|twist|end$|thumb|finger|index|middle|ring|pinky|toga|chain|colchuga/i;
// The parts body language can move: joints (chest, neck, shoulders) and, for every bone, [matrix a, matrix b, share of b, how much it is a leg].
// Matrices: 0 none, 1 chest, 2 head, 3 left arm, 4 right arm, 5 belly. Names: UE, Maya / HumanIK, Biped and the odd ones (cfg.rig).
function rigOf(sk, cfg) {
  const B = sk.bones, idx = (b) => B.indexOf(b), find = (re) => B.find((b) => re.test(b.name)) ?? null, r = cfg.rig ?? {};
  const pelvis = find(/pelvis|hips/i), neck = find(r.neck ?? /neck/i) ?? find(/head$/i), chain = [];
  if (!r.neck) for (let b = neck?.parent; b?.isBone && b !== pelvis && !/pelvis|hips|^root$/i.test(b.name); b = b.parent) chain.unshift(b);
  const chest = chain[0] ?? null;
  const arms = B.filter((b) => /^upperarm_[lr]$|(Left|Right)Arm$|-UpperArm$|^Arm1[LR]$|^Arm_[LR]$/.test(b.name)), left = (b) => /_l$|Left|-L-|1L$|_L$/.test(b.name);
  const armL = arms.find(left) ?? null, armR = arms.find((b) => !left(b)) ?? null, grp = B.map(() => [0, 0, 0, 0]), all = (b, f) => b?.traverse((o) => { const j = idx(o); if (j >= 0) f(grp[j], o, j); });
  if (pelvis) for (const k of pelvis.children) if (!chain.includes(k)) all(k, (g, o) => { g[3] = /tail|wing/i.test(o.name) ? 0 : /leg|thigh|calf|foot|ball|toe/i.test(o.name) ? 1 : 0.8; });
  const soles = B.filter((b) => (cfg.feet ? cfg.feet.test(b.name) : FOOT.test(b.name) && !NOFOOT.test(b.name))).slice(0, 2);
  for (const b of B) if (/^ik_foot|FootIK|^Foot\.?[LR]$|KneeIK/i.test(b.name)) grp[idx(b)][3] = 1;
  if (pelvis) grp[idx(pelvis)][3] = 0.5;
  all(chest, (g) => { g[0] = 1; g[3] = 0; });
  if (neck) { const base = chest ? 1 : 0; all(neck, (g) => { g[0] = 2; g[1] = 0; g[2] = 0; g[3] = 0; }); if (!r.neck && !/head$/i.test(neck.name)) Object.assign(grp[idx(neck)], [base, 2, 0.6, 0]); }
  for (const [b, k] of [[armL, 3], [armR, 4]]) if (b) { all(b, (g) => { g[0] = k; }); if (b.parent !== chest && idx(b.parent) >= 0 && /clav|shoulder/i.test(b.parent.name)) Object.assign(grp[idx(b.parent)], [1, k, 0.3, 0]); }
  if (cfg.legs) B.forEach((b, i) => { if (cfg.legs.test(b.name)) grp[i] = cfg.legs.test(b.parent?.name ?? '') ? [0, 0, 0, 1] : [1, 0, 0.6, 1]; });   // legs that hang on the chest (spiders): they stay on the floor when the chest leans or shakes
  // limbs of the legs: g[4] = 1 / 2 thigh, 3 / 4 shin, 5 / 6 foot (left / right); leg = where the hip, knee and ankle of either side rest
  const leg = [], at = (b) => new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().copy(sk.boneInverses[idx(b)]).invert());
  for (let i = 0; i < 2; i++) {
    let f = soles[i], shin = f?.parent, thigh = shin?.parent; 
    if (f && !/thigh|leg|calf|knee|shin/i.test(shin?.name ?? '')) {   // a foot of its own beside the leg (IK rigs): the leg is the one that rests nearest to it
      const near = (l) => { const p = f && at(f); return l.sort((a, b) => Math.abs(at(a).x - p.x) - Math.abs(at(b).x - p.x))[0]; };
      thigh = near(pelvis ? pelvis.children.filter((b) => /thigh|leg/i.test(b.name) && b.children.length) : []); shin = thigh?.children.find((b) => idx(b) >= 0); if (!thigh || !shin) f = null;
    }
    if (!f || idx(thigh) < 0) { leg.push(new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()); continue; }
    all(thigh, (g) => { g[4] = i + 1; g[3] = 1; }); all(shin, (g) => { g[4] = i + 3; }); all(f, (g) => { g[4] = i + 5; g[3] = 1; }); leg.push(at(thigh), at(shin), at(f));
  }
  for (const g of grp) g[4] ??= 0; if (pelvis && grp.some((g) => g[4])) grp[idx(pelvis)][3] = 0;
  return { leg, joint: [chest, neck, armL, armR].map((b) => (b ? idx(b) : -1)), grp, chest: !!chest };
}
// Puts a baked clip on the ground and reads how it walks, all from the soles. In place, a planted sole moves back at exactly the ground speed the
// clip was made for = stride (units of the baked model / s, median over the frames of contact). What is left of slipping (sideways, uneven speed)
// goes into the body instead of the foot: the whole pose is shifted per frame so that the planted sole moves straight and evenly. Vertically the
// lowest sole stands on the floor; fly = how much of a run's airtime is kept (heavy ones never leave the ground).
// planted = the clip comes from plantfeet.mjs: only the soles that really lie on the floor are read.
// cyc = steps of the left foot in the clip, p0 = when the first one ends (0…1 of a step).
function gaitOf(c, name, { data, W, feet, piv, nb, H, fly, loop, bones, planted }) {
  c.cyc = 1; c.p0 = 0; if (c.n < 4) return;
  if (loop) {   // frames held at the ends of a loop: a hitch in every round
    const same = (a, b) => { for (let k = (c.row + a) * W * 4, q = (c.row + b) * W * 4, e = k + nb * 16; k < e; k++, q++) if (Math.abs(data[k] - data[q]) > 2e-4 * H) return false; return true; };
    while (c.n > 8 && same(c.n - 2, c.n - 1)) c.n--; while (c.n > 8 && same(0, 1)) { c.row++; c.n--; } c.dur = Math.min(c.dur, (c.n - 1) / FPS);
  }
  if (!feet.length) return;
  const m = new THREE.Matrix4(), v = new THREE.Vector3(), N = c.n, tr = feet.map(({ j, p }) => { const o = new Float32Array(N * 3); for (let f = 0; f < N; f++) { v.copy(p).applyMatrix4(m.fromArray(data, ((c.row + f) * W + j * 4) * 4)); o[f * 3] = v.x; o[f * 3 + 1] = v.y; o[f * 3 + 2] = v.z; } return o; });
  const low = Array.from({ length: N }, (_, f) => Math.min(...tr.map((q) => q[f * 3 + 1]))), pc = (a, k) => [...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * k))];
  // a foot that swings through the floor is lifted over it by itself (the shin follows half the way): the body must not hop for it
  const lift = (base, st = 0) => {
    for (const b of new Set(feet.map((q) => q.b))) {
      const mine = tr.filter((_, i) => feet[i].b === b), up = new Float32Array(N); let any = false; for (let f = 0; f < N; f++) { const g = f < N - 1 ? f : 0, d = base - Math.min(...mine.map((q) => q[f * 3 + 1])) + (st ? 0.035 * H * Math.min(1, Math.max(0, (mine[0][g * 3 + 5] - mine[0][g * 3 + 2]) / st)) : 0); if (d > 0.004 * H) { up[f] = Math.min(0.14 * H, d + 0.012 * H); any = true; } } if (!any) continue;
      soft(up, loop); const own = []; b.traverse((o) => own.push([bones.indexOf(o), 1])); if (b.parent?.isBone) own.push([bones.indexOf(b.parent), 0.5]);
      for (let f = 0; f < N; f++) { for (const [j, k] of own) if (j >= 0) data[((c.row + f) * W + j * 4) * 4 + 13] += up[f] * k; for (const q of mine) q[f * 3 + 1] += up[f]; }
    }
    for (let f = 0; f < N; f++) low[f] = Math.min(...tr.map((q) => q[f * 3 + 1]));
  };
  const sx = new Float32Array(N), sy = new Float32Array(N), sz = new Float32Array(N), walk = loop && !/idle|hover|glide/i.test(name), soft = (a, wrap) => { const b = a.slice(), e = N - 1; for (let f = 0; f < N; f++) { const l = f ? f - 1 : wrap ? e - 1 : 0, r = f < e ? f + 1 : wrap ? 1 : e; a[f] = (b[l] + 2 * b[f] + b[r]) / 4; } };
  let base = pc(low, 0.25); if (loop && !walk) lift(base);
  if (walk) {
    const at = []; for (let f = 0; f + 1 < N; f++) { let b = null; for (const q of tr) { const dz = q[f * 3 + 5] - q[f * 3 + 2], h = (q[f * 3 + 1] + q[f * 3 + 4]) / 2; if (dz < 0 && (!b || h < b[0])) b = [h, dz, q[f * 3 + 3] - q[f * 3]]; } at.push(b); }
    const hs = at.filter(Boolean).map((b) => b[0]); if (!hs.length) return; base = pc(hs, planted ? 0.1 : 0.2); if (!planted) lift(base, pc(at.filter(Boolean).map((b) => -b[1]), 0.5)); const on = at.map((b) => (b && b[0] < base + (planted ? 0.012 : 0.05) * H ? b : null)), st = pc(on.filter(Boolean).map((b) => -b[1]), 0.5), lim = 0.6 * st; c.stride = st * FPS; const dr = Math.atan2(pc(on.filter(Boolean).map((b) => -b[2]), 0.5), st); c.crab = Math.abs(dr) > 0.04 ? Math.min(0.25, Math.max(-0.25, dr)) : 0;   // some clips run a little askew: the legs are turned back by it
    for (const [s, k, w] of [[sx, 2, 0], [sz, 1, st]]) {
      const d = new Float32Array(N); for (let f = 0; f + 1 < N; f++) d[f] = on[f] ? Math.min(lim, Math.max(-lim, -on[f][k] - w)) : 0; d[N - 1] = d[0];
      let sum = 0; for (let f = 0; f + 1 < N; f++) sum += d[f]; let a = 0, mean = 0; for (let f = 0; f < N; f++) { s[f] = a; mean += a / N; a += d[f] - sum / (N - 1); } let top = 0; for (let f = 0; f < N; f++) { s[f] -= mean; top = Math.max(top, Math.abs(s[f])); } const room = (name[0] === 'b' ? 0.15 : 0.09) * H; if (top > room) for (let f = 0; f < N; f++) s[f] *= room / top;
    }
    const q = tr[0]; let lo = Infinity, hi = -Infinity; for (let f = 0; f < N; f++) { lo = Math.min(lo, q[f * 3 + 2]); hi = Math.max(hi, q[f * 3 + 2]); }   // a step = the foot passes from the front to the back
    let n = 0, first = -1, front = false; for (let f = 0; f < N * 2; f++) { const k = (q[(f % (N - 1)) * 3 + 2] - lo) / (hi - lo || 1); if (k > 0.7) front = true; else if (front && k < 0.3) { front = false; if (f >= N - 1) { n++; if (first < 0) first = f - N + 1; } } }
    c.cyc = Math.max(1, n); c.p0 = Math.max(0, first) / (N - 1) * c.cyc;
  }
  if (!/die/i.test(name) && Math.abs(base) < 0.15 * H) for (let f = 0; f < N; f++) { const up = low[f] - base; sy[f] = -base - (up < 0 ? up : loop ? up * (1 - (walk ? fly : 0)) : 0); }
  soft(sy, loop); if (walk) { soft(sx, true); soft(sz, true); }
  for (let f = 0; f < N; f++) { for (let b = 0; b < nb; b++) { const o = ((c.row + f) * W + b * 4) * 4; data[o + 12] += sx[f]; data[o + 13] += sy[f]; data[o + 14] += sz[f]; } for (let k = 0; k < 4; k++) { const o = (c.row + f) * 12 + k * 3; piv[o] += sx[f]; piv[o + 1] += sy[f]; piv[o + 2] += sz[f]; } }
}
// Legs of a spider set down anew (cfg.tread = { clip: { cyc, duty, reach, lift } }, lengths in parts of the model): the clip keeps its body and the rhythm of
// its legs, but every tip gets a straight, even stance on the floor and a high swing, solved as two bones about the hip. Returns the ground speed it now walks at.
function treadOf(c, { cyc, duty, reach, lift }, { data, W, feet, H, bones, joint }) {
  const N = c.n, E = N - 1, m = new THREE.Matrix4(), V = () => new THREE.Vector3(), at = (o, p, f, j) => o.copy(p).applyMatrix4(m.fromArray(data, ((c.row + f) * W + j * 4) * 4));
  const h = V(), k = V(), t = V(), g = V(), u = V(), n = V(), k2 = V(), a = V(), b = V(), q = new THREE.Quaternion(), r = new THREE.Matrix4(), t1 = new THREE.Matrix4(), frac = (x) => x - Math.floor(x);
  for (const foot of new Set(feet.map((x) => x.b))) {
    const { j, p } = feet.find((x) => x.b === foot), up = bones.indexOf(foot.parent), low = []; if (up < 0) continue; foot.traverse((o) => { const i = bones.indexOf(o); if (i >= 0) low.push(i); });
    let mz = 0, mx = 0, cs = 0, sn = 0; for (let f = 0; f < E; f++) { at(t, p, f, j); mz += t.z / E; mx += t.x / E; const w = 6.2831853 * cyc * f / E; cs += t.y * Math.cos(w); sn += t.y * Math.sin(w); }
    const top = Math.atan2(sn, cs) / 6.2831853;   // when it is highest: the middle of the swing
    for (let f = 0; f < N; f++) {
      const x = frac(cyc * f / E - top + (1 + duty) / 2), y = x < duty ? x / duty : (x - duty) / (1 - duty), s = y * y * (3 - 2 * y);
      at(h, joint[up], f, up); at(k, joint[low[0]], f, low[0]); at(t, p, f, j);
      g.set(mx + (t.x - mx) * 0.4, x < duty ? 0 : lift * H * Math.sin(Math.PI * y) ** 0.8, mz + reach * H * (x < duty ? 0.5 - y : s - 0.5));
      const l1 = h.distanceTo(k), l2 = k.distanceTo(t), d = Math.min((l1 + l2) * 0.995, Math.max(Math.abs(l1 - l2) * 1.02, h.distanceTo(g))); u.subVectors(g, h).normalize(); a.subVectors(k, h); n.copy(a).addScaledVector(u, -a.dot(u)).normalize();
      const e = (l1 * l1 - l2 * l2 + d * d) / (2 * d); k2.copy(h).addScaledVector(u, e).addScaledVector(n, Math.sqrt(Math.max(0, l1 * l1 - e * e))); g.copy(h).addScaledVector(u, d);
      const put = (i, from, to) => { q.setFromUnitVectors(a.normalize(), b.normalize()); r.makeTranslation(to.x, to.y, to.z).multiply(t1.makeRotationFromQuaternion(q)).multiply(t1.makeTranslation(-from.x, -from.y, -from.z)); for (const w of i) { const o = ((c.row + f) * W + w * 4) * 4; m.fromArray(data, o).premultiply(r).toArray(data, o); } };
      b.subVectors(k2, h); put([up], h, h); a.subVectors(t, k); b.subVectors(g, k2); put(low, k, k2);
    }
  }
  return reach * H * cyc / (duty * c.dur);
}
/** Bake every clip of a parsed glTF into one RGBA float texture. Returns { tex, clips: {name: {row, n, dur}}, bones, norm }. */
function bake(gltf, cfg, pool = null) {   // pool: the creatures whose clips it holds (null: all that wear this rig)
  const root = gltf.scene;
  const subs = []; root.traverse((o) => { if (o.isSkinnedMesh) subs.push(o); });
  const mesh = subs[0];
  const sk = mesh.skeleton, nb = sk.bones.length;
  // normalisation: feet on y=0, centred, scaled to cfg.height, facing +Z (+ cfg.yaw)
  root.updateMatrixWorld(true);
  const mixer = new THREE.AnimationMixer(root);
  const idle = gltf.animations.find((a) => a.name === cfg.idle) ?? gltf.animations[0];
  mixer.clipAction(idle).play(); mixer.setTime(0); root.updateMatrixWorld(true);
  const box = new THREE.Box3(), v = new THREE.Vector3(), pos = mesh.geometry.attributes.position;
  sk.update();
  const tmpM = new THREE.Matrix4();
  for (const o of subs) { const ps = o.geometry.attributes.position; for (let i = 0; i < ps.count; i += 7) { o.getVertexPosition(i, v); box.expandByPoint(v.applyMatrix4(o.matrixWorld)); } }
  const h = box.max.y - box.min.y, k = cfg.bakeH / h;
  const norm = new THREE.Matrix4().makeRotationY(cfg.yaw ?? 0)
    .multiply(new THREE.Matrix4().makeScale(k, k, k))
    .multiply(new THREE.Matrix4().makeTranslation(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2));
  mixer.stopAllAction();
  // root-motion handling: a real root bone that travels → cancel it fully; rigs whose travel sits on the hips (Maya /
  // HumanIK packs) → remove only the hips' net drift on looping locomotion, so the sway stays and loops don't snap back
  // the root is the top of the pelvis' own chain: sk.bones[0] can be an IK target or a centre-of-mass helper
  const pelvB = sk.bones.find((b) => /pelvis|hips/i.test(b.name) && !/twist/i.test(b.name)) ?? null;
  let rootB = pelvB ?? sk.bones[0]; while (rootB.parent?.isBone) rootB = rootB.parent;
  const hasRoot = rootB !== pelvB;
  const footB = sk.bones.filter((b) => (cfg.feet ? cfg.feet.test(b.name) : FOOT.test(b.name) && !NOFOOT.test(b.name)));
  const rig = rigOf(sk, cfg), ext = sk.bones.map((b, i) => (EXT.test(b.name) && !NOEXT.test(b.name) ? i : -1)).filter((i) => i >= 0);
  const LOOP = /idle|walk|run|sprint|jog|hover|shuffle/i;
  const clips = {}; let rows = 0;
  // only what is played: rigs carry spare clips, and every baked frame costs texture memory. A bake may be shared by all the
  // types on the same rig, so the list is theirs together
  const used = new Set();
  for (const c of pool ?? [...Object.values(SKINNED), ...Object.values(SKINNED_BOSS), cfg]) if (c.glb === cfg.glb) {
    for (const n of [c.boss && !c.hold ? null : c.idle, c.gripClip, c.block, c.hit, c.hold?.from, ...(c.die ?? []), ...(c.atk ?? []), ...Object.values(c.move).flat(), ...Object.values(c.moves ?? {}).flatMap((x) => (typeof x === 'object' && !Array.isArray(x) ? [x.c, x.out] : x))]) used.add(n);
  }
  const anims = globalThis.__allClips ? [...gltf.animations] : gltf.animations.filter((a) => used.has(a.name));
  for (const n in FORGE[cfg.forge]) if (used.has(n) || globalThis.__allClips) { const s = FORGE[cfg.forge][n], base = gltf.animations.find((a) => a.name === s.from); anims.push({ name: n, duration: s.dur, spec: s, base }); }   // clips written in code
  for (const a of anims) { const n = Math.max(2, Math.ceil(a.duration * FPS) + 1); clips[a.name] = { row: rows, n, dur: a.duration, stride: 0 }; rows += n; }
  for (const a of rig.leg) a.applyMatrix4(new THREE.Matrix4().copy(mesh.bindMatrix).invert());
  rig.ref = [pelvB, sk.bones[rig.joint[1]]].map((b) => (b ? new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().copy(sk.boneInverses[sk.bones.indexOf(b)]).invert()).applyMatrix4(norm) : new THREE.Vector3()));
  const W = nb * 4, data = new Float32Array(W * (rows + 1) * 4), piv = new Float32Array(rows * 12);   // piv: the joints the body language turns about, per frame
  const pre = new THREE.Matrix4().multiplyMatrices(norm, mesh.matrixWorld).multiply(mesh.bindMatrixInverse);
  const m = new THREE.Matrix4(), wp = new THREE.Vector3(), v3 = new THREE.Vector3(); let bp0 = null;
  // cfg.hold = { from, t, clips, bones }: in those clips keep the weapon bones + fingers in the hand pose of clip `from`
  let held = null;
  if (cfg.hold) {
    const act = mixer.clipAction(gltf.animations.find((a) => a.name === cfg.hold.from)); act.play(); mixer.setTime(cfg.hold.t);
    const keep = []; root.traverse((o) => { if (cfg.hold.bones.test(o.name)) keep.push([o, o.position.clone(), o.quaternion.clone()]); });
    act.stop();
    held = { clips: cfg.hold.clips, apply() { for (const [o, p, q] of keep) { o.position.copy(p); o.quaternion.copy(q); } } };
  }
  for (const a of anims) {
    const c = clips[a.name], act = mixer.clipAction(a.base ?? a), bend = a.spec ? forger(a.spec, cfg.forge, sk.bones, norm) : null; act.play();
    const rp = [], pp = [], bpos = [];
    for (let f = 0; f < c.n; f++) {
      // never sample exactly at `duration`: a repeating action wraps that to t=0, so the last row of a death clip
      // was the standing first pose and corpses popped back up for their hold + dissolve
      if (bend) { bend.undo(); mixer.setTime(((a.spec.at ?? 0) + f / FPS * (a.spec.rate ?? 1)) % (a.base.duration - 1e-3)); root.updateMatrixWorld(true); bend.bend(f / FPS); } else mixer.setTime(Math.min(a.duration - 1e-4, f / FPS)); if (held?.clips.includes(a.name)) held.apply(); root.updateMatrixWorld(true); sk.update();
      rp.push(rootB.getWorldPosition(wp).applyMatrix4(norm).clone());
      if (pelvB) pp.push(pelvB.getWorldPosition(wp).applyMatrix4(norm).clone());
      const bp = new Float32Array(nb * 3); for (let b = 0; b < nb; b++) { sk.bones[b].getWorldPosition(wp).applyMatrix4(norm); bp[b * 3] = wp.x; bp[b * 3 + 1] = wp.y; bp[b * 3 + 2] = wp.z; } bpos.push(bp); bp0 ??= bp;
      for (let b = 0; b < nb; b++) {
        m.fromArray(sk.boneMatrices, b * 16); tmpM.multiplyMatrices(pre, m).multiply(mesh.bindMatrix);
        data.set(tmpM.elements, ((c.row + f) * W + b * 4) * 4);
      }
    }
    bend?.undo(); act.stop();
    // impact frame: where the hands / weapon / head / tail move fastest against the pelvis (a blade, claw or fist at contact), searched over
    // the middle of the clip; mob attacks and boss moves put this frame on the moment their blow lands
    if (c.n > 4) {
      let best = -1, bf = Math.round(c.n * 0.45); const E = ext.length ? ext : sk.bones.map((_, b) => b), pb = Math.max(0, pelvB ? sk.bones.indexOf(pelvB) : 0) * 3;
      for (let f = Math.floor(c.n * 0.1); f < Math.ceil(c.n * 0.9) - 1; f++) {
        const A = bpos[f], Q = bpos[f + 1]; let v1 = 0, v2 = 0;
        for (const b of E) { const v = Math.hypot(...[0, 1, 2].map((k) => Q[b * 3 + k] - A[b * 3 + k] - Q[pb + k] + A[pb + k])); if (v > v1) { v2 = v1; v1 = v; } else if (v > v2) v2 = v; }
        if (v1 + v2 > best) { best = v1 + v2; bf = f + 0.5; }
      }
      c.imp = a.spec?.imp ?? bf / FPS;
    }
    // per-frame horizontal shift (a pure translation: added to every bone matrix's translation column)
    const last = c.n - 1, sx = new Float32Array(c.n), sz = new Float32Array(c.n);
    let rootTr = 0; for (const r of rp) rootTr = Math.max(rootTr, Math.hypot(r.x - rp[0].x, r.z - rp[0].z));
    if (hasRoot && rootTr > 0.02 * cfg.bakeH) for (let f = 0; f < c.n; f++) { sx[f] = rp[0].x - rp[f].x; sz[f] = rp[0].z - rp[f].z; }
    else if (pelvB && LOOP.test(a.name) && last > 0) {
      const nx = pp[last].x - pp[0].x, nz = pp[last].z - pp[0].z;
      if (Math.hypot(nx, nz) > 0.05 * cfg.bakeH) for (let f = 0; f < c.n; f++) { sx[f] = -nx * f / last; sz[f] = -nz * f / last; }
    }
    for (let f = 0; f < c.n; f++) {
      for (let k = 0; k < 4; k++) { const j = rig.joint[k], o = (c.row + f) * 12 + k * 3; if (j >= 0) { piv[o] = bpos[f][j * 3] + sx[f]; piv[o + 1] = bpos[f][j * 3 + 1]; piv[o + 2] = bpos[f][j * 3 + 2] + sz[f]; } }
      if (sx[f] === 0 && sz[f] === 0) continue;
      for (let b = 0; b < nb; b++) { const o = ((c.row + f) * W + b * 4) * 4; data[o + 12] += sx[f]; data[o + 14] += sz[f]; }
    }
  }
  for (let b = 0; b < nb; b++) { m.fromArray(data, b * 16).invert(); v3.fromArray(bp0, b * 3).applyMatrix4(m); data.set([v3.x, v3.y, v3.z, 1], (rows * W + b * 4) * 4); }   // last row: where each joint rests
  const tex = new THREE.DataTexture(data, W, rows + 1, THREE.RGBAFormat, THREE.FloatType);
  tex.minFilter = tex.magFilter = THREE.NearestFilter; tex.needsUpdate = true;
  // one geometry for all primitives (multi-material glTF → groups), only the attributes the shader reads
  addRestPos(subs, norm);
  const geo = mergeSubs(subs);
  const geo0 = geo;
  const mats = subs.map((o) => o.material);
  // raw vertex space → baked rest space: with glTF skins the bind pose already lives in world space (joint * inverse bind = 1),
  // so the mesh node's own transform (0.01 scale / axis swap in several packs) must not be applied again
  const restM = new THREE.Matrix4().multiplyMatrices(norm, mesh.bindMatrix);
  // the soles: for every foot the lowest vertex of its front half and of its back half, in the space the bone texture skins from
  const feet = [], ps = geo0.attributes.position, rs = geo0.attributes.restPos, si = geo0.attributes.skinIndex, sw = geo0.attributes.skinWeight;
  for (const b of footB) {
    const own = new Set(); b.traverse((o) => { const j = sk.bones.indexOf(o); if (j >= 0) own.add(j); }); const V = [];
    for (let i = 0; i < ps.count; i++) { let j = -1, w = 0.5; for (let q = 0; q < 4; q++) if (sw.getComponent(i, q) > w) { w = sw.getComponent(i, q); j = si.getComponent(i, q); } if (own.has(j)) V.push([i, j, rs.getY(i), rs.getZ(i)]); }
    if (!V.length) continue; const lo = Math.min(...V.map((v) => v[2])), z = V.filter((v) => v[2] < lo + 0.03 * cfg.bakeH).map((v) => v[3]), mid = (Math.min(...z) + Math.max(...z)) / 2;
    for (const half of [V.filter((v) => v[3] >= mid), V.filter((v) => v[3] < mid)]) { const v = half.sort((p, q) => p[2] - q[2])[0] ?? V.sort((p, q) => p[2] - q[2])[0]; feet.push({ j: v[1], b, p: new THREE.Vector3().fromBufferAttribute(ps, v[0]) }); }
  }
  for (const a of anims) gaitOf(clips[a.name], a.name, { data, W, bones: sk.bones, feet: [...Object.values(SKINNED), ...Object.values(SKINNED_BOSS), cfg].some((c) => c.glb === cfg.glb && c.stride !== false) ? feet : [],   // a rig may be worn by walkers and by floaters
    piv, nb, H: cfg.bakeH, fly: /^b_/.test(a.name) ? 0.2 : cfg.fly ?? 0.15, loop: LOOP.test(a.name), planted: cfg.planted?.test(a.name) });
  for (const k in cfg.alias) clips[k] = { ...clips[cfg.alias[k][0]], imp: cfg.alias[k][1] };   // the same clip once more, struck at another moment of it
  if (cfg.tread) { const bi = new THREE.Matrix4().copy(mesh.bindMatrix).invert(), joint = sk.boneInverses.map((b) => new THREE.Vector3().setFromMatrixPosition(m.copy(b).invert()).applyMatrix4(bi)); for (const k in cfg.tread) clips[k].stride = treadOf(clips[k], cfg.tread[k], { data, W, feet, H: cfg.bakeH, bones: sk.bones, joint }); }
  const grips = bakeGrips(gltf, cfg, mixer, root, sk, mesh, norm, pre, restM);
  return { tex, clips, mesh, geo, mats, bones: nb, restM, norm, sk, bindInv: mesh.bindMatrixInverse.clone(), feet, W, grips, rig, piv };
}
// Where a closed fist actually holds a handle, per hand: sampled in a gripping frame of the clip the type fights with,
// from the finger joints (knuckle line = handle axis, the hollow between palm and curled first phalanges = its centre),
// then carried back into rest space through that frame's hand-bone skinning matrix. A prop authored with its handle
// on +Y through the origin and attached with frame: 'grip' is therefore skinned rigidly to the hand and sits IN the
// fist in every frame of every clip — no floating, no handle through the fingers.
function bakeGrips(gltf, cfg, mixer, root, sk, mesh, norm, pre, restM) {
  const out = {}, clip = gltf.animations.find((a) => a.name === cfg.gripClip) ?? gltf.animations.find((a) => a.name === (cfg.atk?.[0] ?? '')) ?? null;
  if (!clip) return out;
  const bone = (re) => sk.bones.find((b) => re.test(b.name));
  mixer.stopAllAction(); const act = mixer.clipAction(clip); act.play();
  mixer.setTime(clip.duration * (cfg.gripT ?? 0.5)); root.updateMatrixWorld(true); sk.update();
  const P = (b) => b.getWorldPosition(new THREE.Vector3()).applyMatrix4(norm);
  for (const side of ['r', 'l']) {
    const hand = bone(new RegExp(`^hand_${side}$`, 'i')); if (!hand) continue;
    const f = (n, k) => bone(new RegExp(`^${n}_0${k}_${side}$`, 'i'));
    const k1 = ['index', 'middle', 'ring', 'pinky'].map((n) => f(n, 1)), k2 = ['index', 'middle', 'ring', 'pinky'].map((n) => f(n, 2));
    if (k1.some((b) => !b) || k2.some((b) => !b)) continue;
    const H = P(hand), K = k1.map(P), Q = k2.map(P), avg = (a) => a.reduce((s, v) => s.add(v), new THREE.Vector3()).multiplyScalar(1 / a.length);
    const Kc = avg(K), Qc = avg(Q);
    const y = new THREE.Vector3().subVectors(K[0], K[3]).normalize();                       // pinky → index: the handle axis (blade side)
    const fwd = new THREE.Vector3().subVectors(Kc, H); const z = fwd.sub(y.clone().multiplyScalar(fwd.dot(y))).normalize();   // wrist → knuckles
    const x = new THREE.Vector3().crossVectors(y, z).normalize();
    // centre: between the knuckle line and the curled first phalanges, a little back toward the palm
    const c = Kc.clone().lerp(Qc, 0.5).lerp(H, 0.18);
    const G = new THREE.Matrix4().makeBasis(x, y, z).setPosition(c);
    const j = sk.bones.indexOf(hand), S = new THREE.Matrix4().fromArray(sk.boneMatrices, j * 16);
    S.premultiply(pre).multiply(mesh.bindMatrix);                                            // = this frame's bone-texture matrix
    out[side] = new THREE.Matrix4().multiplyMatrices(restM, S.invert()).multiply(G);
    out[side + 'w'] = K[0].distanceTo(K[3]);                                                // palm width (to size handles)
  }
  act.stop();
  return out;
}

// The vertex attribute grp (see VERT_HEAD) out of the skin weights. cfg.belly: { y, z, r, out } (parts of the height): pushes the front of the
// trunk out into a paunch and hands it to matrix 5.
function groupsOf(geo, baked, cfg) {
  if (geo.attributes.grp && !cfg.belly) return geo;
  const G = baked.rig.grp, si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight, n = si.count, out = new Float32Array(n * 4), w = [0, 0, 0, 0, 0, 0], B = cfg.belly, H = cfg.bakeH;
  const P = geo.attributes.position, R = geo.attributes.restPos, v = new THREE.Vector3(), inv = new THREE.Matrix3().setFromMatrix4(baked.restM).invert(), np = B ? new Float32Array(P.array) : null, an = geo.attributes.anat, by = B ? baked.rig.ref[0].y + (baked.rig.ref[1].y - baked.rig.ref[0].y) * B.y : 0;
  for (let i = 0; i < n; i++) {
    w.fill(0); let leg = 0, tot = 0, lb = 0, lw = 0;
    for (let k = 0; k < 4; k++) { const x = sw.getComponent(i, k), g = G[si.getComponent(i, k)]; if (!(x > 0) || !g) continue; w[g[0]] += x * (1 - g[2]); w[g[1]] += x * g[2]; leg += x * g[3]; tot += x; if (x > lw) { lw = x; lb = g[4]; } }
    let a = 0, b = 0; for (let k = 1; k < 5; k++) if (w[k] > w[a]) a = k; b = a ? 0 : 1; for (let k = 0; k < 5; k++) if (k !== a && w[k] > w[b]) b = k;
    out[i * 4] = a + 10 * lb; out[i * 4 + 1] = b; out[i * 4 + 2] = w[b] / Math.max(1e-6, w[a] + w[b]); out[i * 4 + 3] = leg / Math.max(1e-6, tot);
    if (B && w[3] + w[4] + w[2] < 0.3) {   // out of the front of the trunk, sagging
      const y = (R.getY(i) - by) / (B.r * H), x = R.getX(i) / (B.r * 1.05 * H), z = R.getZ(i) / H - B.z, q = Math.max(0, 1 - y * y * (y > 0 ? 0.8 : 1.15) - x * x * 0.75) * Math.min(1, Math.max(0, (z + 0.07) / 0.09));
      if (q > 0) { const f = q * q * (3 - 2 * q), low = Math.max(0, 0.35 - y); v.set(R.getX(i) / H * 0.8, -B.out * (0.12 + 0.5 * low), B.out * (1.05 - 0.2 * low)).multiplyScalar(f * H); R.setXYZ(i, R.getX(i) + v.x, R.getY(i) + v.y, R.getZ(i) + v.z); v.applyMatrix3(inv); np[i * 3] += v.x; np[i * 3 + 1] += v.y; np[i * 3 + 2] += v.z; out[i * 4] = (w[1] > 0.5 ? 1 : 0) + 10 * lb; out[i * 4 + 1] = 5; out[i * 4 + 2] = f; }   // flows out of the ribs and hangs over the groin: no edge anywhere
    }
  }
  if (B) { geo.setAttribute('position', new THREE.BufferAttribute(np, 3)); geo.computeVertexNormals(); }
  geo.setAttribute('grp', new THREE.BufferAttribute(out, 4)); return geo;
}

const TEX = new Map();
function loadTex(u, srgb) {
  if (TEX.has(u)) return TEX.get(u);
  const t = new THREE.TextureLoader().load(assetUrl(u)); t.flipY = false; t.anisotropy = Math.min(4, GFX.aniso ?? 4);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; TEX.set(u, t); return capTexture(t, GFX.mobTex);
}

export function makeSkinnedMobs(scene, fx = null) {
  const types = {};            // type → { cfg, baked, sets: [{ im, at, n }] (per skin) }
  const uNow = { value: 0 };
  const CAP = MAX_MOBS + 160;
  const loader = gltfLoader(GFX.mobTex);
  const st = new Array(MAX_MOBS).fill(null).map(() => ({ clip: '', t: 0, loop: true, pclip: '', pt: 0, ploop: true, pr: 1, fade: 0, ft: 0.16, atk: 0, dead: false, last: '', tail: 0, px: null, pz: null, vx: 0, vz: 0, spd: 0, back: false, warp: 1, btail: 0, going: 0, lw: 0, lk: 1, ph: 0, sw: 0, legs: 0, at: 0, due: 0, same: false, rate: 1, dbg: null, em: null, bmove: null, bmt: 0, bk: 0, sprint: false, body: newBody() }));
  // body language: a row of five matrices per creature near the camera, bosses always
  const ROWS = [24, 64, 160][Math.min(2, GFX.mobDetail ?? 1)] + 40, poseA = new Float32Array(ROWS * POSE_W * 4), poseTex = new THREE.DataTexture(poseA, POSE_W, ROWS, THREE.RGBAFormat, THREE.FloatType);
  poseTex.minFilter = poseTex.magFilter = THREE.NearestFilter; poseTex.needsUpdate = true; let rowN = 0; const PV = new Float32Array(12);
  const corpses = [];

  function patch(mat, cfg, type, baked, tint, veins, key) {
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uBones = { value: baked.tex }; sh.uniforms.uNow = uNow; sh.uniforms.uPose = { value: poseTex }; sh.uniforms.uH = { value: cfg.bakeH * 1.05 }; sh.uniforms.uLeg = { value: baked.rig.leg };
      sh.uniforms.uCloth = { value: mat.name.startsWith('D_robe') ? 1 : 0 };   // sewn-on robes: soft edge light, dark lining
      sh.uniforms.uTint = { value: new THREE.Vector3(...tint) }; sh.uniforms.uVeins = { value: veins };
      let gore = cfg.boss ? GORE[type.slice(5)] : null; if (gore && !(GFX.surface ?? 1)) { gore = gore.slice(); gore[2] = 0; }   // plain graphics: no wounds, they are the costly part
      sh.uniforms.uGore = { value: new THREE.Vector4(...(gore ?? [0, 0, 0, 0]).slice(0, 4)) };
      sh.uniforms.uBoss = { value: cfg.boss ? Math.min(cfg.edge ?? 1, 0.5 + (gore?.[4] ?? 1) / 2) : 0 };   // edge 0.5…1: how much light the outline of the body gets
      sh.uniforms.uPat = { value: cfg.pat ?? 0 }; sh.uniforms.uVeinC = { value: new THREE.Vector3(...(cfg.veinC ?? [0.75, 0.04, 0.03])) };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + VERT_HEAD)
        .replace('#include <beginnormal_vertex>', 'mat4 SK = skinM();\nvec3 objectNormal = normalize(bodyV(vec4(mat3(SK) * vec3(normal), 0.0)));\n#ifdef USE_TANGENT\nvec3 objectTangent = vec3(tangent.xyz);\n#endif')
        .replace('#include <begin_vertex>', 'vec3 transformed = bodyV(vec4((SK * vec4(position, 1.0)).xyz, 1.0));\nvFx = iB.w > 0.0 ? vec4(iC.x, iC.y, iB.w, 0.0) : vec4(iC.x, iC.y, 0.0, 0.0); vRimC = iRim; vObj = restPos; vAn = anat; vH = uH;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uTint; uniform float uCloth; uniform float uVeins; uniform float uBoss; uniform float uNow; uniform float uPat; uniform vec3 uVeinC;\n' + FRAG_HEAD + GORE_HEAD)
        .replace('#include <map_fragment>', '#include <map_fragment>\n  diffuseColor.rgb *= uTint;' + GORE_MAP).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>' + GORE_ROUGH).replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>' + GORE_METAL)
        .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
  float nz = vnoise(vObj * 13.0), n2 = vnoise(vObj * 34.0 + 3.7), burn = 0.0;
  if (vFx.z > 0.0) { float d = (nz * 0.65 + n2 * 0.35) - (vFx.z * 1.2 - 0.15 + (vObj.y / vH - 0.5) * 0.25 * vFx.z); if (d < 0.0) discard; burn = 1.0 - smoothstep(0.0, 0.09, d); }
  if (vFx.y > 0.0) { float d = (1.0 - vFx.y) * vH * 1.15 + (nz - 0.5) * 0.3 - vObj.y; if (d < 0.0) discard; burn = max(burn, 1.0 - smoothstep(0.0, 0.14, d)); }`)
        .replace('#include <opaque_fragment>', `
  vec3 Vd = normalize(vViewPosition);
  float rim = pow(1.0 - abs(dot(normal, Vd)), 4.0) * 0.55;
  if (uVeins > 0.0 && uPat > 0.5) {   // neon class markings, slow heartbeat pulse travelling up the body
    float mk = markings(uPat, vObj, vH, uNow);
    float beat = 0.6 + 0.4 * pow(0.5 + 0.5 * sin(uNow * 2.4 - vObj.y / vH * 5.0), 3.0);
    outgoingLight = mix(outgoingLight, outgoingLight * 0.4, mk * 0.5) + uVeinC * mk * beat * uVeins * 1.25;
  }
  if (uBoss > 0.5) outgoingLight += diffuseColor.rgb * 0.55 + (vRimC.rgb + 0.12) * pow(1.0 - abs(dot(normal, Vd)), 2.0) * (0.9 - uCloth * 0.65) * (uBoss * 2.0 - 1.0);   // bosses must read against a black nave at 40 m
  if (uCloth > 0.5 && !gl_FrontFacing) outgoingLight *= 0.22;
  outgoingLight = outgoingLight * (1.0 - 0.3 * vFx.x) + vec3(0.42, 0.014, 0.02) * vFx.x * (0.16 + rim);   // a blow shows dark and red at the edges: a crowd hit at once must not blind
  outgoingLight += vRimC.rgb * rim * vRimC.a + vec3(0.9, 0.12, 0.04) * burn * 1.6;
#include <opaque_fragment>`);
    };
    mat.customProgramCacheKey = () => 'skinned-mob-v4';   // one program per define set; tint/veins are per-material uniforms
    return mat;
  }

  function buildType(type, cfg, baked) {
    const mk = (n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(CAP * n), n); a.setUsage(THREE.DynamicDrawUsage); return a; };
    const inst = (geo, mat) => {   // eslint-disable-line no-param-reassign
      const g = geo.clone();
      const at = { iA: mk(4), iB: mk(4), iC: mk(4), iRim: mk(4) };
      for (const key in at) g.setAttribute(key, at[key]);
      if (Array.isArray(mat) && !g.groups.length) mat = mat[0];   // single-primitive glTF: no groups → a material array would draw nothing
      if (Array.isArray(mat)) g.groups = g.groups.filter((gr) => mat[gr.materialIndex]);   // hidden parts → no draw group
      const im = new THREE.InstancedMesh(g, mat, CAP);
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false; im.count = 0; im.visible = false;
      scene.add(im);
      let line = null;
      if (cfg.outline) { const o = outlineMat(baked, cfg.outline, poseTex); line = new THREE.InstancedMesh(g, Array.isArray(mat) ? mat.map((m) => m && o) : o, CAP); line.instanceMatrix = im.instanceMatrix; line.frustumCulled = false; line.count = 0; line.visible = false; scene.add(line); }
      return { im, at, n: 0, line };
    };
    // far LOD shares the bone texture; its materials are the main ones, matched by glTF material name
    // per-type rigid props on single bones (mobDetails.js): extra draw groups + materials after the model's own
    const D = buildDetails(type, baked, cfg.bakeH), nBase = cfg.skins ? 1 : baked.mats.length;
    const geoT = groupsOf(D ? appendDetails(baked.geo, D, nBase) : cfg.belly ? baked.geo.clone() : baked.geo, baked, cfg);
    const withD = (mat, key) => {
      if (!D) return mat;
      const arr = Array.isArray(mat) ? mat.slice() : [mat];
      D.mats.forEach((dm, i) => arr.push(patch(dm.clone(), { ...cfg, pat: 0 }, type, baked, [1, 1, 1], 0, `${key}-d${i}`)));
      return arr;
    };
    const makeSet = (mat0, key = '') => {
      const mat = withD(mat0, key);
      const set = inst(geoT, mat);
      if (lods[type]) {
        const L = lods[type];
        // shield, sword, horns and robes stay on far away: without them it would be another creature
        const lm = Array.isArray(mat) ? L.names.map((n) => { const i = baked.mats.findIndex((m) => m.name === n); return i >= 0 ? mat[i] : null; }) : mat, nL = Array.isArray(lm) ? lm.length : 1;
        set.lod = inst(groupsOf(D ? appendDetails(L.geo, D, nL) : cfg.belly ? L.geo.clone() : L.geo, baked, cfg), D ? [...(Array.isArray(lm) ? lm : [lm]), ...mat.slice(-D.mats.length)] : lm);
      }
      return set;
    };
    let sets;
    if (cfg.skins) {   // shared rig + external texture sets (mutant)
      sets = cfg.skins.map((sk, si) => {
        const [d1, d2, n1, n2, orm] = sk, q = GFX.texQ ?? 2;
        const ormT = loadTex(orm, false);
        const mat = new THREE.MeshStandardMaterial({ map: loadTex(q >= 2 ? d2 : d1, true), normalMap: loadTex(q >= 2 ? n2 : n1, false),
          roughnessMap: ormT, metalnessMap: ormT, aoMap: ormT, roughness: 1, metalness: 1, aoMapIntensity: 0.9 });
        return makeSet(patch(mat, cfg, type, baked, cfg.tint, cfg.veins ?? 0, type + si), type + si);
      });
    } else {           // glTF materials (Bento packs): per-part restyle, one set per colour variant
      sets = (cfg.variants ?? [[1, 1, 1]]).map((vt, vi) => makeSet(baked.mats.map((src, mi) => {
        const rule = Object.entries(cfg.mats ?? {}).find(([k]) => src.name.includes(k))?.[1] ?? {};
        if (rule.hide) return null;
        const m = src.clone(); m.vertexColors = false;
        if (rule.rough != null) m.roughness = rule.rough;
        if (rule.metal != null) m.metalness = rule.metal;
        const t = rule.tint ?? [1, 1, 1];
        return patch(m, cfg, type, baked, [t[0] * vt[0], t[1] * vt[1], t[2] * vt[2]], rule.veins ?? cfg.veins ?? 0, `${type}-${vi}-${mi}`);
      }), `${type}-${vi}`));
    }
    types[type] = { cfg, baked, sets };
  }

  // Phones cannot hold every boss at once: there only the ones the Bell is about to call are loaded, and let go when they are dead (want()).
  const lazy = (GFX.mobTex ?? 4096) < 2048, asked = new Map();
  // one parse + bake per shared rig. On a phone the horde's rigs carry only the clips of the horde, and a boss on the same rig brings its own along when it is called
  const BAKES = new Map(), keyOf = (cfg) => (lazy && cfg.boss ? cfg : cfg.glb);
  const bakeOf = (cfg) => {
    const key = keyOf(cfg), pool = !lazy ? null : cfg.boss ? [cfg] : Object.values(SKINNED);
    if (!BAKES.has(key)) BAKES.set(key, assetBuffer(cfg.glb).then((buf) => new Promise((res, rej) => loader.parse(buf, '', (g) => res(bake(g, cfg, pool)), rej))));
    return BAKES.get(key);
  };
  const lods = {};
  const LODS = new Map();
  const lodOf = (cfg) => {
    if (!cfg.lod) return Promise.resolve(null);
    if (!LODS.has(cfg.lod)) LODS.set(cfg.lod, assetBuffer(cfg.lod).then((buf) => new Promise((res, rej) => loader.parse(buf, '', (g) => {
      const subs = []; g.scene.traverse((o) => { if (o.isSkinnedMesh) subs.push(o); });
      addRestPos(subs); res({ geo: mergeSubs(subs), names: subs.map((o) => o.material.name), normed: false });
    }, rej))).catch((e) => { console.warn('skinned mob lod', e); return null; }));
    return LODS.get(cfg.lod);
  };
  const ALL = [...Object.entries(SKINNED), ...Object.entries(SKINNED_BOSS).map(([id, c]) => ['boss_' + id, c])];
  function load(type, cfg) {
    const job = {}; asked.set(type, job);
    Promise.all([bakeOf(cfg), lodOf(cfg)]).then(([baked, lod]) => {
      if (asked.get(type) !== job) return;   // no longer wanted
      try { if (lod) { if (!lod.normed) { lod.geo.attributes.restPos.applyMatrix4(baked.norm); lod.normed = true; } lods[type] = lod; } buildType(type, cfg, baked); } catch (e) { console.warn('skinned mob', type, e); }
    }).catch((e) => { console.warn('skinned mob', type, e); BAKES.delete(keyOf(cfg)); if (lazy && cfg.boss) asked.delete(type); });   // a bad connection: asked for again
  }
  function drop(type) {
    const T = types[type], cfg = SKINNED_BOSS[type.slice(5)]; asked.delete(type); delete types[type]; delete lods[type]; if (!T) return;
    for (const set of T.sets.flatMap((x) => (x.lod ? [x, x.lod] : [x]))) { for (const o of [set.im, set.line]) if (o) { scene.remove(o); o.dispose(); for (const m of [].concat(o.material)) m?.dispose(); } set.im.geometry.dispose(); }
    T.baked.tex.dispose(); for (const m of T.baked.mats) for (const k in m) if (m[k]?.isTexture) { m[k].dispose(); m[k].image?.close?.(); } BAKES.delete(keyOf(cfg)); if (cfg.lod) LODS.delete(cfg.lod);
  }
  for (const [type, cfg] of ALL) if (typeof document !== 'undefined' && !(lazy && cfg.boss)) load(type, cfg);

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), eu = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(), rimC = new THREE.Color();
  const COOL = new THREE.Color(0x30283a);
  let time = 0;
  // clip sample → [row, nextRow, frac]
  function rowsOf(baked, name, t, loop, out, o) {
    const c = baked.clips[name] ?? baked.clips[Object.keys(baked.clips)[0]];
    let f = t * FPS; const last = c.n - 1;
    if (loop) { const L = c.dur * FPS; f = L > 0 ? ((f % L) + L) % L : 0; } else f = Math.max(0, Math.min(last, f));
    const i0 = Math.min(last, Math.floor(f)), i1 = loop ? (i0 + 1 > last ? 0 : i0 + 1) : Math.min(last, i0 + 1);
    out[o] = c.row + i0; out[o + 1] = c.row + i1; out[o + 2] = f - Math.floor(f);
  }
  const RA = [0, 0, 0], RB = [0, 0, 0];
  let camX = 0, camZ = 0, lodD2 = 400;
  let emitS = null;   // set by the mob loop: where emit() records the instance transform for debugFeet
  function emit(T, skin, x, y, z, yaw, sc, A, B, C, rim, pitch = 0, roll = 0) {
    let set = T.sets[skin % T.sets.length];
    if (set.lod && (x - camX) ** 2 + (z - camZ) ** 2 > lodD2 * sc * sc) set = set.lod;
    if (set.n >= CAP) return;
    const i = set.n++, at = set.at, k = sc * T.cfg.height / T.cfg.bakeH, gk = k * (T.cfg.girth ?? 1);
    if (emitS) { emitS.dbg?.(x, y, z, yaw, k, gk, A, B, C, pitch, roll); emitS = null; }
    q.setFromEuler(eu.set(pitch, yaw, roll, 'YXZ')); m4.compose(p.set(x, y, z), q, s.set(gk, k, gk)); set.im.setMatrixAt(i, m4);
    at.iA.setXYZW(i, A[0], A[1], A[2], A[3]); at.iB.setXYZW(i, B[0], B[1], B[2], B[3]); at.iC.setXYZW(i, C[0], C[1], C[2], C[3]);
    at.iRim.setXYZW(i, rim[0], rim[1], rim[2], rim[3]);
  }
  const A4 = [0, 0, 0, 0], B4 = [0, 0, 0, 0], C4 = [0, 0, 0, 0], R4 = [0, 0, 0, 0];

  // ground speed (m/s) a locomotion clip was made for at this instance's size: measured stride × world scale (girth widens x/z too); the
  // config number is only a fallback for rigs without usable feet (floaters, spiders)
  function native(T, clip, cfgSpd, sc) {
    const c = T.baked.clips[clip], k = sc * T.cfg.height / T.cfg.bakeH * (T.cfg.girth ?? 1);
    return (T.cfg.stride !== false || T.cfg.tread) && c?.stride > 0.02 ? c.stride * k : cfgSpd * sc;
  }
  function setClip(S, name, loop = true, ft = 0.16) {
    if (S.clip === name) { S.loop = loop; return; }
    if (S.fade > 0.5 && S.pclip) S.fade = 1; else { S.pclip = S.clip; S.pt = S.t; S.ploop = S.loop; S.pr = S.rate ?? 1; S.fade = S.pclip ? 1 : 0; }   // cut short while the last fade had hardly begun: what is on the screen is still the clip before
    S.clip = name; S.t = 0; S.loop = loop; S.ft = ft; S.lk = 1;
  }
  const again = (S) => { S.pclip = S.clip; S.pt = S.t; S.ploop = false; S.pr = 1; S.fade = 1; };   // the same clip starts over
  // Locomotion at speed v: how fast the clip runs and how long its steps are, together exactly the ground speed. cad = [slowest, fastest rate,
  // share of the rate in a mismatch]. Returns the rate and leaves the stride in S.warp.
  function gait(S, T, sc, v, dt) {
    const { cfg, baked } = T, [r, rs] = cfg.move.run, [q, qs] = cfg.move.sprint, nr = native(T, r, rs, sc), ns = q === r ? Infinity : native(T, q, qs, sc);
    // out of a blow it first goes on in the gait the legs kept under it
    const mid = Math.sqrt(nr * ns), under = S.clip !== r && S.clip !== q && S.lw > 0.5; if (under) S.sprint = S.pclip === q && q !== r; else if (!(S.lk < 0.5 && S.fade > 0)) S.sprint = v > (S.sprint ? mid * 0.88 : mid); const nm = S.sprint ? q : r, n = S.sprint ? ns : nr, c = baked.clips[nm], [lo, hi, k] = cfg.cad ?? [0.72, 1.5, 0.5];
    if (S.clip !== nm) {
      const o = baked.clips[S.clip], was = S.clip === r || S.clip === q; let from = was ? S.t / o.dur * o.cyc - o.p0 : S.lw > 0.5 && baked.clips[S.pclip] ? S.pt / baked.clips[S.pclip].dur * baked.clips[S.pclip].cyc - baked.clips[S.pclip].p0 : null; const lw = was ? 0 : S.lw;
      setClip(S, nm, true, was ? 0.22 : cfg.fade ?? 0.18); if (from == null && S.last) from = (S.ph || 0) / 6.2831853; S.t = from == null ? Math.random() * c.dur : (from + c.p0) / c.cyc * c.dur; S.lk = 1 - lw; S.lw = 0;   // the next gait goes on in the same step
    }
    const x = v / Math.max(0.05, n), [w0, w1] = cfg.warp ?? [0.5, 1.5]; if (cfg.stride === false || !(c.stride > 0.02)) { S.warp = 1; return Math.min(1.6, Math.max(0.6, x)); }
    let rate = Math.min(hi, Math.max(lo, x ** k)); const w = Math.min(w1, Math.max(w0, x / rate)); rate = x / w; S.warp += (w - S.warp) * Math.min(1, dt * 10); return rate;
  }

  // for the tools only: what the vertex shader does with a point of a bone, on the CPU
  const typeOf = (m) => (m.boss && (!m.part || m.bossId === 'choir') ? types['boss_' + m.bossId] : types[m.type]);
  const record = (S) => (x, y, z, yaw, k, gk, A, B, C, pitch, roll) => { S.em = [x, y, z, yaw, k, gk, [...A], [...B], [...C], pitch, roll]; };
  function drawn(S, T, j, pt, g, v) {
    const { W, tex } = T.baked, d = tex.image.data, M = new THREE.Matrix4(), [x, y, z, yaw, k, gk, A, B, C, pitch, roll] = S.em, at = (r) => pt.clone().applyMatrix4(M.fromArray(d, (r * W + j * 4) * 4)), lf = Math.floor(A[3] / 2), fd = (A[3] - lf * 2) * (1 - g[3]) + lf / 64 * g[3];
    v.copy(at(A[0]).lerp(at(A[1]), A[2])); if (fd > 0.002) v.lerp(at(B[0]).lerp(at(B[1]), B[2]), fd); if (C[3] > 0) {
      let az = v.z; if (g[4]) {
        const L = T.baked.rig.leg, h = g[4] % 2 ? 0 : 3, q = L[h + 2].clone(); if (g[4] < 5) { const a = L[g[4] < 3 ? h : h + 1], e = L[g[4] < 3 ? h + 1 : h + 2].clone().sub(a); q.copy(a).addScaledVector(e, Math.min(1, Math.max(0, pt.clone().sub(a).dot(e) / e.lengthSq()))); }
        const aa = (r) => q.clone().applyMatrix4(M.fromArray(d, (r * W + j * 4) * 4)).z; az = aa(A[0]) * (1 - A[2]) + aa(A[1]) * A[2]; if (fd > 0.002) az += (aa(B[0]) * (1 - B[2]) + aa(B[1]) * B[2] - az) * fd;
      }
      v.z += (C[3] - 1) * g[3] * az;
    }
    if (C[2] > 0.5) { const o = (C[2] - 1) * POSE_W * 4, tf = (q) => (q ? new THREE.Vector3(...[0, 4, 8].map((r) => { const e = o + (q - 1) * 12 + r; return poseA[e] * v.x + poseA[e + 1] * v.y + poseA[e + 2] * v.z + poseA[e + 3]; })) : v.clone()); v.copy(tf(g[0]).lerp(tf(g[1]), g[2])); }
    v.x *= gk; v.y *= k; v.z *= gk; v.applyEuler(new THREE.Euler(pitch, yaw, roll, 'YXZ')); v.x += x; v.y += y; v.z += z; return v;
  }
  // body language of one creature: a row of the pose texture for it (0: none left, or too far to see)
  function bodyRow(T, B, M, o, dt) {
    if (rowN >= ROWS) return 0; const { piv } = T.baked, H = T.cfg.bakeH, a = A4[0] * 12, b = A4[1] * 12, f = A4[2], c = B4[0] * 12, w = A4[3] - Math.floor(A4[3] / 2) * 2;
    for (let i = 0; i < 12; i++) { PV[i] = piv[a + i] + (piv[b + i] - piv[a + i]) * f; if (w > 0) PV[i] += (piv[c + i] - PV[i]) * w; }
    bodyMatrices(o ? drive(B, M, o, dt) : B.ch, PV, H, poseA, rowN * POSE_W * 4); return ++rowN;
  }

  return {
    bosses: [],   // bossAI states of the live bosses (main sets it each frame)
    hasBoss: (id) => !!types['boss_' + id],
    /** Phones: ids that must be ready (alive or called next). The rest is let go once its corpse is gone. */
    want(ids) {
      if (!lazy) return;
      for (const id of ids) if (SKINNED_BOSS[id] && !asked.has('boss_' + id)) load('boss_' + id, SKINNED_BOSS[id]);
      for (const type of [...asked.keys()]) if (type.startsWith('boss_') && !ids.includes(type.slice(5)) && !corpses.some((c) => c.type === type)) drop(type);
    },
    has: (type) => !!types[type], _corpses: corpses, _types: types, _st: st,
    /** World positions of all joints of a live mob this frame, cross-fade and body language included (tools/anim-lab.mjs), xyz per bone. */
    debugBones(m) {
      const S = st[m.i], T = typeOf(m); S.dbg ??= record(S); if (!T || !S.em) return null;
      const { sk, mesh, rig } = T.baked, n = sk.bones.length, out = new Float32Array(n * 3), M = new THREE.Matrix4(), v = new THREE.Vector3(), bi = new THREE.Matrix4().copy(mesh.bindMatrix).invert();
      const J = T.baked.joints ??= sk.boneInverses.map((b) => new THREE.Vector3().setFromMatrixPosition(M.copy(b).invert()).applyMatrix4(bi));
      for (let j = 0; j < n; j++) { drawn(S, T, j, J[j], rig.grp[j], v); out[j * 3] = v.x; out[j * 3 + 1] = v.y; out[j * 3 + 2] = v.z; }
      return out;
    },
    /** World positions of a live mob's soles this frame (foot slip), or null while cross-fading. */
    debugFeet(m) { const S = st[m.i], T = typeOf(m); S.dbg ??= record(S); return !T || !S.em || S.em[6][3] > 0 ? null : T.baked.feet.map(({ j, p }) => { const v = drawn(S, T, j, p, T.baked.rig.grp[j], new THREE.Vector3()); return [v.x, v.y, v.z]; }); },
    update(dt, mobs, world = null, cam = null) {
      if (cam) { camX = cam.x; camZ = cam.z; } const camY = cam?.y ?? 1.6;
      const det = GFX.mobDetail ?? 1; lodD2 = det >= 2 ? 34 * 34 : det >= 1 ? 22 * 22 : 13 * 13;
      const bodyR = det >= 2 ? 40 : det >= 1 ? 26 : 15; rowN = 0;
      time += dt; uNow.value = time;
      for (const k in types) for (const set of types[k].sets) { set.n = 0; if (set.lod) set.lod.n = 0; }
      for (const m of mobs.list) {
        if (!m.active) continue;
        const isBoss = m.boss && (!m.part || m.bossId === 'choir'), T = isBoss ? types['boss_' + m.bossId] : m.custom ? null : types[m.type]; if (!T) continue;
        const B = isBoss ? this.bosses.find((x) => x.m === m || x.parts.includes(m)) ?? null : null;
        const { cfg, baked } = T, S = st[m.i], an = ANIM[m.type] ?? ANIM.ghoul, seed = (m.i * 0.6180339) % 1, sc = isBoss ? 1 : m.scale ?? 1;
        const camD = Math.hypot(m.x - camX, m.z - camZ), near = isBoss || camD < bodyR, xfade = det > 0 || near;
        // a bloater that is shot dead goes on standing: it fills up during the short fuse of mobs.js, then bursts
        const fuse = cfg.swell && m.state === 'dead' && !S.dead && !m.burst && S.sw < 0.93 && m.dieT > 0.06;
        if (m.state === 'dead' && !fuse) {
          if (!S.dead) {
            S.dead = true;
            // died in the air (launched / knocked up / leaping) → no death clip mid-flight: burst into blood mist
            const gy = world ? groundAt(world, m.x, m.z, m.radius ?? 0.5, m.y + 0.5) : 0;
            const air = (!isBoss && (m.y - gy > 0.35 || Math.abs(m.vy ?? 0) > 2.5)) || !cfg.die.length;   // bosses fall and play their death
            if (air && fx) {
              const h = cfg.height * m.scale, cy = m.y + h * 0.55;
              fx.sparks(m.x, cy, m.z, BLOOD_HI, 14, 6); fx.sparks(m.x, cy + h * 0.2, m.z, BLOOD, 10, 3.5);
              fx.puff(m.x, cy, m.z, h * 0.8, BLOOD);
            }
            corpses.push({ type: isBoss ? 'boss_' + m.bossId : m.type, skin: m.variant ?? 0, x: m.x, y: m.y, z: m.z, yaw: m.yaw + S.legs, sc: isBoss ? 1 : m.scale, t: 0, clip: cfg.die[Math.floor(Math.random() * cfg.die.length)] ?? cfg.move.idle, from: S.clip, ft: S.t, fl: S.loop,
              ch: near ? S.body.ch.slice() : null, hx: Math.random() - 0.3, hz: Math.random() * 2 - 1, wp: S.warp, rim: (m.elite || m.thief) ? (m.eliteColor ?? 0xffffff) : null, burst: air, vx: m.vx ?? 0, vy: m.vy ?? 0, vz: m.vz ?? 0, gy });
            if (corpses.length > 160) corpses.shift();
          }
          continue;
        }
        if (S.dead || S.px == null) { S.dead = false; S.hv = 0; S.gt = 0; S.clip = ''; S.pclip = ''; S.last = ''; S.tail = 0; S.px = null; S.vx = S.vz = S.spd = S.fade = S.lw = S.sw = 0; S.legs = 0; S.warp = 1; S.back = S.sprint = false; S.bmove = null; S.ph = m.i * 2.4 % 6.2831853; S.btail = S.due = 0; S.same = false; resetBody(S.body); }
        if (m.hidden) continue;
        // the ground it really covers: slows, haste, pushes, bosses moved by position and mirrored mobs of a co-op game are all in there
        const mdx = S.px == null ? 0 : m.x - S.px, mdz = S.px == null ? 0 : m.z - S.pz; S.px = m.x; S.pz = m.z;
        if (dt > 1e-4 && mdx * mdx + mdz * mdz < 9) { const k = Math.min(1, dt * 20); S.vx += (mdx / dt - S.vx) * k; S.vz += (mdz / dt - S.vz) * k; }
        const spd = S.spd = Math.hypot(S.vx, S.vz), top = Math.max(0.5, isBoss ? B?.cfg?.speed ?? cfg.move.run[1] : an.speed), sy = Math.sin(m.yaw), cy = Math.cos(m.yaw), vf = S.vx * sy + S.vz * cy, vs = S.vx * cy - S.vz * sy;
        // the legs go where it goes, the chest and the head stay with you (bodyLanguage.js); more than sideways = steps backwards
        let legs = 0, dir = 1; const heads = baked.rig.chest && cfg.stride !== false, moving = spd > Math.min(0.14 * top, 0.6); if (moving) S.going = 0.12; else S.going -= dt;   // a boss that turns back passes through standstill: no flicker into the idle
        if (heads && moving) { legs = Math.atan2(vs, vf); const a = Math.abs(legs); S.back = S.back ? a > 1.35 : a > 1.8; if (S.back) { legs -= Math.PI * Math.sign(legs || 1); dir = -1; } legs = Math.min(1.6, Math.max(-1.6, legs)) - (baked.clips[S.clip]?.crab ?? 0); }
        let own = false, rate = 1, spawnK = 0, y = m.y + (cfg.yOff ?? 0), bossK = 1, warp = 1, walk = false, left = NaN, wu = 1, more = false, hold = 0;
        const calm = cfg.fade ?? 0.18, run = cfg.move.run[0];
        if (isBoss && B) {
          if (B.intro > 0) bossK = 1 - (B.intro / 1.6) * 0.6;
          const mv = B.turn > 0 && cfg.moves.turn ? 'turn' : B.move, mt = mv === 'turn' ? 2.6 - B.turn : B.mt, P = mv && cfg.moves[mv] ? bossPose(cfg.moves[mv], mv, mt, B.phase === 2, baked.clips, cfg.impacts) : null;
          if (P) { left = P.left; wu = P.wu; more = P.more; hold = P.hold; }
          if (P && !P.done) {
            const fresh = S.bmove !== mv || S.bmt > mt; if ((fresh || S.bk !== P.k) && S.clip === P.clip) again(S); setClip(S, P.clip, false, P.k ? (Array.isArray(cfg.moves[mv]) ? Math.min(0.3, P.wu * 0.7) : 0.15) : P.hold > 0 ? 0.4 : 0.22); S.t = P.t; rate = 0; if (S.bk !== P.k && P.k) S.pr = 0.82; S.bk = P.k; if (P.fade >= 0 && S.pclip) { S.fade = P.fade; own = true; S.pr *= Math.exp(-5 * dt); } S.btail = P.left > 0.05 ? 0 : mv === 'turn' ? 0.8 : P.left <= 0 ? 0.55 : 0;   // (the turn ends on its blow)
          } else if (!P && S.btail > 0 && !S.loop && S.t < (baked.clips[S.clip]?.dur ?? 0) - 0.03) { S.btail -= dt; S.t += dt * 0.82; rate = 0;   // the move is over, the arm still swings out
          } else if (moving || (S.going > 0 && (S.clip === run || S.clip === cfg.move.sprint[0]))) { rate = gait(S, T, bossK, spd, dt) * dir; walk = true; } else setClip(S, cfg.move.idle, true, 0.34);   // the swing is over, the effect may still last: stand ready, don't freeze in the last frame
          S.bmove = P ? mv : null; S.bmt = mt;
        } else if (fuse) { const n = cfg.atk[0], c = baked.clips[n]; setClip(S, n, false, 0.12); S.t = c.dur * cfg.impacts[n] * (0.5 + 0.5 * S.sw); rate = 0;   // straight into the second half of its own wind-up
        } else if (m.state === 'windup' || m.state === 'recover' || S.tail > 0) {
          // the wind-up comes at once and is held, the last stretch runs at full speed and hits on the sim's hit; then the follow-through
          // plays out (up to ~1.1 s, faster if longer) even after the sim is moving again
          if (m.state === 'windup' && S.last !== 'windup') { const was = S.atk; S.atk = (S.atk + 1 + Math.floor(Math.random() * (cfg.atk.length - 1))) % cfg.atk.length; S.tail = 0; S.at = 0; S.same = S.clip === cfg.atk[was] && S.atk === was && cfg.atk[was] !== cfg.move.idle; S.due = xfade && S.clip && (S.fade > 0.05 || (S.lw > 0.1 && S.clip !== run)) ? Math.min(0.1, (AI[m.type]?.windup ?? an.windup) * 0.25) : 0; }
          const name = cfg.atk[S.atk % cfg.atk.length], c = baked.clips[name], imp = cfg.impacts?.[name] ? c.dur * cfg.impacts[name] : c.imp; wu = AI[m.type]?.windup ?? an.windup;
          // only two clips can be on the screen: legs that still walk under the last blow, or a fade that is half done, are brought home first, or they would jump
          if (S.due > 0 && m.state === 'windup' && ((S.fade > 0.03 && S.fade < 0.97) || S.lw > 0.03)) { S.due -= dt; more = true; left = Math.max(1e-3, wu - m.t); S.t += dt * 0.6; }
          else {
          S.due = 0; if (S.same) { again(S); S.same = false; }
          setClip(S, name, false, Math.min(calm, wu * (wu < 0.3 ? 0.65 : 0.4)));   // a quick one glides into the cocked arm: a snap looked like the blow itself
          if (m.state === 'windup') { left = Math.max(1e-3, wu - m.t); S.t = windUp(left, imp, wu, cfg.quick); S.tail = 0; S.at = 0; }
          else {
            let from = imp;
            if (cfg.grab) {   // a dive hits when it gets there, not when it starts: the claws stay drawn back until you are a moment away
              if (S.last !== 'recover' && m.state === 'recover') S.gt = 0;
              if (!S.gt && m.state === 'recover') { const a = AI[m.type], eta = diveEta((camX - m.x) * sy + (camZ - m.z) * cy, (camX - m.x) * cy - (camZ - m.z) * sy, m.t, Math.max(spd, a.diveSpeed * 0.88), a.hitR); S.t = Math.max(S.t, eta > 0.1 ? Math.min(cfg.grab - 0.1, imp + m.t) : cfg.grab - eta); if (eta <= 0) S.gt = m.t || 1e-3; }
              from = cfg.grab;
            }
            const rest = c.dur - from, k = Math.max(1, rest / 1.1);
            if (m.state === 'recover') { S.at = cfg.grab ? (S.gt ? m.t - S.gt : 0) : m.t; S.tail = 1; } else S.at += dt;
            if (!cfg.grab || S.gt || m.state !== 'recover') S.t = from + S.at * k; left = -S.at; if (S.t >= c.dur - 0.02 || (m.state !== 'recover' && spd > 1.5 && S.at * k > 0.55 * rest)) S.tail = 0;
          }
          }
          rate = 0;
          if (S.tail === 0 && m.state === 'move') { if (moving) { rate = gait(S, T, sc, spd, dt) * dir; walk = true; } else setClip(S, cfg.move.idle, true, calm * 1.4); }
        } else if (m.state === 'spawn') { setClip(S, cfg.move.idle); spawnK = Math.min(1, Math.max(0, m.spawnT / 0.6)); y -= 0.25 * spawnK; }
        else if (cfg.block && (m.blockT ?? 0) > 0.05) setClip(S, cfg.block, true, 0.12);
        else if (moving) { rate = gait(S, T, sc, spd, dt) * dir; walk = true; } else setClip(S, cfg.move.idle, true, calm * 1.4);
        // strikes while it moves: the legs go on walking under the blow
        const loco = (n) => n === run || n === cfg.move.sprint[0], lay = !walk && rate === 0 && xfade && heads && moving && spd < top * 2.2 && m.vy > -1 && m.vy < 1;
        if (!walk) {
          S.lw += (lay && !more ? (1 - S.lw) * Math.min(1, dt * 9) : -S.lw * Math.min(1, dt * (S.due > 0 ? 22 : more ? 16 : 9)));   // before the next clip of a move the legs come back into the clip, or they would jump with it
          if (S.lw < 0.02) S.lw = 0;
          if (lay && S.fade <= 0 && !loco(S.pclip)) { const w = baked.clips[run]; S.pclip = run; S.pt = ((S.ph ?? 0) / 6.2831853 + w.p0) / w.cyc * w.dur; S.ploop = true; S.lw = 0; }   // the legs ease into the walk, they don't jump into it
          if (S.lw > 0 && loco(S.pclip)) { const n = native(T, S.pclip, cfg.move.run[1], sc), x = spd / Math.max(0.05, n), r = Math.max(0.6, Math.min(1.5, Math.sqrt(x))); S.pr = r * dir; warp = Math.min(1.5, x / r); }
          S.warp += (warp - S.warp) * Math.min(1, dt * 10); legs = lay ? Math.min(0.6, Math.max(-0.6, legs)) : 0;
        }
        { const d = (legs - S.legs) * Math.min(1, dt * 18), q = isBoss ? dt * 7 : 9; S.legs += Math.max(-q, Math.min(q, d)); }   // slower, and the soles of a weaving mob skate; five metres of boss don't whip round in a tenth of a second
        if (cfg.hover) { S.hv += ((walk ? 1 : 0) - S.hv) * Math.min(1, dt * 5); y += cfg.hover * cfg.height * sc * S.hv; }   // floats only while it travels: comes down to cast
        if (cfg.swell) S.sw = fuse ? Math.min(1, S.sw + dt * 2.6) : m.state === 'windup' ? Math.min(1, m.t / wu) : Math.max(0, S.sw - dt * 3);
        const swK = cfg.swell ? 1 + cfg.swell * heave(S.sw) : 1;
        S.last = m.state; S.rate = rate;
        S.t += dt * rate; S.pt += dt * S.pr; S.fade = !xfade ? 0 : own ? S.fade : S.due > 0 ? Math.min(1, Math.max(0, S.fade + (S.fade > 0.5 ? dt : -dt) * 7)) : Math.max(0, S.fade - dt / S.ft);
        rowsOf(baked, S.clip, S.t, S.loop, RA, 0);
        const fd = S.fade * S.fade * (3 - 2 * S.fade), lf = walk ? fd * S.lk : Math.max(fd, loco(S.pclip) ? S.lw : 0);
        A4[0] = RA[0]; A4[1] = RA[1]; A4[2] = RA[2]; A4[3] = fd + 2 * Math.round(lf * 64);
        if (A4[3] > 0 && S.pclip) { rowsOf(baked, S.pclip, S.pt, S.ploop, RB, 0); B4[0] = RB[0]; B4[1] = RB[1]; B4[2] = RB[2]; } else { A4[3] = 0; B4[0] = B4[1] = A4[0]; B4[2] = 0; }
        B4[3] = 0;
        // body language
        const M = MANNER[isBoss ? m.bossId : m.type] ?? DEFAULT, Y = S.body, c = baked.clips[S.clip]; let row = 0, pitch = 0, roll = 0, hx = 0, hz = 0;   // hx: forward, hz: to its left
        if (near && (isBoss || rowN < ROWS - 40)) {
          const top1 = 1.4 * top, dx = camX - m.x, dz = camZ - m.z; IN.left = left; IN.wu = wu; IN.hold = hold; IN.mv = Math.min(1, spd / (0.6 * top)); IN.vf = Math.max(-1.4, Math.min(1.4, vf / top1)); IN.vs = Math.max(-1.4, Math.min(1.4, vs / top1)); IN.legs = S.legs;
          if (walk) S.ph = 6.2831853 * (S.t / c.dur * c.cyc - c.p0); else if (S.lw > 0 && loco(S.pclip)) { const w = baked.clips[S.pclip]; S.ph = 6.2831853 * (S.pt / w.dur * w.cyc - w.p0); }   // sway and bob go on with the legs under a blow
          IN.ph = S.ph;
          IN.look = Math.atan2(dx * cy - dz * sy, dx * sy + dz * cy); IN.lookP = Math.atan2(m.y + cfg.height * sc * 0.9 - camY, Math.max(1, camD)); if (Math.abs(IN.look) > 1.9) IN.look = IN.lookP = 0;
          IN.mad = isBoss && B?.phase === 2 ? 1 : m.frenzy ? 0.8 : 0; IN.flash = m.hitFlash ?? 0; IN.amp = isBoss ? 1 : Math.min(1, (bodyR - camD) / (bodyR * 0.3)); IN.swell = S.sw;
          row = bodyRow(T, Y, M, IN, dt); if (row) { const q = cfg.height * sc; pitch = Y.ch[RT.pitch]; roll = Y.ch[RT.roll]; y += Y.ch[RT.dy] * q; if (Y.ch[RT.hang]) { const l = q * 0.85; hx = -Math.sin(pitch) * l; hz = Math.sin(roll) * l; } }   // hung by the neck: the head stays where it is, the rest swings
        } else S.body.legs = S.legs;
        C4[0] = Math.min(1, m.hitFlash ?? 0); C4[1] = spawnK; C4[2] = row; C4[3] = S.warp;
        if (m.elite || m.thief) { rimC.set(m.eliteColor ?? 0xffffff); R4[0] = rimC.r; R4[1] = rimC.g; R4[2] = rimC.b; R4[3] = 1.4 + 0.4 * Math.sin(time * 6 + seed * 10); }
        else if (isBoss && B?.phase === 2) { R4[0] = 1; R4[1] = 0.12; R4[2] = 0.1; R4[3] = 0.32 + 0.14 * Math.sin(time * 5); }
        else if (cfg.rim) { R4[0] = cfg.rim[0]; R4[1] = cfg.rim[1]; R4[2] = cfg.rim[2]; R4[3] = cfg.rim[3]; }
        else { R4[0] = COOL.r; R4[1] = COOL.g; R4[2] = COOL.b; R4[3] = 0.5; }
        if (S.sw > 0.05) { const g = heave(S.sw), b = 0.72 + 0.28 * Math.sin(time * 9 + 26 * S.sw * S.sw); R4[0] = 1; R4[1] = 0.16; R4[2] = 0.03; R4[3] = 0.25 + 2.1 * g * b; }   // lit from the inside, the heartbeat runs away with it
        emitS = S;
        emit(T, m.variant ?? 0, m.x + hx * sy + hz * cy, y, m.z + hx * cy - hz * sy, m.yaw + S.legs, sc * swK * bossK, A4, B4, C4, R4, pitch, roll);
      }
      // corpses: death clip (cross-faded from what it was doing) → hold → sink + ember dissolve
      for (let k = corpses.length - 1; k >= 0; k--) {
        const o = corpses[k], T = types[o.type]; o.t += dt; if (!T) { corpses.splice(k, 1); continue; }
        let row = 0, pitch = 0, roll = 0; const lim = o.type.startsWith('boss_') ? ROWS : ROWS - 40;
        if (o.burst) {   // frozen in its last pose, keeps flying, shreds away in ~0.4 s
          if (o.t >= BURST_T) { corpses.splice(k, 1); continue; }
          o.vy -= G * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt;
          if (o.y < o.gy) { o.y = o.gy; o.vy = 0; o.vx *= 0.5; o.vz *= 0.5; }
          rowsOf(T.baked, o.from || T.cfg.move.idle, o.ft, o.fl, RA, 0);
          A4[0] = RA[0]; A4[1] = RA[1]; A4[2] = RA[2]; A4[3] = 0; B4[0] = B4[1] = A4[0]; B4[2] = 0;
          B4[3] = Math.max(1e-4, 0.25 + 0.75 * o.t / BURST_T);
          if (o.ch && rowN < lim) row = bodyRow(T, o, null, null, 0);
          C4[0] = T.cfg.swell ? 0 : Math.max(0, 1 - o.t * 8); C4[1] = 0; C4[2] = row; C4[3] = o.wp;
          R4[0] = COOL.r; R4[1] = COOL.g; R4[2] = COOL.b; R4[3] = 0.3;
          emit(T, o.skin, o.x, o.y, o.z, o.yaw, o.sc, A4, B4, C4, R4);
          continue;
        }
        // grounded death: settle onto the floor if it died a bit above it
        if (o.y > o.gy) { o.vy -= G * dt; o.y = Math.max(o.gy, o.y + o.vy * dt); }
        const c = T.baked.clips[o.clip], skip = T.cfg.dieSkip?.[o.clip] ?? 0, dr = T.cfg.dieRate ?? 1, dur = (c.dur - skip) / dr, end = dur + CORPSE_HOLD + CORPSE_SINK;
        if (o.t >= end) { corpses.splice(k, 1); continue; }
        rowsOf(T.baked, o.clip, o.t * dr + skip, false, RA, 0);
        const fade = Math.max(0, 1 - o.t / 0.24);
        A4[0] = RA[0]; A4[1] = RA[1]; A4[2] = RA[2]; A4[3] = fade > 0 && o.from ? fade + 2 * Math.round(fade * 64) : 0;
        if (A4[3] > 0) { rowsOf(T.baked, o.from, o.ft, o.fl, RB, 0); B4[0] = RB[0]; B4[1] = RB[1]; B4[2] = RB[2]; } else { B4[0] = B4[1] = A4[0]; B4[2] = 0; }
        if (o.ch) {   // what the body was doing dies down; the head stays where it fell, the limbs jerk a few more times
          const q = Math.exp(-dt * 5), j = Math.exp(-o.t * 1.6) * Math.max(0, Math.sin(o.t * 5.3 + o.hz * 3)) * 0.22, H = o.ch; for (let i = 0; i < CH; i++) H[i] *= q; H[15] = 1;
          const e = Math.min(1, o.t * 3) * (1 - q); H[3] += e * o.hx * 0.5; H[4] += e * o.hz * 0.6; H[5] += e * o.hz * 0.5; H[6] += e * j * 9 * Math.sin(o.t * 31); H[9] += e * j * 9 * Math.sin(o.t * 27 + 1); H[2] += e * j * 3 * Math.sin(o.t * 23);
          pitch = H[RT.pitch]; roll = H[RT.roll]; if (rowN < lim) row = bodyRow(T, o, null, null, 0);
        }
        o.wp += (1 - o.wp) * Math.min(1, dt * 8);
        const sinkK = Math.max(0, (o.t - dur - CORPSE_HOLD) / CORPSE_SINK);
        B4[3] = Math.max(1e-4, sinkK);   // dissolve
        C4[0] = Math.max(0, 1 - o.t * 6); C4[1] = 0; C4[2] = row; C4[3] = o.wp;
        if (o.rim != null) { rimC.set(o.rim); R4[0] = rimC.r; R4[1] = rimC.g; R4[2] = rimC.b; R4[3] = 1.2 * (1 - sinkK); } else { R4[0] = COOL.r; R4[1] = COOL.g; R4[2] = COOL.b; R4[3] = 0.4; }
        emit(T, o.skin, o.x, o.y - 0.35 * sinkK * o.sc, o.z, o.yaw, o.sc, A4, B4, C4, R4, pitch, roll);
      }
      if (rowN) poseTex.needsUpdate = true;
      const red = this.bosses?.some((b) => b.phase === 2);
      for (const k in types) for (const set of types[k].sets.flatMap((t) => (t.lod ? [t, t.lod] : [t]))) {
        const im = set.im; im.count = set.n; im.visible = set.n > 0; if (set.line) { set.line.count = set.n; set.line.visible = set.n > 0 && (!types[k].cfg.boss || red); }
        if (!set.n) continue;
        im.instanceMatrix.clearUpdateRanges(); im.instanceMatrix.addUpdateRange(0, set.n * 16); im.instanceMatrix.needsUpdate = true;
        for (const key in set.at) { const a = set.at[key]; a.clearUpdateRanges(); a.addUpdateRange(0, set.n * a.itemSize); a.needsUpdate = true; }
      }
    },
  };
}
