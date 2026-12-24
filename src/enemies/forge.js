// Clips written in code. The models come with few casts, so what is missing is made when the clips are baked (skinnedMobs.js bake): a pose track over a
// quiet clip of the same rig, no file and no cost per frame. Only what a boss names in its moves is baked.
//   { from, rate, dur, imp, keys: [[t, pose], …] }   from: the clip underneath (runs round at `rate`), imp: the moment of the blow
// pose, in the axes of the model (x: to its left, y: up, z: forward), values between the keys run smoothly and never overshoot by themselves:
//   U, F      where the upper arm / forearm point, as a direction; x counts outward. U F = both arms, UL UR FL FR = one
//   H, W, T   turn of the hands / wings / thighs in degrees about x y z, mirrored for the right side (HL HR … one of them)
//   sp nk hd jaw tl body   turn of the spine (shared out over its bones), neck, head, jaw, tail (shared out), of all of it about the hips
//   mv        the body moved, in heights
// A part that a key does not name goes on to the next key that does. Turns: x + bends forward, y + turns to its left, z + leans to its right.
import * as THREE from 'three';

const uni = (b) => ({ sp: ['spine_01', 'spine_02', 'spine_03'], nk: ['neck_01'], hd: ['head'], jaw: ['jaw'], body: ['pelvis'], UL: ['upperarm_l', 'lowerarm_l'], UR: ['upperarm_r', 'lowerarm_r'], FL: ['lowerarm_l', 'hand_l'], FR: ['lowerarm_r', 'hand_r'], HL: ['hand_l'], HR: ['hand_r'], TL: ['thigh_l'], TR: ['thigh_r'], ...b });
export const PARTS = {
  witch: uni(), knight: uni(),
  reaper: { sp: ['Bip001-Spine', 'Bip001-Spine1', 'Bip001-Spine2'], nk: ['Bip001-Neck'], hd: ['Bip001-Head'], body: ['Bip001'], UL: ['Bip001-L-UpperArm', 'Bip001-L-Forearm'], UR: ['Bip001-R-UpperArm', 'Bip001-R-Forearm'], FL: ['Bip001-L-Forearm', 'Bip001-L-Hand'], FR: ['Bip001-R-Forearm', 'Bip001-R-Hand'], HL: ['Bip001-L-Hand'], HR: ['Bip001-R-Hand'], WL: ['Bone_Wing_L_01'], WR: ['Bone_Wing_R_01'], VL: ['Bone_Wing_L_03'], VR: ['Bone_Wing_R_03'], tl: ['Skirt_Bone_Point001'] },
};
const AIM = /^[UF]/, MIRROR = /^[A-Z]$/;
/** Poses → tracks: name → [[t, x, y, z], …]; both-sided names are split, the right side mirrored. */
export function tracksOf(keys) {
  const out = {}; const put = (n, t, v) => (out[n] ??= []).push([t, ...v]);
  for (const [t, pose] of keys) for (const n in pose) {
    const v = pose[n]; if (MIRROR.test(n)) { put(n + 'L', t, v); put(n + 'R', t, AIM.test(n) ? v : [v[0], -v[1], -v[2]]); } else put(n, t, v);
  }
  return out;
}
/** Smooth value of a track at time t (monotone cubic: between two keys it never leaves their range). Writes into out. */
export function at(tr, t, out) {
  const n = tr.length; let i = 0; while (i < n - 1 && tr[i + 1][0] <= t) i++;
  const A = tr[i], B = tr[Math.min(n - 1, i + 1)], h = B[0] - A[0];
  for (let k = 1; k < 4; k++) {
    if (t <= A[0] || h <= 0) { out[k - 1] = A[k]; continue; }
    const d = (B[k] - A[k]) / h, sl = (j) => { if (j <= 0 || j >= n - 1) return 0; const a = (tr[j][k] - tr[j - 1][k]) / (tr[j][0] - tr[j - 1][0]), b = (tr[j + 1][k] - tr[j][k]) / (tr[j + 1][0] - tr[j][0]); return a * b <= 0 ? 0 : (2 * a * b) / (a + b); };
    const u = (t - A[0]) / h, m0 = sl(i) * h, m1 = sl(i + 1) * h, u2 = u * u, u3 = u2 * u;
    out[k - 1] = A[k] * (2 * u3 - 3 * u2 + 1) + m0 * (u3 - 2 * u2 + u) + B[k] * (3 * u2 - 2 * u3) + m1 * (u3 - u2); void d;
  }
  return out;
}
/** Returns bend(t), which bends the skeleton as it stands now, and undo(), due before the next pose is set. norm: world → model. */
export function forger(spec, rig, bones, norm) {
  const P = PARTS[rig], tr = tracksOf(spec.keys), find = (n) => bones.find((b) => b.name === n), D = Math.PI / 180;
  const R = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(norm)), Ri = R.clone().invert(), s = new THREE.Vector3().setFromMatrixScale(norm).x;
  const jobs = ['UL', 'UR', 'FL', 'FR', 'HL', 'HR', 'jaw', 'hd', 'nk', 'WL', 'WR', 'VL', 'VR', 'TL', 'TR', 'tl', 'sp', 'body'].filter((n) => tr[n] && P[n]).map((n) => ({ tr: tr[n], aim: AIM.test(n), side: n[1] === 'R' ? -1 : 1, b: P[n].map(find) }));
  for (const n in tr) if (n !== 'mv' && !P[n]) throw new Error(`forge: ${rig} has no ${n}`); for (const j of jobs) if (j.b.some((b) => !b)) throw new Error('forge: bone missing');
  const v = [0, 0, 0], q = new THREE.Quaternion(), pq = new THREE.Quaternion(), e = new THREE.Euler(), a = new THREE.Vector3(), b = new THREE.Vector3(), root = find(P.body[0]);
  const turn = (bone, Q) => { bone.parent.getWorldQuaternion(pq); const w = pq.clone().invert().multiply(Ri).multiply(Q).multiply(R).multiply(pq); bone.quaternion.premultiply(w); bone.updateWorldMatrix(false, true); };
  const all = [...new Set([root, ...jobs.flatMap((j) => (j.aim ? [j.b[0]] : j.b))])], was = all.map((x) => [x.position.clone(), x.quaternion.clone()]); let bent = false;
  const undo = () => { if (bent) all.forEach((x, i) => { x.position.copy(was[i][0]); x.quaternion.copy(was[i][1]); }); bent = false; };   // the mixer only writes what changes: without this the turns would add up from frame to frame
  const bend = (t) => {
    all.forEach((x, i) => { was[i][0].copy(x.position); was[i][1].copy(x.quaternion); }); bent = true;
    for (const j of jobs) {
      at(j.tr, t, v);
      if (j.aim) { a.setFromMatrixPosition(j.b[0].matrixWorld); b.setFromMatrixPosition(j.b[1].matrixWorld).sub(a).applyQuaternion(R).normalize(); a.set(v[0] * j.side, v[1], v[2]).normalize(); turn(j.b[0], q.setFromUnitVectors(b, a)); }
      else { const n = j.b.length; q.setFromEuler(e.set(v[0] * D / n, v[1] * D / n, v[2] * D / n, 'YXZ')); for (const x of j.b) turn(x, q); }
    }
    if (tr.mv) { at(tr.mv, t, v); a.set(v[0], v[1], v[2]).applyQuaternion(Ri).divideScalar(s); b.setFromMatrixPosition(root.matrixWorld).add(a); root.parent.worldToLocal(b); root.position.copy(b); root.updateWorldMatrix(false, true); }
  };
  return { bend, undo };
}

// --- the clips
const HANG = { U: [0.35, -0.9, 0.15], F: [0.25, -0.85, 0.45], sp: [0, 0, 0], hd: [0, 0, 0], jaw: [0, 0, 0] };   // arms hanging, a little open
const WEEP = { U: [0.2, -0.35, 0.9], F: [-0.55, 0.8, -0.1] }, PRAY = { U: [0.35, 0.9, 0.15], F: [-0.45, 0.88, 0.1] };
const R0 = { U: [0.75, -0.4, 0.45], F: [0.55, -0.15, 0.8], W: [0, 0, 0], V: [0, 0, 0], sp: [0, 0, 0], hd: [0, 0, 0], body: [0, 0, 0], mv: [0, 0, 0] };   // the reaper at rest
const toll = (s) => ({ from: 'c_sing', rate: 0.3, dur: 1.5, imp: 0.4, keys: [[0, { U: [0.7, -0.7, 0.2], F: [0.5, -0.6, 0.6], sp: [-10, 0, -10 * s], hd: [-25, 0, -14 * s], jaw: [0, 0, 0] }], [0.2, { sp: [-24, 0, -16 * s], hd: [-38, 0, -20 * s], U: [0.8, -0.5, -0.3] }], [0.4, { sp: [28, 0, 8 * s], hd: [2, 0, 10 * s], jaw: [30, 0, 0], U: [0.85, -0.1, 0.5], F: [0.6, 0.3, 0.7] }], [0.55, { sp: [36, 0, 10 * s], jaw: [34, 0, 0] }], [1.5, HANG]] });
export const FORGE = {
  witch: {
    // the choir: three at once, like dolls on one string
    w_cross: { from: 'c_sing', rate: 0.3, dur: 2.0, imp: 0.9, keys: [[0, HANG], [0.42, { U: [-0.05, -0.55, 0.8], F: [-0.85, 0.5, 0.3], sp: [14, 0, 0], hd: [28, 0, 0] }], [0.7, { sp: [24, 0, 0], hd: [42, 0, 0], U: [-0.15, -0.5, 0.85], F: [-0.9, 0.45, 0.2] }], [0.9, { U: [1, 0.12, -0.1], F: [1, 0.22, -0.1], sp: [-16, 0, 0], hd: [-30, 0, 0], jaw: [28, 0, 0] }], [1.02, { U: [0.95, 0.3, -0.3], F: [0.95, 0.35, -0.2], sp: [-24, 0, 0], hd: [-40, 0, 0] }], [1.5, { U: [1, 0.05, -0.1], F: [1, 0.05, 0], sp: [-14, 0, 0], hd: [-24, 0, 0], jaw: [20, 0, 0] }], [2, HANG]] },
    w_spit: { from: 'c_sing', rate: 0.3, dur: 1.2, imp: 0.3, keys: [[0, { U: [0.4, -0.75, -0.5], F: [0.4, -0.6, -0.7], sp: [-8, 0, 0], hd: [-20, 0, 0], jaw: [0, 0, 0] }], [0.14, { sp: [-20, 0, 0], hd: [-34, 0, 0] }], [0.3, { U: [0.55, -0.2, -0.85], F: [0.4, 0.15, -0.95], sp: [30, 0, 0], hd: [-6, 0, 0], jaw: [34, 0, 0] }], [0.42, { sp: [40, 0, 0], U: [0.5, 0, -0.9] }], [1.2, HANG]] },
    w_tollA: toll(1), w_tollB: toll(-1),
    w_weep: { from: 'c_sing', rate: 0.3, dur: 1.9, keys: [[0, HANG], [0.5, { ...WEEP, sp: [10, 0, 0], hd: [24, 0, 0] }], [1.0, { sp: [22, 0, 8], hd: [36, 0, 6] }], [1.6, { sp: [12, 0, -8], hd: [26, 0, -8] }], [1.9, { ...WEEP }]] },
    w_scream: { from: 'c_sing', rate: 0.3, dur: 2.0, imp: 0.35, keys: [[0, { ...WEEP, sp: [18, 0, 0], hd: [32, 0, 0], jaw: [0, 0, 0] }], [0.17, { ...WEEP, sp: [32, 0, 0], hd: [42, 0, 0] }], [0.35, { U: [0.9, 0.3, 0.25], F: [0.55, 0.8, 0.3], sp: [-18, 0, 0], hd: [-34, 0, 0], jaw: [38, 0, 0] }], [0.5, { U: [0.95, 0.45, -0.1], F: [0.6, 0.85, 0], sp: [-28, 0, 0], hd: [-48, 0, 0], jaw: [44, 0, 0] }], [1.2, { U: [0.95, 0.2, 0], F: [0.7, 0.6, 0.2], sp: [-20, 0, 0], hd: [-40, 0, 0], jaw: [34, 0, 0] }], [2, HANG]] },
    w_pray: { from: 'c_sing', rate: 0.3, dur: 2.3, keys: [[0, HANG], [0.55, { ...PRAY, sp: [-6, 0, 0], hd: [-14, 0, 0] }], [1.0, { sp: [-8, 0, 16], hd: [-16, 0, 16] }], [2.0, { sp: [-8, 0, -16], hd: [-16, 0, -16] }], [2.3, { ...PRAY }]] },
    w_fall: { from: 'c_sing', rate: 0.3, dur: 1.7, imp: 0.35, keys: [[0, { ...PRAY, sp: [-8, 0, 0], hd: [-20, 0, 0], jaw: [0, 0, 0] }], [0.16, { U: [0.3, 0.92, -0.15], sp: [-18, 0, 0], hd: [-34, 0, 0] }], [0.35, { U: [0.85, -0.2, 0.5], F: [0.6, -0.4, 0.7], sp: [26, 0, 0], hd: [10, 0, 0], jaw: [30, 0, 0] }], [0.5, { U: [0.7, -0.65, 0.3], F: [0.5, -0.8, 0.35], sp: [36, 0, 0], hd: [20, 0, 0] }], [1.7, HANG]] },
    w_judge: { from: 'c_sing', rate: 0.3, dur: 1.9, imp: 0.85, keys: [[0, HANG], [0.36, { UR: [0.2, 0.95, 0.1], FR: [0.05, 1, 0.05], sp: [-6, 0, 8], hd: [-20, 0, 10] }], [0.65, { UR: [0.1, 0.98, -0.25], FR: [0.05, 0.9, -0.4], sp: [-16, 0, 12], hd: [-30, 0, 14], UL: [0.3, -0.9, -0.3] }], [0.85, { UR: [0.12, -0.25, 0.95], FR: [0, -0.35, 0.95], sp: [22, 0, -4], hd: [6, 0, 0], jaw: [26, 0, 0] }], [0.98, { UR: [0.12, -0.55, 0.85], FR: [0, -0.7, 0.75], sp: [32, 0, -6] }], [1.9, HANG]] },
    w_raise: { from: 'c_sing', rate: 0.3, dur: 2.0, imp: 0.9, keys: [[0, HANG], [0.42, { U: [0.35, -0.95, 0.3], F: [0.15, -0.95, 0.35], sp: [36, 0, 0], hd: [-14, 0, 0] }], [0.7, { sp: [50, 0, 0], hd: [-22, 0, 0], U: [0.3, -0.9, -0.1] }], [0.9, { U: [0.6, 0.35, 0.75], F: [0.3, 0.9, 0.35], sp: [-8, 0, 0], hd: [-24, 0, 0], jaw: [28, 0, 0] }], [1.05, { U: [0.65, 0.7, 0.3], F: [0.3, 1, 0], sp: [-22, 0, 0], hd: [-36, 0, 0] }], [2, HANG]] },
  },
  // moths and herald: scythe in the right hand, bone wings (W whole wing: x + forward over the head, y - open wide, z + raised; V its fingers: z + spread)
  reaper: {
    r_plunge: { from: 'hover', dur: 2.1, imp: 1.0, keys: [[0, R0], [0.42, { body: [-16, 0, 0], sp: [-10, 0, 0], W: [0, -30, 30], U: [0.7, 0.3, -0.6], F: [0.5, 0.5, -0.3] }], [0.78, { body: [-30, 0, 0], mv: [0, 0.07, -0.06], W: [0, -20, 34], hd: [10, 0, 0] }], [1.0, { body: [58, 0, 0], sp: [10, 0, 0], hd: [-46, 0, 0], mv: [0, 0, 0.05], W: [-46, 34, 0], V: [0, 0, -35], U: [0.25, -0.1, 1], F: [0.1, 0.05, 1] }], [1.14, { body: [80, 0, 0], hd: [-60, 0, 0] }], [1.45, { body: [66, 0, 0], W: [-40, 10, 0] }], [1.8, { body: [-12, 0, 0], W: [0, -40, 20], V: [0, 0, 0] }], [2.1, R0]] },
    r_spiral: { from: 'hover', dur: 4.4, imp: 0.6, keys: [[0, R0], [0.4, { body: [6, -50, 0], U: [0.3, -0.4, 0.8], F: [-0.3, 0.1, 0.9], W: [35, 10, 0] }], [0.75, { body: [10, 60, 0], U: [1, 0.15, 0], F: [1, 0.1, 0.15], W: [0, -50, 5], hd: [-24, 0, 0] }], [3.3, { body: [10, 980, 0], U: [1, 0.3, 0], F: [1, 0.3, 0], W: [0, -50, 15], hd: [-34, 0, 0] }], [3.85, { body: [4, 1080, 0], U: [0.8, -0.3, 0.3] }], [4.4, { ...R0, body: [0, 1080, 0] }]] },
    r_burst: { from: 'hover', dur: 1.8, imp: 0.3, keys: [[0, { body: [0, 0, 0], mv: [0, 0, 0], W: [30, 10, -10], V: [0, 0, 30], sp: [14, 0, 0], hd: [20, 0, 0], U: [0, -0.5, 0.8], F: [-0.6, 0.3, 0.6] }], [0.14, { W: [44, 16, -12], V: [0, 0, 45], sp: [26, 0, 0], hd: [32, 0, 0], mv: [0, -0.03, 0] }], [0.3, { W: [0, -52, 12], V: [0, 0, 25], sp: [-16, 0, 0], hd: [-26, 0, 0], U: [0.95, 0.15, -0.1], F: [0.8, 0.55, 0.2] }], [0.44, { W: [-6, -64, 22], V: [0, 0, 40], sp: [-26, 0, 0], hd: [-38, 0, 0], mv: [0, 0.04, 0] }], [1.05, { W: [0, -48, 14], sp: [-16, 0, 0], hd: [-26, 0, 0], U: [0.95, 0, 0], F: [0.8, 0.3, 0.3] }], [1.8, R0]] },
    r_sow: { from: 'hover', dur: 2.1, imp: 0.9, keys: [[0, R0], [0.42, { sp: [-12, 0, 0], hd: [-10, 0, 0], U: [0.6, 0.6, 0.2], F: [0.3, 0.9, 0.2], W: [0, -26, 34], mv: [0, 0.03, 0] }], [0.7, { sp: [-22, 0, 0], U: [0.5, 0.85, -0.1], F: [0.2, 0.95, -0.2], mv: [0, 0.05, 0] }], [0.9, { sp: [44, 0, 0], hd: [-20, 0, 0], U: [0.3, -0.6, 0.75], F: [0.1, -0.8, 0.6], W: [26, -10, -30], mv: [0, -0.05, 0.02] }], [1.05, { sp: [58, 0, 0], hd: [-34, 0, 0], U: [0.6, -0.75, 0.2], F: [0.6, -0.75, 0.1], W: [30, -20, -35] }], [1.4, { sp: [44, 0, 0], U: [0.9, -0.5, -0.1], F: [0.9, -0.4, 0] }], [2.1, R0]] },
    r_cross: { from: 'hover', dur: 2.3, imp: 1.1, keys: [[0, R0], [0.5, { U: [0.9, 0.35, 0], F: [0.5, 0.85, 0], W: [0, -46, 12], hd: [-24, 0, 0], sp: [-8, 0, 0], mv: [0, 0.03, 0] }], [0.86, { U: [0.7, 0.75, -0.1], F: [0.15, 1, -0.1], W: [0, -56, 30], hd: [-38, 0, 0], sp: [-18, 0, 0], mv: [0, 0.06, 0] }], [1.1, { U: [0.5, -0.4, 0.75], F: [0.2, -0.7, 0.7], W: [10, -40, -34], hd: [0, 0, 0], sp: [24, 0, 0], mv: [0, -0.04, 0] }], [1.24, { U: [0.5, -0.6, 0.6], sp: [32, 0, 0], W: [14, -40, -35] }], [2.3, R0]] },
    r_stare: { from: 'hover', dur: 2.9, imp: 2.15, keys: [[0, R0], [0.5, { W: [48, 14, -6], V: [0, 0, 40], sp: [16, 0, 0], hd: [-4, 0, 0], mv: [0, 0, 0.04], U: [0.5, -0.7, -0.4], F: [0.6, -0.5, -0.6] }], [1.0, { sp: [30, 0, 7], hd: [-16, 0, 12], mv: [0, -0.02, 0.09], W: [56, 20, -4] }], [1.8, { sp: [20, 0, -7], hd: [-6, 0, -12], mv: [0, 0.02, 0.04], W: [42, 8, -10], V: [0, 0, 50] }], [2.15, { sp: [-14, 0, 0], hd: [-26, 0, 0], W: [0, -50, 8], V: [0, 0, 0], U: [0.9, -0.1, -0.3], F: [0.8, 0.2, 0] }], [2.9, R0]] },
    r_meteor: { from: 'hover', dur: 2.5, imp: 1.5, keys: [[0, R0], [0.28, { sp: [18, 0, 0], mv: [0, -0.05, 0], W: [0, -24, -32], U: [0.4, -0.7, 0.5], F: [0.2, -0.5, 0.8] }], [0.7, { body: [-14, 0, 0], sp: [-10, 0, 0], mv: [0, 0.02, 0], W: [0, -24, 34], U: [0.4, 0.9, 0], F: [0.05, 1, -0.1] }], [1.24, { body: [-30, 0, 0], sp: [-20, 0, 0], W: [0, -30, 34], U: [0.35, 0.9, -0.35], F: [0, 0.8, -0.6] }], [1.5, { body: [26, 0, 0], sp: [30, 0, 0], hd: [-20, 0, 0], W: [18, -16, -35], U: [0.25, -0.1, 1], F: [0.05, -0.55, 0.85], mv: [0, -0.04, 0] }], [1.64, { body: [34, 0, 0], sp: [42, 0, 0], U: [0.25, -0.5, 0.8], F: [0, -0.9, 0.5] }], [2.5, R0]] },
    r_pass: { from: 'hover', dur: 2.4, keys: [[0, R0], [0.55, { U: [1, -0.05, 0], F: [1, 0.05, 0.05], W: [0, -40, 14], hd: [12, 0, 10], sp: [-4, 0, 0], mv: [0, 0.03, 0] }], [1.0, { U: [1, 0.15, 0], F: [1, 0.2, 0], W: [0, -52, 26], hd: [-20, 0, 14], sp: [-14, 0, 6], mv: [0, 0.06, 0] }], [2.1, { U: [1, 0.05, 0], F: [1, 0.1, 0], W: [0, -42, 10], hd: [-34, 0, -14], sp: [-6, 0, -6], mv: [0, 0.04, 0] }], [2.4, {}]] },
    r_clap: { from: 'hover', dur: 1.9, imp: 0.4, keys: [[0, { body: [0, 0, 0], U: [1, 0.1, 0], F: [1, 0.15, 0], W: [0, -46, 20], V: [0, 0, 0], hd: [-24, 0, 0], sp: [-10, 0, 0], mv: [0, 0.05, 0] }], [0.2, { U: [0.9, 0.2, -0.5], F: [0.8, 0.3, -0.5], W: [-10, -64, 34], hd: [-36, 0, 0], sp: [-24, 0, 0] }], [0.4, { U: [0.35, 0, 1], F: [-0.2, 0.1, 1], W: [48, 10, -6], V: [0, 0, 40], hd: [-8, 0, 0], sp: [24, 0, 0], mv: [0, -0.02, 0.04] }], [0.54, { U: [0.25, -0.1, 1], F: [-0.5, 0, 0.9], W: [60, 22, -8], V: [0, 0, 50], sp: [34, 0, 0] }], [0.9, { sp: [28, 0, 0], W: [50, 12, -10] }], [1.9, R0]] },
  },
};
