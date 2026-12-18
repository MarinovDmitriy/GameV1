// Procedural low-poly enemy meshes (dark-fantasy, faceted, emissive accents).
// Every type is two merged geometries for InstancedMesh rendering:
//   body — matte parts with baked `color` vertex attribute (MeshStandardMaterial vertexColors + flatShading)
//   glow — emissive parts, no colour attribute (MeshBasicMaterial white + instanceColor = accent)
// Model space: origin at the feet, facing +Z, +Y up, metres.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const MOB_MESH = {
  ghoul:      { height: 1.7, radius: 0.5, variants: 3, accents: [0xff2a3a, 0x7dff8a, 0xffb02e], head: { y: 1.4, z: 0.78, r: 0.2 } },
  acolyte:    { height: 2.4, radius: 0.5, variants: 3, accents: [0x3ff0e0, 0xff3fd0, 0xf0e6d6], head: { y: 1.98, z: 0.05, r: 0.24 } },
  juggernaut: { height: 3.2, radius: 1.1, variants: 3, accents: [0xff6a1f, 0xb04dff, 0xffc94a], head: { y: 2.6, z: 0.85, r: 0.3 } },
  warden:     { height: 4.6, radius: 1.3, variants: 3, accents: [0xffd35a, 0xff3048], head: { y: 3.75, z: 0.05, r: 0.36 } },
};

// ---------------------------------------------------------------- builder
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3();
const _Y = new THREE.Vector3(0, 1, 0), _c = new THREE.Color();

class Builder {
  constructor() { this.body = []; this.glow = []; this.stack = [new THREE.Matrix4()]; }
  get top() { return this.stack[this.stack.length - 1]; }
  // nested transform frame: pos, euler rotation [x,y,z]
  frame(p, r, fn) {
    _e.set(r[0], r[1], r[2]); _q.setFromEuler(_e);
    const m = new THREE.Matrix4().compose(_v.fromArray(p), _q, _s.set(1, 1, 1));
    this.stack.push(this.top.clone().multiply(m)); fn(); this.stack.pop();
  }
  _push(geo, local, color) {
    let g = geo.index ? geo.toNonIndexed() : geo;
    geo !== g && geo.dispose();
    g.deleteAttribute('uv');
    g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(this.top, local));
    if (color == null) { this.glow.push(g); return; }
    _c.setHex(color); // sRGB -> linear working space
    const n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = _c.r; a[i * 3 + 1] = _c.g; a[i * 3 + 2] = _c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    this.body.push(g);
  }
  // place a primitive. o: { p, r, s, c (hex, null/undefined = glow) }
  add(geo, o = {}) {
    _e.set(...(o.r || [0, 0, 0])); _q.setFromEuler(_e);
    const s = o.s == null ? [1, 1, 1] : typeof o.s === 'number' ? [o.s, o.s, o.s] : o.s;
    this._push(geo, new THREE.Matrix4().compose(_v.fromArray(o.p || [0, 0, 0]), _q, _s.fromArray(s)), o.c);
  }
  // tapered prism from a -> b (ra at a, rb at b). squash = [x,z] scale of cross-section. twist = roll about axis
  seg(a, b, ra, rb, sides, c, squash, twist = 0) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), len = d.length();
    const g = new THREE.CylinderGeometry(rb, ra, len, sides, 1);
    if (squash) g.scale(squash[0], 1, squash[1]);
    if (twist) g.rotateY(twist);
    const q = new THREE.Quaternion().setFromUnitVectors(_Y, d.normalize());
    this._push(g, new THREE.Matrix4().compose(A.add(B).multiplyScalar(0.5), q, _s.set(1, 1, 1)), c);
  }
  // cone with base centre at a and apex at b
  spike(a, b, r, sides, c, squash) { this.seg(a, b, r, 0.0001, sides, c, squash); }
  // run fn for both sides (s = +1 / -1); fn must mirror x and the y/z rotations itself
  sym(fn) { fn(1); fn(-1); }
  build() {
    const body = mergeGeometries(this.body, false), glow = mergeGeometries(this.glow, false);
    this.body.forEach((g) => g.dispose()); this.glow.forEach((g) => g.dispose());
    body.computeBoundingSphere(); glow.computeBoundingSphere(); body.computeBoundingBox();
    return { body, glow, triangles: (body.attributes.position.count + glow.attributes.position.count) / 3 };
  }
}

const Box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const Oct = (r) => new THREE.OctahedronGeometry(r, 0);
const Dod = (r) => new THREE.DodecahedronGeometry(r, 0);
const Ico = (r) => new THREE.IcosahedronGeometry(r, 0);
const Cyl = (rt, rb, h, n) => new THREE.CylinderGeometry(rt, rb, h, n, 1);
const Cone = (r, h, n) => new THREE.ConeGeometry(r, h, n, 1);
const Tor = (R, t, rs, ts) => new THREE.TorusGeometry(R, t, rs, ts);

// ---------------------------------------------------------------- GHOUL
// hunched stalker, long claw arms reaching forward, tattered shroud, pinprick eyes
function ghoul(b, v) {
  const SKIN = 0xd2cbd4, SKIN2 = 0x8f8796, BONE = 0xe6dccb, SHROUD = 0x2c2634, DARK = 0x120d14;
  // digitigrade legs
  b.sym((s) => {
    const hip = [s * 0.2, 0.86, -0.12], knee = [s * 0.27, 0.52, 0.16], ank = [s * 0.25, 0.16, -0.14], toe = [s * 0.25, 0.03, 0.2];
    b.seg(hip, knee, 0.1, 0.085, 4, SKIN2);
    b.seg(knee, ank, 0.075, 0.05, 4, SKIN2);
    b.seg(ank, toe, 0.06, 0.04, 4, SKIN2, [1.4, 0.7]);
    b.spike([s * 0.22, 0.03, 0.2], [s * 0.2, 0.0, 0.32], 0.025, 3, BONE);
    b.spike([s * 0.29, 0.03, 0.2], [s * 0.31, 0.0, 0.31], 0.025, 3, BONE);
  });
  b.add(Ico(0.2), { p: [0, 0.9, -0.12], s: [1.25, 0.75, 1], c: SKIN2 });
  // hunched torso + ribcage + hump
  b.seg([0, 0.92, -0.12], [0, 1.32, 0.28], 0.18, 0.28, 5, SKIN, [1.15, 0.9]);
  b.add(Ico(0.3), { p: [0, 1.33, 0.3], r: [0.6, 0, 0], s: [1.25, 0.85, 1.05], c: SKIN });
  b.add(Ico(0.22), { p: [0, 1.5, 0.08], r: [0.4, 0.3, 0], s: [1.15, 0.9, 1], c: SKIN });
  // ribs: dark slashes on the flank
  b.sym((s) => { for (let i = 0; i < 2; i++) b.add(Box(0.04, 0.03, 0.26), { p: [s * 0.36, 1.26 + i * 0.1, 0.3 - i * 0.04], r: [0.6, s * 0.15, 0], c: DARK }); });
  // neck + elongated skull, thrust forward
  b.seg([0, 1.42, 0.42], [0, 1.4, 0.7], 0.08, 0.07, 4, SKIN2);
  b.add(Oct(0.17), { p: [0, 1.42, 0.8], s: [0.95, 0.8, 1.55], c: SKIN });
  b.add(Box(0.17, 0.05, 0.22), { p: [0, 1.31, 0.82], r: [0.35, 0, 0], c: DARK }); // gaping jaw
  b.add(Box(0.15, 0.04, 0.2), { p: [0, 1.27, 0.84], r: [0.45, 0, 0], c: SKIN2 });
  b.sym((s) => b.add(Oct(0.04), { p: [s * 0.075, 1.445, 0.95], s: [1.5, 0.8, 1], c: null })); // eyes
  // tattered shroud draped over back and shoulders
  b.add(Cone(0.5, 1.0, 6), { p: [0, 1.15, -0.08], r: [0.75, 0, 0], c: SHROUD });
  b.add(Cone(0.28, 0.42, 5), { p: [0, 1.5, 0.52], r: [1.05, 0, 0], c: SHROUD }); // cowl behind the skull
  const rags = [[-0.4, 0.2], [-0.22, 0.32], [0.0, 0.42], [0.22, 0.3], [0.42, 0.18], [0.3, -0.05], [-0.32, -0.08]];
  rags.forEach(([x, l], i) => b.spike([x, 0.82 - (i % 2) * 0.04, -0.42 + Math.abs(x) * 0.25], [x * 1.15, 0.82 - l - 0.25, -0.5 + Math.abs(x) * 0.2], 0.09, 3, SHROUD, [1.4, 0.35]));
  // long reaching claw arms
  b.sym((s) => {
    const sh = [s * 0.36, 1.45, 0.34], el = [s * 0.52, 1.08, 0.5], wr = [s * 0.4, 0.86, 1.02];
    b.add(Oct(0.12), { p: sh, c: SKIN });
    b.seg(sh, el, 0.085, 0.065, 4, SKIN);
    b.seg(el, wr, 0.065, 0.045, 4, SKIN2);
    b.add(Box(0.12, 0.05, 0.13), { p: [wr[0], wr[1], wr[2] + 0.03], r: [0.5, 0, 0], c: SKIN2 });
    for (let k = -1; k <= 1; k++) b.spike([wr[0] + k * 0.045, wr[1] - 0.01, wr[2] + 0.06], [wr[0] + k * 0.1 + s * 0.02, wr[1] - 0.32, wr[2] + 0.36], 0.024, 3, BONE);
  });
  // variants
  if (v === 0) b.sym((s) => { // swept-back horns
    b.spike([s * 0.08, 1.5, 0.78], [s * 0.2, 1.68, 0.52], 0.04, 4, BONE);
  });
  if (v === 1) [[1.68, 0.1, 0.18], [1.58, -0.12, 0.15], [1.42, -0.3, 0.12]].forEach(([y, z, l]) => // bone spines on the hump
    b.spike([0, y - 0.08, z], [0, y + l, z - 0.12], 0.06, 4, BONE));
  if (v === 2) { // bone pauldron on one shoulder + single horn
    b.add(Ico(0.17), { p: [0.4, 1.56, 0.3], s: [1.1, 0.6, 1], c: BONE });
    b.spike([0.44, 1.6, 0.3], [0.62, 1.86, 0.2], 0.05, 4, BONE);
    b.spike([0.36, 1.62, 0.36], [0.4, 1.82, 0.48], 0.04, 4, BONE);
    b.spike([-0.07, 1.5, 0.8], [-0.12, 1.7, 0.72], 0.035, 4, BONE);
  }
}

// ---------------------------------------------------------------- ACOLYTE
// floating hooded robe, triangular hood with void face, rune eyes, floating sigil, staff
function acolyte(b, v) {
  const ROBE = 0xb2a8c0, MANTLE = 0x4a4258, TRIM = 0xe8c878, VOID = 0x050307, WOOD = 0x3a2c24, BONE = 0xe6dccb;
  const g0 = 0.28; // float gap
  b.add(Cyl(0.2, 0.5, 1.5, 7), { p: [0, g0 + 0.75, 0], r: [0, 0.22, 0], c: ROBE });
  for (let i = 0; i < 7; i++) { // ragged hem points
    const a = (i / 7) * Math.PI * 2 + 0.22 + Math.PI / 7, r = 0.42;
    b.spike([Math.sin(a) * r, g0 + 0.08, Math.cos(a) * r], [Math.sin(a) * r * 1.08, g0 - 0.2 - (i % 2) * 0.07, Math.cos(a) * r * 1.08], 0.11, 3, ROBE, [1, 0.45]);
  }
  b.add(Box(0.22, 1.25, 0.05), { p: [0, g0 + 0.72, 0.34], r: [-0.19, 0, 0], s: [1, 1, 1], c: TRIM }); // front panel
  b.add(Cyl(0.3, 0.34, 0.09, 7), { p: [0, 1.22, 0], r: [0, 0.22, 0], c: TRIM }); // sash
  b.add(Cone(0.52, 0.5, 7), { p: [0, 1.78, 0], r: [0, 0.22, 0], c: MANTLE }); // capelet
  // hood: sharp pyramid, tilted forward, with a void face
  b.frame([0, 1.98, 0.02], [0.22, 0, 0], () => {
    b.add(Cone(0.46, 1.05, 4), { p: [0, 0.14, -0.06], r: [0, Math.PI / 4, 0], s: [1, 1, 1.1], c: MANTLE });
    b.add(Cone(0.22, 0.46, 3), { p: [0, -0.04, 0.22], r: [Math.PI - 0.2, 0, 0], s: [1, 1, 0.25], c: VOID });
    b.sym((s) => b.add(Oct(0.045), { p: [s * 0.075, -0.02, 0.245], s: [0.6, 1.5, 0.5], c: null })); // rune eyes
    b.add(Oct(0.025), { p: [0, 0.08, 0.235], s: [0.6, 1.3, 0.5], c: null }); // third eye
  });
  // sleeves: right arm holds staff, left reaches toward sigil
  b.seg([-0.3, 1.68, 0], [-0.46, 1.32, 0.18], 0.1, 0.16, 5, MANTLE);
  b.seg([0.3, 1.68, 0], [0.22, 1.36, 0.42], 0.1, 0.15, 5, MANTLE);
  b.add(Dod(0.06), { p: [-0.5, 1.3, 0.22], c: BONE });
  b.add(Dod(0.06), { p: [0.2, 1.33, 0.5], c: BONE });
  // staff
  b.seg([-0.52, 0.15, 0.25], [-0.5, 2.35, 0.2], 0.032, 0.028, 5, WOOD);
  b.sym((s) => b.spike([-0.5, 2.3, 0.2], [-0.5 + s * 0.14, 2.55, 0.2], 0.03, 3, BONE));
  b.add(Oct(0.08), { p: [-0.5, 2.47, 0.2], s: [1, 1.9, 1], c: null });
  // floating crystalline sigil
  b.add(Oct(0.12), { p: [0, 1.42, 0.68], s: [0.8, 1.35, 0.8], c: null });
  b.add(Tor(0.24, 0.018, 3, 6), { p: [0, 1.42, 0.68], r: [0, 0, Math.PI / 6], c: null });
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; b.add(Oct(0.04), { p: [Math.cos(a) * 0.33, 1.42 + Math.sin(a) * 0.33, 0.68], s: [0.5, 1.4, 0.5], r: [0, 0, a - Math.PI / 2], c: null }); }
  if (v === 1) b.sym((s) => { // floating shards over shoulders
    b.add(Oct(0.09), { p: [s * 0.52, 2.05, -0.1], s: [0.7, 2.2, 0.7], r: [0, 0, -s * 0.25], c: null });
    b.add(Oct(0.05), { p: [s * 0.66, 1.78, -0.12], s: [0.7, 2.0, 0.7], r: [0, 0, -s * 0.4], c: null });
  });
  if (v === 2) b.sym((s) => { // bone horns curling off the hood
    b.seg([s * 0.16, 2.08, -0.02], [s * 0.34, 2.24, -0.1], 0.05, 0.04, 4, BONE);
    b.spike([s * 0.34, 2.24, -0.1], [s * 0.38, 2.5, -0.2], 0.04, 4, BONE);
  });
}

// ---------------------------------------------------------------- JUGGERNAUT
// massive hunched slab-torso, spiked pauldrons, molten core through chest slats, club fists
function juggernaut(b, v) {
  const STONE = 0x5f5a66, IRON = 0xb4aeb8, DARK = 0x18141c, RIVET = 0x8a8290, BONE = 0xe0d6c4;
  // legs
  b.sym((s) => {
    const hip = [s * 0.45, 1.18, -0.12], kn = [s * 0.56, 0.66, 0.1], an = [s * 0.56, 0.2, -0.04];
    b.seg(hip, kn, 0.27, 0.23, 6, STONE);
    b.seg(kn, an, 0.21, 0.25, 6, STONE);
    b.add(Box(0.36, 0.34, 0.2), { p: [kn[0], kn[1], kn[2] + 0.16], r: [-0.2, 0, 0], c: IRON }); // knee plate
    b.add(Box(0.5, 0.24, 0.72), { p: [s * 0.56, 0.12, 0.1], c: IRON });
    b.add(Box(0.44, 0.12, 0.2), { p: [s * 0.56, 0.18, 0.48], r: [0.5, 0, 0], c: DARK });
  });
  b.add(Box(1.1, 0.45, 0.75), { p: [0, 1.25, -0.12], c: STONE });
  b.sym((s) => b.add(Box(0.42, 0.5, 0.08), { p: [s * 0.3, 1.0, 0.27], r: [-0.12, 0, s * 0.08], c: IRON })); // faulds
  b.add(Box(1.25, 0.5, 0.95), { p: [0, 1.55, 0.0], c: STONE }); // belly
  // torso frame (hunched forward)
  b.frame([0, 2.05, 0.1], [0.5, 0, 0], () => {
    b.add(Box(1.5, 1.2, 1.15), { c: STONE });
    b.add(Box(2.05, 0.55, 1.05), { p: [0, 0.45, -0.06], c: STONE }); // shoulder yoke
    b.add(Box(0.9, 0.72, 0.06), { p: [0, -0.04, 0.57], c: null }); // molten core
    b.sym((s) => { for (let i = 0; i < 3; i++) b.add(Box(0.5, 0.06, 0.12), { p: [s * 0.24, 0.2 - i * 0.22, 0.61], r: [0, 0, s * 0.35], c: DARK }); }); // rib slats
    b.add(Box(0.1, 0.8, 0.16), { p: [0, -0.04, 0.62], c: IRON }); // keel
    b.sym((s) => b.add(Box(0.36, 1.0, 0.14), { p: [s * 0.62, -0.02, 0.6], r: [0, -s * 0.2, 0], c: IRON }));
    b.add(Box(1.9, 0.26, 0.2), { p: [0, 0.5, 0.5], r: [-0.2, 0, 0], c: IRON }); // collar plate
    b.add(Box(1.3, 0.22, 0.16), { p: [0, -0.5, 0.56], c: IRON });
    // back plates
    b.add(Box(1.5, 0.5, 0.3), { p: [0, 0.45, -0.55], r: [0.3, 0, 0], c: IRON });
    b.add(Box(1.3, 0.45, 0.25), { p: [0, 0.0, -0.66], c: STONE });
    // sunken helmet
    b.frame([0, 0.62, 0.5], [-0.5, 0, 0], () => {
      b.add(Box(0.46, 0.44, 0.44), { c: IRON });
      b.add(Box(0.5, 0.12, 0.5), { p: [0, 0.2, 0.02], c: STONE });
      b.sym((s) => b.add(Box(0.13, 0.07, 0.04), { p: [s * 0.09, 0.02, 0.225], r: [0, 0, s * 0.25], c: null })); // eye slits
      b.add(Box(0.48, 0.05, 0.08), { p: [0, -0.06, 0.22], c: DARK });
    });
    // pauldrons
    b.sym((s) => {
      b.add(Dod(0.62), { p: [s * 1.08, 0.58, 0], s: [1.05, 0.72, 1.05], r: [0, 0, -s * 0.25], c: IRON });
      b.add(Box(0.9, 0.12, 0.9), { p: [s * 1.02, 0.22, 0], r: [0, 0, -s * 0.35], c: STONE });
      b.spike([s * 1.0, 0.75, 0.0], [s * 1.25, 1.25, -0.05], 0.13, 4, BONE);
      b.spike([s * 1.25, 0.62, 0.25], [s * 1.6, 0.92, 0.25], 0.1, 4, BONE);
      b.spike([s * 1.2, 0.62, -0.28], [s * 1.5, 0.95, -0.4], 0.1, 4, BONE);
    });
  });
  // arms: thick, hanging, club fists
  b.sym((s) => {
    const sh = [s * 1.1, 2.3, 0.2], el = [s * 1.28, 1.55, 0.32], wr = [s * 1.22, 0.92, 0.5];
    b.seg(sh, el, 0.28, 0.25, 6, STONE);
    b.seg(el, wr, 0.27, 0.33, 6, STONE);
    b.add(Box(0.62, 0.38, 0.62), { p: [(el[0] + wr[0]) / 2, 1.18, 0.42], r: [0.18, s * 0.4, 0], c: IRON }); // bracer
    b.add(Dod(0.42), { p: [s * 1.22, 0.62, 0.55], s: [1.05, 0.95, 1.1], c: STONE });
    for (const [dx, dy, dz] of [[0, -0.05, 0.4], [s * 0.34, 0.0, 0.2], [0, 0.25, 0.32], [s * -0.3, -0.1, 0.25]])
      b.spike([s * 1.22 + dx * 0.7, 0.62 + dy * 0.7, 0.55 + dz * 0.7], [s * 1.22 + dx * 1.25, 0.62 + dy * 1.25, 0.55 + dz * 1.25], 0.07, 4, RIVET);
  });
  if (v === 0) b.sym((s) => { // smoking back vents (ember glow)
    b.seg([s * 0.42, 2.4, -0.55], [s * 0.5, 3.05, -0.75], 0.14, 0.11, 6, DARK);
    b.add(Cyl(0.09, 0.09, 0.05, 6), { p: [s * 0.5, 3.07, -0.76], r: [-0.3, 0, 0], c: null });
  });
  if (v === 1) b.sym((s) => { // great horns on the helmet
    b.seg([s * 0.24, 2.7, 0.75], [s * 0.5, 2.85, 0.75], 0.08, 0.07, 4, BONE);
    b.spike([s * 0.5, 2.85, 0.75], [s * 0.62, 3.2, 0.95], 0.07, 4, BONE);
  });
  if (v === 2) { // gravestone slab strapped to the back
    b.add(Box(1.1, 1.5, 0.22), { p: [0, 2.75, -0.62], r: [-0.15, 0, 0.1], c: STONE });
    b.add(Cone(0.62, 0.4, 4), { p: [-0.08, 3.62, -0.75], r: [-0.15, Math.PI / 4, 0.1], s: [1, 1, 0.25], c: STONE });
    b.add(Box(0.08, 0.6, 0.04), { p: [0.02, 2.95, -0.48], r: [-0.15, 0, 0.1], c: null }); // carved rune
    b.add(Box(0.36, 0.08, 0.04), { p: [0.0, 3.08, -0.46], r: [-0.15, 0, 0.1], c: null });
  }
}

// ---------------------------------------------------------------- WARDEN
// towering cathedral warden: halo crown, angular helm, ribbon cape, asymmetric arm, rune glaive
function warden(b, v) {
  const PLATE = 0xbdb6c4, DARK = 0x2a2430, CLOTH = 0xd8d0dc, GOLD = 0xd0ac5c, CAPE = 0x5a4a6a, VOID = 0x07050a, BONE = 0xe6dccb;
  // legs
  b.sym((s) => {
    const hip = [s * 0.38, 2.0, -0.02], kn = [s * 0.46, 1.12, 0.14], an = [s * 0.44, 0.22, 0.0];
    b.seg(hip, kn, 0.22, 0.19, 6, DARK);
    b.seg(kn, an, 0.18, 0.14, 6, DARK);
    b.seg([kn[0], kn[1] - 0.1, kn[2] + 0.03], [an[0], an[1] + 0.15, an[2] + 0.04], 0.23, 0.19, 5, PLATE); // greave
    b.add(Oct(0.2), { p: [kn[0], kn[1], kn[2] + 0.12], s: [1, 1.2, 0.8], c: PLATE });
    b.add(Box(0.34, 0.2, 0.5), { p: [s * 0.44, 0.1, 0.05], c: PLATE });
    b.spike([s * 0.44, 0.1, 0.28], [s * 0.44, 0.06, 0.55], 0.14, 4, PLATE, [1, 0.6]);
    b.add(Box(0.5, 0.75, 0.32), { p: [s * 0.4, 1.65, 0.02], r: [0, 0, s * 0.1], c: PLATE }); // tasset
  });
  b.add(Cyl(0.55, 0.62, 0.45, 8), { p: [0, 2.02, 0], s: [1, 1, 0.75], c: DARK });
  b.add(Box(0.62, 1.9, 0.05), { p: [0, 1.15, 0.36], r: [-0.05, 0, 0], c: CLOTH }); // tabard
  b.spike([0, 0.22, 0.4], [0, -0.0, 0.41], 0.31, 4, CLOTH, [1, 0.15]);
  b.add(Box(0.08, 1.7, 0.06), { p: [0, 1.2, 0.39], r: [-0.05, 0, 0], c: GOLD });
  b.add(Oct(0.12), { p: [0, 1.9, 0.43], s: [1, 1.4, 0.4], c: null }); // tabard rune
  // torso: V-shaped cuirass
  b.add(Cyl(0.85, 0.52, 1.25, 6), { p: [0, 2.82, 0], r: [0, Math.PI / 6, 0], s: [1, 1, 0.68], c: PLATE });
  b.add(Oct(0.5), { p: [0, 2.85, 0.32], s: [1.1, 1.25, 0.35], c: PLATE }); // breast ridge
  b.add(Box(0.06, 0.7, 0.06), { p: [0, 2.85, 0.5], c: GOLD });
  b.add(Box(0.5, 0.06, 0.06), { p: [0, 3.0, 0.48], c: GOLD });
  b.add(Cyl(0.32, 0.4, 0.3, 6), { p: [0, 3.5, 0], c: DARK }); // gorget
  // helmet: tall gothic-arch
  b.frame([0, 3.78, 0.05], [0.08, 0, 0], () => {
    b.add(Box(0.46, 0.5, 0.5), { c: PLATE });
    b.add(Cone(0.36, 0.55, 4), { p: [0, 0.52, 0], r: [0, Math.PI / 4, 0], s: [0.92, 1, 1], c: PLATE });
    b.add(Box(0.04, 0.5, 0.6), { p: [0, 0.2, 0], c: GOLD }); // crest
    b.add(Box(0.36, 0.3, 0.04), { p: [0, -0.02, 0.24], c: VOID });
    b.add(Box(0.3, 0.05, 0.03), { p: [0, 0.04, 0.265], c: null }); // T visor
    b.add(Box(0.05, 0.24, 0.03), { p: [0, -0.06, 0.265], c: null });
    b.sym((s) => b.spike([s * 0.22, -0.18, 0.18], [s * 0.3, -0.34, 0.3], 0.07, 3, PLATE)); // cheek guards
  });
  // halo crown behind the helm
  b.frame([0, 3.95, -0.42], [0, 0, 0], () => {
    b.add(Tor(0.62, 0.035, 3, 14), { c: null });
    b.add(Tor(0.44, 0.02, 3, 10), { r: [0, 0, Math.PI / 10], c: null });
    for (let i = 0; i < 9; i++) {
      const a = Math.PI / 2 + (i - 4) * (Math.PI / 6.5), l = i === 4 ? 0.36 : 0.18 + (i % 2) * 0.08;
      if (Math.abs(i - 4) > 4) continue;
      b.spike([Math.cos(a) * 0.62, Math.sin(a) * 0.62, 0], [Math.cos(a) * (0.62 + l), Math.sin(a) * (0.62 + l), 0], 0.04, 3, null);
    }
  });
  // ribbon cape: polygonal strips falling from the shoulders
  [[-0.5, -0.1, 0.08], [-0.2, 0.05, 0.0], [0.15, -0.05, 0.02], [0.45, 0.1, -0.08]].forEach(([x, rz, ry], i) => {
    const top = 3.25, len = 2.6 + (i % 2) * 0.25;
    b.frame([x, top, -0.42], [-0.17, ry, rz * 0.4], () => {
      b.add(Box(0.36, len, 0.04), { p: [0, -len / 2, 0], c: CAPE });
      b.spike([0, -len, 0], [0, -len - 0.35, 0], 0.18, 4, CAPE, [1, 0.12]);
    });
  });
  // right arm (-X): lighter, holds glaive
  const rs = [-0.82, 3.28, 0], re = [-1.02, 2.7, 0.25], rh = [-1.0, 2.3, 0.55];
  b.add(Dod(0.3), { p: rs, s: [1.1, 0.8, 1], c: PLATE });
  b.seg(rs, re, 0.15, 0.13, 6, DARK);
  b.seg(re, rh, 0.15, 0.17, 6, PLATE);
  b.add(Box(0.24, 0.24, 0.26), { p: rh, c: DARK });
  // left arm (+X): massive layered pauldron + great gauntlet
  const ls = [0.85, 3.3, 0], le = [1.15, 2.6, 0.05], lh = [1.15, 1.95, 0.3];
  b.add(Dod(0.42), { p: [0.92, 3.45, 0], s: [1.15, 0.85, 1.1], c: PLATE });
  b.add(Box(0.75, 0.12, 0.8), { p: [1.0, 3.22, 0], r: [0, 0, -0.45], c: GOLD });
  b.add(Box(0.7, 0.12, 0.72), { p: [1.1, 3.05, 0], r: [0, 0, -0.6], c: PLATE });
  b.spike([0.95, 3.7, 0], [1.05, 4.15, -0.05], 0.1, 4, PLATE);
  b.spike([1.2, 3.6, 0.15], [1.45, 3.95, 0.15], 0.08, 4, PLATE);
  b.spike([1.2, 3.6, -0.2], [1.45, 3.9, -0.35], 0.08, 4, PLATE);
  b.seg(ls, le, 0.18, 0.18, 6, DARK);
  b.seg(le, lh, 0.24, 0.28, 6, PLATE);
  b.add(Box(0.42, 0.4, 0.42), { p: lh, r: [0.2, 0.3, 0], c: PLATE });
  for (let k = -1; k <= 1; k++) b.spike([lh[0] + k * 0.11, lh[1] - 0.15, lh[2] + 0.15], [lh[0] + k * 0.15, lh[1] - 0.5, lh[2] + 0.42], 0.045, 3, DARK);
  // rune glaive
  b.frame([-1.0, 2.3, 0.55], [0.12, 0, 0.06], () => {
    b.seg([0, -1.98, 0], [0, 1.5, 0], 0.045, 0.045, 5, DARK);
    b.add(Box(0.14, 0.18, 0.14), { p: [0, 1.5, 0], c: GOLD });
    b.sym((s) => b.spike([0, 1.55, 0], [s * 0.3, 1.78, 0], 0.05, 3, GOLD)); // cross guard prongs
    b.add(Oct(0.5), { p: [-0.06, 2.2, 0], s: [0.6, 1.5, 0.12], c: PLATE }); // blade
    b.spike([0.1, 2.0, 0], [0.5, 1.8, 0], 0.12, 3, PLATE, [1, 0.3]); // back hook
    b.add(Box(0.045, 1.05, 0.1), { p: [-0.06, 2.2, 0], c: null }); // rune fuller
    for (let i = 0; i < 3; i++) b.add(Oct(0.1 - i * 0.015), { p: [-0.06, 1.88 + i * 0.3, 0], s: [1.1, 1.5, 0.9], c: null }); // rune diamonds
    b.add(Oct(0.1), { p: [0, 1.6, 0], s: [1, 1, 1], c: null });
    b.spike([0, -1.98, 0], [0, -2.15, 0], 0.07, 4, GOLD);
  });
  if (v === 1) b.sym((s) => { // cathedral spires flanking the halo
    b.seg([s * 0.45, 3.2, -0.38], [s * 0.6, 4.1, -0.45], 0.09, 0.07, 4, PLATE);
    b.spike([s * 0.6, 4.1, -0.45], [s * 0.66, 4.45, -0.47], 0.08, 4, PLATE);
    b.add(Oct(0.06), { p: [s * 0.61, 4.14, -0.37], s: [0.7, 1.6, 0.7], c: null });
  });
  if (v === 2) b.sym((s) => { // swept helm wings
    b.frame([s * 0.24, 3.92, 0.0], [0, 0, -s * 0.9], () => {
      b.add(Oct(0.3), { p: [0, 0.3, -0.12], s: [0.12, 1.5, 0.5], r: [-0.4, 0, 0], c: BONE });
    });
  });
}

const BUILDERS = { ghoul, acolyte, juggernaut, warden };

export function buildMobGeometry(type, variant = 0) {
  const fn = BUILDERS[type];
  if (!fn) throw new Error('unknown mob type ' + type);
  const v = ((variant % MOB_MESH[type].variants) + MOB_MESH[type].variants) % MOB_MESH[type].variants;
  const b = new Builder();
  fn(b, v);
  return b.build();
}
