// Binary packets for co-op (pure, unit-tested).
//   SNAP (host → client, 20 Hz): world time, stage, boss animation state and every live enemy (14 B each).
//   POSE (both ways, 20 Hz): the sender's player.
import { skinsOf } from '../progression/skins.js';
import { coatByte, coatOf } from '../progression/wardrobe.js';
import { handsByte, handsOf } from '../progression/hands.js';
import { WEAPONS } from '../data/weapons.js';
const WID = Object.keys(WEAPONS);
export const PK_SNAP = 1, PK_POSE = 2;
export const STATES = ['spawn', 'move', 'windup', 'recover', 'dead'];
const ST = Object.fromEntries(STATES.map((s, i) => [s, i]));
const q = (v) => Math.max(-32767, Math.min(32767, Math.round(v * 100)));
const yaw8 = (a) => Math.round((((a % 6.283185) + 6.283185) % 6.283185) / 6.283185 * 255);
const unyaw = (b) => (b / 255) * 6.283185;
const MOB_B = 14, HEAD_B = 1 + 4 + 1 + 1 + 1 + 2, BOSS_B = 1 + 1 + 2 + 1 + 4 + 4;

// mobs: iterable of entities; boss: {phase, move index, mt, intro, glaiveOut, cx, cz} or null
export function encodeSnap(t, stage, dark, mobs, boss, flags = 0) {
  let n = 0; for (const m of mobs) if (m.active) n++;
  const buf = new ArrayBuffer(HEAD_B + (boss ? BOSS_B : 0) + n * (MOB_B + 6)), v = new DataView(buf);
  let o = 0;
  v.setUint8(o, PK_SNAP); o += 1; v.setFloat32(o, t); o += 4; v.setUint8(o, Math.min(255, stage)); o += 1;
  v.setUint8(o, Math.round(Math.max(0, Math.min(1, dark)) * 255)); o += 1;
  v.setUint8(o, (boss ? 1 : 0) | (flags << 1)); o += 1; v.setUint16(o, n); o += 2;
  if (boss) {
    v.setUint8(o, boss.phase); o += 1; v.setUint8(o, boss.move + 1); o += 1; v.setUint16(o, Math.min(65535, Math.round(boss.mt * 100))); o += 2;
    v.setUint8(o, Math.round(Math.max(0, Math.min(2.55, boss.intro)) * 100) | 0); o += 1;
    v.setInt16(o, q(boss.cx)); o += 2; v.setInt16(o, q(boss.cz)); o += 2;
    v.setUint8(o, boss.glaiveOut ? 1 : 0); o += 1; o += 3;   // reserved
  }
  for (const m of mobs) {
    if (!m.active) continue;
    v.setUint16(o, m.i); v.setInt16(o + 2, q(m.x)); v.setInt16(o + 4, q(m.y)); v.setInt16(o + 6, q(m.z));
    v.setUint8(o + 8, yaw8(m.yaw)); v.setUint8(o + 9, ST[m.state] ?? 1);
    v.setUint16(o + 10, Math.round(Math.max(0, Math.min(1, m.hp / (m.maxHp || 1))) * 65535));
    v.setUint8(o + 12, Math.round(Math.max(0, Math.min(1, m.shieldMax ? m.shield / m.shieldMax : 0)) * 255));
    const aim = m.type === 'acolyte' && m.state === 'windup';
    v.setUint8(o + 13, (m.hidden ? 1 : 0) | (m.invuln ? 2 : 0) | (m.hitFlash > 0.5 ? 4 : 0) | (aim ? 8 : 0));
    o += MOB_B;
    if (aim) { v.setInt16(o, q(m.aimX)); v.setInt16(o + 2, q(m.aimY)); v.setInt16(o + 4, q(m.aimZ)); o += 6; }
  }
  return buf.slice(0, o);
}

export function decodeSnap(buf) {
  const v = new DataView(buf); let o = 1;
  const t = v.getFloat32(o); o += 4; const stage = v.getUint8(o); o += 1; const dark = v.getUint8(o) / 255; o += 1;
  const fl = v.getUint8(o); o += 1; const n = v.getUint16(o); o += 2;
  let boss = null;
  if (fl & 1) {
    boss = { phase: v.getUint8(o), move: v.getUint8(o + 1) - 1, mt: v.getUint16(o + 2) / 100, intro: v.getUint8(o + 4) / 100,
      cx: v.getInt16(o + 5) / 100, cz: v.getInt16(o + 7) / 100, glaiveOut: !!v.getUint8(o + 9) };
    o += BOSS_B;
  }
  const mobs = [];
  for (let k = 0; k < n; k++) {
    const f = v.getUint8(o + 13);
    const e = { i: v.getUint16(o), x: v.getInt16(o + 2) / 100, y: v.getInt16(o + 4) / 100, z: v.getInt16(o + 6) / 100, yaw: unyaw(v.getUint8(o + 8)),
      state: STATES[v.getUint8(o + 9)] ?? 'move', hpK: v.getUint16(o + 10) / 65535, shieldK: v.getUint8(o + 12) / 255,
      hidden: !!(f & 1), invuln: !!(f & 2), flash: !!(f & 4) };
    o += MOB_B;
    if (f & 8) { e.aimX = v.getInt16(o) / 100; e.aimY = v.getInt16(o + 2) / 100; e.aimZ = v.getInt16(o + 4) / 100; o += 6; }
    mobs.push(e);
  }
  return { t, stage, dark, flags: fl >> 1, boss, mobs };
}

// POSE: x y z yaw pitch (f32), hp fraction, flags (alive, firing, on ground, dashing, Sandevistan, looking the weapon over, weapon art: flips with every call),
// then for the partner's animation: weapon, attack counter, skill counter (both wrap at 256); then its skin, the coat and the hands. Shorter poses of older builds still decode.
export function encodePose(p) {
  const buf = new ArrayBuffer(29), v = new DataView(buf);
  v.setUint8(0, PK_POSE); v.setFloat32(1, p.x); v.setFloat32(5, p.y); v.setFloat32(9, p.z); v.setFloat32(13, p.yaw); v.setFloat32(17, p.pitch);
  v.setUint8(21, Math.round(Math.max(0, Math.min(1, p.hpK)) * 255)); v.setUint8(22, (p.alive ? 1 : 0) | (p.firing ? 2 : 0) | (p.onGround !== false ? 4 : 0) | (p.dashing ? 8 : 0) | (p.sande ? 16 : 0) | (p.look ? 32 : 0) | (p.art ? 64 : 0) | (p.hunt ? 128 : 0));
  v.setUint8(23, WID.indexOf(p.weapon) + 1); v.setUint8(24, (p.act ?? 0) & 255); v.setUint8(25, (p.cast ?? 0) & 255);
  v.setUint8(26, p.skin ? skinsOf(p.weapon).findIndex((s) => s.id === p.skin) + 1 : 0); v.setUint8(27, coatByte(p.coat)); v.setUint8(28, handsByte(p.hands));
  return buf;
}
export function decodePose(buf) {
  const v = new DataView(buf), f = v.getUint8(22), ext = v.byteLength >= 26;
  const wp = ext ? WID[v.getUint8(23) - 1] : undefined, more = v.byteLength >= 28;
  return { skin: more && wp ? skinsOf(wp)[v.getUint8(26) - 1]?.id ?? null : null, coat: more ? coatOf(v.getUint8(27)) : null, hands: v.byteLength >= 29 ? handsOf(v.getUint8(28)) : null, x: v.getFloat32(1), y: v.getFloat32(5), z: v.getFloat32(9), yaw: v.getFloat32(13), pitch: v.getFloat32(17), hpK: v.getUint8(21) / 255, alive: !!(f & 1), firing: !!(f & 2),
    onGround: ext ? !!(f & 4) : true, dashing: !!(f & 8), sande: !!(f & 16), look: !!(f & 32), art: !!(f & 64), hunt: !!(f & 128), weapon: wp, act: ext ? v.getUint8(24) : 0, cast: ext ? v.getUint8(25) : 0 };
}
