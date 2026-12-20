// Real skinned monsters (Blender-built GLB: decimated character + Paragon clips, see tools/blender/build_mob.py).
// Rendering cost stays flat for hundreds of mobs: every clip is BAKED once at load into a float texture of bone
// matrices (one row per frame, 4 texels per bone), and each type × skin draws as ONE InstancedMesh whose vertex
// shader skins from that texture. Per instance the CPU only writes: two clip rows + fraction (current clip and
// the one it is cross-fading from), the fade weight, and a few FX scalars (hit flash, spawn reveal, death dissolve).
// Sim → animation: move = idle/run/sprint by speed (playback rate follows speed), windup = attack clip up to its
// impact frame, recover = the rest of the swing, death = a death clip on a renderer-owned corpse, then sink + dissolve.
// Until a GLB is parsed, mobRender's procedural model keeps drawing that type (has(type) is false).
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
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
  ghoul: { ...MUTANT, height: 1.75, girth: 1, tint: [1, 1, 1], rim: null, veins: 0,
    move: { idle: 'idle', run: ['run', 3.6], sprint: ['sprint', 6.5] }, atk: ['atkA', 'atkB', 'atkC'], impact: 0.42, die: ['dieA', 'dieB'], hit: 'hit' },
  // juggernaut: hulking, charred near-black flesh with glowing blood veins; slow heavy two-handed slams (Grux)
  juggernaut: { ...MUTANT, height: 3.2, girth: 1.22, tint: [0.42, 0.34, 0.34], rim: [0.5, 0.04, 0.03, 0.4], veins: 1.0,
    move: { idle: 'j_idle', run: ['j_run', 3.0], sprint: ['j_sprint', 5.2] }, atk: ['j_atkA', 'j_atkB', 'j_atkC', 'j_atkD'], impact: 0.5, die: ['j_dieA', 'j_dieB'], hit: 'j_hit' },
  // bloater: a swollen grey-violet corpse laced with blood veins; waddles (Riktor), swells up during its windup, always bursts
  bloater: { ...MUTANT, height: 2.1, girth: 1.95, tint: [0.42, 0.34, 0.38], rim: [0.6, 0.08, 0.05, 0.3], veins: 1.3, swell: 0.32,
    move: { idle: 'b_idle', run: ['b_run', 2.6], sprint: ['b_run', 2.6] }, atk: ['b_idle'], impact: 0.9, die: [], hit: 'b_hit' },
  // champion: flayed-red brawler, fast boxing combos and an uppercut (Crunch)
  champion: { ...MUTANT, height: 2.3, girth: 1.08, tint: [0.5, 0.33, 0.31], rim: [0.5, 0.05, 0.03, 0.2], veins: 0.6,
    move: { idle: 'c_idle', run: ['c_run', 4.0], sprint: ['c_sprint', 7.0] }, atk: ['c_atkA', 'c_atkB', 'c_atkC', 'c_atkD'], impact: 0.45, die: ['c_die'], hit: 'c_hit' },
  // imp: the goblin re-skinned into a soot-black hell-imp with ember veins — skirmisher: frenzied stabs, slash, pounce (Bento Goblin)
  imp: { glb: goblinGlb, lod: goblinLod, bakeH: 1, yaw: 0, idle: 'idle', height: 0.95, girth: 1.05, veins: 0, rim: [0.55, 0.05, 0.03, 0.35],
    variants: [[1, 1, 1], [0.8, 0.72, 0.72]],
    mats: { Body: { tint: [0.3, 0.16, 0.15], veins: 0.9 }, Neck: { tint: [0.3, 0.16, 0.15], veins: 0.9 }, Helmet: { tint: [0.32, 0.28, 0.28] },
      Gauntlet: { tint: [0.34, 0.3, 0.3] }, Spear: { tint: [0.4, 0.36, 0.36] }, LipRim: { tint: [0.35, 0.12, 0.1] }, Mouth: { tint: [0.6, 0.15, 0.12] } },
    move: { idle: 'idle', run: ['run', 3.2], sprint: ['sprint', 5.5] }, atk: ['atkA', 'atkB', 'atkC'], impact: 0.4, die: ['dieA', 'dieB'], hit: 'hit' },
  // shieldbearer: the knight in blackened, blood-rusted plate — slow guard-walk, raises its blade guard while blocking (Bento Knight)
  shieldbearer: { glb: knightGlb, lod: knightLod, bakeH: 1, yaw: 0, idle: 'idle', height: 2.5, girth: 1.12, veins: 0, rim: [0.45, 0.04, 0.03, 0.3],
    variants: [[1, 1, 1], [0.85, 0.8, 0.8]],
    mats: { Body: { tint: [0.36, 0.33, 0.33] }, Helmet: { tint: [0.3, 0.27, 0.27] }, Gauntlet: { tint: [0.34, 0.31, 0.31] }, Longsword: { tint: [0.55, 0.5, 0.5] } },
    move: { idle: 'idle', run: ['run', 1.6], sprint: ['sprint', 4.2] }, atk: ['atkA', 'atkB', 'atkC'], impact: 0.45, die: ['dieA', 'dieB'], hit: 'hit', block: 'block' },
  // warden: the same plate rig blown up into a 4.6 m tarnished-gold executioner — planted guard, heavy overhead / rising cut / lunge
  warden: { glb: knightGlb, lod: knightLod, bakeH: 1, yaw: 0, idle: 'idle', height: 4.6, girth: 1.3, veins: 0, rim: [0.6, 0.3, 0.05, 0.35],
    variants: [[1, 1, 1], [0.85, 0.8, 0.75]],
    mats: { Body: { tint: [0.42, 0.32, 0.18] }, Helmet: { tint: [0.38, 0.28, 0.15] }, Gauntlet: { tint: [0.3, 0.24, 0.15] }, Longsword: { tint: [0.5, 0.42, 0.32] } },
    move: { idle: 'w_idle', run: ['w_run', 1.4], sprint: ['w_run', 1.4] }, atk: ['w_atkA', 'w_atkB', 'w_atkC'], impact: 0.5, die: ['dieA', 'dieB'], hit: 'w_hit' },
  // acolyte: the witch as a gaunt black-robed blood-caster gliding over the floor; channels the beam with both hands (Bento Witch)
  acolyte: { glb: witchGlb, lod: witchLod, bakeH: 1, yaw: 0, idle: 'idle', height: 2.25, girth: 1, veins: 0, rim: [0.6, 0.06, 0.08, 0.45],
    variants: [[1, 1, 1], [0.8, 0.75, 0.8]],
    mats: { Body: { tint: [0.24, 0.2, 0.22] }, Helmet: { tint: [0.5, 0.42, 0.4] }, Gauntlet: { tint: [0.3, 0.25, 0.25] }, Staff: { tint: [0.35, 0.28, 0.26] },
      LipRim: { tint: [0.4, 0.1, 0.1] }, Mouth: { tint: [0.5, 0.1, 0.1] } },
    move: { idle: 'idle', run: ['run', 2.0], sprint: ['sprint', 4.0] }, atk: ['beam'], impact: 0.55, die: ['dieA', 'dieB', 'dieC'], hit: 'hit' },
  // priest: same witch rig as a bone-pale plague priest with a staff — different clip set (staff walk, overhand flask throw)
  priest: { glb: witchGlb, lod: witchLod, bakeH: 1, yaw: 0, idle: 'idle', height: 2.3, girth: 1.08, veins: 0, rim: [0.5, 0.35, 0.08, 0.45],
    variants: [[1, 1, 1], [0.9, 0.85, 0.8]],
    mats: { Body: { tint: [0.3, 0.17, 0.15] }, Helmet: { tint: [0.42, 0.3, 0.26] }, Gauntlet: { tint: [0.28, 0.2, 0.17] }, Staff: { tint: [0.4, 0.32, 0.26] },
      LipRim: { tint: [0.4, 0.15, 0.1] }, Mouth: { tint: [0.4, 0.2, 0.1] } },
    move: { idle: 'p_idle', run: ['p_run', 1.5], sprint: ['p_run', 1.5] }, atk: ['p_throw', 'p_fling'], impact: 0.5, die: ['p_dieA', 'p_dieB'], hit: 'p_hit' },
  // wraith: a drowned-bride ghost in ash-grey with a pale blood rim; stalks, then dives. Always floats → dies as mist (no death clip)
  wraith: { glb: ghostGlb, bakeH: 1, yaw: 0, idle: 'idle', height: 2.2, girth: 1, veins: 0, rim: [0.7, 0.12, 0.12, 0.8],
    variants: [[1, 1, 1], [0.8, 0.8, 0.9]],
    mats: { Body: { tint: [0.34, 0.31, 0.36], veins: 0.5 }, Dress: { tint: [0.16, 0.14, 0.17] }, Hair: { tint: [0.1, 0.09, 0.1] } }, yOff: -0.45,
    move: { idle: 'idle', run: ['run', 3.0], sprint: ['run', 6.0] }, atk: ['atk'], impact: 0.5, die: [], hit: 'hover' },
};
// Bosses (bossAI masters, m.boss && !m.part). moves: boss move → clip (played once from the move's start). H = BOSS_CFG height × 1.25.
const KNIGHT = { glb: knightGlb, lod: knightLod, bakeH: 1, yaw: 0, idle: 'idle' }, WITCH = { glb: witchGlb, lod: witchLod, bakeH: 1, yaw: 0, idle: 'idle' };
export const SKINNED_BOSS = {
  // The Iron Penitent: a 10 m iron-skinned colossus (mutant + Greystone): overhead slam, chest-cast laser, jumping stomp
  penitent: { ...MUTANT, height: 10, girth: 1.35, tint: [0.3, 0.29, 0.3], rim: [0.5, 0.08, 0.04, 0.3], veins: 0.35,
    move: { idle: 'g_idle', run: ['g_run', 3.6], sprint: ['g_run', 3.6] }, moves: { shockwave: 'g_slam', eyeLaser: 'g_cast', stomp: 'g_stomp' }, die: ['g_die'], hit: 'g_hit' },
  // The Unlit King: a pitch-black, gaunt vampire lord (mutant + Countess): douse cast, blink strike, sweeping claw
  unlit: { ...MUTANT, height: 7.6, girth: 0.92, tint: [0.12, 0.1, 0.11], rim: [0.6, 0.05, 0.05, 0.35], veins: 0.5,
    move: { idle: 'u_idle', run: ['u_run', 4.2], sprint: ['u_run', 4.2] }, moves: { douse: 'u_cast', teleportStrike: 'u_strike', swipe: 'u_swipe' }, die: ['u_die'], hit: 'u_hit' },
  // The Bellwarden: bone-white plate streaked with blood (knight): shoulder-charge dash, riposte throw, full combo
  bellwarden: { ...KNIGHT, height: 6.8, girth: 1.12, veins: 0, rim: [0.6, 0.08, 0.06, 0.25], variants: [[1, 1, 1]],
    mats: { Body: { tint: [0.78, 0.72, 0.66] }, Helmet: { tint: [0.7, 0.62, 0.55] }, Gauntlet: { tint: [0.55, 0.2, 0.18] }, Longsword: { tint: [0.6, 0.55, 0.5] } },
    move: { idle: 'bw_idle', run: ['sprint', 4.6], sprint: ['sprint', 4.6] }, moves: { glaiveDash: 'bw_charge', boomerang: 'bw_riposte', swipe: 'bw_combo' }, die: ['dieB'], hit: 'w_hit' },
  // The Hollow Bishop: a towering levitating prelate in bone and gold (witch): summoning circle, overhead storm, push
  bishop: { ...WITCH, height: 7.2, girth: 1.1, veins: 0, rim: [0.85, 0.65, 0.25, 0.3], variants: [[1, 1, 1]],
    mats: { Body: { tint: [0.82, 0.76, 0.62] }, Helmet: { tint: [0.9, 0.82, 0.62] }, Gauntlet: { tint: [0.6, 0.45, 0.2] }, Staff: { tint: [0.7, 0.55, 0.25] },
      LipRim: { tint: [0.4, 0.1, 0.1] }, Mouth: { tint: [0.4, 0.1, 0.1] } },
    move: { idle: 'bi_idle', run: ['run', 2.0], sprint: ['run', 2.0] }, moves: { acolyteRing: 'bi_ring', holyBeams: 'bi_storm', orbs: 'bi_push' }, die: ['bi_die'], hit: 'hit' },
  // Lady Verdigris: a poisoner in tarnished copper-green and black (witch): brewing idle, curse, sweeping fling, ritual
  verdigris: { ...WITCH, height: 6.2, girth: 1, veins: 0, rim: [0.25, 0.55, 0.4, 0.25], variants: [[1, 1, 1]],
    mats: { Body: { tint: [0.2, 0.32, 0.27] }, Helmet: { tint: [0.4, 0.55, 0.45] }, Gauntlet: { tint: [0.15, 0.2, 0.18] }, Staff: { tint: [0.3, 0.42, 0.33] },
      LipRim: { tint: [0.2, 0.3, 0.25] }, Mouth: { tint: [0.3, 0.1, 0.1] } },
    move: { idle: 'v_idle', run: ['v_run', 1.6], sprint: ['v_run', 1.6] }, moves: { flasks: 'v_sweep', poisonPools: 'v_curse', orbs: 'v_ritual' }, die: ['dieC'], hit: 'v_hit' },
  // Carrion Matriarch: the vampiric blight queen spider: leap, egg-laying brood, abdomen sweep; burrows away when slain
  matriarch: { glb: queenGlb, bakeH: 1, yaw: 0, idle: 'idle', height: 4.2, girth: 1, veins: 0.3, rim: [0.7, 0.08, 0.05, 0.4], variants: [[1, 1, 1]],
    mats: { Body: { tint: [0.75, 0.6, 0.6] }, Legs: { tint: [0.6, 0.5, 0.5] } },
    move: { idle: 'idle', run: ['run', 4.5], sprint: ['run', 4.5] }, moves: { leapSlam: 'leap', brood: 'brood', swipe: 'swipe' }, die: ['die'], hit: 'hit' },
  // Herald of the Last Bell: the winged scythe-reaper, hovering; only an idle clip, so moves keep the idle and the body tilts/lunges
  herald: { glb: reaperGlb, bakeH: 1, yaw: 0, idle: 'idle', height: 9.0, girth: 1, veins: 0, rim: [0.8, 0.15, 0.1, 0.4], variants: [[1, 1, 1]],
    mats: { Material: { tint: [0.55, 0.45, 0.45] } },
    move: { idle: 'idle', run: ['idle', 1], sprint: ['idle', 1] }, moves: {}, die: [], hit: 'idle' },
};
for (const id in SKINNED_BOSS) SKINNED_BOSS[id].boss = true;
const CORPSE_HOLD = 0.6, CORPSE_SINK = 0.9, FADE = 0.16, BURST_T = 0.42, G = 22;
const BLOOD = 0x8a0710, BLOOD_HI = 0xd01822;

const VERT_HEAD = `
uniform sampler2D uBones; uniform float uNow;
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
const FRAG_HEAD = `
varying vec4 vFx; varying vec4 vRimC; varying vec3 vObj; varying float vH;
float h31(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vnoise(vec3 x) {
  vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h31(i), h31(i + vec3(1, 0, 0)), f.x), mix(h31(i + vec3(0, 1, 0)), h31(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(h31(i + vec3(0, 0, 1)), h31(i + vec3(1, 0, 1)), f.x), mix(h31(i + vec3(0, 1, 1)), h31(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
`;

const KEEP = ['position', 'normal', 'uv', 'skinIndex', 'skinWeight'];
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
  const clips = {}; let rows = 0;
  for (const a of gltf.animations) { const n = Math.max(2, Math.ceil(a.duration * FPS) + 1); clips[a.name] = { row: rows, n, dur: a.duration }; rows += n; }
  const W = nb * 4, data = new Float32Array(W * rows * 4);
  const pre = new THREE.Matrix4().multiplyMatrices(norm, mesh.matrixWorld).multiply(mesh.bindMatrixInverse);
  const m = new THREE.Matrix4();
  for (const a of gltf.animations) {
    const c = clips[a.name], act = mixer.clipAction(a); act.play();
    for (let f = 0; f < c.n; f++) {
      mixer.setTime(Math.min(a.duration, f / FPS)); root.updateMatrixWorld(true); sk.update();
      for (let b = 0; b < nb; b++) {
        m.fromArray(sk.boneMatrices, b * 16); tmpM.multiplyMatrices(pre, m).multiply(mesh.bindMatrix);
        data.set(tmpM.elements, ((c.row + f) * W + b * 4) * 4);
      }
    }
    act.stop();
  }
  const tex = new THREE.DataTexture(data, W, rows, THREE.RGBAFormat, THREE.FloatType);
  tex.minFilter = tex.magFilter = THREE.NearestFilter; tex.needsUpdate = true;
  // one geometry for all primitives (multi-material glTF → groups), only the attributes the shader reads
  const geo = mergeSubs(subs);
  const mats = subs.map((o) => o.material);
  return { tex, clips, mesh, geo, mats, bones: nb };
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
  const loader = new GLTFLoader();
  const st = new Array(MAX_MOBS).fill(null).map(() => ({ clip: '', t: 0, pclip: '', pt: 0, fade: 0, atk: 0, dead: false, last: '' }));
  const corpses = [];

  function patch(mat, cfg, type, baked, tint, veins, key) {
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uBones = { value: baked.tex }; sh.uniforms.uNow = uNow;
      sh.uniforms.uTint = { value: new THREE.Vector3(...tint) }; sh.uniforms.uVeins = { value: veins };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + VERT_HEAD)
        .replace('#include <beginnormal_vertex>', 'mat4 SK = skinM();\nvec3 objectNormal = normalize(mat3(SK) * vec3(normal));\n#ifdef USE_TANGENT\nvec3 objectTangent = vec3(tangent.xyz);\n#endif')
        .replace('#include <begin_vertex>', 'vec3 transformed = (SK * vec4(position, 1.0)).xyz;\nvFx = iB.w > 0.0 ? vec4(iC.x, iC.y, iB.w, 0.0) : vec4(iC.x, iC.y, 0.0, 0.0); vRimC = iRim; vObj = transformed; vH = iC.z;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uTint; uniform float uVeins; uniform float uNow;\n' + FRAG_HEAD)
        .replace('#include <map_fragment>', '#include <map_fragment>\n  diffuseColor.rgb *= uTint;')
        .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
  float nz = vnoise(vObj * 13.0), n2 = vnoise(vObj * 34.0 + 3.7), burn = 0.0;
  if (vFx.z > 0.0) { float d = (nz * 0.65 + n2 * 0.35) - (vFx.z * 1.2 - 0.15 + (vObj.y / vH - 0.5) * 0.25 * vFx.z); if (d < 0.0) discard; burn = 1.0 - smoothstep(0.0, 0.09, d); }
  if (vFx.y > 0.0) { float d = (1.0 - vFx.y) * vH * 1.15 + (nz - 0.5) * 0.3 - vObj.y; if (d < 0.0) discard; burn = max(burn, 1.0 - smoothstep(0.0, 0.14, d)); }`)
        .replace('#include <opaque_fragment>', `
  vec3 Vd = normalize(vViewPosition);
  float rim = pow(1.0 - abs(dot(normal, Vd)), 3.0);
  if (uVeins > 0.0) {   // pulsing blood veins: thin ridged noise lines
    float vn = abs(vnoise(vObj * 5.5 + vec3(0.0, uNow * 0.15, 0.0)) - 0.5) + abs(vnoise(vObj * 11.0 + 7.3) - 0.5) * 0.5;
    float vein = (1.0 - smoothstep(0.025, 0.08, vn)) * (0.55 + 0.45 * sin(uNow * 3.0 + vObj.y * 4.0));
    outgoingLight += vec3(0.75, 0.04, 0.02) * vein * uVeins;
  }
  outgoingLight += vRimC.rgb * rim * vRimC.a + vec3(1.0, 0.82, 0.7) * vFx.x * 0.2 + vec3(0.9, 0.12, 0.04) * burn * 1.6;
#include <opaque_fragment>`);
    };
    mat.customProgramCacheKey = () => 'skinned-mob-v1';   // one program per define set; tint/veins are per-material uniforms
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
      return { im, at, n: 0 };
    };
    // far LOD shares the bone texture; its materials are the main ones, matched by glTF material name
    const makeSet = (mat) => {
      const set = inst(baked.geo, mat);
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
        return makeSet(patch(mat, cfg, type, baked, cfg.tint, cfg.veins ?? 0, type + si));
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
      })));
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
      res({ geo: mergeSubs(subs), names: subs.map((o) => o.material.name) });
    }, rej))).catch((e) => { console.warn('skinned mob lod', e); return null; }));
    return LODS.get(cfg.lod);
  };
  const ALL = [...Object.entries(SKINNED), ...Object.entries(SKINNED_BOSS).map(([id, c]) => ['boss_' + id, c])];
  for (const [type, cfg] of ALL) {
    if (typeof document === 'undefined') break;
    Promise.all([bakeOf(cfg), lodOf(cfg)]).then(([baked, lod]) => { try { if (lod) lods[type] = lod; buildType(type, cfg, baked); } catch (e) { console.warn('skinned mob', type, e); } })
      .catch((e) => console.warn('skinned mob', type, e));
  }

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
  function emit(T, skin, x, y, z, yaw, sc, A, B, C, rim) {
    let set = T.sets[skin % T.sets.length];
    if (set.lod && (x - camX) ** 2 + (z - camZ) ** 2 > lodD2 * sc * sc) set = set.lod;
    if (set.n >= CAP) return;
    const i = set.n++, at = set.at, k = sc * T.cfg.height / T.cfg.bakeH, gk = k * (T.cfg.girth ?? 1);
    q.setFromEuler(eu.set(0, yaw, 0, 'YXZ')); m4.compose(p.set(x, y, z), q, s.set(gk, k, gk)); set.im.setMatrixAt(i, m4);
    at.iA.setXYZW(i, A[0], A[1], A[2], A[3]); at.iB.setXYZW(i, B[0], B[1], B[2], B[3]); at.iC.setXYZW(i, C[0], C[1], C[2], C[3]);
    at.iRim.setXYZW(i, rim[0], rim[1], rim[2], rim[3]);
  }
  const A4 = [0, 0, 0, 0], B4 = [0, 0, 0, 0], C4 = [0, 0, 0, 0], R4 = [0, 0, 0, 0];

  function setClip(S, name) { if (S.clip === name) return; S.pclip = S.clip; S.pt = S.t; S.clip = name; S.t = 0; S.fade = S.pclip ? 1 : 0; }

  return {
    boss: null,   // bossAI state of the live boss (main sets it each frame)
    hasBoss: (id) => !!types['boss_' + id],
    has: (type) => !!types[type], _corpses: corpses, _types: types,
    update(dt, mobs, world = null, cam = null) {
      if (cam) { camX = cam.x; camZ = cam.z; }
      const det = GFX.mobDetail ?? 1; lodD2 = det >= 2 ? 34 * 34 : det >= 1 ? 22 * 22 : 13 * 13;
      time += dt; uNow.value = time;
      for (const k in types) for (const set of types[k].sets) { set.n = 0; if (set.lod) set.lod.n = 0; }
      const xfade = (GFX.mobDetail ?? 1) > 0;
      for (const m of mobs.list) {
        if (!m.active) continue;
        const isBoss = m.boss && !m.part, T = isBoss ? types['boss_' + m.bossId] : m.custom ? null : types[m.type]; if (!T) continue;
        const B = isBoss ? this.boss : null;
        const { cfg, baked } = T, S = st[m.i], an = ANIM[m.type] ?? ANIM.ghoul, seed = (m.i * 0.6180339) % 1;
        if (m.state === 'dead') {
          if (!S.dead) {
            S.dead = true;
            // died in the air (launched / knocked up / leaping) → no death clip mid-flight: burst into blood mist
            const gy = world ? groundAt(world, m.x, m.z, m.radius ?? 0.5, m.y + 0.5) : 0;
            const air = m.y - gy > 0.35 || Math.abs(m.vy ?? 0) > 2.5 || !cfg.die.length;
            if (air && fx) {
              const h = cfg.height * m.scale, cy = m.y + h * 0.55;
              fx.sparks(m.x, cy, m.z, BLOOD_HI, 14, 6); fx.sparks(m.x, cy + h * 0.2, m.z, BLOOD, 10, 3.5);
              fx.puff(m.x, cy, m.z, h * 0.8, BLOOD);
            }
            corpses.push({ type: isBoss ? 'boss_' + m.bossId : m.type, skin: m.variant ?? 0, x: m.x, y: m.y, z: m.z, yaw: m.yaw, sc: isBoss ? 1 : m.scale, t: 0, clip: cfg.die[Math.floor(Math.random() * cfg.die.length)] ?? cfg.move.idle, from: S.clip, ft: S.t,
              rim: m.elite ? (m.eliteColor ?? 0xffffff) : null, burst: air, vx: m.vx ?? 0, vy: m.vy ?? 0, vz: m.vz ?? 0, gy });
            if (corpses.length > 160) corpses.shift();
          }
          continue;
        }
        if (S.dead) { S.dead = false; S.clip = ''; S.pclip = ''; S.last = ''; }
        if (m.hidden) continue;
        const spd = Math.hypot(m.vx, m.vz);
        let rate = 1, loop = true, spawnK = 0, y = m.y + (cfg.yOff ?? 0);
        let bossK = 1;
        if (isBoss && B) {
          if (B.intro > 0) bossK = 1 - (B.intro / 1.6) * 0.6;
          if (B.move && cfg.moves[B.move]) {
            if (S.bmove !== B.move || S.bmt > B.mt) setClip(S, cfg.moves[B.move]), S.t = 0;
            S.bmove = B.move; S.bmt = B.mt; loop = false;
          } else {
            S.bmove = null;
            const ws = spd / Math.max(0.1, cfg.move.run[1]);
            if (ws < 0.15) setClip(S, cfg.move.idle); else { setClip(S, cfg.move.run[0]); rate = Math.max(0.6, spd / cfg.move.run[1]); }
          }
        } else if (m.state === 'windup' || m.state === 'recover') {
          if (m.state === 'windup' && S.last !== 'windup') S.atk = (S.atk + 1 + Math.floor(Math.random() * (cfg.atk.length - 1))) % cfg.atk.length;
          setClip(S, cfg.atk[S.atk % cfg.atk.length]);
          const c = baked.clips[S.clip], imp = c.dur * cfg.impact;
          // drive the swing from the sim timers: windup → 0..impact, recover → impact..end
          S.t = m.state === 'windup' ? imp * Math.min(1, m.t / Math.max(0.05, an.windup)) : imp + (c.dur - imp) * Math.min(1, m.t / Math.max(0.1, an.sOut));
          loop = false; rate = 0;
        } else {
          const ws = spd / Math.max(0.1, an.speed);
          if (m.state === 'spawn') { setClip(S, cfg.move.idle); spawnK = Math.min(1, Math.max(0, m.spawnT / 0.6)); y -= 0.25 * spawnK; }
          else if (cfg.block && (m.blockT ?? 0) > 0.05) setClip(S, cfg.block);
          else if (ws < 0.12) setClip(S, cfg.move.idle);
          else if (spd > (cfg.move.run[1] + cfg.move.sprint[1]) / 2) { setClip(S, cfg.move.sprint[0]); rate = spd / cfg.move.sprint[1]; }
          else { setClip(S, cfg.move.run[0]); rate = Math.max(0.6, spd / cfg.move.run[1]); }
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
        if (m.elite) { rimC.set(m.eliteColor ?? 0xffffff); R4[0] = rimC.r; R4[1] = rimC.g; R4[2] = rimC.b; R4[3] = 1.4 + 0.4 * Math.sin(time * 6 + seed * 10); }
        else if (isBoss && B?.phase === 2) { R4[0] = 1; R4[1] = 0.12; R4[2] = 0.1; R4[3] = 0.6 + 0.3 * Math.sin(time * 5); }
        else if (cfg.rim) { R4[0] = cfg.rim[0]; R4[1] = cfg.rim[1]; R4[2] = cfg.rim[2]; R4[3] = cfg.rim[3]; }
        else { R4[0] = COOL.r; R4[1] = COOL.g; R4[2] = COOL.b; R4[3] = 0.5; }
        let ey = y, eyaw = m.yaw;
        if (isBoss && cfg === SKINNED_BOSS.herald && B?.move) { ey += Math.sin(Math.min(1, B.mt / 0.6) * Math.PI) * 0.8; }   // idle-only rig: heave on every move
        emit(T, m.variant ?? 0, m.x, ey, m.z, eyaw, (isBoss ? 1 : m.scale) * swK * bossK, A4, B4, C4, R4);
      }
      // corpses: death clip (cross-faded from what it was doing) → hold → sink + ember dissolve
      for (let k = corpses.length - 1; k >= 0; k--) {
        const o = corpses[k], T = types[o.type]; o.t += dt;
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
        const c = T.baked.clips[o.clip], end = c.dur + CORPSE_HOLD + CORPSE_SINK;
        if (o.t >= end) { corpses.splice(k, 1); continue; }
        rowsOf(T.baked, o.clip, o.t, false, RA, 0);
        const fade = Math.max(0, 1 - o.t / FADE);
        A4[0] = RA[0]; A4[1] = RA[1]; A4[2] = RA[2]; A4[3] = fade;
        if (fade > 0 && o.from) { rowsOf(T.baked, o.from, o.ft, true, RB, 0); B4[0] = RB[0]; B4[1] = RB[1]; B4[2] = RB[2]; } else { B4[0] = B4[1] = A4[0]; B4[2] = 0; }
        const sinkK = Math.max(0, (o.t - c.dur - CORPSE_HOLD) / CORPSE_SINK);
        B4[3] = Math.max(1e-4, sinkK);   // dissolve
        C4[0] = Math.max(0, 1 - o.t * 6); C4[1] = 0; C4[2] = T.cfg.bakeH * 1.05; C4[3] = 0;
        if (o.rim != null) { rimC.set(o.rim); R4[0] = rimC.r; R4[1] = rimC.g; R4[2] = rimC.b; R4[3] = 1.2 * (1 - sinkK); } else { R4[0] = COOL.r; R4[1] = COOL.g; R4[2] = COOL.b; R4[3] = 0.4; }
        emit(T, o.skin, o.x, o.y - 0.35 * sinkK * o.sc, o.z, o.yaw, o.sc, A4, B4, C4, R4);
      }
      for (const k in types) for (const set of types[k].sets.flatMap((t) => (t.lod ? [t, t.lod] : [t]))) {
        const im = set.im; im.count = set.n; im.visible = set.n > 0;
        if (!set.n) continue;
        im.instanceMatrix.clearUpdateRanges(); im.instanceMatrix.addUpdateRange(0, set.n * 16); im.instanceMatrix.needsUpdate = true;
        for (const key in set.at) { const a = set.at[key]; a.clearUpdateRanges(); a.addUpdateRange(0, set.n * a.itemSize); a.needsUpdate = true; }
      }
    },
  };
}
