// The Wave Blade throws its cuts: every swing lets go of a real crescent that flies, passes through everything and dies on a wall.
// Pure logic here; waveRender.js draws the list.
import { rayBlocked } from '../world/collision.js';
export const makeWaves = () => ({ list: [] });

/** o: { x, y, z, dir: [x, y, z] (unit), W: weapon.wave, k: size multiplier, mul: damage multiplier, roll, weapon, ramp } */
export function throwWave(st, world, o) {
  const W = o.W, max = W.range, [dx, dy, dz] = o.dir;
  const reach = Math.max(1.2, rayBlocked(world, o.x, o.y, o.z, dx, dy, dz, max));
  const w = { x: o.x, y: o.y, z: o.z, dx, dy, dz, d: 0, reach, wall: reach < max - 0.05, r: W.width / 2 * o.k, k: o.k, mul: o.mul * W.dmg, v: W.speed, roll: o.roll, weapon: o.weapon, ramp: o.ramp, seen: new Set(), seed: Math.random(), x0: o.x, y0: o.y, z0: o.z };
  st.list.push(w); return w;
}
/** hit(wave, mob, distance flown). end(wave): it broke on a wall or ran dry. */
export function tickWaves(st, dt, mobs, hit, end) {
  for (let i = st.list.length - 1; i >= 0; i--) {
    const w = st.list[i], a = w.d, b = Math.min(w.reach, a + w.v * dt); w.d = b;
    w.x = w.x0 + w.dx * b; w.y = w.y0 + w.dy * b; w.z = w.z0 + w.dz * b;
    const hl = Math.hypot(w.dx, w.dz) || 1, fx = w.dx / hl, fz = w.dz / hl;
    for (const m of mobs.near(w.x, w.z, w.r + (b - a) + 3)) {
      if (m.active === false || m.state === 'dead' || m.state === 'spawn' || m.hidden || w.seen.has(m)) continue;
      const mx = m.x - w.x0, mz = m.z - w.z0, al = mx * fx + mz * fz;
      if (al < a * hl - m.radius - 0.4 || al > b * hl + m.radius + 0.5 || Math.abs(mx * fz - mz * fx) > w.r + m.radius) continue;
      if (Math.abs(m.y + m.height * 0.5 - w.y) > m.height * 0.5 + 0.9 * w.k) continue;
      w.seen.add(m); hit(w, m, b);
    }
    if (b >= w.reach) { st.list.splice(i, 1); end?.(w); }
  }
}
