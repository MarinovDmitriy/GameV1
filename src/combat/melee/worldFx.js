// World-space blade feedback (Blade style II): blood thrown along the cut, crescents through the body,
// heavy / dash / plunge / X-cut / rift effects, lifesteal wisps, and the hitstop clock (world time freeze).
// Spread into main's combatFx: ...makeMeleeWorldFx({ fx, vm, hud, getPlayer, eye, project }).
import { makeHealFx } from './healFx.js';

const RED = 0xff1e3c, DEEP = 0x8a0a1c;

export function makeMeleeWorldFx({ fx, vm, hud, getPlayer, eye, project }) {
  const heal = makeHealFx();
  const hs = { delay: 0, t: 0 };
  // Everything a blade does is matter: arcs of blood with a body (fx.im), pools, cracked floors. No flat lines.
  const wound = (x, y, z, dx, dz, r, tilt, flip, life = 0.34, c = 0xb80c1c) => {   // a crescent whose rim passes through (x, y, z), swung along (dx, dz)
    fx.im.arc(x - dx * r * 0.92, y, z - dz * r * 0.92, Math.atan2(dx, dz), r, c, life, 1, tilt, flip, 0.72);
  };
  const slashMark = (m, dirX, k) => {
    const y = m.y + m.height * 0.6, r = Math.max(0.9, m.radius * 2.1) * k, dx = m.x - eye.x, dz = m.z - eye.z, L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L;
    const x0 = m.x - ux * m.radius * 0.8, z0 = m.z - uz * m.radius * 0.8, px = uz, pz = -ux;
    wound(x0, y, z0, ux, uz, r, 0.35 + Math.random() * 0.65, dirX > 0 ? 1 : -1);
    fx.im.splash(x0 + px * dirX * r * 0.35, y + 0.1, z0 + pz * dirX * r * 0.35, 0.42 * r, 0x8a0812, 0.42, 0);
    if (k > 1.2) fx.im.crack(m.x + ux * 0.5, m.y, m.z + uz * 0.5, 0.7 * k, 0x6a0610, 5, 1);
    for (let i = 0; i < 6 * k; i++) {
      const s = 2 + Math.random() * 4.5;
      fx.emit(x0, y, z0, (px * dirX + (Math.random() - 0.5)) * s, 1 + Math.random() * 3, (pz * dirX + (Math.random() - 0.5)) * s, 0.05 + Math.random() * 0.07, i % 4 ? DEEP : 0xb01020, 0.45 + Math.random() * 0.3, { g: -16, drag: 1.5, a: 1 });
    }
  };
  return {
    // combat -> viewmodel animation + world hit feedback
    meleeSend(info) { const t = vm.melee?.strike(info) || undefined; info.falls = /^(hatchet|guillotine)$/.test(vm.melee?.cut ?? ''); return t; },
    /** The flying sword came down from above: the floor breaks under it, dust and stone go up. All dark. */
    swordFall(x, y, z, big) {
      const r = big ? 2.4 : 1.6; fx.im.crack(x, y, z, r, 0x3a060c, big ? 3 : 2, 1); fx.im.splash(x, y + 0.5, z, r * 0.9, 0x4a060c, 0.45, 0); fx.ring(x, y + 0.08, z, 0.5, 0x2a1214, 0.4, r * 2.2);
      for (let i = 0; i < (big ? 18 : 11); i++) { const a = i * 2.4, v = 2 + (i % 4); fx.emit(x, y + 0.15, z, Math.cos(a) * v, 3 + (i % 5), Math.sin(a) * v, 0.16 + 0.05 * (i % 3), i % 3 ? 0x2c2226 : 0x5a0a12, 0.6, { drag: 1.6, g: -15, a: 0.9 }); }
    },
    melee(info) {
      if (!info.landed) vm.melee?.strike(info); vm.jolt?.(info.hits?.length ? 1.2 : 0.7);
      if (info.hits?.length) {
        const dirX = info.combo % 2 ? -1 : 1, k = info.fin || info.heavy || info.mode === 'plungeLand' ? 1.6 : info.mode === 'dash' ? 1.3 : 1;
        for (const m of info.hits.slice(0, 10)) slashMark(m, dirX, k);
      }
      if (info.mode === 'dash' && info.seg) {   // the path of the cut hangs in the air as torn crescents
        const s = info.seg, y = (getPlayer()?.y ?? 0) + 1.1, dx = s.x1 - s.x0, dz = s.z1 - s.z0, L = Math.hypot(dx, dz) || 1, n = Math.max(2, Math.round(L / 1.8));
        for (let i = 0; i < n; i++) { const t = (i + 0.7) / n; wound(s.x0 + dx * t, y, s.z0 + dz * t, dx / L, dz / L, 1.5, i % 2 ? 0.25 : -0.3, i % 2 ? 1 : -1, 0.4); }
      }
      if (info.mode === 'heavy' || info.mode === 'dash') { const p = getPlayer(); if (p) p.fovKick = Math.max(p.fovKick, info.mode === 'dash' ? 6 : 4); }
    },
    charge(k) { vm.melee?.setCharge(k); },
    heavy(x, y, z, fx0, fz0, range, h) {
      if (h.kind === 'spin') { for (let i = 0; i < 3; i++) { const a = i * 2.094 + Math.random(); fx.im.arc(x, y + 0.9, z, a, range, 0xb80c1c, 0.42, 1, (Math.random() - 0.5) * 0.3, 1, 0.7); } fx.im.wall(x, y, z, 0.8, range * 1.15, 0.9, 0x8a0812, 0.5, 0.9); }
      else {
        const L = h.line ?? 6, n = Math.round(L / 1.6), yaw = Math.atan2(fx0, fz0);
        fx.im.arc(x, y + 1.1, z, yaw, 3.4, 0xc01020, 0.4, 1, 1.35, 1, 0.7);
        for (let k = 1; k <= n; k++) { const t = k / n; fx.im.crack(x + fx0 * L * t, y, z + fz0 * L * t, 1.5, 0xff2a18, 1.2); fx.im.wall(x + fx0 * L * t, y, z + fz0 * L * t, 0.2, 1.0, 1.7 - t * 0.6, 0x9a0a16, 0.4 + 0.15 * t, 0.9); }
      }
      hud.hitmarker(true);
    },
    plunge(x, y, z, r, w) {
      fx.im.crack(x, y, z, r * 1.05, 0xff3018, 2); fx.im.wall(x, y, z, 0.6, r, 2.1, 0x9a0a16, 0.6, 0.92); fx.im.wall(x, y, z, 0.3, r * 0.6, 1.2, 0x2a2024, 0.7, 1);
      const p = getPlayer(); if (p) { p.fovKick = Math.max(p.fovKick, 7); p.landKick = Math.max(p.landKick ?? 0, 0.12); }
    },
    xcut(x, y, z, fx0, fz0, L) {   // Gemini Edge: the line it blinked through opens in two sheets of blood that shear past each other
      const n = 3, yaw = Math.atan2(fx0, fz0);
      for (let k = 0; k < n; k++) {
        const t = (k + 0.6) / n, cx = x + fx0 * L * t, cz = z + fz0 * L * t, r = 2.7;
        fx.im.arc(cx - fx0 * r * 0.8, y + 0.1, cz - fz0 * r * 0.8, yaw, r, 0xc80e20, 0.42 + k * 0.05, 1, 0.75, 1, 0.75);
        fx.im.arc(cx - fx0 * r * 0.55, y + 0.1, cz - fz0 * r * 0.55, yaw, r * 0.92, 0x6a0612, 0.55 + k * 0.05, 1, 0.95, -1, 0.95);
        fx.im.crack(cx, y - 1.2, cz, 1.6, 0x6a0610, 5, 1); fx.im.splash(cx, y, cz, 1.3, 0x8a0812, 0.5, 0);
      }
      fx.im.wall(x + fx0 * L * 0.55, y - 1.2, z + fz0 * L * 0.55, 0.4, 3.2, 1.6, 0x9a0a16, 0.55, 0.92);
      hud.hitmarker(true);
    },
    rift(x, y, z, fx0, fz0, L, cx, cz, r) {   // Nocturne LAST RITES: the ground splits and blades of blood stand up out of it
      const n = Math.round(L / 1.7);
      for (let k = 0; k <= n; k++) { const t = k / n, bx = x + fx0 * L * t, bz = z + fz0 * L * t; fx.im.crack(bx, y, bz, 1.9, 0xff2a14, 2.4); fx.im.wall(bx, y, bz, 0.15, 0.9 + Math.random() * 0.4, 2.4 + Math.random() * 1.8, k % 3 ? 0xa80a18 : 0xd84018, 0.5 + t * 0.25, 0.8); }
      fx.im.wall(cx, y, cz, 0.6, r, 3.4, 0xb00c1a, 0.75, 0.88); fx.im.crack(cx, y, cz, r, 0xff3a18, 2.8); fx.im.ball(cx, y + 0.8, cz, 0.6, r * 0.55, 0xc01020, 0.5, 0.6);
      const p = getPlayer(); if (p) p.fovKick = Math.max(p.fovKick, 8);
    },
    leech(amount, x, y, z) {
      const s = project(x, y, z); if (!s.vis) return;
      heal.spawn(amount, s.x, s.y);
      fx.emit(x, y, z, 0, 1.5, 0, 0.3, RED, 0.35, { a: 0.8 });
    },
    // hitstop: freeze the world for ms, starting when the blade connects (the viewmodel reports the delay)
    hitstop(ms) {
      const d = vm.melee?.hitstop(ms) ?? 0;
      if (hs.t <= 0 || ms / 1000 > hs.t) { hs.delay = d; hs.t = ms / 1000; }
    },
    /** advance the hitstop clock (real dt); returns the world time multiplier */
    hitstopTick(dt) {
      if (hs.t <= 0) return 1;
      if (hs.delay > 0) { hs.delay -= dt; return 1; }
      hs.t -= dt; return hs.t > 0 ? 0.05 : 1;
    },
  };
}
