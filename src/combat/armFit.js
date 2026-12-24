// Where does the elbow go? For a hand that must stay exactly on its grip the only freedom of an arm is the direction of the
// forearm (and, on a round haft, the turn of the fist about it). armFit() finds the direction a living arm would take: wrist
// inside its range, palm not turned past what the radius allows, elbow low and outside, shoulder near its place, sleeve out of
// the eye. Pure numbers, no allocations: runs for both arms every frame and for every key of every swing (melee/anim.js).
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const over = (x, k) => (x > 1 ? k * (x - 1) * (x - 1) : 0);   // past the limit the price climbs steeply

/** Comfort limits of the joints (rad). */
export const JOINT = { flex: 1.15, ext: 1.0, radial: 0.4, ulnar: 0.54, pron: 1.35 };

const SLEEVE = 0.095;               // two forearms side by side, middle to middle
const h = new Float64Array(12);   // hand at turn θ: wrist xyz, fingers xyz, back xyz, thumb xyz
/** o = { T, F, B, U: arrays (wrist, finger / back / thumb direction), S: shoulder, side ±1, l1, l2, pole, axis?, centre?, turn? } */
function place(o, th) {
  const { T, F, B, U } = o; for (let i = 0; i < 3; i++) { h[i] = T[i]; h[3 + i] = F[i]; h[6 + i] = B[i]; h[9 + i] = U[i]; }
  if (!th || !o.axis) return;
  const [ax, ay, az] = o.axis, c = Math.cos(th), s = Math.sin(th), k = 1 - c, C = o.centre;
  for (let j = 0; j < 4; j++) {
    const i = j * 3, x = h[i] - (j ? 0 : C[0]), y = h[i + 1] - (j ? 0 : C[1]), z = h[i + 2] - (j ? 0 : C[2]), d = (ax * x + ay * y + az * z) * k;
    h[i] = x * c + (ay * z - az * y) * s + ax * d + (j ? 0 : C[0]); h[i + 1] = y * c + (az * x - ax * z) * s + ay * d + (j ? 0 : C[1]); h[i + 2] = z * c + (ax * y - ay * x) * s + az * d + (j ? 0 : C[2]);
  }
}
/** Price of a forearm pointing (elbow → wrist) along x, y, z with the hand as placed. */
function price(o, x, y, z, th) {
  const { S, side, l1, l2, pole } = o;
  const c = x * h[3] + y * h[4] + z * h[5], b = x * h[6] + y * h[7] + z * h[8], t = x * h[9] + y * h[10] + z * h[11];
  const flex = Math.atan2(b, c), dev = -Math.asin(clamp(t, -1, 1)) + 0.14;   // a fist round a grip rests a little ulnar
  const p = flex > 0 ? flex / JOINT.flex : -flex / JOINT.ext, q = dev > 0 ? dev / JOINT.radial : -dev / JOINT.ulnar;
  let J = 0.8 * p * p + 0.8 * q * q + over(p, 40) + over(q, 40);
  const ex = h[0] - x * l2, ey = h[1] - y * l2, ez = h[2] - z * l2;
  let ux = ex - S[0], uy = ey - S[1], uz = ez - S[2]; const d = Math.hypot(ux, uy, uz) || 1e-6; ux /= d; uy /= d; uz /= d;
  const r = (d - l1) / 0.16; J += 0.5 * r * r;                               // the shoulder gives a little, it is never seen
  const st = ux * x + uy * y + uz * z; J += over(st / 0.975, 900) + over(-st / 0.7, 60);   // neither locked straight nor folded flat
  // hinge of the elbow against the back of the hand: pronation
  let hx = (uy * z - uz * y) * side, hy = (uz * x - ux * z) * side, hz = (ux * y - uy * x) * side; const s = Math.hypot(hx, hy, hz) || 1e-6; hx /= s; hy /= s; hz /= s;
  const bx = h[6] - x * b, by = h[7] - y * b, bz = h[8] - z * b;
  const pr = Math.atan2(((by * hz - bz * hy) * x + (bz * hx - bx * hz) * y + (bx * hy - by * hx) * z), bx * hx + by * hy + bz * hz) / JOINT.pron, w = clamp((s - 0.12) / 0.3, 0, 1);
  J += w * (0.35 * pr * pr + over(Math.abs(pr), 14));
  // the elbow hangs: low and outside of the line from shoulder to wrist
  let wx = h[0] - ex + ux * l1, wy = h[1] - ey + uy * l1, wz = h[2] - ez + uz * l1; const wl = Math.hypot(wx, wy, wz) || 1e-6; wx /= wl; wy /= wl; wz /= wl;
  const al = (ux * wx + uy * wy + uz * wz), ox = ux - wx * al, oy = uy - wy * al, oz = uz - wz * al, ol = Math.hypot(ox, oy, oz) || 1e-6;
  J += 0.55 * clamp(ol / 0.3, 0, 1) * (1 - (ox * pole.x + oy * pole.y + oz * pole.z) / ol);
  // out of the eye: nearest point of the forearm to the camera
  const k = clamp(-(ex * x + ey * y + ez * z) / l2, 0, 1) * l2, nx = ex + x * k, ny = ey + y * k, nz = ez + z * k; if (nz < 0.02) J += over(0.2 / (Math.hypot(nx, ny, nz) + 1e-6), 6);
  // the other forearm (o.oth = its wrist, elbow): sleeves pass over each other, not through
  const O = o.oth; if (O) {
    const vx = O[3] - O[0], vy = O[4] - O[1], vz = O[5] - O[2], vv = vx * vx + vy * vy + vz * vz; let m = 1e9;
    for (let i = 0; i < 6; i++) { const q0 = i * 0.2 * l2, qx = h[0] - x * q0 - O[0], qy = h[1] - y * q0 - O[1], qz = h[2] - z * q0 - O[2], k1 = clamp((qx * vx + qy * vy + qz * vz) / vv, 0, 1), dx = qx - vx * k1, dy = qy - vy * k1, dz = qz - vz * k1; m = Math.min(m, dx * dx + dy * dy + dz * dz); }
    J += over(SLEEVE / (Math.sqrt(m) + 0.01), 2.2);
  }
  // the open end of the sleeve stays outside the frame
  const Ax = ex - ux * l1, Ay = ey - uy * l1, Az = ez - uz * l1; if (Az < 0) { const m = Math.max(Math.abs(Ax) / (0.07 - Az * 1.05), Math.abs(Ay) / (0.07 - Az * 0.6)); if (m < 1.4) J += 12 * (1.4 - m) * (1.4 - m); }
  if (th) J += 0.12 * th * th;
  if (o.px !== undefined && o.keep) { const m = 1 - (x * o.px + y * o.py + z * o.pz); J += o.keep * m; if (o.axis) J += o.keep * 0.5 * (th - o.pt) * (th - o.pt); }
  return J;
}
const R = { x: 0, y: 0, z: 0, th: 0, J: 0 }, best = { x: 0, y: 0, z: 0, th: 0, J: 0 };
function descend(o, x, y, z, th, step, rounds) {
  place(o, th); let J = price(o, x, y, z, th);
  for (let n = 0; n < rounds; n++) {
    // two directions across the forearm
    let ax = Math.abs(y) < 0.9 ? z : 0, ay = Math.abs(y) < 0.9 ? 0 : -z, az = Math.abs(y) < 0.9 ? -x : y; const l = Math.hypot(ax, ay, az) || 1; ax /= l; ay /= l; az /= l;
    const bx = y * az - z * ay, by = z * ax - x * az, bz = x * ay - y * ax; let hit = false;
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4, ca = Math.cos(a) * step, sa = Math.sin(a) * step; let nx = x + ax * ca + bx * sa, ny = y + ay * ca + by * sa, nz = z + az * ca + bz * sa; const m = Math.hypot(nx, ny, nz); nx /= m; ny /= m; nz /= m;
      const j = price(o, nx, ny, nz, th); if (j < J - 1e-6) { J = j; x = nx; y = ny; z = nz; hit = true; break; }
    }
    if (o.axis) for (const s of [1, -1]) { const t = clamp(th + s * step, -o.turn, o.turn); place(o, t); const j = price(o, x, y, z, t); if (j < J - 1e-6) { J = j; th = t; hit = true; break; } place(o, th); }
    if (!hit) { step *= 0.5; if (step < 0.006) break; }
  }
  R.x = x; R.y = y; R.z = z; R.th = th; R.J = J; return J;
}
/** Best forearm for the hand in `o`; seeds: the last answer (o.px..), the straight wrist, the plain two-bone elbow. */
export function armFit(o, quick = false) {
  best.J = Infinity;
  const go = (x, y, z, th, step, n) => { const m = Math.hypot(x, y, z) || 1; if (descend(o, x / m, y / m, z / m, th, step, n) < best.J) Object.assign(best, R); };
  if (o.px !== undefined) go(o.px, o.py, o.pz, o.pt ?? 0, quick ? 0.12 : 0.3, quick ? 14 : 20);
  const J0 = best.J;
  if (!quick || o.px === undefined || (J0 > 3 && !(Math.abs(J0 - o.stuck) < 0.4))) {   // a hard pose: look elsewhere too, but not again and again for the same one
    if (quick && o.px !== undefined) best.J -= 1.2;                          // leave the way the arm is going only for a clear gain
    const { T, F, S, pole, l1 } = o; go(F[0], F[1], F[2], 0, 0.4, 20);
    go(T[0] - S[0] - pole.x * l1 * 0.8, T[1] - S[1] - pole.y * l1 * 0.8, T[2] - S[2] - pole.z * l1 * 0.8, 0, 0.4, 20);
    if (o.axis) { go(F[0], F[1], F[2], o.turn * 0.6, 0.4, 20); go(F[0], F[1], F[2], -o.turn * 0.6, 0.4, 20); }
    o.stuck = quick && best.J < J0 - 1.3 ? NaN : J0;
  }
  return best;
}
const deg = Math.PI / 180;
/** Hold the forearm to a living speed: it may turn as far as the hand has turned plus a little of its own (rad), the rest follows in the next frames. */
export function easeFit(o, r, hand, dt) {
  if (o.px === undefined) return r;
  const c = clamp(o.px * r.x + o.py * r.y + o.pz * r.z, -1, 1), a = Math.acos(c), max = hand * 0.9 + 560 * deg * dt, dt2 = clamp(r.th - (o.pt ?? 0), -(hand + 700 * deg * dt), hand + 700 * deg * dt); r.th = (o.pt ?? 0) + dt2;
  if (a > max && a > 1e-4) {
    if (a > 3.1) return r;
    const s = Math.sin(a), k0 = Math.sin(a - max) / s, k1 = Math.sin(max) / s; r.x = o.px * k0 + r.x * k1; r.y = o.py * k0 + r.y * k1; r.z = o.pz * k0 + r.z * k1;
  }
  return r;
}
/** Where the forearm of `r` lies: for the other arm to keep clear of. */
export function layFit(o, r, out) {
  place(o, r.th); out[0] = h[0]; out[1] = h[1]; out[2] = h[2]; out[3] = h[0] - r.x * o.l2; out[4] = h[1] - r.y * o.l2; out[5] = h[2] - r.z * o.l2; return out;
}
/** Remember the answer as the next frame's seed. */
export function keepFit(o, r) { o.px = r.x; o.py = r.y; o.pz = r.z; o.pt = r.th; }
