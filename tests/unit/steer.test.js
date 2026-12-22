import test from 'node:test';
import assert from 'node:assert/strict';
import { sidestep } from '../../src/enemies/steer.js';

// a straight-line pursuer against a free-standing wall x ∈ [-w, w] at z = 0; the goal is behind it
function chase(w, x0, i) {
  const m = { i, x: x0, z: 6, y: 0, stuck: 0 }, dt = 1 / 30, sp = 5;
  for (let t = 0; t < 40; t += dt) {
    const dx = -m.x, dz = -8 - m.z, d = Math.hypot(dx, dz); if (d < 1.5) return t;
    let nx = dx / d, nz = dz / d; const s = sidestep(m, nx, nz, d, 0, 1.5, dt); if (s) [nx, nz] = s;
    assert.ok(Number.isFinite(nx) && Number.isFinite(nz));
    const ox = m.x, oz = m.z; m.x += nx * sp * dt; m.z += nz * sp * dt;
    if (Math.abs(m.x) < w && Math.abs(m.z) < 0.5) { if (Math.abs(ox) < w) m.z = oz; else m.x = ox; }
    m.stuck = Math.hypot(m.x - ox, m.z - oz) / dt < sp * 0.25 ? m.stuck + dt : Math.max(0, m.stuck - dt);
  }
  return Infinity;
}
test('mobs walk around free-standing walls from any side', () => {
  for (const w of [2, 5, 9]) for (const x0 of [-3, 0, 0.7, 4]) for (const i of [0, 1]) assert.ok(chase(w, x0, i) < 40, `wall ${w}, from ${x0}, mob ${i}`);
});
test('no sidestepping next to the player or while moving freely', () => {
  assert.equal(sidestep({ i: 0, y: 0, stuck: 1 }, 1, 0, 2, 0, 1.5, 0.03), null);
  assert.equal(sidestep({ i: 0, y: 0, stuck: 0 }, 1, 0, 20, 0, 1.5, 0.03), null);
});
