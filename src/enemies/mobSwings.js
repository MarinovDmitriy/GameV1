// What a monster's blow looks like. Reads state changes only, so host, client and solo all draw the same thing.
const LOOK = {
  ghoul: { arc: 0, r: 1.9, c: 0xff3a30, h: 0.62 }, imp: { arc: 0, r: 1.35, c: 0xff6a2a, h: 0.6 }, flayed: { arc: 0, r: 2.3, c: 0xff2038, h: 0.62, twice: true },
  shieldbearer: { bash: true, r: 2.6, c: 0xcfd6e6, h: 0.5 }, champion: { arc: 1, r: 4.0, c: 0xffb070, h: 0.45, tilt: 0.12 },
  juggernaut: { slam: 3.6, c: 0xff7a30 }, warden: { slam: 5, c: 0xffc070 },
  weeper: { cast: 0xff6a24, h: 0.5 },
  acolyte: { cast: 0xc01030, h: 0.8 }, priest: { cast: 0x7ad85a, h: 0.75 }, wraith: { dive: true, c: 0xcfd8ff, h: 0.55 },
};
export function makeMobSwings(im, fx) {
  const last = [];
  return {
    reset() { last.length = 0; },
    update(dt, mobs, P) {
      for (const m of mobs.list) {
        const was = last[m.i]; last[m.i] = m.active ? m.state : '';
        if (!m.active || m.custom || m.boss || m.hidden) continue;
        const L = LOOK[m.type]; if (!L) continue;
        if ((m.x - P.x) ** 2 + (m.z - P.z) ** 2 > 45 * 45) continue;
        const h = m.height ?? 2, sx = Math.sin(m.yaw), sz = Math.cos(m.yaw), y = m.y + h * (L.h ?? 0.5), size = h / 1.9;
        if (m.state === 'windup') {
          if (was !== 'windup') { if (!L.cast && !L.slam) im.splash(m.x + sx * 0.5 + sz * 0.45, y + h * 0.18, m.z + sz * 0.5 - sx * 0.45, 0.55 + 0.12 * h, L.c, 0.28, 1); }   // a glint on the raised hand: the blow is coming
          else if (L.cast && Math.random() < dt * 26) { const a = Math.random() * 6.283, r = 1.1; fx.emit(m.x + sx * 0.6 + Math.cos(a) * r, m.y + h * L.h + Math.sin(a) * r, m.z + sz * 0.6, -Math.cos(a) * r * 3, -Math.sin(a) * r * 3, 0, 0.16, L.cast, 0.32, { a: 1 }); }
        } else if (was === 'windup' && m.state === 'recover') {
          if (L.arc !== undefined) {
            const f = m.i % 2 ? 1 : -1; im.arc(m.x - sx * 0.2, y, m.z - sz * 0.2, m.yaw, L.r * Math.max(1, size * 0.8), L.c, L.arc ? 0.36 : 0.3, L.arc, L.tilt ?? 0.75, f);
            if (L.twice) im.arc(m.x - sx * 0.2, y, m.z - sz * 0.2, m.yaw, L.r * 0.9, L.c, 0.34, 0, 0.75, -f);
            if (L.arc) { im.crack(m.x + sx * 2, m.y, m.z + sz * 2, 1.8, L.c, 1.2); im.wall(m.x + sx * 2, m.y, m.z + sz * 2, 0.3, 1.8, 0.7, 0x9a8c7c, 0.4, 0.42); }
          } else if (L.bash) { im.splash(m.x + sx * 1.5, y, m.z + sz * 1.5, 1.3, L.c, 0.3, 2); im.splash(m.x + sx * 1.5, y, m.z + sz * 1.5, 0.9, L.c, 0.2, 1); }
          else if (L.cast) { im.splash(m.x + sx * 0.7, m.y + h * L.h, m.z + sz * 0.7, 1.1, L.cast, 0.25, 1); im.ball(m.x + sx * 0.7, m.y + h * L.h, m.z + sz * 0.7, 0.2, 0.75, L.cast, 0.3, 0); }
          else if (L.dive) im.arc(m.x, y, m.z, m.yaw, 2.2, L.c, 0.4, 1, 1.3, m.i % 2 ? 1 : -1, 0.1);
        }
        if (L.dive && m.diving && Math.random() < dt * 40) fx.emit(m.x - sx * 0.5, y, m.z - sz * 0.5, 0, 0.3, 0, 0.5, L.c, 0.4, { a: 0.45, grow: 0.8, drag: 1 });
      }
    },
  };
}
