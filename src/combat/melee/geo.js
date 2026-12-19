// Geometry + material kit for the blade viewmodels (Blade style II).
// Model space: grip at the origin, blade along +Y, cutting edge toward -Z, flats facing ±X.
// Units = viewmodel-scene metres (no extra scaling). Noir palette: black mirror steel, chrome edges,
// polished gold relief, crimson lacquer. Every part is a real volume (bevels, lathes, lofts) — no decals.
import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mat } from '../viewmodels.js';

const HAS_DOM = typeof document !== 'undefined';
export const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

// toCreasedNormals hashes at 1/100 unit; our parts are millimetres -> crease at 10^4 scale
export function crease(g, angle = 0.6) {
  g.scale(1e4, 1e4, 1e4);
  const o = toCreasedNormals(g.index ? g.toNonIndexed() : g, angle);
  o.scale(1e-4, 1e-4, 1e-4);
  return o;
}

// ---------------------------------------------------------------- materials
const M = {};
const env = () => (HAS_DOM ? mat('steel').envMap : null);
function phys(o) { return new THREE.MeshPhysicalMaterial({ envMap: env(), ...o }); }
export function mm(name) {
  if (M[name]) return M[name];
  const defs = {
    // blade steel: vertex colour carries the flats (dark mirror) vs the polished bevel/edge (chrome)
    blade:    () => phys({ color: 0xffffff, vertexColors: true, metalness: 1, roughness: 0.16, envMapIntensity: 2.0, clearcoat: 0.1, clearcoatRoughness: 0.03 }),
    chrome:   () => phys({ color: 0xe8ecf4, metalness: 1, roughness: 0.1, envMapIntensity: 2.4, clearcoat: 0.6, clearcoatRoughness: 0.05 }),
    blackSteel: () => phys({ color: 0x1a1a20, metalness: 1, roughness: 0.22, envMapIntensity: 2.0, clearcoat: 1, clearcoatRoughness: 0.06 }),
    gold:     () => phys({ color: 0xffc35a, metalness: 1, roughness: 0.16, envMapIntensity: 2.2, clearcoat: 0.5, clearcoatRoughness: 0.08 }),
    oldGold:  () => phys({ color: 0xc8903e, metalness: 1, roughness: 0.28, envMapIntensity: 2.0 }),
    lacquer:  () => phys({ color: 0x0c0b10, metalness: 0.3, roughness: 0.3, envMapIntensity: 1.4, clearcoat: 1, clearcoatRoughness: 0.04 }),
    crimson:  () => phys({ color: 0x7a0a18, metalness: 0.25, roughness: 0.3, envMapIntensity: 1.2, clearcoat: 1, clearcoatRoughness: 0.05, sheen: 0.4, sheenColor: 0xff4060 }),
    bone:     () => phys({ color: 0xe2d6bc, metalness: 0, roughness: 0.42, clearcoat: 0.4, clearcoatRoughness: 0.3, envMapIntensity: 0.8 }),
    wrapBlack:() => wrapMat(0x141218, 0x2a2630),
    wrapRed:  () => wrapMat(0x5a0612, 0x8a1a28),
    leather:  () => wrapMat(0x2a1a14, 0x3a2820, 'leather'),
    violet:   () => phys({ color: 0x2a1a40, metalness: 1, roughness: 0.2, envMapIntensity: 2.0, clearcoat: 1, clearcoatRoughness: 0.05, emissive: 0x3a1060, emissiveIntensity: 0.35 }),
    blued:    () => phys({ color: 0x23304e, metalness: 1, roughness: 0.18, envMapIntensity: 2.3, clearcoat: 1, clearcoatRoughness: 0.05 }),
    // glowing inlays (kept small and deep-set: a core, not neon paint)
    glowRed:  () => new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff1e3c).multiplyScalar(1.6) }),
    glowIce:  () => new THREE.MeshBasicMaterial({ color: new THREE.Color(0x7fd8ff).multiplyScalar(1.4) }),
    glowViolet: () => new THREE.MeshBasicMaterial({ color: new THREE.Color(0xb070ff).multiplyScalar(1.5) }),
    glowEmber:() => new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff6a1a).multiplyScalar(1.5) }),
  };
  return (M[name] = defs[name]());
}
// cord wrap (tsuka-ito style diamonds) as a canvas bump + colour map
const WRAP = {};
function wrapTex(kind) {
  if (!HAS_DOM) return null;
  if (WRAP[kind]) return WRAP[kind];
  const c = document.createElement('canvas'); c.width = 128; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#808080'; g.fillRect(0, 0, 128, 256);
  if (kind === 'leather') {
    for (let y = 0; y < 256; y += 32) { const gr = g.createLinearGradient(0, y, 0, y + 32); gr.addColorStop(0, '#303030'); gr.addColorStop(0.2, '#d0d0d0'); gr.addColorStop(0.85, '#a0a0a0'); gr.addColorStop(1, '#202020'); g.fillStyle = gr; g.fillRect(0, y, 128, 32); }
  } else {
    // crossing cord bands with diamond gaps (the rayskin shows through)
    for (let y = -64; y < 320; y += 64) for (const s of [-1, 1]) {
      g.save(); g.translate(64, y); g.transform(1, s * 0.9, 0, 1, 0, 0);
      const gr = g.createLinearGradient(-64, 0, 64, 0); gr.addColorStop(0, '#404040'); gr.addColorStop(0.5, '#f0f0f0'); gr.addColorStop(1, '#404040');
      g.fillStyle = gr; g.fillRect(-64, -12, 128, 24); g.restore();
    }
    g.fillStyle = 'rgba(0,0,0,0.5)';
    for (let y = 0; y < 256; y += 64) { g.beginPath(); g.moveTo(64, y + 18); g.lineTo(80, y + 32); g.lineTo(64, y + 46); g.lineTo(48, y + 32); g.fill(); }
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 3); t.anisotropy = 4;
  return (WRAP[kind] = t);
}
function wrapMat(col, sheen, kind = 'cord') {
  const t = wrapTex(kind);
  return new THREE.MeshPhysicalMaterial({ color: col, bumpMap: t, bumpScale: 2.2, roughnessMap: t, roughness: 0.75, metalness: 0, sheen: 1, sheenColor: sheen, sheenRoughness: 0.4, envMap: env(), envMapIntensity: 0.7 });
}

// ---------------------------------------------------------------- primitives (all along +Y)
/** Lathe around +Y: pts = [[r, y], ...] y increasing. */
export function lathe(pts, seg = 20, ang = 0.75) {
  return crease(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(r, 1e-5), y)), seg), ang);
}
/** Elliptic lathe (scale X/Z). */
export function olathe(pts, sx, sz, seg = 20) { const g = lathe(pts, seg); g.scale(sx, 1, sz); return g; }
/** Profile in the (z, y) plane (z forward = edge side negative) extruded symmetric across X to width w, bevelled. */
export function slab(pts, w, bevel = 0.003, holes, segs = 2, curveSeg = 8) {
  const s = shape(pts); if (holes) for (const h of holes) s.holes.push(shape(h, THREE.Path));
  const b = Math.min(bevel, w * 0.35), depth = Math.max(w - 2 * b, 0.0003);
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b * 0.8, bevelOffset: -b * 0.8, bevelSegments: segs, curveSegments: curveSeg });
  g.translate(0, 0, -depth / 2); g.rotateY(Math.PI / 2);   // shape x -> -Z... (x maps to -z after rotation), depth -> X
  return crease(g, 0.6);
}
/** Profile in the (x, z) plane (cross-section) extruded along +Y from y0 to y1, bevelled (guards, tsuba). */
export function plate(pts, y0, y1, bevel = 0.002, holes, curveSeg = 10) {
  const s = shape(pts); if (holes) for (const h of holes) s.holes.push(shape(h, THREE.Path));
  const b = Math.min(bevel, (y1 - y0) * 0.35), depth = Math.max(y1 - y0 - 2 * b, 0.0002);
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b * 0.8, bevelOffset: -b * 0.8, bevelSegments: 2, curveSegments: curveSeg });
  g.rotateX(-Math.PI / 2); g.translate(0, y0 + b, 0);       // shape (x, y) -> (x, -z); depth -> +Y
  return crease(g, 0.6);
}
export function shape(pts, Cls = THREE.Shape) {
  const s = new Cls();
  pts.forEach((p, i) => {
    if (i === 0) s.moveTo(p[0], p[1]);
    else if (p[0] === 'q') s.quadraticCurveTo(p[1], p[2], p[3], p[4]);
    else if (p[0] === 'c') s.bezierCurveTo(p[1], p[2], p[3], p[4], p[5], p[6]);
    else s.lineTo(p[0], p[1]);
  });
  return s;
}
export function ellipse(rx, ry, n = 24, e = 2) {
  const p = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); p.push([Math.sign(c) * Math.abs(c) ** (2 / e) * rx, Math.sign(s) * Math.abs(s) ** (2 / e) * ry]); }
  return p;
}
/** Rounded box centred at (0, (y0+y1)/2, 0). */
export function box(w, d, y0, y1, r = 0.002) {
  const g = new THREE.BoxGeometry(w, y1 - y0, d, 1, 1, 1); g.translate(0, (y0 + y1) / 2, 0);
  return r > 0 ? bevelBox(w, d, y0, y1, r) : g;
}
function bevelBox(w, d, y0, y1, r) {
  const hw = w / 2, hd = d / 2, rr = Math.min(r, hw * 0.45, hd * 0.45);
  const pts = [[-hw + rr, -hd], [hw - rr, -hd], ['q', hw, -hd, hw, -hd + rr], [hw, hd - rr], ['q', hw, hd, hw - rr, hd], [-hw + rr, hd], ['q', -hw, hd, -hw, hd - rr], [-hw, -hd + rr], ['q', -hw, -hd, -hw + rr, -hd]];
  return plate(pts, y0, y1, Math.min(rr, (y1 - y0) * 0.3), null, 3);
}
/** Tube along points [[x,y,z],...]. */
export function tube(pts, r, seg = 24, rad = 6, closed = false) {
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V3(...p)), closed, 'centripetal'), seg, r, rad, closed);
}
/** Tapered tube (radius r0 -> r1). */
export function taper(pts, r0, r1, seg = 24, rad = 6) {
  const g = tube(pts, 1, seg, rad), p = g.attributes.position, curve = new THREE.CatmullRomCurve3(pts.map((q) => V3(...q)), false, 'centripetal');
  const frames = curve.computeFrenetFrames(seg, false), c = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) {
    curve.getPointAt(i / seg, c); const r = r0 + (r1 - r0) * (i / seg);
    for (let j = 0; j <= rad; j++) { const k = i * (rad + 1) + j; v.fromBufferAttribute(p, k).sub(c).multiplyScalar(r).add(c); p.setXYZ(k, v.x, v.y, v.z); }
  }
  g.computeVertexNormals(); return g;
}
export function torus(r, t, rad = 8, seg = 20) { return new THREE.TorusGeometry(r, t, rad, seg); }
/** Gem: faceted octahedron-ish. */
export function gem(r, h = 1.4) { const g = new THREE.OctahedronGeometry(r, 1); g.scale(1, h, 0.7); return crease(g, 0.3); }
/** Studded ring of n spheres at radius R around +Y at height y. */
export function studs(parent, n, R, y, r, m, sx = 1, sz = 1) {
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; add(parent, new THREE.SphereGeometry(r, 8, 6), m, Math.cos(a) * R * sx, y, Math.sin(a) * R * sz); }
}

/**
 * Lofted blade along +Y. Cross-section: edge (z=-W/2 side), bevel line (shinogi), flats, spine.
 * o: { L, y0, N, w(t) total width, th(t) half thickness at the spine, curve(t) z-offset (sori, + = toward spine),
 *      tip (t where the point starts), bevel (0..1: fraction of width that is the polished edge bevel),
 *      edgeWave(t), double (true = two edges, diamond section), flat colour, edge colour, fuller }
 * Vertex colours: flats = o.flat (dark mirror), bevel/edge = o.edge (chrome).
 */
export function bladeGeo(o) {
  const { L, y0 = 0, N = 40, tip = 0.86, bevel = 0.32 } = o;
  const flat = new THREE.Color(o.flat ?? 0x16161c), edge = new THREE.Color(o.edgeCol ?? 0xf0f2f8), spineC = new THREE.Color(o.spine ?? o.flat ?? 0x16161c);
  const rings = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, y = y0 + t * L, k = t > tip ? (t - tip) / (1 - tip) : 0;
    let W = o.w(t), th = o.th(t);
    const cz = o.curve ? o.curve(t) : 0;
    let zE, zS;   // edge z, spine z
    if (o.double) { const hw = W / 2 * Math.sqrt(Math.max(0, 1 - k * k)); zE = cz - hw; zS = cz + hw; th *= Math.sqrt(Math.max(0, 1 - k)); }
    else {
      // single edge: the point sweeps up from the edge to the spine (kissaki)
      zS = cz + W / 2 - W * 0.12 * k * k;
      zE = zS - W * Math.sqrt(Math.max(0, 1 - k * k)); th *= Math.sqrt(Math.max(0, 1 - k * 0.92));
    }
    if (o.edgeWave) zE += o.edgeWave(t) * (1 - k);
    const span = zS - zE, zB = zE + span * bevel, tB = th * 0.92;
    if (o.double) {
      const zB2 = zS - span * bevel, ep = span * 0.012, zm = (zE + zS) / 2;
      rings.push({ y, pts: [[0, zE, 1], [tB * 0.97, zB - ep, 1], [tB, zB, 0], [th, zm, 0], [tB, zB2, 0], [tB * 0.97, zB2 + ep, 1], [0, zS, 1],
        [-tB * 0.97, zB2 + ep, 1], [-tB, zB2, 0], [-th, zm, 0], [-tB, zB, 0], [-tB * 0.97, zB - ep, 1]] });
    } else {
      const tS = th * 0.72;
      const ep = span * 0.012;
      rings.push({ y, pts: [[0, zE, 1], [tB * 0.98, zB - ep, 1], [tB, zB, 0], [th, zB + span * 0.06, 0], [tS, zS, 2], [0, zS + th * 0.25, 2], [-tS, zS, 2], [-th, zB + span * 0.06, 0], [-tB, zB, 0], [-tB * 0.98, zB - ep, 1]] });
    }
  }
  const n = rings[0].pts.length, pos = [], col = [];
  const C = [flat, edge, spineC];
  const push = (r, j) => { const p = rings[r].pts[j % n]; pos.push(p[0], rings[r].y, p[1]); const c = C[p[2]]; col.push(c.r, c.g, c.b); };
  for (let i = 0; i < N; i++) for (let j = 0; j < n; j++) {
    // face colour = the darker of the two corners for flats, so the bevel line stays crisp
    push(i, j); push(i, j + 1); push(i + 1, j + 1);
    push(i, j); push(i + 1, j + 1); push(i + 1, j);
  }
  // cap the base
  const b = rings[0];
  for (let j = 1; j < n - 1; j++) { for (const jj of [0, j + 1, j]) { const p = b.pts[jj]; pos.push(p[0], b.y, p[1]); const c = C[p[2]]; col.push(c.r, c.g, c.b); } }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return crease(g, 0.35);
}
/** Raised relief vine (gold filigree) running up a blade flat: a tube hugging the surface at x = side*(th+r*0.4). */
export function vine(L0, L1, z0, amp, side, x, r = 0.0016, turns = 3) {
  const pts = [];
  for (let i = 0; i <= 24; i++) { const t = i / 24; pts.push([x * side, L0 + (L1 - L0) * t, z0 + Math.sin(t * Math.PI * 2 * turns) * amp]); }
  const g = [tube(pts, r, 48, 5)];
  // curling leaves off each crest
  for (let k = 0; k < turns * 2; k++) {
    const t = (k + 0.5) / (turns * 2), y = L0 + (L1 - L0) * t, zc = z0 + Math.sin(t * Math.PI * 2 * turns) * amp, s = k % 2 ? 1 : -1, sc = amp * 0.8;
    g.push(tube([[x * side, y, zc], [x * side, y + sc * 0.6, zc + s * sc * 0.6], [x * side, y + sc * 1.3, zc + s * sc * 0.3], [x * side, y + sc * 1.1, zc - s * sc * 0.1]], r * 0.75, 10, 4));
  }
  return mergeGeometries(g.map((q) => q.toNonIndexed()));
}

export function add(parent, geo, m, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(geo, typeof m === 'string' ? mm(m) : m);
  mesh.position.set(x, y, z); parent.add(mesh); return mesh;
}
export function marker(parent, x, y, z) { const o = new THREE.Object3D(); o.position.set(x, y, z); parent.add(o); return o; }

// Merge every mesh under root into one mesh per material (keeps draw calls ~4-7 per blade).
const _inv = new THREE.Matrix4(), _m = new THREE.Matrix4();
export function mergeByMaterial(root) {
  root.updateMatrixWorld(true); _inv.copy(root.matrixWorld).invert();
  const by = new Map();
  root.traverse((c) => { if (c.isMesh) { if (!by.has(c.material)) by.set(c.material, []); by.get(c.material).push(c); } });
  for (const [material, meshes] of by) {
    const textured = !!(material.map || material.bumpMap);
    const geos = meshes.map((o) => {
      let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      if (!textured) g.deleteAttribute('uv');
      else if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
      for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
      if (material.vertexColors && !g.attributes.color) { const a = new Float32Array(g.attributes.position.count * 3).fill(1); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); }
      if (!material.vertexColors) g.deleteAttribute('color');
      return g.applyMatrix4(_m.multiplyMatrices(_inv, o.matrixWorld));
    });
    const merged = mergeGeometries(geos);
    if (!merged) continue;
    for (const o of meshes) o.removeFromParent();
    root.add(new THREE.Mesh(merged, material));
  }
  return root;
}
