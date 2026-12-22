// First-person arms (fps-arms: long black leather sleeves, fingerless gloves) for the gun viewmodels.
// One skinned mesh in the viewmodel scene (camera space). Every frame each arm is posed by an analytic
// two-bone IK: the shoulder stays fixed beside the camera, the wrist goes to the weapon's grip socket
// (so the hands ride every recoil kick, pump stroke, inspect flourish and swap animation of the gun),
// the hand takes the socket's orientation and the fingers curl to the grip preset.
// Sockets are authored per weapon in its model space (see GRIPS) and parented to the model root, so they
// follow the root's scale and all animated parents. A weapon with no socket for a hand hides that arm.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { assetBuffer } from '../core/assets.js';
import armsGlb from '../assets/weapons/arms.glb';

const SCALE = 1.45;                                   // the guns are drawn ~1.5x life size; the arms follow
const SHOULDER = { R: new THREE.Vector3(0.2, -0.32, 0.06), L: new THREE.Vector3(-0.14, -0.34, 0.02) };
const POLE = { R: new THREE.Vector3(0.9, -1.0, 0.25).normalize(), L: new THREE.Vector3(-0.9, -1.0, 0.25).normalize() };
// finger curl presets (rad per joint 1..3) — pistol: index on the trigger, the rest wrapped round the grip
export const CURL = {
  pistol: { point: [0.35, 0.6, 0.35], middle: [1.2, 1.4, 0.6], ring: [1.25, 1.4, 0.6], pink: [1.3, 1.35, 0.6], thumb: [0.25, 0.35, 0.2], spread: 0.05 },
  trigger:{ point: [0.6, 0.95, 0.5], middle: [1.2, 1.4, 0.6], ring: [1.25, 1.4, 0.6], pink: [1.3, 1.35, 0.6], thumb: [0.25, 0.35, 0.2], spread: 0.05 },
  fore:   { point: [0.75, 0.85, 0.5], middle: [0.9, 0.95, 0.55], ring: [0.95, 0.95, 0.55], pink: [1.0, 0.95, 0.55], thumb: [0.45, 0.3, 0.2], spread: 0.08 },
  cup:    { point: [0.75, 0.85, 0.5], middle: [0.9, 0.95, 0.55], ring: [0.95, 0.95, 0.55], pink: [1.0, 0.95, 0.55], thumb: [-0.6, -0.4, -0.2], spread: 0.08 },
  wrap:   { point: [1.05, 1.15, 0.6], middle: [1.15, 1.2, 0.65], ring: [1.2, 1.2, 0.65], pink: [1.25, 1.15, 0.6], thumb: [0.55, 0.45, 0.3], spread: 0.06 },   // fingers round a fore-end
  palm:   { point: [0.25, 0.3, 0.2], middle: [0.3, 0.35, 0.2], ring: [0.35, 0.35, 0.2], pink: [0.4, 0.35, 0.2], thumb: [0.2, 0.15, 0.1], spread: 0.12 },
  fist:   { point: [1.3, 1.4, 0.8], middle: [1.35, 1.4, 0.8], ring: [1.35, 1.4, 0.8], pink: [1.35, 1.35, 0.8], thumb: [0.5, 0.6, 0.4], spread: 0 },
};
const FINGERS = ['thumb', 'point', 'middle', 'ring', 'pink'];

// Per-weapon grip sockets, in the weapon model's own space (u forward = -Z, y up, origin = the shooting hand):
// p = wrist position, f = finger direction (wrist -> knuckles, flat hand), b = back-of-hand normal, c = curl preset.
// hands: which hand group (dual weapons) a socket belongs to.
export const GRIPS = {
  sayo:      { R: { p: [0.014, -0.032, 0.124], f: [0, -0.5, -1], b: [1, 0, 0.1], c: 'pistol' }, L: { p: [-0.035, -0.095, 0.085], f: [0.75, 0.45, -0.5], b: [-0.6, -0.75, 0.1], c: 'cup' } },
  sayonara:  { dual: true, R: { p: [0.031, 0.008, 0.133], f: [-0.05, -0.62, -0.78], b: [1, 0.05, -0.05], c: 'trigger' } },
  shotgun:   { R: { p: [0.016, 0.042, 0.105], f: [0, -0.5, -1], b: [1, 0, 0.1], c: 'trigger' }, L: { p: [0, 0.03, -0.155], f: [0.55, 0.2, -0.8], b: [-0.75, -0.6, 0.1], c: 'wrap' } },
  smg:       { R: { p: [0.016, -0.018, 0.105], f: [0, -0.5, -1], b: [1, 0, 0.1], c: 'trigger' }, L: { p: [-0.018, 0.0, -0.25], f: [0, -0.5, -1], b: [-1, 0, 0.1], c: 'pistol' } },
  rifle:     { R: { p: [0.016, 0.027, 0.082], f: [0, -0.5, -1], b: [1, 0, 0.1], c: 'trigger' }, L: { p: [-0.04, -0.075, -0.19], f: [0.7, 0.6, -0.4], b: [-0.6, -0.75, 0.1], c: 'fore' } },
  skullmg:   { R: { p: [0.031, 0.042, 0.06], f: [0, -0.5, -1], b: [1, 0, 0.1], c: 'pistol' }, L: { p: [-0.02, -0.04, -0.13], f: [0.3, 0.75, -0.6], b: [-0.95, -0.3, 0], c: 'wrap' } },
  flamer:    { R: { p: [0.031, 0, 0.122], f: [-0.05, -0.62, -0.78], b: [1, 0.05, -0.05], c: 'trigger' }, L: { p: [-0.02, -0.075, -0.22], f: [0.55, 0.2, -0.8], b: [-0.75, -0.6, 0.1], c: 'fore' } },
  victoria:  { R: { p: [0.033, -0.012, 0.163], f: [-0.05, -0.62, -0.78], b: [1, 0.05, -0.05], c: 'trigger' }, L: { p: [-0.04, 0.005, -0.16], f: [0.55, 0.2, -0.8], b: [-0.75, -0.6, 0.1], c: 'wrap' } },
  crossbow:  { R: { p: [0.046, 0, 0.144], f: [-0.05, -0.62, -0.78], b: [1, 0.05, -0.05], c: 'trigger' }, L: { p: [-0.02, -0.015, -0.19], f: [0.3, 0.75, -0.6], b: [-0.95, -0.3, 0], c: 'wrap' } },
  censer:    { R: { p: [0.046, 0, 0.144], f: [-0.05, -0.62, -0.78], b: [1, 0.05, -0.05], c: 'trigger' }, L: { p: [-0.06, 0.005, -0.16], f: [0.3, 0.75, -0.6], b: [-0.95, -0.3, 0], c: 'wrap' } },
  runecannon:{ R: { p: [0.014, -0.03, 0.12], f: [0, -0.55, -1], b: [1, 0, 0.1], c: 'pistol' }, L: { p: [-0.035, -0.095, 0.085], f: [0.75, 0.45, -0.5], b: [-0.6, -0.75, 0.1], c: 'cup' } },
  // blades (melee/models.js space: grip at the origin, blade +Y, edge -Z): hammer grip, knuckles toward the edge.
  // Two-handers (maul, reaper, Nocturne) stay arm-less: their overhead arcs would fill the screen with sleeve.
  katana:    { melee: true, R: { p: [0.026, -0.05, 0.12], f: [0, 0, -1], b: [1, 0, 0], c: 'fist' } },
  waveblade: { melee: true, R: { p: [0.026, -0.04, 0.12], f: [0, 0, -1], b: [1, 0, 0], c: 'fist' } },
  daggers:   { melee: true, dual: true, R: { p: [0.024, -0.005, 0.115], f: [0, 0, -1], b: [1, 0, 0], c: 'fist' } },
  twinkatana:{ melee: true, dual: true, R: { p: [0.026, -0.04, 0.12], f: [0, 0, -1], b: [1, 0, 0], c: 'fist' } },
  organ:     { R: { p: [0.031, 0, 0.144], f: [-0.05, -0.62, -0.78], b: [1, 0.05, -0.05], c: 'trigger' }, L: { p: [-0.02, 0.005, -0.16], f: [0.55, 0.2, -0.8], b: [-0.75, -0.6, 0.1], c: 'fore' } },
};

let TPL = null;
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4();

function basis(f, b, out) {   // orthonormal frame from a finger direction and a back-of-hand normal
  const x = _v.copy(f).normalize(), y = _w.copy(b);
  y.addScaledVector(x, -y.dot(x)).normalize();
  const z = new THREE.Vector3().crossVectors(x, y);
  return out.makeBasis(x, y, z);
}

/** Start parsing the arms GLB (inlined asset); `onReady` fires once. */
export function loadArms(onReady) {
  if (typeof document === 'undefined' || TPL) return;
  assetBuffer(armsGlb).then((buf) => new GLTFLoader().parse(buf, '', (gltf) => {
    TPL = gltf; onReady?.();
  }, (e) => console.warn('arms glb', e))).catch((e) => console.warn('arms glb', e));
}

/** Arms rig instance for the viewmodel scene. `attach(cur, id)` binds sockets of a viewmodel; `update()` poses. */
export function makeArms(scene, env) {
  let rig = null, mesh = null, bones = null, rest = null, sockets = { R: null, L: null };
  const root = new THREE.Group(); root.rotation.y = Math.PI; root.scale.setScalar(SCALE); scene.add(root);
  root.visible = false;

  function build() {
    if (rig || !TPL) return;
    rig = TPL.scene; root.add(rig);
    rig.traverse((o) => {
      if (o.isSkinnedMesh) {
        mesh = o; o.frustumCulled = false;
        const m = o.material;
        // black leather sleeve, fingerless gloves; the texture keeps the stitching and bare finger tips
        o.material = new THREE.MeshPhysicalMaterial({ map: m.map, normalMap: m.normalMap, color: 0xd8d0d0, roughness: 0.5, metalness: 0,
          sheen: 0.4, sheenColor: new THREE.Color(0x6a5a60), sheenRoughness: 0.45, clearcoat: 0.25, clearcoatRoughness: 0.35, envMap: env, envMapIntensity: 0.7, side: THREE.DoubleSide });
        if (o.material.map) o.material.map.anisotropy = 4;
      }
    });
    bones = {};
    mesh.skeleton.bones.forEach((b) => { bones[b.name] = b; });
    rest = new Map(mesh.skeleton.bones.map((b) => [b, { q: b.quaternion.clone(), p: b.position.clone() }]));
    // shoulders: arm bones are skeleton roots → place them where the camera's shoulders are
    root.updateMatrixWorld(true);
    // knuckle axis / finger frame of each hand in rest pose (world), and each finger joint's hinge axis (bone-local)
    rig.updateMatrixWorld(true);
    const P = (n) => bones[n].getWorldPosition(new THREE.Vector3());
    for (const s of ['R', 'L']) {
      const wr = P(`${s}_wrist`), f = P(`${s}_middle1`).sub(wr).normalize(), k = P(`${s}_point1`).sub(P(`${s}_pink1`)).normalize();
      const back = new THREE.Vector3().crossVectors(f, k).multiplyScalar(s === 'R' ? 1 : -1);
      const H0 = basis(f, back, new THREE.Matrix4());
      const q0 = bones[`${s}_wrist`].getWorldQuaternion(new THREE.Quaternion());
      // wristOff: maps a socket frame onto the wrist bone rotation
      rest[s] = { off: new THREE.Quaternion().setFromRotationMatrix(H0).invert().multiply(q0) };
      // hinge axes: fingers curl toward the palm (= -back) around the knuckle axis; the thumb around its own bend axis
      const palm = back.clone().negate();
      for (const fn of FINGERS) for (let j = 1; j <= 3; j++) {
        const b = bones[`${s}_${fn}${j}`];
        const bq = b.getWorldQuaternion(new THREE.Quaternion()).invert();
        const d = P(`${s}_${fn}${j + 1}`).sub(P(`${s}_${fn}${j}`)).normalize();
        const ax = new THREE.Vector3().crossVectors(d, palm).normalize();   // +angle bends d toward the palm
        if (fn === 'thumb') ax.copy(new THREE.Vector3().crossVectors(d, f).normalize().multiplyScalar(s === 'R' ? 1 : -1));
        rest.get(b).ax = ax.applyQuaternion(bq).normalize();
        rest.get(b).sp = new THREE.Vector3().copy(palm).applyQuaternion(bq).normalize();   // spread axis
      }
    }
  }

  function setWorldQ(b, qw) {
    b.parent.getWorldQuaternion(_q2).invert();
    b.quaternion.copy(_q2.multiply(qw));
    b.updateMatrixWorld(true);
  }
  const pA = new THREE.Vector3(), pB = new THREE.Vector3(), pC = new THREE.Vector3(), T = new THREE.Vector3(), E = new THREE.Vector3();
  const dir = new THREE.Vector3(), pv = new THREE.Vector3(), u0 = new THREE.Vector3(), v0 = new THREE.Vector3(), tq = new THREE.Quaternion();
  const sockM = new THREE.Matrix4(), sockQ = new THREE.Quaternion(), ss = new THREE.Vector3();
  const sh = new THREE.Vector3(), rootInv = new THREE.Matrix4();

  function solve(s, sock) {
    const A = bones[`${s}_arm`], B = bones[`${s}_elbow`], C = bones[`${s}_wrist`];
    // shoulder in rig space
    rootInv.copy(A.parent.matrixWorld).invert();
    A.position.copy(sh.copy(SHOULDER[s])).applyMatrix4(rootInv);
    A.quaternion.copy(rest.get(A).q); B.quaternion.copy(rest.get(B).q); C.quaternion.copy(rest.get(C).q);
    A.updateMatrixWorld(true);
    A.getWorldPosition(pA); B.getWorldPosition(pB); C.getWorldPosition(pC);
    const l1 = pA.distanceTo(pB), l2 = pB.distanceTo(pC);
    sock.updateWorldMatrix(true, false);
    sock.matrixWorld.decompose(T, sockQ, ss);
    dir.subVectors(T, pA); let d = dir.length(); dir.divideScalar(d || 1);
    d = Math.min(Math.max(d, Math.abs(l1 - l2) + 1e-3), (l1 + l2) * 0.9995);
    const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    pv.copy(POLE[s]).addScaledVector(dir, -POLE[s].dot(dir)).normalize();
    E.copy(pA).addScaledVector(dir, a).addScaledVector(pv, h);
    T.copy(pA).addScaledVector(dir, d);
    // upper arm: frame (shoulder->wrist axis, elbow offset) from rest onto the target, then swing the elbow onto E
    u0.subVectors(pC, pA).normalize(); v0.subVectors(pB, pA); v0.addScaledVector(u0, -v0.dot(u0));
    if (v0.lengthSq() < 1e-10) v0.copy(POLE[s]).addScaledVector(u0, -POLE[s].dot(u0));
    v0.normalize();
    _m.makeBasis(u0, v0, new THREE.Vector3().crossVectors(u0, v0));
    _m2.makeBasis(dir, pv, new THREE.Vector3().crossVectors(dir, pv));
    tq.setFromRotationMatrix(_m2.multiply(_m.transpose()));
    A.getWorldQuaternion(_q); setWorldQ(A, _q.premultiply(tq));
    B.getWorldPosition(pB);
    tq.setFromUnitVectors(_v.subVectors(pB, pA).normalize(), _w.subVectors(E, pA).normalize());
    A.getWorldQuaternion(_q); setWorldQ(A, _q.premultiply(tq));
    // forearm onto the wrist target
    B.getWorldPosition(pB); C.getWorldPosition(pC);
    tq.setFromUnitVectors(_v.subVectors(pC, pB).normalize(), _w.subVectors(T, pB).normalize());
    B.getWorldQuaternion(_q); setWorldQ(B, _q.premultiply(tq));
    // hand: socket frame (sockets are built so their local X = fingers, Y = back of the hand)
    setWorldQ(C, _q.copy(sockQ).multiply(rest[s].off));
    // fingers
    const cp = CURL[sock.userData.c] ?? CURL.pistol;
    for (const fn of FINGERS) {
      const ang = cp[fn], spr = fn === 'point' ? -cp.spread : fn === 'ring' ? cp.spread * 0.6 : fn === 'pink' ? cp.spread * 1.3 : 0;
      for (let j = 1; j <= 3; j++) {
        const b = bones[`${s}_${fn}${j}`], r = rest.get(b);
        b.quaternion.copy(r.q).multiply(_q.setFromAxisAngle(r.ax, ang[j - 1]));
        if (j === 1 && spr) b.quaternion.multiply(_q.setFromAxisAngle(r.sp, spr * (s === 'R' ? 1 : -1)));
      }
    }
  }

  function makeSocket(parent, g) {
    const o = new THREE.Object3D();
    o.position.fromArray(g.p);
    const f = new THREE.Vector3().fromArray(g.f), b = new THREE.Vector3().fromArray(g.b);
    o.quaternion.setFromRotationMatrix(basis(f, b, sockM));
    o.userData.c = g.c;
    parent.add(o);
    return o;
  }
  // mirror a right-hand socket for the left gun of a dual pair
  const MIRROR = (g) => ({ ...g, p: [-g.p[0], g.p[1], g.p[2]], f: [-g.f[0], g.f[1], g.f[2]], b: [-g.b[0], g.b[1], g.b[2]] });

  return {
    /** Bind (or unbind with null) a viewmodel; sockets are created once per viewmodel and cached on it. */
    attach(cur, id) {
      build();
      sockets = { R: null, L: null };
      const G = GRIPS[id];
      if (!cur || !G || !rig || (cur.kind !== 'gun' && cur.kind !== 'melee')) { root.visible = false; return; }
      if (!cur.armSockets) {
        cur.armSockets = { R: null, L: null };
        if (G.melee) {
          // sockets live on the animated hand object (not the possibly mirrored model), positions scaled like the model
          const sc = (g, k) => ({ ...g, p: g.p.map((v) => v * k) });
          const b0 = cur.blades[0], k0 = Math.abs(b0.model.scale.y);
          cur.armSockets.R = makeSocket(b0.obj, sc(G.R, k0));
          if (G.dual && cur.blades[1]) cur.armSockets.L = makeSocket(cur.blades[1].obj, sc(MIRROR(G.R), Math.abs(cur.blades[1].model.scale.y)));
          else if (G.L) cur.armSockets.L = makeSocket(b0.obj, sc(G.L, k0));
        } else if (G.dual && cur.hands) {
          // hands[0] = the right-hand gun (side 1 is placed at -x... see buildViewmodel): pick by screen side
          const roots = cur.hands.map((h) => h.children[0]);
          const right = cur.hands[0].position.x > cur.hands[1].position.x ? 0 : 1;
          cur.armSockets.R = makeSocket(roots[right], G.R);
          cur.armSockets.L = makeSocket(roots[1 - right], MIRROR(G.R));
        } else {
          const r = cur.pivot.children[0];
          if (G.R) cur.armSockets.R = makeSocket(r, G.R);
          if (G.L) cur.armSockets.L = makeSocket(G.L.on && cur[G.L.on] ? cur[G.L.on] : r, G.L);
        }
      }
      sockets = cur.armSockets;
      root.scale.setScalar(G.melee ? SCALE * 0.82 : SCALE);   // slimmer sleeves for blades: big arcs pass close to the eye
      root.visible = true;
    },
    get ready() { return !!TPL; },
    /** Pose both arms onto the current sockets (call after the viewmodel group has been animated). */
    update() {
      if (!root.visible || !rig) return;
      root.updateMatrixWorld(true);
      for (const s of ['R', 'L']) {
        const sock = sockets[s];
        const A = bones[`${s}_arm`];
        if (!sock) { A.scale.setScalar(1e-4); continue; }
        A.scale.setScalar(1);
        solve(s, sock);
      }
    },
    set visible(v) { root.visible = v && !!(sockets.R || sockets.L); },
    root,
  };
}
