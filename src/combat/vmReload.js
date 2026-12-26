// Reloading, as the hands do it. combat/reload.js owns the rounds and the clock; this file only plays the part that belongs to the weapon:
//   mag    the magazine (or drum, belt, box, vial, power cell) comes out in the left hand, goes out of sight, a full one comes back and is slammed home
//   shells one round after another out of the dark into the gate
//   drum   a revolver: the cylinder swings out, the cases fall, a loader brings the next, a flick of the wrist shuts it
//   pair   SAYONARA: no hand is free, so the pistols load each other
// A Condemned weapon does it in a way of its own (OWN). Models have no separate magazine, so the piece is cut out of the body here, once per model: the triangles
// whose middle lies inside a polygon of the side view move to a mesh of their own over the same vertices (no copies, so skins and growths go on working).
// Everything is in the space of the gun model: forward -Z, up +Y, the left flank (the one you see) -X. No allocation per frame.
import * as THREE from 'three';
import { resetPairReload } from './pairGrip.js';
import { basis, fingerQuats, FINGERS } from './vmArms.js';

const V = THREE.Vector3, Q = THREE.Quaternion;
const c01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x), sm = (x) => x * x * (3 - 2 * x), seg = (k, a, b) => sm(c01((k - a) / (b - a))), bump = (k, a, b) => Math.sin(Math.PI * c01((k - a) / (b - a))), hump = (k, c, w) => Math.exp(-(((k - c) / w) ** 2)), arc = (e) => 6.75 * e * e * (1 - e);   // arc: nothing at the well, widest two thirds of the way out
const box = (z0, z1, y0, y1) => [[z0, y0], [z1, y0], [z1, y1], [z0, y1]];

// part: name of a node of the model, or poly: its outline in the side view [z, y]. out: which way it leaves. hold: wrist from its middle. tilt: how far the flank turns to the eye
const MAG = { s: 'mag', out: [0, -0.34, 0.06], hold: [-0.05, -0.035, 0.085], tilt: 1 };
export const RELOADS = {
  smg: { ...MAG, part: 'mag', drop: true }, victoria: { ...MAG, part: 'mag' }, vesper: { ...MAG, part: 'mag', drop: true }, midwife: { ...MAG, poly: box(-0.255, -0.2, -0.21, -0.001) }, locust: { ...MAG, part: 'mag', drop: true }, digger: { ...MAG, part: 'mag' },
  absolver: { ...MAG, poly: [[-0.11, -0.005], [-0.045, -0.015], [-0.06, -0.135], [-0.135, -0.12]] }, widow: { ...MAG, poly: [[-0.105, -0.01], [-0.03, -0.02], [-0.045, -0.13], [-0.12, -0.115]] },
  stormcrow: { ...MAG, poly: [[-0.165, -0.02], [-0.23, -0.02], [-0.21, -0.11], [-0.13, -0.085]] }, autodafe: { ...MAG, poly: box(-0.07, -0.038, -0.075, 0.03) }, rifle: { ...MAG, poly: box(-0.21, -0.09, -0.022, 0) },
  sunday: { ...MAG, poly: box(-0.125, -0.04, -0.115, 0.045), out: [-0.12, -0.32, 0.05], heavy: true }, skullmg: { ...MAG, poly: box(-0.185, -0.075, -0.13, -0.002), heavy: true }, beam: { ...MAG, poly: box(-0.195, -0.1, -0.16, -0.115), heavy: true },
  organ: { ...MAG, poly: box(-0.2, -0.135, -0.13, 0.09), out: [-0.26, -0.24, 0.08], heavy: true }, pallbearer: { ...MAG, poly: box(-0.315, -0.035, -0.022, 0.071), out: [-0.24, -0.28, 0.1], heavy: true, side: -1 }, martyr: { ...MAG, poly: box(-0.045, 0.052, 0.016, 0.044), out: [-0.24, -0.14, 0.12] },
  crossbow: { ...MAG, part: 'quarrel', out: [-0.16, -0.26, 0.12], tilt: 0.6, gone: true }, harpoon: { ...MAG, part: 'lance', out: [-0.16, -0.3, 0.08], hold: [-0.05, -0.04, 0.15], tilt: 0.7, gone: true }, rail: { ...MAG, part: 'spear', out: [-0.16, -0.3, 0.1], hold: [-0.05, -0.04, 0.2], tilt: 0.6, gone: true },
  shotgun: { s: 'shells', gate: [0, 0.005, -0.13], tilt: 1 }, cinder: { s: 'shells', gate: [-0.012, 0.03, -0.08], tilt: 0.7 }, butcher: { s: 'shells', gate: [0, 0.01, -0.1], tilt: 1 }, doomsday: { s: 'shells', gate: [-0.01, 0.075, -0.02], tilt: 0.55, big: 2.4, one: true },
  sayo: { s: 'drum', poly: box(-0.11, -0.04, -0.015, 0.03) }, hexnail: { s: 'drum', part: 'cylinder' }, carillon: { s: 'drum', part: 'cylinder' }, runecannon: { s: 'drum', poly: box(-0.124, -0.044, 0.023, 0.079), big: 1.5 },
  censer: { s: 'shake' }, sayonara: { s: 'pair' },
};
// the Condemned: which weapon breaks the rule and how
const OWN = { carillon: 'toll', skullmg: 'bite', autodafe: 'ash', doomsday: 'gulp', organ: 'tongue', victoria: 'handed', sayonara: 'kiss' };

/** What drives a gun that is alive itself; its own names the way it reloads. */
export const rigOf = (cur) => (cur?.glb?.mag?.parent ?? cur?.rl?.root)?.userData.rig ?? null;

const cuts = new Map();
/** Triangles of `mesh` whose middle is inside the polygon (root space, side view): [the rest, the piece] as index arrays, or null. */
function split(mesh, toRoot, poly) {
  const g = mesh.geometry, P = g.attributes.position, I = g.index; if (!P || !I) return null;
  const n = P.count, z = new Float32Array(n), y = new Float32Array(n), v = new V(); for (let i = 0; i < n; i++) { v.fromBufferAttribute(P, i).applyMatrix4(toRoot); z[i] = v.z; y[i] = v.y; }
  const inside = (a, b) => { let r = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if (yi > b !== yj > b && a < (xj - xi) * (b - yi) / (yj - yi) + xi) r = !r; } return r; };
  const T = n > 65535 ? Uint32Array : Uint16Array, rest = [], cut = [];
  for (let i = 0; i < I.count; i += 3) { const a = I.getX(i), b = I.getX(i + 1), c = I.getX(i + 2); (inside((z[a] + z[b] + z[c]) / 3, (y[a] + y[b] + y[c]) / 3) ? cut : rest).push(a, b, c); }
  if (!cut.length) return null;
  const mk = (idx) => { const q = new THREE.BufferGeometry(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setIndex(new THREE.BufferAttribute(new T(idx), 1)); q.boundingSphere = g.boundingSphere; q.boundingBox = g.boundingBox; return q; };
  return [mk(rest), mk(cut)];
}

/** Once per viewmodel, before it is dressed: finds or cuts the moving piece and puts it on a pivot in its own middle. */
export function prepare(cur, id) {
  const R = RELOADS[id]; if (!R || !cur.glb || cur.hands) return;
  const root = cur.pivot.children[0]; root.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), m = new THREE.Matrix4(), bb = new THREE.Box3(), b1 = new THREE.Box3(), v = new V();
  const list = [];
  if (R.part) { const o = R.part === 'mag' ? cur.glb.mag : R.part === 'quarrel' ? cur.quarrel : cur.parts?.[R.part] ?? root.getObjectByName(R.part); if (o) list.push(o); }
  else if (R.poly) {
    const meshes = []; root.traverse((o) => { if (o.isMesh && !o.userData.noSkin) meshes.push(o); });
    meshes.forEach((o, i) => {
      const key = `${id}|${i}`; if (!cuts.has(key)) cuts.set(key, split(o, m.multiplyMatrices(inv, o.matrixWorld), R.poly)); const c = cuts.get(key); if (!c) return;
      o.geometry = c[0]; const p = new THREE.Mesh(c[1], o.material); p.name = `${o.name}_piece`; p.frustumCulled = o.frustumCulled; p.position.copy(o.position); p.quaternion.copy(o.quaternion); p.scale.copy(o.scale); o.parent.add(p); p.updateMatrixWorld(true); list.push(p);
    });
  }
  const L = { root, R, piece: null, c: new V(), at: new V() };
  if (list.length) {
    for (const o of list) o.traverse((q) => { if (!q.isMesh) return; const P = q.geometry.attributes.position, I = q.geometry.index, M = m.multiplyMatrices(inv, q.matrixWorld); for (let i = 0; i < (I ? I.count : P.count); i += 7) bb.expandByPoint(v.fromBufferAttribute(P, I ? I.getX(i) : i).applyMatrix4(M)); });
    bb.getCenter(L.c); const g = new THREE.Group(); g.name = 'reload-piece'; g.position.copy(L.c); 
    if (R.part) { const o = list[0]; L.node = o; L.p0 = o.position.clone(); L.q0 = o.quaternion.clone(); L.piece = null; }   // a node of the model keeps its place in the tree: others animate it too
    else { root.add(g); g.updateMatrixWorld(true); for (const o of list) g.attach(o); L.piece = g; L.p0 = L.c.clone(); L.q0 = new Q(); L.node = g; }
    L.size = bb.getSize(new V());
  } else if (R.s === 'drum' && cur.drums?.[0]) { L.node = cur.drums[0]; L.p0 = L.node.position.clone(); L.q0 = L.node.quaternion.clone(); }
  if (R.s === 'drum' && !list.length && !L.node) return;
  cur.rl = L;
}

function shellMesh(k) {   // one round: black hull with a brass foot
  const g = new THREE.Group(), hull = new THREE.Mesh(new THREE.CylinderGeometry(0.0075 * k, 0.0075 * k, 0.034 * k, 12).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x4a0a0e, roughness: 0.55, metalness: 0.1 })), foot = new THREE.Mesh(new THREE.CylinderGeometry(0.0082 * k, 0.0082 * k, 0.011 * k, 12).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x8a6a3a, roughness: 0.32, metalness: 1 }));
  foot.position.z = 0.019 * k; g.add(hull, foot); return g;
}
function loaderMesh(k, n) {   // a ring of rounds held by their feet
  const g = new THREE.Group(), brass = new THREE.MeshStandardMaterial({ color: 0x9a7440, roughness: 0.3, metalness: 1 }), lead = new THREE.MeshStandardMaterial({ color: 0x3a3436, roughness: 0.5, metalness: 0.7 }), steel = new THREE.MeshStandardMaterial({ color: 0x1c1a1c, roughness: 0.42, metalness: 0.8 });
  const cs = new THREE.CylinderGeometry(0.0052 * k, 0.0052 * k, 0.026 * k, 10).rotateX(Math.PI / 2), tip = new THREE.SphereGeometry(0.0052 * k, 10, 6).scale(1, 1, 1.5);
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, x = Math.cos(a) * 0.0155 * k, y = Math.sin(a) * 0.0155 * k, c = new THREE.Mesh(cs, brass), t = new THREE.Mesh(tip, lead); c.position.set(x, y, 0); t.position.set(x, y, -0.013 * k); g.add(c, t); }
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.0235 * k, 0.0235 * k, 0.007 * k, 20).rotateX(Math.PI / 2), steel), knob = new THREE.Mesh(new THREE.CylinderGeometry(0.008 * k, 0.0095 * k, 0.018 * k, 12).rotateX(Math.PI / 2), steel); plate.position.z = 0.014 * k; knob.position.z = 0.025 * k; g.add(plate, knob); return g;
}

const GRAB = { f: [0.25, 0.25, -0.93], b: [-0.95, 0.15, -0.25] }, FEED = { f: [0.62, 0.42, -0.66], b: [-0.6, -0.7, -0.38] };
const PINCH = new V(0.066, 0.05, -0.062);   // from the wrist to what the fingers hold
const NP = 28;
export function makeReload(scene, env) {
  // The gun does not take a pose and wait for the hand: the pose is a wish (P), the gun follows it with its weight (B, a spring a little short of damped), and every pull and push of the hand is part of the wish.
  const P = new Float64Array(6), B = new Float64Array(6), BV = new Float64Array(6); let body = null;
  const weigh = (dt, w, z) => { const n = Math.max(1, Math.ceil(dt * 240)), h = dt / n; let e = 0; for (let j = 0; j < n; j++) for (let i = 0; i < 6; i++) { BV[i] += ((P[i] - B[i]) * w * w - 2 * z * w * BV[i]) * h; B[i] += BV[i] * h; } for (let i = 0; i < 6; i++) e = Math.max(e, Math.abs(B[i]) + Math.abs(BV[i]) * 0.02); return e; };
  const lay = (g) => { g.position.x += B[0]; g.position.y += B[1]; g.position.z += B[2]; g.rotation.x += B[3]; g.rotation.y += B[4]; g.rotation.z += B[5]; };
  const still = () => { P.fill(0); B.fill(0); BV.fill(0); body = null; };
  const wrist = new Q(), bend = new THREE.Euler();
  const S = { on: false, id: null, cur: null, k: 0, T: 1, tail: 0, jam: 0, n: 1, own: null, w: 0, seen: 0, m: 0 };
  const rq = new Q(), grabQ = new Q(), feedQ = new Q(), M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), hp = new V(), hq = new Q(), sc = new V(), wp = new V(), off = new V(), rot = new THREE.Euler(), hand = new V(), home = new V(), homeQ = new Q(), v = new V(), w3 = new V();
  grabQ.setFromRotationMatrix(basis(new V(...GRAB.f), new V(...GRAB.b), M)); feedQ.setFromRotationMatrix(basis(new V(...FEED.f), new V(...FEED.b), M));
  const fist = fingerQuats('fist', { thumb: [0, -0.1, 0], point: [-0.35, -0.35, -0.1], middle: [-0.3, -0.35, -0.1], ring: [-0.25, -0.3, -0.1], pink: [-0.2, -0.25, 0] }, 'L');
  const pinch = fingerQuats('fist', { thumb: [0, 0, 0], point: [-0.15, -0.35, 0], middle: [-0.1, -0.25, 0], ring: [0.05, 0, 0], pink: [0.1, 0, 0] }, 'L');
  // embers and ash for those who load without hands: normal blending, dark, they never whiten the screen
  const pos = new Float32Array(NP * 3).fill(9), col = new Float32Array(NP * 3), pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); pg.setAttribute('color', new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage));
  const pts = new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.008, vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false })); pts.material.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\n vec2 fl = gl_PointCoord - 0.5; if (dot(fl, fl) + 0.10 * sin(fl.x * 9.0 + fl.y * 5.0) > 0.17) discard;"); }; pts.frustumCulled = false; pts.visible = false; scene.add(pts);
  const mote = Array.from({ length: NP }, () => ({ t: 9, L: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, c: 0 })); let nm = 0;
  const spark = (p, vx, vy, vz, L, hot) => { const m = mote[nm]; nm = (nm + 1) % NP; m.t = 0; m.L = L; m.x = p.x; m.y = p.y; m.z = p.z; m.vx = vx; m.vy = vy; m.vz = vz; m.c = hot; };
  const props = {}; const prop = (name, make) => props[name] ??= make();
  const toWorld = (L, x, y, z, out) => L.root.localToWorld(out.set(x, y, z));

  /** The left hand somewhere between its place on the gun and a place in model space. */
  function reach(cur, L, w, p, q, fq, k) {
    const s = cur.armSockets?.L; if (!s) return; const u = s.userData;
    if (!u.home) u.home = { p: s.position.clone(), q: s.quaternion.clone(), fq: u.fq, own: Object.fromEntries(FINGERS.map((f) => [f, u.fq[f].map((x) => x.clone())])) };
    M.copy(L.root.matrixWorld); M2.copy(s.parent.matrixWorld).invert().multiply(M); M.compose(p, q, sc.set(1, 1, 1)); M2.multiply(M).decompose(hp, hq, sc);
    u.show = w > 0.001; if (u.ghost) { s.position.copy(hp); s.quaternion.copy(hq); } else { s.position.lerpVectors(u.home.p, hp, w); s.quaternion.slerpQuaternions(u.home.q, hq, w); }
    const e = u.ghost ? 1 : k; for (const f of FINGERS) for (let j = 0; j < 3; j++) u.home.own[f][j].slerpQuaternions(u.home.fq[f][j], fq[f][j], e); u.fq = u.home.own;
  }
  function release(cur) { const s = cur?.armSockets?.L, h = s?.userData.home; if (!s) return; s.userData.show = false; if (h) { s.position.copy(h.p); s.quaternion.copy(h.q); s.userData.fq = h.fq; } }
  function rest(cur) { const L = cur?.rl; if (L?.node) { L.node.position.copy(L.p0); if (!cur.drums || L.R.s !== 'drum') L.node.quaternion.copy(L.q0); L.node.scale.setScalar(1); L.node.visible = true; } for (const k in props) props[k].visible = false; if (cur?.string) cur.string.scale.z = 1; if (cur?.hands) resetPairReload(cur); else release(cur); }
  function stop() { if (!S.on) return; rest(S.cur); S.on = false; S.cur = null; }
  const pass = (at) => S.was < at && S.k >= at;
  const place = (o, L, p) => { if (o.parent !== L.root) L.root.add(o); o.visible = true; o.position.copy(p); };
  const move = (L, o, r, vis = true) => { const n = L.node; n.visible = vis; if (!vis) return; if (L.piece) { n.position.copy(L.p0).add(o); n.quaternion.setFromEuler(r); } else { v.copy(o); if (n.parent !== L.root) { M.copy(n.parent.matrixWorld).invert().multiply(L.root.matrixWorld); w3.set(0, 0, 0).applyMatrix4(M); v.applyMatrix4(M).sub(w3); } n.position.copy(L.p0).add(v); n.quaternion.copy(L.q0); if (S.own === 'winged' || S.own === 'called' || S.own === 'prompted') n.quaternion.multiply(rq.setFromEuler(r)); } };

  // ---- the ways of loading: k = 0..1 up to the moment the rounds count, a = how much of the pose is on
  const HOLD = new V();
  function ashes(g, k, fx) {   // his own hands do it (vmSaint.js): here only what it does to the ones that hold him
    if (pass(0.10)) fx.pulse(0.004, 0.012, 0.012); if (pass(0.48)) fx.pulse(-0.006, 0.014, 0.0); if (pass(0.74)) { fx.pulse(0.010, 0.018, 0.0); fx.jolt(0.6); } if (pass(0.885)) { fx.pulse(0.022, 0.035, -0.01); fx.jolt(1.0); }
  }
  function mag(cur, L, g, k, dt, t, fx) {
    if (S.own === 'ashes') { ashes(g, k, fx); return; }
    const R = L.R, own = S.own, out = R.out, handless = own === 'ash' || own === 'bite' || own === 'handed' || own === 'winged' || own === 'prompted' || own === 'called';
    if (own === 'called') { if (cur.bolts) fx.rack(seg(k, 0.88, 0.94) * (1 - seg(k, 0.955, 0.985))); return; }   // the hand calls and she turns, spits and snaps (vmStage.js, seraphLoad)
    const pull = seg(k, 0.2, 0.4), back = seg(k, 0.44, 0.76), seat = seg(k, 0.77, 0.83), fresh = k >= 0.43;
    off.set(0, 0, 0); rot.set(0, 0, 0); let vis = true;
    if (R.gone && !fresh) vis = false;   // the bolt is long gone: only a new one comes
    if (own === 'bite') {   // the drum is spat up, the jaws catch the next one out of the air
      const a = c01((k - 0.12) / 0.38), b = c01((k - 0.45) / 0.36); if (!fresh) { off.set(-0.06 * a, 0.9 * a - 0.35 * a * a, 0.05 * a); rot.set(-9 * a, 0, 2 * a); vis = a < 0.98; } else { const e = 1 - b; off.set(-0.05 * e, 0.62 * e * e + 0.02 * e, -0.02 * e); rot.set(7 * e, 0, 0); }
    } else if (own === 'ash') {   // burns away where it is, and is there again
      const a = seg(k, 0.16, 0.42), b = seg(k, 0.5, 0.8); L.node.scale.setScalar(Math.max(0.001, !fresh ? 1 - a : b)); if (k > 0.14 && k < 0.84 && Math.random() < dt * 60) { v.set((Math.random() - 0.5) * 0.03, (Math.random() - 0.5) * 0.08, (Math.random() - 0.5) * 0.04).add(L.c); toWorld(L, v.x, v.y, v.z, v); const up = k < 0.5 ? 1 : -1; spark(v, (Math.random() - 0.5) * 0.08, 0.1 * up, 0.02, 0.6, k < 0.5 ? 1 : 0.6); }
      vis = k < 0.42 || k > 0.5;
    } else if (own === 'handed') {   // the old one falls, she lets the new one down from above
      const a = c01((k - 0.14) / 0.34); if (!fresh) { off.set(-0.03 * a, -1.6 * a * a, 0.03 * a); rot.set(2.4 * a, 0, 0.8 * a); vis = a < 0.7; } else { const e = 1 - seg(k, 0.42, 0.78), s = 1 - seat; off.set(-0.10 * Math.sin(e * 2.6) - 0.05 * e, 0.62 * e * e - 0.055 * s * (1 - e * 0.5), 0.10 * e); rot.set(-0.7 * e, 1.8 * e * e, 0.35 * Math.sin(e * 5)); }
    } else if (own === 'prompted') {   // an arm from under the stage (vmOvation.js): a tug, a second tug, and it is dragged down and back into the dark; the next one is handed up and pressed home
      const tug = 0.010 * seg(k, 0.15, 0.19) * (1 - 0.6 * seg(k, 0.19, 0.22)), out1 = seg(k, 0.23, 0.42) * (1 - seg(k, 0.50, 0.70)), under = seg(k, 0.30, 0.43) * (1 - seg(k, 0.49, 0.62)), gap = fresh ? (1 - seat) * 0.030 * seg(k, 0.55, 0.65) : 0; off.set(-0.075 * under, -tug * (1 - out1) - 0.205 * out1 - gap, -0.010 * out1 + 0.060 * under - gap * 0.3); rot.set(0.55 * under, 0.30 * under, -0.25 * under);
    } else if (own === 'winged') {   // the lower wings take it between their palms, draw it out, close over it; what they open on again is a full one
      const out1 = seg(k, 0.17, 0.31) * (1 - seg(k, 0.62, 0.75)), aside = seg(k, 0.27, 0.40) * (1 - seg(k, 0.57, 0.68)), gap = fresh ? (1 - seat) * 0.034 * seg(k, 0.6, 0.7) : 0, tr = seg(k, 0.36, 0.42) * (1 - seg(k, 0.50, 0.56)); off.set(-0.030 * aside, -0.118 * out1 + 0.012 * aside - gap, -0.036 * out1 + 0.050 * aside - gap * 0.3); rot.set(-0.34 * aside, 0.72 * aside, -0.16 * aside); off.x += 0.0012 * tr * Math.sin(t * 61); off.y += 0.0012 * tr * Math.sin(t * 53 + 1);
    } else if (R.drop && !fresh) { const a = c01((k - 0.14) / 0.32); off.set(-0.07 * a, -1.5 * a * a, 0.04 * a); rot.set(3 * a, 0, 1.4 * a); vis = a < 0.75; }
    else {
      const e = fresh ? 1 - back : pull, gap = fresh ? (1 - seat) * 0.05 : 0; off.set(out[0], out[1], out[2]).multiplyScalar(e); off.addScaledVector(v.set(out[0], out[1], out[2]).normalize(), gap * (1 - e)); { const c = arc(e); if (fresh) { off.x -= 0.075 * c; off.z -= 0.055 * c; } else { off.x -= 0.03 * c; off.z += 0.06 * c; } } rot.set(0.5 * e, 0, 0.35 * e);   /* out towards the hip, back in from the front: two ways, not one line */
      if (own === 'tongue') { if (fresh) { const n = 6, u = c01((k - 0.42) / 0.42) * n, i = Math.floor(u), f = Math.min(1, (u - i) * 2.2), p = 1 - Math.min(1, (i + sm(f)) / n); off.set(-0.34 * p, -0.20 * p, 0.03 * p); rot.set(0.25 * p * Math.sin(t * 21), 0, 0.7 * p); if (i !== S.m) { S.m = i; fx.pulse(0.02, -0.03, 0.03); } } }
    }
    if (L.node) move(L, off, rot, vis);
    // the hand: to the piece, away with it, back with the next, a slap, home
    const go = handless ? 0 : (R.drop ? seg(k, 0.02, 0.22) : seg(k, 0.02, 0.17)), h = R.hold;
    HOLD.set(L.c.x + h[0] - (L.size ? Math.min(0.03, L.size.x * 0.3) : 0), L.c.y + h[1], L.c.z + h[2]);
    if (R.drop && !fresh) hand.copy(HOLD).add(v.set(out[0], out[1], out[2]).multiplyScalar(seg(k, 0.02, 0.36))); else hand.copy(HOLD).add(off);
    if (S.own === 'tongue' && fresh) hand.y -= 0.2 * seg(k, 0.43, 0.55);
    if (!handless) { const e = R.drop && !fresh ? 0 : fresh ? 1 - back : pull, ap = go * (1 - go) * 4; hand.x -= 0.035 * ap; hand.y -= 0.03 * ap;   /* it leaves the gun in a curve, open, and closes when it is there */ wrist.copy(grabQ).multiply(rq.setFromEuler(bend.set(0.30 * e, fresh ? -0.28 * arc(e) : 0.2 * arc(e), (fresh ? 0.30 : -0.22) * e - 0.25 * ap))); reach(cur, L, go * (1 - S.gone), hand, wrist, fist, seg(go, 0.35, 1) * (1 - S.gone)); }
    if (pass(0.18)) fx.pulse(0.004, 0.02, R.heavy ? 0.03 : 0.015); if (pass(0.81)) { fx.pulse(R.heavy ? 0.03 : 0.018, own === 'bite' ? -0.09 : R.heavy ? 0.06 : 0.04, 0.02); fx.jolt(own ? 1.4 : 0.8); }
    if (cur.bolts) fx.rack(seg(k, 0.88, 0.94) * (1 - seg(k, 0.955, 0.985)));
    if (cur.string) { cur.string.scale.z = 1 - 0.92 * (1 - seg(k, 0.2, 0.46)); if (cur.spinners && k > 0.2 && k < 0.46) for (const sp of cur.spinners) sp.rotation.x -= dt * 18; }
  }
  function stoke(L, g, k, dt, t, fx) {   // the door falls open and what is left of the fire comes out as ash; then nobody touches it, and it shuts itself
    const open = seg(k, 0.14, 0.24) * (1 - seg(k, 0.76, 0.82));
    if (open > 0.3 && Math.random() < dt * (k < 0.45 ? 34 : 5)) { toWorld(L, (Math.random() - 0.5) * 0.05, 0.050 + Math.random() * 0.02, 0.122, v); spark(v, (Math.random() - 0.5) * 0.06, -0.05 - Math.random() * 0.10, 0.04 + Math.random() * 0.05, 0.75, k < 0.24 ? 0.55 : 0.05); }
    if (pass(0.13)) { fx.pulse(0.008, 0.02, 0.02); fx.jolt(0.6); } if (pass(0.52)) fx.pulse(0.004, -0.012, 0.02); if (pass(0.64)) fx.pulse(0.006, 0.016, -0.02); if (pass(0.828)) { fx.pulse(0.035, 0.05, -0.02); fx.jolt(1.5); }
  }
  function shells(cur, L, g, k, dt, t, fx) {
    if (S.own === 'stoke') { stoke(L, g, k, dt, t, fx); return; }
    const R = L.R, n = S.n, u = Math.min(n - 1e-4, k * n), i = Math.floor(u), f = u - i, gulp = S.own === 'gulp', sh = prop(`sh${R.big ?? 1}`, () => shellMesh(R.big ?? 1.25));
    const up = seg(f, 0.08, 0.55), inn = seg(f, 0.58, 0.8), dn = seg(f, 0.82, 1), G = R.gate, last = i === n - 1;
    // the round: from below into the gate, nose first
    hand.set(G[0] - 0.012 * (1 - inn) - 0.1 * (1 - up), G[1] - 0.03 + 0.022 * inn - 0.24 * (1 - up), G[2] + 0.03 - 0.03 * inn + 0.05 * (1 - up)).sub(PINCH); if (dn > 0 && !(last && S.tail)) { hand.y -= 0.24 * dn; hand.x -= 0.06 * dn; }
    { const w = Math.sin(i * 12.9898 + 4.1) * (1 - inn); hand.x += 0.014 * w; hand.z += 0.022 * Math.sin(i * 7.7) * (1 - inn) + 0.05 * arc(1 - up); }   // no two of them are put in the same way
    v.copy(hand).add(PINCH);
    if (gulp) { const e = 1 - seg(f, 0.1, 0.72); v.set(G[0] - 0.02 * Math.sin(e * 6), G[1] + 0.03 + 0.42 * e * e, G[2] - 0.04 * e); sh.rotation.set(1.2 * e + 0.5, e * 5, 0); const s = 1 - seg(f, 0.72, 0.86); place(sh, L, v); sh.scale.setScalar(Math.max(0.001, s)); sh.visible = f > 0.08 && s > 0.02; const q = bump(f, 0.72, 0.94); g.scale.setScalar(1 + 0.035 * q); if (S.f < 0.74 && f >= 0.74) { fx.pulse(0.05, -0.08, 0); fx.jolt(1.6); for (let j = 0; j < 10; j++) { toWorld(L, G[0], G[1], G[2], w3); spark(w3, (Math.random() - 0.5) * 0.25, 0.12 + Math.random() * 0.2, (Math.random() - 0.5) * 0.2, 0.6, 1); } } }
    else { place(sh, L, v); sh.rotation.set(-0.35 * (1 - inn), 0.2, 0); sh.scale.setScalar(1); sh.visible = f > 0.05 && inn < 0.92; reach(cur, L, (i || f > 0.3 ? 1 : seg(f, 0, 0.3)) * (1 - S.gone), hand, feedQ, pinch, 1 - S.gone); }
    if (S.f < 0.76 && f >= 0.76 && !gulp) fx.pulse(0.012, 0.018, 0.015); S.f = f;
    if (cur.pump && S.tail > 0) cur.pump.position.z = 0.07 * bump(S.tail, 0.1, 0.8);
  }
  function drum(cur, L, g, k, dt, t, fx) {
    const own = S.own === 'toll', open = seg(k, 0.08, 0.17) * (1 - seg(k, 0.88, 0.95)), D = L.node, tip = bump(k, 0.14, 0.44), big = L.R.big ?? 1, ld = prop(`ld${big}`, () => loaderMesh(big, 6));
    D.position.copy(L.p0); D.position.x -= 0.047 * big * open; D.position.y -= 0.014 * open; if (L.piece) D.rotation.set(0, 0, S.spin); 
    S.spin = (S.spin ?? 0) + dt * (k > 0.8 && k < 0.95 ? 26 : 0);
    g.rotation.x += 0.85 * tip * (own ? 0.4 : 1); g.position.y += 0.05 * tip; g.rotation.z += -0.5 * seg(k, 0.84, 0.9) * (1 - seg(k, 0.92, 1));   // muzzle up: the cases slide out; then the flick that shuts it
    const c = L.piece ? L.c : D.position;
    if (S.was < 0.24 && k >= 0.24) { for (let i = 0; i < 6; i++) { toWorld(L, c.x - 0.047 * big + (Math.random() - 0.5) * 0.02, c.y - 0.01, c.z + 0.05, v); fx.casing(v, big * 1.15); } fx.pulse(0.008, 0.02, 0); }
    if (own) {   // three tolls: it swings like the bell it was, and at each a pair of embers climbs into the chambers
      const u = c01((k - 0.4) / 0.45); g.rotation.z += 0.42 * Math.sin(u * Math.PI * 6) * Math.sin(Math.PI * u); g.position.x += 0.02 * Math.sin(u * Math.PI * 6) * Math.sin(Math.PI * u); const i = Math.floor(u * 6); if (u > 0 && u < 1 && i !== S.m) { S.m = i; if (i % 2) fx.jolt(1); }
      if (u > 0 && u < 0.95 && Math.random() < dt * 70) { const a = Math.random() * 6.28, r = 0.13; toWorld(L, D.position.x + Math.cos(a) * r, D.position.y + Math.sin(a) * r, D.position.z + 0.05, v); toWorld(L, D.position.x, D.position.y, D.position.z, w3); spark(v, (w3.x - v.x) / 0.32, (w3.y - v.y) / 0.32, (w3.z - v.z) / 0.32, 0.32, 1); }
    } else {
      const up = seg(k, 0.4, 0.62), inn = seg(k, 0.64, 0.72), dn = seg(k, 0.76, 0.9); v.set(c.x - 0.047 * big - 0.05 * (1 - up) - 0.05 * dn, c.y - 0.014 - 0.3 * (1 - up) - 0.3 * dn, c.z + 0.085 * big - 0.036 * big * inn + 0.05 * dn); hand.copy(v).sub(PINCH); hand.z += 0.02 * big; place(ld, L, v); ld.rotation.set(0, 0, 0.6 * inn); ld.visible = up > 0.02 && dn < 0.98; for (let i = 0; i < 12; i++) ld.children[i].visible = inn < 0.99;
      reach(cur, L, up > 0 && dn < 1 ? 1 : 0, hand, feedQ, pinch, 1); if (pass(0.72)) fx.pulse(0.015, 0.02, 0);
    }
    if (pass(0.95)) { fx.pulse(0.01, -0.03, -0.05); fx.jolt(1.2); }
  }
  function shake(cur, L, g, k, dt, t, fx) {   // the thurible: the hand shakes the coals awake
    const a = seg(k, 0.05, 0.2) * (1 - seg(k, 0.86, 1)), s = Math.sin(k * Math.PI * 12); g.rotation.z += 0.16 * s * a; g.position.y += 0.016 * Math.abs(s) * a; g.rotation.x += 0.18 * a; const i = Math.floor(k * 12); if (i !== S.m) { S.m = i; if (k > 0.15 && k < 0.9) fx.pulse(0.01, i % 2 ? 0.03 : -0.02, 0.03); }
    if (k > 0.2 && Math.random() < dt * 46 * k) { const m = cur.muzzles[0]; m.getWorldPosition(v); v.x += (Math.random() - 0.5) * 0.05; spark(v, (Math.random() - 0.5) * 0.12, 0.12 + Math.random() * 0.12, 0.03, 0.7, k); }
    if (cur.pilot) cur.pilot.scale.multiplyScalar(0.25 + 1.1 * k * k);
  }
  function pair(cur, g, k, dt, t, fx) {   // both cylinders fall open, the cases rain, they spin full and are thrown shut; the living pair does it mouth to mouth
    const kiss = S.own === 'kiss';
    if (cur.flies) { const n = 12.566 * seg(k, 0.55, 0.84); for (let h = 0; h < 2; h++) cur.drums[h].rotation.z += h ? -n : n; return; }      // these two are not held while it happens (vmFlight.js)
    for (let h = 0; h < 2; h++) {
      const hd = cur.hands[h], sd = Math.sign(cur.handPos[h].x), q = c01(k * 1.12 - (kiss ? 0 : h * 0.1)), open = seg(q, 0.1, 0.2) * (1 - seg(q, 0.86, 0.93)), up = bump(q, 0.08, 0.5), D = cur.drums[h], P = D.userData.rl0 ??= D.position.clone();
      hd.rotation.z -= sd * 0.75 * seg(q, 0.02, 0.18) * (1 - seg(q, 0.84, 0.95)); hd.rotation.x += 0.75 * up; hd.position.y += 0.05 * up; hd.position.x -= sd * 0.03 * open;
      D.position.set(P.x + sd * 0.036 * open * -1, P.y - 0.008 * open, P.z); S.d[h] += dt * (q > 0.5 && q < 0.93 ? 30 : 0); D.rotation.z += S.d[h];
      if (S.q[h] < 0.26 && q >= 0.26) { for (let i = 0; i < (cur.bleeds ? 14 : 6); i++) { D.getWorldPosition(v); v.x += (Math.random() - 0.5) * 0.03; v.z += 0.04; if (cur.dry) break; else if (cur.bleeds) spark(v, (Math.random() - 0.5) * 0.10, -0.10 - Math.random() * 0.22, 0.02, 0.6, 0.22); else fx.casing(v, 1.15); } fx.kick(h, 0.01, 0.03); }
      if (kiss) { const u = seg(q, 0.42, 0.6) * (1 - seg(q, 0.78, 0.9)); hd.position.x -= sd * (cur.bleeds ? 0.012 : 0.125) * u; hd.rotation.y += sd * (cur.bleeds ? 0.30 : 0.55) * u; hd.position.z -= 0.03 * u; hd.position.y += 0.03 * u + 0.004 * u * Math.sin(t * 40 + h); if (u > 0.5 && !cur.bleeds && Math.random() < dt * 40) { cur.muzzles[h].getWorldPosition(v); spark(v, (Math.random() - 0.5) * 0.12, -0.05 - Math.random() * 0.15, 0.03, 0.55, 0.55); } }
      else { // the sealed cylinders turn home in opposite arcs; the whole wrist carries the weapon.
        const load=seg(q,0.42,0.58)*(1-seg(q,0.74,0.88)), close=hump(q,0.90,0.045);
        hd.rotation.y += sd*0.24*load; hd.rotation.x -= 0.30*load; hd.position.z -= 0.025*load;
        hd.position.y += 0.018*load - 0.010*close; hd.rotation.z += sd*0.12*close;
      }
      if (S.q[h] < 0.92 && q >= 0.92) { fx.kick(h, 0.015, -0.04); fx.jolt(1.2); } S.q[h] = q;
    }
  }
  return {
    get on() { return S.on; }, get T() { return S.T; }, get span() { return S.T || 1.5; },
    /** How far the reload is, 0..1, or -1. */ get at() { return S.on ? S.k : -1; },
    /** Where the new magazine is, in the space of the gun model, while something else carries it: { p, k } (k how firmly it is held). */
    carried(o) { const c = S.cur, L = c?.rl; if (!S.on || S.own !== 'handed' || !L?.node) return null; o.k = seg(S.k, 0.36, 0.46) * (1 - seg(S.k, 0.84, 0.95)); if (o.k < 0.01) return null; L.node.updateWorldMatrix(true, false); if (L.piece) o.p.copy(L.root.worldToLocal(w3.set(0, 0, 0).applyMatrix4(L.node.matrixWorld))); else { M.copy(L.root.matrixWorld).invert().multiply(L.node.parent.matrixWorld); o.p.copy(L.node.position).applyMatrix4(M).sub(w3.copy(L.p0).applyMatrix4(M)).add(L.c); } return o; },
    /** The same while the wings of the gun itself (vmSeraph.js) do it: wrap: how far they have closed over it, fresh: it is the new one. */
    clasped(o) { const L = S.cur?.rl; if (!S.on || S.own !== 'winged' && S.own !== 'prompted' || !L?.node) return null; o.k = seg(S.k, 0.03, 0.15) * (1 - seg(S.k, 0.83, 0.93)); if (o.k < 0.01) return null; o.wrap = seg(S.k, 0.33, 0.42) * (1 - seg(S.k, 0.50, 0.58)); o.fresh = S.k >= 0.45; o.p.copy(L.c).add(off); return o; },
    start(cur, id, T, from, M0, living, w) {
      stop(); if (!cur || cur.kind === 'melee' || !RELOADS[id] || !cur.rl && !cur.hands) return; S.on = true; S.cur = cur; S.id = id; S.k = S.was = 0; S.T = Math.max(0.15, T); S.tail = 0; S.gone = 0; S.jam = 0; S.w = 0; S.m = 0; S.f = 0; S.spin = 0; S.own = living ? (rigOf(cur) ? rigOf(cur).own ?? 'winged' : OWN[id] ?? null) : null;
      S.n = RELOADS[id].s === 'shells' ? RELOADS[id].one ? 1 : Math.max(1, Math.min(M0 - from, w?.mag ?? 8)) : 1; S.d = [0, 0]; S.q = [0, 0];
    },
    /** The magazine, moved by somebody else: off and r in the space of the gun model. */ piece(o, r, vis) { if (S.on && S.cur?.rl?.node) move(S.cur.rl, o, r, vis); }, get fresh() { return S.k >= 0.55; },
    done() { if (S.on) { S.k = Math.max(S.k, 0.999); S.tail ||= 0.001; } },
    stop, jam(t) { if (S.on) { S.jam = t; S.jamT = t; } },
    /** After every other part of the gun has moved, before the arms are solved. fx: { pulse, kick, jolt, casing, rack } */
    update(cur, g, dt, t, fx) {
      let any = false; for (let i = 0; i < NP; i++) { const m = mote[i]; if (m.t < m.L) { m.t += dt; any = true; m.x += m.vx * dt; m.y += m.vy * dt; m.z += m.vz * dt; const a = 1 - c01(m.t / m.L); pos[i * 3] = m.x; pos[i * 3 + 1] = m.y; pos[i * 3 + 2] = m.z; col[i * 3] = 0.06 + 0.75 * a * m.c; col[i * 3 + 1] = 0.03 + 0.16 * a * a * m.c; col[i * 3 + 2] = 0.03; } else pos[i * 3 + 1] = -9; }
      pts.visible = any; if (any) { pg.attributes.position.needsUpdate = true; pg.attributes.color.needsUpdate = true; }
      if (!S.on || cur !== S.cur) { if (S.on) stop(); if (body) { if (body !== cur) still(); else { P.fill(0); if (weigh(Math.min(dt, 0.1), 17, 0.8) < 2e-4) still(); else lay(g); } } return; }   // what is left of the weight runs out by itself, nothing snaps
      S.was = S.k; let shakeK = 0; if (S.jam > 0) { S.jam -= dt; shakeK = Math.max(0, S.jam / S.jamT); } else if (!S.tail) S.k = Math.min(1, S.k + dt / S.T);
      if (S.tail) { S.k = 1; S.tail = Math.min(1, S.tail + dt / 0.3); }
      const R = RELOADS[S.id], L = cur.rl ?? { R, root: g }, k = S.k, into = Math.min(1, seg(k * S.T, 0, Math.min(0.32, S.T * 0.18))), a = into * (1 - sm(S.tail)); S.gone = sm(c01(S.tail * 1.15));
      if (R.s !== 'pair') {   // the flank and the belly come round to the eye, the gun is drawn in; a jam rattles it
        const q = (R.tilt ?? 0.55) * a, sd = R.side ?? 1, hv = R.heavy ? 1 : 0, own = S.own === 'ash' || S.own === 'bite' || S.own === 'handed' || S.own === 'winged' || S.own === 'called' || S.own === 'gulp' || S.own === 'stoke' || S.own === 'ashes'; P.fill(0);
        if (R.s === 'mag' || R.s === 'shells') { P[0] = -0.075 * q; P[1] = 0.125 * q; P[2] = -0.02 * q; P[3] = (hv ? 0.12 : 0.2) * q; P[4] = 0.34 * q; P[5] = 0.42 * q * sd; } else { P[0] = -0.05 * a; P[1] = 0.035 * a; P[4] = 0.22 * a; P[5] = 0.12 * a; }
        if (S.own === 'stoke') { const o = seg(k, 0.04, 0.2) * (1 - seg(k, 0.80, 0.97)) * a; P[0] = -0.075 * o; P[1] = 0.050 * o; P[2] = -0.02 * (q + o); P[3] = 0.10 * o; P[4] = -0.10 * o; P[5] = 0.06 * o; P[1] -= 0.012 * hump(k, 0.83, 0.03) * a; P[3] += 0.05 * hump(k, 0.83, 0.03) * a; }   // the door to the eye; it shuts with a blow
        if (S.own === 'ashes') { const e = seg(k, 0.02, 0.16) * (1 - seg(k, 0.84, 0.99)) * a, dn = hump(k, 0.32, 0.12) * a, up = hump(k, 0.64, 0.11) * a; P[0] = -0.095 * e; P[1] = 0.060 * e - 0.012 * dn + 0.016 * up; P[2] = 0.110 * e; P[3] = 0.06 * e - 0.09 * dn + 0.09 * up; P[4] = 0.46 * e; P[5] = 0.12 * e + 0.08 * dn; }   // turned so that you see his hands; tipped to pour, lifted by his breath
        if (S.own === 'ash') { P[3] += 0.7 * a; P[5] -= 0.3 * a; P[1] -= 0.03 * a; } if (S.own === 'bite') { P[3] += 0.35 * bump(k, 0.02, 0.3) + 0.22 * bump(k, 0.55, 0.92); P[5] -= 0.25 * a; }
        if (R.s === 'mag' && !own) {   // it gives to the pull, floats up while it is light, comes down to meet the new one, and is let go of last
          const pull = hump(k, 0.27, 0.07), light = hump(k, 0.50, 0.10), meet = hump(k, 0.73, 0.06), m = a * (1.5 + 0.4 * hv);
          P[1] += (-0.022 * pull + 0.014 * light - 0.020 * meet) * m; P[0] += (-0.012 * pull + 0.012 * light) * m; P[3] += (-0.07 * pull + 0.09 * light - 0.05 * meet) * m; P[4] += (0.05 * pull - 0.07 * light + 0.05 * meet) * m; P[5] += (0.12 * pull - 0.10 * light + 0.11 * meet) * m * sd; P[2] += 0.018 * hump(k, 0.92, 0.04) * a;
        } else if (R.s === 'shells' && !own) { const u = Math.min(S.n - 1e-4, k * S.n), i = Math.floor(u), f = u - i, w = Math.sin(i * 5.3 + 1), d = hump(f, 0.5, 0.17), p = hump(f, 0.74, 0.1); P[1] += (-0.010 * d + 0.012 * p) * a; P[5] += (0.05 * d - 0.04 * p + 0.02 * w) * a; P[3] += (-0.02 * d + 0.035 * p + 0.012 * w) * a; P[4] += 0.02 * Math.sin(i * 3.1) * a; }
        else if (R.s === 'drum' && S.own !== 'toll') { const m = hump(k, 0.62, 0.07), l = hump(k, 0.8, 0.05); P[1] -= 0.018 * m * a; P[3] += (0.05 * m - 0.04 * l) * a; P[5] += (0.10 * m - 0.05 * l) * a; P[4] += 0.06 * m * a; }
        if (body !== cur) { still(); body = cur; } const w = (hv ? 13 : 17) * Math.max(1, Math.min(2.2, 1.5 / S.T)); weigh(Math.min(dt, 0.1), w, hv ? 0.74 : 0.64); lay(g);
        const br = (Math.sin(t * 3.1) + 0.4 * Math.sin(t * 5.3 + 1)) * 0.003 * a; g.position.y += br; g.rotation.z += 0.6 * br; g.position.x += shakeK * 0.006 * Math.sin(t * 90); g.rotation.z += shakeK * 0.03 * Math.sin(t * 75);
      }
      g.updateWorldMatrix(true, true);
      if (R.s === 'mag') mag(cur, L, g, k, dt, t, fx); else if (R.s === 'shells') shells(cur, L, g, k, dt, t, fx); else if (R.s === 'drum') drum(cur, L, g, k, dt, t, fx); else if (R.s === 'shake') shake(cur, L, g, k, dt, t, fx); else pair(cur, g, k, dt, t, fx);
      if (S.tail >= 1) { g.scale.setScalar(1); stop(); }
    },
  };
}
