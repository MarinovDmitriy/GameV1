// v0.16 blades with their own physics, driven by melee/anim.js:
//   Penance       a censer-head on a chain: the head is a sprung mass on a leash (heavy lag, overshoot, free pendulum at
//                 rest), the chain between it and the handle is a verlet rope drawn as real links; the ribbon follows the head
//   Corvid Rings  the ring leaves the fist on a strike (the fingers open; combat draws the flying ring) and is caught again
import * as THREE from 'three';

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (x) => x * x * (3 - 2 * x);
const K = (t, p, d, ease = 'inOut', o = {}) => ({ t, p, d, ease, ...o });

// ---------------------------------------------------------------- strike shapes (same format as SHAPES in anim.js)
export const ARSENAL_SHAPES = {
  // full circle, right -> left -> behind -> right again; the wrist leads, the head follows late and wide
  // no ribbon while the head passes behind the camera: that close it would be a red sheet across the screen
  flailR: () => [
    K(0.17, [0.42, -0.14, -0.42], [0.88, 0.42, 0.3], 'inOut', { e: [-0.2, 0, -1] }),
    K(0.3, [0.16, -0.16, -0.62], [0.05, 0.22, -1], 'in', { trail: 1 }),
    K(0.34, [0.0, -0.18, -0.6], [-0.5, 0.18, -0.85], 'lin', { trail: 1, hit: 1 }),
    K(0.42, [-0.2, -0.2, -0.46], [-1, 0.16, -0.05], 'lin', { trail: 1 }),
    K(0.52, [0.06, -0.2, -0.3], [-0.1, 0.2, 1], 'lin'),
    K(0.62, [0.4, -0.2, -0.42], [1, 0.3, 0.1], 'out'),
    K(0.76, [0.36, -0.2, -0.54], [0.45, 0.72, -0.5], 'out', { trail: 1 }),
    K(1, 'REST', null, 'inOut'),
  ],
  // the answer: back-handed, left -> right -> behind
  flailL: () => [
    K(0.17, [-0.1, -0.14, -0.46], [-0.9, 0.45, 0.1], 'inOut', { e: [0.2, 0, -1] }),
    K(0.3, [0.12, -0.16, -0.62], [0.0, 0.2, -1], 'in', { trail: 1 }),
    K(0.34, [0.24, -0.16, -0.6], [0.55, 0.2, -0.8], 'lin', { trail: 1, hit: 1 }),
    K(0.42, [0.42, -0.18, -0.46], [1, 0.2, 0.0], 'lin', { trail: 1 }),
    K(0.52, [0.2, -0.2, -0.28], [0.1, 0.25, 1], 'lin'),
    K(0.63, [-0.06, -0.2, -0.44], [-0.95, 0.4, -0.2], 'out'),
    K(0.77, [0.18, -0.22, -0.56], [-0.3, 0.75, -0.6], 'out', { trail: 1 }),
    K(1, 'REST', null, 'inOut'),
  ],
  // CONFESSION: two whirls overhead, each faster, then the head comes down in front
  flailWhirl: () => {
    const ks = [], hub = [0.2, -0.02, -0.56], N = 9;
    for (let i = 0; i <= N; i++) {   // quarter turns counter-clockwise seen from below: front -> left -> back -> right
      const a = -Math.PI / 2 + (i / 4) * Math.PI * 2 / 1.0 * 0.92, t = 0.1 + 0.5 * (1 - (1 - i / N) ** 0.78);
      const x = Math.cos(-a), z = Math.sin(-a) * -1;
      ks.push(K(t, [hub[0] - 0.05 * x, hub[1] + 0.02 * Math.sin(a), hub[2] + 0.05 * z], [x * 0.95, 0.5, z * 0.95], i ? 'lin' : 'inOut', { trail: i > 0 ? 1 : 0, hit: i === 3 ? 1 : 0, ...(i === 0 ? { e: [0, 0, -1] } : {}) }));
    }
    ks.push(K(0.66, [0.2, 0.06, -0.5], [0.15, 0.9, 0.35], 'lin', { trail: 1 }));
    ks.push(K(0.73, [0.08, -0.22, -0.66], [-0.12, 0.1, -1], 'in', { trail: 1 }));
    ks.push(K(0.78, [0.04, -0.3, -0.64], [-0.15, -0.35, -0.95], 'out5', { trail: 1, judder: 1 }));
    ks.push(K(0.87, [0.08, -0.3, -0.6], [-0.05, 0.05, -1], 'out'));
    ks.push(K(1, 'REST', null, 'inOut'));
    return ks;
  },
  // flat back-handed cast: wind across the body, snap out, the arm hangs open, catch, settle
  toss: () => [
    K(0.05, [0.2, -0.26, -0.44], [-0.55, 0.7, 0.1], 'out', { e: [-0.6, -0.4, -0.6] }),
    K(0.11, [0.26, -0.15, -0.74], [0.35, 0.72, -0.6], 'in', { trail: 0, hit: 1 }),
    K(0.3, [0.3, -0.14, -0.7], [0.3, 0.85, -0.4], 'out'),
    K(0.52, [0.27, -0.16, -0.68], [0.1, 0.88, -0.45], 'inOut'),
    K(0.6, [0.3, -0.27, -0.5], [0.0, 0.93, -0.1], 'out5'),          // caught: the arm gives
    K(1, 'REST', null, 'inOut'),
  ],
};
export const ARSENAL_CAM = { flailR: [0.05, -0.008, 0.03, 2.4], flailL: [-0.05, -0.008, -0.03, 2.4], flailWhirl: [0.05, -0.05, 0.02, 4], toss: [0.02, 0.008, -0.012, 1.4] };

const R = (p, d, e) => ({ p, d, e });
export const ARSENAL_SPEC = {
  flail: { big: true, rest: R([0.27, -0.25, -0.6], [-0.3, 0.86, -0.42], [-0.4, 0.1, -0.9]), sprint: R([0.3, -0.3, -0.5], [-0.2, 0.9, -0.3], [-0.4, 0, -0.9]),
    set: ['flailR', 'flailL'], fin: 'flailWhirl', finK: 1.75, heavy: 'flailR', trail: [0xff7a24, 0xfff0c8], width: 1.2, durK: 1.0, chargeAs: 'spin' },
  chakram: { dual: true, rest: R([0.29, -0.25, -0.56], [-0.05, 0.95, -0.3], [-0.62, -0.1, -0.78]), sprint: R([0.32, -0.3, -0.5], [0, 0.9, -0.4], [-0.6, 0, -0.8]),
    set: ['toss', 'toss'], fin: 'toss', heavy: 'spin', trail: [0x8a78ff, 0xf4ecff], width: 0.9, tossDur: 0.62 },
};

// ---------------------------------------------------------------- Penance: chain and head
const EYE = 0.36;               // the head keeps this far from the camera
const NC = 9;                   // links
/** rig = { obj (handle hand), tipL, link, head, group, pitch, scale } built by models.js */
export function makeFlailSim(rig) {
  const P = Array.from({ length: NC + 1 }, () => new THREE.Vector3()), O = P.map(() => new THREE.Vector3());
  const h = new THREE.Vector3(), v = new THREE.Vector3(), tip = new THREE.Vector3(), tip0 = new THREE.Vector3(), dir = new THREE.Vector3(), tgt = new THREE.Vector3();
  const a = new THREE.Vector3(), b = new THREE.Vector3(), q = new THREE.Quaternion(), qr = new THREE.Quaternion(), m = new THREE.Matrix4(), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0);
  const X0 = new THREE.Vector3(1, 0, 0);
  const L = rig.pitch * NC, NH = 90, hist = Array.from({ length: NH }, () => ({ h: new THREE.Vector3(), i: new THREE.Vector3() }));
  let hn = 0, roll = 0, init = false, t = 0, wsm = 0;
  rig.group.updateMatrixWorld(true);
  return {
    L,
    reset() { init = false; hn = 0; },
    /** p, q: handle hand pose (group space); drive 0..1 = how hard the swing hurls the head outward along the handle */
    step(p, qH, dt, drive, g) {
      tip.copy(rig.tipL).applyQuaternion(qH).add(p); dir.set(0, 1, 0).applyQuaternion(qH);
      if (!init) { init = true; h.copy(tip).addScaledVector(Y, -L); v.set(0, 0, 0); tip0.copy(tip); for (let i = 0; i <= NC; i++) { P[i].copy(tip).lerp(h, i / NC); O[i].copy(P[i]); } }
      if (tip.distanceToSquared(tip0) > 1) { tip0.copy(tip); h.copy(tip).addScaledVector(Y, -L); v.set(0, 0, 0); for (let i = 0; i <= NC; i++) { P[i].copy(tip).lerp(h, i / NC); O[i].copy(P[i]); } }
      wsm += (drive - wsm) * Math.min(1, dt * (drive > wsm ? 30 : 7));
      const n = Math.max(1, Math.min(12, Math.ceil(dt * 240))), s = dt / n; t += dt;
      for (let k = 1; k <= n; k++) {
        a.copy(tip0).lerp(tip, k / n);
        // head: gravity, a spring toward the end of the outstretched chain while swinging, the leash
        tgt.copy(a).addScaledVector(dir, L * 0.99);
        const kf = 1500 * wsm;
        v.x += (tgt.x - h.x) * kf * s; v.y += (tgt.y - h.y) * kf * s - 7.5 * s * (1 - wsm); v.z += (tgt.z - h.z) * kf * s;
        v.multiplyScalar(1 - Math.min(0.9, (2.2 + 34 * wsm) * s));
        h.addScaledVector(v, s);
        b.subVectors(h, a); const d = b.length();
        if (d > L) { b.divideScalar(d); h.copy(a).addScaledVector(b, L); const vr = v.dot(b); if (vr > 0) v.addScaledVector(b, -vr * 1.15); }
        // never through the eye: the head goes round it, low
        const ez = h.length(); if (ez < EYE) { b.set(h.x, h.y - 0.12, h.z + 0.05).normalize(); h.copy(b.multiplyScalar(EYE)); }
        // chain: verlet between the two pinned ends
        for (let i = 1; i < NC; i++) { const p0 = P[i], o = O[i]; b.subVectors(p0, o).multiplyScalar(0.985); o.copy(p0); p0.add(b); p0.y -= 9 * s * s; if (p0.length() < 0.2) p0.setLength(0.2); }
        P[0].copy(a); P[NC].copy(h);
        for (let it = 0; it < 10; it++) for (let i = 0; i < NC; i++) {
          const A = P[i], B = P[i + 1]; b.subVectors(B, A); const l = b.length() || 1e-6, e = (l - rig.pitch) / l;
          if (l < rig.pitch * 0.6 || l > rig.pitch) { const wa = i === 0 ? 0 : 1, wb = i + 1 === NC ? 0 : 1, w = wa + wb; if (w) { A.addScaledVector(b, e * wa / w); B.addScaledVector(b, -e * wb / w); } }
        }
        if (wsm > 0.05) { const H = hist[hn % NH]; H.h.copy(h); H.i.copy(a).lerp(h, 0.42); hn++; } else hn = 0;
      }
      tip0.copy(tip);
      // links: long axis along each segment, every other one turned a quarter
      qr.setFromUnitVectors(X, X);
      let px = X0;
      for (let i = 0; i < NC; i++) {
        const o = rig.links[i]; b.subVectors(P[i + 1], P[i]); const l = b.length() || 1e-6; b.divideScalar(l);
        a.copy(px).addScaledVector(b, -px.dot(b)); if (a.lengthSq() < 1e-4) a.set(0, 0, 1).addScaledVector(b, -b.z); a.normalize(); tgt.crossVectors(a, b);
        m.makeBasis(a, b, tgt); o.quaternion.setFromRotationMatrix(m); if (i % 2) o.quaternion.multiply(q.setFromAxisAngle(Y, Math.PI / 2));
        o.position.copy(P[i]).add(P[i + 1]).multiplyScalar(0.5); o.scale.set(rig.scale, rig.scale * Math.max(0.8, Math.min(1.25, l / rig.pitch)), rig.scale);
      }
      // head hangs from the last links (its own axis -Y runs on along the chain)
      b.subVectors(P[NC], P[NC - 2]).normalize(); a.set(0, -1, 0); q.setFromUnitVectors(a, b);
      roll += dt * (0.25 + v.length() * 1.6 * wsm); rig.head.position.copy(h); rig.head.quaternion.slerp(q, Math.min(1, dt * (18 + 50 * wsm))); rig.headSpin.rotation.y = roll;
      if (rig.coal) { const f = 0.5 + 0.12 * Math.sin(t * 2.3) + 0.06 * Math.sin(t * 9.1) + 1.4 * wsm; for (const cm of rig.coal) cm.emissiveIntensity = f; }
      void g;
    },
    get swing() { return wsm; }, get head() { return h; },
    /** Fill a trail ribbon (TN pairs) with the last `win` seconds of the head's path. */
    trail(tr, TN, win, g) {
      const n = Math.min(hn - 1, NH - 2, Math.round(win * 240)); if (n < 10) return 0;
      for (let j = 0; j < TN; j++) {
        const f = 5 + (j / (TN - 1)) * (n - 5), i0 = Math.floor(f), k = f - i0, H0 = hist[(hn - 1 - i0) % NH], H1 = hist[(hn - 2 - i0 + NH) % NH];
        a.copy(H0.h).lerp(H1.h, k); b.copy(H0.i).lerp(H1.i, k); b.sub(a).multiplyScalar(0.55).add(a); a.y += 0.05; b.y -= 0.085;   // the ribbon stands as tall as the head: a flat sweep is seen edge-on
        a.applyMatrix4(g.matrix); b.applyMatrix4(g.matrix);
        if (a.z > -0.16) a.z = -0.16; if (b.z > -0.16) b.z = -0.16;
        tr.pos[j * 6] = a.x; tr.pos[j * 6 + 1] = a.y; tr.pos[j * 6 + 2] = a.z; tr.pos[j * 6 + 3] = b.x; tr.pos[j * 6 + 4] = b.y; tr.pos[j * 6 + 5] = b.z;
      }
      return n;
    },
  };
}

// ---------------------------------------------------------------- Corvid Rings: one ring per hand
/** blade = entry of cur.blades; `back` = seconds from the cast until the ring is caught (weapons.js chakram.thrown.back) */
export function makeRingHand(blade) {
  const c = blade.model.children[0], ctr = blade.centre, p0 = c.position.clone();
  const OUT = 0.045, IN = 0.075; let t = 9, back = 0.34;
  return {
    cast(b = 0.34) { t = 0; back = Math.max(0.16, b); },
    cancel() { t = 9; c.visible = true; c.position.copy(p0); c.rotation.set(0, 0, 0); },
    get away() { return t < back; },
    update(dt, sock) {
      const was = t; t += dt;
      let off = 0, a = 0, vis = true;
      if (t < 0.05) { off = 0; }                                    // still in the fist: the arm snaps out
      else if (t < 0.05 + OUT) { off = (t - 0.05) / OUT; a = -off * 3; }   // leaves the fingers
      else if (t < back - IN) vis = false;
      else if (t < back) { off = (back - t) / IN; a = off * 5; }     // whirls back in
      c.visible = vis;
      // turn about the ring's own centre, slide forward along the ring's plane
      c.rotation.x = a; const s = Math.sin(a), k = Math.cos(a);
      c.position.set(p0.x, p0.y + ctr.y - (ctr.y * k - ctr.z * s), p0.z + ctr.z - (ctr.y * s + ctr.z * k)); c.position.z -= off * 0.5; c.position.y += off * 0.06;
      if (sock) sock.userData.open = t < back ? smooth(clamp01((t - 0.04) / 0.05)) * (1 - smooth(clamp01((t - back + 0.05) / 0.05))) : 0;
      return was < back && t >= back && was > 0.01;                   // true on the frame of the catch
    },
  };
}
