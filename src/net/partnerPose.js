// Pose solver of the co-op partner: no clips, every joint is computed each frame (two-bone IK for arms and legs, plain FK for the rest).
// Model space: metres, feet at the origin, facing -Z, right is +X. Pure maths (three's vectors only), so tests run it in node.
//   strides are paid for with distance: a planted foot stays where it landed, and the cadence is exactly proportional to the real speed.
import * as THREE from 'three';
import { PLAYER } from '../data/balance.js';

export const STRIDE = 2.9;                                // metres per full cycle (two steps) at PLAYER.moveSpeed and above
export const RATE_MAX = 2.5 * PLAYER.moveSpeed / STRIDE;  // cycles/s: past 2.5× the base speed the legs stop keeping up
/** Cycle length for a speed: shorter steps below the base speed, full strides (so only the cadence grows) above it. */
export const strideFor = (v) => STRIDE * Math.min(1, 0.35 + 0.65 * v / PLAYER.moveSpeed);
export const cadence = (v) => Math.min(RATE_MAX, v / strideFor(v));

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion();
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), sm = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, TAU = Math.PI * 2;
const UP = V(0, 1, 0), X = V(1, 0, 0), _x = V(), _y = V(), _z = V(), _m = new THREE.Matrix4();
const frame = (q, d, up) => { _z.copy(d).negate().normalize(); _x.crossVectors(up, _z); if (_x.lengthSq() < 1e-6) _x.set(1, 0, 0); _x.normalize(); _y.crossVectors(_z, _x); return q.setFromRotationMatrix(_m.makeBasis(_x, _y, _z)); };
const ORDER = ['spine', 'chest', 'head', 'uarmR', 'uarmL', 'farmR', 'farmL', 'handR', 'handL', 'thighR', 'thighL', 'shinR', 'shinL', 'footR', 'footL', 'coatBR', 'coatBL', 'coatFR', 'coatFL', 'coatBR2', 'coatBL2', 'coatFR2', 'coatFL2'];
const PARENT = { spine: 'hips', chest: 'spine', head: 'chest', coatBR: 'hips', coatBL: 'hips', coatFR: 'hips', coatFL: 'hips', coatBR2: 'coatBR', coatBL2: 'coatBL', coatFR2: 'coatFR', coatFL2: 'coatFL' };
for (const k of 'RL') Object.assign(PARENT, { ['uarm' + k]: 'chest', ['farm' + k]: 'uarm' + k, ['hand' + k]: 'farm' + k, ['thigh' + k]: 'hips', ['shin' + k]: 'thigh' + k, ['foot' + k]: 'shin' + k });
export const BONES = ['hips', ...ORDER];

// rest: { bone: Vector3 } joint positions in model space
export function makePartnerPose(rest) {
  const D = {}, P = {}; for (const b of BONES) { D[b] = Q(); P[b] = rest[b].clone(); }
  const palm = { R: V(), L: V() }, weapon = { p: V(), q: Q() }, weaponL = { p: V(), q: Q() }, len = {}, inv = {}, side = { R: 1, L: -1 };
  const t1 = V(), t2 = V(), t3 = V(), t4 = V(), dir = V(), pole = V(), q1 = Q(), q2 = Q(), q3 = Q(), foot = { R: V(), L: V() }, hand = { R: V(), L: V() }, hd = { R: V(), L: V() }, hu = { R: V(), L: V() };
  // a limb in its rest shape: inverse frames of both segments, taken around the same bending plane
  const limb = (a, b, c, rp) => { const d1 = rest[b].clone().sub(rest[a]), d2 = rest[c].clone().sub(rest[b]); len[a] = d1.length(); len[b] = d2.length(); inv[a] = frame(Q(), d1, rp).invert(); inv[b] = frame(Q(), d2, rp).invert(); };
  const TOE = {}, KN = {};
  for (const k of 'RL') {
    const S = side[k], sh = rest['uarm' + k], el = rest['farm' + k], wr = rest['hand' + k], ax = wr.clone().sub(sh).normalize(), bend = el.clone().sub(sh); bend.addScaledVector(ax, -bend.dot(ax)).normalize();
    limb('uarm' + k, 'farm' + k, 'hand' + k, bend); KN[k] = V(S * 0.36, 0, -1).normalize(); limb('thigh' + k, 'shin' + k, 'foot' + k, KN[k]);
    TOE[k] = frame(Q(), V(S * 0.66, 0, -0.75), UP).invert(); inv['hand' + k] = frame(Q(), wr.clone().sub(el), UP).invert();
  }
  const put = (b) => { const p = PARENT[b]; P[b].copy(rest[b]).sub(rest[p]).applyQuaternion(D[p]).add(P[p]); };
  function ik(a, b, c, target, bend) {   // a → b → c, c reaches for target, the middle joint goes toward `bend`
    put(a); dir.copy(target).sub(P[a]); const A = len[a], B = len[b], L = clamp(dir.length(), Math.abs(A - B) + 0.02, (A + B) * 0.998); dir.normalize();
    pole.copy(bend).addScaledVector(dir, -bend.dot(dir)); if (pole.lengthSq() < 1e-5) pole.set(0, 0, 1); pole.normalize();
    const c1 = clamp((A * A + L * L - B * B) / (2 * A * L), -1, 1), s1 = Math.sqrt(1 - c1 * c1);
    t1.copy(dir).multiplyScalar(c1).addScaledVector(pole, s1); t2.copy(dir).multiplyScalar(L).addScaledVector(t1, -A).normalize();
    D[a].copy(frame(q1, t1, pole)).multiply(inv[a]); put(b); D[b].copy(frame(q1, t2, pole)).multiply(inv[b]); put(c);
  }
  const s = { ph: 0, cycles: 0, v: 0, lx: 0, lz: 0, amp: 0, air: 0, dash: 0, land: 0, aim: 0, kick: 0, sw: 9, swDir: 1, cast: 9, look: 0, blade: 0, heavy: 0, dual: 0, odd: 0, kickL: 0, t: 0, dead: 0, wasAir: false, hy: 0 };

  /** i: { dt, dist (moved this frame), lx, lz (local velocity), pitch, ground, dash, dead, kind: 'gun'|'heavy'|'blade', act (attacks since last frame), cast, firing, dual (one in each hand) } */
  function step(i) {
    const { dt } = i, e = (r) => 1 - Math.exp(-dt * r), v = dt > 0 ? i.dist / dt : 0; s.t += dt;
    s.v += (v - s.v) * e(12); s.lx += (i.lx - s.lx) * e(12); s.lz += (i.lz - s.lz) * e(12);
    const V_ = s.v, r = V_ / PLAYER.moveSpeed, r1 = Math.min(1, r);
    if (i.ground && !i.dead) { const d = Math.min(RATE_MAX * dt, i.dist / strideFor(V_)); s.ph = (s.ph + d) % 1; s.cycles += d; }
    s.amp += (sm((V_ - 0.25) / 1.6) - s.amp) * e(14); s.air += ((i.ground ? 0 : 1) - s.air) * e(i.ground ? 22 : 12); s.dash += ((i.dash ? 1 : 0) - s.dash) * e(i.dash ? 30 : 9);
    if (i.ground && s.wasAir) s.land = 1; s.wasAir = !i.ground; s.land *= Math.exp(-dt * 7);
    if (i.act) { if (i.kind === 'blade') { if (s.sw > 0.12) { s.sw = 0; s.swDir = -s.swDir; } } else if (i.dual && (s.odd ^= 1)) s.kickL = 1; else s.kick = 1; s.aimT = 1.8; }
    if (i.cast) s.cast = 0; if (i.firing) s.aimT = 1.8; s.aimT = Math.max(0, (s.aimT ?? 0) - dt);
    s.sw += dt; s.cast += dt; s.kick *= Math.exp(-dt * 13); s.kickL *= Math.exp(-dt * 13); s.dual += ((i.dual ? 1 : 0) - s.dual) * e(12); s.aim += ((s.aimT > 0 ? 1 : 0) - s.aim) * e(12);
    s.blade += ((i.kind === 'blade' ? 1 : 0) - s.blade) * e(12); s.heavy += ((i.kind === 'heavy' ? 1 : 0) - s.heavy) * e(12);
    s.look += ((i.look && !i.firing && !i.dead && !i.dash ? 1 : 0) - s.look) * e(i.firing || i.dash ? 16 : 5);
    s.dead = clamp(s.dead + (i.dead ? dt / 0.85 : -dt / 1.15), 0, 1);
    const fold = Math.sin(s.dead * Math.PI) * (i.dead ? 0.45 : 1);   // knees buckle on the way down, the body sits up on the way back
    const live = 1 - sm(s.dead * 1.6), amp = s.amp * live * (1 - s.air), air = s.air * live, dash = s.dash * live, land = s.land * live, br = Math.sin(s.t * 1.9), W = s.ph * TAU;
    const n = Math.hypot(s.lx, s.lz) || 1, dx = s.lx / n, dz = s.lz / n, mv = Math.min(1, V_ / 2), back = dz > 0.25;
    // hips turn toward the way you run, never more than the waist allows; running backwards they turn the other way
    const want = mv * clamp(back ? Math.atan2(dx, dz) : Math.atan2(-dx, -dz), -0.62, 0.62) * live; s.hy += (want - s.hy) * e(10);
    const tw = Math.cos(W) * 0.17 * amp * (back ? -0.6 : 1), lean = (0.1 * r1 + 0.05 * Math.min(1.5, r)) * mv * (1 - 0.4 * s.aim) + 0.42 * dash;
    const lp = dz * lean, lr = -dx * lean * 0.7;   // pitch about X (forward = negative), roll about Z
    P.hips.copy(rest.hips); P.hips.x = 0;
    P.hips.y += (-0.045 + Math.cos(W * 2 - 0.9) * 0.032) * amp * (0.5 + 0.5 * r1) - 0.012 - land * 0.16 - dash * 0.12 + br * 0.004 * live - s.blade * 0.03 * live; P.hips.x += Math.sin(W + 0.4) * -0.02 * amp;
    D.hips.setFromEuler(new THREE.Euler(lp * 0.45 - land * 0.08, s.hy + tw + s.blade * 0.22 * live * (1 - amp), lr * 0.45 + Math.sin(W) * 0.045 * amp, 'YXZ'));
    // the chest looks where the player looks
    const pit = clamp(i.pitch, -1.2, 1.2) * live, sw = clamp(s.sw / 0.3, 0, 1), swing = s.sw < 0.42 ? Math.sin(Math.min(1, s.sw / 0.42) * Math.PI) : 0, arc = s.swDir * (1.9 - 3.9 * sm(sw));
    const cy = -tw * 0.9 - (1 - s.blade) * s.heavy * 0.34 * live + swing * arc * 0.3 * s.blade * live;
    q1.setFromEuler(new THREE.Euler(lp * 0.8 + pit * 0.2 - land * 0.16 - fold * 0.45, s.hy * 0.4 + cy * 0.5, lr * 0.8, 'YXZ')); put('spine'); D.spine.copy(q1);
    q1.setFromEuler(new THREE.Euler(lp + pit * 0.42 - land * 0.12 - fold * 0.8 + br * 0.012 * live + s.kick * 0.05, cy, lr, 'YXZ')); put('chest'); D.chest.copy(q1);
    q1.setFromEuler(new THREE.Euler(pit * 0.8 + lp * 0.25 - fold * 0.7, cy * 0.12, lr * 0.3 + (1 - live) * 0.25, 'YXZ')); put('head'); D.head.copy(q1); if (s.look > 0.01) D.head.multiply(q2.setFromEuler(new THREE.Euler(-0.2 * s.look, 0.12 * s.look * Math.sin(s.t * 0.9), 0.1 * s.look)));   // bends over it

    // ---- legs
    const L = strideFor(V_), duty = 0.55 - 0.29 * r1, half = L * duty / 2;
    for (const k of 'RL') {
      const S = side[k], p = (s.ph + (S < 0 ? 0.5 : 0)) % 1, f = foot[k], A0 = rest['foot' + k];
      let u, lift = 0, toe = 0;
      if (p < duty) { const q = p / duty; u = 1 - 2 * q; toe = -0.75 * sm((q - 0.45) / 0.55) + 0.18 * (1 - sm(q * 5)); }
      else { const q = (p - duty) / (1 - duty); u = -1 + 2 * sm(q); lift = Math.sin(Math.PI * Math.pow(q, 0.8)) * (0.1 + 0.27 * r1); toe = -0.75 * (1 - sm(q * 1.7)) + 0.18 * sm((q - 0.6) / 0.4); }
      if (back) toe *= -0.45;
      const heel = Math.max(0, -toe) * 0.17;   // on the toes the ankle is higher
      const ix = S * (0.15 + 0.02 * s.blade), iz = A0.z + (S > 0 ? 0.07 : -0.09) * (0.5 + s.blade * 0.8);
      f.set(ix, A0.y, iz); t3.set(S * 0.075 + dx * u * half, A0.y + lift + heel, A0.z + dz * u * half); f.lerp(t3, amp);
      t3.set(S * 0.12 - dx * 0.12, A0.y + (S > 0 ? 0.36 : 0.17), A0.z + (S > 0 ? -0.2 : 0.26)); f.lerp(t3, air);
      t3.set(S * 0.13 - dx * (0.3 + 0.12 * S), A0.y + 0.1 + 0.08 * S, A0.z - dz * (0.34 + 0.18 * S)); f.lerp(t3, dash);
      t3.set(S * 0.2, A0.y + (S > 0 ? 0.1 : 0.01), A0.z - (S > 0 ? 0.17 : 0.02)); f.lerp(t3, 1 - live);
      t3.set(S * 0.16, A0.y + 0.36 + S * 0.05, A0.z - 0.42); f.lerp(t3, fold);
      t4.set(S * 0.16, 0, -1).applyAxisAngle(UP, s.hy * 0.8); ik('thigh' + k, 'shin' + k, 'foot' + k, f, t4);
      const tp = toe * amp - 0.7 * air - 0.6 * dash - 0.45 * (1 - live);
      t4.set(S * (0.3 - 0.2 * amp), 0, -1).applyAxisAngle(UP, s.hy * 0.8); D['foot' + k].copy(frame(q1, t4, UP)).multiply(q2.setFromAxisAngle(X, tp)).multiply(TOE[k]);
    }

    // ---- arms: where each palm should be, which way the fist points and where its thumb side looks
    const ca = Math.cos(pit), sa = Math.sin(pit), cz = P.chest, run = Math.sin(W) * amp * (0.5 + 0.5 * r1), ka = s.kick, rd = 1 - s.aim * live;
    const aimD = t3.set(0, sa, -ca), aimU = t4.set(0, ca, sa), hy = cz.y + 0.2;
    const at = (o, rx, fw, up) => o.set(cz.x + rx, hy, cz.z).addScaledVector(aimD, fw).addScaledVector(aimU, up);
    const H = hand, bl = s.blade, hv = s.heavy * (1 - bl);
    // one-handed revolver: levelled when it speaks, muzzle up beside the shoulder on the run
    at(H.R, 0.13, 0.56 - 0.1 * ka, 0.02 + 0.09 * ka); hd.R.copy(aimD).addScaledVector(aimU, 0.55 * ka); hu.R.copy(aimU);
    t1.set(cz.x + 0.27, cz.y - 0.08 + 0.02 * br + 0.05 * run, cz.z - 0.27 - 0.09 * run); H.R.lerp(t1, rd * (1 - hv)); hd.R.lerp(t1.set(-0.05, 0.45 - 0.35 * rd * amp, -0.9), rd * (1 - hv)).normalize();
    H.L.set(cz.x - 0.27, cz.y - 0.27 + Math.abs(run) * 0.1, cz.z - 0.1 + 0.3 * run - 0.05 * amp); hd.L.set(0.15, -0.75 + 0.95 * amp, -0.55); hu.L.set(0.8, 0.35, -0.3);
    const du = s.dual, kl = s.kickL;
    if (du * (1 - bl) > 0.01) {   // the second revolver: the same arm, mirrored
      const k = du * (1 - bl); at(t1, -0.13, 0.56 - 0.1 * kl, 0.02 + 0.09 * kl); t1.lerp(t2.set(cz.x - 0.27, cz.y - 0.08 + 0.02 * br - 0.05 * run, cz.z - 0.27 + 0.09 * run), rd); H.L.lerp(t1, k);
      t2.copy(aimD).addScaledVector(aimU, 0.55 * kl).lerp(t1.set(0.05, 0.45 - 0.35 * rd * amp, -0.9), rd); hd.L.lerp(t2, k).normalize(); hu.L.lerp(aimU, k).normalize();
    }
    if (hv > 0.01) {   // long gun: right fist on the grip, left under the barrel
      at(t1, 0.15, 0.3 - 0.07 * ka, -0.1 + 0.03 * ka); H.R.lerp(t1, hv); hd.R.lerp(t2.copy(aimD).addScaledVector(aimU, 0.12 * ka), hv);
      t2.set(-0.42, 0.18, -0.85).normalize(); hd.R.lerp(t2, hv * rd * 0.8).normalize(); H.R.lerp(t1.set(cz.x + 0.16, cz.y - 0.13 + 0.03 * Math.cos(W * 2) * amp, cz.z - 0.24), hv * rd * 0.8);
      t1.copy(H.R).addScaledVector(hd.R, 0.34).addScaledVector(aimU, 0.01); H.L.lerp(t1, hv); hd.L.lerp(t2.set(0.55, 0.35, -0.75), hv).normalize();
    }
    if (bl > 0.01) {   // blade: low guard on the right; a cut travels the whole arc in front of the body
      t1.set(cz.x + 0.27, cz.y - 0.16 + 0.03 * br - 0.04 * run, cz.z - 0.3 - 0.1 * run); H.R.lerp(t1, bl); hd.R.lerp(t2.set(-0.1, -0.35, -0.9), bl).normalize(); hu.R.lerp(t2.set(-0.12, 0.86, -0.5 + 0.55 * amp), bl).normalize();
      if (du > 0.01) { const k = bl * du; H.L.lerp(t1.set(cz.x - 0.29, cz.y - 0.2 - 0.03 * br + 0.04 * run, cz.z - 0.22 + 0.1 * run), k); hd.L.lerp(t2.set(0.1, -0.35, -0.9), k).normalize(); hu.L.lerp(t2.set(0.16, 0.8, -0.55 + 0.5 * amp), k).normalize(); }
      const left = du > 0.5 && s.swDir < 0, h = left ? 'L' : 'R', mx = left ? -1 : 1, sd = left ? 1 : s.swDir;   // a pair cuts with one hand, then with the other
      const w = swing * bl; if (s.sw < 0.42) {
        const k = Math.min(1, w * 2.6), a = left ? -arc : arc, til = sd * 0.4; t1.set(Math.sin(a) * 0.52, 0, -Math.cos(a) * 0.52); t1.y = -til * Math.sin(a) * 0.55 + 0.05; t1.applyAxisAngle(X, pit * 0.8); t1.x = t1.x * mx + cz.x + 0.05 * mx; t1.y += hy - 0.08; t1.z += cz.z;
        H[h].lerp(t1, k); const b = a - sd * 0.35; t2.set(Math.sin(b), -til * Math.sin(b), -Math.cos(b)).applyAxisAngle(X, pit * 0.8); t2.x *= mx; hu[h].lerp(t2, k).normalize(); hd[h].lerp(t2.set(-Math.cos(a) * sd * mx, 0, -Math.sin(a) * sd), k).normalize();
        if (du < 0.5) H.L.lerp(t1.set(cz.x - 0.33, cz.y - 0.02, cz.z + 0.08), k);
      }
    }
    if (s.cast < 0.55) { const k = Math.sin(Math.min(1, s.cast / 0.55) * Math.PI) ** 0.6 * live; at(t1, -0.16, 0.6, 0.12); H.L.lerp(t1, k); hd.L.lerp(t2.copy(aimD).addScaledVector(aimU, 0.7).normalize(), k).normalize(); hu.L.lerp(t2.copy(aimD).negate(), k); }
    if (air > 0.01) { H.L.lerp(t1.set(cz.x - 0.5, cz.y + 0.08, cz.z - 0.02), air * 0.75 * (1 - hv) * (1 - du)); }
    if (dash > 0.01) H.L.lerp(t1.set(cz.x - 0.36 - dx * 0.2, cz.y - 0.05, cz.z + 0.1 - dz * 0.3), dash * (1 - hv) * (1 - du));
    if (s.look > 0.01) {   // looks the weapon over: a gun is held up before the face and turned, a blade stands upright, the free hand opens under what comes out of it
      const k = s.look * live, tu = Math.sin(s.t * 1.1), b = bl > 0.5; H.R.lerp(t1.set(cz.x + 0.15, cz.y + (b ? -0.02 : 0.1) + 0.012 * br, cz.z - 0.34), k); hd.R.lerp(t2.set(b ? -0.15 : -0.42, b ? 0 : 0.5, -0.8), k).normalize(); hu.R.lerp(t2.set(b ? 0.12 : 0.35 * tu, b ? 1 : 0.8, b ? -0.1 : 0.45), k).normalize();
      H.L.lerp(t1.set(cz.x - 0.17, cz.y + (du > 0.5 ? 0.1 : -0.03) - 0.012 * br, cz.z - 0.36), k); hd.L.lerp(t2.set(0.35, 0.42, -0.8), k).normalize(); hu.L.lerp(t2.set(du > 0.5 ? -0.35 * tu : -0.7, du > 0.5 ? 0.8 : 0.5, 0.35), k).normalize();
    }
    if (live < 1) for (const k of 'RL') { const S = side[k]; H[k].lerp(t1.set(cz.x + S * 0.52, cz.y + (S > 0 ? -0.02 : 0.24), cz.z + 0.06), 1 - live); hd[k].lerp(t2.set(S * 0.8, S > 0 ? -0.5 : 0.5, 0), 1 - live).normalize(); hu[k].lerp(t2.set(0, 0, -1), 1 - live); }
    for (const k of 'RL') {
      const S = side[k]; frame(q2, hd[k], hu[k]); const wr = t4.copy(H[k]).addScaledVector(hd[k], -0.07); pole.set(S * 0.5, -0.75, 0.5);
      ik('uarm' + k, 'farm' + k, 'hand' + k, wr, t3.set(S * 0.55, -0.75, 0.45)); D['hand' + k].copy(q2).multiply(inv['hand' + k]); palm[k].copy(P['hand' + k]).addScaledVector(hd[k], 0.07);
    }
    weapon.p.copy(palm.R); frame(weapon.q, hd.R, hu.R); weaponL.p.copy(palm.L); frame(weaponL.q, hd.L, hu.L);

    // ---- coat: trails behind the run and is pushed by the legs under it
    const flut = Math.sin(s.t * 9 + W) * 0.05 * Math.min(1.4, r) * live, fw = -dz * Math.min(1.6, r) * mv * live;
    for (const k of 'RL') {
      const S = side[k]; t1.copy(P['shin' + k]).sub(P['thigh' + k]); const th = Math.atan2(t1.z, -t1.y);   // + = thigh behind
      const b1 = 0.12 * fw + 0.55 * dash + 0.25 * air + Math.max(0, th) * 0.75 + flut - 0.1 * (1 - live), b2 = b1 * 1.25 + 0.2 * Math.max(0, fw) + flut * 1.6;
      q3.setFromAxisAngle(X, -b1); D['coatB' + k].copy(D.hips).multiply(q3); q3.setFromAxisAngle(X, -b2); D['coatB' + k + 2].copy(D.hips).multiply(q3);
      const f1 = 0.12 * fw + 0.4 * dash + 0.15 * air + clamp(th, -0.9, 0.5) * 0.4 + flut, out = S * (0.05 * Math.abs(fw) + 0.1 * air + Math.abs(th) * 0.06 + dx * S * -0.12 * mv);
      q3.setFromEuler(new THREE.Euler(-f1, 0, out)); D['coatF' + k].copy(D.hips).multiply(q3); q3.setFromEuler(new THREE.Euler(-f1 * 1.5 - 0.1 * Math.max(0, fw) - flut, 0, out * 1.6)); D['coatF' + k + 2].copy(D.hips).multiply(q3);
    }
    for (const b of ['coatBR', 'coatBL', 'coatFR', 'coatFL', 'coatBR2', 'coatBL2', 'coatFR2', 'coatFL2']) put(b);
  }
  return { D, P, palm, weapon, weaponL, state: s, step };
}
