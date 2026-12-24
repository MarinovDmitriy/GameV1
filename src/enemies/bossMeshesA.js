// Procedural low-poly boss meshes, set A (Hollow Bishop, Carrion Matriarch, Iron Penitent, Bellwarden, Mother of Moths)
// plus the Bell shrine and boss projectiles (glaive, moth).
// Same house style as meshes.js: faceted flatShading, vertex-coloured matte parts + emissive accent parts.
// Each boss is a THREE.Group (one boss alive at a time → no instancing); animated parts are child Object3Ds with pivots.
// Model space: origin at the feet, facing +Z, +Y up, metres.
// Materials (shared across all bosses / bell / projectiles): body (MeshStandard + cool fresnel rim), glow (MeshBasic vertex
// colours, not tone-mapped), beam (additive, bell light column only).
import * as THREE from 'three';
import { grungeTexture } from '../combat/vmNoir.js';
import { bellLook } from './bellLooks.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const BOSS_MESH_A = {
  bishop:     { height: 6.6, radius: 1.5 },
  matriarch:  { height: 5.0, radius: 2.4 },
  penitent:   { height: 8.0, radius: 2.6 },
  bellwarden: { height: 5.6, radius: 1.3 },
  moths:      { height: 5.0, radius: 1.6 },
};

// ---------------------------------------------------------------- materials
let MATS = null;
export function bossMaterialsA() {
  if (MATS) return MATS;
  const body = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.8, metalness: 0.08 });
  body.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>',
      'float rim = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.2);\n outgoingLight += vec3(0.62, 0.52, 0.85) * rim * 1.1 + diffuseColor.rgb * 0.08;\n#include <opaque_fragment>');
  };
  const glow = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  // additive light column: vertex colour × facing (bright core, soft edges), no depth write
  const beam = new THREE.ShaderMaterial({
    vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
    vertexShader: 'varying vec3 vC; varying vec3 vN; varying vec3 vV;\nvoid main(){ vC = color; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'varying vec3 vC; varying vec3 vN; varying vec3 vV;\nvoid main(){ float f = abs(dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(vC * f * f, 1.0); }',
  });
  MATS = { body, glow, beam };
  return MATS;
}

// ---------------------------------------------------------------- builder
// Geometry is collected per target Object3D (in that object's local space) and merged into ≤2 meshes per target.
const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3();
const _Y = new THREE.Vector3(0, 1, 0), _c = new THREE.Color();
const E = (hex, k = 1) => ({ e: hex, k }); // emissive paint
const BEAM = (hex) => ({ beam: hex });

class GB {
  constructor() { this.buckets = new Map(); this.cur = null; this.stack = [new THREE.Matrix4()]; }
  get top() { return this.stack[this.stack.length - 1]; }
  into(obj, fn) {
    const pc = this.cur, ps = this.stack;
    this.cur = obj; this.stack = [new THREE.Matrix4()];
    if (!this.buckets.has(obj)) this.buckets.set(obj, { body: [], glow: [], beam: [] });
    fn(); this.cur = pc; this.stack = ps;
  }
  frame(p, r, fn) {
    _e.set(r[0], r[1], r[2]); _q.setFromEuler(_e);
    const m = new THREE.Matrix4().compose(_v.fromArray(p), _q, _s.set(1, 1, 1));
    this.stack.push(this.top.clone().multiply(m)); fn(); this.stack.pop();
  }
  _push(geo, local, paint) {
    let g = geo.index ? geo.toNonIndexed() : geo;
    geo !== g && geo.dispose();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    g.clearGroups();
    g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(this.top, local));
    const bk = this.buckets.get(this.cur);
    let hex = paint, k = 1, list = bk.body;
    if (paint && typeof paint === 'object') {
      if (paint.beam != null) { hex = paint.beam; list = bk.beam; } else { hex = paint.e; k = paint.k; list = bk.glow; }
    }
    _c.setHex(hex ?? 0x808080).multiplyScalar(k);
    const n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = _c.r; a[i * 3 + 1] = _c.g; a[i * 3 + 2] = _c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    list.push(g);
  }
  add(geo, o = {}) {
    _e.set(...(o.r || [0, 0, 0])); _q.setFromEuler(_e);
    const s = o.s == null ? [1, 1, 1] : typeof o.s === 'number' ? [o.s, o.s, o.s] : o.s;
    this._push(geo, new THREE.Matrix4().compose(_v.fromArray(o.p || [0, 0, 0]), _q, _s.fromArray(s)), o.c);
  }
  seg(a, b, ra, rb, sides, c, squash, twist = 0) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), len = d.length();
    const g = new THREE.CylinderGeometry(rb, ra, len, sides, 1);
    if (squash) g.scale(squash[0], 1, squash[1]);
    if (twist) g.rotateY(twist);
    const q = new THREE.Quaternion().setFromUnitVectors(_Y, d.normalize());
    this._push(g, new THREE.Matrix4().compose(A.add(B).multiplyScalar(0.5), q, _s.set(1, 1, 1)), c);
  }
  spike(a, b, r, sides, c, squash) { this.seg(a, b, r, 0.0001, sides, c, squash); }
  // polyline chain of segs with radii per point
  chain(pts, radii, sides, c, squash) { for (let i = 0; i < pts.length - 1; i++) this.seg(pts[i], pts[i + 1], radii[i], radii[i + 1], sides, c, squash); }
  sym(fn) { fn(1); fn(-1); }
  finish() {
    const M = bossMaterialsA();
    let tris = 0;
    for (const [obj, bk] of this.buckets) {
      for (const [key, mat] of [['body', M.body], ['glow', M.glow], ['beam', M.beam]]) {
        if (!bk[key].length) continue;
        const g = mergeGeometries(bk[key], false);
        bk[key].forEach((x) => x.dispose());
        g.computeBoundingSphere();
        tris += g.attributes.position.count / 3;
        const mesh = new THREE.Mesh(g, mat);
        mesh.name = key;
        if (key === 'beam') { mesh.renderOrder = 10; mesh.frustumCulled = false; }
        obj.add(mesh);
      }
    }
    this.buckets.clear();
    return tris;
  }
}

const node = (parent, p = [0, 0, 0], name = '') => { const o = new THREE.Group(); o.position.fromArray(p); o.name = name; parent.add(o); return o; };
const Box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const Oct = (r) => new THREE.OctahedronGeometry(r, 0);
const Dod = (r) => new THREE.DodecahedronGeometry(r, 0);
const Ico = (r) => new THREE.IcosahedronGeometry(r, 0);
const Cyl = (rt, rb, h, n, open = false) => new THREE.CylinderGeometry(rt, rb, h, n, 1, open);
const Cone = (r, h, n) => new THREE.ConeGeometry(r, h, n, 1);
const Tor = (R, t, rs, ts, arc) => new THREE.TorusGeometry(R, t, rs, ts, arc);
const Ring = (ri, ro, n) => new THREE.RingGeometry(ri, ro, n, 1);
const Circ = (r, n) => new THREE.CircleGeometry(r, n);
const Lathe = (pts, n) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), n);
// flat slab from a 2D outline in the XY plane, centred on z
const Slab = (pts, depth) => {
  const sh = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: 1 });
  g.translate(0, 0, -depth / 2);
  return g;
};
// flat decal visible from both faces of a slab: front at +z, back at -z
function decal2(b, geoFn, p, z, c, rz = 0) {
  b.add(geoFn(), { p: [p[0], p[1], z], r: [0, 0, rz], c });
  b.add(geoFn(), { p: [p[0], p[1], -z], r: [0, Math.PI, -rz], c });
}

// ---------------------------------------------------------------- shared palette
const BONE = 0xe6dccb, VOID = 0x050307, GOLD = 0xc9a050;

// ---------------------------------------------------------------- 1. THE HOLLOW BISHOP
// tall floating ivory/crimson robe, towering mitre, void face with pale-gold eyes, crosier, crystalline chest sigil
function bishop(b, root) {
  const IVORY = 0xddd3c4, IVORY2 = 0x9d948c, CRIM = 0x8a1c2e, CRIM2 = 0x4a0f1c, WOOD = 0x2a2230;
  const EYE = E(0xffe3a0, 1.2), GLD = E(0xffc861), SIG = E(0xfff0c0, 1.1);
  const body = node(root, [0, 0, 0], 'body');
  const staff = node(body, [-1.5, 3.05, 0.75], 'staff');
  const sigil = node(body, [0, 3.15, 2.0], 'sigil');
  const g0 = 0.75;
  b.into(body, () => {
    // robe: wide ivory skirt with ragged hem
    b.add(Cyl(0.66, 1.5, 3.3, 9), { p: [0, g0 + 1.65, 0], r: [0, 0.17, 0], c: IVORY });
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.17 + Math.PI / 9, r = 1.38;
      b.spike([Math.sin(a) * r, g0 + 0.12, Math.cos(a) * r], [Math.sin(a) * r * 1.1, g0 - 0.45 - (i % 2) * 0.25, Math.cos(a) * r * 1.1], 0.34, 3, IVORY2, [1, 0.4]);
    }
    b.add(Cone(1.0, 1.4, 7), { p: [0, g0 - 0.35, 0], r: [Math.PI, 0, 0], c: VOID }); // void beneath the robe
    // chasuble: crimson front + back panels with gold orphrey cross
    b.frame([0, g0 + 1.9, 0.98], [-0.25, 0, 0], () => {
      b.add(Slab([[-0.75, 1.55], [0.75, 1.55], [0.7, -0.6], [0, -1.55], [-0.7, -0.6]], 0.08), { c: CRIM });
      b.add(Box(0.16, 2.4, 0.06), { p: [0, 0.2, 0.06], c: GOLD });
      b.add(Box(0.1, 0.1, 0.06), { p: [0, -1.25, 0.06], c: GOLD });
    });
    b.frame([0, g0 + 1.9, -0.98], [0.25, 0, 0], () => {
      b.add(Slab([[-0.75, 1.55], [0.75, 1.55], [0.7, -0.6], [0, -1.55], [-0.7, -0.6]], 0.08), { c: CRIM });
      b.add(Box(0.16, 2.4, 0.06), { p: [0, 0.2, -0.06], c: GOLD });
    });
    // stole bands hanging from the neck down the sides
    b.sym((s) => {
      b.seg([s * 0.5, 4.0, 0.35], [s * 1.05, 1.0, 1.05], 0.12, 0.13, 4, CRIM2, [1.6, 0.4]);
      b.seg([s * 0.5, 4.0, 0.41], [s * 1.05, 1.0, 1.11], 0.03, 0.03, 3, GLD);
      b.add(Box(0.34, 0.3, 0.08), { p: [s * 1.08, 0.85, 1.12], r: [-0.25, 0, 0], c: CRIM2 });
      b.add(Oct(0.1), { p: [s * 1.08, 0.85, 1.18], s: [1, 1.3, 0.5], c: GLD });
      for (let k = -1; k <= 1; k++) b.spike([s * 1.08 + k * 0.1, 0.72, 1.12], [s * 1.08 + k * 0.12, 0.38, 1.15], 0.04, 3, GLD);
    });
    // mantle + shoulders
    b.add(Cone(1.3, 1.0, 9), { p: [0, 4.15, 0], r: [0, 0.17, 0], c: CRIM2 });
    b.add(Cyl(1.3, 1.34, 0.12, 9), { p: [0, 3.68, 0], r: [0, 0.17, 0], c: GLD });
    // tall standing collar behind the head (gothic fan)
    for (let i = -3; i <= 3; i++) {
      const a = i * 0.3, len = 1.9 - Math.abs(i) * 0.22;
      b.frame([Math.sin(a) * 0.5, 4.2, -0.42], [-0.18, 0, -a * 1.1], () => {
        b.add(Cone(0.26, len, 3), { p: [0, len / 2, 0], s: [1, 1, 0.3], c: i % 2 ? CRIM : IVORY });
        b.add(Oct(0.07), { p: [0, len + 0.08, 0], s: [0.7, 1.6, 0.5], c: GLD });
      });
    }
    // head: hollow void face under a cowl
    b.add(Cyl(0.42, 0.5, 0.75, 7), { p: [0, 4.6, -0.02], c: CRIM2 });
    b.add(Dod(0.4), { p: [0, 4.62, 0.12], s: [0.95, 1.05, 0.9], c: VOID });
    b.sym((s) => b.add(Oct(0.075), { p: [s * 0.14, 4.66, 0.45], s: [1.6, 0.7, 0.5], r: [0, 0, s * 0.25], c: EYE }));
    b.add(Box(0.5, 0.1, 0.12), { p: [0, 4.95, 0.38], c: GOLD }); // circlet
    // mitre: two tall pointed plates
    const mitre = [[-0.46, 0], [0.46, 0], [0.5, 0.95], [0, 1.85], [-0.5, 0.95]];
    for (const z of [1, -1]) b.frame([0, 4.92, z * 0.12], [-z * 0.09, 0, 0], () => {
      b.add(Slab(mitre, 0.1), { c: IVORY });
      b.add(Box(0.1, 1.4, 0.06), { p: [0, 0.75, z * 0.07], c: GLD });
      b.add(Box(0.6, 0.09, 0.06), { p: [0, 0.95, z * 0.07], c: GLD });
      b.add(Box(0.95, 0.12, 0.06), { p: [0, 0.08, z * 0.07], c: GLD });
    });
    b.add(Oct(0.1), { p: [0, 6.82, 0], s: [1, 1.8, 1], c: GLD }); // finial
    b.sym((s) => b.seg([s * 0.25, 5.0, -0.3], [s * 0.33, 3.9, -0.62], 0.08, 0.1, 4, CRIM, [1.5, 0.3])); // lappets
    // right arm (-X): bell sleeve, bony hand grips the crosier
    b.add(Dod(0.4), { p: [-1.0, 3.95, 0], s: [1.1, 0.8, 1], c: CRIM2 });
    b.seg([-1.0, 3.9, 0.05], [-1.42, 3.2, 0.55], 0.26, 0.46, 6, IVORY);
    b.add(Cyl(0.47, 0.49, 0.1, 6), { p: [-1.43, 3.18, 0.56], r: [-0.55, 0, 0.55], c: GOLD });
    b.add(Dod(0.16), { p: [-1.5, 3.05, 0.75], c: BONE });
    // left arm (+X): reaching toward the sigil
    b.add(Dod(0.4), { p: [1.0, 3.95, 0], s: [1.1, 0.8, 1], c: CRIM2 });
    b.seg([1.0, 3.9, 0.05], [1.05, 3.25, 0.95], 0.26, 0.44, 6, IVORY);
    b.add(Cyl(0.45, 0.47, 0.1, 6), { p: [1.05, 3.23, 0.98], r: [1.0, 0, 0], c: GOLD });
    b.add(Dod(0.14), { p: [0.85, 3.1, 1.25], c: BONE });
    for (let k = 0; k < 3; k++) b.spike([0.82 - k * 0.04, 3.05, 1.3], [0.62 - k * 0.04, 2.95 + k * 0.08, 1.48], 0.035, 3, BONE);
  });
  b.into(staff, () => {
    b.seg([0, -2.75, 0], [0, 3.35, 0], 0.07, 0.06, 6, WOOD);
    for (const y of [-1.2, 0.0, 1.4]) b.add(Cyl(0.11, 0.11, 0.1, 6), { p: [0, y, 0], c: GOLD });
    b.spike([0, -2.75, 0], [0, -3.05, 0], 0.09, 4, GOLD);
    // knop + crook
    b.add(Oct(0.26), { p: [0, 3.4, 0], s: [1, 1.3, 1], c: GOLD });
    b.seg([0, 3.5, 0], [0, 4.0, 0], 0.08, 0.08, 6, GOLD);
    b.add(Tor(0.5, 0.09, 5, 14, Math.PI * 1.45), { p: [0.5, 4.0, 0], r: [0, 0, 0], c: GOLD }); // crook curls toward +X
    b.add(Tor(0.5, 0.05, 3, 14, Math.PI * 1.45), { p: [0.5, 4.0, 0], s: [1, 1, 1.9], c: GLD });
    b.spike([0.5 + Math.cos(Math.PI * 1.45) * 0.5, 4.0 + Math.sin(Math.PI * 1.45) * 0.5, 0], [0.45 + Math.cos(Math.PI * 1.45) * 0.3, 4.0 + Math.sin(Math.PI * 1.45) * 0.3 + 0.25, 0], 0.08, 4, GOLD);
    b.add(Oct(0.18), { p: [0.5, 4.0, 0], s: [0.8, 1.4, 0.8], c: SIG }); // gem inside the crook
    b.sym((s) => b.spike([s * 0.08, 3.35, 0], [s * 0.4, 3.75, 0], 0.05, 3, GOLD));
  });
  b.into(sigil, () => {
    b.add(Oct(0.32), { s: [0.85, 1.7, 0.85], c: SIG });
    b.add(Oct(0.16), { p: [0, 0, 0], s: [2.6, 0.6, 2.6], c: GLD });
    b.add(Tor(0.72, 0.035, 3, 10), { c: GLD });
    b.add(Tor(0.56, 0.025, 3, 8), { r: [0, 0, Math.PI / 8], c: SIG });
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; b.add(Oct(0.09), { p: [Math.cos(a) * 0.95, Math.sin(a) * 0.95, 0], s: [0.5, 1.6, 0.5], r: [0, 0, a - Math.PI / 2], c: SIG }); }
  });
  return { body, staff, sigil };
}

// ---------------------------------------------------------------- 2. CARRION MATRIARCH
// hunched many-limbed ghoul queen: bloated abdomen with glowing egg sacs, spider legs, scythe arms, bony crown
function matriarch(b, root) {
  const SKIN = 0xcfc4cc, SKIN2 = 0x6e6372, CARA = 0x4a3f50, DARK = 0x1c1520, MEMB = 0x3a2e3a;
  const EGG = E(0xa6ff55, 1.0), EGG2 = E(0x6fe03a, 0.9), EYE = E(0xc4ff6a, 1.2), VEIN = E(0x5fd02a, 0.8);
  const body = node(root, [0, 2.0, -0.6], 'body');
  const head = node(body, [0, 2.65, 1.65], 'head');
  const armL = node(body, [1.05, 2.2, 1.2], 'armL');
  const armR = node(body, [-1.05, 2.2, 1.2], 'armR');
  b.into(body, () => {
    // bloated abdomen raised up behind like a brood sac
    b.frame([0, 1.35, -1.85], [0.7, 0, 0], () => {
      b.add(Ico(1.45), { s: [1.15, 1.0, 1.3], c: SKIN2 });
      b.add(Ico(1.0), { p: [0, -0.35, -1.25], s: [0.95, 0.85, 1.0], c: CARA });
      b.spike([0, -0.5, -2.1], [0, -1.0, -2.9], 0.3, 4, BONE); // stinger
      for (let i = 0; i < 3; i++) b.add(Box(1.9 - i * 0.3, 0.1, 0.1), { p: [0, 0.2 - i * 0.05, 0.6 - i * 0.75], r: [0.2, 0, 0], c: DARK }); // segment creases
      // egg sacs crowded on top, glowing through membrane cups
      const eggs = [[0, 1.3, 0.1, 0.62], [0.6, 1.15, -0.45, 0.5], [-0.62, 1.18, -0.38, 0.52], [0.5, 1.05, 0.55, 0.44], [-0.5, 1.08, 0.6, 0.42], [0, 1.1, -0.95, 0.48], [0.95, 0.75, 0.05, 0.36], [-0.97, 0.78, 0.0, 0.37], [0.3, 0.75, -1.4, 0.34], [-0.32, 0.72, -1.38, 0.33]];
      eggs.forEach(([x, y, z, r], i) => {
        b.add(Ico(r), { p: [x, y, z], s: [1, 1.2, 1], r: [i, i * 0.7, 0], c: i % 3 ? EGG2 : EGG });
        b.add(Cone(r * 0.85, r * 0.7, 5), { p: [x, y - r * 0.6, z], r: [Math.PI, 0, 0], c: MEMB });
      });
      // glowing veins down the sac
      b.sym((s) => b.seg([s * 0.7, 0.85, 0.4], [s * 1.35, -0.3, 0.2], 0.04, 0.03, 3, VEIN));
      b.sym((s) => b.seg([s * 0.4, 0.9, -0.9], [s * 1.1, -0.6, -1.0], 0.04, 0.03, 3, VEIN));
    });
    // thorax + rising hunched torso
    b.add(Ico(1.0), { p: [0, 0.45, 0.15], s: [1.15, 0.85, 1.1], c: SKIN2 });
    b.seg([0, 0.6, 0.4], [0, 2.45, 1.2], 0.85, 0.66, 6, SKIN, [1.15, 0.9]);
    b.add(Ico(0.78), { p: [0, 2.4, 1.15], s: [1.45, 0.9, 1.0], c: SKIN });
    b.add(Ico(0.62), { p: [0, 2.65, 0.7], s: [1.2, 0.8, 1.0], r: [0.4, 0, 0], c: CARA }); // hump plate
    b.sym((s) => { for (let i = 0; i < 4; i++) b.add(Box(0.07, 0.06, 0.62), { p: [s * 0.78, 0.9 + i * 0.38, 0.68 + i * 0.15], r: [-1.0, s * 0.2, 0], c: DARK }); }); // ribs
    // shoulder broods: egg clusters on the hump, flanking the head so they read from the front
    b.sym((s) => [[0.72, 3.0, 0.55, 0.42], [0.42, 3.2, 0.2, 0.36], [1.02, 2.72, 0.25, 0.32], [0.75, 2.85, -0.05, 0.3]].forEach(([x, y, z, r], i) => {
      b.add(Ico(r), { p: [s * x, y, z], s: [1, 1.2, 1], r: [i, s * i, 0], c: i % 2 ? EGG2 : EGG });
      b.add(Cone(r * 0.85, r * 0.7, 5), { p: [s * x, y - r * 0.6, z], r: [Math.PI, 0, 0], c: MEMB });
    }));
    // bone spine ridge along the back
    [[0, 3.15, 0.8, 0.55], [0, 2.8, 0.25, 0.6], [0, 2.2, -0.25, 0.5]].forEach(([x, y, z, l]) => b.spike([x, y - 0.25, z], [x, y + l, z - 0.4], 0.14, 4, BONE));
    // six spider legs
    b.sym((s) => {
      [[0.55, 0.9], [-0.2, 0.0], [-1.0, -0.9]].forEach(([z, fz], i) => {
        const hip = [s * 0.85, 0.35, z], knee = [s * (2.0 + i * 0.15), 1.5 - i * 0.2, z + fz * 0.6], foot = [s * (2.75 + i * 0.1), -2.0, z + fz * 1.6];
        b.seg(hip, knee, 0.18, 0.13, 4, SKIN2);
        b.add(Oct(0.17), { p: knee, c: BONE });
        b.spike([knee[0], knee[1] + 0.05, knee[2]], [knee[0] + s * 0.15, knee[1] + 0.55, knee[2] - 0.2], 0.07, 3, BONE);
        b.seg(knee, foot, 0.12, 0.03, 4, CARA);
      });
    });
  });
  b.into(head, () => {
    b.seg([0, -0.35, -0.55], [0, -0.05, 0.05], 0.38, 0.32, 5, SKIN); // neck
    b.add(Oct(0.52), { p: [0, 0.05, 0.45], s: [0.95, 0.75, 1.45], c: SKIN });
    b.add(Box(0.58, 0.12, 0.75), { p: [0, -0.33, 0.62], r: [0.35, 0, 0], c: DARK }); // gaping maw
    b.add(Box(0.52, 0.1, 0.7), { p: [0, -0.47, 0.64], r: [0.55, 0, 0], c: SKIN2 });
    b.sym((s) => { for (let k = 0; k < 3; k++) b.spike([s * (0.1 + k * 0.08), -0.25, 0.88 - k * 0.12], [s * (0.1 + k * 0.08), -0.47, 0.9 - k * 0.12], 0.04, 3, BONE); });
    b.sym((s) => b.spike([s * 0.3, -0.35, 0.75], [s * 0.42, -0.75, 1.05], 0.07, 3, BONE)); // mandibles
    // six eyes in two rows
    b.sym((s) => {
      b.add(Oct(0.09), { p: [s * 0.16, 0.17, 1.0], s: [1.4, 0.8, 0.6], r: [0, 0, s * 0.3], c: EYE });
      b.add(Oct(0.07), { p: [s * 0.3, 0.12, 0.84], s: [1.4, 0.8, 0.6], r: [0, s * 0.4, s * 0.3], c: EYE });
      b.add(Oct(0.055), { p: [s * 0.1, 0.3, 0.88], s: [1.3, 0.8, 0.6], c: EYE });
    });
    // bony crown: circlet of tall spikes fanned up and back
    b.add(Tor(0.45, 0.08, 3, 8), { p: [0, 0.32, 0.3], r: [Math.PI / 2 + 0.3, 0, 0], c: BONE });
    for (let i = 0; i < 7; i++) {
      const a = (i - 3) * 0.45, l = i === 3 ? 1.1 : 0.9 - Math.abs(i - 3) * 0.12;
      const bx = Math.sin(a) * 0.45, bz = 0.35 - Math.cos(a) * 0.12;
      b.spike([bx, 0.34, bz], [bx * 1.9, 0.34 + l, bz - 0.3 - Math.abs(i - 3) * 0.05], 0.09, 4, BONE);
    }
    b.add(Oct(0.08), { p: [0, 0.55, 0.5], s: [0.8, 1.5, 0.6], c: EGG }); // crown gem
  });
  // mantis arms: high elbow, long forearm, three scythe claws reaching the ground
  for (const [arm, s] of [[armL, 1], [armR, -1]]) b.into(arm, () => {
    const sh = [0, 0, 0], el = [s * 1.05, 0.9, 0.6], wr = [s * 0.95, -1.35, 2.45];
    b.add(Ico(0.42), { p: sh, s: [1.1, 0.9, 1], c: SKIN });
    b.seg(sh, el, 0.32, 0.24, 5, SKIN);
    b.add(Oct(0.27), { p: el, c: BONE });
    b.spike([el[0], el[1] + 0.1, el[2] - 0.05], [el[0] + s * 0.3, el[1] + 0.9, el[2] - 0.5], 0.12, 4, BONE); // elbow spur
    b.seg(el, wr, 0.24, 0.16, 5, SKIN2);
    b.seg([el[0], el[1] - 0.2, el[2] + 0.15], [wr[0], wr[1] + 0.35, wr[2] - 0.2], 0.1, 0.06, 3, BONE); // bone edge on the forearm
    b.add(Box(0.36, 0.26, 0.4), { p: wr, r: [0.6, 0, 0], c: CARA });
    // scythe claws (crescent bone blades)
    for (let k = -1; k <= 1; k++) {
      const L = k === 0 ? 1.15 : 0.95;
      b.frame([wr[0] + k * 0.16, wr[1] - 0.05, wr[2] + 0.12], [0.3, k * 0.45, 0], () => {
        b.add(Slab([[-0.1, 0], [0.1, 0], [0.26, -0.9], [0.55, -1.7], [1.0, -2.15], [0.38, -1.95], [0.02, -1.05]].map(([x, y]) => [x * L, y * L]), 0.07), { r: [0, s > 0 ? -Math.PI / 4 : -Math.PI * 0.75, 0], c: BONE });
      });
    }
  });
  return { body, head, armL, armR };
}

// ---------------------------------------------------------------- 3. THE IRON PENITENT
// chained iron colossus: barrel torso with molten seams, cage helm with one huge red eye, crown of nails, dragging fists
function penitent(b, root) {
  const IRON = 0x77717c, IRON2 = 0x45404c, DARK = 0x18141c, RUST = 0x7a4a3a, CHAIN = 0x5c5660;
  const MOLT = E(0xff6a1f, 1.0), MOLT2 = E(0xffa040, 1.1), RED = E(0xff2a2a, 1.3), RED2 = E(0xff5040, 1.0);
  const body = root;
  const torso = node(root, [0, 3.0, 0], 'torso');
  const helm = node(torso, [0, 3.05, 1.1], 'helm');
  const eye = node(helm, [0, 0.05, 0.62], 'eye');
  const fistL = node(torso, [2.2, 2.35, 0.15], 'fistL');
  const fistR = node(torso, [-2.2, 2.35, 0.15], 'fistR');
  const link = (p, r, big = 1) => b.add(Tor(0.2 * big, 0.06 * big, 3, 6), { p, r, c: CHAIN });
  const chainLine = (a, c, n, big = 1) => {
    const A = new THREE.Vector3(...a), C = new THREE.Vector3(...c), d = C.clone().sub(A);
    const yaw = Math.atan2(d.x, d.z), pitch = Math.atan2(Math.hypot(d.x, d.z), d.y);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, p = A.clone().lerp(C, t);
      b.frame(p.toArray(), [0, yaw, 0], () => b.frame([0, 0, 0], [pitch, 0, 0], () => link([0, 0, 0], [0, i % 2 ? Math.PI / 2 : 0, 0], big)));
    }
  };
  b.into(body, () => {
    b.sym((s) => {
      const hip = [s * 1.05, 3.0, 0], kn = [s * 1.3, 1.65, 0.3], an = [s * 1.25, 0.45, 0.0];
      b.seg(hip, kn, 0.6, 0.52, 6, IRON2);
      b.seg(kn, an, 0.5, 0.58, 6, IRON2);
      b.add(Dod(0.48), { p: [kn[0], kn[1], kn[2] + 0.3], s: [1, 1.1, 0.8], c: IRON });
      b.add(Box(1.15, 0.5, 1.7), { p: [s * 1.25, 0.25, 0.25], c: IRON });
      b.add(Box(1.05, 0.25, 0.4), { p: [s * 1.25, 0.4, 1.05], r: [0.5, 0, 0], c: DARK });
      b.add(Box(1.25, 0.12, 0.08), { p: [s * 1.25, 0.52, 1.12], c: MOLT });
      // shin plate with molten seam
      b.add(Box(0.8, 1.1, 0.25), { p: [s * 1.28, 1.05, 0.5], r: [-0.12, 0, 0], c: IRON });
      b.add(Box(0.08, 1.0, 0.06), { p: [s * 1.28, 1.05, 0.64], r: [-0.12, 0, 0], c: MOLT });
      // shackle at the ankle + broken chain
      b.add(Cyl(0.66, 0.66, 0.28, 8), { p: [an[0], 0.75, an[2]], c: RUST });
      chainLine([s * 1.6, 0.7, 0.4], [s * 2.2, 0.08, 1.3], 4);
    });
    // waist: hanging iron plates (faulds)
    b.add(Cyl(1.45, 1.55, 0.7, 8), { p: [0, 3.1, 0], c: DARK });
    for (let i = 0; i < 7; i++) {
      const a = (i - 3) * 0.42;
      b.add(Box(0.7, 1.3, 0.12), { p: [Math.sin(a) * 1.55, 2.5, Math.cos(a) * 1.55], r: [-0.15, a, 0], c: i % 2 ? IRON : IRON2 });
    }
  });
  b.into(torso, () => {
    b.frame([0, 1.4, 0.15], [0.28, 0, 0], () => {
      b.add(Cyl(1.95, 1.35, 2.8, 8), { p: [0, 0.2, 0], r: [0, Math.PI / 8, 0], s: [1, 1, 0.82], c: IRON2 });
      b.add(Box(2.3, 2.7, 0.12), { p: [0, 0.2, 1.36], c: MOLT }); // molten core glowing through the plate gaps
      // chest plates (gaps between them glow)
      const plates = [[-0.78, 0.9, 0.95, 1.1, 0.2], [0.78, 0.9, 0.95, 1.1, -0.2], [-0.62, -0.45, 0.85, 1.25, 0.15], [0.62, -0.45, 0.85, 1.25, -0.15]];
      for (const [x, y, w, h, ry] of plates) b.add(Box(w, h, 0.3), { p: [x, y, 1.5 - Math.abs(y) * 0.12], r: [0, ry, 0], c: IRON });
      b.add(Box(0.3, 2.6, 0.3), { p: [0, 0.2, 1.62], c: RUST }); // keel
      for (const y of [-0.6, 0.2, 1.0]) b.add(Oct(0.12), { p: [0, y, 1.8], c: IRON });
      // back plates + yoke spikes
      b.add(Box(2.8, 1.5, 0.5), { p: [0, 0.9, -1.25], r: [0.2, 0, 0], c: IRON });
      b.add(Box(2.2, 1.0, 0.4), { p: [0, -0.4, -1.3], c: IRON2 });
      b.add(Box(0.12, 1.3, 0.08), { p: [0, 0.9, -1.52], r: [0.2, 0, 0], c: MOLT });
      // chain draped across the chest
      chainLine([-1.9, 1.5, 0.9], [1.6, -0.8, 1.75], 11, 1.3);
    });
    b.add(Box(5.0, 0.7, 1.4), { p: [0, 2.6, -0.2], c: IRON2 }); // shoulder yoke
    b.add(Box(0.9, 0.18, 0.18), { p: [0, 2.95, 0.6], c: MOLT });
    // pauldrons
    b.sym((s) => {
      b.add(Dod(1.05), { p: [s * 2.25, 2.85, 0.0], s: [1.05, 0.8, 1.05], r: [0, 0, -s * 0.25], c: IRON });
      b.add(Box(1.8, 0.18, 1.8), { p: [s * 2.2, 2.35, 0], r: [0, 0, -s * 0.4], c: IRON2 });
      b.add(Box(1.6, 0.08, 0.08), { p: [s * 2.25, 2.55, 0.92], r: [0, 0, -s * 0.4], c: MOLT });
      b.spike([s * 2.25, 3.3, 0.0], [s * 2.5, 4.4, -0.2], 0.2, 4, IRON2);
      b.spike([s * 2.0, 3.3, -0.5], [s * 2.1, 4.1, -0.9], 0.16, 4, IRON2);
      // chain from pauldron down the back
      chainLine([s * 2.6, 2.4, -0.7], [s * 1.2, 0.2, -1.9], 6);
    });
    // neck socket
    b.add(Cyl(0.75, 1.0, 0.6, 8), { p: [0, 2.95, 0.75], r: [0.4, 0, 0], c: DARK });
  });
  b.into(helm, () => {
    b.add(Dod(0.7), { s: [1, 1.1, 1], c: DARK });
    // cage bars converging at the crown
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const lo = [Math.sin(a) * 0.85, -0.85, Math.cos(a) * 0.85], mid = [Math.sin(a) * 0.95, 0.1, Math.cos(a) * 0.95], hi = [Math.sin(a) * 0.35, 0.95, Math.cos(a) * 0.35];
      if (Math.abs(Math.sin(a)) < 0.2 && Math.cos(a) > 0) { b.seg(mid, hi, 0.06, 0.06, 4, IRON); continue; } // leave the eye open
      b.seg(lo, mid, 0.06, 0.06, 4, IRON);
      b.seg(mid, hi, 0.06, 0.06, 4, IRON);
    }
    b.add(Tor(0.95, 0.07, 3, 10), { p: [0, 0.1, 0], r: [Math.PI / 2, 0, 0], c: RUST });
    b.add(Tor(0.85, 0.07, 3, 10), { p: [0, -0.85, 0], r: [Math.PI / 2, 0, 0], c: RUST });
    b.add(Cyl(0.38, 0.38, 0.14, 6), { p: [0, 1.0, 0], c: IRON });
    // crown of iron nails
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      b.spike([Math.sin(a) * 0.55, 0.75, Math.cos(a) * 0.55], [Math.sin(a) * 1.0, 1.95 + (i % 2) * 0.35, Math.cos(a) * 1.0], 0.07, 4, IRON);
    }
    // the eye
    b.add(Ico(0.42), { p: [0, 0.05, 0.42], c: RED });
    b.add(Tor(0.52, 0.06, 3, 10), { p: [0, 0.05, 0.6], c: RED2 });
    b.add(Oct(0.14), { p: [0, 0.05, 0.84], s: [0.7, 1.6, 0.4], c: E(0xffe0b0, 1.2) }); // slit pupil
  });
  for (const [arm, s] of [[fistL, 1], [fistR, -1]]) b.into(arm, () => {
    const sh = [0, 0, 0], el = [s * 0.55, -1.85, 0.3], wr = [s * 0.4, -3.4, 0.9];
    b.seg(sh, el, 0.6, 0.52, 6, IRON2);
    b.add(Dod(0.5), { p: el, c: IRON });
    b.seg(el, wr, 0.55, 0.65, 6, IRON2);
    b.add(Cyl(0.85, 0.75, 0.9, 8), { p: [s * 0.45, -2.75, 0.7], r: [0.2, 0, 0], c: IRON }); // bracer
    b.add(Cyl(0.87, 0.87, 0.1, 8), { p: [s * 0.45, -2.75, 0.7], r: [0.2, 0, 0], c: MOLT });
    b.add(Cyl(0.78, 0.78, 0.35, 8), { p: [s * 0.4, -3.35, 0.88], r: [0.2, 0, 0], c: RUST }); // manacle
    // massive fist
    b.add(Box(1.5, 1.35, 1.45), { p: [s * 0.35, -4.15, 1.1], r: [0.15, 0, 0], c: IRON });
    b.add(Box(1.55, 0.4, 0.5), { p: [s * 0.35, -4.4, 1.85], r: [0.15, 0, 0], c: IRON2 }); // knuckles
    for (let k = -1; k <= 1; k++) b.spike([s * 0.35 + k * 0.45, -4.3, 2.05], [s * 0.35 + k * 0.45, -4.35, 2.55], 0.13, 4, IRON);
    b.add(Box(1.6, 0.1, 0.1), { p: [s * 0.35, -3.9, 1.88], r: [0.15, 0, 0], c: MOLT2 });
    chainLine([s * 0.7, -3.4, 0.7], [s * 1.1, -5.0, 0.0], 5); // dangling broken chain
  });
  return { eye, fistL, fistR, torso };
}

// ---------------------------------------------------------------- glaive (shared by Bellwarden + projectile)
// long axis along local Y; blades curve in the XY plane.
function glaiveGeo(b, len, GLD) {
  const STEEL = 0xc8c4d0, DARK = 0x221c28;
  const h = len / 2, bl = len * 0.33;
  b.seg([0, -h + bl * 0.6, 0], [0, h - bl * 0.6, 0], 0.06 * len / 3, 0.06 * len / 3, 6, DARK);
  b.add(Box(0.16 * len / 3, 0.5 * len / 3, 0.16 * len / 3), { c: GOLD }); // central grip
  for (const sgn of [1, -1]) b.frame([0, sgn * (h - bl), 0], [0, 0, sgn > 0 ? 0 : Math.PI], () => {
    const k = bl;
    b.add(Box(0.22 * k, 0.12 * k, 0.12 * k), { p: [0, 0, 0], c: GOLD });
    b.sym((s) => b.spike([0, 0.02 * k, 0], [s * 0.35 * k, 0.12 * k, 0], 0.06 * k, 3, GOLD)); // guard prongs
    // crescent blade (sweeps to +X)
    const blade = [[-0.12, 0.05], [0.14, 0.05], [0.42, 0.35], [0.5, 0.7], [0.28, 1.08], [0.0, 1.3], [0.1, 0.9], [0.12, 0.55], [-0.12, 0.35]].map(([x, y]) => [x * k, y * k]);
    b.add(Slab(blade, 0.05 * k), { c: STEEL });
    b.add(Box(0.04 * k, 0.75 * k, 0.07 * k), { p: [0.04 * k, 0.55 * k, 0], r: [0, 0, -0.12], c: GLD }); // rune fuller
    b.spike([-0.08 * k, 0.4 * k, 0], [-0.4 * k, 0.6 * k, 0], 0.1 * k, 3, STEEL, [1, 0.3]); // back hook
    b.add(Oct(0.09 * k), { p: [0, 0.12 * k, 0], s: [1, 1.3, 1], c: GLD });
  });
}

// ---------------------------------------------------------------- 4. THE BELLWARDEN
// gothic glaive knight with a bell-shaped great helm (gold visor slit), split crimson cape, bell at the belt
function bellwarden(b, root) {
  const PLATE = 0x4a4756, PLATE2 = 0x8e889c, TRIM = 0xb89a5a, CAPE = 0x8a1a28, CAPE2 = 0x4a0c16, BRONZE = 0x8a6a3a, CLOTH = 0x2a2230;
  const GLD = E(0xffcf5a, 1.2), GLD2 = E(0xffb030, 1.0);
  const body = node(root, [0, 0, 0], 'body');
  const cape = node(body, [0, 4.05, -0.42], 'cape');
  const glaive = node(body, [-1.35, 2.75, 0.7], 'glaive');
  b.into(body, () => {
    // legs: pointed gothic sabatons, fluted greaves
    b.sym((s) => {
      const hip = [s * 0.42, 2.35, 0], kn = [s * 0.5, 1.35, 0.15], an = [s * 0.48, 0.28, 0.0];
      b.seg(hip, kn, 0.26, 0.22, 6, CLOTH);
      b.seg(kn, an, 0.2, 0.16, 6, CLOTH);
      b.seg([kn[0], kn[1] - 0.1, kn[2] + 0.04], [an[0], an[1] + 0.12, an[2] + 0.04], 0.27, 0.21, 6, PLATE);
      b.add(Oct(0.24), { p: [kn[0], kn[1], kn[2] + 0.14], s: [1, 1.2, 0.8], c: PLATE2 });
      b.spike([kn[0], kn[1], kn[2] + 0.2], [kn[0], kn[1] + 0.05, kn[2] + 0.5], 0.08, 4, PLATE2);
      b.add(Box(0.38, 0.24, 0.55), { p: [s * 0.48, 0.12, 0.05], c: PLATE });
      b.spike([s * 0.48, 0.12, 0.32], [s * 0.48, 0.06, 0.72], 0.17, 4, PLATE, [1, 0.6]);
      // tassets: long pointed plates
      b.frame([s * 0.42, 2.35, 0.05], [0, 0, s * 0.12], () => {
        b.add(Slab([[-0.3, 0.25], [0.3, 0.25], [0.28, -0.7], [0, -1.05], [-0.28, -0.7]], 0.12), { p: [0, 0, 0.3], c: PLATE });
        b.add(Box(0.05, 1.0, 0.04), { p: [0, -0.3, 0.37], c: TRIM });
      });
    });
    b.add(Cyl(0.6, 0.68, 0.5, 8), { p: [0, 2.4, 0], s: [1, 1, 0.75], c: CLOTH });
    // belt + tabard
    b.add(Cyl(0.66, 0.66, 0.16, 8), { p: [0, 2.62, 0], s: [1, 1, 0.78], c: TRIM });
    b.add(Slab([[-0.32, 0], [0.32, 0], [0.28, -1.9], [0, -2.25], [-0.28, -1.9]], 0.05), { p: [0, 2.6, 0.48], r: [-0.06, 0, 0], c: CAPE2 });
    b.add(Box(0.06, 1.8, 0.04), { p: [0, 1.65, 0.53], r: [-0.06, 0, 0], c: GLD2 });
    // the belt bell (left hip)
    b.frame([0.55, 2.5, 0.45], [0, 0, 0.1], () => b.frame([0, 0, 0], [0, 0, 0], () => {
      b.seg([0, 0.15, 0], [0, -0.05, 0], 0.03, 0.03, 4, TRIM);
      b.add(Lathe([[0.001, 0], [0.12, -0.02], [0.17, -0.15], [0.2, -0.32], [0.27, -0.45], [0.001, -0.42]], 7), { p: [0, -0.04, 0], c: BRONZE });
      b.add(Tor(0.24, 0.025, 3, 8), { p: [0, -0.43, 0], r: [Math.PI / 2, 0, 0], c: GLD });
      b.add(Oct(0.06), { p: [0, -0.52, 0], c: GLD });
    }));
    // torso: tall gothic cuirass, wasp waist, flaring chest
    b.add(Cyl(1.08, 0.58, 1.5, 8), { p: [0, 3.35, 0], r: [0, Math.PI / 8, 0], s: [1, 1, 0.66], c: PLATE });
    b.add(Oct(0.55), { p: [0, 3.4, 0.33], s: [1.1, 1.45, 0.42], c: PLATE2 }); // breast ridge
    b.add(Box(0.06, 1.0, 0.05), { p: [0, 3.35, 0.56], c: GLD });
    b.sym((s) => b.add(Box(0.05, 0.9, 0.04), { p: [s * 0.38, 3.35, 0.47], r: [0, s * 0.4, s * -0.15], c: TRIM }));
    b.add(Cyl(0.38, 0.48, 0.36, 8), { p: [0, 4.2, 0], c: CLOTH }); // gorget
    b.add(Cyl(0.5, 0.56, 0.14, 8), { p: [0, 4.06, 0], c: TRIM });
    // helm: a great bell with a glowing visor slit
    b.frame([0, 4.38, 0.04], [0, 0, 0], () => {
      b.add(Lathe([[0.001, 1.12], [0.17, 1.1], [0.3, 1.0], [0.35, 0.8], [0.38, 0.55], [0.47, 0.28], [0.6, 0.06], [0.63, 0.0], [0.001, 0.0]], 10), { c: PLATE2 });
      b.add(Tor(0.62, 0.05, 3, 10), { p: [0, 0.04, 0], r: [Math.PI / 2, 0, 0], c: TRIM });
      b.add(Box(0.6, 0.07, 0.2), { p: [0, 0.4, 0.39], c: GLD }); // visor slit
      b.add(Box(0.08, 0.26, 0.2), { p: [0, 0.28, 0.44], c: GLD });
      b.add(Box(0.66, 0.06, 0.12), { p: [0, 0.49, 0.38], c: VOID });
      // crown loop + spire
      b.add(Tor(0.14, 0.04, 3, 6), { p: [0, 1.2, 0], c: TRIM });
      b.spike([0, 1.3, 0], [0, 1.3, 0], 0.01, 3, TRIM);
    });
    // spire + crest fins on the helm (taller silhouette)
    b.spike([0, 5.5, 0.04], [0, 5.62, 0.04], 0.04, 3, TRIM);
    b.add(Slab([[0, 0], [0.4, 0.15], [0.9, 0.7], [0.3, 0.45]], 0.05), { p: [0.3, 4.95, 0.0], r: [0, 0, 0], c: TRIM });
    b.add(Slab([[0, 0], [-0.4, 0.15], [-0.9, 0.7], [-0.3, 0.45]], 0.05), { p: [-0.3, 4.95, 0.0], r: [0, 0, 0], c: TRIM });
    // pauldrons: layered gothic lames + upswept spike
    b.sym((s) => {
      b.add(Dod(0.55), { p: [s * 1.05, 4.0, 0], s: [1.1, 0.75, 1.05], c: PLATE });
      for (let i = 0; i < 3; i++) b.add(Box(1.0 - i * 0.1, 0.12, 1.0 - i * 0.08), { p: [s * (1.2 + i * 0.1), 3.72 - i * 0.2, 0], r: [0, 0, -s * (0.45 + i * 0.12)], c: i === 0 ? TRIM : PLATE2 });
      b.spike([s * 1.1, 4.25, -0.05], [s * 1.5, 5.15, -0.2], 0.14, 4, PLATE2);
      b.spike([s * 1.35, 4.1, 0.25], [s * 1.75, 4.6, 0.25], 0.09, 4, PLATE2);
    });
    // right arm (-X) holding the glaive forward
    const rs = [-1.05, 3.85, 0], re = [-1.35, 3.2, 0.25], rh = [-1.35, 2.75, 0.7];
    b.seg(rs, re, 0.16, 0.15, 6, CLOTH);
    b.add(Oct(0.2), { p: re, c: PLATE2 });
    b.seg(re, rh, 0.18, 0.2, 6, PLATE);
    b.add(Box(0.27, 0.27, 0.3), { p: rh, c: PLATE });
    // left arm (+X) down at the side, gauntlet clawed
    const ls = [1.05, 3.85, 0], le = [1.32, 3.12, 0.05], lh = [1.26, 2.5, 0.3];
    b.seg(ls, le, 0.16, 0.15, 6, CLOTH);
    b.add(Oct(0.2), { p: le, c: PLATE2 });
    b.spike([le[0] + 0.1, le[1], le[2] - 0.05], [le[0] + 0.25, le[1] + 0.3, le[2] - 0.4], 0.07, 4, PLATE2);
    b.seg(le, lh, 0.18, 0.22, 6, PLATE);
    b.add(Box(0.3, 0.32, 0.32), { p: lh, r: [0.2, 0.3, 0], c: PLATE });
    for (let k = -1; k <= 1; k++) b.spike([lh[0] + k * 0.08, lh[1] - 0.12, lh[2] + 0.12], [lh[0] + k * 0.1, lh[1] - 0.42, lh[2] + 0.3], 0.035, 3, CLOTH);
  });
  // split cape: two hanging halves, pivot at the upper back
  b.into(cape, () => {
    b.add(Box(1.5, 0.2, 0.35), { p: [0, 0, 0.1], c: CAPE2 });
    b.sym((s) => b.frame([s * 0.36, 0, 0], [-0.12, s * 0.06, s * 0.07], () => {
      b.add(Slab([[-0.45, 0], [0.45, 0], [0.55, -2.9], [s * 0.3, -3.75], [0.1 * s, -3.4], [-0.5, -3.65], [-0.5, -2.9]], 0.06), { c: CAPE });
      b.add(Box(0.9, 0.12, 0.05), { p: [0, -0.15, 0.05], c: TRIM });
      b.add(Box(0.05, 3.0, 0.03), { p: [0.4 * s, -1.6, 0.05], c: TRIM });
    }));
  });
  b.into(glaive, () => {
    b.frame([0, 0.2, 0], [0.05, Math.PI, 0.06], () => glaiveGeo(b, 4.4, GLD));
  });
  return { glaive, cape, body };
}

// ---------------------------------------------------------------- 5. MOTHER OF MOTHS
// flying moth-woman: hanging segmented abdomen, fur collar, six dark eyes, feathery antennae, huge pale wings with violet eye-spots
function moths(b, root) {
  const FUR = 0xece4d8, FUR2 = 0xbcb0a4, DUST = 0x8a7f86, CHITIN = 0x3a2e38, CHIT2 = 0x6a5a62, WING = 0xd8d0d8, WING2 = 0x8a7c88, WDARK = 0x30243a;
  const VIO = E(0xc76bff, 1.25), VIO2 = E(0x8a4dff, 1.0), PALE = E(0xf4e8ff, 1.2);
  const body = node(root, [0, 0, 0], 'body');
  const wingL = node(body, [0.35, 3.35, -0.25], 'wingL');
  const wingR = node(body, [-0.35, 3.35, -0.25], 'wingR');
  b.into(body, () => {
    // layered fluffy gown of dusty scales hanging down to the "feet" (origin), ragged hem
    [[2.75, 1.0, 0.62, FUR], [2.15, 1.05, 0.8, FUR2], [1.5, 1.1, 0.95, DUST], [0.85, 1.05, 1.05, FUR2]].forEach(([y, h, r, c], i) => {
      b.add(Cone(r, h, 9), { p: [0, y - h / 2, -0.05 * i], r: [0, i * 0.35, 0], s: [1, 1, 0.85], c });
    });
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2, r = 0.92;
      b.spike([Math.sin(a) * r, 0.4, Math.cos(a) * r * 0.85 - 0.15], [Math.sin(a) * r * 0.9, -0.1 - (i % 2) * 0.25, Math.cos(a) * r * 0.75 - 0.15], 0.22, 3, DUST, [1, 0.35]);
    }
    b.add(Ico(0.35), { p: [0, 0.35, -0.15], s: [1, 0.6, 1], c: CHITIN });
    // thin waist + slender torso
    b.seg([0, 2.3, -0.1], [0, 2.75, 0], 0.32, 0.25, 6, CHITIN);
    b.seg([0, 2.75, 0], [0, 3.45, 0.05], 0.3, 0.55, 7, CHIT2, [1, 0.75]);
    b.add(Oct(0.28), { p: [0, 3.0, 0.22], s: [0.9, 1.6, 0.4], c: FUR2 }); // fuzzy sternum
    // fur collar: big ruff of cream tufts
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2, r = 0.5;
      b.spike([Math.sin(a) * r * 0.6, 3.5, Math.cos(a) * r * 0.6], [Math.sin(a) * (r + 0.6), 3.3 + (i % 2) * 0.15, Math.cos(a) * (r + 0.5)], 0.26, 4, i % 2 ? FUR : FUR2);
    }
    b.add(Ico(0.58), { p: [0, 3.6, 0], s: [1.25, 0.6, 1.1], c: FUR });
    // head: dark mask with six eyes
    b.add(Ico(0.38), { p: [0, 4.02, 0.08], s: [0.95, 1.15, 0.9], c: CHITIN });
    b.add(Ico(0.32), { p: [0, 4.25, -0.08], s: [1.15, 0.9, 1.0], c: FUR }); // fuzzy crown
    const eyes = [[0.15, 4.1, 0.38, 0.09], [-0.15, 4.1, 0.38, 0.09], [0.26, 4.0, 0.32, 0.07], [-0.26, 4.0, 0.32, 0.07], [0.09, 3.92, 0.43, 0.06], [-0.09, 3.92, 0.43, 0.06]];
    for (const [x, y, z, r] of eyes) {
      b.add(Ico(r), { p: [x, y, z], s: [1, 1.2, 0.8], c: VOID });
      b.add(Oct(r * 0.35), { p: [x + Math.sign(x) * r * 0.2, y + r * 0.35, z + r * 0.7], c: VIO });
    }
    b.add(Box(0.14, 0.03, 0.05), { p: [0, 3.8, 0.38], c: VOID }); // mouth slit
    // feathery antennae
    b.sym((s) => {
      const pts = [[s * 0.1, 4.25, 0.15], [s * 0.35, 4.65, 0.3], [s * 0.65, 4.95, 0.2], [s * 0.95, 5.0, 0.0]];
      b.chain(pts, [0.03, 0.025, 0.02, 0.01], 3, CHITIN);
      for (let i = 1; i <= 5; i++) {
        const t = i / 6, p = [s * (0.1 + t * 0.85), 4.25 + Math.sin(t * Math.PI * 0.6) * 0.78, 0.15 + Math.sin(t * Math.PI) * 0.15];
        b.spike(p, [p[0] + s * 0.12, p[1] + 0.25, p[2] - 0.05], 0.035, 3, FUR2, [1, 0.3]);
        b.spike(p, [p[0] + s * 0.18, p[1] - 0.08, p[2] - 0.05], 0.035, 3, FUR2, [1, 0.3]);
      }
    });
    // two pairs of thin arms folded in prayer
    b.sym((s) => {
      b.chain([[s * 0.35, 3.3, 0.1], [s * 0.55, 2.85, 0.35], [s * 0.12, 3.05, 0.6]], [0.08, 0.06, 0.05], 4, CHITIN);
      b.spike([s * 0.12, 3.05, 0.6], [s * 0.03, 3.4, 0.68], 0.05, 3, CHIT2);
      b.chain([[s * 0.32, 2.8, 0.05], [s * 0.6, 2.35, 0.25], [s * 0.2, 2.15, 0.5]], [0.07, 0.05, 0.04], 4, CHITIN);
      b.spike([s * 0.2, 2.15, 0.5], [s * 0.05, 2.05, 0.65], 0.04, 3, CHIT2);
    });
    b.add(Oct(0.14), { p: [0, 3.25, 0.72], s: [0.7, 1.4, 0.7], c: PALE }); // light between the praying hands
  });
  // wings: rest pose swept up/back, pivot at the shoulder; outline extends along +X for the left wing
  const fore = [[0, 0.1], [1.2, 1.0], [2.8, 2.0], [4.3, 2.55], [5.1, 2.2], [5.0, 1.3], [4.2, 0.4], [2.6, -0.25], [1.0, -0.35], [0.1, -0.2]];
  const hind = [[0.05, -0.25], [1.3, -0.5], [2.7, -0.95], [3.3, -1.6], [3.0, -2.35], [2.2, -2.5], [1.6, -3.4], [1.2, -3.55], [1.05, -2.6], [0.45, -1.4]];
  for (const [w, s] of [[wingL, 1], [wingR, -1]]) b.into(w, () => {
    b.frame([0, 0, 0], [0.15, -s * 0.28, s * 0.12], () => {
      const sx = (pts) => pts.map(([x, y]) => [x * s, y]);
      const D = 0.05;
      // dark rim slab behind, pale wing in front (slightly smaller)
      b.add(Slab(sx(fore), D), { p: [0, 0, -0.01], s: [1.0, 1.0, 1], c: WDARK });
      b.add(Slab(sx(fore.map(([x, y]) => [x * 0.94 + 0.05, y * 0.9])), D), { p: [0, 0, 0.01], s: [1, 1, 1.4], c: WING });
      b.add(Slab(sx(hind), D), { p: [0, 0, -0.06], c: WDARK });
      b.add(Slab(sx(hind.map(([x, y]) => [x * 0.92 + 0.06, y * 0.92])), D), { p: [0, 0, -0.05], s: [1, 1, 1.4], c: WING });
      // veins + dusty bands (both faces)
      for (const [x0, y0, x1, y1] of [[0.2, 0, 4.4, 2.1], [0.3, -0.05, 4.6, 0.9], [0.2, -0.3, 2.8, -1.8]]) {
        const len = Math.hypot(x1 - x0, y1 - y0), a = Math.atan2(y1 - y0, x1 - x0);
        for (const z of [0.05, -0.1]) b.add(Box(len, 0.05, 0.02), { p: [s * (x0 + x1) / 2, (y0 + y1) / 2, z], r: [0, 0, s > 0 ? a : Math.PI - a], c: WING2 });
      }
      // eye-spots (concentric, glowing violet), on both faces
      const spot = (x, y, r, z) => {
        decal2(b, () => Circ(r, 10), [s * x, y], z + 0.012, VIO2);
        decal2(b, () => Circ(r * 0.62, 8), [s * x, y], z + 0.02, E(0x1a0a24));
        decal2(b, () => Circ(r * 0.25, 6), [s * x, y], z + 0.028, PALE);
        decal2(b, () => Ring(r * 1.0, r * 1.18, 10), [s * x, y], z + 0.016, WDARK);
      };
      spot(3.5, 1.35, 0.62, 0.045);
      spot(2.1, -1.45, 0.45, 0.0);
      // tiny glowing dots along the forewing tip
      for (let i = 0; i < 3; i++) decal2(b, () => Circ(0.09, 5), [s * (4.5 + i * 0.12), 1.95 - i * 0.35], 0.06, VIO);
    });
  });
  return { wingL, wingR, body };
}

const BUILDERS = { bishop, matriarch, penitent, bellwarden, moths };

export function buildBossA(id) {
  const fn = BUILDERS[id];
  if (!fn) throw new Error('unknown boss ' + id);
  const group = new THREE.Group(); group.name = 'boss_' + id;
  const b = new GB();
  b.into(group, () => {});
  const parts = fn(b, group);
  const tris = b.finish();
  group.userData.triangles = tris;
  group.userData.parts = parts;
  return { group, height: BOSS_MESH_A[id].height, radius: BOSS_MESH_A[id].radius, parts };
}

// ---------------------------------------------------------------- THE BELL shrine
// Old bronze, black oak, wet stone: grain and grime laid by the local position (no UVs), blood running down from the lip and the beam.
function bellMaterial() {
  const m = new THREE.MeshStandardMaterial({ name: 'bell', vertexColors: true, roughness: 0.8, metalness: 0 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uGrunge = { value: grungeTexture() };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aMetal; varying float vMetal; varying vec3 vLP; varying vec3 vLN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMetal = aMetal; vLP = position; vLN = normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uGrunge; varying float vMetal; varying vec3 vLP; varying vec3 vLN;')
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec3 bw = pow(abs(normalize(vLN)), vec3(4.0)); bw /= bw.x + bw.y + bw.z;
      vec3 bg = texture2D(uGrunge, vLP.zy * 0.55).rgb * bw.x + texture2D(uGrunge, vLP.zx * 0.55 + 0.3).rgb * bw.y + texture2D(uGrunge, vLP.xy * 0.55 + 0.6).rgb * bw.z;
      vec3 bf = texture2D(uGrunge, vec2(vLP.x + vLP.z, vLP.y * 0.22) * 1.9).rgb;
      float dirt = smoothstep(0.25, 0.8, bg.b), run = smoothstep(0.5, 0.85, texture2D(uGrunge, vec2((vLP.x - vLP.z) * 0.8, vLP.y * 0.07)).b);
      diffuseColor.rgb *= mix(0.45, 1.25, bg.b) * mix(0.75, 1.15, bf.r);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.045, 0.075, 0.062), vMetal * run * 0.55);
      float gore = run * smoothstep(0.35, 0.75, bg.r + bg.b * 0.5) * 0.85;
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.075, 0.004, 0.005), gore);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(mix(0.92, 0.72, dirt), mix(0.5, 0.3, bg.b), vMetal); roughnessFactor = mix(roughnessFactor, 0.28, gore * 0.8);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vMetal * 0.8 * (1.0 - gore);')
      .replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * 0.22;\n#include <opaque_fragment>');
  };
  return m;
}
/** The Bell of a world: one frame, eight castings (bellLooks.js). */
export function buildBell(place = 'monastery') {
  const L = bellLook(place), P = { OAK: 0x3a2a20, OAK2: 0x5a4232, IRON: 0x2e2a32, STONE: 0x4a4650, STONE2: 0x34303a, BRONZE: 0x7a5a30, BRONZE2: 0x4e5a48, ...L.pal };
  const { OAK, OAK2, IRON, STONE, STONE2, BRONZE, BRONZE2 } = P, K = { Box, Sph: (r, w, h) => new THREE.SphereGeometry(r, w, h), Oct, Dod, Ico, Cyl, Cone, Tor, E, P };
  const RUNE = E(L.rune ?? 0xffd060, 1.3), RUNE2 = E(L.rune ?? 0xffb030, 1.0);
  const group = new THREE.Group(); group.name = 'bell_shrine';
  const AX = 5.75; // axle height
  const bell = node(group, [0, AX, 0], 'bell');
  const b = new GB();
  b.into(group, () => {
    // stone base steps
    b.add(Box(4.6, 0.3, 4.6), { p: [0, 0.15, 0], c: STONE2 });
    b.add(Box(3.9, 0.25, 3.9), { p: [0, 0.42, 0], c: STONE });
    // rune ring inlaid in the top step
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; b.add(Box(0.28, 0.02, 0.08), { p: [Math.sin(a) * 1.55, 0.55, Math.cos(a) * 1.55], r: [0, a, 0], c: RUNE2 }); }
    // frame: A-frame oak posts on each side
    b.sym((s) => {
      for (const z of [1, -1]) b.seg([s * 1.75, 0.55, z * 1.55], [s * 1.75, 6.15, z * 0.12], 0.17, 0.14, 4, OAK, null, Math.PI / 4);
      b.seg([s * 1.75, 2.0, -1.2], [s * 1.75, 2.0, 1.2], 0.12, 0.12, 4, OAK2, null, Math.PI / 4); // brace
      b.add(Box(0.5, 0.25, 3.4), { p: [s * 1.75, 0.65, 0], c: OAK }); // sill
      // iron strap + axle bearing
      b.add(Box(0.42, 0.42, 0.42), { p: [s * 1.75, AX, 0], c: IRON });
      b.add(Box(0.46, 0.08, 0.46), { p: [s * 1.75, 2.0, 0], c: IRON });
      for (const z of [1, -1]) b.add(Box(0.44, 0.12, 0.44), { p: [s * 1.75, 0.8, z * 1.45], c: IRON });
      // finials
      b.spike([s * 1.75, 6.2, 0], [s * 1.75, 6.85, 0], 0.12, 4, IRON);
      b.add(Oct(0.12), { p: [s * 1.75, 6.25, 0], c: IRON });
    });
    // top beam + gothic arch with a little iron bell-cross
    b.add(Box(4.0, 0.3, 0.36), { p: [0, 6.25, 0], c: OAK });
    b.add(Box(4.1, 0.08, 0.4), { p: [0, 6.08, 0], c: IRON });
    b.sym((s) => b.seg([s * 1.6, 6.35, 0], [0, 7.0, 0], 0.11, 0.09, 4, OAK2, null, Math.PI / 4));
    b.seg([0, 6.4, 0], [0, 7.45, 0], 0.06, 0.05, 4, IRON);
    b.add(Box(0.5, 0.06, 0.06), { p: [0, 7.2, 0], c: IRON });
    b.add(Oct(0.1), { p: [0, 7.5, 0], s: [1, 1.6, 1], c: RUNE });
    // wrought-iron scrolls under the beam
    b.sym((s) => b.add(Tor(0.32, 0.03, 3, 8, Math.PI * 1.5), { p: [s * 1.25, 5.85, 0], r: [0, 0, s > 0 ? Math.PI : -Math.PI / 2], c: IRON }));
    // light column (additive)
    b.add(new THREE.CylinderGeometry(1.3, 0.75, 40, 10, 8, true), { p: [0, 7.0 + 20, 0], c: BEAM(0xffffff) });
    L.frame?.(b, K);
  });
  b.into(bell, () => {
    b.add(Cyl(0.08, 0.08, 3.5, 6), { r: [0, 0, Math.PI / 2], c: IRON }); // axle
    b.add(Box(1.2, 0.36, 0.5), { p: [0, -0.15, 0], c: OAK }); // headstock
    b.add(Tor(0.22, 0.07, 4, 8), { p: [0, -0.35, 0], c: BRONZE }); // crown loop
    const prof = [[0.001, -0.45], [0.55, -0.48], [0.8, -0.62], [0.9, -0.95], [0.95, -1.5], [1.05, -2.05], [1.25, -2.55], [1.48, -2.88], [1.52, -3.0], [1.38, -3.0], [1.15, -2.7], [0.92, -2.2], [0.8, -1.4], [0.72, -0.75], [0.001, -0.62]];
    b.add(Lathe(prof, 40), { c: BRONZE });
    for (const [y, r, w] of [[-0.98, 0.91, 0.035], [-1.08, 0.92, 0.02], [-1.92, 1.02, 0.025], [-2.68, 1.34, 0.03]]) b.add(Tor(r, w, 6, 40), { p: [0, y, 0], r: [Math.PI / 2, 0, 0], c: BRONZE });   // cast ribs
    if (L.nailed) for (let i = 0; i < 6; i++) {   // the nailed: six cast figures round the waist
      const a = (i / 6) * Math.PI * 2;
      b.frame([Math.sin(a) * 0.96, -1.5, Math.cos(a) * 0.96], [0, a, 0], () => {
        b.add(Box(0.07, 0.62, 0.07), { c: BRONZE2 }); b.add(Box(0.4, 0.07, 0.07), { p: [0, 0.14, 0], c: BRONZE2 });
        b.seg([0, 0.14, 0.05], [0, -0.26, 0.05], 0.05, 0.03, 6, BRONZE); b.sym((k) => b.seg([0, 0.1, 0.05], [k * 0.19, 0.17, 0.05], 0.022, 0.018, 5, BRONZE)); b.add(Oct(0.05), { p: [0.02, 0.2, 0.07], c: BRONZE });
      });
    }
    b.add(Tor(1.07, 0.05, 6, 40), { p: [0, -2.12, 0], r: [Math.PI / 2, 0, 0], c: BRONZE2 });
    b.add(Tor(1.47, 0.06, 6, 40), { p: [0, -2.86, 0], r: [Math.PI / 2, 0, 0], c: BRONZE2 });
    // glowing gold runes around the lip
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2, r = 1.34, y = -2.55 + 0.0;
      b.frame([Math.sin(a) * r, y, Math.cos(a) * r], [0, a, 0], () => b.frame([0, 0, 0], [-0.62, 0, 0], () => {
        b.add(Box(0.05, 0.32, 0.04), { c: RUNE });
        b.add(Box(0.18, 0.04, 0.04), { p: [0, (i % 3 - 1) * 0.1, 0], r: [0, 0, (i % 2 ? 0.5 : -0.5)], c: RUNE });
      }));
    }
    b.add(Tor(1.5, 0.035, 4, 40), { p: [0, -2.97, 0], r: [Math.PI / 2, 0, 0], c: RUNE2 });
    // clapper
    b.seg([0, -0.6, 0], [0, -2.5, 0], 0.05, 0.05, 4, IRON);
    b.add(Dod(0.22), { p: [0, -2.6, 0], s: [1, 1.3, 1], c: IRON });
    L.bell?.(b, K);
  });
  b.finish(); bell.scale.setScalar(L.size ?? 1);
  const mat = bellMaterial(), metals = [BRONZE, BRONZE2, IRON].map((h) => new THREE.Color(h));
  group.traverse((o) => {
    if (!o.isMesh || o.material !== bossMaterialsA().body) return;
    const c = o.geometry.attributes.color, a = new Float32Array(c.count);
    for (let i = 0; i < c.count; i++) a[i] = metals.some((k) => Math.abs(k.r - c.getX(i)) + Math.abs(k.g - c.getY(i)) + Math.abs(k.b - c.getZ(i)) < 1e-3) ? 1 : 0;
    o.geometry.setAttribute('aMetal', new THREE.BufferAttribute(a, 1)); o.material = mat;
  });
  // fade the column: bright gold at the base → transparent at the top (vertex colours, additive)
  group.traverse((o) => {
    if (o.isMesh && o.name === 'beam') {
      const pos = o.geometry.attributes.position, col = o.geometry.attributes.color, c = new THREE.Color(L.light);
      for (let i = 0; i < pos.count; i++) { const y = pos.getY(i), k = Math.max(0, 1 - (y - 7) / 40) ** 2 * 0.24 * (y < 7.5 ? 0.35 : 1); col.setXYZ(i, c.r * k, c.g * k, c.b * k); }
      col.needsUpdate = true;
    }
  });
  return { group, bell, height: 6.9, radius: 2.3 };
}

// ---------------------------------------------------------------- projectiles
// thrown glaive: ~2.2 m long along local X, blades in the XZ plane, spins around local Y
export function buildGlaive() {
  const group = new THREE.Group(); group.name = 'glaive_proj';
  const b = new GB();
  b.into(group, () => b.frame([0, 0, 0], [Math.PI / 2, 0, -Math.PI / 2], () => glaiveGeo(b, 1.83, E(0xffd870, 1.4))));
  group.userData.triangles = b.finish();
  return group;
}

// homing moth: ~0.6 m wingspan, bright violet-white so it reads as a shootable target. userData.wings = [l, r] flap around local Z.
export function buildMoth() {
  const group = new THREE.Group(); group.name = 'moth_proj';
  const wl = node(group, [0.04, 0, 0], 'wingL'), wr = node(group, [-0.04, 0, 0], 'wingR');
  const b = new GB();
  const CORE = E(0xfff4ff, 1.3), WING = E(0xc77bff, 1.25), WING2 = E(0x7a3dff, 1.1);
  b.into(group, () => {
    b.add(Oct(0.06), { p: [0, 0, 0], s: [0.9, 0.9, 2.4], c: CORE });
    b.add(Ico(0.05), { p: [0, 0.01, 0.13], c: E(0x2a1038) });
    b.sym((s) => b.spike([s * 0.02, 0.02, 0.16], [s * 0.09, 0.08, 0.26], 0.012, 3, CORE));
  });
  for (const [w, s] of [[wl, 1], [wr, -1]]) b.into(w, () => {
    b.add(Slab([[0, 0.06], [0.14 * s, 0.14], [0.28 * s, 0.1], [0.26 * s, -0.02], [0.1 * s, -0.06], [0, -0.03]].map(([x, y]) => [x, y]), 0.012), { r: [Math.PI / 2, 0, 0], c: WING });
    b.add(Slab([[0, -0.03], [0.14 * s, -0.08], [0.18 * s, -0.17], [0.08 * s, -0.2], [0.01 * s, -0.1]], 0.012), { r: [Math.PI / 2, 0, 0], p: [0, -0.002, 0], c: WING2 });
  });
  group.userData.wings = [wl, wr];
  group.userData.triangles = b.finish();
  return group;
}
