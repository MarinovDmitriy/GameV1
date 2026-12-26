// Two pistols that may leave the hands: for the length of a farewell, or while they are looked at, they hang in the air below the line of sight and the hands are empty and have something to say.
// A score (vmHeadsman.js, vmHigan.js) says for every moment where each of them is and what the hand under it does. Whatever ends it, a shot, another weapon, death: they are drawn home from where they are, without a jump.
// The arms hang on the hands (vmArms.js: sockets), never on the steel, so nobody's wrist follows a gun that has been let go. No allocation per frame.
import * as THREE from 'three';
const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), M = () => new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3(1, 0, 0);
/** One hand of the score. w: 0 in the palm .. 1 in the air at p, q (space of the camera); arc: how high it is thrown; whirl: turned round the trigger finger while it is still on it, out: how far off the palm;
 *  hp, hr: the hand itself; sign: what the fingers say (vmArms.js SIGNS), 'grip': closed round the gun; heavy: how hard it lands. */
const beat = () => ({ w: 0, p: V(), q: Q(), arc: 0.05, whirl: 0, out: 0, hp: V(), hr: V(), sign: null, heavy: 1 });
const clear = (o) => { o.w = o.whirl = o.out = 0; o.arc = 0.05; o.heavy = 1; o.sign = null; o.hp.set(0, 0, 0); o.hr.set(0, 0, 0); };
export function makeFlight() {
  const S = [0, 1].map(() => ({ o: beat(), p: V(), q: Q(), gp: V(), gq: Q(), hp: V(), hr: V(), vp: V(), vr: V(), y: 0, vy: 0, air: false, busy: false, held: 0 })), hm = M(), hi = M(), rI = M(), a = V(), b = V(), c = V(), qa = Q(), qb = Q(); let mode = '', at = 0;
  const follow = (x, v, to, w, dt) => { for (const k of ['x', 'y', 'z']) { const d = x[k] - to[k], n = (v[k] + w * d) * dt, e = Math.exp(-w * dt); v[k] = (v[k] - w * n) * e; x[k] = to[k] + (d + n) * e; } };
  return { S, get flying() { return S[0].air || S[1].air; },
    /** ctx: { hands, handPos, whirl, socks, root, kick(h, back, rise), jolt(k) }; name '' = nothing is played; k: the clock of the score, rate: how much faster than usual */
    update(ctx, dt, name, k, rate, score) {
      const cutIn = name !== mode || Math.abs(k - at) > 0.12 + dt * 4 * rate; mode = name; at = k; ctx.root.updateWorldMatrix(true, false); rI.copy(ctx.root.matrixWorld).invert();
      for (let h = 0; h < 2; h++) {
        const s = S[h], o = s.o, hd = ctx.hands[h], wh = ctx.whirl?.[h], u = ctx.socks?.[ctx.handPos[h].x > 0 ? 'R' : 'L']?.userData; if (!wh) continue;
        clear(o); if (name) score(h, Math.sign(ctx.handPos[h].x), k, o, name); if (!name && !s.busy) continue; if (cutIn && name === 'draw' && k < 0.1) { s.hp.copy(o.hp); s.hr.copy(o.hr); s.vp.set(0, 0, 0); s.vr.set(0, 0, 0); }   // it starts out of sight, not in the palm
        follow(s.hp, s.vp, o.hp, 19 * rate, dt); follow(s.hr, s.vr, o.hr, 19 * rate, dt); for (let i = 0, n = Math.max(1, Math.ceil(dt * 120)), e = dt / n; i < n; i++) { s.vy += (-430 * s.y - 21 * s.vy) * e; s.y += s.vy * e; }
        hd.position.add(s.hp); hd.position.y += s.y; hd.rotation.x += s.hr.x + s.y * 3.2; hd.rotation.y += s.hr.y; hd.rotation.z += s.hr.z; hd.updateWorldMatrix(true, false); hm.multiplyMatrices(rI, hd.matrixWorld);
        // home: in the palm, or on its way round the finger
        const cs = Math.cos(o.whirl), sn = Math.sin(o.whirl), y = wh.p0.y - wh.c.y, z = wh.p0.z - wh.c.z; a.set(wh.p0.x - wh.out * 0.045 * o.out, wh.c.y + y * cs - z * sn, wh.c.z + y * sn + z * cs).applyMatrix4(hm); hm.decompose(c, qa, b); qa.multiply(qb.setFromAxisAngle(X, o.whirl));
        const air = o.w > 0.001; if (air) { a.lerp(o.p, o.w); a.y += o.arc * 4 * o.w * (1 - o.w); qa.slerp(o.q, o.w); }
        if (cutIn && s.busy) { s.gp.copy(s.p).sub(a); s.gq.copy(s.q).multiply(qb.copy(qa).invert()); } const e = Math.exp(-15 * Math.max(1, rate) * dt), far = s.gp.length(); s.gp.multiplyScalar(e); s.gq.slerp(qb.identity(), 1 - e);
        a.add(s.gp); qa.premultiply(s.gq); s.p.copy(a); s.q.copy(qa); const up = air || far > 0.035; if (s.air && !up) { s.vy -= 0.62 * o.heavy; ctx.kick?.(h, 0.012 * o.heavy, -0.03 * o.heavy); ctx.jolt?.(0.7 * o.heavy); } s.air = up; if (!s.busy) { s.gp.set(0, 0, 0); s.gq.identity(); }
        wh.o.position.copy(a).applyMatrix4(hi.copy(hm).invert()); hm.decompose(c, qb, b); wh.o.quaternion.copy(qb.invert().multiply(qa));
        if (u) { u.open = o.out * (o.sign ? 0 : 1); u.spin = true; const say = name && o.sign ? o.sign : 'grip'; s.held = say === 'grip' ? s.held + dt : 0; u.sign = s.held > 0.6 ? null : say; u.rate = Math.max(1, rate); u.alive = say === 'grip' ? 0 : 0.8; u.clock = (u.clock ?? 0) + dt; }
        s.busy = !!name || far > 2e-4 || s.held < 0.62 || Math.abs(s.y) + Math.abs(s.vy) * 0.05 > 2e-4 || s.hp.lengthSq() + s.hr.lengthSq() > 1e-7; if (!s.busy) this.rest(ctx, h);
      }
    },
    /** Everything where it belongs, at once (the weapon is out of sight). */
    rest(ctx, only = -1) {
      for (let h = 0; h < 2; h++) { if (only >= 0 && h !== only) continue; const s = S[h], wh = ctx.whirl?.[h], u = ctx.socks?.[ctx.handPos[h].x > 0 ? 'R' : 'L']?.userData; if (wh) { wh.o.quaternion.identity(); wh.o.position.copy(wh.p0); } if (u) { u.sign = null; u.alive = u.open = 0; u.regrip = true; } s.busy = s.air = false; s.y = s.vy = 0; for (const v of [s.gp, s.hp, s.hr, s.vp, s.vr]) v.set(0, 0, 0); s.gq.identity(); }
      if (only < 0) mode = '';
    } };
}
const E = new THREE.Euler(0, 0, 0, 'YXZ'), pin = V(); export const GUN = 1.36;      // how much larger than its model a pistol of the pair is in the hands
/** Hang it so that the point at of the gun is at x, y, z before the eye. */
export function hang(p, q, at, x, y, z, yaw, pitch = 0, roll = 0) { q.setFromEuler(E.set(pitch, yaw, roll)); p.set(x, y, z).sub(pin.copy(at).multiplyScalar(GUN).applyQuaternion(q)); }
const c01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const seg = (k, a, b) => { k = c01((k - a) / (b - a)); return k * k * (3 - 2 * k); }, lin = (k, a, b) => c01((k - a) / (b - a)), bump = (k, c, w) => Math.exp(-(((k - c) / w) ** 2));
