// Procedural low-poly boss meshes, set B: Choir, Ossuary Wyrm, Lady Verdigris, The Unlit King, Herald of the Last Bell.
// House style (see meshes.js): faceted flatShading, vertex-coloured matte parts + emissive accent parts.
// Model space: origin at the feet, facing +Z, +Y up, metres. Every boss is a plain THREE.Group; animatable
// pieces are child Groups listed in `parts` with their pivot at the joint they rotate about.
// Materials are shared module-wide (one boss alive at a time):
//   body  — MeshStandard vertexColors + cool violet fresnel rim (same trick as mobRender) so silhouettes read on dark stone
//   dark  — near-black metal with a thin cold-blue rim (Unlit King)
//   glow  — MeshBasic vertexColors, toneMapped:false (emissive accents; colour >1 pushes toward white-hot)
//   add   — additive, double-sided, no depth write (auras, beams, flames)
//   glass — transparent vertex-coloured glass with rim (Verdigris tanks / flasks)
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const BOSS_MESH_B = {
  choir:     { height: 7.0, radius: 1.4 },   // radius = per-head hit radius (3 heads, see parts.heads)
  wyrm:      { height: 3.0, radius: 1.6 },   // head only; body = buildWyrmSegment() × N (segment radius ≈ 1.1)
  verdigris: { height: 5.0, radius: 1.5 },
  unlit:     { height: 6.5, radius: 1.3 },
  herald:    { height: 7.5, radius: 1.5 },
};

// ---------------------------------------------------------------- materials
function rimMat(params, rgb, power, strength, key, grime = 0) {
  const m = new THREE.MeshStandardMaterial(params);
  m.onBeforeCompile = (sh) => {
    if (grime) {   // aged bone: world-space value noise darkens pits and seams, so flat facets stop reading as plastic
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vWP;
float gh(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float gn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(mix(gh(i), gh(i+vec3(1,0,0)), f.x), mix(gh(i+vec3(0,1,0)), gh(i+vec3(1,1,0)), f.x), f.y),
             mix(mix(gh(i+vec3(0,0,1)), gh(i+vec3(1,0,1)), f.x), mix(gh(i+vec3(0,1,1)), gh(i+vec3(1,1,1)), f.x), f.y), f.z); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
  float gq = gn(vWP * 1.7) * 0.6 + gn(vWP * 5.3) * 0.3 + gn(vWP * 13.0) * 0.1;
  diffuseColor.rgb *= mix(1.0, 0.45 + 0.7 * gq, ${grime.toFixed(2)});
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.75, 0.55, 0.45), smoothstep(0.62, 0.8, gn(vWP * 2.9 + 7.0)) * ${grime.toFixed(2)});`);
    }
    sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>',
      `float rim = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), ${power.toFixed(2)});\n` +
      ` outgoingLight += vec3(${rgb.map((v) => v.toFixed(3)).join(',')}) * rim * ${strength.toFixed(2)} + diffuseColor.rgb * 0.08;\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => key; // closures share toString → distinct cache keys required
  return m;
}
let MATS = null;
export function bossMaterialsB() {
  if (MATS) return MATS;
  MATS = {
    body: rimMat({ vertexColors: true, flatShading: true, roughness: 0.85, metalness: 0.05 }, [0.8, 0.42, 0.22], 2.6, 0.6, 'bossB-body2', 1),
    dark: rimMat({ vertexColors: true, flatShading: true, roughness: 0.45, metalness: 0.6 }, [0.38, 0.6, 1.0], 6.0, 1.0, 'bossB-dark'),
    glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
    add: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }),
    glass: rimMat({ vertexColors: true, flatShading: true, roughness: 0.1, metalness: 0.0, transparent: true, opacity: 0.38, depthWrite: false }, [0.7, 1.0, 0.85], 1.6, 1.2, 'bossB-glass'),
  };
  for (const [k, m] of Object.entries(MATS)) m.name = 'bossB-' + k;
  return MATS;
}

// ---------------------------------------------------------------- builder
const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();
const _Y = new THREE.Vector3(0, 1, 0);
const norm = (c) => (c != null && typeof c === 'object' ? c : { c });

class Kit {
  constructor(def = 'body') { this.def = def; this.bins = {}; this.stack = [new THREE.Matrix4()]; }
  get top() { return this.stack[this.stack.length - 1]; }
  frame(p, r, fn, s = 1) {
    _e.set(r[0], r[1], r[2]); _q.setFromEuler(_e);
    const m = new THREE.Matrix4().compose(_v.fromArray(p), _q, _s.setScalar(s));
    this.stack.push(this.top.clone().multiply(m)); fn(); this.stack.pop();
  }
  _push(geo, local, o) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (g !== geo) geo.dispose();
    g.deleteAttribute('uv'); g.deleteAttribute('normal');
    g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(this.top, local));
    const key = o.m || this.def;
    _c.setHex(o.c ?? 0xffffff); const k = o.k ?? 1;
    const n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = _c.r * k; a[i * 3 + 1] = _c.g * k; a[i * 3 + 2] = _c.b * k; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    (this.bins[key] ||= []).push(g);
  }
  // o: { p, r, s, c (hex), m (material key), k (colour multiplier) }
  add(geo, o = {}) {
    _e.set(...(o.r || [0, 0, 0])); _q.setFromEuler(_e);
    const s = o.s == null ? [1, 1, 1] : typeof o.s === 'number' ? [o.s, o.s, o.s] : o.s;
    this._push(geo, new THREE.Matrix4().compose(_v.fromArray(o.p || [0, 0, 0]), _q, _s.fromArray(s)), o);
  }
  // tapered prism a -> b; c = hex or {c,m,k}; o = { sq:[x,z] cross-section scale, tw: roll }
  seg(a, b, ra, rb, sides, c, o = {}) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), len = d.length();
    const g = new THREE.CylinderGeometry(rb, ra, len, sides, 1);
    if (o.tw) g.rotateY(o.tw);
    if (o.sq) g.scale(o.sq[0], 1, o.sq[1]);
    const q = new THREE.Quaternion().setFromUnitVectors(_Y, d.normalize());
    this._push(g, new THREE.Matrix4().compose(A.add(B).multiplyScalar(0.5), q, _s.set(1, 1, 1)), norm(c));
  }
  spike(a, b, r, sides, c, o) { this.seg(a, b, r, 0.0001, sides, c, o); }
  chain(pts, radii, sides, c, o) { for (let i = 0; i < pts.length - 1; i++) this.seg(pts[i], pts[i + 1], radii[i], Math.max(radii[i + 1], 0.0001), sides, c, o); }
  sym(fn) { fn(1); fn(-1); }
  // merge bins into meshes under a new Group
  group(name) {
    const M = bossMaterialsB(), g = new THREE.Group(); g.name = name;
    for (const key of ['body', 'dark', 'glow', 'glass', 'add']) {
      const list = this.bins[key]; if (!list) continue;
      const geo = mergeGeometries(list, false); list.forEach((x) => x.dispose());
      geo.computeVertexNormals(); geo.computeBoundingSphere();
      const mesh = new THREE.Mesh(geo, M[key]); mesh.name = `${name}-${key}`;
      if (key === 'glass') mesh.renderOrder = 1; else if (key === 'add') mesh.renderOrder = 2;
      g.add(mesh);
    }
    this.bins = {};
    return g;
  }
}
const part = (name, fn, p = [0, 0, 0], r = [0, 0, 0], def = 'body') => {
  const k = new Kit(def); fn(k); const g = k.group(name);
  g.position.fromArray(p); g.rotation.set(r[0], r[1], r[2]); return g;
};

const Box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const Oct = (r) => new THREE.OctahedronGeometry(r, 0);
const Dod = (r) => new THREE.DodecahedronGeometry(r, 0);
const Ico = (r, d = 0) => new THREE.IcosahedronGeometry(r, d);
const Cyl = (rt, rb, h, n, open = false) => new THREE.CylinderGeometry(rt, rb, h, n, 1, open);
const Cone = (r, h, n, open = false) => new THREE.ConeGeometry(r, h, n, 1, open);
const Tor = (R, t, rs, ts, arc = Math.PI * 2) => new THREE.TorusGeometry(R, t, rs, ts, arc);
const Disc = (r, n) => new THREE.CircleGeometry(r, n);
const G = (c, k = 1) => ({ c, m: 'glow', k });
const A = (c, k = 0.4) => ({ c, m: 'add', k });
const GL = (c) => ({ c, m: 'glass' });
const PI = Math.PI;

// ================================================================ 6. THE CHOIR
// three floating cracked saint heads, open singing mouths glowing white-gold, broken halos
const CH = { MARBLE: 0xd6cec2, MARBLE2: 0x9b93a0, VEIL: 0x2e2838, DARK: 0x0a080e, GOLD: 0xffcf6e, HOT: 0xfff4d6 };
const CRACKS = [
  [[[-0.12, 0.95], [-0.05, 0.72], [-0.18, 0.55], [-0.1, 0.4]], [[0.34, -0.1], [0.45, -0.35], [0.38, -0.6]]],
  [[[0.2, 0.92], [0.1, 0.7], [0.24, 0.52]], [[-0.4, 0.05], [-0.46, -0.25], [-0.36, -0.42], [-0.44, -0.7]]],
  [[[0.0, 0.98], [0.08, 0.78], [-0.06, 0.6], [0.04, 0.42]], [[0.42, 0.1], [0.36, -0.2]], [[-0.36, -0.5], [-0.28, -0.75]]],
];
function choirHead(k, i, mouth) {
  const { MARBLE, MARBLE2, VEIL, DARK, GOLD, HOT } = CH;
  const surf = (x, y) => 0.25 + 0.66 * Math.sqrt(Math.max(0.02, 1 - (x / 0.72) ** 2 - ((y - 0.05) / 1.08) ** 2)) + 0.01;
  // skull mass + face
  k.add(Dod(1), { p: [0, 0.3, -0.15], s: [0.82, 1.1, 0.9], c: MARBLE2 });
  k.add(Ico(0.9), { p: [0, 0.05, 0.25], s: [0.8, 1.2, 0.74], c: MARBLE });
  // stone veil framing the face (pointed hood)
  k.add(Cone(1.2, 3.0, 6), { p: [0, 0.4, -0.42], r: [-0.12, PI / 6, 0], s: [1, 1, 0.8], c: VEIL });
  k.sym((s) => k.spike([s * 0.72, 0.45, -0.35], [s * 0.98, -1.7, -0.6], 0.42, 4, VEIL, { sq: [0.35, 1] })); // veil drapes
  // brow, closed serene eyes
  k.add(Box(1.15, 0.16, 0.34), { p: [0, 0.44, 0.76], r: [-0.18, 0, 0], c: MARBLE });
  k.sym((s) => {
    k.add(Box(0.36, 0.15, 0.1), { p: [s * 0.27, 0.27, 0.84], r: [0, s * 0.28, -s * 0.12], c: DARK });
    k.add(Box(0.3, 0.035, 0.06), { p: [s * 0.27, 0.255, 0.885], r: [0, s * 0.28, -s * 0.16], ...G(GOLD, 1.2) });
    k.add(Oct(0.22), { p: [s * 0.42, -0.08, 0.66], s: [1.2, 0.7, 0.8], c: MARBLE }); // cheekbones
  });
  k.add(Cone(0.13, 0.62, 3), { p: [0, 0.07, 0.95], r: [-0.22, PI, 0], s: [1, 1, 0.9], c: MARBLE }); // nose
  // open singing mouth: dark O, white-hot core, stone lips, soft song beam
  k.frame([0, -0.5, 0.86], [0, 0, 0], () => {
    k.add(Cyl(0.24, 0.24, 0.22, 8), { r: [PI / 2, 0, 0], s: [1, 1, 1.45], c: DARK });
    k.add(Cyl(0.17, 0.17, 0.06, 8), { p: [0, 0, 0.09], r: [PI / 2, 0, 0], s: [1, 1, 1.45], ...G(HOT, 1.5) });
    k.add(Tor(0.25, 0.06, 3, 8), { p: [0, 0, 0.09], s: [1, 1.45, 1], c: MARBLE });
  });
  mouth.position.set(0, -0.5, 1.0);
  k.add(Oct(0.3), { p: [0, -1.0, 0.6], s: [1.2, 0.8, 0.9], c: MARBLE }); // chin
  // glowing cracks
  for (const line of CRACKS[i]) k.chain(line.map(([x, y]) => [x, y, surf(x, y)]), line.map(() => 0.026), 3, G(GOLD, 1.1));
  // broken neck + floating rubble
  k.add(Cyl(0.46, 0.34, 0.5, 6), { p: [0, -1.22, 0.05], c: MARBLE2 });
  for (let j = 0; j < 5; j++) {
    const a = j * 1.26 + i, r = 0.26;
    k.spike([Math.sin(a) * r, -1.42, 0.05 + Math.cos(a) * r], [Math.sin(a) * r * 0.6, -1.75 - (j % 2) * 0.3, 0.05 + Math.cos(a) * r * 0.6], 0.15, 3, MARBLE2);
  }
  k.add(Dod(0.16), { p: [0.12, -2.2, 0.1], r: [i, i * 2, 0], c: MARBLE2 });
  k.add(Dod(0.1), { p: [-0.18, -2.55, 0.0], r: [i * 3, 0, i], c: MARBLE2 });
  // broken halo behind the head
  const gap = [0.35, 2.6, 4.4][i];
  k.frame([0, 0.4, -1.15], [0, 0, 0], () => {
    k.add(Tor(1.32, 0.075, 3, 22, PI * 1.62), { r: [0, 0, gap + PI * 0.19], ...G(GOLD, 1.15) });
    k.add(Tor(0.98, 0.035, 3, 16, PI * 1.4), { r: [0, 0, gap + PI * 0.45], ...G(GOLD, 0.9) });
    // drifting fragments at the break
    k.add(Tor(1.4, 0.075, 3, 3, 0.2 * PI), { r: [0, 0.2, gap - 0.12], ...G(GOLD, 1.15) });
    k.add(Tor(1.52, 0.06, 3, 2, 0.1 * PI), { r: [0.25, -0.2, gap + 0.22], ...G(GOLD, 1.0) });
    for (let j = 0; j < 14; j++) {
      const a = gap + PI * 0.2 + (j / 14) * PI * 1.6, l = j % 2 ? 0.28 : 0.55;
      k.spike([Math.cos(a) * 1.36, Math.sin(a) * 1.36, 0], [Math.cos(a) * (1.36 + l), Math.sin(a) * (1.36 + l), 0], 0.05, 3, G(GOLD, 1.0));
    }
  });
}
function buildChoir() {
  const group = new THREE.Group(), heads = [], mouths = [];
  const POS = [[0, 5.3, -1.9], [-2.2, 3.6, 0.9], [2.2, 3.6, 0.9]];
  for (let i = 0; i < 3; i++) {
    const mouth = new THREE.Object3D(); mouth.name = 'mouth';
    const h = part(`choir-head${i}`, (k) => choirHead(k, i, mouth), POS[i], [0, -POS[i][0] * 0.08, [0, 0.1, -0.1][i]]);
    h.add(mouth); group.add(h); heads.push(h); mouths.push(mouth);
  }
  return { group, height: BOSS_MESH_B.choir.height, radius: BOSS_MESH_B.choir.radius, parts: { heads, mouths } };
}

// ================================================================ 7. OSSUARY WYRM
const WY = { BONE: 0xa89878, BONE2: 0x7a6a54, BONE3: 0x463c30, DARK: 0x0e0a0a, EYE: 0xff3a1e };   // aged ossuary bone, ember eyes
function buildWyrm() {
  const { BONE, BONE2, BONE3, DARK, EYE } = WY, OY = -0.75;
  const group = new THREE.Group();
  const head = part('wyrm-head', (k) => k.frame([0, OY, 0], [0, 0, 0], () => {
    k.add(Dod(1), { p: [0, 2.0, -0.4], s: [1.3, 1.0, 1.3], c: BONE }); // cranium
    k.seg([0, 1.88, 0.3], [0, 1.6, 2.6], 0.88, 0.44, 6, BONE, { sq: [1.32, 0.68], tw: PI / 6 }); // snout
    k.add(Oct(0.42), { p: [0, 1.55, 2.68], s: [1.15, 0.65, 0.9], c: BONE2 });
    k.sym((s) => {
      k.add(Box(0.12, 0.08, 0.3), { p: [s * 0.17, 1.8, 2.45], r: [0.3, s * 0.2, 0], c: DARK }); // nostrils
      // brow ridge + glowing socket
      k.add(Box(0.75, 0.26, 0.95), { p: [s * 0.68, 2.55, 0.55], r: [0.28, s * 0.3, s * 0.28], c: BONE2 });
      k.add(Ico(0.38), { p: [s * 0.7, 2.18, 0.82], s: [1.15, 0.78, 0.6], c: DARK });
      k.add(Oct(0.2), { p: [s * 0.74, 2.18, 0.98], r: [0, s * 0.35, -s * 0.25], s: [1.6, 0.75, 0.6], ...G(EYE, 1.5) });
      k.add(Oct(0.42), { p: [s * 0.76, 2.18, 1.0], r: [0, s * 0.35, -s * 0.25], s: [1.6, 0.6, 0.25], ...A(EYE, 0.45) });
      // cheek flares, horns
      k.spike([s * 1.05, 1.75, 0.35], [s * 1.95, 1.5, -0.55], 0.26, 4, BONE2);
      k.chain([[s * 0.68, 2.65, -0.5], [s * 1.2, 3.15, -1.25], [s * 1.5, 3.08, -2.0], [s * 1.38, 2.62, -2.55]], [0.34, 0.25, 0.15, 0], 5, BONE);
      k.chain([[s * 1.0, 2.05, -0.95], [s * 1.55, 1.85, -1.55], [s * 1.75, 1.45, -1.95]], [0.2, 0.12, 0], 4, BONE2);
      // upper teeth along the snout + fangs
      for (let j = 0; j < 6; j++) {
        const t = j / 5, z = 0.75 + t * 1.65, x = s * (0.98 - t * 0.45);
        k.spike([x, 1.32, z], [x * 0.97, 0.98 - (j % 2) * 0.08, z + 0.06], 0.075, 3, BONE);
      }
      k.spike([s * 0.42, 1.3, 2.55], [s * 0.46, 0.55, 2.7], 0.12, 4, BONE);
    });
    // spine ridge
    for (let j = 0; j < 6; j++) {
      const z = 0.55 - j * 0.48, y = 2.95 - (j / 5) ** 2 * 0.5 + (j === 0 ? -0.25 : 0), L = 0.75 - j * 0.07;
      k.spike([0, y - 0.1, z], [0, y + L, z - 0.45], 0.2, 3, j % 2 ? BONE2 : BONE, { sq: [0.4, 1] });
    }
    // palate + throat glow (seen when the jaw opens), neck socket + first vertebra
    k.add(Box(1.35, 0.08, 2.2), { p: [0, 1.28, 1.15], c: DARK });
    k.add(Box(1.0, 0.3, 1.5), { p: [0, 1.15, 0.45], ...G(EYE, 0.9) });
    k.add(Cyl(0.62, 0.62, 0.3, 8), { p: [0, 1.65, -1.55], r: [PI / 2, 0, 0], c: BONE3 });
    k.seg([0, 1.65, -1.5], [0, 1.65, -2.3], 0.5, 0.48, 8, BONE2);
  }));
  const jaw = part('wyrm-jaw', (k) => {
    k.sym((s) => {
      k.seg([s * 0.95, 0, -0.1], [s * 0.42, -0.2, 3.1], 0.24, 0.15, 5, BONE2);
      k.spike([s * 0.95, -0.05, -0.05], [s * 1.25, -0.45, -0.55], 0.2, 4, BONE3); // angle barb
      for (let j = 0; j < 5; j++) {
        const t = j / 4, z = 0.7 + t * 1.9, x = s * (0.88 - t * 0.42);
        k.spike([x, 0.05, z], [x * 0.96, 0.36 + (j % 2) * 0.08, z - 0.04], 0.07, 3, BONE);
      }
      k.spike([s * 0.38, 0.0, 2.9], [s * 0.36, 0.62, 2.82], 0.11, 4, BONE);
    });
    k.add(Oct(0.38), { p: [0, -0.22, 3.15], s: [1.3, 0.6, 0.8], c: BONE2 });
    k.add(Box(1.2, 0.12, 2.8), { p: [0, -0.22, 1.5], c: BONE3 });
    k.add(Box(0.5, 0.06, 2.0), { p: [0, -0.14, 1.3], ...G(EYE, 0.55) }); // tongue glow
    for (let j = 0; j < 3; j++) k.spike([0, -0.25, 0.8 + j * 0.8], [0, -0.6, 0.6 + j * 0.8], 0.12, 3, BONE3, { sq: [0.4, 1] });
  }, [0, 1.2 + OY, -0.5]);
  head.add(jaw); group.add(head);
  return { group, height: BOSS_MESH_B.wyrm.height, radius: BOSS_MESH_B.wyrm.radius, parts: { head, jaw } };
}

export function buildWyrmSegment() {
  const { BONE, BONE2, BONE3, EYE } = WY;
  return part('wyrm-segment', (k) => {
    k.add(Cyl(0.5, 0.5, 1.0, 8), { r: [PI / 2, 0, 0], c: BONE2 });
    k.sym((s) => k.add(Cyl(0.62, 0.62, 0.14, 8), { p: [0, 0, s * 0.5], r: [PI / 2, 0, 0], c: BONE }));
    k.add(Box(0.55, 0.45, 0.8), { p: [0, 0.55, -0.05], c: BONE });
    k.spike([0, 0.7, 0.1], [0, 1.45, -0.55], 0.24, 3, BONE, { sq: [0.4, 1.2] });
    k.sym((s) => {
      k.spike([s * 0.45, 0.15, 0], [s * 1.0, 0.35, -0.2], 0.14, 4, BONE);
      for (const z of [0.25, -0.25]) k.chain([[s * 0.48, 0.1, z], [s * 1.05, -0.12, z - 0.05], [s * 1.12, -0.72, z - 0.12], [s * 0.72, -1.12, z - 0.2]], [0.1, 0.085, 0.065, 0.02], 4, BONE3);
    });
    k.add(Oct(0.24), { p: [0, -0.62, 0], s: [1, 1.3, 1], ...G(EYE, 1.0) });
  });
}

// ================================================================ 8. LADY VERDIGRIS
const VG = { VERD: 0x62b39a, VERD2: 0x2c6a5e, COPPER: 0xc97a3e, LEATH: 0x2a2028, DARK: 0x0b090d, MASK: 0xe8e0cf, GREEN: 0x8aff5c, GLASS: 0xd8fff0 };
export function buildFlask() {
  const { COPPER, LEATH, GREEN, GLASS } = VG;
  return part('flask', (k) => {
    k.add(Ico(0.17, 1), { p: [0, -0.05, 0], ...GL(GLASS) });
    k.add(Ico(0.13, 0), { p: [0, -0.07, 0], ...G(GREEN, 1.25) });
    k.add(Cyl(0.05, 0.065, 0.16, 6), { p: [0, 0.16, 0], ...GL(GLASS) });
    k.add(Cyl(0.075, 0.075, 0.04, 6), { p: [0, 0.1, 0], c: COPPER });
    k.add(Cyl(0.055, 0.045, 0.08, 6), { p: [0, 0.27, 0], c: LEATH });
    k.add(Ico(0.3, 1), A(GREEN, 0.06));
  });
}
function buildVerdigris() {
  const { VERD, VERD2, COPPER, LEATH, DARK, MASK, GREEN, GLASS } = VG;
  const group = new THREE.Group();
  const tanks = part('verdigris-tanks', (k) => {
    k.add(Box(1.3, 0.3, 0.25), { p: [0, -0.9, 0.25], c: COPPER }); // back bracket
    k.add(Box(1.1, 0.22, 0.2), { p: [0, 0.55, 0.22], c: COPPER });
    for (const [x, y, z, r, h, rz] of [[0, 0.25, -0.05, 0.32, 2.3, 0], [0.74, 0.05, 0.05, 0.25, 1.8, -0.2], [-0.74, 0.05, 0.05, 0.25, 1.8, 0.2]]) {
      k.frame([x, y, z], [0, 0, rz], () => {
        k.add(Cyl(r, r, h, 8), GL(GLASS));
        k.add(Cyl(r * 0.78, r * 0.78, h * 0.72, 8), { p: [0, -h * 0.12, 0], ...G(GREEN, 1.05) });
        k.add(Oct(r * 0.28), { p: [r * 0.2, h * 0.3, r * 0.4], ...G(GREEN, 1.3) });
        k.add(Oct(r * 0.18), { p: [-r * 0.3, h * 0.38, r * 0.3], ...G(GREEN, 1.3) });
        for (const sy of [1, -1]) {
          k.add(Cyl(r * 1.18, r * 1.18, 0.14, 8), { p: [0, sy * (h / 2 + 0.05), 0], c: COPPER });
        }
        k.spike([0, h / 2 + 0.1, 0], [0, h / 2 + 0.38, 0], r * 0.5, 6, COPPER);
        for (let j = 0; j < 3; j++) { const a = j * 2.09 + 0.5; k.add(Box(0.04, h, 0.04), { p: [Math.sin(a) * r * 1.08, 0, Math.cos(a) * r * 1.08], c: COPPER }); }
      });
    }
    // pipes to the mask
    k.chain([[0, 1.55, -0.05], [0, 1.6, 0.35], [0, 0.6, 0.6]], [0.06, 0.06, 0.06], 5, COPPER);
    k.sym((s) => k.chain([[s * 0.72, 1.1, 0.05], [s * 0.55, 1.2, 0.35], [s * 0.22, 0.45, 0.6]], [0.05, 0.05, 0.05], 5, COPPER));
  }, [0, 3.9, -0.85]);
  const body = part('verdigris-body', (k) => {
    // armoured bell dress
    k.add(Cyl(0.56, 1.7, 2.5, 8), { p: [0, 1.25, 0], r: [0, PI / 8, 0], c: VERD2 });
    for (let j = 0; j < 8; j++) {
      const a = (j / 8) * PI * 2;
      k.frame([0, 0, 0], [0, a, 0], () => {
        k.add(Box(0.52, 2.2, 0.07), { p: [0, 1.25, 1.18], r: [-0.43, 0, 0], c: VERD });
        k.add(Box(0.56, 0.1, 0.1), { p: [0, 0.32, 1.56], r: [-0.43, 0, 0], c: COPPER });
        k.spike([0.22, 0.12, 1.6], [0.32, 0.0, 1.95], 0.14, 3, LEATH, { sq: [1, 0.35] }); // ragged hem
        k.spike([-0.22, 0.12, 1.6], [-0.3, 0.0, 1.85], 0.12, 3, LEATH, { sq: [1, 0.35] });
      });
    }
    k.sym((s) => k.add(Box(0.04, 1.7, 0.05), { p: [s * 0.36, 1.05, 1.3], r: [-0.43, s * 0.2, 0], ...G(GREEN, 0.9) })); // toxic seams
    k.add(Box(0.05, 1.9, 0.05), { p: [0, 1.15, 1.26], r: [-0.43, 0, 0], ...G(GREEN, 0.9) });
    // belt with vials
    k.add(Cyl(0.55, 0.6, 0.3, 8), { p: [0, 2.5, 0], c: COPPER });
    for (let j = -2; j <= 2; j++) k.add(Cyl(0.06, 0.06, 0.24, 5), { p: [Math.sin(j * 0.4) * 0.62, 2.45, Math.cos(j * 0.4) * 0.62], ...G(GREEN, 1.1) });
    // corset + breastplate
    k.add(Cyl(0.8, 0.5, 1.15, 6), { p: [0, 3.15, 0], s: [1, 1, 0.75], c: VERD });
    k.add(Oct(0.55), { p: [0, 3.2, 0.3], s: [1.05, 1.15, 0.45], c: VERD });
    k.add(Box(0.06, 0.9, 0.06), { p: [0, 3.15, 0.55], c: COPPER });
    k.sym((s) => {
      k.add(Box(0.42, 0.06, 0.06), { p: [s * 0.2, 3.35, 0.5], r: [0, 0, s * 0.35], c: COPPER });
      // pauldrons
      k.add(Dod(0.45), { p: [s * 0.86, 3.68, 0], s: [1.15, 0.75, 1.05], c: VERD });
      k.add(Box(0.8, 0.1, 0.8), { p: [s * 0.9, 3.45, 0], r: [0, 0, -s * 0.4], c: COPPER });
      k.spike([s * 0.9, 3.9, 0], [s * 1.1, 4.4, -0.05], 0.1, 4, COPPER);
      k.spike([s * 1.15, 3.78, 0.15], [s * 1.5, 4.0, 0.15], 0.08, 4, COPPER);
    });
    // flared standing collar
    k.add(Cyl(1.0, 0.42, 1.05, 8), { p: [0, 4.15, -0.38], r: [-0.32, 0, 0], s: [1, 1, 0.42], c: VERD2 });
    for (let j = 0; j < 5; j++) { const a = (j - 2) * 0.55; k.spike([Math.sin(a) * 0.9, 4.55, -0.55], [Math.sin(a) * 1.35, 5.0 + (j === 2 ? 0.1 : 0), -0.75], 0.07, 3, COPPER); }
    // hood + white plague mask + beak + goggles
    k.add(Dod(0.42), { p: [0, 4.3, 0.0], s: [0.95, 1.15, 1.05], c: LEATH });
    k.add(Oct(0.34), { p: [0, 4.25, 0.26], s: [0.9, 1.05, 0.8], c: MASK });
    k.seg([0, 4.13, 0.45], [0, 3.72, 1.5], 0.2, 0.02, 4, MASK, { sq: [0.8, 1.1] });
    k.add(Tor(0.17, 0.035, 3, 8), { p: [0, 4.1, 0.55], r: [-0.4, 0, 0], c: COPPER });
    k.sym((s) => {
      k.add(Cyl(0.11, 0.11, 0.08, 8), { p: [s * 0.15, 4.33, 0.52], r: [PI / 2, 0, s * 0.35], ...G(GREEN, 1.4) });
      k.add(Tor(0.12, 0.03, 3, 8), { p: [s * 0.15, 4.33, 0.55], r: [0, s * 0.35, 0], c: COPPER });
    });
    // crown of copper spires
    k.add(Cyl(0.36, 0.32, 0.14, 8), { p: [0, 4.66, -0.02], c: COPPER });
    for (let j = 0; j < 7; j++) {
      const a = (j / 7) * PI * 2, l = j === 0 ? 0.6 : 0.35 + (j % 2) * 0.12;
      k.spike([Math.sin(a) * 0.32, 4.7, -0.02 + Math.cos(a) * 0.32], [Math.sin(a) * 0.45, 4.7 + l, -0.02 + Math.cos(a) * 0.45], 0.06, 3, COPPER);
    }
    k.add(Oct(0.08), { p: [0, 4.68, 0.33], s: [0.8, 1.4, 0.6], ...G(GREEN, 1.3) });
    // throwing arm (+X): raised, flask held up front
    k.seg([0.9, 3.5, 0.05], [1.28, 2.92, 0.42], 0.16, 0.14, 5, VERD2);
    k.seg([1.28, 2.92, 0.42], [1.18, 3.42, 0.9], 0.17, 0.15, 5, VERD);
    k.add(Box(0.32, 0.36, 0.32), { p: [1.24, 3.12, 0.62], r: [-0.8, 0, 0], c: COPPER });
    k.add(Dod(0.14), { p: [1.17, 3.5, 0.95], c: LEATH });
    // staff arm (-X)
    k.seg([-0.9, 3.5, 0], [-1.28, 2.85, 0.25], 0.16, 0.14, 5, VERD2);
    k.seg([-1.28, 2.85, 0.25], [-1.32, 2.42, 0.62], 0.16, 0.14, 5, VERD);
    k.add(Dod(0.15), { p: [-1.32, 2.38, 0.66], c: LEATH });
    k.seg([-1.32, 0.05, 0.68], [-1.32, 4.6, 0.62], 0.05, 0.045, 5, COPPER);
    k.add(Tor(0.3, 0.04, 3, 10), { p: [-1.32, 4.88, 0.62], r: [0, PI / 2, 0], c: COPPER });
    k.add(Ico(0.28, 1), { p: [-1.32, 4.88, 0.62], ...GL(GLASS) });
    k.add(Ico(0.18, 0), { p: [-1.32, 4.88, 0.62], ...G(GREEN, 1.25) });
    k.spike([-1.32, 5.14, 0.62], [-1.32, 5.5, 0.62], 0.07, 4, COPPER);
  });
  const flaskHand = new THREE.Object3D(); flaskHand.name = 'flaskHand';
  flaskHand.position.set(1.17, 3.72, 0.98);
  const held = buildFlask(); held.name = 'heldFlask'; flaskHand.add(held);
  body.add(tanks, flaskHand); group.add(body);
  return { group, height: BOSS_MESH_B.verdigris.height, radius: BOSS_MESH_B.verdigris.radius, parts: { flaskHand, tanks, body, heldFlask: held } };
}

// ================================================================ 9. THE UNLIT KING
const UK = { BLACK: 0x111117, BLACK2: 0x17171f, STEEL: 0x3a3a46, CLOAK: 0x0c0b10, VOID: 0x030205, CROWN: 0x6cbcff, EYE: 0xeef8ff, ICE: 0x8fcfff };
function buildUnlit() {
  const { BLACK, BLACK2, STEEL, CLOAK, VOID, CROWN, EYE, ICE } = UK;
  const group = new THREE.Group();
  const body = part('unlit-body', (k) => {
    k.sym((s) => {
      const hip = [s * 0.45, 2.75, 0], kn = [s * 0.56, 1.55, 0.15], an = [s * 0.5, 0.3, 0];
      k.seg(hip, kn, 0.28, 0.24, 6, BLACK);
      k.seg(kn, an, 0.22, 0.18, 6, BLACK);
      k.seg([kn[0], kn[1] - 0.1, kn[2] + 0.05], [an[0], an[1] + 0.2, an[2] + 0.05], 0.27, 0.22, 5, BLACK2);
      k.add(Oct(0.26), { p: [kn[0], kn[1], kn[2] + 0.15], s: [1, 1.3, 0.8], c: STEEL });
      k.add(Box(0.42, 0.26, 0.7), { p: [s * 0.5, 0.13, 0.1], c: BLACK2 });
      k.spike([s * 0.5, 0.13, 0.45], [s * 0.5, 0.08, 0.85], 0.18, 4, BLACK2, { sq: [1, 0.6] });
    });
    // armoured skirt + tassets
    k.add(Cyl(0.72, 1.05, 1.5, 8), { p: [0, 2.35, 0], s: [1, 1, 0.8], c: BLACK });
    k.sym((s) => k.add(Box(0.6, 1.3, 0.12), { p: [s * 0.42, 2.05, 0.55], r: [-0.18, s * 0.15, s * 0.08], c: BLACK2 }));
    // torso
    k.add(Cyl(1.15, 0.66, 1.8, 6), { p: [0, 3.8, 0], r: [0, PI / 6, 0], s: [1, 1, 0.72], c: BLACK2 });
    k.add(Oct(0.7), { p: [0, 3.85, 0.4], s: [1.15, 1.3, 0.4], c: BLACK });
    k.add(Box(0.08, 1.2, 0.08), { p: [0, 3.85, 0.66], c: STEEL });
    for (let j = 0; j < 3; j++) k.sym((s) => k.add(Box(0.5, 0.06, 0.06), { p: [s * 0.32, 3.55 + j * 0.3, 0.6 - j * 0.02], r: [0, 0, s * 0.3], c: STEEL }));
    k.add(Cyl(0.42, 0.56, 0.36, 6), { p: [0, 4.78, 0], c: BLACK });
    // layered gothic pauldrons with spires
    k.sym((s) => {
      k.add(Dod(0.66), { p: [s * 1.18, 4.68, 0], s: [1.1, 0.8, 1.1], c: BLACK2 });
      for (let j = 0; j < 3; j++) k.add(Box(0.95 - j * 0.1, 0.1, 0.95 - j * 0.08), { p: [s * (1.3 + j * 0.06), 4.42 - j * 0.2, 0], r: [0, 0, -s * (0.45 + j * 0.1)], c: STEEL });
      k.spike([s * 1.05, 4.95, -0.05], [s * 1.15, 6.0, -0.2], 0.14, 4, BLACK);
      k.spike([s * 1.38, 4.9, 0.1], [s * 1.62, 5.55, 0.05], 0.1, 4, BLACK);
      k.spike([s * 1.38, 4.9, -0.3], [s * 1.6, 5.5, -0.45], 0.1, 4, BLACK);
    });
    // helm: tall great helm, black visor
    k.frame([0, 5.3, 0.05], [0.05, 0, 0], () => {
      k.add(Box(0.56, 0.72, 0.6), { c: BLACK2 });
      k.add(Cone(0.42, 0.5, 4), { p: [0, 0.6, 0], r: [0, PI / 4, 0], c: BLACK2 });
      k.add(Box(0.5, 0.22, 0.05), { p: [0, 0.05, 0.3], c: VOID });
      k.add(Box(0.05, 0.6, 0.66), { p: [0, 0.05, 0], c: STEEL });
      k.sym((s) => k.spike([s * 0.26, -0.25, 0.2], [s * 0.36, -0.48, 0.34], 0.09, 3, BLACK2));
    });
    // tattered cloak
    [[-0.95, -0.12, 0.1], [-0.5, 0.05, 0.0], [0.0, -0.04, 0.0], [0.5, 0.08, 0.0], [0.95, -0.1, -0.1]].forEach(([x, rz, ry], j) => {
      const len = 4.0 + ((j * 7) % 3) * 0.12;
      k.frame([x, 4.75, -0.55 - Math.abs(x) * 0.15], [-0.12, ry, rz * 0.35], () => {
        k.add(Box(0.62, len, 0.05), { p: [0, -len / 2, 0], c: CLOAK });
        k.spike([0.15, -len, 0], [0.18, -len - 0.45, 0], 0.17, 4, CLOAK, { sq: [1, 0.12] });
        k.spike([-0.16, -len, 0], [-0.2, -len - 0.3 - (j % 2) * 0.2, 0], 0.15, 4, CLOAK, { sq: [1, 0.12] });
      });
    });
    k.add(Cyl(1.25, 0.9, 0.5, 7), { p: [0, 4.82, -0.38], s: [1, 1, 0.55], c: CLOAK }); // mantle over the cloak top
    // sword arm (-X)
    k.seg([-1.18, 4.42, 0], [-1.48, 3.42, 0.25], 0.2, 0.18, 6, BLACK);
    k.seg([-1.48, 3.42, 0.25], [-1.36, 2.7, 0.72], 0.2, 0.22, 6, BLACK2);
    k.add(Box(0.32, 0.32, 0.34), { p: [-1.36, 2.65, 0.75], c: STEEL });
    // free arm (+X): long claws
    k.seg([1.18, 4.42, 0], [1.45, 3.4, -0.05], 0.2, 0.18, 6, BLACK);
    k.seg([1.45, 3.4, -0.05], [1.38, 2.55, 0.3], 0.2, 0.22, 6, BLACK2);
    k.add(Box(0.34, 0.36, 0.36), { p: [1.38, 2.45, 0.34], r: [0.2, -0.3, 0], c: STEEL });
    for (let j = -1; j <= 1; j++) k.spike([1.38 + j * 0.1, 2.3, 0.45], [1.42 + j * 0.16, 1.85, 0.75], 0.05, 3, STEEL);
  }, [0, 0, 0], [0, 0, 0], 'dark');
  const eyes = part('unlit-eyes', (k) => k.sym((s) => {
    k.add(Oct(0.065), { p: [s * 0.15, 0, 0], r: [0, 0, s * 0.22], s: [1.7, 0.75, 0.5], ...G(EYE, 1.8) });
    k.add(Oct(0.13), { p: [s * 0.16, 0, 0.02], r: [0, 0, s * 0.22], s: [1.4, 0.55, 0.15], ...A(ICE, 0.3) });
  }), [0, 5.36, 0.39], [0.05, 0, 0]);
  const crown = part('unlit-crown', (k) => {
    k.add(Cyl(0.4, 0.36, 0.18, 8), { c: UK.BLACK });
    k.add(Tor(0.405, 0.022, 3, 16), { p: [0, 0.09, 0], r: [PI / 2, 0, 0], ...G(CROWN, 1.3) });
    k.add(Tor(0.365, 0.016, 3, 16), { p: [0, -0.09, 0], r: [PI / 2, 0, 0], ...G(CROWN, 1.0) });
    for (let j = 0; j < 9; j++) {
      const a = (j / 9) * PI * 2, l = j === 0 ? 0.85 : [0.45, 0.62, 0.38][j % 3];
      k.spike([Math.sin(a) * 0.37, 0.08, Math.cos(a) * 0.37], [Math.sin(a) * 0.5, 0.08 + l, Math.cos(a) * 0.5], 0.07, 3, UK.BLACK2);
    }
    k.add(Oct(0.06), { p: [0, 0.0, 0.41], s: [0.8, 1.6, 0.6], ...G(CROWN, 1.4) });
  }, [0, 5.75, 0.05], [0, 0, 0], 'dark');
  // sword: pivot at the grip, blade along local -Y; default pose angled down-forward, tip near the floor
  const sword = part('unlit-sword', (k) => {
    k.add(Cyl(0.05, 0.05, 0.5, 6), { p: [0, 0.15, 0], c: UK.BLACK });
    k.add(Oct(0.1), { p: [0, 0.45, 0], s: [1, 1.4, 1], c: UK.STEEL });
    k.add(Box(0.95, 0.12, 0.16), { p: [0, -0.15, 0], c: UK.STEEL });
    k.sym((s) => k.spike([s * 0.45, -0.15, 0], [s * 0.6, -0.5, 0], 0.06, 3, UK.STEEL));
    k.add(Box(0.26, 3.3, 0.06), { p: [0, -1.86, 0], c: UK.BLACK2 });
    k.spike([0, -3.5, 0], [0, -3.95, 0], 0.18, 4, UK.BLACK2, { sq: [1, 0.3], tw: PI / 4 });
    k.add(Box(0.035, 3.0, 0.075), { p: [0, -1.85, 0], ...G(ICE, 0.65) });
  }, [-1.36, 2.65, 0.78], [-0.9, 0, 0.05], 'dark');
  body.add(eyes, crown, sword); group.add(body);
  return { group, height: BOSS_MESH_B.unlit.height, radius: BOSS_MESH_B.unlit.radius, parts: { eyes, crown, sword, body } };
}

// ================================================================ 10. HERALD OF THE LAST BELL
const HE = { PORC: 0xf0eae0, PORC2: 0xb6aea6, GOLD: 0xe2b458, GOLD2: 0x8a6a2c, ROBE: 0x4e141a, ROBE2: 0x25090d, DARK: 0x070409, GOLDG: 0xffcf66, RED: 0xff2630, HOT: 0xfff0c8, FIRE: 0xff6a1a };
function buildHerald() {
  const { PORC, PORC2, GOLD, GOLD2, ROBE, ROBE2, DARK, GOLDG, RED, HOT, FIRE } = HE;
  const group = new THREE.Group();
  const bellProfile = [[0.001, 3.55], [0.55, 3.5], [0.72, 3.2], [0.8, 2.7], [0.92, 2.2], [1.15, 1.75], [1.5, 1.4], [1.62, 1.28], [1.5, 1.26]].map(([x, y]) => new THREE.Vector2(x, y));
  const body = part('herald-body', (k) => {
    // the bell skirt: gold bell with blood-red glowing seams and interior, burning clapper
    k.add(new THREE.LatheGeometry(bellProfile, 10), { c: GOLD });
    k.add(Tor(1.55, 0.08, 3, 10), { p: [0, 1.3, 0], r: [PI / 2, 0, PI / 10], c: GOLD2 });
    k.add(Disc(1.45, 10), { p: [0, 1.3, 0], r: [PI / 2, 0, 0], ...G(RED, 0.9) });
    k.add(Tor(0.95, 0.035, 3, 10), { p: [0, 2.2, 0], r: [PI / 2, 0, PI / 10], s: [1.02, 1.02, 1], ...G(GOLDG, 1.1) });
    for (let j = 0; j < 5; j++) {
      const a = (j / 5) * PI * 2 + 0.3, pts = [[0.8, 2.65], [0.93, 2.25], [1.12, 1.8], [1.5, 1.4]];
      k.chain(pts.map(([r, y], n) => { const aa = a + (n % 2 ? 0.08 : -0.04); return [Math.sin(aa) * (r + 0.02), y, Math.cos(aa) * (r + 0.02)]; }), [0.035, 0.035, 0.035, 0.035], 3, G(RED, 1.2));
    }
    k.seg([0, 1.3, 0], [0, 0.75, 0], 0.04, 0.04, 4, GOLD2);
    k.add(Ico(0.24, 0), { p: [0, 0.6, 0], ...G(HOT, 1.2) });
    k.add(Ico(0.5, 1), { p: [0, 0.6, 0], ...A(RED, 0.22) });
    // torso: ribbed robe, gold cuirass with red cracks
    k.add(Cyl(0.82, 0.55, 1.8, 7), { p: [0, 4.35, 0], s: [1, 1, 0.75], c: ROBE2 });
    k.add(Oct(0.62), { p: [0, 4.55, 0.32], s: [1.05, 1.25, 0.42], c: GOLD });
    k.chain([[0.05, 5.05, 0.58], [-0.08, 4.75, 0.6], [0.06, 4.45, 0.6], [-0.04, 4.1, 0.54]], [0.035, 0.035, 0.035, 0.035], 3, G(RED, 1.3));
    for (let j = 0; j < 3; j++) k.add(Tor(0.66 - j * 0.04, 0.035, 3, 7), { p: [0, 3.75 + j * 0.22, 0], r: [PI / 2, 0, 0], s: [1, 0.78, 1], c: GOLD2 });
    k.sym((s) => {
      k.add(Dod(0.32), { p: [s * 0.72, 5.15, 0], s: [1.1, 0.75, 1], c: GOLD });
      k.spike([s * 0.72, 5.3, 0], [s * 0.86, 5.85, -0.1], 0.08, 4, GOLD);
      // robe ribbons trailing over the bell
      k.frame([s * 0.45, 3.6, -0.45], [-0.25, 0, s * 0.1], () => {
        k.add(Box(0.3, 2.6, 0.04), { p: [0, -1.3, 0], c: ROBE });
        k.spike([0, -2.6, 0], [0, -3.0, 0], 0.15, 4, ROBE, { sq: [1, 0.12] });
        k.add(Box(0.04, 2.3, 0.05), { p: [0, -1.25, 0.01], ...G(GOLDG, 0.8) });
      });
    });
    // long neck, hood, cracked porcelain mask
    k.seg([0, 5.25, 0], [0, 5.8, 0.06], 0.2, 0.15, 5, PORC2);
    k.add(Dod(0.5), { p: [0, 6.2, -0.32], s: [0.95, 1.2, 1], c: ROBE2 });
    k.add(Cone(0.72, 1.6, 5), { p: [0, 6.3, -0.42], r: [-0.15, 0, 0], s: [1, 1, 0.85], c: ROBE }); // pointed hood
    k.add(Oct(0.5), { p: [0, 6.12, 0.05], s: [0.85, 1.25, 0.5], c: PORC2 });
    k.add(Cyl(0.4, 0.4, 0.1, 6), { p: [0, 6.14, 0.47], r: [PI / 2 - 0.12, 0, 0], s: [0.8, 1, 1.15], ...G(PORC, 0.82) }); // self-lit porcelain face
    k.sym((s) => {
      k.add(Box(0.2, 0.08, 0.06), { p: [s * 0.15, 6.22, 0.55], r: [0, s * 0.3, -s * 0.3], c: DARK });
      k.add(Box(0.03, 0.48, 0.04), { p: [s * 0.17, 5.96, 0.53], r: [0, s * 0.3, s * 0.05], ...G(RED, 1.1) }); // blood tears
    });
    k.chain([[0.02, 6.74, 0.46], [0.12, 6.5, 0.56], [-0.02, 6.36, 0.6], [0.07, 6.16, 0.62]], [0.026, 0.026, 0.026, 0.026], 3, G(RED, 1.3));
    k.chain([[-0.26, 6.0, 0.5], [-0.14, 5.86, 0.56], [-0.2, 5.66, 0.48]], [0.022, 0.022, 0.022], 3, G(GOLDG, 1.1));
    // arms: horn arm (+X) holds the trumpet, other (-X) reaches with long claws
    k.seg([0.75, 5.05, 0.05], [1.5, 5.05, 0.9], 0.11, 0.09, 5, ROBE2);
    k.seg([1.5, 5.05, 0.9], [0.92, 6.3, 1.8], 0.09, 0.08, 5, GOLD);
    k.add(Dod(0.12), { p: [0.9, 6.36, 1.84], c: GOLD });
    k.seg([-0.75, 5.05, 0.05], [-1.3, 4.35, 0.55], 0.11, 0.09, 5, ROBE2);
    k.seg([-1.3, 4.35, 0.55], [-1.35, 4.65, 1.25], 0.09, 0.08, 5, GOLD);
    k.add(Dod(0.12), { p: [-1.35, 4.68, 1.3], c: GOLD });
    for (let j = -2; j <= 2; j++) k.chain([[-1.35 + j * 0.05, 4.72, 1.35], [-1.35 + j * 0.14, 4.95 + Math.abs(j) * -0.05, 1.65], [-1.35 + j * 0.2, 5.05 - Math.abs(j) * 0.08, 1.95]], [0.025, 0.02, 0.001], 3, PORC2);
  });
  // six wings of thin gold blades: each wing its own pivot at the shoulder blade
  const wings = new THREE.Group(); wings.name = 'herald-wings';
  const WING = [[0.95, 4.3, 0.0], [0.33, 3.8, -0.05], [-0.28, 3.1, -0.1]]; // [elevation, length, sweep]
  for (const s of [1, -1]) WING.forEach(([el, L, sw], w) => {
    const wg = part(`herald-wing-${s > 0 ? 'L' : 'R'}${w}`, (k) => {
      for (let j = 0; j < 4; j++) {
        const a = s * (j - 1.5) * 0.13, l = L * (1 - Math.abs(j - 1.2) * 0.12);
        k.frame([0, 0, 0], [0, 0, a], () => {
          k.add(Oct(1), { p: [s * l / 2, 0, -j * 0.03], s: [l / 2, 0.15, 0.03], c: j % 2 ? GOLD2 : GOLD });
          if (j !== 2) k.add(Box(l * 0.72, 0.028, 0.07), { p: [s * l * 0.47, 0, -j * 0.03], ...G(j === 0 ? RED : GOLDG, 1.0) });
        });
      }
      k.add(Oct(0.16), { s: [1.4, 1, 0.6], c: GOLD2 });
    }, [s * 0.38, 5.1 - w * 0.3, -0.45 - w * 0.06], [0, s * (0.15 + sw + w * 0.06), s * el]);
    wings.add(wg);
  });
  // halo: ring of small bells in the XY plane behind the head; spin with rotation.z
  const halo = part('herald-halo', (k) => {
    k.add(Tor(1.35, 0.055, 3, 24), G(GOLDG, 1.1));
    k.add(Tor(1.08, 0.025, 3, 20), G(GOLDG, 0.8));
    k.add(Disc(1.35, 24), A(GOLDG, 0.045));
    for (let j = 0; j < 10; j++) {
      const a = (j / 10) * PI * 2;
      k.frame([Math.cos(a) * 1.35, Math.sin(a) * 1.35, 0], [0, 0, a - PI / 2], () => {
        k.add(Cyl(0.07, 0.19, 0.28, 6), { p: [0, 0.2, 0], r: [PI, 0, 0], c: GOLD });
        k.add(Tor(0.19, 0.03, 3, 6), { p: [0, 0.34, 0], r: [PI / 2, 0, 0], c: GOLD2 });
        k.add(Oct(0.07), { p: [0, 0.36, 0], ...G(RED, 1.3) });
      });
    }
  }, [0, 6.3, -0.6]);
  // horn: pivot at the mouthpiece on the mask, raised trumpet angled up-forward
  const horn = part('herald-horn', (k) => {
    const L = 2.6;
    k.seg([0, 0, 0], [0, 0, L], 0.045, 0.09, 6, GOLD);
    for (const t of [0.25, 0.55, 0.85]) k.add(Tor(0.09 + t * 0.05, 0.03, 3, 6), { p: [0, 0, L * t], ...G(GOLDG, 1.0) });
    k.add(Cone(0.55, 0.85, 10, true), { p: [0, 0, L + 0.38], r: [-PI / 2, 0, 0], c: GOLD });
    k.add(Tor(0.55, 0.04, 3, 10), { p: [0, 0, L + 0.8], c: GOLD2 });
    k.add(Disc(0.5, 10), { p: [0, 0, L + 0.7], ...G(RED, 1.2) });
  }, [0.05, 5.9, 0.6], [-0.35, 0.55, 0]);
  // phase 2: flaming red wings + aura + burning crown (toggled at 50% HP)
  const phase2 = part('herald-phase2', (k) => {
    for (const s of [1, -1]) [[1.05, 4.6], [0.4, 4.1], [-0.25, 3.4]].forEach(([el, L], w) => {
      k.frame([s * 0.4, 5.0 - w * 0.25, -0.7], [0, s * 0.5, s * el], () => {
        for (let j = 0; j < 3; j++) {
          const a = (j - 1) * 0.22, l = L * (j === 1 ? 1 : 0.78);
          k.frame([0, 0, 0], [0, 0, a], () => {
            k.add(Oct(1), { p: [s * l / 2, 0, 0], s: [l / 2, 0.32, 0.05], ...A(RED, 0.55) });
            k.add(Oct(1), { p: [s * l * 0.42, 0, 0.02], s: [l * 0.36, 0.12, 0.03], ...A(FIRE, 0.7) });
          });
        }
      });
    });
    k.add(Tor(1.75, 0.12, 3, 24), { p: [0, 6.3, -0.65], ...A(RED, 0.7) });
    for (let j = 0; j < 7; j++) { const a = (j - 3) * 0.32; k.spike([Math.sin(a) * 0.35, 6.6, -0.1 + Math.cos(a) * 0.2], [Math.sin(a) * 0.7, 7.3 + (j === 3 ? 0.4 : 0) - Math.abs(j - 3) * 0.08, -0.15], 0.1, 3, A(FIRE, 0.8)); }
    k.sym((s) => k.add(Oct(0.08), { p: [s * 0.15, 6.22, 0.6], s: [1.6, 0.8, 0.5], ...G(RED, 1.6) })); // burning eyes
    k.add(Ico(1.1, 1), { p: [0, 4.6, 0], s: [1, 1.6, 0.8], ...A(RED, 0.07) });
  });
  phase2.visible = false;
  body.add(wings, halo, horn, phase2); group.add(body);
  return { group, height: BOSS_MESH_B.herald.height, radius: BOSS_MESH_B.herald.radius, parts: { halo, wings, horn, phase2, body } };
}

// ---------------------------------------------------------------- projectile orb
// Generic boss orb (~0.7 m). Own materials (white): tint via group.userData.tintMats (shared by all orbs from one call;
// cache one orb per boss and clone() it — clones share materials).
export function buildHeadOrb() {
  const g = new THREE.Group(); g.name = 'boss-orb';
  const core = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const shell = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending });
  g.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.17, 1), core));
  const sh = new THREE.Mesh(new THREE.IcosahedronGeometry(0.34, 1), shell); g.add(sh);
  const spikes = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0).scale(0.35, 1.15, 0.35), shell); spikes.rotation.z = PI / 4; g.add(spikes);
  const s2 = spikes.clone(); s2.rotation.z = -PI / 4; g.add(s2);
  g.userData.tintMats = [shell, core];
  return g;
}

const BUILD = { choir: buildChoir, wyrm: buildWyrm, verdigris: buildVerdigris, unlit: buildUnlit, herald: buildHerald };
export function buildBossB(id) {
  const fn = BUILD[id];
  if (!fn) throw new Error('unknown boss (set B): ' + id);
  const r = fn(); r.group.name = 'boss-' + id;
  return r;
}
