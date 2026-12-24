// Prop geometry factories. Each returns { materialKey: mergedGeometry } in local space (y = 0 on the floor),
// authored from primitives with parts(). Material keys: stone, dark, wood, iron, gold, bronze, bone, wax, ice, cloth.
// Callers place them with kit.place(prop, mats, matrix) — every copy is merged into its material's single draw call.
import * as THREE from 'three';
import { M, parts } from './kit.js';

const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const C = (rt, rb, h, s = 8, open = false) => new THREE.CylinderGeometry(rt, rb, h, s, 1, open);
const S = (r, w = 8, h = 6) => new THREE.SphereGeometry(r, w, h);
const T = (r, t, rs = 6, ts = 16, arc = Math.PI * 2) => new THREE.TorusGeometry(r, t, rs, ts, arc);
const lathe = (pts, seg = 16) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);
const flat = (g) => { const n = g.index ? g.toNonIndexed() : g; n.computeVertexNormals(); if (n !== g) g.dispose(); return n; };

// ---------------------------------------------------------------- shared
export function candle(h = 0.4) { return { wax: parts([[C(0.06, 0.07, h, 6), M(0, h / 2, 0)]]) }; }

// Wooden pew (len along X), 0.95 m seat back, end panels with pointed tops.
export function pew(len = 4, broken = false) {
  const p = [[B(len, 0.08, 0.5), M(0, 0.48, 0)], [B(len, 0.6, 0.06), M(0, 0.82, -0.24, 0, 1, 1, 1, -0.12)], [B(len - 0.2, 0.06, 0.06), M(0, 0.2, 0.15)]];
  for (const sx of broken ? [-1] : [-1, 1]) {
    const sh = new THREE.Shape(); sh.moveTo(-0.3, 0); sh.lineTo(0.3, 0); sh.lineTo(0.3, 0.95); sh.lineTo(0, 1.2); sh.lineTo(-0.3, 0.95); sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.08, bevelEnabled: false }); p.push([g, M(sx * len / 2, 0, 0.0, Math.PI / 2)]);
  }
  return { wood: parts(p) };
}
export function lectern() {
  return {
    wood: parts([[C(0.1, 0.14, 1.1, 6), M(0, 0.55, 0)], [B(0.7, 0.08, 0.5), M(0, 1.15, 0, 0, 1, 1, 1, 0.45)], [C(0.35, 0.4, 0.1, 6), M(0, 0.05, 0)]]),
    bone: parts([[B(0.56, 0.06, 0.4), M(0, 1.22, 0.02, 0, 1, 1, 1, 0.45)]]),
    dark: parts([[B(0.04, 0.07, 0.42), M(0, 1.25, 0.02, 0, 1, 1, 1, 0.45)]]),
  };
}
// Floor candelabrum (iron, 5 cups). Returns geometry + local candle tips.
export function candelabrum(h = 2.2) {
  const p = [[C(0.05, 0.06, h, 6), M(0, h / 2, 0)], [C(0.32, 0.36, 0.08, 6), M(0, 0.04, 0)]];
  for (let k = 0; k < 3; k++) p.push([B(0.05, 0.05, 0.55), M(Math.cos(k * 2.09) * 0.2, 0.12, Math.sin(k * 2.09) * 0.2, -k * 2.09 + Math.PI / 2, 1, 1, 1, 0.4)]);
  p.push([B(1.1, 0.05, 0.05), M(0, h - 0.25, 0)], [B(0.05, 0.05, 1.1), M(0, h - 0.25, 0)]);
  const tips = [[0, h + 0.05, 0], [0.55, h - 0.1, 0], [-0.55, h - 0.1, 0], [0, h - 0.1, 0.55], [0, h - 0.1, -0.55]];
  for (const [x, y, z] of tips) p.push([C(0.08, 0.05, 0.08, 6), M(x, y - 0.06, z)]);
  return { iron: parts(p), wax: parts(tips.map(([x, y, z]) => [C(0.04, 0.045, 0.22, 5), M(x, y + 0.08, z)])), tips: tips.map(([x, y, z]) => [x, y + 0.25, z]) };
}
// Hanging iron chandelier ring (radius r) with chains to the vault; tips = candle flame positions (local).
export function chandelier(r = 2.2, chainLen = 8, n = 10) {
  const p = [[T(r, 0.07, 5, 24), M(0, 0, 0, 0, 1, 1, 1, Math.PI / 2)], [T(r * 0.55, 0.05, 5, 18), M(0, 0.5, 0, 0, 1, 1, 1, Math.PI / 2)], [C(0.1, 0.18, 0.7, 6), M(0, 0.25, 0)]];
  for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI * 2; p.push([B(0.04, chainLen, 0.04), M(Math.cos(a) * r * 0.3, chainLen / 2 + 0.3, Math.sin(a) * r * 0.3, 0, 1, 1, 1, Math.cos(a) * 0.12, -Math.sin(a) * 0.12)]); }
  const tips = [];
  for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r; p.push([C(0.09, 0.05, 0.1, 6), M(x, 0.08, z)]); tips.push([x, 0.42, z]); }
  return { iron: parts(p), wax: parts(tips.map(([x, , z]) => [C(0.045, 0.05, 0.28, 5), M(x, 0.25, z)])), tips };
}
// Hexagonal coffin; open = lid shifted aside
export function coffin(open = false) {
  const sh = new THREE.Shape(); sh.moveTo(0, -1); sh.lineTo(0.32, -0.95); sh.lineTo(0.38, 0.45); sh.lineTo(0.22, 1); sh.lineTo(-0.22, 1); sh.lineTo(-0.38, 0.45); sh.lineTo(-0.32, -0.95); sh.closePath();
  const body = new THREE.ExtrudeGeometry(sh, { depth: 0.45, bevelEnabled: false }), lid = new THREE.ExtrudeGeometry(sh, { depth: 0.07, bevelEnabled: false });
  const out = { wood: parts([[body, M(0, 0, 0, 0, 1, 1, 1, -Math.PI / 2)], [lid, open ? M(0.35, 0.47, 0.2, 0.35, 1, 1, 1, -Math.PI / 2 + 0.05, 0.25) : M(0, 0.45, 0, 0, 1, 1, 1, -Math.PI / 2)]]) };
  out.iron = parts([[B(0.06, 0.02, 0.5), M(0, open ? 0.6 : 0.53, -0.1, open ? 0.35 : 0)], [B(0.3, 0.02, 0.06), M(0, open ? 0.6 : 0.53, 0.05, open ? 0.35 : 0)]]);
  return out;
}
// Stone sarcophagus with a lying effigy (w along X)
export function sarcophagus(w = 2.6, d = 1.3) {
  return {
    stone: parts([[B(w, 0.9, d), M(0, 0.45, 0)], [B(w * 0.82, 0.2, d * 0.7), M(0, 1.2, 0)], [S(0.2, 7, 5), M(w * 0.3, 1.38, 0)], [B(w * 0.5, 0.16, d * 0.42), M(-0.05, 1.37, 0)], [C(0.1, 0.06, 0.4, 5), M(-w * 0.36, 1.35, 0.12, 0, 1, 1, 1, 0, Math.PI / 2)], [C(0.1, 0.06, 0.4, 5), M(-w * 0.36, 1.35, -0.12, 0, 1, 1, 1, 0, Math.PI / 2)]]),
    dark: parts([[B(w + 0.2, 0.2, d + 0.2), M(0, 1.0, 0)], [B(w + 0.1, 0.12, d + 0.1), M(0, 0.06, 0)]]),
  };
}
// Hanging / standing iron cage; skeleton optional
export function cage(h = 2.4, r = 0.8, hanging = true, chain = 6, skel = true) {
  const p = [[T(r, 0.05, 4, 16), M(0, 0.05, 0, 0, 1, 1, 1, Math.PI / 2)], [T(r, 0.05, 4, 16), M(0, h, 0, 0, 1, 1, 1, Math.PI / 2)], [C(0.05, r * 0.95, 0.5, 8, true), M(0, h + 0.25, 0)], [C(r, r, 0.06, 10), M(0, 0.03, 0)]];
  for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; p.push([B(0.04, h, 0.04), M(Math.cos(a) * r, h / 2, Math.sin(a) * r)]); }
  if (hanging) p.push([B(0.05, chain, 0.05), M(0, h + 0.5 + chain / 2, 0)]);
  const out = { iron: parts(p) };
  if (skel) out.bone = parts([[S(0.15, 7, 5), M(0.1, 0.35, 0.1)], [C(0.04, 0.04, 0.7, 5), M(-0.1, 0.2, 0, 0, 1, 1, 1, 0, 1.2)], [B(0.3, 0.35, 0.12), M(0, 0.4, -0.3, 0.4, 1, 1, 1, 0.6)], [C(0.03, 0.03, 0.6, 4), M(0.25, 0.15, -0.2, 0.8, 1, 1, 1, 0, 1.5)]]);
  return out;
}
// Bronze bell (lathe) with crown + clapper; broken = shard pieces of the rim
export function bell(r = 1.4, broken = false) {
  const prof = [[0.05, 1.95], [0.5, 1.9], [0.62, 1.6], [0.62, 1.1], [0.75, 0.6], [0.95, 0.22], [1.04, 0.05], [1.0, 0], [0.9, 0.12], [0.7, 0.5], [0.55, 1.05], [0.52, 1.6], [0.0, 1.8]].map(([x, y]) => [x * r, y * r]);
  if (!broken) return { bronze: parts([[lathe(prof, 20)], [T(0.22 * r, 0.06 * r, 5, 10), M(0, 2.0 * r, 0)], [S(0.17 * r, 8, 6), M(0.2 * r, 0.25 * r, 0, 0, 1, 1.25, 1)], [C(0.035 * r, 0.065 * r, 1.6 * r, 6), M(0.1 * r, 1.02 * r, 0, 0, 1, 1, 1, 0, 0.125)]]) };   // the clapper hangs on a rod
  // (without it a fallen bell had a ball floating in its mouth)
  const out = [];
  out.push([new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x, y)), 14, 0, Math.PI * 1.15), M(0, 0, 0, 0, 1, 1, 1, Math.PI / 2 - 0.2, 0)]);
  return { bronze: parts(out) };
}
export function bellShard(s = 1) {
  const g = new THREE.LatheGeometry([[0.95, 0.1], [1.0, 0.0], [0.9, 0.15], [0.7, 0.5], [0.75, 0.62]].map(([x, y]) => new THREE.Vector2(x * s, y * s)), 4, 0, 0.9);
  return { bronze: parts([[g, M(0, 0.15 * s, 0, 0, 1, 1, 1, 0.3, 0.4)]]) };
}
// Saint statue (hooded, hands clasped) on a plinth; angel variant gets wings + a sword
export function statue(kind = 'saint', h = 1) {
  const fig = [
    [C(0.5, 0.78, 1.9, 9), M(0, 0.95, 0)], [C(0.62, 0.5, 0.75, 9), M(0, 2.25, 0, 0, 1, 1, 0.72)], [B(0.34, 0.5, 0.3), M(0, 2.05, 0.4, 0, 1, 1, 1, -0.5)],
    [C(0.2, 0.2, 0.9, 6), M(0.3, 1.98, 0.3, 0, 1, 1, 1, 0.9, 0.5)], [C(0.2, 0.2, 0.9, 6), M(-0.3, 1.98, 0.3, 0, 1, 1, 1, 0.9, -0.5)],
    [new THREE.ConeGeometry(0.44, 1.0, 8), M(0, 2.95, -0.04)], [new THREE.IcosahedronGeometry(0.24, 0), M(0, 2.78, 0.16, 0, 1, 1.15, 0.9)],
  ];
  if (kind === 'angel') {
    for (const s of [-1, 1]) {
      const w = new THREE.Shape(); w.moveTo(0, 0); w.bezierCurveTo(0.6, 0.6, 1.1, 1.4, 1.2, 2.4); w.bezierCurveTo(0.9, 1.6, 0.7, 0.9, 0.9, 0.2); w.bezierCurveTo(0.6, 0.3, 0.3, 0.0, 0, 0);
      fig.push([new THREE.ExtrudeGeometry(w, { depth: 0.08, bevelEnabled: false, curveSegments: 6 }), M(s * 0.25, 2.0, -0.35, s > 0 ? -0.5 : Math.PI + 0.5, 1, 1, 1)]);
    }
    fig.push([B(0.08, 1.8, 0.04), M(0.0, 2.2, 0.55)], [B(0.5, 0.06, 0.08), M(0, 1.5, 0.55)]);
  }
  const g = flat(parts(fig)); const out = { stone: parts([[g, M(0, 1.2, 0, 0, h, h, h)]]) };
  out.dark = parts([[B(1.8, 1.2, 1.8), M(0, 0.6, 0)], [B(2.0, 0.2, 2.0), M(0, 1.15, 0)]]);
  out.gold = parts([[T(0.52, 0.045, 4, 20), M(0, 1.2 + 3.05 * h, -0.22)]]);
  return out;
}
// Crouching gargoyle (for ledges / plinths)
export function gargoyle() {
  const g = [
    [new THREE.IcosahedronGeometry(0.55, 0), M(0, 0.7, 0, 0, 1, 0.9, 1.3)], [new THREE.IcosahedronGeometry(0.32, 0), M(0, 1.15, 0.6, 0, 1, 0.9, 1.1)],
    [new THREE.ConeGeometry(0.08, 0.4, 4), M(0.15, 1.45, 0.55, 0, 1, 1, 1, -0.5, -0.3)], [new THREE.ConeGeometry(0.08, 0.4, 4), M(-0.15, 1.45, 0.55, 0, 1, 1, 1, -0.5, 0.3)],
    [B(0.18, 0.5, 0.18), M(0.35, 0.25, 0.45)], [B(0.18, 0.5, 0.18), M(-0.35, 0.25, 0.45)], [B(0.2, 0.4, 0.2), M(0.35, 0.2, -0.4)], [B(0.2, 0.4, 0.2), M(-0.35, 0.2, -0.4)],
    [new THREE.ConeGeometry(0.1, 0.9, 4), M(0, 0.5, -0.9, 0, 1, 1, 1, -1.9)],
  ];
  for (const s of [-1, 1]) { const w = new THREE.Shape(); w.moveTo(0, 0); w.lineTo(1.0, 0.7); w.lineTo(0.8, 0.2); w.lineTo(1.1, -0.1); w.lineTo(0.6, -0.1); w.lineTo(0.5, -0.4); w.closePath(); g.push([new THREE.ExtrudeGeometry(w, { depth: 0.05, bevelEnabled: false }), M(s * 0.3, 1.0, -0.1, s > 0 ? -0.3 : Math.PI + 0.3)]); }
  return { stone: flat(parts(g)) };
}
// Stone altar with frontal panel + 2 gold candlesticks; tips = flame spots
export function altar(w = 4) {
  return {
    stone: parts([[B(w, 1.1, 1.6), M(0, 0.55, 0)], [B(w + 0.4, 0.18, 1.9), M(0, 1.2, 0)], [B(w + 0.6, 0.2, 2.1), M(0, 0.1, 0)]]),
    cloth: parts([[B(w * 0.6, 0.9, 0.04), M(0, 0.75, 0.82)], [B(w + 0.42, 0.04, 1.92), M(0, 1.31, 0)]]),
    gold: parts([[C(0.06, 0.14, 0.7, 6), M(-w * 0.35, 1.65, 0)], [C(0.06, 0.14, 0.7, 6), M(w * 0.35, 1.65, 0)], [B(0.08, 0.9, 0.08), M(0, 1.75, -0.2)], [B(0.5, 0.08, 0.08), M(0, 1.95, -0.2)]]),
    tips: [[-w * 0.35, 2.15, 0], [w * 0.35, 2.15, 0]],
  };
}
// Pile of bones and skulls (radius r), height ~0.9 r
export function bonePile(rng, r = 1.6, n = 40) {
  const bones = [], skulls = [];
  for (let k = 0; k < n; k++) {
    const a = rng.next() * Math.PI * 2, d = Math.sqrt(rng.next()) * r, y = (1 - d / r) * r * 0.55 + 0.1;
    if (rng.next() < 0.3) skulls.push([S(0.17, 7, 5), M(Math.cos(a) * d, y, Math.sin(a) * d, rng.next() * 6, 1, 0.9, 1.15)]);
    else { const L = rng.range(0.45, 0.8); bones.push([C(0.04, 0.04, L, 4), M(Math.cos(a) * d, y, Math.sin(a) * d, rng.next() * 6, 1, 1, 1, Math.PI / 2 + rng.range(-0.4, 0.4))]); bones.push([S(0.07, 5, 3), M(Math.cos(a) * d, y, Math.sin(a) * d)]); }
  }
  bones.push([new THREE.SphereGeometry(r * 0.8, 9, 4, 0, Math.PI * 2, 0, Math.PI / 2), M(0, 0, 0, 0, 1, 0.45, 1)]);
  return { bone: parts([...bones, ...skulls]) };
}
// Skull pyramid (stepped stack)
export function skullStack(levels = 4) {
  const p = [];
  for (let l = 0; l < levels; l++) { const n = levels - l; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) p.push([S(0.2, 7, 5), M((i - (n - 1) / 2) * 0.38, 0.18 + l * 0.33, (j - (n - 1) / 2) * 0.38, (i + j) * 0.7, 1, 0.9, 1.15)]); }
  return { bone: parts(p) };
}
// Iron brazier (bowl + legs); fire is drawn by the location (additive cones), tip = fire base
export function brazier(h = 1.1) {
  return { iron: parts([[C(0.95, 0.45, 0.5, 8, true), M(0, h + 0.15, 0)], [C(0.14, 0.4, h, 6), M(0, h / 2, 0)], [T(0.95, 0.05, 4, 16), M(0, h + 0.4, 0, 0, 1, 1, 1, Math.PI / 2)]]), tip: [0, h + 0.3, 0] };
}
// Bookshelf / reliquary niche cabinet (w along X), books in cloth colour
export function shelf(rng, w = 3, h = 3.2) {
  const p = [[B(w, h, 0.1), M(0, h / 2, -0.4)], [B(0.1, h, 0.9), M(-w / 2, h / 2, 0)], [B(0.1, h, 0.9), M(w / 2, h / 2, 0)]];
  for (let k = 0; k <= 4; k++) p.push([B(w, 0.08, 0.9), M(0, k * h / 4 + 0.04, 0)]);
  const books = [];
  for (let k = 0; k < 4; k++) for (let x = -w / 2 + 0.15; x < w / 2 - 0.15; x += rng.range(0.1, 0.18)) { if (rng.next() < 0.15) continue; const bh = rng.range(0.45, 0.7); books.push([B(0.09, bh, rng.range(0.5, 0.7)), M(x, k * h / 4 + 0.08 + bh / 2, 0, 0, 1, 1, 1, 0, rng.range(-0.08, 0.08))]); }
  return { wood: parts(p), cloth: parts(books) };
}
// Gravestone kinds: 0 rounded, 1 cross, 2 obelisk
export function grave(kind = 0, s = 1) {
  if (kind === 1) return { stone: parts([[B(0.25, 1.9, 0.22), M(0, 0.95, 0)], [B(1.0, 0.24, 0.22), M(0, 1.45, 0)], [T(0.3, 0.06, 4, 12), M(0, 1.45, 0)], [B(0.8, 0.25, 0.6), M(0, 0.12, 0)]].map(([g, m]) => [g, m.premultiply(M(0, 0, 0, 0, s))])) };
  if (kind === 2) return { stone: parts([[C(0.18, 0.4, 2.8, 4), M(0, 1.6, 0, Math.PI / 4)], [new THREE.ConeGeometry(0.25, 0.5, 4), M(0, 3.25, 0, Math.PI / 4)], [B(1.1, 0.4, 1.1), M(0, 0.2, 0)]].map(([g, m]) => [g, m.premultiply(M(0, 0, 0, 0, s))])) };
  const sh = new THREE.Shape(); sh.moveTo(-0.45, 0); sh.lineTo(0.45, 0); sh.lineTo(0.45, 1.0); sh.absarc(0, 1.0, 0.45, 0, Math.PI, false); sh.closePath();
  return { stone: parts([[new THREE.ExtrudeGeometry(sh, { depth: 0.18, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 1, curveSegments: 8 }), M(0, 0, -0.09, 0, s)], [B(1.1 * s, 0.15, 0.5 * s), M(0, 0.07, 0)]]) };
}
// Dead tree: recursive branches
export function deadTree(rng, h = 7) {
  const p = [];
  const branch = (x, y, z, len, r, yaw, pitch, depth) => {
    const dir = new THREE.Vector3(Math.sin(pitch) * Math.cos(yaw), Math.cos(pitch), Math.sin(pitch) * Math.sin(yaw));
    const mid = new THREE.Vector3(x, y, z).addScaledVector(dir, len / 2), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    p.push([C(r * 0.6, r, len, 5), new THREE.Matrix4().compose(mid, q, new THREE.Vector3(1, 1, 1))]);
    if (depth <= 0) return;
    const ex = x + dir.x * len, ey = y + dir.y * len, ez = z + dir.z * len;
    const n = depth > 3 ? 3 : rng.int(2, 3);
    for (let k = 0; k < n; k++) branch(ex, ey, ez, len * rng.range(0.6, 0.8), r * 0.62, yaw + (k / n) * 6.28 + rng.range(-0.6, 0.6), Math.min(1.25, (depth > 3 ? 0.45 : pitch) + rng.range(0.15, 0.5)), depth - 1);
  };
  branch(0, 0, 0, h * 0.4, h * 0.055, rng.next() * 6, 0.06, 4);
  for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; p.push([new THREE.ConeGeometry(h * 0.05, h * 0.25, 4), M(Math.cos(a) * h * 0.08, 0.05, Math.sin(a) * h * 0.08, 0, 1, 1, 1, Math.sin(a) * 1.3, -Math.cos(a) * 1.3)]); }
  return { wood: flat(parts(p)) };
}
// Ice crystal cluster
export function crystals(rng, n = 5, s = 1) {
  const p = [];
  for (let k = 0; k < n; k++) { const h = rng.range(0.8, 2.4) * s; p.push([new THREE.OctahedronGeometry(0.3 * s, 0), M(rng.range(-0.5, 0.5) * s, h * 0.35, rng.range(-0.5, 0.5) * s, rng.next() * 3, 1, h / 0.6 / s * s, 1, rng.range(-0.35, 0.35), rng.range(-0.35, 0.35))]); }
  return { ice: flat(parts(p)) };
}
// Fountain / well: stone basin (lathe), central column with a frozen spout
export function fountain(r = 3.2) {
  const basin = lathe([[0, 0], [r, 0], [r, 0.8], [r - 0.35, 0.8], [r - 0.35, 0.35], [0, 0.35]], 20);
  const bowl = lathe([[0, 0], [1.3, 0.25], [1.35, 0.45], [1.15, 0.45], [0, 0.3]], 14);
  return {
    stone: parts([[basin], [C(0.32, 0.45, 2.4, 8), M(0, 1.4, 0)], [bowl, M(0, 2.4, 0)], [C(0.15, 0.25, 0.9, 6), M(0, 3.1, 0)], [S(0.3, 8, 6), M(0, 3.7, 0)]]),
    ice: parts([[C(r - 0.38, r - 0.38, 0.1, 20), M(0, 0.6, 0)], [new THREE.ConeGeometry(0.9, 1.6, 7, 1, true), M(0, 1.75, 0, 0, 1, -1, 1)]]),
  };
}
// Armillary sphere (gold rings on a stone pedestal), r = ring radius
export function armillary(r = 2.2) {
  return {
    stone: parts([[C(0.5, 0.9, 1.6, 8), M(0, 0.8, 0)], [C(1.4, 1.6, 0.4, 8), M(0, 0.2, 0)]]),
    gold: parts([[T(r, 0.07, 5, 32), M(0, 1.8 + r, 0)], [T(r, 0.06, 5, 32), M(0, 1.8 + r, 0, 0, 1, 1, 1, Math.PI / 2)], [T(r * 0.92, 0.06, 5, 32), M(0, 1.8 + r, 0, 0.8, 1, 1, 1, Math.PI / 2 - 0.4)], [T(r * 1.05, 0.12, 5, 32), M(0, 1.8 + r, 0, 0, 1, 1, 1, 0.41)], [S(0.35, 10, 8), M(0, 1.8 + r, 0)], [C(0.04, 0.04, r * 2.4, 4), M(0, 1.8 + r, 0, 0, 1, 1, 1, 0.41)]]),
  };
}
// Organ pipes against a wall (w along X)
export function organ(w = 12, h = 14) {
  const p = [], q = [];
  const n = Math.floor(w / 0.6);
  for (let k = 0; k < n; k++) { const x = -w / 2 + 0.3 + k * 0.6, ph = h * (0.55 + 0.45 * Math.sin((k / (n - 1)) * Math.PI)); p.push([C(0.22, 0.22, ph, 8), M(x, 3 + ph / 2, 0)]); p.push([new THREE.ConeGeometry(0.22, 0.6, 8), M(x, 2.7, 0, 0, 1, -1, 1)]); }
  q.push([B(w + 0.6, 2.6, 1.6), M(0, 1.3, -0.3)], [B(w + 1.0, 0.3, 1.9), M(0, 2.75, -0.3)]);
  return { bronze: parts(p), wood: parts(q) };
}
// Scaffold platform (w × d, height h) with posts + planks; caller adds the collider (top = h + 0.12)
export function scaffold(w = 6, d = 4, h = 3) {
  const p = [[B(w, 0.12, d), M(0, h + 0.06, 0)]];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.push([B(0.22, h, 0.22), M(sx * (w / 2 - 0.15), h / 2, sz * (d / 2 - 0.15))]);
  p.push([B(w, 0.12, 0.12), M(0, h * 0.5, d / 2 - 0.15, 0, 1, 1, 1, 0, 0.45)], [B(w, 0.12, 0.12), M(0, h * 0.5, -d / 2 + 0.15, 0, 1, 1, 1, 0, -0.45)]);
  for (let x = -w / 2 + 0.2; x < w / 2; x += 0.5) p.push([B(0.45, 0.05, d), M(x + 0.2, h + 0.14, 0, 0, 1, 1, 1, 0, 0.02)]);
  return { wood: parts(p) };
}
// Fallen burnt roof beam (len along X) — box with charred ends
export function beam(len = 10, t = 0.7) { return { wood: parts([[B(len, t, t), null]]) }; }
// Broken stained-glass shards lying on the floor (glass material, unlit additive glint)
export function shards(rng, n = 14, r = 1.6) {
  const p = [];
  for (let k = 0; k < n; k++) { const a = rng.next() * 6.28, d = rng.next() * r, s = rng.range(0.15, 0.4); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, s, 0, s * 0.3, s * 0.2, 0, -s], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([rng.next(), rng.next(), rng.next(), rng.next(), rng.next(), rng.next()], 2)); g.computeVertexNormals(); p.push([g, M(Math.cos(a) * d, 0.03, Math.sin(a) * d, rng.next() * 6)]); }
  return { glass: parts(p) };
}
// Iron-bound chest / reliquary box
export function reliquary() { return { wood: parts([[B(1.2, 0.7, 0.8), M(0, 0.35, 0)], [C(0.4, 0.4, 1.2, 8, false), M(0, 0.7, 0, 0, 1, 1, 1, 0, Math.PI / 2)]]), iron: parts([[B(1.24, 0.08, 0.84), M(0, 0.2, 0)], [B(1.24, 0.08, 0.84), M(0, 0.55, 0)], [B(0.12, 0.2, 0.06), M(0, 0.6, 0.42)]]) }; }
