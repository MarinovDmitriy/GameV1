// Procedural low-poly enemy meshes (dark-fantasy, faceted, emissive accents) with a tiny vertex "rig".
// Each type × variant is ONE merged, non-indexed geometry for InstancedMesh rendering:
//   position, color (linear albedo; for glow vertices: emissive intensity), aMat = (part id, roughness, cloth flex 0..1, glow 0/1)
// Parts are rigid bones: MOB_MESH[type].rig.piv[part] is the pivot (rest pose, model space), rig.par[part] the parent (-1 = none).
// mobRender.js poses the parts in the vertex shader (walk cycle, windup, strike, flinch, death) from per-instance attributes.
// Model space: origin at the feet, facing +Z, +Y up, metres. "L" = +X side, "R" = -X side.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ConvexGeometry } from 'three/examples/jsm/geometries/ConvexGeometry.js';

// part ids (shared by all archetypes; unused ones simply hold no vertices)
export const P = { ROOT: 0, TORSO: 1, HEAD: 2, UAL: 3, FAL: 4, UAR: 5, FAR: 6, THL: 7, SHL: 8, THR: 9, SHR: 10, CLOTH: 11, PROP: 12, EXTRA: 13, JAW: 14, EXTRA2: 15 };
export const NPARTS = 16;
const rig = (piv, par) => {
  const P16 = Array.from({ length: NPARTS }, (_, i) => piv[i] ?? [0, 0, 0]);
  const R16 = Array.from({ length: NPARTS }, (_, i) => par[i] ?? -1);
  return { piv: P16, par: R16 };
};
//                    ROOT TORSO HEAD UAL FAL UAR FAR THL SHL THR SHR CLOTH PROP EXTRA JAW
const BIPED_PAR = [-1, 0, 1, 1, 3, 1, 5, 0, 7, 0, 9, 1, 0, 1, 2];

export const MOB_MESH = {
  ghoul: {
    height: 1.7, radius: 0.5, variants: 3, accents: [0xff2a3a, 0x7dff8a, 0xffb02e], head: { y: 1.58, z: 0.12, r: 0.21 }, stride: 2.6,
    rig: rig([[0, 0.9, -0.12], [0, 0.95, -0.12], [0, 1.42, 0.44], [0.36, 1.45, 0.34], [0.52, 1.08, 0.5], [-0.36, 1.45, 0.34], [-0.52, 1.08, 0.5],
      [0.2, 0.86, -0.12], [0.28, 0.52, 0.16], [-0.2, 0.86, -0.12], [-0.28, 0.52, 0.16], [0, 1.3, -0.3], [0, 0, 0], [0, 0, 0], [0, 1.36, 0.66]], BIPED_PAR),
  },
  acolyte: {
    height: 2.4, radius: 0.5, variants: 3, accents: [0x3ff0e0, 0xff3fd0, 0xf0e6d6], head: { y: 2.05, z: 0.05, r: 0.21 }, stride: 3,
    rig: rig([[0, 1.2, 0], [0, 1.25, 0], [0, 1.86, 0], [0.3, 1.7, 0], [0, 0, 0], [-0.3, 1.7, 0], [-0.47, 1.32, 0.22],
      [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 1.25, 0], [0, 1.42, 0.7], [0, 1.95, -0.1], [0, 0, 0]], [-1, 0, 1, 1, 3, 1, 5, 0, 7, 0, 9, 0, 0, 0, 2]),
  },
  juggernaut: {
    height: 3.2, radius: 1.1, variants: 3, accents: [0xff6a1f, 0xb04dff, 0xffc94a], head: { y: 2.95, z: 0.2, r: 0.32 }, stride: 2.3,
    rig: rig([[0, 1.25, -0.1], [0, 1.55, 0], [0, 2.3, 0.7], [1.1, 2.3, 0.2], [1.28, 1.55, 0.32], [-1.1, 2.3, 0.2], [-1.28, 1.55, 0.32],
      [0.45, 1.18, -0.12], [0.56, 0.66, 0.1], [-0.45, 1.18, -0.12], [-0.56, 0.66, 0.1], [0, 2.6, -0.6], [0, 0, 0], [0, 0, 0], [0, 0, 0]], BIPED_PAR),
  },
  imp: {
    height: 1.09, radius: 0.32, variants: 3, accents: [0xff6a1f, 0xffd23a, 0xff2a55], head: { y: 0.92, z: 0.2, r: 0.15 }, stride: 1.4,
    rig: rig([[0, 0.44, -0.02], [0, 0.46, -0.02], [0, 0.72, 0.12], [0.15, 0.66, 0.08], [0.24, 0.5, 0.15], [-0.15, 0.66, 0.08], [-0.24, 0.5, 0.15],
      [0.1, 0.42, -0.02], [0.14, 0.26, 0.08], [-0.1, 0.42, -0.02], [-0.14, 0.26, 0.08], [0, 0.44, -0.12], [0, 0, 0], [0.06, 0.66, -0.1], [0, 0.74, 0.22], [-0.06, 0.66, -0.1]],
    [-1, 0, 1, 1, 3, 1, 5, 0, 7, 0, 9, 0, -1, 1, 2, 1]),
  },
  bloater: {
    height: 2.1, radius: 0.8, variants: 3, accents: [0x9dff3a, 0xffb22e, 0xd04dff], head: { y: 1.93, z: 0.12, r: 0.21 }, stride: 1.5,
    rig: rig([[0, 0.72, 0], [0, 0.8, 0], [0, 1.85, 0.15], [0.62, 1.62, 0.02], [0.8, 1.2, 0.12], [-0.62, 1.62, 0.02], [-0.8, 1.2, 0.12],
      [0.32, 0.7, 0], [0.36, 0.4, 0.08], [-0.32, 0.7, 0], [-0.36, 0.4, 0.08], [0, 0.8, 0], [0, 0, 0], [0, 0, 0], [0, 1.93, 0.3]], BIPED_PAR),
  },
  wraith: {
    height: 2.2, radius: 0.55, variants: 3, accents: [0x6ae8ff, 0xb08aff, 0x9dffd0], head: { y: 1.6, z: 0.1, r: 0.19 }, stride: 3,
    rig: rig([[0, 1.3, 0], [0, 1.4, 0], [0, 1.95, 0.1], [0.3, 1.78, 0.03], [0.48, 1.4, 0.22], [-0.3, 1.78, 0.03], [-0.48, 1.4, 0.22],
      [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 1.3, 0], [0, 0, 0], [0, 0, 0], [0, 1.98, 0.18]], [-1, 0, 1, 1, 3, 1, 5, -1, -1, -1, -1, 0, -1, -1, 2]),
  },
  shieldbearer: {
    height: 2.5, radius: 0.85, variants: 4, accents: [0xffb84a, 0x6ad8ff, 0xff4a3a], head: { y: 2.3, z: 0.08, r: 0.22 }, stride: 2.2,
    rig: rig([[0, 1.1, 0], [0, 1.2, 0], [0, 2.05, 0.05], [0.42, 1.85, 0], [0.55, 1.4, 0.18], [-0.42, 1.85, 0], [-0.55, 1.4, 0.1],
      [0.22, 1.1, 0], [0.26, 0.6, 0.08], [-0.22, 1.1, 0], [-0.26, 0.6, 0.08], [0, 1.15, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]], [-1, 0, 1, 1, 3, 1, 5, 0, 7, 0, 9, 0, -1, -1, -1]),
  },
  priest: {
    height: 2.3, radius: 0.55, variants: 3, accents: [0x9dff3a, 0xc6ff4a, 0x6affb0], head: { y: 2.12, z: 0.05, r: 0.19 }, stride: 1.8,
    rig: rig([[0, 1.0, 0], [0, 1.05, 0], [0, 1.85, 0.18], [0.3, 1.65, 0.05], [0.4, 1.25, 0.2], [-0.3, 1.65, 0.05], [-0.42, 1.28, 0.2],
      [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 1.1, 0], [-0.45, 0.98, 0.32], [0, 0, 0], [0, 0, 0]], [-1, 0, 1, 1, 3, 1, 5, -1, -1, -1, -1, 0, 6, -1, -1]),
  },
  champion: {
    height: 2.3, radius: 0.75, variants: 2, accents: [0xff3a2a, 0xffb02e], head: { y: 2.13, z: 0.15, r: 0.25 }, stride: 2.8,
    rig: rig([[0, 1.18, -0.1], [0, 1.25, -0.1], [0, 1.95, 0.5], [0.5, 1.9, 0.3], [0.72, 1.45, 0.45], [-0.5, 1.9, 0.3], [-0.72, 1.45, 0.4],
      [0.28, 1.15, -0.1], [0.36, 0.68, 0.18], [-0.28, 1.15, -0.1], [-0.36, 0.68, 0.18], [0, 1.2, -0.25], [-0.66, 1.12, 0.75], [0, 0, 0], [0, 1.86, 0.62]],
    [-1, 0, 1, 1, 3, 1, 5, 0, 7, 0, 9, 0, 6, -1, 2]),
  },
  flayed: null,   // filled below: the ghoul's procedural body stands in until the skinned GLB is parsed
  warden: {
    height: 4.6, radius: 1.3, variants: 3, accents: [0xffd35a, 0xff3048], head: { y: 4.25, z: 0.1, r: 0.38 }, stride: 3.2,
    rig: rig([[0, 2.0, 0], [0, 2.2, 0], [0, 3.55, 0.05], [0.85, 3.3, 0], [1.15, 2.6, 0.05], [-0.82, 3.28, 0], [-1.02, 2.7, 0.25],
      [0.38, 2.0, -0.02], [0.46, 1.12, 0.14], [-0.38, 2.0, -0.02], [-0.46, 1.12, 0.14], [0, 3.3, -0.42], [-1.0, 2.3, 0.55], [0, 3.95, -0.42], [0, 0, 0]],
    [-1, 0, 1, 1, 3, 1, 5, 0, 7, 0, 9, 1, 6, 1, 2]),   // PROP = glaive, held in the right hand
  },
};

// ---------------------------------------------------------------- builder
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3();
const _Y = new THREE.Vector3(0, 1, 0), _c = new THREE.Color();
// material spec: number = albedo hex (rough 0.8); M(hex, rough); null = glow ×1; G(k) = glow ×k
const M = (c, r = 0.8) => ({ c, r });
const G = (k) => ({ g: k });

class Builder {
  constructor() { this.geos = []; this.stack = [new THREE.Matrix4()]; this.pid = 0; this.flexR = null; }
  get top() { return this.stack[this.stack.length - 1]; }
  // nested transform frame: pos, euler rotation [x,y,z]
  frame(p, r, fn) {
    _e.set(r[0], r[1], r[2]); _q.setFromEuler(_e);
    const m = new THREE.Matrix4().compose(_v.fromArray(p), _q, _s.set(1, 1, 1));
    this.stack.push(this.top.clone().multiply(m)); fn(); this.stack.pop();
  }
  part(id, fn) { const o = this.pid; this.pid = id; fn(); this.pid = o; }
  // cloth: vertices get flex weight 0 at y0 .. amt at y1 (model space after transform)
  flex(y0, y1, fn, amt = 1) { const o = this.flexR; this.flexR = [y0, y1, amt]; fn(); this.flexR = o; }
  _push(geo, local, mat) {
    let g = geo.index ? geo.toNonIndexed() : geo;
    geo !== g && geo.dispose();
    g.deleteAttribute('uv'); g.deleteAttribute('normal');
    g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(this.top, local));
    if (mat == null) mat = { g: 1 }; else if (typeof mat === 'number') mat = { c: mat, r: 0.8 };
    const glow = mat.g != null;
    if (glow) _c.setRGB(mat.g, mat.g, mat.g); else _c.setHex(mat.c); // sRGB -> linear working space
    const pos = g.attributes.position, n = pos.count, col = new Float32Array(n * 3), am = new Float32Array(n * 4), F = this.flexR;
    for (let i = 0; i < n; i++) {
      col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b;
      const f = F ? Math.min(1, Math.max(0, (F[0] - pos.getY(i)) / (F[0] - F[1]))) * F[2] : 0;
      am[i * 4] = this.pid; am[i * 4 + 1] = glow ? 1 : mat.r; am[i * 4 + 2] = f; am[i * 4 + 3] = glow ? 1 : 0;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('aMat', new THREE.BufferAttribute(am, 4));
    this.geos.push(g);
  }
  // place a primitive. o: { p, r, s, c (material spec) }
  add(geo, o = {}) {
    _e.set(...(o.r || [0, 0, 0])); _q.setFromEuler(_e);
    const s = o.s == null ? [1, 1, 1] : typeof o.s === 'number' ? [o.s, o.s, o.s] : o.s;
    this._push(geo, new THREE.Matrix4().compose(_v.fromArray(o.p || [0, 0, 0]), _q, _s.fromArray(s)), o.c);
  }
  // tapered prism from a -> b (ra at a, rb at b). squash = [x,z] scale of cross-section. twist = roll about axis
  seg(a, b, ra, rb, sides, c, squash, twist = 0, open = false) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), len = d.length();
    const g = new THREE.CylinderGeometry(rb, ra, len, sides, 1, open);
    if (squash) g.scale(squash[0], 1, squash[1]);
    if (twist) g.rotateY(twist);
    const q = new THREE.Quaternion().setFromUnitVectors(_Y, d.normalize());
    this._push(g, new THREE.Matrix4().compose(A.add(B).multiplyScalar(0.5), q, _s.set(1, 1, 1)), c);
  }
  // cone with base centre at a and apex at b (open base: it always sits inside something)
  spike(a, b, r, sides, c, squash) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), len = d.length();
    const g = new THREE.ConeGeometry(r, len, sides, 1, true);
    if (squash) g.scale(squash[0], 1, squash[1]);
    const q = new THREE.Quaternion().setFromUnitVectors(_Y, d.normalize());
    this._push(g, new THREE.Matrix4().compose(A.add(B).multiplyScalar(0.5), q, _s.set(1, 1, 1)), c);
  }
  // curved horn/claw: a -> mid (bent by `bend` vector) -> tip
  horn(a, b, bend, r, sides, c) {
    const m = [(a[0] + b[0]) / 2 + bend[0], (a[1] + b[1]) / 2 + bend[1], (a[2] + b[2]) / 2 + bend[2]];
    this.seg(a, m, r, r * 0.62, sides, c, null, 0, true); this.spike(m, b, r * 0.62, sides, c);
  }
  // bevelled (chamfered) box — armour plates
  plate(w, h, d, bev, o) { this.add(bevelBox(w, h, d, bev), o); }
  hull(points, o) { this.add(new ConvexGeometry(points.map((p) => new THREE.Vector3(...p))), o); }
  // run fn for both sides (s = +1 / -1); fn must mirror x and the y/z rotations itself
  sym(fn) { fn(1); fn(-1); }
  build() {
    const geo = mergeGeometries(this.geos, false);
    this.geos.forEach((g) => g.dispose());
    geo.computeBoundingSphere(); geo.computeBoundingBox();
    return { geometry: geo, triangles: geo.attributes.position.count / 3 };
  }
}

function bevelBox(w, h, d, b) {
  const x = w / 2, y = h / 2, z = d / 2, pts = [];
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
    pts.push(new THREE.Vector3(sx * (x - b), sy * y, sz * (z - b)));
    pts.push(new THREE.Vector3(sx * x, sy * (y - b), sz * (z - b)));
    pts.push(new THREE.Vector3(sx * (x - b), sy * (y - b), sz * z));
  }
  return new ConvexGeometry(pts);
}

const Box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const Oct = (r) => new THREE.OctahedronGeometry(r, 0);
const Dod = (r) => new THREE.DodecahedronGeometry(r, 0);
const Ico = (r, d = 0) => new THREE.IcosahedronGeometry(r, d);
const Cyl = (rt, rb, h, n) => new THREE.CylinderGeometry(rt, rb, h, n, 1);
const Cone = (r, h, n) => new THREE.ConeGeometry(r, h, n, 1);
const Tor = (R, t, rs, ts, arc) => new THREE.TorusGeometry(R, t, rs, ts, arc);

// ---------------------------------------------------------------- GHOUL
// emaciated grave-stalker: digitigrade legs, spine ridge, cracked ribcage with a glowing heart, tattered shroud,
// long skull with a hinged jaw (opens on the windup), long curved bone claws
function ghoul(b, v) {
  const SKIN = M(0x5c5262, 0.62), SKIN2 = M(0x3a3241, 0.7), SINEW = M(0x4c2630, 0.55), BONE = M(0xb6a68c, 0.42),
    SHROUD = M(0x1c1720, 0.95), SHROUD2 = M(0x2a1f2a, 0.95), DARK = M(0x0a070b, 0.9);
  b.sym((s) => {
    const L = s > 0, hip = [s * 0.2, 0.86, -0.12], knee = [s * 0.28, 0.52, 0.16], ank = [s * 0.26, 0.17, -0.14], toe = [s * 0.27, 0.05, 0.16];
    b.part(L ? P.THL : P.THR, () => {
      b.seg(hip, knee, 0.115, 0.085, 6, SKIN2);
      b.seg([s * 0.22, 0.8, -0.06], [s * 0.27, 0.58, 0.14], 0.06, 0.04, 4, SINEW); // hamstring
    });
    b.part(L ? P.SHL : P.SHR, () => {
      b.add(Oct(0.085), { p: knee, s: [1, 1, 1.25], c: SKIN });
      b.horn([s * 0.29, 0.56, 0.2], [s * 0.33, 0.78, 0.33], [0, -0.02, 0.06], 0.03, 4, BONE); // knee spur
      b.seg(knee, ank, 0.08, 0.052, 6, SKIN2);
      b.seg(ank, toe, 0.062, 0.045, 5, SKIN2, [1.5, 0.75]);
      for (let k = -1; k <= 1; k++) b.horn([s * 0.27 + k * 0.05, 0.05, 0.17], [s * 0.27 + k * 0.08, -0.0, 0.36], [0, 0.04, 0], 0.025, 4, BONE);
      b.spike([s * 0.26, 0.15, -0.18], [s * 0.26, 0.1, -0.32], 0.03, 4, BONE); // dew claw
    });
  });
  b.part(P.ROOT, () => {
    b.add(Dod(0.19), { p: [0, 0.9, -0.12], s: [1.3, 0.75, 1], c: SKIN2 });
    b.add(Box(0.3, 0.08, 0.2), { p: [0, 0.84, 0.0], r: [0.2, 0, 0], c: SHROUD2 }); // loin wrap
  });
  b.part(P.TORSO, () => {
    // hunched torso + ribcage + hump
    b.seg([0, 0.92, -0.12], [0, 1.32, 0.28], 0.17, 0.27, 7, SKIN, [1.15, 0.9]);
    b.add(Ico(0.3), { p: [0, 1.33, 0.3], r: [0.6, 0, 0], s: [1.25, 0.85, 1.05], c: SKIN });
    b.add(Dod(0.23), { p: [0, 1.52, 0.06], r: [0.4, 0.3, 0], s: [1.2, 0.9, 1], c: SKIN });
    // chest cavity: dark split ribs over a glowing heart
    b.add(Oct(0.1), { p: [0, 1.22, 0.56], s: [0.9, 1.2, 0.6], c: G(1.4) });
    b.add(Box(0.3, 0.42, 0.08), { p: [0, 1.22, 0.53], r: [0.6, 0, 0], c: DARK });
    b.sym((s) => {
      for (let i = 0; i < 3; i++) {
        const y = 1.1 + i * 0.12, z = 0.5 - i * 0.06;
        b.seg([s * 0.04, y, z + 0.06], [s * 0.3, y + 0.02, z - 0.1], 0.025, 0.02, 4, BONE); // ribs
        b.add(Box(0.04, 0.03, 0.24), { p: [s * 0.37, 1.24 + i * 0.1, 0.28 - i * 0.05], r: [0.6, s * 0.15, 0], c: DARK });
      }
    });
    // spine ridge
    for (let i = 0; i < 6; i++) {
      const k = i / 5, y = 1.0 + k * 0.68, z = -0.34 + k * 0.5;
      b.horn([0, y, z], [0, y + 0.17 - k * 0.04, z - 0.14], [0, 0.0, 0.04], 0.045 - k * 0.012, 4, BONE);
    }
    // shroud draped over back and shoulders
    b.add(Cone(0.5, 1.0, 7), { p: [0, 1.15, -0.08], r: [0.75, 0, 0], c: SHROUD });
    b.add(Cone(0.3, 0.44, 6), { p: [0, 1.5, 0.52], r: [1.05, 0, 0], c: SHROUD }); // cowl behind the skull
  });
  b.part(P.CLOTH, () => b.flex(1.0, 0.1, () => {
    const rags = [[-0.42, 0.22], [-0.28, 0.36], [-0.12, 0.3], [0.02, 0.46], [0.16, 0.28], [0.3, 0.38], [0.44, 0.2], [0.34, -0.05], [-0.36, -0.06]];
    rags.forEach(([x, l], i) => b.spike([x, 0.84 - (i % 2) * 0.05, -0.42 + Math.abs(x) * 0.25], [x * 1.15, 0.82 - l - 0.25, -0.52 + Math.abs(x) * 0.2], 0.08, 3, i % 3 ? SHROUD : SHROUD2, [1.4, 0.35]));
  }));
  b.part(P.HEAD, () => {
    b.seg([0, 1.42, 0.42], [0, 1.41, 0.7], 0.085, 0.075, 5, SKIN2);
    b.add(Oct(0.175), { p: [0, 1.43, 0.8], s: [0.95, 0.8, 1.55], c: SKIN });
    b.add(Dod(0.12), { p: [0, 1.5, 0.7], s: [1.1, 0.8, 1.2], c: SKIN }); // cranium
    b.add(Box(0.2, 0.04, 0.1), { p: [0, 1.48, 0.9], r: [-0.25, 0, 0], c: BONE }); // brow ridge
    b.sym((s) => {
      b.add(Oct(0.045), { p: [s * 0.075, 1.445, 0.955], s: [1.6, 0.8, 1], c: G(1.6) }); // eyes
      b.add(Box(0.07, 0.07, 0.02), { p: [s * 0.075, 1.445, 0.94], c: DARK }); // sockets
      for (let k = 0; k < 3; k++) b.spike([s * (0.03 + k * 0.035), 1.37, 0.96 - k * 0.06], [s * (0.03 + k * 0.035), 1.31, 0.97 - k * 0.06], 0.014, 3, BONE); // upper fangs
    });
    b.add(Box(0.1, 0.06, 0.1), { p: [0, 1.35, 0.86], c: G(0.9) }); // maw glow
    if (v === 0) b.sym((s) => b.horn([s * 0.08, 1.52, 0.74], [s * 0.22, 1.66, 0.44], [s * 0.04, 0.06, 0.02], 0.045, 5, BONE)); // swept-back horns
    if (v === 2) b.horn([-0.07, 1.52, 0.78], [-0.14, 1.74, 0.66], [-0.03, 0, 0.05], 0.04, 5, BONE); // single horn
  });
  b.part(P.JAW, () => {
    b.add(Box(0.16, 0.05, 0.24), { p: [0, 1.31, 0.8], r: [0.25, 0, 0], c: SKIN2 });
    b.sym((s) => { for (let k = 0; k < 2; k++) b.spike([s * (0.04 + k * 0.03), 1.33, 0.88 - k * 0.07], [s * (0.04 + k * 0.03), 1.4, 0.89 - k * 0.07], 0.014, 3, BONE); });
  });
  // long reaching claw arms
  b.sym((s) => {
    const L = s > 0, sh = [s * 0.36, 1.45, 0.34], el = [s * 0.52, 1.08, 0.5], wr = [s * 0.4, 0.86, 1.02];
    b.part(L ? P.UAL : P.UAR, () => {
      b.add(Dod(0.12), { p: sh, c: SKIN });
      b.seg(sh, el, 0.09, 0.065, 6, SKIN);
      b.spike([sh[0] + s * 0.05, sh[1] + 0.06, sh[2] - 0.05], [sh[0] + s * 0.16, sh[1] + 0.22, sh[2] - 0.16], 0.04, 4, BONE); // shoulder spur
    });
    b.part(L ? P.FAL : P.FAR, () => {
      b.add(Oct(0.07), { p: el, c: SKIN2 });
      b.seg(el, wr, 0.068, 0.045, 6, SKIN2);
      b.seg([el[0], el[1] - 0.03, el[2] + 0.02], [wr[0] + s * 0.03, wr[1] + 0.02, wr[2] - 0.12], 0.035, 0.02, 4, SINEW);
      b.add(Box(0.13, 0.055, 0.15), { p: [wr[0], wr[1], wr[2] + 0.04], r: [0.5, 0, 0], c: SKIN2 });
      for (let k = -1; k <= 1; k++) b.horn([wr[0] + k * 0.045, wr[1] - 0.01, wr[2] + 0.07], [wr[0] + k * 0.11 + s * 0.02, wr[1] - 0.34, wr[2] + 0.38], [0, 0.07, 0.06], 0.026, 4, BONE);
    });
  });
  if (v === 1) b.part(P.TORSO, () => [[1.7, 0.1, 0.2], [1.6, -0.12, 0.17], [1.44, -0.3, 0.14]].forEach(([y, z, l]) => // tall bone spines on the hump
    b.horn([0, y - 0.08, z], [0, y + l + 0.05, z - 0.2], [0, 0, 0.05], 0.06, 5, BONE)));
  if (v === 2) b.part(P.UAL, () => { // bone pauldron on one shoulder
    b.add(Ico(0.17), { p: [0.4, 1.56, 0.3], s: [1.1, 0.6, 1], c: BONE });
    b.horn([0.44, 1.6, 0.3], [0.64, 1.9, 0.18], [0.03, 0, 0.04], 0.05, 5, BONE);
    b.horn([0.36, 1.62, 0.36], [0.42, 1.84, 0.5], [0.03, 0, -0.02], 0.04, 5, BONE);
  });
}

// ---------------------------------------------------------------- ACOLYTE
// floating hooded cultist: layered dark robe with gilt trim and tattered hem, high collar + pointed hood with a void face,
// bony hands, ornate crescent staff (right), spinning crystalline sigil (front)
function acolyte(b, v) {
  const ROBE = M(0x34161e, 0.85), ROBE2 = M(0x1d0f16, 0.9), MANTLE = M(0x17121c, 0.88), TRIM = M(0x8f6a2a, 0.3), VOID = M(0x020102, 1),
    WOOD = M(0x2a1d16, 0.75), BONE = M(0xb3a58f, 0.45), IRON = M(0x3a3640, 0.35);
  const g0 = 0.28; // float gap
  b.part(P.ROOT, () => b.flex(1.25, g0 - 0.25, () => {
    b.add(Cyl(0.24, 0.5, 1.5, 9), { p: [0, g0 + 0.75, 0], r: [0, 0.2, 0], c: ROBE2 });
    // open outer coat: two panels + gilt edges
    b.sym((s) => {
      b.hull([[s * 0.06, 1.3, 0.24], [s * 0.3, 1.3, 0.12], [s * 0.14, g0, 0.48], [s * 0.52, g0 - 0.02, 0.18], [s * 0.3, 1.28, -0.1], [s * 0.5, g0, -0.2]], { c: ROBE });
      b.seg([s * 0.07, 1.28, 0.25], [s * 0.15, g0 + 0.02, 0.5], 0.02, 0.02, 4, TRIM);
    });
    for (let i = 0; i < 9; i++) { // ragged hem points
      const a = (i / 9) * Math.PI * 2 + 0.2 + Math.PI / 9, r = 0.44;
      b.spike([Math.sin(a) * r, g0 + 0.1, Math.cos(a) * r], [Math.sin(a) * r * 1.1, g0 - 0.18 - (i % 2) * 0.1, Math.cos(a) * r * 1.1], 0.1, 3, i % 2 ? ROBE : ROBE2, [1, 0.45]);
    }
    b.add(Box(0.18, 1.0, 0.04), { p: [0, g0 + 0.62, 0.38], r: [-0.21, 0, 0], c: MANTLE }); // inner tabard
    b.add(Box(0.04, 0.95, 0.05), { p: [0, g0 + 0.62, 0.4], r: [-0.21, 0, 0], c: TRIM });
    b.add(Oct(0.06), { p: [0, g0 + 0.55, 0.43], s: [0.8, 1.6, 0.5], c: G(1) }); // rune on the tabard
  }));
  b.part(P.TORSO, () => {
    b.add(Cyl(0.27, 0.3, 0.5, 9), { p: [0, 1.48, 0], c: ROBE });
    b.add(Cyl(0.31, 0.33, 0.1, 9), { p: [0, 1.22, 0], c: TRIM }); // sash
    b.sym((s) => b.add(Oct(0.04), { p: [s * 0.12, 1.2, 0.3], s: [0.7, 1.4, 0.5], c: G(0.8) })); // talismans
    b.add(Cone(0.55, 0.5, 9), { p: [0, 1.78, 0], c: MANTLE }); // capelet
    b.add(Cyl(0.555, 0.565, 0.05, 9), { p: [0, 1.535, 0], c: TRIM });
    for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2 + 0.4; b.spike([Math.sin(a) * 0.46, 1.58, Math.cos(a) * 0.46], [Math.sin(a) * 0.62, 1.38, Math.cos(a) * 0.62], 0.08, 3, MANTLE, [1, 0.4]); }
    // high collar spikes
    b.sym((s) => b.spike([s * 0.2, 1.88, -0.08], [s * 0.3, 2.2, -0.16], 0.07, 4, MANTLE, [1, 0.5]));
  });
  b.part(P.HEAD, () => b.frame([0, 1.98, 0.02], [0.22, 0, 0], () => {
    b.add(Cone(0.46, 1.08, 4), { p: [0, 0.15, -0.07], r: [0, Math.PI / 4, 0], s: [1, 1, 1.12], c: MANTLE });
    b.add(Cone(0.48, 0.12, 4), { p: [0, -0.33, -0.07], r: [Math.PI, Math.PI / 4, 0], s: [1, 1, 1.12], c: TRIM }); // gilt hood rim
    b.add(Cone(0.22, 0.46, 3), { p: [0, -0.04, 0.22], r: [Math.PI - 0.2, 0, 0], s: [1, 1, 0.25], c: VOID });
    b.sym((s) => b.add(Oct(0.045), { p: [s * 0.075, -0.02, 0.25], s: [0.6, 1.6, 0.5], c: G(1.5) })); // rune eyes
    b.add(Oct(0.025), { p: [0, 0.09, 0.24], s: [0.6, 1.4, 0.5], c: G(1.2) }); // third eye
    if (v === 2) b.sym((s) => { // bone horns curling off the hood
      b.seg([s * 0.15, 0.1, -0.04], [s * 0.34, 0.26, -0.12], 0.05, 0.04, 5, BONE);
      b.horn([s * 0.34, 0.26, -0.12], [s * 0.36, 0.56, -0.26], [s * 0.05, 0, 0.03], 0.04, 5, BONE);
    });
  }));
  // left (+x) sleeve reaches toward the sigil
  b.part(P.UAL, () => {
    b.seg([0.3, 1.7, 0], [0.22, 1.38, 0.42], 0.1, 0.16, 6, MANTLE);
    b.add(Cyl(0.165, 0.165, 0.05, 6), { p: [0.22, 1.38, 0.42], r: [-1.2, 0, 0.25], c: TRIM });
    b.add(Dod(0.055), { p: [0.2, 1.35, 0.5], c: BONE });
    for (let k = -1; k <= 1; k++) b.spike([0.2 + k * 0.03, 1.36, 0.53], [0.2 + k * 0.05, 1.4, 0.68], 0.014, 3, BONE); // fingers
  });
  // right (-x) sleeve + staff
  b.part(P.UAR, () => {
    b.seg([-0.3, 1.7, 0], [-0.46, 1.34, 0.18], 0.1, 0.16, 6, MANTLE);
    b.add(Cyl(0.165, 0.165, 0.05, 6), { p: [-0.46, 1.34, 0.18], r: [-0.4, 0, -0.4], c: TRIM });
  });
  b.part(P.FAR, () => {
    b.add(Dod(0.06), { p: [-0.49, 1.31, 0.22], c: BONE });
    b.seg([-0.52, 0.2, 0.25], [-0.5, 2.3, 0.2], 0.034, 0.028, 6, WOOD);
    for (const y of [0.6, 1.0, 1.7, 2.1]) b.add(Cyl(0.042, 0.042, 0.05, 6), { p: [-0.51, y, 0.22], c: IRON });
    b.spike([-0.52, 0.2, 0.25], [-0.52, 0.02, 0.25], 0.04, 4, IRON);
    // crescent head with a caged crystal
    b.frame([-0.5, 2.42, 0.2], [0, 0, 0], () => {
      b.add(Tor(0.17, 0.025, 4, 9, Math.PI * 1.4), { r: [0, 0, -Math.PI * 0.2], c: TRIM });
      b.sym((s) => b.horn([s * 0.16, 0.08, 0], [s * 0.1, 0.32, 0], [s * 0.06, 0, 0], 0.025, 4, TRIM));
      b.add(Oct(0.08), { p: [0, 0.06, 0], s: [1, 2, 1], c: G(1.6) });
    });
  });
  // floating crystalline sigil (spins; flares on the windup)
  b.part(P.PROP, () => b.frame([0, 1.42, 0.7], [0, 0, 0], () => {
    b.add(Oct(0.12), { s: [0.8, 1.35, 0.8], c: G(1.5) });
    b.add(Tor(0.25, 0.016, 3, 8), { r: [0, 0, Math.PI / 8], c: G(1.1) });
    b.add(Tor(0.17, 0.012, 3, 6), { c: G(0.8) });
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; b.add(Oct(0.04), { p: [Math.cos(a) * 0.34, Math.sin(a) * 0.34, 0], s: [0.5, 1.4, 0.5], r: [0, 0, a - Math.PI / 2], c: G(1.2) }); }
  }));
  if (v === 1) b.part(P.EXTRA, () => b.sym((s) => { // orbiting shards over the shoulders
    b.add(Oct(0.09), { p: [s * 0.55, 2.05, -0.1], s: [0.7, 2.2, 0.7], r: [0, 0, -s * 0.25], c: G(1.3) });
    b.add(Oct(0.05), { p: [s * 0.66, 1.76, -0.12], s: [0.7, 2.0, 0.7], r: [0, 0, -s * 0.4], c: G(1.1) });
    b.add(Oct(0.045), { p: [0, 2.0, s * -0.55], s: [0.7, 2.0, 0.7], c: G(1.1) });
  }));
}

// ---------------------------------------------------------------- JUGGERNAUT
// massive hunched stone-and-iron brute: magma veins through cracked stone, bevelled riveted plates,
// spiked pauldrons, molten core behind chest slats, spiked club fists
function juggernaut(b, v) {
  const STONE = M(0x3b3538, 0.92), STONE2 = M(0x2a2528, 0.95), IRON = M(0x45404a, 0.42), IRON2 = M(0x2c2830, 0.5),
    DARK = M(0x0e0b0f, 0.9), RIVET = M(0x6f6670, 0.25), BONE = M(0xa99a84, 0.5), CHAIN = M(0x24202a, 0.85);
  const crack = (a, c) => b.seg(a, c, 0.025, 0.018, 3, G(0.85));
  b.sym((s) => {
    const L = s > 0, hip = [s * 0.45, 1.18, -0.12], kn = [s * 0.56, 0.66, 0.1], an = [s * 0.56, 0.2, -0.04];
    b.part(L ? P.THL : P.THR, () => {
      b.seg(hip, kn, 0.28, 0.23, 7, STONE);
      crack([s * 0.7, 1.05, 0.0], [s * 0.75, 0.78, 0.12]);
      b.plate(0.42, 0.42, 0.14, 0.04, { p: [s * 0.52, 0.95, 0.18], r: [-0.25, 0, 0], c: IRON2 }); // thigh plate
    });
    b.part(L ? P.SHL : P.SHR, () => {
      b.seg(kn, an, 0.22, 0.26, 7, STONE);
      crack([s * 0.74, 0.55, 0.05], [s * 0.78, 0.3, -0.02]);
      b.plate(0.4, 0.38, 0.2, 0.05, { p: [kn[0], kn[1], kn[2] + 0.17], r: [-0.2, 0, 0], c: IRON }); // knee plate
      b.spike([kn[0], kn[1] + 0.05, kn[2] + 0.26], [kn[0], kn[1] + 0.12, kn[2] + 0.48], 0.07, 4, RIVET);
      b.plate(0.52, 0.26, 0.76, 0.06, { p: [s * 0.56, 0.13, 0.1], c: IRON }); // sabaton
      b.plate(0.46, 0.13, 0.22, 0.03, { p: [s * 0.56, 0.18, 0.5], r: [0.5, 0, 0], c: DARK });
      for (let k = -1; k <= 1; k++) b.spike([s * 0.56 + k * 0.15, 0.1, 0.5], [s * 0.56 + k * 0.17, 0.05, 0.66], 0.045, 4, BONE);
    });
  });
  b.part(P.ROOT, () => {
    b.plate(1.1, 0.45, 0.75, 0.08, { p: [0, 1.25, -0.12], c: STONE });
    b.sym((s) => b.plate(0.42, 0.5, 0.09, 0.03, { p: [s * 0.3, 1.0, 0.27], r: [-0.12, 0, s * 0.08], c: IRON })); // faulds
    b.add(Box(0.32, 0.55, 0.06), { p: [0, 0.98, 0.3], r: [-0.1, 0, 0], c: CHAIN }); // loincloth of chain
  });
  b.part(P.TORSO, () => {
    b.plate(1.25, 0.5, 0.95, 0.08, { p: [0, 1.55, 0.0], c: STONE }); // belly
    crack([-0.45, 1.45, 0.48], [-0.2, 1.65, 0.48]);
    b.frame([0, 2.05, 0.1], [0.5, 0, 0], () => {
      b.plate(1.5, 1.2, 1.15, 0.12, { c: STONE });
      b.plate(2.05, 0.55, 1.05, 0.1, { p: [0, 0.45, -0.06], c: STONE }); // shoulder yoke
      b.add(Box(0.9, 0.72, 0.06), { p: [0, -0.04, 0.57], c: G(1.3) }); // molten core
      b.sym((s) => { for (let i = 0; i < 3; i++) b.add(Box(0.5, 0.06, 0.12), { p: [s * 0.24, 0.2 - i * 0.22, 0.61], r: [0, 0, s * 0.35], c: DARK }); }); // rib slats
      b.plate(0.12, 0.82, 0.18, 0.03, { p: [0, -0.04, 0.62], c: IRON }); // keel
      b.sym((s) => {
        b.plate(0.38, 1.02, 0.15, 0.04, { p: [s * 0.62, -0.02, 0.6], r: [0, -s * 0.2, 0], c: IRON });
        for (let i = 0; i < 3; i++) b.add(Oct(0.035), { p: [s * 0.66, 0.35 - i * 0.35, 0.69], c: RIVET });
        crack([s * 0.76, -0.4, 0.2], [s * 0.76, 0.1, -0.15]);
      });
      b.plate(1.9, 0.26, 0.22, 0.05, { p: [0, 0.5, 0.5], r: [-0.2, 0, 0], c: IRON }); // collar plate
      b.plate(1.3, 0.22, 0.17, 0.04, { p: [0, -0.5, 0.56], c: IRON });
      // back plates
      b.plate(1.5, 0.5, 0.3, 0.06, { p: [0, 0.45, -0.55], r: [0.3, 0, 0], c: IRON });
      b.plate(1.3, 0.45, 0.25, 0.05, { p: [0, 0.0, -0.66], c: IRON2 });
      crack([-0.3, -0.35, -0.6], [0.2, -0.2, -0.62]);
      // pauldrons
      b.sym((s) => {
        b.add(Dod(0.62), { p: [s * 1.08, 0.58, 0], s: [1.05, 0.72, 1.05], r: [0, 0, -s * 0.25], c: IRON });
        b.plate(0.92, 0.12, 0.92, 0.04, { p: [s * 1.02, 0.22, 0], r: [0, 0, -s * 0.35], c: IRON2 });
        b.horn([s * 1.0, 0.75, 0.0], [s * 1.3, 1.3, -0.12], [s * -0.05, 0, 0.04], 0.13, 5, BONE);
        b.horn([s * 1.25, 0.62, 0.25], [s * 1.62, 0.95, 0.28], [0, 0.04, 0], 0.1, 5, BONE);
        b.horn([s * 1.2, 0.62, -0.28], [s * 1.52, 0.98, -0.44], [0, 0.04, 0], 0.1, 5, BONE);
      });
    });
    if (v === 0) b.sym((s) => { // smoking back vents (ember glow)
      b.seg([s * 0.42, 2.4, -0.55], [s * 0.5, 3.05, -0.75], 0.14, 0.11, 7, IRON2);
      b.add(Cyl(0.09, 0.09, 0.05, 7), { p: [s * 0.5, 3.07, -0.76], r: [-0.3, 0, 0], c: G(1.3) });
    });
    if (v === 2) { // gravestone slab strapped to the back
      b.plate(1.1, 1.5, 0.22, 0.06, { p: [0, 2.75, -0.62], r: [-0.15, 0, 0.1], c: STONE2 });
      b.add(Cone(0.62, 0.4, 4), { p: [-0.08, 3.62, -0.75], r: [-0.15, Math.PI / 4, 0.1], s: [1, 1, 0.25], c: STONE2 });
      b.add(Box(0.08, 0.6, 0.04), { p: [0.02, 2.95, -0.5], r: [-0.15, 0, 0.1], c: G(1.2) }); // carved rune
      b.add(Box(0.36, 0.08, 0.04), { p: [0.0, 3.08, -0.48], r: [-0.15, 0, 0.1], c: G(1.2) });
    }
  });
  b.part(P.HEAD, () => b.frame([0, 2.35, 0.84], [0, 0, 0], () => { // sunken helmet
    b.plate(0.46, 0.44, 0.44, 0.05, { c: IRON });
    b.plate(0.52, 0.12, 0.52, 0.03, { p: [0, 0.2, 0.0], c: IRON2 });
    b.add(Box(0.04, 0.12, 0.5), { p: [0, 0.29, 0], c: RIVET }); // crest
    b.sym((s) => b.add(Box(0.13, 0.07, 0.04), { p: [s * 0.09, 0.02, 0.225], r: [0, 0, s * 0.25], c: G(1.6) })); // eye slits
    b.add(Box(0.48, 0.05, 0.08), { p: [0, -0.07, 0.22], c: DARK });
    for (let k = -2; k <= 2; k++) b.add(Box(0.025, 0.12, 0.03), { p: [k * 0.06, -0.15, 0.23], c: DARK }); // grille
    if (v === 1) b.sym((s) => { // great horns on the helmet
      b.seg([s * 0.22, 0.12, 0.0], [s * 0.5, 0.26, 0.0], 0.08, 0.07, 5, BONE);
      b.horn([s * 0.5, 0.26, 0.0], [s * 0.6, 0.72, 0.22], [s * 0.08, 0, -0.06], 0.07, 5, BONE);
    });
  }));
  // arms: thick, hanging, club fists
  b.sym((s) => {
    const L = s > 0, sh = [s * 1.1, 2.3, 0.2], el = [s * 1.28, 1.55, 0.32], wr = [s * 1.22, 0.92, 0.5];
    b.part(L ? P.UAL : P.UAR, () => {
      b.seg(sh, el, 0.29, 0.25, 7, STONE);
      crack([s * 1.38, 2.1, 0.25], [s * 1.45, 1.75, 0.35]);
      b.add(Tor(0.27, 0.04, 3, 7), { p: [s * 1.2, 1.9, 0.26], r: [Math.PI / 2 + 0.2, 0, s * 0.2], c: CHAIN }); // shackle
    });
    b.part(L ? P.FAL : P.FAR, () => {
      b.seg(el, wr, 0.27, 0.33, 7, STONE);
      b.plate(0.64, 0.4, 0.64, 0.06, { p: [(el[0] + wr[0]) / 2, 1.18, 0.42], r: [0.18, s * 0.4, 0], c: IRON }); // bracer
      b.sym((k) => b.add(Oct(0.03), { p: [(el[0] + wr[0]) / 2 + k * 0.2, 1.18, 0.74], c: RIVET }));
      b.add(Dod(0.42), { p: [s * 1.22, 0.62, 0.55], s: [1.05, 0.95, 1.1], c: STONE });
      crack([s * 1.4, 0.75, 0.7], [s * 1.2, 0.5, 0.92]);
      for (const [dx, dy, dz] of [[0, -0.05, 0.4], [s * 0.34, 0.0, 0.2], [0, 0.25, 0.32], [s * -0.3, -0.1, 0.25], [s * 0.2, -0.32, 0.2]])
        b.spike([s * 1.22 + dx * 0.7, 0.62 + dy * 0.7, 0.55 + dz * 0.7], [s * 1.22 + dx * 1.3, 0.62 + dy * 1.3, 0.55 + dz * 1.3], 0.075, 4, RIVET);
    });
  });
}

// ---------------------------------------------------------------- WARDEN
// towering cathedral warden: blackened plate with gilt edging, crimson tabard, spinning halo crown,
// tattered ribbon cape, massive left gauntlet, rune glaive in the right hand
function warden(b, v) {
  const PLATE = M(0x45424e, 0.36), PLATE2 = M(0x2c2a33, 0.42), DARK = M(0x16121a, 0.7), CLOTH = M(0x4a1419, 0.85), GOLD = M(0x9a7633, 0.28),
    CAPE = M(0x1f1626, 0.9), VOID = M(0x030204, 1), BONE = M(0xb0a28a, 0.45);
  b.sym((s) => {
    const L = s > 0, hip = [s * 0.38, 2.0, -0.02], kn = [s * 0.46, 1.12, 0.14], an = [s * 0.44, 0.22, 0.0];
    b.part(L ? P.THL : P.THR, () => {
      b.seg(hip, kn, 0.22, 0.19, 7, DARK);
      b.plate(0.42, 0.7, 0.3, 0.05, { p: [s * 0.45, 1.55, 0.12], r: [-0.1, 0, s * 0.05], c: PLATE }); // cuisse
    });
    b.part(L ? P.SHL : P.SHR, () => {
      b.seg(kn, an, 0.18, 0.14, 7, DARK);
      b.seg([kn[0], kn[1] - 0.1, kn[2] + 0.03], [an[0], an[1] + 0.15, an[2] + 0.04], 0.23, 0.19, 7, PLATE); // greave
      b.seg([kn[0], kn[1] - 0.12, kn[2] + 0.2], [an[0], an[1] + 0.2, an[2] + 0.22], 0.025, 0.025, 4, GOLD);
      b.add(Oct(0.2), { p: [kn[0], kn[1], kn[2] + 0.12], s: [1, 1.2, 0.8], c: PLATE });
      b.spike([kn[0], kn[1] + 0.05, kn[2] + 0.25], [kn[0], kn[1] + 0.2, kn[2] + 0.45], 0.07, 4, GOLD);
      b.plate(0.36, 0.22, 0.52, 0.05, { p: [s * 0.44, 0.11, 0.05], c: PLATE });
      b.spike([s * 0.44, 0.1, 0.28], [s * 0.44, 0.06, 0.58], 0.14, 4, PLATE2, [1, 0.6]);
    });
  });
  b.part(P.ROOT, () => {
    b.add(Cyl(0.55, 0.62, 0.45, 9), { p: [0, 2.02, 0], s: [1, 1, 0.75], c: DARK });
    b.add(Cyl(0.6, 0.6, 0.08, 9), { p: [0, 1.82, 0], s: [1, 1, 0.78], c: GOLD }); // belt
    b.sym((s) => b.plate(0.5, 0.75, 0.12, 0.04, { p: [s * 0.48, 1.6, 0.05], r: [0, 0, s * 0.18], c: PLATE })); // tassets
    b.flex(1.8, 0.0, () => {
      b.add(Box(0.62, 1.9, 0.05), { p: [0, 1.0, 0.38], r: [-0.05, 0, 0], c: CLOTH }); // tabard
      b.spike([0, 0.06, 0.42], [0, -0.2, 0.43], 0.31, 4, CLOTH, [1, 0.15]);
      b.add(Box(0.08, 1.75, 0.06), { p: [0, 1.05, 0.41], r: [-0.05, 0, 0], c: GOLD });
      b.add(Box(0.42, 0.06, 0.06), { p: [0, 1.5, 0.43], r: [-0.05, 0, 0], c: GOLD });
      b.add(Oct(0.12), { p: [0, 1.5, 0.46], s: [1, 1.4, 0.4], c: G(1.2) }); // tabard rune
    });
  });
  b.part(P.TORSO, () => {
    b.add(Cyl(0.85, 0.52, 1.25, 6), { p: [0, 2.82, 0], r: [0, Math.PI / 6, 0], s: [1, 1, 0.68], c: PLATE });
    b.add(Oct(0.5), { p: [0, 2.85, 0.32], s: [1.1, 1.25, 0.35], c: PLATE }); // breast ridge
    b.add(Box(0.06, 0.7, 0.06), { p: [0, 2.85, 0.5], c: GOLD });
    b.add(Box(0.5, 0.06, 0.06), { p: [0, 3.0, 0.48], c: GOLD });
    b.add(Oct(0.07), { p: [0, 3.0, 0.52], c: G(1.3) });
    b.sym((s) => b.seg([s * 0.82, 3.42, 0.05], [s * 0.5, 2.25, 0.3], 0.03, 0.03, 4, GOLD)); // gilt edges
    b.add(Cyl(0.32, 0.4, 0.3, 7), { p: [0, 3.5, 0], c: DARK }); // gorget
    b.add(Cyl(0.42, 0.42, 0.06, 7), { p: [0, 3.38, 0], c: GOLD });
    if (v === 1) b.sym((s) => { // cathedral spires flanking the halo
      b.seg([s * 0.45, 3.2, -0.38], [s * 0.6, 4.1, -0.45], 0.09, 0.07, 5, PLATE);
      b.spike([s * 0.6, 4.1, -0.45], [s * 0.66, 4.5, -0.47], 0.08, 5, GOLD);
      b.add(Oct(0.06), { p: [s * 0.61, 4.14, -0.37], s: [0.7, 1.6, 0.7], c: G(1.3) });
    });
  });
  b.part(P.HEAD, () => b.frame([0, 3.78, 0.05], [0.08, 0, 0], () => { // tall gothic-arch helm
    b.plate(0.46, 0.5, 0.5, 0.05, { c: PLATE });
    b.add(Cone(0.36, 0.6, 4), { p: [0, 0.54, 0], r: [0, Math.PI / 4, 0], s: [0.92, 1, 1], c: PLATE });
    b.add(Box(0.04, 0.55, 0.6), { p: [0, 0.22, 0], c: GOLD }); // crest
    b.add(Box(0.36, 0.3, 0.04), { p: [0, -0.02, 0.24], c: VOID });
    b.add(Box(0.3, 0.05, 0.03), { p: [0, 0.04, 0.265], c: G(1.7) }); // T visor
    b.add(Box(0.05, 0.24, 0.03), { p: [0, -0.06, 0.265], c: G(1.7) });
    b.sym((s) => b.spike([s * 0.22, -0.18, 0.18], [s * 0.3, -0.36, 0.32], 0.07, 4, PLATE)); // cheek guards
    if (v === 2) b.sym((s) => b.frame([s * 0.24, 0.14, -0.05], [0, 0, -s * 0.9], () => { // swept helm wings
      b.add(Oct(0.3), { p: [0, 0.3, -0.12], s: [0.12, 1.5, 0.5], r: [-0.4, 0, 0], c: BONE });
      b.add(Oct(0.2), { p: [0, 0.2, -0.3], s: [0.1, 1.4, 0.4], r: [-0.8, 0, 0], c: BONE });
    }));
  }));
  // halo crown behind the helm (slowly turns)
  b.part(P.EXTRA, () => b.frame([0, 3.95, -0.42], [0, 0, 0], () => {
    b.add(Tor(0.62, 0.035, 3, 14), { c: G(1.3) });
    b.add(Tor(0.44, 0.02, 3, 10), { r: [0, 0, Math.PI / 10], c: G(0.9) });
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2, l = i % 3 === 0 ? 0.32 : 0.16;
      b.spike([Math.cos(a) * 0.62, Math.sin(a) * 0.62, 0], [Math.cos(a) * (0.62 + l), Math.sin(a) * (0.62 + l), 0], 0.04, 3, G(1.3));
    }
  }));
  // ribbon cape: tattered strips falling from the shoulders
  b.part(P.CLOTH, () => b.flex(3.2, 0.3, () => {
    [[-0.55, -0.1, 0.08], [-0.28, 0.05, 0.0], [0.0, 0.0, 0.0], [0.28, -0.05, 0.02], [0.55, 0.1, -0.08]].forEach(([x, rz, ry], i) => {
      const top = 3.25, len = 2.5 + (i % 2) * 0.3;
      b.frame([x, top, -0.44], [-0.17, ry, rz * 0.4], () => {
        b.add(Box(0.3, len, 0.04), { p: [0, -len / 2, 0], c: CAPE });
        b.add(Box(0.3, 0.06, 0.05), { p: [0, -len * 0.25, 0], c: GOLD });
        b.spike([-0.07, -len, 0], [-0.07, -len - 0.38, 0], 0.08, 3, CAPE, [1, 0.2]);
        b.spike([0.08, -len, 0], [0.08, -len - 0.22, 0], 0.07, 3, CAPE, [1, 0.2]);
      });
    });
  }));
  // right arm (-X): lighter, holds the glaive
  const rs = [-0.82, 3.28, 0], re = [-1.02, 2.7, 0.25], rh = [-1.0, 2.3, 0.55];
  b.part(P.UAR, () => {
    b.add(Dod(0.32), { p: rs, s: [1.1, 0.8, 1], c: PLATE });
    b.plate(0.5, 0.1, 0.55, 0.03, { p: [-0.92, 3.08, 0], r: [0, 0, 0.5], c: GOLD });
    b.seg(rs, re, 0.15, 0.13, 7, DARK);
  });
  b.part(P.FAR, () => {
    b.seg(re, rh, 0.15, 0.18, 7, PLATE);
    b.plate(0.26, 0.24, 0.28, 0.04, { p: rh, c: PLATE2 });
  });
  b.part(P.PROP, () => {
    b.frame([-1.0, 2.3, 0.55], [0.12, 0, 0.06], () => { // rune glaive
      b.seg([0, -1.98, 0], [0, 1.5, 0], 0.045, 0.045, 6, DARK);
      for (const y of [-1.2, -0.4, 0.8]) b.add(Cyl(0.06, 0.06, 0.08, 6), { p: [0, y, 0], c: GOLD });
      b.plate(0.15, 0.18, 0.15, 0.03, { p: [0, 1.5, 0], c: GOLD });
      b.sym((s) => b.horn([0, 1.55, 0], [s * 0.32, 1.82, 0], [s * 0.04, -0.04, 0], 0.05, 4, GOLD)); // cross guard prongs
      b.hull([[-0.06, 1.6, 0], [0.16, 1.85, 0], [0.12, 2.5, 0], [-0.06, 3.05, 0], [-0.3, 2.4, 0], [-0.24, 1.85, 0],
        [-0.06, 1.7, 0.06], [-0.06, 1.7, -0.06], [-0.06, 2.5, 0.05], [-0.06, 2.5, -0.05]], { c: PLATE }); // blade
      b.spike([0.1, 2.0, 0], [0.5, 1.8, 0], 0.12, 3, PLATE, [1, 0.3]); // back hook
      b.add(Box(0.04, 1.0, 0.13), { p: [-0.06, 2.25, 0], c: G(1.4) }); // rune fuller
      for (let i = 0; i < 3; i++) b.add(Oct(0.09 - i * 0.015), { p: [-0.06, 1.92 + i * 0.3, 0], s: [1.1, 1.5, 1.6], c: G(1.6) }); // rune diamonds
      b.add(Oct(0.1), { p: [0, 1.62, 0], c: G(1.4) });
      b.spike([0, -1.98, 0], [0, -2.2, 0], 0.07, 4, GOLD);
    });
  });
  // left arm (+X): massive layered pauldron + great gauntlet
  const ls = [0.85, 3.3, 0], le = [1.15, 2.6, 0.05], lh = [1.15, 1.95, 0.3];
  b.part(P.UAL, () => {
    b.add(Dod(0.44), { p: [0.92, 3.45, 0], s: [1.15, 0.85, 1.1], c: PLATE });
    b.plate(0.8, 0.12, 0.84, 0.04, { p: [1.0, 3.22, 0], r: [0, 0, -0.45], c: GOLD });
    b.plate(0.74, 0.12, 0.76, 0.04, { p: [1.1, 3.05, 0], r: [0, 0, -0.6], c: PLATE });
    b.plate(0.68, 0.12, 0.7, 0.04, { p: [1.18, 2.9, 0], r: [0, 0, -0.75], c: PLATE2 });
    b.horn([0.95, 3.7, 0], [1.08, 4.2, -0.12], [-0.04, 0, 0.04], 0.1, 5, PLATE);
    b.horn([1.2, 3.6, 0.15], [1.5, 3.98, 0.18], [0, 0.03, 0], 0.08, 5, PLATE);
    b.horn([1.2, 3.6, -0.2], [1.48, 3.92, -0.38], [0, 0.03, 0], 0.08, 5, PLATE);
    b.seg(ls, le, 0.18, 0.18, 7, DARK);
  });
  b.part(P.FAL, () => {
    b.seg(le, lh, 0.24, 0.28, 7, PLATE);
    b.add(Cyl(0.3, 0.3, 0.06, 7), { p: [1.15, 2.28, 0.18], r: [0.35, 0, 0], c: GOLD });
    b.plate(0.44, 0.42, 0.44, 0.06, { p: lh, r: [0.2, 0.3, 0], c: PLATE });
    for (let k = -1; k <= 1; k++) b.horn([lh[0] + k * 0.11, lh[1] - 0.15, lh[2] + 0.15], [lh[0] + k * 0.15, lh[1] - 0.52, lh[2] + 0.42], [0, 0.06, 0.04], 0.045, 4, DARK);
    b.add(Oct(0.07), { p: [lh[0], lh[1] + 0.02, lh[2] + 0.24], c: G(1.2) }); // gauntlet gem
  });
}

// ---------------------------------------------------------------- IMP
// knee-high hell-spawn fodder: oversized horned head, glowing eyes + maw, bat wings, whip tail, needle claws
function imp(b, v) {
  const SKIN = M(0x5e1a1c, 0.55), SKIN2 = M(0x300b10, 0.65), HORN = M(0x2a201c, 0.32), BONE = M(0xc4ac88, 0.4), WING = M(0x26080d, 0.85), DARK = M(0x070304, 0.9);
  b.sym((s) => {
    const L = s > 0, hip = [s * 0.1, 0.42, -0.02], knee = [s * 0.14, 0.26, 0.08], ank = [s * 0.13, 0.09, -0.05], toe = [s * 0.13, 0.02, 0.1];
    b.part(L ? P.THL : P.THR, () => b.seg(hip, knee, 0.065, 0.05, 5, SKIN2));
    b.part(L ? P.SHL : P.SHR, () => {
      b.seg(knee, ank, 0.048, 0.03, 5, SKIN2); b.seg(ank, toe, 0.035, 0.025, 4, SKIN2, [1.4, 0.7]);
      for (const k of [-1, 1]) b.spike([s * 0.13 + k * 0.025, 0.02, 0.1], [s * 0.13 + k * 0.04, 0.0, 0.2], 0.014, 3, BONE);
    });
    const sh = [s * 0.15, 0.66, 0.08], el = [s * 0.25, 0.5, 0.15], wr = [s * 0.2, 0.4, 0.3];
    b.part(L ? P.UAL : P.UAR, () => { b.add(Oct(0.055), { p: sh, c: SKIN }); b.seg(sh, el, 0.045, 0.034, 5, SKIN); });
    b.part(L ? P.FAL : P.FAR, () => {
      b.seg(el, wr, 0.034, 0.024, 5, SKIN2);
      for (let k = -1; k <= 1; k++) b.horn([wr[0] + k * 0.02, wr[1], wr[2] + 0.02], [wr[0] + k * 0.04, wr[1] - 0.12, wr[2] + 0.15], [0, 0.03, 0.01], 0.012, 3, BONE);
    });
    // wings (separate parts so they flap mirrored)
    b.part(L ? P.EXTRA : P.EXTRA2, () => {
      const r = [s * 0.06, 0.67, -0.1], tip = [s * 0.5, 0.98, -0.3];
      b.seg(r, [s * 0.3, 0.88, -0.2], 0.02, 0.016, 4, HORN); b.spike([s * 0.3, 0.88, -0.2], tip, 0.016, 4, HORN);
      b.hull([[r[0], r[1], r[2] - 0.01], [r[0], r[1], r[2] + 0.01], [s * 0.3, 0.88, -0.2], tip, [s * 0.46, 0.64, -0.32], [s * 0.3, 0.5, -0.24], [s * 0.14, 0.52, -0.15], [s * 0.3, 0.86, -0.22]], { c: WING });
      b.spike([s * 0.3, 0.88, -0.2], [s * 0.38, 0.52, -0.28], 0.01, 3, HORN);
    });
  });
  b.part(P.ROOT, () => b.add(Dod(0.11), { p: [0, 0.44, -0.02], s: [1.25, 0.8, 1], c: SKIN2 }));
  b.part(P.TORSO, () => {
    b.seg([0, 0.44, -0.02], [0, 0.64, 0.06], 0.1, 0.14, 6, SKIN, [1.1, 0.9]);
    b.add(Ico(0.15), { p: [0, 0.64, 0.07], s: [1.2, 0.9, 1], c: SKIN });
    b.add(Dod(0.09), { p: [0, 0.52, 0.07], c: SKIN2 });
    b.add(Oct(0.035), { p: [0, 0.62, 0.21], s: [0.8, 1.4, 0.5], c: G(1.2) }); // brand on the chest
    for (let k = 0; k < 3; k++) b.spike([0, 0.62 + k * 0.05, -0.04 - k * 0.03], [0, 0.72 + k * 0.05, -0.12 - k * 0.03], 0.025, 3, HORN);
  });
  b.part(P.HEAD, () => {
    b.add(Dod(0.13), { p: [0, 0.8, 0.18], s: [1.1, 0.95, 1.1], c: SKIN });
    b.add(Oct(0.085), { p: [0, 0.76, 0.28], s: [1, 0.7, 1.3], c: SKIN });
    b.add(Box(0.17, 0.035, 0.06), { p: [0, 0.85, 0.27], r: [-0.3, 0, 0], c: DARK }); // brow
    b.sym((s) => {
      b.add(Oct(0.03), { p: [s * 0.055, 0.815, 0.295], s: [1.7, 0.8, 1], c: G(1.9) });
      b.spike([s * 0.11, 0.8, 0.14], [s * 0.24, 0.84, 0.08], 0.03, 3, SKIN, [1, 0.4]); // ears
      if (v === 1) { b.seg([s * 0.07, 0.88, 0.16], [s * 0.17, 0.92, 0.05], 0.035, 0.03, 5, HORN, null, 0, true); b.horn([s * 0.17, 0.92, 0.05], [s * 0.16, 0.76, 0.12], [s * 0.08, 0.02, -0.04], 0.03, 5, HORN); }
      else b.horn([s * 0.06, 0.88, 0.16], [s * 0.18, 1.04, 0.02], [s * 0.03, 0.03, 0.03], 0.03, 5, HORN);
      for (const k of [0.04, 0.07]) b.spike([s * k, 0.73, 0.32], [s * k, 0.69, 0.33], 0.009, 3, BONE);
    });
    if (v === 2) b.horn([0, 0.9, 0.2], [0, 1.08, 0.12], [0, 0, 0.04], 0.028, 5, HORN);
    b.add(Box(0.08, 0.02, 0.04), { p: [0, 0.725, 0.31], c: G(1.3) }); // maw
  });
  b.part(P.JAW, () => b.add(Box(0.11, 0.03, 0.1), { p: [0, 0.705, 0.27], r: [0.2, 0, 0], c: SKIN2 }));
  b.part(P.CLOTH, () => b.flex(0.44, 0.3, () => { // whip tail
    b.seg([0, 0.44, -0.12], [0, 0.36, -0.32], 0.03, 0.022, 4, SKIN2);
    b.seg([0, 0.36, -0.32], [0.04, 0.38, -0.52], 0.022, 0.014, 4, SKIN2);
    b.add(Oct(0.05), { p: [0.05, 0.39, -0.56], s: [0.9, 0.35, 1.3], c: v === 0 ? SKIN : G(1.1) });
  }));
}

// ---------------------------------------------------------------- BLOATER
// swollen grave-glutton: huge stitched belly studded with glowing pustules (they flare and the belly swells before it
// bursts), tiny head, stubby legs, hanging arms
function bloater(b, v) {
  const SKIN = M(0x56603e, 0.45), SKIN2 = M(0x2e3422, 0.65), FLESH = M(0x5c2626, 0.5), STITCH = M(0x140f0b, 0.9), BONE = M(0xb0a284, 0.45), IRON = M(0x34303a, 0.35);
  b.sym((s) => {
    const L = s > 0, hip = [s * 0.32, 0.7, 0], kn = [s * 0.36, 0.4, 0.08], an = [s * 0.34, 0.12, 0];
    b.part(L ? P.THL : P.THR, () => b.seg(hip, kn, 0.18, 0.14, 6, SKIN2));
    b.part(L ? P.SHL : P.SHR, () => { b.seg(kn, an, 0.14, 0.12, 6, SKIN2); b.add(Dod(0.13), { p: [s * 0.34, 0.08, 0.06], s: [1, 0.6, 1.4], c: SKIN2 }); });
    const sh = [s * 0.62, 1.62, 0.02], el = [s * 0.82, 1.2, 0.12], wr = [s * 0.74, 0.86, 0.3];
    b.part(L ? P.UAL : P.UAR, () => { b.add(Dod(0.14), { p: sh, c: SKIN }); b.seg(sh, el, 0.11, 0.085, 6, SKIN); });
    b.part(L ? P.FAL : P.FAR, () => {
      b.seg(el, wr, 0.085, 0.07, 6, SKIN2); b.add(Dod(0.09), { p: [wr[0], wr[1] - 0.05, wr[2] + 0.03], c: SKIN2 });
      for (let k = -1; k <= 1; k++) b.spike([wr[0] + k * 0.04, wr[1] - 0.1, wr[2] + 0.06], [wr[0] + k * 0.06, wr[1] - 0.24, wr[2] + 0.12], 0.02, 3, BONE);
    });
  });
  b.part(P.ROOT, () => {
    b.add(Dod(0.3), { p: [0, 0.74, 0], s: [1.4, 0.7, 1.1], c: SKIN2 });
    b.flex(0.75, 0.3, () => b.sym((s) => b.spike([s * 0.2, 0.7, 0.3], [s * 0.24, 0.35, 0.36], 0.14, 3, STITCH, [1, 0.3])));
  });
  b.part(P.TORSO, () => {
    b.add(Ico(0.72, 1), { p: [0, 1.25, 0.12], s: [1.1, 1, 1.05], c: SKIN });
    b.add(Dod(0.5), { p: [0, 1.66, -0.06], s: [1.3, 0.8, 1], c: SKIN2 });
    // stitched seams + a glowing gash
    for (let k = 0; k < 3; k++) b.add(Box(0.04, 0.5 - k * 0.1, 0.04), { p: [-0.3 + k * 0.3, 1.2, 0.82 - Math.abs(k - 1) * 0.08], r: [0, -0.35 + k * 0.35, 0.4 - k * 0.4], c: STITCH });
    b.add(Box(0.32, 0.08, 0.06), { p: [0.05, 1.0, 0.8], r: [0.4, 0, 0.15], c: G(1.2) });
    b.sym((sd) => b.add(Box(0.34, 0.05, 0.08), { p: [0.05, 1.0 + sd * 0.05, 0.8], r: [0.4, 0, 0.15], c: FLESH }));
    // pustules
    const pust = [[0.45, 1.45, 0.55, 0.11], [-0.5, 1.2, 0.55, 0.1], [0.2, 1.6, 0.66, 0.08], [-0.15, 0.88, 0.62, 0.09], [0.6, 1.0, 0.35, 0.08], [-0.35, 1.62, 0.5, 0.07],
      [0.55, 1.3, -0.3, 0.1], [-0.6, 1.35, -0.2, 0.09]];
    pust.slice(0, v === 1 ? 8 : 6).forEach(([x, y, z, r]) => { b.add(Ico(r * 1.35), { p: [x * 0.97, y, z * 0.97], c: FLESH }); b.add(Ico(r), { p: [x * 1.02, y, z * 1.02 + 0.03], c: G(1.5) }); });
    for (const [x, y, z] of [[0.15, 1.75, -0.45], [-0.2, 1.6, -0.55], [0.35, 1.45, -0.6]]) b.spike([x, y, z], [x * 1.3, y + 0.2, z - 0.3], 0.05, 4, BONE); // ribs through the back
    if (v === 1) { // alchemical tank strapped on the back
      b.add(Cyl(0.18, 0.18, 0.6, 8), { p: [0, 1.6, -0.6], r: [0.3, 0, 0], c: IRON });
      b.add(Cyl(0.14, 0.14, 0.4, 8), { p: [0, 1.6, -0.62], r: [0.3, 0, 0], c: G(1.2) });
    }
    if (v === 2) { // iron collar + hooks
      b.add(Tor(0.38, 0.05, 4, 10), { p: [0, 1.82, 0.05], r: [Math.PI / 2 - 0.2, 0, 0], c: IRON });
      b.sym((s) => b.horn([s * 0.3, 1.8, 0.3], [s * 0.4, 1.55, 0.55], [0, 0, 0.08], 0.025, 4, IRON));
    }
  });
  b.part(P.HEAD, () => {
    b.add(Dod(0.17), { p: [0, 1.98, 0.22], s: [1, 0.9, 1], c: SKIN });
    b.add(Box(0.22, 0.05, 0.08), { p: [0, 2.03, 0.36], c: STITCH });
    b.sym((s) => b.add(Oct(0.03), { p: [s * 0.06, 2.0, 0.37], c: G(1.7) }));
  });
  b.part(P.JAW, () => { b.add(Box(0.16, 0.05, 0.14), { p: [0, 1.88, 0.33], r: [0.35, 0, 0], c: SKIN2 }); b.add(Box(0.1, 0.03, 0.08), { p: [0, 1.91, 0.33], c: G(1.1) }); });
}

// ---------------------------------------------------------------- WRAITH
// hovering spectre: tattered shroud trailing into nothing, hood over a skull with a soul-light, ribcage core,
// long skeletal arms with needle fingers (they rake forward on the dive)
function wraith(b, v) {
  const CLOTH = M(0x1b2130, 0.88), CLOTH2 = M(0x0f121b, 0.95), BONE = M(0xa8b0b8, 0.42), IRON = M(0x3a3e48, 0.35), VOID = M(0x010102, 1);
  b.part(P.ROOT, () => b.add(Cone(0.3, 1.0, 7), { p: [0, 0.85, 0], r: [Math.PI, 0, 0], c: CLOTH2 }));
  b.part(P.CLOTH, () => b.flex(1.35, 0.0, () => {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + 0.3, r = 0.27, l = 0.75 + ((i * 7) % 5) * 0.14;
      b.spike([Math.sin(a) * r, 1.3, Math.cos(a) * r], [Math.sin(a) * r * 1.5, 1.3 - l, Math.cos(a) * r * 1.5 - 0.15], 0.11, 3, i % 2 ? CLOTH : CLOTH2, [1, 0.3]);
    }
  }));
  b.part(P.TORSO, () => {
    b.add(Cyl(0.25, 0.2, 0.5, 7), { p: [0, 1.55, 0], c: CLOTH });
    b.sym((s) => { for (let k = 0; k < 3; k++) b.seg([s * 0.03, 1.45 + k * 0.08, 0.22], [s * 0.22, 1.47 + k * 0.08, 0.08], 0.018, 0.014, 3, BONE); });
    b.add(Box(0.04, 0.32, 0.04), { p: [0, 1.55, 0.2], c: BONE });
    b.add(Oct(0.09), { p: [0, 1.55, 0.13], s: [0.9, 1.3, 0.8], c: G(1.7) }); // soul core
    b.add(Cone(0.46, 0.36, 8), { p: [0, 1.86, -0.02], c: CLOTH2 }); // mantle
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.2; b.spike([Math.sin(a) * 0.4, 1.72, Math.cos(a) * 0.4], [Math.sin(a) * 0.55, 1.45, Math.cos(a) * 0.55], 0.08, 3, CLOTH, [1, 0.35]); }
  });
  b.part(P.HEAD, () => {
    b.frame([0, 2.08, 0.06], [0.3, 0, 0], () => {
      b.add(Cone(0.26, 0.62, 5), { p: [0, 0.08, -0.04], c: CLOTH });
      b.add(Cone(0.16, 0.3, 5), { p: [0, -0.02, 0.15], r: [Math.PI - 0.3, 0, 0], s: [1, 1, 0.3], c: VOID });
    });
    b.add(Dod(0.11), { p: [0, 2.0, 0.15], s: [0.95, 1, 1.05], c: BONE });
    b.sym((s) => b.add(Oct(0.03), { p: [s * 0.045, 2.02, 0.25], s: [1.4, 1, 0.6], c: G(2) }));
    if (v === 1) for (let k = -2; k <= 2; k++) b.spike([k * 0.06, 2.22, 0.12 - Math.abs(k) * 0.03], [k * 0.08, 2.4, 0.1 - Math.abs(k) * 0.04], 0.018, 3, IRON); // iron crown
    if (v === 2) b.sym((s) => b.horn([s * 0.09, 2.12, 0.08], [s * 0.3, 2.35, -0.2], [s * 0.04, 0.06, 0.04], 0.035, 5, BONE));
  });
  b.part(P.JAW, () => b.add(Box(0.1, 0.03, 0.08), { p: [0, 1.92, 0.22], r: [0.3, 0, 0], c: BONE }));
  b.sym((s) => {
    const L = s > 0, sh = [s * 0.3, 1.78, 0.03], el = [s * 0.48, 1.4, 0.22], wr = [s * 0.4, 1.12, 0.5];
    b.part(L ? P.UAL : P.UAR, () => {
      b.seg(sh, el, 0.08, 0.12, 6, CLOTH);
      b.spike([el[0], el[1] + 0.05, el[2]], [el[0] + s * 0.06, el[1] - 0.35, el[2] - 0.12], 0.08, 3, CLOTH2, [1, 0.3]); // sleeve tatter
    });
    b.part(L ? P.FAL : P.FAR, () => {
      b.seg(el, wr, 0.032, 0.026, 4, BONE);
      b.add(Tor(0.05, 0.015, 3, 6), { p: [wr[0], wr[1] + 0.06, wr[2] - 0.05], r: [1.2, 0, 0], c: IRON }); // broken shackle
      for (let k = -1.5; k <= 1.5; k++) b.horn([wr[0] + k * 0.025, wr[1] - 0.02, wr[2] + 0.04], [wr[0] + k * 0.06, wr[1] - 0.2, wr[2] + 0.32], [0, 0.06, 0.02], 0.013, 3, BONE);
    });
  });
}

// ---------------------------------------------------------------- SHIELDBEARER (variant 3 = Bastion, elite-only)
// armoured zealot behind a curved tower shield with a glowing eye sigil, flanged mace, great helm
function shieldbearer(b, v) {
  const bast = v === 3;
  const IRON = M(0x3e3c46, 0.34), IRON2 = M(0x25232b, 0.45), CLOTH = M(0x4a161a, 0.85), LEATHER = M(0x2c1f18, 0.75), GOLD = M(0x8c6a2c, 0.3), DARK = M(0x0c0a0e, 0.9), BONE = M(0xaea084, 0.45);
  b.sym((s) => {
    const L = s > 0, hip = [s * 0.22, 1.1, 0], kn = [s * 0.26, 0.6, 0.08], an = [s * 0.25, 0.12, 0];
    b.part(L ? P.THL : P.THR, () => { b.seg(hip, kn, 0.15, 0.12, 6, LEATHER); b.plate(0.26, 0.4, 0.16, 0.03, { p: [s * 0.25, 0.88, 0.1], r: [-0.1, 0, 0], c: IRON }); });
    b.part(L ? P.SHL : P.SHR, () => {
      b.seg(kn, an, 0.12, 0.1, 6, LEATHER);
      b.seg([kn[0], kn[1] - 0.05, kn[2] + 0.04], [an[0], an[1] + 0.12, an[2] + 0.05], 0.15, 0.12, 6, IRON);
      b.add(Oct(0.12), { p: [kn[0], kn[1], kn[2] + 0.08], s: [1, 1.1, 0.8], c: IRON });
      b.plate(0.24, 0.16, 0.42, 0.04, { p: [s * 0.25, 0.08, 0.06], c: IRON2 });
    });
  });
  b.part(P.ROOT, () => {
    b.add(Cyl(0.32, 0.36, 0.32, 8), { p: [0, 1.12, 0], s: [1, 1, 0.8], c: IRON2 });
    b.add(Cyl(0.37, 0.37, 0.07, 8), { p: [0, 1.0, 0], s: [1, 1, 0.82], c: GOLD });
    b.flex(1.0, 0.2, () => { b.add(Box(0.36, 0.8, 0.04), { p: [0, 0.62, 0.3], c: CLOTH }); b.add(Box(0.4, 0.85, 0.04), { p: [0, 0.6, -0.3], c: CLOTH }); });
  });
  b.part(P.TORSO, () => {
    b.add(Cyl(0.5, 0.36, 0.85, 8), { p: [0, 1.62, 0], s: [1, 1, 0.72], c: IRON });
    b.add(Oct(0.34), { p: [0, 1.66, 0.2], s: [1.1, 1.3, 0.4], c: IRON });
    b.add(Box(0.05, 0.5, 0.05), { p: [0, 1.66, 0.33], c: GOLD });
    b.add(Cyl(0.24, 0.3, 0.2, 8), { p: [0, 2.04, 0], c: IRON2 });
    if (bast) b.sym((s) => b.horn([s * 0.3, 2.0, -0.2], [s * 0.45, 2.55, -0.4], [0, 0.04, 0.05], 0.06, 5, BONE));
  });
  b.part(P.HEAD, () => {
    b.plate(0.34, 0.42, 0.36, 0.04, { p: [0, 2.24, 0.06], c: IRON });
    b.add(Cone(0.24, 0.16, 4), { p: [0, 2.53, 0.06], r: [0, Math.PI / 4, 0], c: IRON });
    b.add(Box(0.26, 0.035, 0.03), { p: [0, 2.27, 0.24], c: G(1.7) }); // visor slit
    b.add(Box(0.03, 0.14, 0.03), { p: [0, 2.17, 0.24], c: DARK });
    b.flex(2.4, 1.6, () => b.spike([0, 2.45, -0.08], [0, 1.85, -0.38], 0.09, 4, CLOTH, [1, 0.4])); // plume
    if (v === 1) b.sym((s) => b.spike([s * 0.17, 2.3, 0.05], [s * 0.4, 2.48, 0.0], 0.05, 4, IRON));
    if (v === 2 || bast) b.add(Box(0.04, 0.2, 0.36), { p: [0, 2.55, 0.06], c: GOLD });
    if (bast) b.sym((s) => b.horn([s * 0.16, 2.35, 0.05], [s * 0.38, 2.7, -0.08], [s * 0.05, 0.02, 0.03], 0.05, 5, BONE));
  });
  // shield arm (+x)
  b.part(P.UAL, () => { b.add(Dod(0.25), { p: [0.44, 1.92, 0], s: [1.1, 0.8, 1], c: IRON }); b.seg([0.42, 1.85, 0], [0.55, 1.4, 0.18], 0.1, 0.09, 6, IRON2); });
  b.part(P.FAL, () => {
    b.seg([0.55, 1.4, 0.18], [0.45, 1.32, 0.48], 0.09, 0.08, 6, IRON);
    const W = bast ? 1.22 : 1.04, H = bast ? 2.0 : 1.76, cx = 0.12, cy = 1.32, cz = 0.62;
    b.frame([cx, cy, cz], [0, 0, 0], () => {
      b.plate(W * 0.5, H, 0.1, 0.03, { c: IRON });
      b.sym((s) => {
        b.plate(W * 0.3, H * 0.96, 0.1, 0.03, { p: [s * W * 0.38, 0, -0.07], r: [0, s * 0.45, 0], c: IRON2 });
        b.add(Box(0.04, H * 0.96, 0.05), { p: [s * W * 0.52, 0, -0.16], r: [0, s * 0.45, 0], c: GOLD });
        b.spike([s * W * 0.3, H / 2 - 0.05, -0.04], [s * W * 0.38, H / 2 + 0.22, -0.06], 0.05, 4, bast ? BONE : IRON);
      });
      b.add(Box(W * 0.5, 0.05, 0.12), { p: [0, H / 2 - 0.02, 0.01], c: GOLD });
      b.add(Box(W * 0.5, 0.05, 0.12), { p: [0, -H / 2 + 0.02, 0.01], c: GOLD });
      b.spike([0, -H / 2, 0], [0, -H / 2 - 0.2, 0.02], 0.08, 4, IRON); // ground spike
      b.add(Oct(0.16), { p: [0, 0.18, 0.06], s: [1.5, 0.75, 0.3], c: DARK }); // eye socket
      b.add(Oct(0.1), { p: [0, 0.18, 0.08], s: [1.6, 0.7, 0.3], c: G(1.6) }); // eye sigil
      b.add(Box(0.035, 0.75, 0.03), { p: [0, -0.38, 0.06], c: G(1.1) });
      if (bast) for (let k = -2; k <= 2; k++) b.spike([k * 0.11, -0.62, 0.05], [k * 0.13, -0.62, 0.3], 0.04, 4, BONE); // spike row
    });
  });
  // mace arm (-x)
  b.part(P.UAR, () => { b.add(Dod(0.24), { p: [-0.44, 1.92, 0], s: [1.1, 0.8, 1], c: IRON }); b.seg([-0.42, 1.85, 0], [-0.55, 1.4, 0.1], 0.1, 0.09, 6, IRON2); });
  b.part(P.FAR, () => {
    b.seg([-0.55, 1.4, 0.1], [-0.53, 1.06, 0.3], 0.09, 0.08, 6, IRON);
    b.add(Dod(0.08), { p: [-0.53, 1.03, 0.33], c: LEATHER });
    b.frame([-0.53, 1.03, 0.33], [1.15, 0, 0], () => {
      b.seg([0, -0.2, 0], [0, 0.7, 0], 0.03, 0.03, 5, LEATHER);
      b.add(Dod(0.12), { p: [0, 0.78, 0], c: IRON2 });
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; b.hull([[0, 0.66, 0], [0, 0.92, 0], [Math.cos(a) * 0.17, 0.74, Math.sin(a) * 0.17], [Math.cos(a) * 0.17, 0.84, Math.sin(a) * 0.17]], { c: IRON }); }
      b.spike([0, 0.88, 0], [0, 1.05, 0], 0.04, 4, IRON);
    });
  });
}

// ---------------------------------------------------------------- PLAGUE PRIEST
// hunched beak-masked censer-bearer: lenses glow, a swinging censer leaks plague-light, flasks on the belt
function priest(b, v) {
  const ROBE = M(0x2a2619, 0.9), ROBE2 = M(0x16140e, 0.95), LEATHER = M(0x3a2618, 0.7), MASK = M(0xa89c80, 0.4), BRASS = M(0x8a6a2a, 0.3), IRON = M(0x33303a, 0.4);
  b.part(P.ROOT, () => b.flex(1.1, 0.0, () => {
    b.add(Cyl(0.27, 0.5, 1.05, 9), { p: [0, 0.55, 0], c: ROBE });
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2 + 0.3; b.spike([Math.sin(a) * 0.45, 0.12, Math.cos(a) * 0.45], [Math.sin(a) * 0.5, -0.02, Math.cos(a) * 0.5], 0.1, 3, i % 2 ? ROBE : ROBE2, [1, 0.4]); }
    b.add(Box(0.2, 0.9, 0.04), { p: [0, 0.55, 0.42], r: [-0.2, 0, 0], c: ROBE2 }); // apron
    b.sym((s) => b.add(Box(0.12, 0.08, 0.22), { p: [s * 0.14, 0.04, 0.32], c: LEATHER })); // boots
  }));
  b.part(P.TORSO, () => {
    b.seg([0, 1.05, 0], [0, 1.62, 0.14], 0.28, 0.3, 8, ROBE, [1.1, 0.85]);
    b.add(Dod(0.3), { p: [0, 1.6, -0.06], s: [1.2, 0.9, 1], c: ROBE });
    b.add(Cone(0.5, 0.42, 8), { p: [0, 1.74, 0.06], c: ROBE2 });
    b.add(Cyl(0.3, 0.3, 0.07, 8), { p: [0, 1.08, 0.02], c: LEATHER });
    b.add(Box(0.22, 0.24, 0.14), { p: [0.33, 1.0, 0.12], r: [0, -0.4, 0], c: LEATHER }); // satchel
    for (const [x, z] of [[-0.15, 0.28], [0.0, 0.31], [0.15, 0.28]]) { b.add(Cyl(0.045, 0.05, 0.14, 6), { p: [x, 0.98, z], c: G(1.2) }); b.add(Cyl(0.02, 0.02, 0.05, 5), { p: [x, 1.07, z], c: BRASS }); }
  });
  b.part(P.HEAD, () => {
    b.frame([0, 2.02, 0.1], [0.35, 0, 0], () => b.add(Cone(0.28, 0.56, 6), { p: [0, 0.04, 0], c: ROBE2 }));
    b.add(Dod(0.13), { p: [0, 1.93, 0.26], c: MASK });
    b.seg([0, 1.9, 0.33], [0, 1.8, 0.55], 0.07, 0.04, 5, MASK); b.spike([0, 1.8, 0.55], [0, 1.68, 0.7], 0.04, 5, MASK); // beak
    b.sym((s) => { b.add(Cyl(0.042, 0.042, 0.03, 8), { p: [s * 0.065, 1.97, 0.37], r: [Math.PI / 2 - 0.2, 0, 0], c: G(1.7) }); b.add(Tor(0.045, 0.012, 3, 8), { p: [s * 0.065, 1.97, 0.375], r: [-0.2, 0, 0], c: BRASS }); });
    if (v === 0) { b.add(Cyl(0.44, 0.44, 0.03, 10), { p: [0, 2.15, 0.16], r: [0.2, 0, 0], c: LEATHER }); b.add(Cyl(0.17, 0.21, 0.32, 8), { p: [0, 2.3, 0.13], r: [0.2, 0, 0], c: LEATHER }); }
    if (v === 1) { b.add(Cone(0.2, 0.55, 4), { p: [0, 2.42, 0.1], r: [0.2, Math.PI / 4, 0], s: [1, 1, 0.6], c: ROBE }); b.add(Box(0.03, 0.4, 0.03), { p: [0, 2.4, 0.2], r: [0.2, 0, 0], c: BRASS }); }
    if (v === 2) for (const [x, z] of [[-0.12, 0.0], [0.1, -0.05], [0.0, 0.08]]) { b.add(Cyl(0.03, 0.03, 0.14, 5), { p: [x, 2.27, z], c: MASK }); b.add(Oct(0.025), { p: [x, 2.37, z], s: [0.7, 1.6, 0.7], c: G(1.5) }); }
  });
  b.sym((s) => {
    const L = s > 0, sh = [s * 0.3, 1.65, 0.05], el = [s * 0.42, 1.27, 0.2], wr = [s * 0.45, 1.0, 0.32];
    b.part(L ? P.UAL : P.UAR, () => b.seg(sh, el, 0.09, 0.13, 6, ROBE));
    b.part(L ? P.FAL : P.FAR, () => {
      b.seg(el, wr, 0.12, 0.08, 6, ROBE2); b.add(Dod(0.055), { p: [wr[0], wr[1] - 0.02, wr[2]], c: LEATHER });
      if (L) for (let k = 0; k < 5; k++) b.add(Oct(0.025), { p: [wr[0] + 0.02, wr[1] - 0.06 - k * 0.05, wr[2] + 0.02], c: MASK }); // rosary
    });
  });
  // censer on its chain (swings; flares on the throw)
  b.part(P.PROP, () => {
    b.seg([-0.45, 0.98, 0.32], [-0.45, 0.62, 0.32], 0.01, 0.01, 3, IRON);
    b.add(Ico(0.11), { p: [-0.45, 0.52, 0.32], s: [1, 1.2, 1], c: BRASS });
    b.add(Cyl(0.115, 0.115, 0.04, 8), { p: [-0.45, 0.52, 0.32], c: G(1.6) });
    b.add(Cone(0.08, 0.1, 6), { p: [-0.45, 0.66, 0.32], c: BRASS });
    b.add(Oct(0.03), { p: [-0.45, 0.4, 0.32], c: G(1.2) });
  });
}

// ---------------------------------------------------------------- GHOUL CHAMPION (elite-only)
// hulking ghoul-lord in bone armour with a crown of horns and a jagged rune-cleaver (wide cleave telegraph)
function champion(b, v) {
  const SKIN = M(0x4e3a42, 0.58), SKIN2 = M(0x2c2026, 0.68), BONE = M(0xb9a88a, 0.4), IRON = M(0x3a363e, 0.32), DARK = M(0x0a070b, 0.9), CLOTH = M(0x3c0f13, 0.9);
  b.sym((s) => {
    const L = s > 0, hip = [s * 0.28, 1.15, -0.1], kn = [s * 0.36, 0.68, 0.18], an = [s * 0.34, 0.22, -0.16], toe = [s * 0.35, 0.06, 0.18];
    b.part(L ? P.THL : P.THR, () => { b.seg(hip, kn, 0.17, 0.13, 6, SKIN2); b.plate(0.26, 0.36, 0.12, 0.03, { p: [s * 0.33, 0.95, 0.12], r: [-0.4, 0, 0], c: BONE }); });
    b.part(L ? P.SHL : P.SHR, () => {
      b.add(Oct(0.12), { p: kn, s: [1, 1, 1.2], c: BONE });
      b.seg(kn, an, 0.12, 0.08, 6, SKIN2); b.seg(an, toe, 0.09, 0.07, 5, SKIN2, [1.5, 0.75]);
      for (let k = -1; k <= 1; k++) b.horn([s * 0.35 + k * 0.07, 0.06, 0.18], [s * 0.35 + k * 0.1, 0.0, 0.42], [0, 0.05, 0], 0.035, 4, BONE);
    });
  });
  b.part(P.ROOT, () => {
    b.add(Dod(0.27), { p: [0, 1.18, -0.1], s: [1.3, 0.8, 1], c: SKIN2 });
    b.flex(1.1, 0.4, () => b.sym((s) => b.spike([s * 0.15, 1.08, 0.12], [s * 0.18, 0.5, 0.2], 0.16, 3, CLOTH, [1, 0.3])));
  });
  b.part(P.TORSO, () => {
    b.seg([0, 1.2, -0.1], [0, 1.75, 0.25], 0.26, 0.42, 7, SKIN, [1.2, 0.9]);
    b.add(Ico(0.42), { p: [0, 1.78, 0.3], r: [0.5, 0, 0], s: [1.35, 0.85, 1.0], c: SKIN });
    b.add(Dod(0.33), { p: [0, 2.0, 0.02], s: [1.3, 0.9, 1], c: SKIN });
    b.add(Oct(0.12), { p: [0, 1.7, 0.7], s: [1, 1.2, 0.6], c: G(1.5) }); // heart
    b.sym((s) => {
      b.plate(0.42, 0.5, 0.08, 0.03, { p: [s * 0.24, 1.78, 0.66], r: [0.5, s * 0.35, 0], c: BONE }); // bone breastplates
      for (let k = 0; k < 2; k++) b.seg([s * 0.05, 1.55 + k * 0.12, 0.62], [s * 0.36, 1.57 + k * 0.12, 0.45], 0.025, 0.02, 4, BONE);
    });
    b.seg([-0.5, 2.0, 0.4], [0.5, 1.5, 0.55], 0.03, 0.03, 4, IRON); // chain sash
    for (let i = 0; i < 6; i++) { const k = i / 5, y = 1.3 + k * 0.85, z = -0.4 + k * 0.6; b.horn([0, y, z], [0, y + 0.26 - k * 0.06, z - 0.2], [0, 0, 0.06], 0.07 - k * 0.02, 4, BONE); }
  });
  b.part(P.HEAD, () => {
    b.seg([0, 1.95, 0.5], [0, 1.95, 0.68], 0.12, 0.1, 5, SKIN2);
    b.add(Oct(0.22), { p: [0, 1.97, 0.78], s: [1, 0.85, 1.45], c: SKIN });
    b.plate(0.3, 0.12, 0.3, 0.03, { p: [0, 2.07, 0.86], r: [-0.3, 0, 0], c: BONE }); // bone mask
    b.sym((s) => {
      for (const [y, z] of [[1.99, 1.0], [2.04, 0.94]]) b.add(Oct(0.035), { p: [s * 0.08, y, z], s: [1.6, 0.8, 1], c: G(1.8) });
      for (const k of [0, 1]) b.horn([s * (0.08 + k * 0.08), 2.1, 0.78 - k * 0.12], [s * (0.18 + k * 0.2), 2.45 - k * 0.1, 0.55 - k * 0.2], [s * 0.04, 0.03, 0.05], 0.05 - k * 0.01, 5, BONE); // crown of horns
    });
    b.horn([0, 2.12, 0.74], [0, 2.5, 0.55], [0, 0, 0.06], 0.05, 5, BONE);
  });
  b.part(P.JAW, () => {
    b.add(Box(0.24, 0.07, 0.3), { p: [0, 1.82, 0.8], r: [0.3, 0, 0], c: SKIN2 });
    b.sym((s) => b.horn([s * 0.1, 1.84, 0.92], [s * 0.16, 2.0, 1.0], [s * 0.03, 0, 0], 0.03, 4, BONE)); // tusks
  });
  // left claw arm
  b.part(P.UAL, () => { b.add(Dod(0.17), { p: [0.5, 1.9, 0.3], c: SKIN }); b.seg([0.5, 1.9, 0.3], [0.72, 1.45, 0.45], 0.13, 0.1, 6, SKIN); });
  b.part(P.FAL, () => {
    b.seg([0.72, 1.45, 0.45], [0.6, 1.15, 0.9], 0.1, 0.07, 6, SKIN2);
    for (let k = -1; k <= 1; k++) b.horn([0.6 + k * 0.07, 1.14, 0.95], [0.6 + k * 0.15, 0.7, 1.35], [0, 0.1, 0.08], 0.04, 4, BONE);
  });
  // right cleaver arm + bone pauldron
  b.part(P.UAR, () => {
    b.add(Dod(0.17), { p: [-0.5, 1.9, 0.3], c: SKIN });
    b.add(Ico(0.25), { p: [-0.55, 2.02, 0.28], s: [1.2, 0.6, 1.1], c: BONE });
    for (const [dx, dz] of [[0, 0], [-0.15, 0.15], [-0.12, -0.15]]) b.horn([-0.6 + dx, 2.1, 0.28 + dz], [-0.75 + dx * 2, 2.45, 0.22 + dz * 1.5], [0, 0, 0.04], 0.05, 4, BONE);
    b.seg([-0.5, 1.9, 0.3], [-0.72, 1.45, 0.4], 0.13, 0.1, 6, SKIN);
  });
  b.part(P.FAR, () => b.seg([-0.72, 1.45, 0.4], [-0.66, 1.12, 0.75], 0.1, 0.08, 6, SKIN2));
  b.part(P.PROP, () => b.frame([-0.66, 1.12, 0.75], [2.1, 0, 0], () => {
    b.seg([0, -0.25, 0], [0, 0.15, 0], 0.035, 0.035, 5, M(0x2a1d16, 0.7));
    b.plate(0.1, 0.06, 0.24, 0.02, { p: [0, 0.16, 0.08], c: IRON });
    const teeth = [];
    b.hull([[-0.03, 0.18, -0.06], [0.03, 0.18, -0.06], [-0.03, 0.2, 0.24], [0.03, 0.2, 0.24], [-0.03, 1.35, -0.04], [0.03, 1.35, -0.04], [-0.01, 1.45, 0.42], [0.01, 1.45, 0.42], [-0.01, 0.8, 0.4], [0.01, 0.8, 0.4]], { c: IRON });
    for (let i = 0; i < 5; i++) b.spike([0, 0.35 + i * 0.22, -0.05], [0, 0.42 + i * 0.22, -0.16], 0.03, 3, IRON); // jagged spine
    b.add(Box(0.07, 0.95, 0.04), { p: [0, 0.8, 0.12], c: G(1.4) }); // rune channel
    teeth.length = 0;
  }));
}

const BUILDERS = { ghoul, acolyte, juggernaut, warden, imp, bloater, wraith, shieldbearer, priest, champion, flayed: ghoul };
MOB_MESH.flayed = { ...MOB_MESH.ghoul, height: 2.35, radius: 0.65 };

export function buildMobGeometry(type, variant = 0) {
  const fn = BUILDERS[type];
  if (!fn) throw new Error('unknown mob type ' + type);
  const v = ((variant % MOB_MESH[type].variants) + MOB_MESH[type].variants) % MOB_MESH[type].variants;
  const b = new Builder();
  fn(b, v);
  return b.build();
}
