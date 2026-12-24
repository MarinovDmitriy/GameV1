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
import { gltfLoader } from '../core/gltf.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { assetBuffer, assetUrl } from '../core/assets.js';
import { GFX } from '../core/gfx.js';
import { MAX_MOBS } from './mobs.js';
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
// move: [clip, native ground speed m/s] by speed band. atk: attack clips + impact fraction. die: death clips.
// Types sharing a glb share one bake (normalised to bakeH); height/girth then scale the instance, tint/rim/veins restyle it,
// and each type drives its own clip set (different Paragon heroes) so the horde never reads as one rig copy-pasted.
const MUTANT = { glb: mutantGlb, lod: mutantLod, skins: MUTANT_SKINS, bakeH: 1.75, yaw: 0, idle: 'idle' };
export const SKINNED = {
  ghoul: { ...MUTANT, height: 1.75, girth: 1, tint: [1, 1, 1], rim: null, veins: 0.7, pat: 1, veinC: [0.75, 0.06, 0.05],
    move: { idle: 'idle', run: ['run', 3.6], sprint: ['sprint', 6.5] }, atk: ['atkA', 'atkB', 'atkC'], impact: 0.42, die: ['dieA', 'dieB', 'dieC', 'dieD'], hit: 'hit' },
  // juggernaut: a hulking war-brute in hide and iron with a great axe, charred skin cracked with molten veins; overhead and
  // diagonal axe slams (own Maya clip set)
  juggernaut: { glb: orkGlb, lod: orkLod, bakeH: 1, yaw: 0, idle: 'idle', height: 3.2, girth: 1.1, veins: 0.7, rim: [0.45, 0.06, 0.04, 0.18], pat: 2, veinC: [0.95, 0.22, 0.05],
    variants: [[1, 1, 1], [0.8, 0.74, 0.72]],
    mats: { lambert1: { tint: [0.55, 0.47, 0.45] }, lambert2: { tint: [0.6, 0.55, 0.52] } },
    move: { idle: 'idle', run: ['run', 2.1], sprint: ['run', 2.1] }, atk: ['atkB', 'atkC'], impacts: { atkB: 0.63, atkC: 0.68 }, impact: 0.65, die: ['die'], dieSkip: { die: 1.6 }, hit: 'wound' },
  // flayed ("Nailbound"): a skinned penitent with planks nailed through its back; jogs in, flails with both arms and
  // goes into a frenzied sprint once it is half dead (Grux clips, retargeted)
  flayed: { glb: flayedGlb, lod: flayedLod, bakeH: 1, yaw: 0, idle: 'idle', height: 2.35, girth: 1.05, veins: 0.85, rim: [0.5, 0.08, 0.05, 0.16], pat: 3, veinC: [0.7, 0.04, 0.05],
    variants: [[1, 1, 1], [0.82, 0.74, 0.72]],
    mats: { m_body: { tint: [0.85, 0.72, 0.7] }, m_plank: { tint: [0.6, 0.52, 0.46] } },
    move: { idle: 'idle', run: ['run', 4.3], sprint: ['sprint', 7.7] }, atk: ['atkA', 'atkB', 'atkC'], impacts: { atkA: 0.25, atkB: 0.22, atkC: 0.3 }, impact: 0.25, die: ['dieA', 'dieB'], hit: 'hit' },
  // bloater: a swollen grey-violet corpse laced with blood veins; waddles (Riktor), swells up during its windup, always bursts
  bloater: { ...MUTANT, height: 2.1, girth: 1.95, tint: [0.42, 0.34, 0.38], rim: [0.5, 0.1, 0.05, 0.15], veins: 1.0, swell: 0.32, pat: 9, veinC: [0.85, 0.28, 0.06],
    move: { idle: 'b_idle', run: ['b_run', 2.6], sprint: ['b_run', 2.6] }, atk: ['b_idle'], impact: 0.9, die: [], hit: 'b_hit', minRate: 0.25 },
  // champion: flayed-red brawler, fast boxing combos and an uppercut (Crunch)
  champion: { ...MUTANT, height: 2.3, girth: 1.08, tint: [0.5, 0.33, 0.31], rim: [0.45, 0.05, 0.06, 0.15], veins: 1.0, pat: 3, veinC: [0.55, 0.02, 0.09],
    move: { idle: 'c_idle', run: ['c_run', 4.0], sprint: ['c_sprint', 7.0] }, atk: ['c_atkA', 'c_atkB', 'c_atkC', 'c_atkD'], impact: 0.45, die: ['c_die', 'c_dieB', 'c_dieC'], hit: 'c_hit' },
  // imp: the goblin re-skinned into a soot-black hell-imp with ember veins — skirmisher: frenzied stabs, slash, pounce (Bento Goblin)
  imp: { glb: goblinGlb, lod: goblinLod, bakeH: 1, yaw: 0, idle: 'idle', height: 1.09, girth: 1.05, veins: 0.9, rim: [0.5, 0.06, 0.04, 0.15], pat: 4, veinC: [0.85, 0.06, 0.04],
    variants: [[1, 1, 1], [0.8, 0.72, 0.72]],
    mats: { Body: { tint: [0.3, 0.16, 0.15] }, Neck: { tint: [0.3, 0.16, 0.15] }, Helmet: { tint: [0.32, 0.28, 0.28] },
      Gauntlet: { tint: [0.34, 0.3, 0.3] }, Spear: { tint: [0.4, 0.36, 0.36] }, LipRim: { tint: [0.35, 0.12, 0.1] }, Mouth: { tint: [0.6, 0.15, 0.12] } },
    move: { idle: 'idle', run: ['run', 3.2], sprint: ['sprint', 5.5] }, atk: ['atkA', 'atkB', 'atkC'], impact: 0.4, die: ['dieA', 'dieB'], hit: 'hit' },
  // shieldbearer: the knight in blackened, blood-rusted plate — slow guard-walk, raises its blade guard while blocking (Bento Knight)
  shieldbearer: { glb: knightGlb, lod: knightLod, bakeH: 1, yaw: 0, idle: 'idle', height: 2.5, girth: 1.12, veins: 0.8, rim: [0.4, 0.42, 0.48, 0.15], pat: 5, veinC: [0.2, 0.2, 0.24],
    variants: [[1, 1, 1], [0.85, 0.8, 0.8]],
    mats: { Body: { tint: [0.36, 0.33, 0.33] }, Helmet: { tint: [0.3, 0.27, 0.27] }, Gauntlet: { tint: [0.34, 0.31, 0.31] }, Longsword: { tint: [0.55, 0.5, 0.5] } },
    move: { idle: 'idle', run: ['run', 1.6], sprint: ['sprint', 4.2] }, atk: ['atkA', 'atkB', 'atkC'], impact: 0.45, die: ['dieA', 'dieB'], hit: 'hit', block: 'block' },
  // warden: the same plate rig blown up into a 4.6 m tarnished-gold executioner — planted guard, heavy overhead / rising cut / lunge
  warden: { glb: knightGlb, lod: knightLod, bakeH: 1, yaw: 0, idle: 'idle', height: 4.6, girth: 1.3, veins: 0.6, rim: [0.5, 0.45, 0.35, 0.15], pat: 6, veinC: [0.5, 0.32, 0.08],
    variants: [[1, 1, 1], [0.85, 0.8, 0.75]],
    mats: { Body: { tint: [0.42, 0.32, 0.18] }, Helmet: { tint: [0.38, 0.28, 0.15] }, Gauntlet: { tint: [0.3, 0.24, 0.15] }, Longsword: { tint: [0.5, 0.42, 0.32] } },
    move: { idle: 'w_idle', run: ['w_run', 3.3], sprint: ['w_run', 3.3] }, atk: ['w_atkA', 'w_atkB', 'w_atkC'], impact: 0.5, die: ['dieA', 'dieB'], hit: 'w_hit' },
  // acolyte: the witch as a gaunt black-robed blood-caster gliding over the floor; channels the beam with both hands (Bento Witch)
  acolyte: { glb: witchGlb, lod: witchLod, bakeH: 1, yaw: 0, idle: 'idle', height: 2.25, girth: 1, veins: 0.9, rim: [0.5, 0.05, 0.06, 0.18], outline: 0x9a0f1c, pat: 7, veinC: [0.85, 0.06, 0.04],
    variants: [[1, 1, 1], [0.8, 0.75, 0.8]],
    mats: { Body: { tint: [0.24, 0.2, 0.22] }, Helmet: { tint: [0.5, 0.42, 0.4] }, Gauntlet: { tint: [0.3, 0.25, 0.25] }, Staff: { tint: [0.35, 0.28, 0.26] },
      LipRim: { tint: [0.4, 0.1, 0.1] }, Mouth: { tint: [0.5, 0.1, 0.1] } },
    move: { idle: 'idle', run: ['run', 2.0], sprint: ['sprint', 4.0] }, atk: ['bi_ring', 'p_throw'], impacts: { bi_ring: 0.85, p_throw: 0.42 }, impact: 0.55, die: ['dieA', 'dieB', 'dieC'], hit: 'hit' },   // arm overhead, then thrust as the beam fires
  // priest: a hooded plague necromancer with a scythe-staff (own clip set; walk = FengMao legs + its own staff arm)
  priest: { glb: necroGlb, lod: necroLod, bakeH: 1, yaw: 0, idle: 'idle', height: 2.4, girth: 1.0, veins: 1.0, rim: [0.45, 0.08, 0.1, 0.18], pat: 10, veinC: [0.55, 0.02, 0.09],
    variants: [[1, 1, 1], [0.85, 0.82, 0.78]],
    mats: { phong1: { tint: [0.3, 0.26, 0.24], rough: 0.85, metal: 0 }, phong3: { tint: [0.75, 0.62, 0.42], rough: 0.4, metal: 0.6 } },
    hold: { from: 'roar', t: 0, clips: ['idle', 'cast'], bones: /^(scythe_\d|transform1|Necromancer_RightHand(Thumb|Index|Middle|Ring|Pinky)\d)$/ },   // those clips let the scythe hover behind the head
    move: { idle: 'idle', run: ['run', 2.0], sprint: ['run', 2.0] }, atk: ['atkA', 'cast'], impacts: { atkA: 0.86, cast: 0.45 }, impact: 0.5, die: ['die'], dieSkip: { die: 2.3 }, hit: 'hit' },
  // wraith: a drowned-bride ghost in ash-grey with a pale blood rim; stalks, then dives. Always floats → dies as mist (no death clip)
  wraith: { glb: ghostGlb, bakeH: 1, yaw: 0, idle: 'idle', height: 2.2, girth: 1, veins: 0.55, rim: [0.55, 0.55, 0.62, 0.3], pat: 8, veinC: [0.34, 0.35, 0.4],
    variants: [[1, 1, 1], [0.8, 0.8, 0.9]],
    mats: { Body: { tint: [0.34, 0.31, 0.36] }, Dress: { tint: [0.16, 0.14, 0.17] }, Hair: { tint: [0.1, 0.09, 0.1] } }, yOff: -0.45,
    move: { idle: 'idle', run: ['run', 3.0], sprint: ['run', 6.0] }, atk: ['atkB', 'atkC', 'cast'], impacts: { atkB: 0.27, atkC: 0.33, cast: 0.3 }, impact: 0.3, die: [], hit: 'hit', stride: false },
};
// seconds into each boss move at which its hazard lands (bossAI MOVES): the clip's impact frame is put there
// Bosses (bossAI masters, m.boss && !m.part). moves: boss move → clip (played once from the move's start). H = BOSS_CFG height × 1.25.
const KNIGHT = { glb: knightGlb, lod: knightLod, bakeH: 1, yaw: 0, idle: 'idle' }, WITCH = { glb: witchGlb, lod: witchLod, bakeH: 1, yaw: 0, idle: 'idle' };
export const SKINNED_BOSS = {
  // The Iron Penitent: a 10 m masked colossus in riveted iron with a cleaver (own clip set): overhead slam, screaming
  // chest-laser, leaping stomp
  penitent: { glb: zombieGlb, bakeH: 1, yaw: 0, idle: 'idle', height: 7, girth: 1.1, veins: 0.6, rim: [0.5, 0.08, 0.04, 0.2], variants: [[1, 1, 1]], pat: 6, veinC: [0.85, 0.06, 0.04],
    mats: { Mat_Armor: { tint: [0.55, 0.5, 0.48] }, Mat_Mask: { tint: [0.7, 0.62, 0.5] }, Mat_Weapon: { tint: [0.6, 0.55, 0.5] }, Mat_Body: { tint: [0.6, 0.5, 0.48] } },
    move: { idle: 'n_idle', run: ['walk', 3.9], sprint: ['walk', 3.9] },
    moves: { shockwave: ['n_1', 'n_2'], eyeLaser: { c: 'n_ri', h: [0.75, 1.3] }, stomp: 'n_2', chainWell: { c: 'n_stun', h: [0.9, 1.5], out: 'n_1' }, furnace: { c: 'n_ri', h: [0.75, 1.3] }, bloodWheel: { c: 'n_stun', h: [0.9, 1.5], out: 'n_2' }, lanceMarch: ['n_1', 'n_2'], turn: { c: 'n_stun', h: [0.8, 1.5], out: 'n_3', i: 1.0 } }, die: ['dieA', 'dieB'], dieSkip: { dieA: 2.7, dieB: 1.2 }, hit: 'dmg' },
  // The Unlit King: a pitch-black horned demon lord with a burning orb (own clip set): douse cast, blink claw, kick
  unlit: { glb: demonGlb, bakeH: 1, yaw: 0, idle: 'idle', height: 5.6, girth: 1, veins: 1.0, rim: [0.5, 0.05, 0.05, 0.2], variants: [[1, 1, 1]], pat: 8, veinC: [0.2, 0.2, 0.25],
    mats: { Demon: { tint: [0.13, 0.11, 0.12], rough: 0.55 }, Ball: { tint: [1.6, 0.45, 0.15], rough: 0.3, veins: 0 } },
    move: { idle: 'l_idle', run: ['l_walk', 5.1], sprint: ['l_walk', 5.1] },
    moves: { douse: 'l_cast', teleportStrike: ['l_c', 'l_a'], swipe: 'l_b', voidWell: { c: 'l_rec', h: [0.02, 0.6], out: 'l_mark' }, umbral: ['l_ult', 'l_c', 'l_b'], crescents: ['l_b', 'l_c', 'l_mark'], bloodCage: 'l_mark', turn: { c: 'l_rec', h: [0.02, 0.6], out: 'l_cast' } }, die: ['l_dieB'], hit: 'hit' },
  // The Bellwarden: bone-white plate streaked with blood (knight): shoulder-charge dash, riposte throw, full combo
  bellwarden: { ...KNIGHT, height: 5.0, girth: 1.12, veins: 1.0, rim: [0.55, 0.1, 0.08, 0.18], variants: [[1, 1, 1]], pat: 5, veinC: [0.55, 0.02, 0.09],
    mats: { Body: { tint: [0.78, 0.72, 0.66] }, Helmet: { tint: [0.7, 0.62, 0.55] }, Gauntlet: { tint: [0.55, 0.2, 0.18] }, Longsword: { tint: [0.6, 0.55, 0.5] } },
    move: { idle: 'k_idle', run: ['k_jog', 4.6], sprint: ['k_jog', 4.6] },
    moves: { glaiveDash: 'bw_charge', boomerang: 'k_throw', swipe: 'k_a', bellDrop: ['k_r', 'k_b', 'k_c'], crossCut: ['k_a', 'k_b', 'k_c'], crescents: ['k_c', 'k_d', 'k_a'], bloodCage: 'k_r', bloodWheel: { c: 'k_r', h: [0.95, 1.2], out: 'k_d' }, turn: { c: 'k_r', h: [0.95, 1.2], out: 'k_b' } }, gripClip: 'k_idle', die: ['dieB'], hit: 'w_hit' },
  // The Hollow Bishop: a towering levitating prelate in bone and gold (witch): summoning circle, overhead storm, push
  bishop: { ...WITCH, height: 5.4, girth: 1.1, veins: 0.9, rim: [0.8, 0.6, 0.25, 0.2], variants: [[1, 1, 1]], pat: 7, veinC: [0.9, 0.5, 0.15],
    mats: { Body: { tint: [0.82, 0.76, 0.62] }, Helmet: { tint: [0.9, 0.82, 0.62] }, Gauntlet: { tint: [0.6, 0.45, 0.2] }, Staff: { tint: [0.7, 0.55, 0.25] },
      LipRim: { tint: [0.4, 0.1, 0.1] }, Mouth: { tint: [0.4, 0.1, 0.1] } },
    move: { idle: 'b_idle', run: ['b_glide', 3.0], sprint: ['b_glide', 3.0] },
    moves: { lanceMarch: ['b_slam', 'b_thrust'], bloodCage: 'b_thrust', thorns: 'b_rift', holyBeams: 'b_rift', orbs: 'b_cast', requiem: { c: 'b_hole', h: [0.1, 2.1], out: 'b_rift' }, halo: ['b_thrust', 'b_slam'], turn: { c: 'b_hole', h: [0.1, 1.6], out: 'b_rift' } }, die: ['b_die'], hit: 'hit', gripClip: 'b_idle', stride: false },
  // Lady Verdigris: a poisoner in tarnished copper-green and black (witch): brewing idle, curse, sweeping fling, ritual
  verdigris: { ...WITCH, height: 4.8, girth: 1, veins: 1.0, rim: [0.3, 0.5, 0.4, 0.18], variants: [[1, 1, 1]], pat: 1, veinC: [0.15, 0.45, 0.25],
    mats: { Body: { tint: [0.2, 0.32, 0.27] }, Helmet: { tint: [0.4, 0.55, 0.45] }, Gauntlet: { tint: [0.15, 0.2, 0.18] }, Staff: { tint: [0.3, 0.42, 0.33] },
      LipRim: { tint: [0.2, 0.3, 0.25] }, Mouth: { tint: [0.3, 0.1, 0.1] } },
    move: { idle: 'v_idle', run: ['v_jog', 4.0], sprint: ['v_jog', 4.0] },
    moves: { flasks: ['v_flingA', 'v_flingB'], poisonPools: 'v_hex', orbs: 'v_flingB', gasLanes: 'v_heave', gravebloom: { c: 'v_brew', h: [0.5, 1.1] }, bloodCage: 'v_hex', thorns: 'v_heave', turn: { c: 'v_brew', h: [0.5, 1.1], out: 'v_heave' } }, die: ['dieC'], hit: 'hit' },
  // Carrion Matriarch: the vampiric blight queen spider: leap, egg-laying brood, abdomen sweep; burrows away when slain
  matriarch: { glb: queenGlb, bakeH: 1, yaw: 0, idle: 'idle', height: 4.2, girth: 1, veins: 1.0, rim: [0.6, 0.08, 0.05, 0.2], variants: [[1, 1, 1]], pat: 2, veinC: [0.55, 0.02, 0.09],
    mats: { Body: { tint: [0.75, 0.6, 0.6] }, Legs: { tint: [0.6, 0.5, 0.5] } },
    move: { idle: 'idle', run: ['run', 4.5], sprint: ['run', 4.5] }, moves: { leapSlam: 'leap', brood: 'brood', swipe: 'swipe', gravebloom: 'brood', cleave: ['swipe', 'spray'], thorns: 'brood', crescents: ['spray', 'swipe'], turn: 'brood' }, die: ['die'], hit: 'hit', stride: false },
  // The Choir: three levitating cantors in bone-white and dried-blood robes (witch rig, one per head; the master and
  // its two linked parts each draw one). Moves are sung in unison.
  choir: { ...WITCH, height: 4.6, girth: 1, veins: 0.7, rim: [0.9, 0.75, 0.5, 0.25], pat: 7, veinC: [0.6, 0.05, 0.08], yOff: -2.2,
    variants: [[1, 1, 1], [0.92, 0.86, 0.8], [0.84, 0.78, 0.76]],
    mats: { Body: { tint: [0.86, 0.8, 0.72] }, Helmet: { tint: [0.5, 0.08, 0.08] }, Gauntlet: { tint: [0.7, 0.55, 0.3] }, Staff: { tint: [0.75, 0.6, 0.3] },
      LipRim: { tint: [0.35, 0.05, 0.05] }, Mouth: { tint: [0.3, 0.02, 0.02] } }, stride: false,
    move: { idle: 'c_idle', run: ['c_idle', 3], sprint: ['c_idle', 3] },
    moves: { crossBeams: 'c_castA', harmony: { c: 'c_prep', h: [0.4, 1.7], out: 'c_sing' }, orbs: 'c_castB', canon: ['c_sing', 'c_castA'], requiem: { c: 'c_prep', h: [0.4, 1.7], out: 'c_sing' }, lanceMarch: ['c_sing', 'c_castA'], thorns: 'c_castB', turn: { c: 'c_prep', h: [0.4, 1.7], out: 'c_sing' } }, die: ['dieC'], hit: 'hit' },
  // Mother of Moths: the winged reaper rig gone dusty ash-ivory and brown, hovering high (Serath clips)
  moths: { glb: reaperGlb, bakeH: 1, yaw: 0, idle: 'idle', height: 5.0, girth: 1.05, veins: 0.6, rim: [0.75, 0.6, 0.4, 0.25], variants: [[1, 1, 1]], pat: 3, veinC: [0.55, 0.4, 0.2],
    mats: { Material: { tint: [0.92, 0.82, 0.66] } }, stride: false,
    move: { idle: 'hover', run: ['hover', 5], sprint: ['hover', 5] },
    moves: { mothSwarm: 'flap', darkPatches: 'cast', dive: 'dive', spiral: 'flap', canon: ['atkB', 'atkA'], bloodCage: 'atkC', lanceMarch: ['flap', 'atkB'], turn: { c: 'flap', h: [0.2, 1.7], out: 'atkB' } }, die: ['die'], hit: 'hit' },
  // The Iron Stalker: blackened clockwork scorpion, brass-lit joints. Six-leg tripod walk + sting / scythes / leap / roar
  // (all authored procedurally with IK in tools/blender/stalker_anim.py; stride measured there: 2.5 model-m/s at bakeH)
  stalker: { glb: stalkerGlb, bakeH: 1, yaw: Math.PI, idle: 'idle', height: 7, girth: 1, veins: 0.4, rim: [0.9, 0.5, 0.18, 0.3], variants: [[1, 1, 1]], pat: 6, veinC: [0.9, 0.45, 0.1],
    mats: { Body: { tint: [1.5, 1.38, 1.25] }, 'Tail Teeth and gear.002': { tint: [1.6, 1.45, 1.25] } }, stride: false,
    move: { idle: 'idle', run: ['walk', 5.5], sprint: ['walk', 5.5] }, moves: { tailSting: 'sting', swipe: 'claw', leapSlam: 'leap', glaiveDash: 'charge', shockwave: ['roar'], mortar: 'roar', cleave: ['claw', 'sting'], crescents: ['sting', 'claw'], bloodWheel: 'roar', turn: 'roar' },
    die: ['die'], hit: 'hit' },
  // Herald of the Last Bell: the winged scythe-reaper, hovering on beating wings (Serath clips retargeted onto its rig)
  herald: { glb: reaperGlb, bakeH: 1, yaw: 0, idle: 'idle', height: 6.5, girth: 1, veins: 0.9, rim: [0.7, 0.12, 0.08, 0.25], variants: [[1, 1, 1]], pat: 8, veinC: [0.85, 0.06, 0.04],
    mats: { Material: { tint: [0.55, 0.45, 0.45] } }, stride: false,
    move: { idle: 'hover', run: ['hover', 4], sprint: ['hover', 4] },
    moves: { holyBeams: 'cast', bloodCage: 'f_cast', thorns: 'f_mb', bloodWheel: { c: 'f_slow', h: [0.3, 0.8], out: 'f_ma' }, lanceMarch: ['f_slow', 'f_mb'], eyeLaser: { c: 'cast', h: [0.4, 0.8] }, shockwave: ['f_mb', 'f_c'], boomerang: 'f_ma', flasks: ['f_b', 'f_c'], leapSlam: 'dive', teleportStrike: ['f_c', 'f_ma'], stomp: 'land', mothSwarm: 'flap', requiem: { c: 'cast', h: [0.4, 0.8], out: 'f_ult2' }, bellDrop: ['f_slow', 'f_a', 'f_ma'], canon: ['f_a', 'f_d'], voidWell: { c: 'f_slow', h: [0.3, 0.8], out: 'f_mb' }, cleave: ['f_a', 'f_b', 'f_d'], turn: { c: 'cast', h: [0.4, 0.8], out: 'f_ult2' } }, 
    die: ['die'], hit: 'hit' },
  ...NEW_SKINS,
};
for (const id in SKINNED_BOSS) { SKINNED_BOSS[id].boss = true; SKINNED_BOSS[id].outline = 0xff1626; }   // the line shows in the second phase only
const CORPSE_HOLD = 0.6, CORPSE_SINK = 0.9, FADE = 0.16, BURST_T = 0.42, G = 22;
const BLOOD = 0x8a0710, BLOOD_HI = 0xd01822;

const VERT_HEAD = `
uniform sampler2D uBones; uniform float uNow; attribute vec3 restPos; attribute vec3 anat; varying vec3 vAn;
attribute vec4 skinIndex; attribute vec4 skinWeight;
attribute vec4 iA; attribute vec4 iB; attribute vec4 iC; attribute vec4 iRim;
varying vec4 vFx; varying vec4 vRimC; varying vec3 vObj; varying float vH;
mat4 bAt(float row, int b) { int x = b * 4, y = int(row);
  return mat4(texelFetch(uBones, ivec2(x, y), 0), texelFetch(uBones, ivec2(x + 1, y), 0), texelFetch(uBones, ivec2(x + 2, y), 0), texelFetch(uBones, ivec2(x + 3, y), 0)); }
mat4 mixM(mat4 a, mat4 b, float t) { return mat4(mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t), mix(a[3], b[3], t)); }
mat4 boneM(int b) {
  mat4 a = mixM(bAt(iA.x, b), bAt(iA.y, b), iA.z);
  if (iA.w > 0.002) a = mixM(a, mixM(bAt(iB.x, b), bAt(iB.y, b), iB.z), iA.w);
  return a;
}
mat4 skinM() {
  return skinWeight.x * boneM(int(skinIndex.x)) + skinWeight.y * boneM(int(skinIndex.y))
       + skinWeight.z * boneM(int(skinIndex.z)) + skinWeight.w * boneM(int(skinIndex.w));
}
`;
// A thin line around the silhouette, the same width on screen at any distance (cfg.outline): back faces of the body pushed out in screen space.
const outlineMat = (baked, color) => new THREE.ShaderMaterial({
  side: THREE.BackSide, uniforms: { uBones: { value: baked.tex }, uNow: { value: 0 }, uC: { value: new THREE.Color(color) } },
  vertexShader: VERT_HEAD + `
void main() {
  mat4 SK = skinM(); vec4 p = projectionMatrix * modelViewMatrix * instanceMatrix * vec4((SK * vec4(position, 1.0)).xyz, 1.0);
  vec2 n = (projectionMatrix * modelViewMatrix * instanceMatrix * vec4(normalize(mat3(SK) * normal), 0.0)).xy, k = vec2(projectionMatrix[0][0] / projectionMatrix[1][1], 1.0);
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
/** Bake every clip of a parsed glTF into one RGBA float texture. Returns { tex, clips: {name: {row, n, dur}}, bones, norm }. */
function bake(gltf, cfg) {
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
  const footB = sk.bones.filter((b) => /foot|ankle/i.test(b.name) && !/toe|ball|end|twist|ik|index|finger|thumb|pinky|middle|ring/i.test(b.name));
  const LOOP = /idle|walk|run|sprint|jog|hover|shuffle/i;
  const clips = {}; let rows = 0;
  // only what is played: rigs carry spare clips, and every baked frame costs texture memory. A bake may be shared by all the
  // types on the same rig, so the list is theirs together
  const used = new Set();
  for (const c of [...Object.values(SKINNED), ...Object.values(SKINNED_BOSS), cfg]) if (c.glb === cfg.glb) {
    for (const n of [c.idle, c.gripClip, c.block, c.hit, c.hold?.from, ...(c.die ?? []), ...(c.atk ?? []), ...Object.values(c.move).flat(), ...Object.values(c.moves ?? {}).flatMap((x) => (typeof x === 'object' && !Array.isArray(x) ? [x.c, x.out] : x))]) used.add(n);
  }
  const anims = globalThis.__allClips ? gltf.animations : gltf.animations.filter((a) => used.has(a.name));
  for (const a of anims) { const n = Math.max(2, Math.ceil(a.duration * FPS) + 1); clips[a.name] = { row: rows, n, dur: a.duration, stride: 0 }; rows += n; }
  const W = nb * 4, data = new Float32Array(W * rows * 4);
  const pre = new THREE.Matrix4().multiplyMatrices(norm, mesh.matrixWorld).multiply(mesh.bindMatrixInverse);
  const m = new THREE.Matrix4(), wp = new THREE.Vector3();
  // cfg.hold = { from, t, clips, bones }: in those clips keep the weapon bones + fingers in the hand pose of clip `from`
  let held = null;
  if (cfg.hold) {
    const act = mixer.clipAction(gltf.animations.find((a) => a.name === cfg.hold.from)); act.play(); mixer.setTime(cfg.hold.t);
    const keep = []; root.traverse((o) => { if (cfg.hold.bones.test(o.name)) keep.push([o, o.position.clone(), o.quaternion.clone()]); });
    act.stop();
    held = { clips: cfg.hold.clips, apply() { for (const [o, p, q] of keep) { o.position.copy(p); o.quaternion.copy(q); } } };
  }
  for (const a of anims) {
    const c = clips[a.name], act = mixer.clipAction(a); act.play();
    const rp = [], pp = [], fp = [], bpos = [];
    for (let f = 0; f < c.n; f++) {
      // never sample exactly at `duration`: a repeating action wraps that to t=0, so the last row of a death clip
      // was the standing first pose and corpses popped back up for their hold + dissolve
      mixer.setTime(Math.min(a.duration - 1e-4, f / FPS)); if (held?.clips.includes(a.name)) held.apply(); root.updateMatrixWorld(true); sk.update();
      rp.push(rootB.getWorldPosition(wp).applyMatrix4(norm).clone());
      if (pelvB) pp.push(pelvB.getWorldPosition(wp).applyMatrix4(norm).clone());
      fp.push(footB.map((b) => b.getWorldPosition(wp).applyMatrix4(norm).clone()));
      const bp = new Float32Array(nb * 3); for (let b = 0; b < nb; b++) { sk.bones[b].getWorldPosition(wp).applyMatrix4(norm); bp[b * 3] = wp.x; bp[b * 3 + 1] = wp.y; bp[b * 3 + 2] = wp.z; } bpos.push(bp);
      for (let b = 0; b < nb; b++) {
        m.fromArray(sk.boneMatrices, b * 16); tmpM.multiplyMatrices(pre, m).multiply(mesh.bindMatrix);
        data.set(tmpM.elements, ((c.row + f) * W + b * 4) * 4);
      }
    }
    act.stop();
    // impact frame: where the fastest ~10% of the bones peak (a blade / claw / fist at contact, a body at landing),
    // searched over the middle of the clip — boss moves align this frame with the moment their hazard detonates
    if (c.n > 4) {
      let best = -1, bf = Math.round(c.n * 0.45); const sp = new Float32Array(nb), top = Math.max(1, Math.round(nb * 0.1));
      for (let f = Math.floor(c.n * 0.12); f < Math.ceil(c.n * 0.88) - 1; f++) {
        const A = bpos[f], B2 = bpos[f + 1];
        for (let b = 0; b < nb; b++) sp[b] = Math.hypot(B2[b * 3] - A[b * 3], B2[b * 3 + 1] - A[b * 3 + 1], B2[b * 3 + 2] - A[b * 3 + 2]);
        const v = Array.from(sp).sort((x, y) => y - x).slice(0, top).reduce((x, y) => x + y, 0);
        if (v > best) { best = v; bf = f + 1; }
      }
      c.imp = bf / FPS;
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
      if (sx[f] === 0 && sz[f] === 0) continue;
      for (let b = 0; b < nb; b++) { const o = ((c.row + f) * W + b * 4) * 4; data[o + 12] += sx[f]; data[o + 14] += sz[f]; }
    }
    // stride: how fast the planted foot slides backwards in the in-place clip = the ground speed the clip was authored
    // for (bakeH units / s). The game scales playback to the mob's real speed with it → no moonwalking / ice-skating.
    // Signed along the facing (+Z): a planted foot moves at exactly -v; each sample is weighted by how close that foot is
    // to its lowest point, so swing frames and sideways shuffles don't count.
    if (footB.length >= 2 && last > 2) {
      let sw = 0, sv = 0;
      for (let j = 0; j < footB.length; j++) {
        let minY = Infinity; for (const fs of fp) minY = Math.min(minY, fs[j].y);
        for (let f = 0; f < last; f++) {
          const a0 = fp[f][j], a1 = fp[f + 1][j], h = ((a0.y + a1.y) / 2 - minY) / (0.025 * cfg.bakeH), w = Math.exp(-h * h);
          sw += w; sv += w * -((a1.z + sz[f + 1]) - (a0.z + sz[f])) * FPS;
        }
      }
      if (sw > 1) c.stride = Math.max(0, sv / sw);
    }
  }
  const tex = new THREE.DataTexture(data, W, rows, THREE.RGBAFormat, THREE.FloatType);
  tex.minFilter = tex.magFilter = THREE.NearestFilter; tex.needsUpdate = true;
  // one geometry for all primitives (multi-material glTF → groups), only the attributes the shader reads
  addRestPos(subs, norm);
  const geo = mergeSubs(subs);
  const geo0 = geo;
  const mats = subs.map((o) => o.material);
  // raw vertex space → baked rest space: with glTF skins the bind pose already lives in world space (joint * inverse bind = 1),
  // so the mesh node's own transform (0.01 scale / axis swap in several packs) must not be applied again
  const restM = new THREE.Matrix4().multiplyMatrices(norm, mesh.bindMatrix);
  // feet in mesh-local bind space (for the in-world foot-slip check, tools/shot-skinned.mjs)
  const feet = footB.map((b) => {   // the vertex bound hardest to that foot bone, in the space the bone texture skins from
    const j = sk.bones.indexOf(b), si = geo0.attributes.skinIndex, swt = geo0.attributes.skinWeight, ps = geo0.attributes.position;
    let best = -1, bw = 0;
    for (let i = 0; i < si.count; i++) for (let c = 0; c < 4; c++) if (si.getComponent(i, c) === j && swt.getComponent(i, c) > bw) { bw = swt.getComponent(i, c); best = i; }
    return { j, p: best < 0 ? new THREE.Vector3() : new THREE.Vector3().fromBufferAttribute(ps, best) };
  });
  const grips = bakeGrips(gltf, cfg, mixer, root, sk, mesh, norm, pre, restM);
  return { tex, clips, mesh, geo, mats, bones: nb, restM, norm, sk, bindInv: mesh.bindMatrixInverse.clone(), feet, W, grips };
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

const TEX = new Map();
function loadTex(u, srgb) {
  if (TEX.has(u)) return TEX.get(u);
  const t = new THREE.TextureLoader().load(assetUrl(u)); t.flipY = false; t.anisotropy = Math.min(4, GFX.aniso ?? 4);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; TEX.set(u, t); return t;
}

export function makeSkinnedMobs(scene, fx = null) {
  const types = {};            // type → { cfg, baked, sets: [{ im, at, n }] (per skin) }
  const uNow = { value: 0 };
  const CAP = MAX_MOBS + 160;
  const loader = gltfLoader();
  const st = new Array(MAX_MOBS).fill(null).map(() => ({ clip: '', t: 0, pclip: '', pt: 0, fade: 0, atk: 0, dead: false, last: '', tail: 0 }));
  const corpses = [];

  function patch(mat, cfg, type, baked, tint, veins, key) {
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uBones = { value: baked.tex }; sh.uniforms.uNow = uNow;
      sh.uniforms.uCloth = { value: mat.name.startsWith('D_robe') ? 1 : 0 };   // sewn-on robes: soft edge light, dark lining
      sh.uniforms.uTint = { value: new THREE.Vector3(...tint) }; sh.uniforms.uVeins = { value: veins };
      let gore = cfg.boss ? GORE[type.slice(5)] : null; if (gore && !(GFX.surface ?? 1)) { gore = gore.slice(); gore[2] = 0; }   // plain graphics: no wounds, they are the costly part
      sh.uniforms.uGore = { value: new THREE.Vector4(...(gore ?? [0, 0, 0, 0]).slice(0, 4)) };
      sh.uniforms.uBoss = { value: cfg.boss ? Math.min(cfg.edge ?? 1, 0.5 + (gore?.[4] ?? 1) / 2) : 0 };   // edge 0.5…1: how much light the outline of the body gets
      sh.uniforms.uPat = { value: cfg.pat ?? 0 }; sh.uniforms.uVeinC = { value: new THREE.Vector3(...(cfg.veinC ?? [0.75, 0.04, 0.03])) };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + VERT_HEAD)
        .replace('#include <beginnormal_vertex>', 'mat4 SK = skinM();\nvec3 objectNormal = normalize(mat3(SK) * vec3(normal));\n#ifdef USE_TANGENT\nvec3 objectTangent = vec3(tangent.xyz);\n#endif')
        .replace('#include <begin_vertex>', 'vec3 transformed = (SK * vec4(position, 1.0)).xyz;\nvFx = iB.w > 0.0 ? vec4(iC.x, iC.y, iB.w, 0.0) : vec4(iC.x, iC.y, 0.0, 0.0); vRimC = iRim; vObj = restPos; vAn = anat; vH = iC.z;');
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
  outgoingLight += vRimC.rgb * rim * vRimC.a + vec3(1.0, 0.82, 0.7) * vFx.x * 0.2 + vec3(0.9, 0.12, 0.04) * burn * 1.6;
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
      if (cfg.outline) { const o = outlineMat(baked, cfg.outline); line = new THREE.InstancedMesh(g, Array.isArray(mat) ? mat.map((m) => m && o) : o, CAP); line.instanceMatrix = im.instanceMatrix; line.frustumCulled = false; line.count = 0; line.visible = false; scene.add(line); }
      return { im, at, n: 0, line };
    };
    // far LOD shares the bone texture; its materials are the main ones, matched by glTF material name
    // per-type rigid props on single bones (mobDetails.js): extra draw groups + materials after the model's own
    const D = buildDetails(type, baked, cfg.bakeH), nBase = cfg.skins ? 1 : baked.mats.length;
    const geoT = D ? appendDetails(baked.geo, D, nBase) : baked.geo;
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
        const lm = Array.isArray(mat) ? L.names.map((n) => { const i = baked.mats.findIndex((m) => m.name === n); return i >= 0 ? mat[i] : null; }) : mat;
        set.lod = inst(L.geo, lm);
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

  const BAKES = new Map();   // glb → Promise<baked>, one parse + bake per shared rig
  const bakeOf = (cfg) => {
    if (!BAKES.has(cfg.glb)) BAKES.set(cfg.glb, assetBuffer(cfg.glb).then((buf) => new Promise((res, rej) => loader.parse(buf, '', (g) => res(bake(g, cfg)), rej))));
    return BAKES.get(cfg.glb);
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
  // Phones cannot hold every boss at once: there only the ones the Bell is about to call are loaded, and let go when they are dead (want()).
  const lazy = (GFX.texMax ?? 4096) < 2048, asked = new Map(), shared = new Set(Object.values(SKINNED).map((c) => c.glb));
  function load(type, cfg) {
    const job = {}; asked.set(type, job);
    Promise.all([bakeOf(cfg), lodOf(cfg)]).then(([baked, lod]) => {
      if (asked.get(type) !== job) return;   // no longer wanted
      try { if (lod) { if (!lod.normed) { lod.geo.attributes.restPos.applyMatrix4(baked.norm); lod.normed = true; } lods[type] = lod; } buildType(type, cfg, baked); } catch (e) { console.warn('skinned mob', type, e); }
    }).catch((e) => { console.warn('skinned mob', type, e); BAKES.delete(cfg.glb); if (lazy && cfg.boss) asked.delete(type); });   // a bad connection: asked for again
  }
  function drop(type) {
    const T = types[type], cfg = SKINNED_BOSS[type.slice(5)]; asked.delete(type); delete types[type]; delete lods[type]; if (!T) return;
    for (const set of T.sets.flatMap((x) => (x.lod ? [x, x.lod] : [x]))) { for (const o of [set.im, set.line]) if (o) { scene.remove(o); o.dispose(); for (const m of [].concat(o.material)) m?.dispose(); } set.im.geometry.dispose(); }
    if (shared.has(cfg.glb) || Object.keys(types).some((k) => types[k].cfg.glb === cfg.glb)) return;   // the rig is worn by someone else too
    T.baked.tex.dispose(); for (const m of T.baked.mats) for (const k in m) if (m[k]?.isTexture) { m[k].dispose(); m[k].image?.close?.(); } BAKES.delete(cfg.glb); if (cfg.lod) LODS.delete(cfg.lod);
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
  function emit(T, skin, x, y, z, yaw, sc, A, B, C, rim) {
    let set = T.sets[skin % T.sets.length];
    if (set.lod && (x - camX) ** 2 + (z - camZ) ** 2 > lodD2 * sc * sc) set = set.lod;
    if (set.n >= CAP) return;
    const i = set.n++, at = set.at, k = sc * T.cfg.height / T.cfg.bakeH, gk = k * (T.cfg.girth ?? 1);
    if (emitS) { emitS.em = [x, y, z, yaw, k, gk]; emitS.ra = [A[0], A[1], A[2], A[3]]; emitS = null; }
    q.setFromEuler(eu.set(0, yaw, 0, 'YXZ')); m4.compose(p.set(x, y, z), q, s.set(gk, k, gk)); set.im.setMatrixAt(i, m4);
    at.iA.setXYZW(i, A[0], A[1], A[2], A[3]); at.iB.setXYZW(i, B[0], B[1], B[2], B[3]); at.iC.setXYZW(i, C[0], C[1], C[2], C[3]);
    at.iRim.setXYZW(i, rim[0], rim[1], rim[2], rim[3]);
  }
  const A4 = [0, 0, 0, 0], B4 = [0, 0, 0, 0], C4 = [0, 0, 0, 0], R4 = [0, 0, 0, 0];

  // ground speed (m/s) a locomotion clip was authored for at this instance's size: measured stride × world scale
  // (girth widens x/z too); the config number is only a fallback for rigs without usable feet (floaters, spiders)
  function native(T, clip, cfgSpd, sc) {
    const c = T.baked.clips[clip], k = sc * T.cfg.height / T.cfg.bakeH * (T.cfg.girth ?? 1);
    return T.cfg.stride !== false && c?.stride > 0.02 ? c.stride * k : cfgSpd * sc;
  }
  const clampR = (r, cfg) => Math.min(2.0, Math.max(cfg?.minRate ?? 0.5, r));
  function setClip(S, name) { if (S.clip === name) return; S.pclip = S.clip; S.pt = S.t; S.clip = name; S.t = 0; S.fade = S.pclip ? 1 : 0; }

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
    // world positions of a live mob's feet this frame (debug: measure foot slip), or null while cross-fading
    debugFeet(m) {
      const S = st[m.i], T = m.boss && !m.part ? types['boss_' + m.bossId] : types[m.type];
      if (!T || !S.em || !S.ra || S.ra[3] > 0) return null;
      const d = T.baked.tex.image.data, W = T.baked.W, [x, y, z, yaw, k, gk] = S.em, [r0, r1, fr] = S.ra;
      const M0 = new THREE.Matrix4(), M1 = new THREE.Matrix4(), v = new THREE.Vector3(), cy = Math.cos(yaw), sy = Math.sin(yaw);
      return T.baked.feet.map(({ j, p }) => {
        M0.fromArray(d, (r0 * W + j * 4) * 4); M1.fromArray(d, (r1 * W + j * 4) * 4);
        const a = v.copy(p).applyMatrix4(M0).clone(), b = v.copy(p).applyMatrix4(M1);
        a.lerp(b, fr); a.x *= gk; a.y *= k; a.z *= gk;
        return [x + a.x * cy + a.z * sy, y + a.y, z - a.x * sy + a.z * cy];
      });
    },
    update(dt, mobs, world = null, cam = null) {
      if (cam) { camX = cam.x; camZ = cam.z; }
      const det = GFX.mobDetail ?? 1; lodD2 = det >= 2 ? 34 * 34 : det >= 1 ? 22 * 22 : 13 * 13;
      time += dt; uNow.value = time;
      for (const k in types) for (const set of types[k].sets) { set.n = 0; if (set.lod) set.lod.n = 0; }
      const xfade = (GFX.mobDetail ?? 1) > 0;
      for (const m of mobs.list) {
        if (!m.active) continue;
        const isBoss = m.boss && (!m.part || m.bossId === 'choir'), T = isBoss ? types['boss_' + m.bossId] : m.custom ? null : types[m.type]; if (!T) continue;
        const B = isBoss ? this.bosses.find((x) => x.m === m || x.parts.includes(m)) ?? null : null;
        const { cfg, baked } = T, S = st[m.i], an = ANIM[m.type] ?? ANIM.ghoul, seed = (m.i * 0.6180339) % 1;
        if (m.state === 'dead') {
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
            corpses.push({ type: isBoss ? 'boss_' + m.bossId : m.type, skin: m.variant ?? 0, x: m.x, y: m.y, z: m.z, yaw: m.yaw, sc: isBoss ? 1 : m.scale, t: 0, clip: cfg.die[Math.floor(Math.random() * cfg.die.length)] ?? cfg.move.idle, from: S.clip, ft: S.t,
              rim: (m.elite || m.thief) ? (m.eliteColor ?? 0xffffff) : null, burst: air, vx: m.vx ?? 0, vy: m.vy ?? 0, vz: m.vz ?? 0, gy });
            if (corpses.length > 160) corpses.shift();
          }
          continue;
        }
        if (S.dead) { S.dead = false; S.clip = ''; S.pclip = ''; S.last = ''; S.tail = 0; S.px = S.pz = null; S.spd = 0; }
        if (m.hidden) continue;
        // speed from real displacement too: bosses are moved by position, not velocity
        const mdx = S.px == null ? 0 : m.x - S.px, mdz = S.pz == null ? 0 : m.z - S.pz; S.px = m.x; S.pz = m.z;
        const dsp = dt > 1e-4 && Math.hypot(mdx, mdz) < 3 ? Math.hypot(mdx, mdz) / dt : 0;
        S.spd = (S.spd ?? 0) + (dsp - (S.spd ?? 0)) * Math.min(1, dt * 10);
        const spd = Math.max(Math.hypot(m.vx ?? 0, m.vz ?? 0), S.spd);
        let rate = 1, loop = true, spawnK = 0, y = m.y + (cfg.yOff ?? 0);
        let bossK = 1;
        if (isBoss && B) {
          if (B.intro > 0) bossK = 1 - (B.intro / 1.6) * 0.6;
          const mv = B.turn > 0 && cfg.moves.turn ? 'turn' : B.move, mt = mv === 'turn' ? 2.6 - B.turn : B.mt;
          if (mv && cfg.moves[mv]) {
            const P = bossPose(cfg.moves[mv], mv, mt, B.phase === 2, baked.clips, cfg.impacts), fresh = S.bmove !== mv || S.bmt > mt;
            if (P.done) setClip(S, cfg.move.idle);   // the swing is over, the effect still lasts: stand ready, don't freeze in the last frame
            else { if (fresh || S.bk !== P.k) S.clip === P.clip ? (S.pclip = S.clip, S.pt = S.t, S.fade = 1) : 0; setClip(S, P.clip); S.t = P.t; rate = 0; loop = false; }
            S.bmove = mv; S.bmt = mt; S.bk = P.k;
          } else {
            S.bmove = null;
            const nr = native(T, cfg.move.run[0], cfg.move.run[1], bossK);
            if (spd / Math.max(0.1, nr) < 0.15) setClip(S, cfg.move.idle); else { setClip(S, cfg.move.run[0]); rate = clampR(spd / nr, cfg); }
          }
        } else if (m.state === 'windup' || m.state === 'recover' || S.tail > 0) {
          // swing at the clip's own speed: windup starts late enough that the impact frame lands on the sim's hit,
          // then the follow-through plays out (up to ~1.1 s, faster if longer) even after the sim is moving again
          if (m.state === 'windup' && S.last !== 'windup') { S.atk = (S.atk + 1 + Math.floor(Math.random() * (cfg.atk.length - 1))) % cfg.atk.length; S.tail = 0; }
          setClip(S, cfg.atk[S.atk % cfg.atk.length]);
          const c = baked.clips[S.clip], imp = c.dur * (cfg.impacts?.[S.clip] ?? cfg.impact), wu = Math.max(0.05, an.windup);
          const slow = Math.min(1, imp / wu);   // short clips stretch to fill the windup
          if (m.state === 'windup') { S.t = Math.max(0, imp - wu * slow) + m.t * slow; S.tail = 0; rate = 0; }
          else {
            const rest = c.dur - imp, k = Math.max(1, rest / 1.1);
            if (m.state === 'recover') { S.t = imp + m.t * k; S.tail = 1; }
            else { S.t += dt * k; if (S.t >= c.dur - 0.02 || (spd > 1.5 && S.t > imp + 0.55 * rest)) S.tail = 0; }
            rate = 0;
          }
          loop = false;
          if (S.tail === 0 && m.state === 'move') setClip(S, spd / Math.max(0.1, an.speed) < 0.12 ? cfg.move.idle : cfg.move.run[0]);
        } else {
          const ws = spd / Math.max(0.1, an.speed);
          if (m.state === 'spawn') { setClip(S, cfg.move.idle); spawnK = Math.min(1, Math.max(0, m.spawnT / 0.6)); y -= 0.25 * spawnK; }
          else if (cfg.block && (m.blockT ?? 0) > 0.05) setClip(S, cfg.block);
          else if (ws < 0.12) setClip(S, cfg.move.idle);
          else {
            const sc = m.scale ?? 1, nr = native(T, cfg.move.run[0], cfg.move.run[1], sc);
            const ns = cfg.move.sprint[0] === cfg.move.run[0] ? Infinity : native(T, cfg.move.sprint[0], cfg.move.sprint[1], sc);
            // hysteresis so a mob hovering around the threshold doesn't flicker between gaits
            const toSprint = S.clip === cfg.move.sprint[0] ? (nr + ns) / 2 * 0.85 : (nr + ns) / 2;
            if (spd > toSprint) { setClip(S, cfg.move.sprint[0]); rate = clampR(spd / ns, cfg); }
            else { setClip(S, cfg.move.run[0]); rate = clampR(spd / nr, cfg); }
          }
        }
        let swK = 1;
        if (cfg.swell && m.state === 'windup') { const k = Math.min(1, m.t / Math.max(0.1, an.windup)); swK = 1 + cfg.swell * k * k * (0.85 + 0.15 * Math.sin(time * 30)); }
        S.last = m.state;
        S.t += dt * rate; S.pt += dt; S.fade = xfade ? Math.max(0, S.fade - dt / FADE) : 0;
        rowsOf(baked, S.clip, S.t, loop, RA, 0);
        A4[0] = RA[0]; A4[1] = RA[1]; A4[2] = RA[2]; A4[3] = S.fade > 0 ? S.fade : 0;
        if (S.fade > 0) { rowsOf(baked, S.pclip, S.pt, true, RB, 0); B4[0] = RB[0]; B4[1] = RB[1]; B4[2] = RB[2]; } else { B4[0] = B4[1] = A4[0]; B4[2] = 0; }
        B4[3] = 0;
        C4[0] = Math.min(1, m.hitFlash ?? 0); C4[1] = spawnK; C4[2] = cfg.bakeH * 1.05; C4[3] = seed;
        if (m.elite || m.thief) { rimC.set(m.eliteColor ?? 0xffffff); R4[0] = rimC.r; R4[1] = rimC.g; R4[2] = rimC.b; R4[3] = 1.4 + 0.4 * Math.sin(time * 6 + seed * 10); }
        else if (isBoss && B?.phase === 2) { R4[0] = 1; R4[1] = 0.12; R4[2] = 0.1; R4[3] = 0.32 + 0.14 * Math.sin(time * 5); }
        else if (cfg.rim) { R4[0] = cfg.rim[0]; R4[1] = cfg.rim[1]; R4[2] = cfg.rim[2]; R4[3] = cfg.rim[3]; }
        else { R4[0] = COOL.r; R4[1] = COOL.g; R4[2] = COOL.b; R4[3] = 0.5; }
        let ey = y, eyaw = m.yaw;
        emitS = S;
        emit(T, m.variant ?? 0, m.x, ey, m.z, eyaw, (isBoss ? 1 : m.scale) * swK * bossK, A4, B4, C4, R4);
      }
      // corpses: death clip (cross-faded from what it was doing) → hold → sink + ember dissolve
      for (let k = corpses.length - 1; k >= 0; k--) {
        const o = corpses[k], T = types[o.type]; o.t += dt; if (!T) { corpses.splice(k, 1); continue; }
        if (o.burst) {   // frozen in its last pose, keeps flying, shreds away in ~0.4 s
          if (o.t >= BURST_T) { corpses.splice(k, 1); continue; }
          o.vy -= G * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt;
          if (o.y < o.gy) { o.y = o.gy; o.vy = 0; o.vx *= 0.5; o.vz *= 0.5; }
          rowsOf(T.baked, o.from || T.cfg.move.idle, o.ft, true, RA, 0);
          A4[0] = RA[0]; A4[1] = RA[1]; A4[2] = RA[2]; A4[3] = 0; B4[0] = B4[1] = A4[0]; B4[2] = 0;
          B4[3] = Math.max(1e-4, 0.25 + 0.75 * o.t / BURST_T);
          C4[0] = Math.max(0, 1 - o.t * 8); C4[1] = 0; C4[2] = T.cfg.bakeH * 1.05; C4[3] = 0;
          R4[0] = COOL.r; R4[1] = COOL.g; R4[2] = COOL.b; R4[3] = 0.3;
          emit(T, o.skin, o.x, o.y, o.z, o.yaw, o.sc, A4, B4, C4, R4);
          continue;
        }
        // grounded death: settle onto the floor if it died a bit above it
        if (o.y > o.gy) { o.vy -= G * dt; o.y = Math.max(o.gy, o.y + o.vy * dt); }
        const c = T.baked.clips[o.clip], skip = T.cfg.dieSkip?.[o.clip] ?? 0, dur = c.dur - skip, end = dur + CORPSE_HOLD + CORPSE_SINK;
        if (o.t >= end) { corpses.splice(k, 1); continue; }
        rowsOf(T.baked, o.clip, o.t + skip, false, RA, 0);
        const fade = Math.max(0, 1 - o.t / FADE);
        A4[0] = RA[0]; A4[1] = RA[1]; A4[2] = RA[2]; A4[3] = fade;
        if (fade > 0 && o.from) { rowsOf(T.baked, o.from, o.ft, true, RB, 0); B4[0] = RB[0]; B4[1] = RB[1]; B4[2] = RB[2]; } else { B4[0] = B4[1] = A4[0]; B4[2] = 0; }
        const sinkK = Math.max(0, (o.t - dur - CORPSE_HOLD) / CORPSE_SINK);
        B4[3] = Math.max(1e-4, sinkK);   // dissolve
        C4[0] = Math.max(0, 1 - o.t * 6); C4[1] = 0; C4[2] = T.cfg.bakeH * 1.05; C4[3] = 0;
        if (o.rim != null) { rimC.set(o.rim); R4[0] = rimC.r; R4[1] = rimC.g; R4[2] = rimC.b; R4[3] = 1.2 * (1 - sinkK); } else { R4[0] = COOL.r; R4[1] = COOL.g; R4[2] = COOL.b; R4[3] = 0.4; }
        emit(T, o.skin, o.x, o.y - 0.35 * sinkK * o.sc, o.z, o.yaw, o.sc, A4, B4, C4, R4);
      }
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
