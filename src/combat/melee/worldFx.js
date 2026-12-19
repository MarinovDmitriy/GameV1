// World-space blade feedback (Blade style II): noir ichor + white sparks on every cut, slash marks across the body,
// heavy / dash / plunge / X-cut / rift effects, lifesteal wisps, and the hitstop clock (world time freeze).
// Spread into main's combatFx: ...makeMeleeWorldFx({ fx, vm, hud, getPlayer, eye, project }).
import { makeHealFx } from './healFx.js';

const RED = 0xff1e3c, WHITE = 0xffffff, DEEP = 0x8a0a1c;

export function makeMeleeWorldFx({ fx, vm, hud, getPlayer, eye, project }) {
  const heal = makeHealFx();
  const hs = { delay: 0, t: 0 };
  const slashMark = (m, dirX, k) => {   // a bright diagonal cut line across the body, plus blood spray
    const y = m.y + m.height * 0.6, r = Math.max(0.5, m.radius * 1.4) * k, a = Math.random() * 0.8 - 0.4 + (dirX > 0 ? 0.6 : -0.6);
    const ex = eye.x - m.x, ez = eye.z - m.z, L = Math.hypot(ex, ez) || 1, px = -ez / L, pz = ex / L;   // screen-right on the body
    const x0 = m.x + ex / L * m.radius, z0 = m.z + ez / L * m.radius;
    fx.line(x0 - px * r * Math.cos(a), y - r * Math.sin(a), z0 - pz * r * Math.cos(a), x0 + px * r * Math.cos(a), y + r * Math.sin(a), z0 + pz * r * Math.cos(a), WHITE, 0.12);
    fx.line(x0 - px * r * Math.cos(a) * 0.8, y - r * Math.sin(a) * 0.8 - 0.03, z0 - pz * r * Math.cos(a) * 0.8, x0 + px * r * Math.cos(a) * 0.8, y + r * Math.sin(a) * 0.8 - 0.03, z0 + pz * r * Math.cos(a) * 0.8, RED, 0.22);
    for (let i = 0; i < 7 * k; i++) {
      const s = 2 + Math.random() * 4;
      fx.emit(x0, y, z0, (px * dirX * -1 + (Math.random() - 0.5)) * s, 1 + Math.random() * 3, (pz * dirX * -1 + (Math.random() - 0.5)) * s, 0.09 + Math.random() * 0.08, i % 4 ? DEEP : RED, 0.45 + Math.random() * 0.3, { g: -16, drag: 1.5, a: 0.95 });
    }
    fx.sparks(x0, y, z0, i2c(k), 3 + Math.round(3 * k), 6);
  };
  const i2c = (k) => (k > 1 ? 0xffe0e0 : WHITE);
  return {
    // combat -> viewmodel animation + world hit feedback
    melee(info) {
      vm.melee?.strike(info);
      if (info.hits?.length) {
        const dirX = info.combo % 2 ? -1 : 1, k = info.fin || info.heavy || info.mode === 'plungeLand' ? 1.6 : info.mode === 'dash' ? 1.3 : 1;
        for (const m of info.hits.slice(0, 10)) slashMark(m, dirX, k);
      }
      if (info.mode === 'dash' && info.seg) {   // a pale streak along the cut path
        const s = info.seg, y = (getPlayer()?.y ?? 0) + 1.1;
        fx.line(s.x0, y, s.z0, s.x1, y, s.z1, 0xffe8ec, 0.25); fx.line(s.x0, y - 0.05, s.z0, s.x1, y - 0.05, s.z1, RED, 0.35);
        for (let i = 0; i <= 10; i++) { const t = i / 10; fx.emit(s.x0 + (s.x1 - s.x0) * t, y, s.z0 + (s.z1 - s.z0) * t, 0, 0.4, 0, 0.35, i % 2 ? RED : WHITE, 0.3, { a: 0.8 }); }
      }
      if (info.mode === 'heavy' || info.mode === 'dash') { const p = getPlayer(); if (p) p.fovKick = Math.max(p.fovKick, info.mode === 'dash' ? 6 : 4); }
    },
    charge(k) { vm.melee?.setCharge(k); },
    heavy(x, y, z, fx0, fz0, range, h) {
      if (h.kind === 'spin') { fx.ring(x, y + 0.9, z, range * 0.5, 0xffe0e6, 0.25, 2.2); fx.ring(x, y + 0.15, z, 1, RED, 0.4, range * 1.4); }
      else {
        const L = h.line ?? 6;
        for (let k = 1; k <= 10; k++) { const t = k / 10; fx.emit(x + fx0 * L * t, y + 0.15, z + fz0 * L * t, 0, 2 + Math.random() * 2, 0, 0.35, k % 2 ? RED : WHITE, 0.4, { g: -8, a: 0.9 }); }
        fx.line(x, y + 0.08, z, x + fx0 * L, y + 0.08, z + fz0 * L, RED, 0.5); fx.ring(x + fx0 * 2.5, y + 0.1, z + fz0 * 2.5, 1, 0xffd0d6, 0.35, 3);
      }
      hud.hitmarker(true);
    },
    plunge(x, y, z, r) {
      fx.ring(x, y + 0.08, z, r * 0.2, WHITE, 0.25, 5); fx.ring(x, y + 0.06, z, r * 0.3, RED, 0.45, 3.5);
      for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; fx.emit(x, y + 0.2, z, Math.cos(a) * r * 2.4, 2 + Math.random() * 4, Math.sin(a) * r * 2.4, 0.2, i % 3 ? 0x2a2026 : RED, 0.5, { drag: 2.5, g: -14, a: 0.9 }); }
      const p = getPlayer(); if (p) { p.fovKick = Math.max(p.fovKick, 7); p.landKick = Math.max(p.landKick ?? 0, 0.12); }
    },
    xcut(x, y, z, fx0, fz0, L) {   // Gemini Edge: two crossing white/gold slashes along the blink line
      const px = -fz0, pz = fx0;
      for (let k = 0; k < 4; k++) {
        const t = (k + 0.5) / 4, cx = x + fx0 * L * t, cz = z + fz0 * L * t, s = 1.3;
        fx.line(cx - px * s, y + s, cz - pz * s, cx + px * s, y - s, cz + pz * s, 0xe8eeff, 0.3);
        fx.line(cx + px * s, y + s, cz + pz * s, cx - px * s, y - s, cz - pz * s, 0xffb040, 0.3);
        fx.emit(cx, y, cz, 0, 0, 0, 0.9, WHITE, 0.18, { a: 0.9 });
      }
      hud.hitmarker(true);
    },
    rift(x, y, z, fx0, fz0, L, cx, cz, r) {   // Nocturne LAST RITES: the ground splits and crimson blades erupt along it
      for (let k = 0; k <= 16; k++) {
        const t = k / 16, bx = x + fx0 * L * t, bz = z + fz0 * L * t;
        fx.line(bx, y + 0.05, bz, bx + (Math.random() - 0.5) * 0.4, y + 1.2 + Math.random() * 1.6, bz + (Math.random() - 0.5) * 0.4, k % 3 ? RED : 0xffd890, 0.35 + t * 0.2);
        fx.emit(bx, y + 0.3, bz, 0, 3 + Math.random() * 3, 0, 0.4, k % 2 ? RED : 0x1a0a10, 0.6, { g: -10, a: 0.9 });
      }
      fx.ring(cx, y + 0.1, cz, r * 0.2, 0xffd890, 0.3, 5); fx.ring(cx, y + 0.08, cz, r * 0.25, RED, 0.5, 4); fx.blast(cx, y + 0.6, cz, r * 0.5, RED);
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
