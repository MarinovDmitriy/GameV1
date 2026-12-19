// First-person weapon viewmodels for LAST BELL.
// Everything is built from Three.js primitives (faceted, flatShading) — no assets.
// Coordinates: models are authored in "gun space" — u = forward (maps to -Z),
// y = up, x = width; origin = firing hand (top of the grip).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const VIEWMODEL_IDS = ['sayo', 'katana', 'shotgun', 'smg', 'rifle', 'waveblade', 'skullmg', 'flamer', 'victoria', 'sayonara'];

// ---------------------------------------------------------------- materials
const MAT_DEFS = {
  blackSteel: [0x6e6e80, 0.25, 0.5],
  gunmetal:   [0x9aa1b2, 0.3, 0.42],
  silver:     [0xd4d8e2, 0.35, 0.3],
  bone:       [0xeee4cc, 0.0, 0.7],
  edge:       [0xf4f7fc, 0.4, 0.2],
  obsidian:   [0x5a5270, 0.2, 0.28],
  wood:       [0x8e5632, 0.0, 0.85],
  bronze:     [0xd09c54, 0.4, 0.38],
  copper:     [0xc47a4c, 0.35, 0.48],
  slate:      [0x8e9aae, 0.25, 0.55],
  cord:       [0xb02838, 0.0, 0.8],
};
const MATS = {};
function mat(name) {
  if (MATS[name]) return MATS[name];
  if (name === 'glow') {
    // unlit, colour comes from per-geometry vertex colours (see tint()) so every
    // emissive accent in the game shares this one material
    MATS.glow = new THREE.MeshBasicMaterial({ vertexColors: true });
  } else {
    const [color, metalness, roughness] = MAT_DEFS[name];
    // small emissive lift keeps silhouettes readable in the dark arena
    MATS[name] = new THREE.MeshStandardMaterial({ color, metalness, roughness, flatShading: true,
      emissive: new THREE.Color(color).multiplyScalar(0.06) });
  }
  return MATS[name];
}

// Engraved plate material (CanvasTexture decal + emissive inlay of the letters).
const ENGRAVE = {};
function engraveMat(text, o) {
  if (ENGRAVE[text]) return ENGRAVE[text];
  if (typeof document === 'undefined') { // headless / node fallback
    return (ENGRAVE[text] = new THREE.MeshStandardMaterial({ color: o.bg[0] }));
  }
  const W = 1024, H = 128;
  const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
  const cv = mk(), em = mk();
  const g = cv.getContext('2d'), e = em.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, o.bg[1]); grad.addColorStop(0.5, o.bg[0]); grad.addColorStop(1, o.bg[2]);
  g.fillStyle = grad; g.fillRect(0, 0, W, H);
  e.fillStyle = '#000'; e.fillRect(0, 0, W, H);
  // border + end ornaments
  g.strokeStyle = o.ink; g.globalAlpha = 0.7; g.lineWidth = 4;
  g.strokeRect(10, 10, W - 20, H - 20); g.globalAlpha = 1;
  for (const x of [34, W - 34]) {
    g.save(); g.translate(x, H / 2); g.rotate(Math.PI / 4); g.fillStyle = o.ink; g.fillRect(-9, -9, 18, 18); g.restore();
    e.save(); e.translate(x, H / 2); e.rotate(Math.PI / 4); e.fillStyle = '#fff'; e.fillRect(-9, -9, 18, 18); e.restore();
  }
  const font = 'bold 92px "Cinzel", Georgia, "DejaVu Serif", "Times New Roman", serif';
  for (const c of [g, e]) {
    c.font = font; c.textAlign = 'center'; c.textBaseline = 'middle';
    if ('letterSpacing' in c) c.letterSpacing = '14px';
  }
  const mw = g.measureText(text).width, maxW = W - 130;
  const sx = Math.min(1, maxW / mw);
  const draw = (c, fill, dx, dy) => {
    c.save(); c.translate(W / 2 + dx, H / 2 + 4 + dy); c.scale(sx, 1); c.fillStyle = fill; c.fillText(text, 0, 0); c.restore();
  };
  draw(g, 'rgba(0,0,0,0.9)', 3, 3);          // cut shadow
  draw(g, 'rgba(255,255,255,0.25)', -2, -2); // lit bevel
  draw(g, o.ink, 0, 0);
  draw(e, '#fff', 0, 0);
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const emap = new THREE.CanvasTexture(em); emap.colorSpace = THREE.SRGBColorSpace; emap.anisotropy = 8;
  return (ENGRAVE[text] = new THREE.MeshStandardMaterial({
    map, emissiveMap: emap, emissive: o.glow, emissiveIntensity: o.glowK,
    metalness: 0.35, roughness: 0.45, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  }));
}

// ---------------------------------------------------------------- geometry helpers
const V2 = (p) => new THREE.Vector2(p[0], p[1]);

/** Side profile (u forward, y up) extruded symmetrically across X to total width w. */
function prof(pts, w, bevel = 0.003, holes) {
  const s = new THREE.Shape(pts.map(V2));
  if (holes) for (const h of holes) s.holes.push(new THREE.Path(h.map(V2)));
  const b = Math.min(bevel, w * 0.3);
  const depth = Math.max(w - 2 * b, 0.0004);
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: 1, curveSegments: 1 });
  g.translate(0, 0, -depth / 2);
  g.rotateY(Math.PI / 2); // shape x(u) -> -Z, depth -> X
  return g;
}
/** Chamfered box spanning u0..u1 (forward), centred on x/y. */
function cbox(w, h, u0, u1, b = 0.003) {
  const bb = Math.min(b, w * 0.3, h * 0.3, Math.abs(u1 - u0) * 0.3);
  return prof([[u0 + bb, -h / 2 + bb], [u1 - bb, -h / 2 + bb], [u1 - bb, h / 2 - bb], [u0 + bb, h / 2 - bb]], w, bb);
}
/** Cylinder along the barrel axis from u0 to u1; rF = radius at the front (u1). */
function cyl(rF, rB, u0, u1, seg = 8, flat = false) {
  const g = new THREE.CylinderGeometry(rF, rB, Math.abs(u1 - u0), seg, 1);
  g.rotateX(-Math.PI / 2); // +Y (top) -> -Z (forward)
  if (flat) g.rotateZ(Math.PI / seg);
  g.translate(0, 0, -(u0 + u1) / 2);
  return g;
}
/** Fluted (star cross-section) sleeve from u0 to u1. */
function fluted(rOut, rIn, n, u0, u1) {
  const pts = [];
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? rIn : rOut;
    pts.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(V2)), { depth: u1 - u0, bevelEnabled: false });
  g.translate(0, 0, -u1);
  return g;
}
/** Lathe around the barrel axis; pts = [[radius, u], ...] with u increasing. */
function lathe(pts, seg = 8) {
  const g = new THREE.LatheGeometry(pts.map(([r, u]) => new THREE.Vector2(r, u)), seg);
  g.rotateX(-Math.PI / 2);
  return g;
}
/** Box stretched between two gun-space points [x, y, u]. */
function seg(parent, a, b, t, m, h = t) {
  const A = new THREE.Vector3(a[0], a[1], -a[2]), B = new THREE.Vector3(b[0], b[1], -b[2]);
  const d = B.clone().sub(A), len = d.length();
  const g = new THREE.BoxGeometry(t, h, len);
  const mesh = new THREE.Mesh(g, typeof m === 'string' ? mat(m) : m);
  mesh.position.copy(A).add(B).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), d.normalize());
  parent.add(mesh);
  return mesh;
}
/** Bake a (HDR) vertex colour into a geometry for the shared glow material. */
function tint(geo, hex, k = 1) {
  const c = new THREE.Color(hex).multiplyScalar(k);
  const n = geo.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return geo;
}
/** Compress everything behind u = u0 (stocks) — keeps the near-camera part compact. */
function stock(mesh, k = 0.45, u0 = -0.1) {
  const pos = mesh.geometry.attributes.position, z0 = -u0;
  for (let i = 0; i < pos.count; i++) { const z = pos.getZ(i); if (z > z0) pos.setZ(i, z0 + (z - z0) * k); }
  pos.needsUpdate = true;
  return mesh;
}
function add(parent, geo, m, x = 0, y = 0, u = 0) {
  const mesh = new THREE.Mesh(geo, typeof m === 'string' ? mat(m) : m);
  mesh.position.set(x, y, -u);
  parent.add(mesh);
  return mesh;
}
function glow(parent, geo, hex, k, x = 0, y = 0, u = 0) { return add(parent, tint(geo, hex, k), 'glow', x, y, u); }
function marker(parent, x, y, u) { const o = new THREE.Object3D(); o.position.set(x, y, -u); parent.add(o); return o; }
function guard(parent, m, u, y, r = 0.02, tube = 0.0035) {
  const g = new THREE.TorusGeometry(r, tube, 4, 8, Math.PI);
  g.rotateZ(Math.PI); g.rotateY(Math.PI / 2);
  return add(parent, g, m, 0, y, u);
}

const CRIMSON = 0xff1e3c, GOLD = 0xffcf6a, VIOLET = 0x9a48ff, PURPLE = 0xa030ff, CYAN = 0x9ff4ff,
  AMBER = 0xff8a2a, ICE = 0x58c4ff, FLAME = 0xff6a10;

// ================================================================= weapons
// ---- SaYo: gothic long-barrel revolver
function revolverCore(root, o) {
  const { frame, dark, grip, ax, len, slab } = o;
  // frame with hammer spur
  add(root, prof([[-0.07, 0.012], [0.062, 0.012], [0.062, ax + 0.03], [0.035, ax + 0.034], [-0.048, ax + 0.034],
    [-0.074, ax + 0.022], [-0.082, 0.03]], 0.03, 0.004), frame);
  // hammer spur on its own pivot (animated: falls on the shot, re-cocks)
  const hammer = new THREE.Group(); hammer.position.set(0, ax + 0.026, 0.056); root.add(hammer);
  add(hammer, prof([[-0.05, ax + 0.03], [-0.062, ax + 0.046], [-0.094, ax + 0.054], [-0.09, ax + 0.045], [-0.072, ax + 0.022]], 0.011, 0.002), dark, 0, -(ax + 0.026), -0.056);
  // barrel
  if (slab) {
    add(root, cbox(0.026, 0.044, 0.06, len, 0.004), frame, 0, ax);
    add(root, cbox(0.014, 0.008, 0.06, len - 0.004, 0.002), dark, 0, ax + 0.025);
  } else {
    add(root, cyl(0.019, 0.021, 0.06, len, 6, true), frame, 0, ax);
    add(root, cbox(0.012, 0.012, 0.06, len - 0.01, 0.003), frame, 0, ax + 0.019);
  }
  // sharp angular underlug
  add(root, prof([[0.06, ax - 0.01], [len - 0.05, ax - 0.01], [len * 0.62, ax - 0.036], [0.06, ax - 0.04]], 0.02, 0.003), frame);
  // muzzle crown + blade sight
  add(root, cbox(0.03, 0.046 + (slab ? 0.008 : 0), len - 0.022, len + 0.008, 0.004), dark, 0, ax - 0.001);
  add(root, prof([[len - 0.05, ax + 0.02], [len - 0.012, ax + 0.02], [len - 0.012, ax + 0.038]], 0.005, 0.0015), dark, 0, slab ? 0.006 : 0);
  // heavy faceted cylinder
  const drum = new THREE.Group(); drum.position.set(0, ax - 0.002, 0); root.add(drum); // spins about the barrel axis
  add(drum, cyl(0.03, 0.03, -0.018, 0.05, 8), dark);
  add(drum, cyl(0.024, 0.03, 0.05, 0.058, 8), dark);
  add(drum, cyl(0.03, 0.024, -0.026, -0.018, 8), dark);
  for (let i = 0; i < 8; i++) { // chamber flutes so the spin reads
    const a = (i + 0.5) / 8 * Math.PI * 2;
    add(drum, cbox(0.006, 0.006, -0.012, 0.044, 0.001), frame, Math.cos(a) * 0.0285, Math.sin(a) * 0.0285).rotation.z = a;
  }
  // grip (angled back)
  add(root, prof([[-0.075, 0.016], [-0.03, 0.016], [-0.042, -0.01], [-0.07, -0.1], [-0.078, -0.118],
    [-0.118, -0.112], [-0.11, -0.09], [-0.095, 0.0], [-0.09, 0.032], [-0.078, 0.034]], 0.034, 0.005), grip);
  add(root, cbox(0.04, 0.012, -0.124, -0.072, 0.003), dark, 0, -0.114).rotation.x = 0.14;
  guard(root, dark, -0.01, 0.012);
  add(root, prof([[-0.012, 0.012], [-0.004, 0.012], [-0.012, -0.012], [-0.018, -0.01]], 0.006, 0.001), dark);
  return { hammer, drum };
}

function buildSayo() {
  const root = new THREE.Group();
  const ax = 0.045, len = 0.36;
  const parts = revolverCore(root, { frame: 'blackSteel', dark: 'gunmetal', grip: 'bone', ax, len });
  // thin crimson strip on both grip faces
  for (const s of [-1, 1]) {
    glow(root, prof([[-0.08, 0.006], [-0.074, 0.006], [-0.096, -0.096], [-0.102, -0.096]], 0.002, 0), CRIMSON, 2.2, s * 0.0195);
  }
  return { root, muzzles: [marker(root, 0, ax, len + 0.01)], hammers: [parts.hammer], drums: [parts.drum] };
}

// ---- SAYONARA: akimbo oversized revolvers with engraved barrels
function buildSayonaraGun(side) {
  const root = new THREE.Group();
  const ax = 0.05, len = 0.41;
  const parts = revolverCore(root, { frame: 'silver', dark: 'gunmetal', grip: 'gunmetal', ax, len, slab: true });
  // blood-red sightline on the top rib, red grip accents
  glow(root, cbox(0.004, 0.003, 0.07, len - 0.03, 0), CRIMSON, 2.6, 0, ax + 0.03);
  for (const s of [-1, 1]) {
    glow(root, prof([[-0.08, 0.006], [-0.072, 0.006], [-0.094, -0.094], [-0.102, -0.094]], 0.002, 0), CRIMSON, 2.2, s * 0.0195);
  }
  glow(root, cyl(0.031, 0.031, 0.012, 0.02, 8), CRIMSON, 1.6, 0, ax - 0.002);
  // engraving plate on the barrel face that looks at the player
  const plate = add(root, new THREE.PlaneGeometry(0.3, 0.034),
    engraveMat('SAYONARA', { bg: ['#2a2b31', '#3c3e46', '#18181d'], ink: '#ece6de', glow: 0xff2a3a, glowK: 0.4 }),
    side * 0.0162, ax, 0.08 + 0.15);
  plate.rotation.y = side < 0 ? -Math.PI / 2 : Math.PI / 2;
  return { root, muzzle: marker(root, 0, ax, len + 0.01), ...parts };
}

// ---- Katana
function bladeProfile(len, w0, w1, sori, tipLen) {
  // returns [spine pts..., edge pts reversed] in (u, y): spine at y = curve, edge below
  const spine = [], edge = [], N = 6;
  for (let i = 0; i <= N; i++) {
    const t = i / N, u = t * (len - tipLen), c = sori * t * t;
    spine.push([u, c]);
    edge.push([u, c - (w0 + (w1 - w0) * t)]);
  }
  const cEnd = sori * 1.0;
  const tip = [len, cEnd + sori * 0.4];
  return { spine, edge, tip };
}

function buildKatana() {
  const root = new THREE.Group(), m = new THREE.Group();
  root.add(m); m.position.z = -0.09; // hand on the middle of the handle
  const len = 0.62, tipLen = 0.07;
  const { spine, edge, tip } = bladeProfile(len, 0.03, 0.025, 0.02, tipLen);
  const off = 0.009; // edge band width
  const body = [...spine, tip, ...edge.slice().reverse().map(([u, y], i, arr) => [u, y + off])];
  add(m, prof(body.map(([u, y]) => [u + 0.03, y]), 0.0075, 0.0028), 'blackSteel');
  const band = [...edge.map(([u, y]) => [u + 0.03, y + off + 0.001]), [tip[0] + 0.03, tip[1]], ...edge.slice().reverse().map(([u, y]) => [u + 0.03, y])];
  // kissaki edge returns up the tip
  add(m, prof(band, 0.004, 0.0012), 'edge');
  add(m, cbox(0.012, 0.036, 0.018, 0.04, 0.002), 'edge', 0, -0.014); // habaki
  // angular iron tsuba
  const ts = add(m, cyl(0.04, 0.04, 0.01, 0.018, 8, true), 'blackSteel', 0, -0.013);
  ts.scale.set(0.8, 1, 1);
  // obsidian wrapped handle + cord diamonds
  add(m, cyl(0.0145, 0.0155, -0.21, 0.01, 6, true), 'obsidian', 0, -0.013);
  for (let i = 0; i < 6; i++) {
    const u = -0.02 - i * 0.032;
    for (const s of [-1, 1]) {
      const d = add(m, new THREE.BoxGeometry(0.004, 0.012, 0.012), 'cord', s * 0.0128, -0.013, u);
      d.rotation.x = Math.PI / 4;
    }
    add(m, cbox(0.006, 0.033, u - 0.003, u + 0.003, 0.001), 'cord', 0, -0.013);
  }
  add(m, cyl(0.017, 0.016, -0.226, -0.208, 6, true), 'blackSteel', 0, -0.013); // kashira
  return { root, tip: marker(m, 0, tip[1], tip[0] + 0.03), base: marker(m, 0, -0.004, 0.5) };
}

// ---- Wave Blade: relic greatsword-katana
function buildWaveblade() {
  const root = new THREE.Group(), m = new THREE.Group();
  root.add(m); m.position.z = -0.1;
  const L = 0.7, u0 = 0.045;
  // blade body: wide spine (top), edge below
  const top = (u) => 0.018 + 0.012 * (u / L) ** 2;
  const bot = (u) => -0.052 + 0.022 * (u / L) + 0.012 * (u / L) ** 2;
  const body = [];
  const N = 7;
  for (let i = 0; i <= N; i++) { const u = (i / N) * (L - 0.1); body.push([u0 + u, top(u)]); }
  body.push([u0 + L, top(L) + 0.004]);
  const edgePts = [];
  for (let i = N; i >= 0; i--) { const u = (i / N) * (L - 0.1); edgePts.push([u0 + u, bot(u)]); }
  const inner = edgePts.map(([u, y]) => [u, y + 0.012]);
  // geometric cutouts along the spine
  const holes = [];
  for (let i = 0; i < 4; i++) {
    const c = u0 + 0.1 + i * 0.12, y = 0.0;
    holes.push([[c - 0.03, y - 0.004], [c + 0.025, y + 0.01], [c + 0.032, y - 0.002], [c - 0.022, y - 0.014]].reverse());
  }
  add(m, prof([...body, ...inner], 0.012, 0.004, holes), 'obsidian');
  // silver back edge
  add(m, prof([...body.map(([u, y]) => [u, y - 0.004]), ...body.slice().reverse().map(([u, y]) => [u, y + 0.0015])].slice(0, -1), 0.014, 0.002), 'edge');
  // glowing energy edge along the whole blade and up the tip
  const eb = [...edgePts.slice().reverse().map(([u, y]) => [u, y + 0.014]), [u0 + L, top(L) + 0.004], ...edgePts.map(([u, y]) => [u, y - 0.002])];
  glow(m, prof(eb.reverse(), 0.007, 0.0015), ICE, 1.6);
  // faceted wing crossguard
  const wing = [[0.04, 0.0], [0.022, 0.03], [0.09, 0.075], [0.03, 0.062], [0.05, 0.1], [-0.004, 0.05], [-0.014, 0.0],
    [-0.004, -0.06], [0.06, -0.125], [0.04, -0.085], [0.1, -0.105], [0.03, -0.045]];
  add(m, prof(wing, 0.024, 0.004), 'blackSteel');
  add(m, cbox(0.03, 0.05, -0.012, 0.02, 0.005), 'edge', 0, -0.016);
  glow(m, new THREE.OctahedronGeometry(0.01, 0), ICE, 2.2, 0, -0.016, 0.004).scale.set(1.8, 1, 1);
  // long two-hand grip + spike pommel
  add(m, cyl(0.014, 0.016, -0.25, -0.01, 6, true), 'blackSteel', 0, -0.014);
  for (let i = 0; i < 4; i++) add(m, cyl(0.0175, 0.0175, -0.05 - i * 0.055, -0.042 - i * 0.055, 6, true), 'edge', 0, -0.014);
  add(m, lathe([[0.0, -0.31], [0.016, -0.27], [0.02, -0.255], [0.0, -0.245]], 6), 'edge', 0, -0.014);
  return { root, tip: marker(m, 0, top(L), u0 + L), base: marker(m, 0, -0.01, u0 + L * 0.68) };
}

// ---- Gravecaller: gothic trench shotgun
function buildShotgun() {
  const root = new THREE.Group();
  const ax = 0.062;
  add(root, cbox(0.048, 0.06, -0.085, 0.085, 0.005), 'blackSteel', 0, 0.045);
  add(root, prof([[-0.07, 0.075], [0.07, 0.075], [0.08, 0.082], [-0.04, 0.085]], 0.02, 0.003), 'blackSteel'); // top ridge
  add(root, cyl(0.025, 0.025, 0.08, 0.33, 8, true), 'blackSteel', 0, ax);
  // heat shield sleeve with ember vents
  add(root, cyl(0.032, 0.032, 0.11, 0.29, 8, true), 'blackSteel', 0, ax);
  for (let i = 0; i < 4; i++) {
    const u = 0.13 + i * 0.042;
    add(root, cyl(0.035, 0.035, u - 0.004, u + 0.004, 8, true), 'bronze', 0, ax);
    for (const a of [Math.PI / 2 + 0.42, Math.PI / 2 + 1.2]) {
      const v = glow(root, cbox(0.0035, 0.009, u + 0.01, u + 0.032, 0.0008), AMBER, 1.5,
        Math.cos(a) * 0.0322, ax + Math.sin(a) * 0.0322);
      v.rotation.z = a - Math.PI / 2;
    }
  }
  add(root, cyl(0.034, 0.03, 0.31, 0.345, 8, true), 'blackSteel', 0, ax); // muzzle ring
  add(root, cyl(0.016, 0.016, 0.085, 0.3, 6), 'blackSteel', 0, 0.022); // mag tube
  const pump = new THREE.Group(); root.add(pump); // slides back on cycle
  add(pump, cyl(0.024, 0.024, 0.13, 0.25, 8, true), 'wood', 0, 0.022); // pump
  for (const u of [0.145, 0.235]) add(pump, cyl(0.026, 0.026, u - 0.005, u + 0.005, 8, true), 'bronze', 0, 0.022);
  // charred oak stock + pistol grip
  stock(add(root, prof([[-0.085, 0.074], [-0.3, 0.058], [-0.312, 0.05], [-0.312, -0.022], [-0.296, -0.028], [-0.13, 0.018], [-0.085, 0.022]], 0.034, 0.005), 'wood'));
  add(root, prof([[-0.088, 0.022], [-0.036, 0.022], [-0.046, -0.01], [-0.07, -0.096], [-0.106, -0.092], [-0.092, 0.0]], 0.034, 0.005), 'wood');
  stock(add(root, cbox(0.04, 0.07, -0.21, -0.196, 0.002), 'bronze', 0, 0.034));
  stock(add(root, cbox(0.04, 0.084, -0.322, -0.306, 0.002), 'bronze', 0, 0.014));
  add(root, cbox(0.04, 0.012, -0.11, -0.066, 0.003), 'bronze', 0, -0.098).rotation.x = 0.2;
  guard(root, 'blackSteel', 0.0, 0.016);
  return { root, muzzles: [marker(root, 0, ax, 0.35)], pump };
}

// ---- Rattler: compact boxy SMG with side magazine
function buildSmg() {
  const root = new THREE.Group();
  const ax = 0.05;
  add(root, cbox(0.042, 0.058, -0.09, 0.12, 0.005), 'slate', 0, 0.045);
  add(root, cbox(0.03, 0.012, -0.07, 0.11, 0.003), 'blackSteel', 0, 0.079); // top rail
  add(root, prof([[0.1, 0.085], [0.11, 0.085], [0.11, 0.1], [0.104, 0.1]], 0.006, 0.0015), 'blackSteel');
  add(root, prof([[-0.06, 0.085], [-0.04, 0.085], [-0.045, 0.098], [-0.06, 0.098]], 0.016, 0.002), 'blackSteel');
  // perforated shroud
  add(root, cyl(0.02, 0.02, 0.12, 0.25, 8, true), 'slate', 0, ax);
  for (let i = 0; i < 4; i++) for (const a of [Math.PI / 2, Math.PI / 2 + 0.8, Math.PI / 2 + 1.6]) {
    const u = 0.14 + i * 0.028;
    const h = add(root, cbox(0.006, 0.006, u, u + 0.012, 0.001), 'blackSteel', Math.cos(a) * 0.0195, ax + Math.sin(a) * 0.0195);
    h.rotation.z = a - Math.PI / 2;
  }
  add(root, cyl(0.022, 0.022, 0.245, 0.262, 8, true), 'blackSteel', 0, ax);
  add(root, cyl(0.009, 0.009, 0.26, 0.28, 6), 'blackSteel', 0, ax);
  // curved side magazine (sticks out to the left — visible in first person)
  add(root, cbox(0.02, 0.03, 0.02, 0.06, 0.003), 'blackSteel', -0.026, 0.05);
  const magG = prof([[0.0, 0], [0.036, 0], [0.052, 0.06], [0.08, 0.12], [0.058, 0.128], [0.03, 0.07], [0.012, 0.03]], 0.024, 0.003);
  magG.rotateZ(Math.PI / 2);
  add(root, magG, 'blackSteel', -0.034, 0.05, -0.022).rotation.z = 0.6;
  // cyan status strip
  glow(root, cbox(0.002, 0.004, -0.06, 0.06, 0), CYAN, 1.8, -0.0225, 0.062);
  glow(root, cbox(0.002, 0.004, 0.068, 0.082, 0), CYAN, 1.8, -0.0225, 0.062);
  // grip + folding stock
  add(root, prof([[-0.06, 0.018], [-0.022, 0.018], [-0.03, -0.01], [-0.052, -0.09], [-0.088, -0.09], [-0.072, 0.018]], 0.032, 0.004), 'slate');
  guard(root, 'blackSteel', 0.0, 0.018, 0.018);
  for (const s of [-1, 1]) seg(root, [s * 0.014, 0.06, -0.09], [s * 0.014, 0.05, -0.17], 0.006, 'blackSteel');
  add(root, cbox(0.036, 0.06, -0.182, -0.165, 0.003), 'blackSteel', 0, 0.035);
  // barrel-heat shell (mesh + material created by the viewmodel layer; slightly larger than the shroud)
  const heatGeo = cyl(0.0232, 0.0232, 0.118, 0.282, 8, true); heatGeo.translate(0, ax, 0);
  return { root, muzzles: [marker(root, 0, ax, 0.285)], heatGeo };
}

// ---- Iron Psalm: dark-fantasy assault rifle
function buildRifle() {
  const root = new THREE.Group();
  const ax = 0.058;
  add(root, prof([[-0.11, 0.03], [0.07, 0.03], [0.13, 0.04], [0.13, 0.085], [-0.11, 0.085]], 0.04, 0.005), 'blackSteel');
  add(root, prof([[-0.08, 0.035], [0.06, 0.035], [0.05, 0.012], [-0.05, 0.005]], 0.036, 0.004), 'gunmetal'); // lower
  // handguard with ribbed vents
  add(root, cbox(0.036, 0.042, 0.13, 0.33, 0.004), 'gunmetal', 0, ax);
  for (let i = 0; i < 6; i++) { const u = 0.15 + i * 0.03; add(root, cbox(0.042, 0.048, u, u + 0.008, 0.002), 'blackSteel', 0, ax); }
  add(root, cyl(0.009, 0.009, 0.33, 0.41, 6), 'blackSteel', 0, ax);
  add(root, cyl(0.015, 0.015, 0.4, 0.44, 6, true), 'blackSteel', 0, ax);
  // top rail with violet rune line
  add(root, cbox(0.02, 0.01, -0.09, 0.32, 0.002), 'blackSteel', 0, 0.09);
  glow(root, cbox(0.005, 0.003, -0.08, 0.31, 0), VIOLET, 2.2, 0, 0.0955);
  for (let i = 0; i < 9; i++) {
    const u = -0.06 + i * 0.044;
    glow(root, new THREE.OctahedronGeometry(0.0065, 0), VIOLET, 2.2, 0, 0.096, u).scale.set(1, 0.6, 1.6);
  }
  // triangular iron sights
  add(root, prof([[0.29, 0.095], [0.315, 0.095], [0.305, 0.125]], 0.006, 0.0015), 'blackSteel');
  add(root, prof([[-0.09, 0.095], [-0.05, 0.095], [-0.062, 0.122], [-0.068, 0.108], [-0.072, 0.108], [-0.078, 0.122]], 0.018, 0.002), 'blackSteel');
  // magazine, grip
  add(root, prof([[0.025, 0.012], [0.07, 0.012], [0.085, -0.07], [0.05, -0.078]], 0.026, 0.004), 'gunmetal');
  add(root, prof([[-0.06, 0.01], [-0.025, 0.01], [-0.036, -0.02], [-0.058, -0.095], [-0.092, -0.09], [-0.072, 0.01]], 0.032, 0.004), 'blackSteel');
  guard(root, 'blackSteel', 0.0, 0.01, 0.018);
  // skeletal stock with tarnished brass plates
  const stockPts = [[-0.11, 0.08], [-0.33, 0.07], [-0.335, -0.04], [-0.31, -0.045], [-0.2, 0.01], [-0.11, 0.035]];
  stock(add(root, prof(stockPts, 0.03, 0.004), 'blackSteel'));
  for (const s of [-1, 1]) {
    stock(add(root, prof([[-0.15, 0.065], [-0.3, 0.058], [-0.3, 0.0], [-0.21, 0.025], [-0.15, 0.04]], 0.002, 0), 'bronze', s * 0.0175));
  }
  stock(add(root, cbox(0.034, 0.12, -0.345, -0.33, 0.003), 'bronze', 0, 0.015));
  return { root, muzzles: [marker(root, 0, ax, 0.445)] };
}

// ---- Ossuary: twin-barrel HMG with skull magazine
function buildSkullMg() {
  const root = new THREE.Group();
  const ax = 0.062;
  add(root, cbox(0.072, 0.08, -0.12, 0.12, 0.006), 'blackSteel', 0, 0.05);
  add(root, prof([[-0.11, 0.09], [0.1, 0.09], [0.12, 0.1], [0.06, 0.118], [-0.09, 0.118]], 0.06, 0.005), 'gunmetal'); // top cover
  add(root, prof([[-0.04, 0.12], [-0.02, 0.15], [0.06, 0.15], [0.08, 0.12], [0.065, 0.12], [0.05, 0.138], [-0.006, 0.138], [-0.02, 0.12]], 0.012, 0.003), 'blackSteel'); // carry handle
  // twin barrels + clamps
  add(root, cbox(0.07, 0.05, 0.12, 0.19, 0.005), 'gunmetal', 0, ax);
  for (const s of [-1, 1]) {
    add(root, cyl(0.014, 0.014, 0.19, 0.44, 6, true), 'blackSteel', s * 0.019, ax);
    add(root, cyl(0.018, 0.018, 0.43, 0.46, 6, true), 'gunmetal', s * 0.019, ax);
  }
  for (const u of [0.27, 0.37]) add(root, cbox(0.074, 0.036, u, u + 0.018, 0.004), 'gunmetal', 0, ax);
  // grip, spade-ish stock
  add(root, prof([[-0.07, 0.012], [-0.03, 0.012], [-0.04, -0.02], [-0.062, -0.1], [-0.098, -0.095], [-0.08, 0.012]], 0.036, 0.005), 'blackSteel');
  stock(add(root, prof([[-0.12, 0.085], [-0.25, 0.075], [-0.26, -0.01], [-0.22, -0.01], [-0.12, 0.03]], 0.036, 0.005), 'gunmetal'));
  guard(root, 'blackSteel', 0.0, 0.012, 0.019);
  // skull magazine on the left side, face turned toward the player
  const sk = new THREE.Group();
  sk.position.set(-0.075, 0.04, -0.02); sk.rotation.y = 0.6; sk.scale.setScalar(1.15); root.add(sk);
  const cr = add(sk, new THREE.IcosahedronGeometry(0.042, 1), 'bone', 0.004, 0.01, 0);
  cr.scale.set(0.9, 0.92, 1.08);
  add(sk, cbox(0.05, 0.03, -0.03, 0.03, 0.006), 'bone', -0.004, -0.024); // maxilla
  add(sk, cbox(0.042, 0.018, -0.024, 0.024, 0.005), 'bone', 0.002, -0.046); // jaw
  add(sk, cbox(0.046, 0.003, -0.022, 0.022, 0), 'blackSteel', 0.0, -0.037);
  for (const s of [-1, 1]) {
    const so = add(sk, new THREE.OctahedronGeometry(0.016, 0), 'blackSteel', -0.034, 0.002, s * 0.017);
    so.scale.set(0.5, 0.85, 1);
    glow(sk, new THREE.OctahedronGeometry(0.012, 0), PURPLE, 2.6, -0.039, 0.002, s * 0.017).scale.set(0.45, 0.8, 1);
  }
  add(sk, new THREE.TetrahedronGeometry(0.008, 0), 'blackSteel', -0.036, -0.018, 0);
  add(root, cbox(0.02, 0.03, -0.04, 0.0, 0.003), 'gunmetal', -0.04, 0.05); // feed chute
  // violet veins into the breech
  const veins = [
    [[-0.05, 0.072, 0.0], [-0.037, 0.075, 0.03], [-0.037, 0.06, 0.06], [-0.037, 0.068, 0.1]],
    [[-0.05, 0.03, 0.01], [-0.037, 0.028, 0.045], [-0.037, 0.04, 0.08]],
  ];
  for (const v of veins) for (let i = 0; i < v.length - 1; i++) {
    const s = seg(root, v[i], v[i + 1], 0.0025, mat('glow'));
    tint(s.geometry, VIOLET, 2.0);
  }
  const heatGeo = mergeGeometries([-1, 1].map((s) => cyl(0.0165, 0.0165, 0.19, 0.465, 6, true).translate(s * 0.019, ax, 0)));
  return { root, muzzles: [marker(root, 0, ax, 0.465)], heatGeo };
}

// ---- Dragonmaw: flamethrower
function buildFlamer() {
  const root = new THREE.Group();
  const ax = 0.06;
  add(root, cbox(0.05, 0.06, -0.1, 0.11, 0.005), 'blackSteel', 0, 0.05);
  add(root, cyl(0.017, 0.017, 0.1, 0.29, 8), 'blackSteel', 0, ax);
  for (const u of [0.14, 0.2, 0.26]) add(root, cyl(0.021, 0.021, u - 0.006, u + 0.006, 8, true), 'bronze', 0, ax);
  // iron dragon maw nozzle (authored at 1:1, scaled up about its base)
  const maw = new THREE.Group(), MK = 1.65, P = new THREE.Vector3(0, ax, -0.29);
  maw.scale.setScalar(MK); maw.position.copy(P).multiplyScalar(1 - MK); root.add(maw);
  add(maw, lathe([[0.019, 0.285], [0.025, 0.305], [0.03, 0.33], [0.022, 0.336]], 8), 'blackSteel', 0, ax);
  // upper jaw / snout with brow ridge, open lower jaw
  add(maw, prof([[0.29, 0.018], [0.31, 0.036], [0.34, 0.046], [0.36, 0.036], [0.44, 0.03], [0.452, 0.019], [0.43, 0.01], [0.33, 0.008]], 0.05, 0.006), 'blackSteel', 0, ax);
  add(maw, prof([[0.3, -0.01], [0.33, -0.02], [0.41, -0.058], [0.418, -0.072], [0.4, -0.072], [0.33, -0.038], [0.3, -0.026]], 0.044, 0.005), 'blackSteel', 0, ax);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) { // teeth
      const ut = 0.42 - i * 0.025, ul = 0.405 - i * 0.025;
      add(maw, new THREE.ConeGeometry(0.0045, 0.018, 4), 'bronze', s * 0.018, ax + 0.002, ut).rotation.x = Math.PI;
      add(maw, new THREE.ConeGeometry(0.004, 0.014, 4), 'bronze', s * 0.016, ax - 0.016 - (ul - 0.33) * 0.475, ul);
    }
    const h = add(maw, new THREE.ConeGeometry(0.008, 0.065, 4), 'bronze', s * 0.018, ax + 0.05, 0.315); // horns
    h.rotation.set(-1.2, 0, -s * 0.35);
    glow(maw, new THREE.OctahedronGeometry(0.0045, 0), FLAME, 3, s * 0.0262, ax + 0.03, 0.352); // eyes
    glow(maw, cbox(0.004, 0.003, 0.425, 0.44, 0), FLAME, 2.4, s * 0.008, ax + 0.031); // nostrils
  }
  // molten pilot-flame core, visible between the jaws, tongue licking past the snout
  // (kept as its own group: the viewmodel layer flickers it as a pilot light)
  const pilot = new THREE.Group(); pilot.position.set(0, ax - 0.018, -0.39); maw.add(pilot);
  glow(pilot, new THREE.OctahedronGeometry(0.02, 0), FLAME, 2.2).scale.set(2.0, 1.1, 2.4);
  glow(pilot, new THREE.OctahedronGeometry(0.01, 0), 0xffe08a, 3.0, 0, 0, 0.02).scale.set(1.7, 1.2, 2.6);
  const tongue = glow(pilot, new THREE.ConeGeometry(0.014, 0.06, 5), FLAME, 2.2, 0, -0.002, 0.07);
  tongue.rotation.x = -Math.PI / 2;
  for (let i = 0; i < 3; i++) glow(root, cbox(0.002, 0.026, 0.0 + i * 0.03, 0.012 + i * 0.03, 0), AMBER, 1.6, -0.0262, 0.05); // heat vents
  // corroded copper tank underneath
  add(root, cyl(0.036, 0.036, 0.02, 0.24, 8, true), 'copper', 0, -0.03);
  add(root, cyl(0.03, 0.036, 0.24, 0.258, 8, true), 'copper', 0, -0.03);
  add(root, cyl(0.036, 0.028, 0.002, 0.02, 8, true), 'copper', 0, -0.03);
  for (const u of [0.06, 0.2]) add(root, cyl(0.0385, 0.0385, u - 0.007, u + 0.007, 8, true), 'bronze', 0, -0.03);
  seg(root, [-0.012, -0.0, 0.25], [-0.012, 0.045, 0.29], 0.008, 'copper');
  const gauge = add(root, new THREE.CylinderGeometry(0.012, 0.012, 0.008, 8), 'bronze', -0.038, -0.03, 0.13);
  gauge.rotation.z = Math.PI / 2;
  glow(root, new THREE.CircleGeometry(0.009, 8), AMBER, 1.6, -0.0425, -0.03, 0.13).rotation.y = -Math.PI / 2;
  // grip + stub stock
  add(root, prof([[-0.06, 0.02], [-0.024, 0.02], [-0.034, -0.01], [-0.054, -0.09], [-0.09, -0.088], [-0.072, 0.02]], 0.034, 0.004), 'blackSteel');
  stock(add(root, prof([[-0.1, 0.075], [-0.22, 0.062], [-0.23, 0.01], [-0.12, 0.03]], 0.026, 0.004), 'blackSteel'));
  guard(root, 'blackSteel', 0.0, 0.02, 0.018);
  // nozzle-glow shell over the dragon's snout ring (layer-owned material, lit while firing)
  const heatGeo = lathe([[0.0205, 0.283], [0.0265, 0.305], [0.0315, 0.33], [0.0235, 0.338]], 8).translate(0, ax, 0);
  return { root, muzzles: [marker(maw, 0, ax - 0.02, 0.49)], heatGeo, heatAt: maw, pilot, tongue };
}

// ---- Victoria: masterwork assault rifle with engraved receiver
function buildVictoria() {
  const root = new THREE.Group();
  const ax = 0.06, rw = 0.044;
  add(root, prof([[-0.12, 0.028], [0.11, 0.028], [0.15, 0.04], [0.15, 0.09], [0.12, 0.096], [-0.1, 0.096], [-0.12, 0.088]], rw, 0.005), 'obsidian');
  add(root, prof([[-0.09, 0.032], [0.09, 0.032], [0.075, 0.006], [-0.06, 0.0]], rw - 0.006, 0.004), 'bronze');
  // engraving: backing + plate on the left (camera-facing) side
  add(root, cbox(0.004, 0.044, -0.105, 0.125, 0.0015), 'bronze', -rw / 2 - 0.002, 0.062);
  const plate = add(root, new THREE.PlaneGeometry(0.222, 0.036),
    engraveMat('VICTORIA', { bg: ['#1e1c23', '#2e2b33', '#121116'], ink: '#f2d28a', glow: 0xffc860, glowK: 1.25 }),
    -rw / 2 - 0.0043, 0.062, 0.01);
  plate.rotation.y = -Math.PI / 2;
  // fluted shroud
  add(root, fluted(0.027, 0.0215, 10, 0.15, 0.43), 'obsidian', 0, ax);
  for (const u of [0.15, 0.29, 0.43]) add(root, cyl(0.0285, 0.0285, u - 0.007, u + 0.007, 10), 'bronze', 0, ax);
  add(root, cyl(0.009, 0.009, 0.43, 0.48, 6), 'bronze', 0, ax);
  add(root, cyl(0.017, 0.017, 0.47, 0.515, 6, true), 'obsidian', 0, ax);
  glow(root, cyl(0.0175, 0.0175, 0.488, 0.494, 6, true), CRIMSON, 2.2, 0, ax);
  // energy channels: pale-gold along the shroud, crimson along receiver & stock
  for (const a of [Math.PI / 2, Math.PI / 2 + 0.9]) {
    const c = glow(root, cbox(0.005, 0.004, 0.165, 0.415, 0), GOLD, 1.8, Math.cos(a) * 0.0235, ax + Math.sin(a) * 0.0235);
    c.rotation.z = a;
  }
  glow(root, cbox(0.0025, 0.003, -0.1, 0.13, 0), CRIMSON, 2.4, -rw / 2 - 0.0035, 0.035);
  // top rail + low sight with crimson lens
  add(root, cbox(0.022, 0.01, -0.09, 0.14, 0.002), 'bronze', 0, 0.101);
  glow(root, cbox(0.003, 0.002, -0.08, 0.13, 0), GOLD, 2.4, 0, 0.1065);
  add(root, prof([[-0.04, 0.106], [0.03, 0.106], [0.02, 0.13], [-0.03, 0.13]], 0.03, 0.004), 'obsidian');
  glow(root, new THREE.CircleGeometry(0.008, 6), CRIMSON, 2.5, 0, 0.118, -0.0415).rotation.y = Math.PI;
  // magazine, grip
  add(root, prof([[0.03, 0.006], [0.075, 0.006], [0.095, -0.075], [0.055, -0.085]], 0.028, 0.004), 'obsidian');
  add(root, cbox(0.032, 0.008, 0.05, 0.098, 0.002), 'bronze', 0, -0.082).rotation.x = -0.22;
  add(root, prof([[-0.062, 0.01], [-0.026, 0.01], [-0.036, -0.02], [-0.058, -0.095], [-0.094, -0.09], [-0.074, 0.01]], 0.032, 0.004), 'obsidian');
  guard(root, 'bronze', 0.0, 0.006, 0.018);
  // stock
  stock(add(root, prof([[-0.12, 0.088], [-0.34, 0.075], [-0.345, -0.035], [-0.32, -0.04], [-0.2, 0.012], [-0.12, 0.03]], 0.03, 0.004), 'obsidian'));
  for (const s of [-1, 1]) stock(glow(root, prof([[-0.14, 0.064], [-0.3, 0.054], [-0.3, 0.049], [-0.14, 0.059]], 0.002, 0), CRIMSON, 2.2, s * 0.0168));
  stock(add(root, cbox(0.034, 0.12, -0.355, -0.34, 0.003), 'bronze', 0, 0.018));
  return { root, muzzles: [marker(root, 0, ax, 0.52)] };
}

// ================================================================= assembly
// Global hold adjustment: keep weapons in the lower-right corner, barrels nearly parallel to the view,
// so nothing crowds the crosshair. (Engravings still read: the left flank is visible through perspective.)
const HOLD = { dx: 0.2, dy: -0.07, yawK: 0.12, scaleK: 0.72 };
// hold poses (camera space)
const GUN_POSE = { // p = hand position, r = base rotation (yawed in to show the left flank), s = scale
  sayo:    { p: [0.3, -0.34, -0.6], r: [0.1, 0.28, -0.12], s: 1.75 },
  shotgun: { p: [0.31, -0.28, -0.6], r: [0.06, 0.3, -0.1], s: 1.45 },
  smg:     { p: [0.3, -0.27, -0.58], r: [0.06, 0.3, -0.1], s: 1.45 },
  rifle:   { p: [0.31, -0.28, -0.6], r: [0.06, 0.32, -0.1], s: 1.45 },
  skullmg: { p: [0.32, -0.29, -0.62], r: [0.06, 0.3, -0.1], s: 1.45 },
  flamer:  { p: [0.31, -0.28, -0.6], r: [0.06, 0.3, -0.1], s: 1.45 },
  victoria:{ p: [0.31, -0.28, -0.6], r: [0.06, 0.34, -0.1], s: 1.45 },
};
const BUILDERS = { sayo: buildSayo, shotgun: buildShotgun, smg: buildSmg, rifle: buildRifle, skullmg: buildSkullMg, flamer: buildFlamer, victoria: buildVictoria };

// Orientation for a blade held in the right hand: point up-forward-left, flat of the
// blade turned toward the eye (then twisted by `twist` so the bright edge reads).
function bladeHold(twist) {
  const d = new THREE.Vector3(0.05, 0.8, -0.6).normalize();          // blade direction (model -Z): up-forward, no lean into the centre
  const toEye = new THREE.Vector3(-0.3, 0.33, 0.45).normalize();
  const X = toEye.sub(d.clone().multiplyScalar(toEye.dot(d))).normalize().applyAxisAngle(d, twist);
  const Z = d.clone().negate(), Y = new THREE.Vector3().crossVectors(Z, X);
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
}

// Merge every static mesh under `root` into one mesh per material (draw calls: ~30 -> ~5 per weapon).
// Sub-trees in `keep` (animated parts) are skipped here and merged on their own.
const _inv = new THREE.Matrix4(), _m = new THREE.Matrix4();
function mergeStatic(root, keep = []) {
  root.updateMatrixWorld(true);
  _inv.copy(root.matrixWorld).invert();
  const byMat = new Map();
  const walk = (node) => {
    for (const c of node.children) {
      if (keep.includes(c)) continue;
      if (c.isMesh) { if (!byMat.has(c.material)) byMat.set(c.material, []); byMat.get(c.material).push(c); }
      walk(c);
    }
  };
  walk(root);
  for (const [material, meshes] of byMat) {
    if (meshes.length < 2) continue;
    const geos = meshes.map((o) => {
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      if (!material.map) g.deleteAttribute('uv');
      return g.applyMatrix4(_m.multiplyMatrices(_inv, o.matrixWorld));
    });
    const merged = mergeGeometries(geos);
    if (!merged) continue;   // attribute mismatch: leave as-is
    for (const o of meshes) o.removeFromParent();
    root.add(new THREE.Mesh(merged, material));
  }
}
/** Merge a weapon root, keeping the animated parts (arrays of Object3D) as separately merged groups. */
function mergeWeapon(root, parts) {
  const keep = parts.filter(Boolean);
  mergeStatic(root, keep);
  for (const k of keep) mergeStatic(k);
}

export function buildViewmodel(id) {
  const group = new THREE.Group();
  group.name = `vm-${id}`;
  if (id === 'sayonara') {
    const hands = [], muzzles = [], hammers = [], drums = [];
    for (const side of [1, -1]) { // left gun shows its +X face, right gun its -X face
      const { root, muzzle, hammer, drum } = buildSayonaraGun(side);
      mergeWeapon(root, [hammer, drum]); hammers.push(hammer); drums.push(drum);
      const h = new THREE.Group(); h.add(root);
      root.scale.setScalar(1.6 * HOLD.scaleK);
      h.position.set(-side * (0.31 + HOLD.dx), -0.33 + HOLD.dy, -0.6);
      h.rotation.set(0.1, -side * 0.26 * HOLD.yawK, side * 0.12);
      group.add(h); hands.push(h); muzzles.push(muzzle);
    }
    return { group, muzzles, kind: 'gun', pivot: group, hands, hammers, drums };
  }
  if (id === 'katana' || id === 'waveblade') {
    const { root, tip, base } = id === 'katana' ? buildKatana() : buildWaveblade();
    mergeWeapon(root, []);
    const pivot = new THREE.Group(); pivot.add(root);
    // blade up-and-forward, leaning toward the centre, edge facing away
    root.scale.setScalar((id === 'katana' ? 1.3 : 1.1) * HOLD.scaleK);
    pivot.quaternion.copy(bladeHold(id === 'katana' ? 0.45 : 0.3));
    group.position.set(0.3 + HOLD.dx, -0.38 + HOLD.dy, -0.5);
    group.add(pivot);
    return { group, muzzles: [tip], kind: 'blade', pivot, tip, base };
  }
  const b = BUILDERS[id];
  if (!b) throw new Error(`unknown viewmodel id: ${id}`);
  const built = b(), { root, muzzles } = built;
  mergeWeapon(root, [...(built.hammers ?? []), ...(built.drums ?? []), built.pump, built.pilot]);
  const pose = GUN_POSE[id];
  const pivot = new THREE.Group(); pivot.add(root);
  group.position.set(pose.p[0] + HOLD.dx, pose.p[1] + HOLD.dy, pose.p[2]);
  pivot.rotation.set(pose.r[0], pose.r[1] * HOLD.yawK, pose.r[2]); root.scale.setScalar(pose.s * HOLD.scaleK);
  group.add(pivot);
  return { group, muzzles, kind: 'gun', pivot, hammers: built.hammers, drums: built.drums, pump: built.pump,
    heatGeo: built.heatGeo, heatAt: built.heatAt ?? root, pilot: built.pilot, tongue: built.tongue };
}
