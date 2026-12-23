// Per-type rigid props on one bone (v0.15, plan item 3): halos, horns, candles, bells, chains, cages, spikes, a real
// shield… Each prop is small procedural geometry whose every vertex is skinned 100% to a single bone, authored in the
// baked model space at bind pose (feet on y=0, facing +Z, height = cfg.bakeH), so it rides the bone through every clip.
// Materials are their own draw groups: iron / bone / gold / wax / glow (emissive) — all opaque, no transparency.
import * as THREE from 'three';

// ---------------------------------------------------------------- geometry kit (unit sizes; spec scales them)
const lathe = (pts, seg = 14) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
function horn(len, r, curl, seg = 8, rings = 8) {   // tapered horn growing along +Y and curling back toward -Z
  const g = new THREE.CylinderGeometry(0.03 * r, r, len, seg, rings, false); g.translate(0, len / 2, 0);
  const p = g.attributes.position, Rc = len / Math.max(1e-3, curl);
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), z = p.getZ(i), a = curl * (y / len);
    p.setY(i, Math.sin(a) * Rc - z * Math.sin(a)); p.setZ(i, -(1 - Math.cos(a)) * Rc + z * Math.cos(a));
  }
  g.computeVertexNormals(); return g;
}
const spike = (len, r, seg = 6) => { const g = new THREE.ConeGeometry(r, len, seg); g.translate(0, len / 2, 0); return g; };
function bell(h) {
  const g = lathe([[0.001, h], [0.18 * h, h], [0.26 * h, 0.9 * h], [0.3 * h, 0.55 * h], [0.38 * h, 0.2 * h], [0.5 * h, 0.04 * h], [0.52 * h, 0], [0.44 * h, 0.02 * h], [0.001, 0.05 * h]], 16);
  g.translate(0, -h, 0); return g;
}
// Hand weapons for frame: 'grip' (handle along +Y through the origin = the middle of the fist; edges along ±Z = the
// knuckle direction). Sizes are fractions of the mob's height (a 1.8 m man: grip 0.055 ≈ 10 cm).
function sword({ grip = 0.055, blade = 0.42, w = 0.028, t = 0.006, guard = 0.1, r = 0.0085 } = {}) {
  const g = grip / 2;
  const handle = new THREE.CylinderGeometry(r, r * 1.08, grip, 8); // leather-wrapped grip filling the fist
  const pommel = new THREE.SphereGeometry(r * 1.9, 8, 6); pommel.translate(0, -g - r * 1.4, 0);
  const cross = new THREE.BoxGeometry(t * 2.6, r * 1.6, guard); cross.translate(0, g + r * 0.8, 0);
  const sh = new THREE.Shape(); sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(w * 0.38, blade * 0.85); sh.lineTo(0, blade); sh.lineTo(-w * 0.38, blade * 0.85); sh.closePath();
  const bl = new THREE.ExtrudeGeometry(sh, { depth: t, bevelEnabled: true, bevelThickness: t * 0.45, bevelSize: t * 0.3, bevelSegments: 1 });
  bl.translate(0, 0, -t / 2); bl.rotateY(Math.PI / 2); bl.translate(0, g + r * 1.6, 0);   // blade plane = Y/Z: edges forward and back
  const fuller = new THREE.BoxGeometry(t * 1.9, blade * 0.6, w * 0.18); fuller.translate(0, g + r * 1.6 + blade * 0.36, 0);
  return { wood: [handle], steel: [bl], iron: [cross, pommel], gold: [fuller] };
}
function bellMaceW({ grip = 0.06, haft = 0.36, h = 0.1, r = 0.009 } = {}) {   // a bronze bell on an iron haft, the haft held a third up
  const below = grip * 0.9, wrap = new THREE.CylinderGeometry(r * 1.05, r * 1.05, grip, 8);
  const shaft = new THREE.CylinderGeometry(r * 0.8, r * 0.8, haft, 6); shaft.translate(0, haft / 2 - below, 0);
  const butt = new THREE.SphereGeometry(r * 1.6, 8, 6); butt.translate(0, -below - r, 0);
  const head = bell(h); head.translate(0, haft - below + h * 0.92, 0);   // mouth down onto the haft top: the head IS the bell
  const ring = new THREE.TorusGeometry(h * 0.3, r * 0.5, 5, 12); ring.rotateX(Math.PI / 2); ring.translate(0, haft - below + 0.004, 0);
  return { wood: [wrap], iron: [shaft, butt, ring], gold: [head] };
}
const held = (fac, opt, extra = {}) => Object.entries(fac(opt)).flatMap(([mat, gs]) => gs.map((g) => ({ frame: 'grip', hand: 'r', bone: 'hand_r', geo: () => g.clone(), mat, ...extra })));
// A crozier: iron-shod black staff, a gilded crook curling round an ember. Held a little above its middle.
function crozier({ len = 0.98, r = 0.0085, above = 0.5 } = {}) {
  const lo = -len * (1 - above), hi = len * above, shaft = new THREE.CylinderGeometry(r, r * 0.85, len, 8); shaft.translate(0, (lo + hi) / 2, 0);
  const pts = []; for (let i = 0; i <= 40; i++) { const k = i / 40, a = -Math.PI / 2 + k * Math.PI * 3.1, R = 0.062 * (1 - k * 0.72); pts.push(new THREE.Vector3(0, hi + 0.075 + Math.sin(a) * R + 0.0, Math.cos(a) * R)); }
  const crook = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, hi - 0.01, 0), ...pts]), 60, r * 0.95, 7);
  const spikes = []; for (const a of [0.2, 1.1, 2.0, 2.9]) { const c = spike(0.03, 0.006, 5); c.rotateX(Math.PI / 2 - a); c.translate(0, hi + 0.075 + Math.sin(a) * 0.058, Math.cos(a) * 0.058); spikes.push(c); }
  const knop = lathe([[0.001, 0], [r * 1.9, 0.006], [r * 2.4, 0.02], [r * 1.9, 0.034], [0.001, 0.04]], 10); knop.translate(0, hi - 0.05, 0);
  const ferrule = lathe([[0.001, -0.05], [r * 1.25, 0], [r * 1.25, 0.05], [0.001, 0.05]], 8); ferrule.translate(0, lo, 0);
  const ember = new THREE.OctahedronGeometry(0.014, 1); ember.translate(0, hi + 0.08, 0);
  return { wood: [shaft], gold: [crook, knop, ...spikes.map((g) => g)], iron: [ferrule], glow: [ember] };
}
// ---------------------------------------------------------------- cloth
// A skirt or a cape: rows from y1 (top) down to y0 with folds and a torn hem; pinned by several bones at once (d.skin).
//   rT/rB radii at top/bottom, zT/zB depth ratio, a0..a1 the arc it covers (0 = front), slit = opening at the front
function drape({ y1, y0, rT, rB, zK = 0.8, a0 = 0, a1 = Math.PI * 2, folds = 11, depth = 0.1, torn = 0.05, cols = 56, rows = 14, zOff = 0, off = 0, seed = 1 }) {
  const rnd = (i) => { const x = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453; return x - Math.floor(x); };
  const pos = [], idx = [], full = a1 - a0 > 6.2;
  for (let r = 0; r <= rows; r++) for (let c = 0; c <= cols; c++) {
    const v = r / rows, cc = full ? c % cols : c, a = a0 + (a1 - a0) * (cc / cols);
    const fold = Math.sin(a * folds + seed) * 0.6 + Math.sin(a * (folds * 2 + 1) + seed * 2.3) * 0.4, R = (rT + (rB - rT) * v ** 0.8) * (1 + fold * depth * (0.15 + 0.85 * v)) + off;
    const y = y1 + (y0 - y1) * v + (r === rows ? torn * (rnd(cc) ** 2) : r === rows - 1 ? torn * 0.3 * rnd(cc) : 0);
    pos.push(Math.sin(a) * R, y, Math.cos(a) * R * zK + zOff);
  }
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const i = r * (cols + 1) + c, j = i + cols + 1; idx.push(i, j, i + 1, i + 1, j, j + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// follows the legs: the waist rides the hips, the knees push the cloth, the hem goes with the shins
const legWeights = (x, y) => { const s = sm(-0.07, 0.07, x), low = sm(0.56, 0.36, y), shin = sm(0.34, 0.2, y); return [[UE.pelvis, 1 - low * 0.93], ['thigh_l', low * 0.93 * (1 - shin) * s], ['thigh_r', low * 0.93 * (1 - shin) * (1 - s)], ['calf_l', low * 0.93 * shin * s], ['calf_r', low * 0.93 * shin * (1 - s)]]; };
const capeWeights = (x, y) => { const low = sm(0.8, 0.45, y), hem = sm(0.45, 0.1, y), s = sm(-0.1, 0.1, x); return [[UE.chest, 1 - low], [UE.pelvis, low * (1 - hem * 0.5)], ['calf_l', low * hem * 0.5 * s], ['calf_r', low * hem * 0.5 * (1 - s)]]; };
const skirt = (mat, trim, o) => [
  { geo: () => drape(o), skin: legWeights, mat },
  ...(trim ? [{ geo: () => drape({ ...o, y1: o.y0 + 0.075, y0: o.y0 + 0.05, rT: o.rT + (o.rB - o.rT) * 0.86, rB: o.rT + (o.rB - o.rT) * 0.92, torn: 0, rows: 2, off: 0.003, depth: (o.depth ?? 0.1) * 0.9 }), skin: legWeights, mat: trim }] : []),
];
function chain(n, link, dir = [0, -1, 0]) {   // alternating torus links hanging along dir
  const parts = [], d = new THREE.Vector3(...dir).normalize();
  for (let i = 0; i < n; i++) {
    const t = new THREE.TorusGeometry(link * 0.5, link * 0.12, 4, 8);
    if (i % 2) t.rotateY(Math.PI / 2);
    t.rotateX(Math.PI / 2 * 0); t.translate(d.x * i * link * 0.8, d.y * i * link * 0.8, d.z * i * link * 0.8); parts.push(t);
  }
  return merge(parts);
}
function cage(r, h, bars = 8) {   // iron head-cage: meridian bars + 3 hoops
  const parts = [];
  for (let i = 0; i < bars; i++) {
    const a = (i / bars) * Math.PI * 2, c = new THREE.TorusGeometry(r, r * 0.035, 3, 12, Math.PI);
    c.rotateY(a); c.scale(1, h / r, 1); parts.push(c);
  }
  for (const y of [0.05, 0.45, 0.8]) { const ring = new THREE.TorusGeometry(r * Math.sqrt(1 - y * y) + 0.002, r * 0.045, 3, 16); ring.rotateX(Math.PI / 2); ring.translate(0, y * h, 0); parts.push(ring); }
  return merge(parts);
}
function crown(r, n, len) {   // ring of thorns
  const parts = [new THREE.TorusGeometry(r, r * 0.09, 4, 18).rotateX(Math.PI / 2)];
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, s = spike(len * (i % 2 ? 0.6 : 1), r * 0.12, 4); s.rotateZ(-0.25); s.rotateY(-a); s.translate(Math.cos(a) * r, 0, Math.sin(a) * r); parts.push(s); }
  return merge(parts);
}
function halo(r) {
  const a = new THREE.TorusGeometry(r, r * 0.055, 5, 32), b = new THREE.TorusGeometry(r * 0.8, r * 0.02, 3, 32);
  const rays = []; for (let i = 0; i < 12; i++) { const s = new THREE.BoxGeometry(r * 0.03, r * 0.18, r * 0.015); s.translate(0, r * 0.98, 0); s.rotateZ((i / 12) * Math.PI * 2); rays.push(s); }
  return merge([a, b, ...rays]);
}
function candle(h, r) { return lathe([[0.001, 0], [r, 0], [r * 1.05, h * 0.3], [r * 0.95, h * 0.7], [r, h], [0.001, h]], 8); }
function flame(h) { const g = lathe([[0.001, 0], [h * 0.22, h * 0.25], [h * 0.16, h * 0.6], [0.001, h]], 6); return g; }
function shield(w, h, t) {   // kite shield, face toward +Z, centred, thickness t; separate iron rim + boss
  const s = new THREE.Shape();
  s.moveTo(-w / 2, h * 0.32); s.quadraticCurveTo(0, h * 0.42, w / 2, h * 0.32); s.lineTo(w / 2, -h * 0.05);
  s.quadraticCurveTo(w * 0.4, -h * 0.4, 0, -h * 0.58); s.quadraticCurveTo(-w * 0.4, -h * 0.4, -w / 2, -h * 0.05); s.closePath();
  const face = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: true, bevelThickness: t * 0.4, bevelSize: t * 0.5, bevelSegments: 1, curveSegments: 8 });
  face.translate(0, 0, -t / 2);
  const p = face.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + 0.18 * w * (1 - (p.getX(i) / (w / 2)) ** 2));   // bowed
  face.computeVertexNormals();
  return face;
}
function shieldRim(w, h, t) {
  const pts = [];
  const s = new THREE.Shape();
  s.moveTo(-w / 2, h * 0.32); s.quadraticCurveTo(0, h * 0.42, w / 2, h * 0.32); s.lineTo(w / 2, -h * 0.05);
  s.quadraticCurveTo(w * 0.4, -h * 0.4, 0, -h * 0.58); s.quadraticCurveTo(-w * 0.4, -h * 0.4, -w / 2, -h * 0.05); s.closePath();
  for (const v of s.getSpacedPoints(40)) pts.push(new THREE.Vector3(v.x, v.y, 0.18 * w * (1 - (v.x / (w / 2)) ** 2) + t * 0.9));
  const tube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 60, t * 0.9, 4, true);
  const boss = new THREE.SphereGeometry(w * 0.12, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2); boss.rotateX(Math.PI / 2); boss.translate(0, h * 0.05, 0.18 * w + t);
  const band = new THREE.BoxGeometry(w * 0.9, h * 0.06, t * 1.2); band.translate(0, h * 0.05, 0.18 * w * 0.8 + t);
  const bandV = new THREE.BoxGeometry(w * 0.06, h * 0.8, t * 1.2); bandV.translate(0, -h * 0.08, 0.18 * w * 0.9 + t);
  return merge([tube, boss, band, bandV]);
}
function merge(list) {
  const geos = list.map((g) => { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (k !== 'position' && k !== 'normal') n.deleteAttribute(k); return n; });
  const out = new THREE.BufferGeometry(); let count = 0; for (const g of geos) count += g.attributes.position.count;
  const P = new Float32Array(count * 3), N = new Float32Array(count * 3); let o = 0;
  for (const g of geos) { P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; }
  out.setAttribute('position', new THREE.BufferAttribute(P, 3)); out.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  return out;
}

// ---------------------------------------------------------------- materials (cloned + patched per type by skinnedMobs)
export const DETAIL_MATS = {
  steel: () => new THREE.MeshStandardMaterial({ name: 'D_steel', color: 0x9a9894, roughness: 0.32, metalness: 0.55 }),
  iron: () => new THREE.MeshStandardMaterial({ name: 'D_iron', color: 0x2a2624, roughness: 0.45, metalness: 0.9 }),
  gold: () => new THREE.MeshStandardMaterial({ name: 'D_gold', color: 0xb08840, roughness: 0.32, metalness: 1.0 }),
  bone: () => new THREE.MeshStandardMaterial({ name: 'D_bone', color: 0xb8a888, roughness: 0.8, metalness: 0.0 }),
  venom: () => new THREE.MeshStandardMaterial({ name: 'D_venom', color: 0x000000, emissive: 0x38e070, emissiveIntensity: 1.8, roughness: 1, metalness: 0 }),
  horn: () => new THREE.MeshStandardMaterial({ name: 'D_horn', color: 0x3a2a22, roughness: 0.5, metalness: 0.1 }),
  wax: () => new THREE.MeshStandardMaterial({ name: 'D_wax', color: 0xd8cbb0, roughness: 0.6, metalness: 0.0 }),
  wood: () => new THREE.MeshStandardMaterial({ name: 'D_wood', color: 0x3a2618, roughness: 0.8, metalness: 0.0 }),
  glow: () => new THREE.MeshStandardMaterial({ name: 'D_glow', color: 0x000000, emissive: 0xffa040, emissiveIntensity: 2.2, roughness: 1, metalness: 0 }),
  // vestments: heavy cloth, seen from both sides
  robeWine: () => new THREE.MeshStandardMaterial({ name: 'D_robeWine', color: 0x2c070c, roughness: 0.92, metalness: 0.0, side: THREE.DoubleSide }),
  robeBone: () => new THREE.MeshStandardMaterial({ name: 'D_robeBone', color: 0x7d705c, roughness: 0.95, metalness: 0.0, side: THREE.DoubleSide }),
  robeMoss: () => new THREE.MeshStandardMaterial({ name: 'D_robeMoss', color: 0x10211b, roughness: 0.9, metalness: 0.0, side: THREE.DoubleSide }),
  blood: () => new THREE.MeshStandardMaterial({ name: 'D_blood', color: 0x000000, emissive: 0xc01018, emissiveIntensity: 1.6, roughness: 1, metalness: 0 }),
};

// ---------------------------------------------------------------- per-type specs
// { bone: name or RegExp, geo: () => BufferGeometry (model-height units, bind pose), at: [x,y,z] offset from the bone's
//   bind position (same units), rot: [x,y,z] euler, s: scale, mat }. Units: fractions of the model height (H = 1).
const R = (x, y, z) => [x, y, z];
const UE = { head: 'head', neck: 'neck_01', chest: 'spine_03', pelvis: 'pelvis', larm: 'lowerarm_l', rarm: 'lowerarm_r', lsh: 'clavicle_l', rsh: 'clavicle_r', lhand: 'hand_l', rhand: 'hand_r' };
const both = (fn) => [fn(1), fn(-1)];
export const DETAILS = {
  // Shieldbearer: a real kite shield on the left forearm (iron rim, bowed bone-white face with a blood cross)
  shieldbearer: [
    ...held(sword, { blade: 0.4 }),   // arming sword in the fist
    { bone: UE.larm, frame: 'bone', geo: () => shield(0.2, 0.3, 0.01), at: R(0, 0.075, 0.035), rot: R(0, 0, Math.PI), mat: 'iron' },
    { bone: UE.larm, frame: 'bone', geo: () => shieldRim(0.2, 0.3, 0.01), at: R(0, 0.075, 0.035), rot: R(0, 0, Math.PI), mat: 'gold' },
  ],
  // Warden (giant knight): iron crown of thorns + hanging chains from the belt
  warden: [
    ...held(sword, { grip: 0.075, blade: 0.5, w: 0.04, t: 0.008, guard: 0.13, r: 0.0095 }),   // the executioner's broad blade
    { bone: UE.head, geo: () => crown(0.062, 9, 0.055), at: R(0, 0.07, 0.0), mat: 'iron' },
    ...both((s) => ({ bone: UE.pelvis, geo: () => chain(6, 0.035), at: R(s * 0.1, -0.02, 0.06), mat: 'iron' })),
  ],
  // Bellwarden: three bells on chains at the belt + one on each pauldron
  bellwarden: [
    ...both((s) => ({ bone: UE.pelvis, geo: () => bell(0.09), at: R(s * 0.125, -0.025, 0.075), mat: 'gold' })),
    { bone: UE.pelvis, geo: () => bell(0.08), at: R(0, -0.06, -0.13), mat: 'gold' },
    ...both((s) => ({ bone: s > 0 ? UE.lsh : UE.rsh, geo: () => bell(0.06), at: R(s * 0.12, 0.06, -0.02), mat: 'gold' })),
    ...both((s) => ({ bone: UE.pelvis, geo: () => chain(4, 0.026), at: R(s * 0.125, 0.045, 0.075), mat: 'iron' })),
    ...held(bellMaceW),   // the bell-mace in the right fist: its punches land as hammer blows
  ],
  // Hollow Bishop: a crown of candles over the mitre-head and one on each shoulder (wax + flame)
  bishop: [
    ...[0, 1, 2, 3, 4].map((i) => ({ bone: UE.head, geo: () => candle(0.05 + (i % 2) * 0.015, 0.008), at: R(Math.sin(i * 1.257) * 0.06, 0.08, Math.cos(i * 1.257) * 0.06), mat: 'wax' })),
    ...[0, 1, 2, 3, 4].map((i) => ({ bone: UE.head, geo: () => flame(0.025), at: R(Math.sin(i * 1.257) * 0.06, 0.13 + (i % 2) * 0.015, Math.cos(i * 1.257) * 0.06), mat: 'glow' })),
    ...both((s) => ({ bone: s > 0 ? UE.lsh : UE.rsh, geo: () => candle(0.06, 0.01), at: R(s * 0.09, 0.03, -0.02), mat: 'wax' })),
    ...both((s) => ({ bone: s > 0 ? UE.lsh : UE.rsh, geo: () => flame(0.03), at: R(s * 0.09, 0.09, -0.02), mat: 'glow' })),
    // vestments: a wine-black cassock to the ground, a bone cope over the back, a gilded hem; the crozier in the right fist
    ...skirt('robeWine', 'gold', { y1: 0.6, y0: 0.0, rT: 0.085, rB: 0.165, folds: 13, depth: 0.13, torn: 0.06 }),
    { geo: () => drape({ y1: 0.835, y0: 0.05, rT: 0.1, rB: 0.2, zK: 0.75, a0: Math.PI * 0.55, a1: Math.PI * 1.45, folds: 15, depth: 0.09, torn: 0.09, zOff: -0.015, seed: 3 }), skin: capeWeights, mat: 'robeBone' },
    { bone: UE.pelvis, geo: () => drape({ y1: 0, y0: -0.36, rT: 0.13, rB: 0.2, a0: -0.24, a1: 0.24, folds: 4, depth: 0.03, torn: 0.05, cols: 10, rows: 8 }), at: R(0, 0.04, 0.0), mat: 'gold' },
    ...held(crozier),
  ],
  // The Choir: a gilded halo behind every cantor's head
  choir: [...skirt('robeBone', 'gold', { y1: 0.6, y0: -0.06, rT: 0.085, rB: 0.17, folds: 12, depth: 0.14, torn: 0.16, seed: 5 }), { bone: UE.head, geo: () => halo(0.075), at: R(0, 0.05, -0.06), mat: 'gold' }],
  // Lady Verdigris: copper-capped poison vials on the belt (opaque glass-green glow)
  verdigris: [
    ...skirt('robeMoss', null, { y1: 0.59, y0: 0.05, rT: 0.088, rB: 0.165, folds: 13, depth: 0.16, torn: 0.26, seed: 8 }),
    ...[-1, -0.4, 0.4, 1].map((s) => ({ bone: UE.pelvis, geo: () => lathe([[0.001, 0], [0.012, 0.004], [0.014, 0.02], [0.006, 0.03], [0.006, 0.04], [0.001, 0.04]], 8), at: R(s * 0.1, -0.03, 0.11 - Math.abs(s) * 0.04), s: 1.7, mat: 'venom' })),
  ],
  // Acolyte: a small bone halo of spikes (heretic crown)
  acolyte: [{ bone: UE.head, geo: () => crown(0.06, 7, 0.045), at: R(0, 0.06, -0.01), mat: 'bone' }],
  // Imp (goblin): horns
  imp: both((s) => ({ bone: UE.head, geo: () => horn(0.15, 0.024, 1.5), at: R(s * 0.06, 0.17, -0.02), rot: R(-0.5, 0, -s * 0.45), mat: 'horn' })),
  // Herald: a broken gold halo behind the head
  herald: [{ bone: 'Bip001-Head', geo: () => halo(0.07), at: R(0, 0.03, -0.07), mat: 'gold' }],
  // Mother of Moths: feathered antennae
  moths: both((s) => ({ bone: 'Bip001-Head', geo: () => horn(0.11, 0.008, 2.2, 5, 6), at: R(s * 0.02, 0.04, 0.02), rot: R(0.3, 0, -s * 0.35), mat: 'bone' })),
  // Iron Penitent: an iron cage over the head
  penitent: [{ bone: 'Character1_Head', geo: () => cage(0.105, 0.16), at: R(0, -0.06, 0.02), mat: 'iron' }],
  // Unlit King: crown of iron thorns
  unlit: [{ bone: 'Head', geo: () => crown(0.06, 9, 0.06), at: R(0, 0.07, 0), mat: 'iron' }],
  // Juggernaut (ork): spikes on both pauldrons
  juggernaut: [
    ...both((s) => ({ bone: s > 0 ? 'ork_LeftShoulder' : 'ork_RightShoulder', geo: () => spike(0.09, 0.02), at: R(s * 0.08, 0.05, 0), rot: R(0, 0, -s * 0.6), mat: 'iron' })),
    ...both((s) => ({ bone: s > 0 ? 'ork_LeftShoulder' : 'ork_RightShoulder', geo: () => spike(0.07, 0.017), at: R(s * 0.06, 0.05, -0.04), rot: R(-0.4, 0, -s * 0.4), mat: 'iron' })),
  ],
  // Plague Priest (necromancer): a lantern of bone hanging from the belt with a sick glow
  priest: [
    { bone: 'Necromancer_Hips', geo: () => chain(3, 0.025), at: R(0.1, 0.0, 0.04), mat: 'iron' },
    { bone: 'Necromancer_Hips', geo: () => lathe([[0.001, 0], [0.025, 0.01], [0.03, 0.04], [0.02, 0.06], [0.001, 0.065]], 6), at: R(0.1, -0.13, 0.04), mat: 'blood' },
  ],
  // Nailbound (flayed): iron nails driven through the back and shoulders
  flayed: [
    ...[[0.05, 0.02], [-0.04, 0.05], [0.0, 0.09], [0.07, 0.1], [-0.07, 0.11]].map(([x, y]) => ({ bone: UE.chest, geo: () => spike(0.07, 0.008, 4), at: R(x, y, -0.07), rot: R(-1.9, 0, 0), mat: 'iron' })),
  ],
};

/** Build the prop geometry for a type: returns { geo, mats } appended to the baked geometry, or null. */
export function buildDetails(type, baked, bakeH) {
  const spec = DETAILS[type] ?? DETAILS[type.replace(/^boss_/, '')]; if (!spec?.length) return null;
  const { sk, norm, restM } = baked, inv = restM.clone().invert(), nrmM = new THREE.Matrix3().getNormalMatrix(inv);
  const byMat = {}, Mb = new THREE.Matrix4(), o = new THREE.Vector3(), L = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), S = new THREE.Vector3();
  for (const d of spec) {
    if (d.skin) {   // cloth in body space, several bones per vertex
      const g = d.geo(); g.applyMatrix4(L.makeScale(bakeH, bakeH, bakeH)); (byMat[d.mat] ??= []).push({ g, skin: d.skin }); continue;
    }
    const j = sk.bones.findIndex((b) => (d.bone instanceof RegExp ? d.bone.test(b.name) : b.name === d.bone));
    if (j < 0) { console.warn('mob detail: no bone', type, d.bone); continue; }
    Mb.copy(sk.boneInverses[j]).invert().premultiply(norm); o.setFromMatrixPosition(Mb);   // bone origin, baked space
    const g = d.geo(); const at = d.at ?? [0, 0, 0], s = (d.s ?? 1) * bakeH;
    if (d.frame === 'grip') {   // in the fist (see bakeGrips): +Y along the handle, origin mid-grip; at/rot in that frame
      const G = baked.grips?.[d.hand ?? 'r']; if (!G) { console.warn('mob detail: no grip', type); continue; }
      L.compose(S.set(at[0] * bakeH, at[1] * bakeH, at[2] * bakeH), q.setFromEuler(e.set(...(d.rot ?? [0, 0, 0]))), new THREE.Vector3(s, s, s)).premultiply(G);
    } else if (d.frame === 'bone') {   // at/rot in the bone's own bind frame (orthonormalised), e.g. Y along a limb
      const bq = new THREE.Quaternion(); Mb.decompose(new THREE.Vector3(), bq, new THREE.Vector3());
      const off = S.set(at[0] * bakeH, at[1] * bakeH, at[2] * bakeH).applyQuaternion(bq);
      L.compose(o.clone().add(off), bq.multiply(q.setFromEuler(e.set(...(d.rot ?? [0, 0, 0])))), S.set(s, s, s));
    } else L.compose(o.clone().add(S.set(at[0] * bakeH, at[1] * bakeH, at[2] * bakeH)), q.setFromEuler(e.set(...(d.rot ?? [0, 0, 0]))), S.set(s, s, s));
    g.applyMatrix4(L);   // now in baked (normalised) space = restPos
    (byMat[d.mat] ??= []).push({ g, j });
  }
  const mats = [], parts = [];
  for (const [mk, list] of Object.entries(byMat)) {
    for (const { g, j, skin } of list) {
      const n = g.index ? g.toNonIndexed() : g, c = n.attributes.position.count;
      const rest = n.attributes.position.array.slice();
      n.setAttribute('restPos', new THREE.BufferAttribute(rest, 3));
      n.applyMatrix4(inv);   // into the mesh space the bone texture skins from
      const si = new Uint16Array(c * 4), sw = new Float32Array(c * 4);
      if (skin) for (let i = 0; i < c; i++) {
        const w = skin(rest[i * 3] / bakeH, rest[i * 3 + 1] / bakeH).filter((x) => x[1] > 1e-3).sort((a, b) => b[1] - a[1]).slice(0, 4), sum = w.reduce((q, x) => q + x[1], 0);
        w.forEach(([bn, v], k) => { si[i * 4 + k] = Math.max(0, sk.bones.findIndex((b) => b.name === bn)); sw[i * 4 + k] = v / sum; });
      } else for (let i = 0; i < c; i++) { si[i * 4] = j; sw[i * 4] = 1; }
      n.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); n.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
      n.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(c * 2), 2));
      parts.push({ geo: n, mi: mats.length });
    }
    mats.push(DETAIL_MATS[mk]());
  }
  void nrmM;
  return { parts, mats };
}

/** Append prop parts to a (possibly indexed, possibly group-less) skinned geometry. baseMats = material count before. */
export function appendDetails(geo, D, baseMats) {
  const out = new THREE.BufferGeometry(), keys = ['position', 'normal', 'uv', 'skinIndex', 'skinWeight', 'restPos'];
  const base = geo.attributes.position.count; let add = 0; for (const p of D.parts) add += p.geo.attributes.position.count;
  for (const k of keys) {
    const A = geo.attributes[k]; if (!A) continue;
    const arr = new A.array.constructor((base + add) * A.itemSize); arr.set(A.array.subarray(0, base * A.itemSize), 0);
    let o = base; for (const p of D.parts) { const B = p.geo.attributes[k]; arr.set(B.array, o * A.itemSize); o += B.count; }
    out.setAttribute(k, new THREE.BufferAttribute(arr, A.itemSize, A.normalized));
  }
  const idx = geo.index ? Array.from(geo.index.array) : Array.from({ length: base }, (_, i) => i);
  const groups = geo.groups.length ? geo.groups.map((g) => ({ ...g })) : [{ start: 0, count: idx.length, materialIndex: 0 }];
  let o = base;
  for (const p of D.parts) {
    const c = p.geo.attributes.position.count, start = idx.length;
    for (let i = 0; i < c; i++) idx.push(o + i);
    groups.push({ start, count: c, materialIndex: baseMats + p.mi }); o += c;
  }
  out.setIndex(idx);
  for (const g of groups) out.addGroup(g.start, g.count, g.materialIndex);
  return out;
}
