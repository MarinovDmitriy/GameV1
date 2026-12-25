// The other swords of The Unburied. They come only when the art is called (combat/swordArt.js), never with an ordinary cut:
//   crown - they step out one by one along the arc the blade has cut over the hunter's head, and hang there with their flat to the eye;
//   loose - one of them turns and flies at what it was given;   land - it stands in it for a breath and is gone;   fall - the great one, from above.
// Copies of the sword, black with lines in the colour of its skin (one InstancedMesh) and their smoke (another); no allocations while they fly.
import { grabWorld } from '../worldCopy.js';
import * as THREE from 'three';
import { gltfLoader } from '../../core/gltf.js';
import { assetBuffer } from '../../core/assets.js';
import echoGlb from '../../assets/weapons/unburied_echo.glb';
import moonGlb from '../../assets/skins/moon_echo.glb';
import { crownMaterial, moonDiscMaterial } from '../vmMoon.js';
import riftGlb from '../../assets/skins/rift_echo.glb';
import { loadRift, slitGeometry, slitMaterial, breakMaterial, tug } from '../vmRift.js';
import { CROWN } from '../swordArt.js';
import { aimQuat } from './flying.js';

export const SWARM = 56;
export const LOOK = { body: 0x1a1518, line: 0xb8842c, smoke: 0xb00c1c };   // the bare sword: black, gold run through it
const SPAN = 1.5, AHEAD = 5.2, HIGH = 1.35, SIZE = 1.9, WIDE = { x: 4.6, y: 2.7 },   // WIDE: how far out the arc stands, sideways and upwards; follows the hunter's own field of view
  HOLD = 0.32, FADE = 0.28;
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x), smooth = (x) => x * x * (3 - 2 * x), back = (x) => 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2;
const D = new THREE.Vector3(), U = new THREE.Vector3(), F = new THREE.Vector3(), R = new THREE.Vector3(), Q = new THREE.Quaternion(), P1 = new THREE.Vector3(), T1 = new THREE.Vector3();

/** Its place in the crown. w.at() = the hunter { x, y, z, yaw }. */
function crownAt(w, o) {
  const c = w.at(), a = w.a, s = Math.sin(a), k = Math.cos(a); F.set(-Math.sin(c.yaw), 0, -Math.cos(c.yaw)); R.set(Math.cos(c.yaw), 0, -Math.sin(c.yaw));
  D.copy(R).multiplyScalar(s).addScaledVector(F, 0.28); D.y += k; D.normalize(); U.copy(F).addScaledVector(D, -F.dot(D)); const deep = AHEAD + (w.i % 3 - 1) * 0.8 - 1.3 * s * s;   // the ends come round towards him, and no three stand in one plane
 
  o.p.set(c.x, c.y + HIGH + 0.05 * Math.sin(w.t * 3.1 + w.i * 1.7), c.z).addScaledVector(F, deep).addScaledVector(R, s * WIDE.x * deep / AHEAD); o.p.y += k * WIDE.y * deep / AHEAD + 0.10 * Math.sin(w.t * 2.3 + w.i); aimQuat(D, U, o.q); return o;
}
/** Pose of one sword → false once it is over. o = { p, q, s: Vector3, streak, heat } */
export function swordAt(w, o) {
  o.streak = 0;
  if (w.kind === 'fall') {
    if (w.t > w.T + 0.75) return false; const k = clamp01(w.t / w.T), h = 11 * (1 - k * k * k), out = smooth(clamp01((w.t - w.T - 0.4) / 0.35)), g = smooth(clamp01(w.t / 0.16)) * (1 - out), sh = w.t > w.T ? Math.exp(-(w.t - w.T) * 10) * Math.sin((w.t - w.T) * 60) * 0.04 : 0;
    D.set(0.10 + sh, -1, 0.06).normalize(); aimQuat(D, U.set(Math.sin(w.a), 0, Math.cos(w.a)), o.q); o.p.copy(w.to).addScaledVector(D, -0.78 * w.s - h); o.s.set(Math.max(0.001, g) * w.s, Math.max(0.001, g) * w.s, w.s); o.streak = k < 1 ? 7 * k : 0; return true;
  }
  if (w.fl < 0) { crownAt(w, o); const g = clamp01(w.t / 0.24); o.s.setScalar(Math.max(0.001, back(g)) * w.s); return true; }
  const k = clamp01(w.fl / w.T), over = w.fl - w.T; if (over > HOLD + FADE) return false;
  const e = k ** 2.1, i = 1 - e; o.p.copy(w.p0).multiplyScalar(i * i).addScaledVector(w.p1, 2 * i * e).addScaledVector(w.to, e * e);   // it draws back along its own length, then goes
  T1.copy(w.p1).sub(w.p0).multiplyScalar(2 * i).addScaledVector(P1.copy(w.to).sub(w.p1), 2 * e); if (k > 0.82) T1.copy(w.to).sub(w.p1); D.copy(T1).normalize(); aimQuat(D, w.u, Q); o.q.copy(w.q0).slerp(Q, smooth(clamp01(k / 0.42)));
  if (over > 0) o.q.multiply(Q.setFromAxisAngle(P1.set(1, 0, 0), Math.exp(-over * 12) * Math.sin(over * 75) * 0.06));
  o.p.addScaledVector(D, -0.62 * w.s * e); const g = 1 - smooth(clamp01((over - HOLD) / FADE)); o.s.set(Math.max(0.001, g) * w.s, Math.max(0.001, g) * w.s, w.s); o.streak = over > 0 ? Math.max(0, 1 - over / 0.18) * 3.5 : Math.min(4.5, 9 * e); return true;
}

function smokeGeometry() {   // two crossed bands behind the grip: colour at the steel, black where it thins out
  const g = new THREE.BufferGeometry(), P = [], C = [], I = [], N = 6; for (const v of [0, 1]) for (let j = 0; j <= N; j++) for (const s of [-1, 1]) { const k = j / N, r = (0.15 * (1 - k) ** 0.7 + 0.015) * s, c = Math.max(0, 1 - k * 1.7), n = v * (N + 1) * 2 + j * 2; P.push(v ? 0 : r, v ? r : 0, -0.08 * (1 - k) + k); C.push(c, c, c, 0.5 * Math.sin(Math.PI * Math.min(1, 0.12 + 0.88 * k)) ); if (j < N && s < 0) I.push(n, n + 1, n + 2, n + 1, n + 3, n + 2); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 4)); g.setIndex(I); return g;
}

/** Black steel and a tangle of lines run through it at random; both colours belong to the copy (the skin of the one who called it). */
function echoMaterial() {
  const m = new THREE.MeshStandardMaterial({ name: 'echo', color: 0xffffff, roughness: 0.42, metalness: 0.45 });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 iLine; varying vec3 vLine; varying vec3 vOb;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLine = iLine; vOb = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vLine; varying vec3 vOb;
float eh(vec3 p) { p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float en(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(eh(i), eh(i + vec3(1, 0, 0)), f.x), mix(eh(i + vec3(0, 1, 0)), eh(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(eh(i + vec3(0, 0, 1)), eh(i + vec3(1, 0, 1)), f.x), mix(eh(i + vec3(0, 1, 1)), eh(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
float vein(vec3 p, float w) { float n = abs(en(p) - 0.5), d = max(fwidth(n), 0.002); return (1.0 - smoothstep(w, w + d * 1.3, n)) * min(1.0, 0.03 / d + 0.25); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{ vec3 q = vOb * vec3(6.5, 6.5, 3.6); q += 0.55 * vec3(en(q * 2.6), en(q * 2.6 + 7.0), en(q * 2.6 + 13.0)); float v = max(vein(q, 0.007), 0.6 * vein(q * 1.9 + 5.0, 0.006) * smoothstep(0.5, 0.65, en(q * 0.8 + 3.0)));
  float rim = 1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))); diffuseColor.rgb = mix(diffuseColor.rgb, vLine, v); totalEmissiveRadiance += vLine * v * 0.5 + (vLine * 0.22 + 0.02) * pow(rim, 2.5) + vec3(0.012, 0.010, 0.012); }`);
  };
  m.customProgramCacheKey = () => 'echo2'; return m;
}

/** prep(object) compiles ahead of the first call. */
export function makeSwarm(scene, { prep = null, camera = null } = {}) {
  const mesh = new THREE.InstancedMesh(new THREE.BufferGeometry(), echoMaterial(), SWARM), smoke = new THREE.InstancedMesh(smokeGeometry(), new THREE.MeshBasicMaterial({ name: 'echo-smoke', vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }), SWARM);
  for (const m of [mesh, smoke]) { m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.count = 0; m.visible = false; scene.add(m); }
  // the Procession of the moon: a body of its own, a disc behind every one of them that shows its night of the month, and the eclipse they all come out of
  const mesh2 = new THREE.InstancedMesh(new THREE.BufferGeometry(), mesh.material, SWARM), disc = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), moonDiscMaterial(), SWARM), aPh = new THREE.InstancedBufferAttribute(new Float32Array(SWARM * 2), 2), SU = { uGr: disc.material.uniforms.uGr, uT: { value: 0 }, uCrown: { value: 0 } }, sun = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), crownMaterial(SU, { uHole: { value: 0.40 }, uDark: { value: 0.96 } })); disc.geometry.setAttribute('aPh', aPh); disc.renderOrder = 1; sun.renderOrder = 0; let sunK = 0, sunTo = 0, moonOk = false; const sunAt = new THREE.Vector3();
  for (const m of [mesh2, disc]) { m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.count = 0; } for (const m of [mesh2, disc, sun]) { m.frustumCulled = false; m.visible = false; scene.add(m); }
  function wake() { if (moonOk || typeof document === 'undefined') return; moonOk = true; assetBuffer(moonGlb).then((b) => gltfLoader().parse(b, '', (g) => { g.scene.traverse((o) => { if (o.isMesh) { o.geometry.setAttribute('iLine', line2); mesh2.geometry = o.geometry; } }); mesh2.userData.has = true; for (const m of [mesh2, disc, sun]) prep?.(m); }, (e) => { moonOk = false; console.warn('moon echo', e); })).catch((e) => { moonOk = false; console.warn('moon echo', e); }); }
  // the Procession of the rift: every one of them is a break with somebody in it, and the sky they come out of has broken too. cracks: small ones, in the air beside the hunter (haunt)
  const clock = { value: 0 }; let stalker = null, stalkT = 6, stalkSide = 1, near = 15, away = false, wasAway = false, ajarT = 0, lastSide = 1, turnT = 0, gazeT = 0; const cracks = []; let slits = null, seam = null, haunt = 0, hauntT = 5, slam = null, seamShut = 1, seamK = 0, seamTo = 0, seamT = 0, seamFor = 1, riftOk = false; const seeds = new THREE.InstancedBufferAttribute(new Float32Array(SWARM), 1);
  function wakeRift() {
    if (riftOk || typeof document === 'undefined') return; riftOk = true; Promise.all([loadRift(), assetBuffer(riftGlb).then((b) => new Promise((ok, no) => gltfLoader().parse(b, '', ok, no)))]).then(([K, g]) => {
      if (!K) throw new Error('no parts'); let iron = null; g.scene.updateWorldMatrix(true, true); g.scene.traverse((o) => { if (o.isMesh) iron = o.geometry.clone().applyMatrix4(o.matrixWorld); }); const geo = slitGeometry(iron); geo.setAttribute('aSeed', seeds); slits = new THREE.InstancedMesh(geo, slitMaterial(clock), SWARM); slits.instanceMatrix.setUsage(THREE.DynamicDrawUsage); slits.count = 0;
      seam = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), breakMaterial(clock)); for (let i = 0; i < 2; i++) { const c = new THREE.Mesh(seam.geometry, breakMaterial(clock, 1)); c.userData.t = 9; cracks.push(c); } stalker = new THREE.Mesh(seam.geometry, breakMaterial(clock, 1)); stalker.material.uniforms.uFar.value = 1; stalker.scale.set(1.22, 1.80, 1); stalker.userData = { on: false, t: 0, seen: 0, lost: 0 };
      for (const o of [slits, seam, stalker, ...cracks]) { o.frustumCulled = false; o.visible = false; scene.add(o); prep?.(o); if (o !== slits) o.onBeforeRender = (r) => grabWorld(r); }
    }).catch((e) => { riftOk = false; console.warn('rift echo', e); });
  }
  let has = false, next = 0, gen = 0; const V = () => new THREE.Vector3(), after = [];
  if (typeof document !== 'undefined') assetBuffer(echoGlb).then((b) => gltfLoader().parse(b, '', (g) => { g.scene.traverse((o) => { if (o.isMesh) { o.geometry.setAttribute('iLine', line); mesh.geometry = o.geometry; } }); has = true; prep?.(mesh); prep?.(smoke); }, (e) => console.warn('echo glb', e))).catch((e) => console.warn('echo glb', e));
  const slots = Array.from({ length: SWARM }, () => ({ on: false, gen: 0, kind: '', t: 0, i: 0, a: 0, s: 1, at: null, fl: -1, T: 1, p0: V(), p1: V(), to: V(), u: V(), q0: new THREE.Quaternion() }));
  const line = new THREE.InstancedBufferAttribute(new Float32Array(SWARM * 3), 3), line2 = new THREE.InstancedBufferAttribute(new Float32Array(SWARM * 3), 3), c3 = new THREE.Color(); for (const m of [mesh, smoke, mesh2]) m.setColorAt(0, c3);
  const M = new THREE.Matrix4(), o = { p: V(), q: new THREE.Quaternion(), s: V(), streak: 0 };
  const take = (kind, delay, s) => { const w = slots[next]; next = (next + 1) % SWARM; w.on = true; w.gen = ++gen; w.kind = kind; w.t = -delay; w.s = s; w.fl = -1; w.i = 0; w.at = null; return w; };
  return {
    mesh, smoke, slots, mesh2, get slits() { return slits; }, /** Loads the body of the copies of a skin ahead of the first call. */ wake(kind = 'moon') { kind === 'rift' ? wakeRift() : wake(); }, get busy() { return slots.some((w) => w.on); },
    /** How hard he is being looked for, 0..1 (0: this skin is not carried). */ haunt(k, gone = false) { haunt = k; away = gone; }, get stalker() { return stalker; }, get cracks() { return cracks; }, get seam() { return seam; }, /** fn(how hard, at): the sky has been pressed shut. */ onSlam(fn) { slam = fn; },
    /** at() → the hunter { x, y, z, yaw }. Returns the crown to be given back to loose / land. */
    crown(n, at, look = LOOK) { const L = []; if (look.rift) { wakeRift(); seamTo = CROWN.loose + CROWN.step * n + 0.55; seamFor = seamTo; if (seamK <= 0) { seamT = 0; if (seam) { const S1 = seam.material.uniforms; S1.uWho.value = S1.uWho2.value = Math.floor(Math.random() * 6); S1.uMix.value = 0; turnT = 1.0; gazeT = 0; S1.uSeed.value = Math.floor(Math.random() * 40); } } seamK = Math.max(seamK, 0.001); sun.userData.at = at; } if (look.moon) { wake(); sunTo = CROWN.loose + CROWN.step * n + 0.5; sunK = Math.max(sunK, 0.001); sun.userData.at = at; } if (camera?.fov) { const v = Math.tan(camera.fov * Math.PI / 360) * AHEAD; WIDE.y = Math.max(1.6, Math.min(3.6, v * 0.62)); WIDE.x = Math.max(2.2, Math.min(7, v * (camera.aspect ?? 1.7) * 0.74)); } for (let i = 0; i < Math.min(n, SWARM - 6); i++) { const k = n > 1 ? i / (n - 1) : 0.5, w = take('crown', CROWN.from + CROWN.sweep * k, SIZE); w.a = SPAN * (1 - 2 * k); w.at = at; w.i = i; w.look = look; L.push([w, w.gen]); } return L; },
    loose(L, i, p, T) { const [w, g] = L?.[i] ?? []; if (!w || w.gen !== g || !w.on) return; w.t = Math.max(w.t, 0.24); crownAt(w, o); w.p0.copy(o.p); w.q0.copy(o.q); w.u.copy(U); w.p1.copy(o.p).addScaledVector(D, 2.2 + 1.4 * (w.i % 2)).addScaledVector(R, Math.sin(w.a) * 3.2); w.p1.y += 0.8 + 1.3 * ((w.i * 7) % 3) / 2; w.p1.lerp(P1.set(p.x, p.y + 3.2, p.z), 0.28);   // out like a fan first, then down on them from the side and from above
    w.to.set(p.x, p.y, p.z); w.T = T; w.fl = 0; w.at = null; },
    /** Whatever it was sent at may have moved: it ends where the blow lands. */
    land(L, i, p) { const [w, g] = L?.[i] ?? []; if (!w || w.gen !== g || !w.on || w.fl < 0) return; w.to.set(p.x, p.y, p.z); w.fl = Math.max(w.fl, w.T); },
    fall(p, T, look = LOOK, s = 5.5) { const w = take('fall', 0, s); w.look = look; w.to.set(p.x, p.y, p.z); w.T = T; w.a = Math.random() * 6.283; },
    /** A clock of its own for the partner's crown. */
    later(t, fn) { after.push({ t, fn }); },
    update(dt) {
      for (let i = after.length - 1; i >= 0; i--) if ((after[i].t -= dt) <= 0) after.splice(i, 1)[0].fn();
      if (sunK > 0) {   // it rises behind the crown and is the last to go
        sunTo -= dt; SU.uT.value += dt; sunK = sunTo > 0 ? Math.min(1, sunK + dt / 0.55) : Math.max(0, sunK - dt / 0.45); const c = sun.userData.at(), e = smooth(sunK); F.set(-Math.sin(c.yaw), 0, -Math.cos(c.yaw)); sunAt.set(c.x, c.y + 1.5 + WIDE.y * (1.05 + 0.30 * e), c.z).addScaledVector(F, AHEAD * 2.1); sun.position.copy(sunAt); if (camera) sun.quaternion.copy(camera.quaternion); sun.scale.setScalar(4.6 * (0.55 + 0.45 * e)); SU.uCrown.value = 1.25 * e; sun.material.uniforms.uDark.value = 0.96 * e; sun.visible = sunK > 0;
      }
      if (seamK > 0) {   // it breaks; he is behind it with his eyes shut, he opens them, he screams for as long as the swords fall; then the sky is pressed together, he holds it, it gives by jerks, and only just
        seamTo -= dt; seamT += dt; const was = seamShut; if (seamTo > 0) { seamK = Math.min(1, seamK + dt / 0.55); seamShut = 0; } else { seamShut = Math.min(1, seamShut + dt / 1.35); if (seamShut >= 1) seamK = 0; } if (was < 1 && seamShut >= 1) slam?.(1, sun.userData.at); else if (seamTo <= 0 && Math.floor(was * 5) !== Math.floor(seamShut * 5)) slam?.(0.35, sun.userData.at);
        if (seam) { const c = sun.userData.at(), U1 = seam.material.uniforms, e = smooth(seamK), late = smooth(clamp01((seamT - seamFor * 0.45) / 0.5)), k = seamTo > 0 ? 1 : tug(seamShut, 5); F.set(-Math.sin(c.yaw), 0, -Math.cos(c.yaw)); seam.position.set(c.x, c.y + 1.5 + WIDE.y * 1.50, c.z).addScaledVector(F, AHEAD * 2.1); if (camera) seam.quaternion.copy(camera.quaternion); seam.scale.set(10.2, 7.7, 1); U1.uTear.value = e * (0.50 + 0.50 * late) * k + (late > 0.9 && k > 0.1 ? 0.012 * Math.sin(seamT * 40) : 0); U1.uHold.value = seamTo > 0 ? 0.55 * late : Math.min(1, k * 1.7); U1.uFace.value = Math.min(2.99, smooth(clamp01((seamT - 0.55) / 0.12)) * (1 + 1.95 * late)); seam.visible = seamK > 0;
          // he does not stay who he was: the skull runs into another one, at no even pace
          if (U1.uMix.value > 0) { U1.uMix.value += dt / 0.26; if (U1.uMix.value >= 1) { U1.uMix.value = 0; U1.uWho.value = U1.uWho2.value; } } else if (seamT > turnT && k > 0.25) { let n = Math.floor(Math.random() * 5); if (n >= U1.uWho.value) n++; U1.uWho2.value = n; U1.uMix.value = 0.01; turnT = seamT + 0.38 + (Math.random() < 0.4 ? 0.12 : 0.55 * Math.random() + 0.2); }
          if (seamT > gazeT) { gazeT = seamT + 0.12 + 0.7 * Math.random(); U1.uGaze.value.set((Math.random() - 0.5) * 0.7, -0.45 + 0.4 * Math.random()); } }
      }
      // the longer the feud, the more often the air beside the hunter cracks, and something in there has found him
      if (cracks.length && camera) { hauntT -= dt * (haunt > 0 ? 0.30 + 1.1 * haunt : 0); if (hauntT < 0) { hauntT = 5 + 6 * Math.random(); const c = cracks.find((q) => q.userData.t > 2.2); if (c) { const U1 = c.material.uniforms, s = (lastSide = -lastSide), v = Math.tan(camera.fov * Math.PI / 360) * 2.6; c.userData.t = 0; U1.uSeed.value = Math.floor(Math.random() * 60); U1.uWho.value = [1, 2, 4, 5][Math.floor(Math.random() * 4)]; D.set(s * v * camera.aspect * (0.66 + 0.16 * Math.random()), v * (-0.06 + 0.42 * Math.random()), -2.6).applyQuaternion(camera.quaternion); c.position.copy(camera.position).add(D); c.quaternion.copy(camera.quaternion); const z = 0.52 + 0.18 * Math.random(); c.scale.set(z, z * 1.32, 1); } }
        // the sword has gone, and has left the door ajar where it hung
      if (haunt > 0 && camera) { ajarT -= dt; if (away && !wasAway && ajarT < 0) { const c = cracks.find((q) => q.userData.t > 2.2); if (c) { ajarT = 3.5 + 3 * Math.random(); const v = Math.tan(camera.fov * Math.PI / 360) * 2.2, U1 = c.material.uniforms; c.userData.t = 0; U1.uSeed.value = Math.floor(Math.random() * 60); U1.uWho.value = [1, 2, 4, 5][Math.floor(Math.random() * 4)]; D.set(v * (0.62 + 0.2 * Math.random()), -v * (0.12 + 0.2 * Math.random()), -2.2).applyQuaternion(camera.quaternion); c.position.copy(camera.position).add(D); c.quaternion.copy(camera.quaternion); c.scale.set(0.40, 0.56, 1); } } wasAway = away; }
      // and he stands at the edge of what one sees. Look at him and there is nobody; the next time he is nearer
      if (stalker && camera) { const d = stalker.userData, U1 = stalker.material.uniforms; stalkT -= haunt > 0 ? dt * (0.45 + haunt) : 0;
        if (d.on) { d.t += dt; D.subVectors(stalker.position, camera.position); const far = D.length(); camera.getWorldDirection(F); const see = F.dot(D) / far; d.seen = see > 0.984 ? d.seen + dt : 0; if (see < 0.2) d.lost += dt; if (d.seen > 0.14 || d.t > 11 || d.lost > 2.5 || far < 2.6 || !(haunt > 0)) { d.on = false; d.t = 0; if (d.seen > 0.14) near = Math.max(4.2, near * 0.78); stalkT = 5 + 9 * Math.random(); } }
        else { d.t += dt; if (stalkT < 0 && d.t > 0.5) { const yaw = (stalkSide = -stalkSide) * (0.50 + 0.22 * Math.random()) * Math.min(1, camera.aspect / 1.6), dist = Math.min(near, 15 - 6 * haunt) * (0.9 + 0.2 * Math.random()); camera.getWorldDirection(F); F.y = 0; F.normalize(); const s = Math.sin(yaw), c = Math.cos(yaw), y = camera.position.y - 0.34; stalker.position.set(camera.position.x + (F.x * c - F.z * s) * dist, y, camera.position.z + (F.z * c + F.x * s) * dist); d.on = true; d.t = d.seen = d.lost = 0; U1.uWho.value = [0, 1, 2, 5][Math.floor(Math.random() * 4)]; U1.uSeed.value = Math.floor(Math.random() * 60); near = near < 4.6 ? 15 : near; } }
        U1.uTear.value = d.on ? 0.95 * smooth(clamp01(d.t / 0.8)) : U1.uTear.value * Math.exp(-26 * dt); U1.uFace.value = d.on ? 1 + 0.9 * clamp01((d.t - 6) / 3) : 1; stalker.visible = U1.uTear.value > 0.02; if (stalker.visible) stalker.rotation.set(0, Math.atan2(camera.position.x - stalker.position.x, camera.position.z - stalker.position.z), 0); }
      for (const c of cracks) { const d = c.userData; if (d.t > 2.2) { if (c.visible) c.visible = false; continue; } d.t += dt; const U1 = c.material.uniforms, on = smooth(clamp01(d.t / 0.09)), k = d.t < 1.0 ? 1 : tug((d.t - 1.0) / 1.0, 4); U1.uTear.value = 0.9 * on * k; U1.uFace.value = d.t < 0.45 ? 0 : 1 + 0.6 * clamp01((d.t - 0.5) / 0.3); U1.uGaze.value.set(0.15 * Math.sin(d.t * 9), -0.1); c.visible = d.t < 2.2; } }
      clock.value = (clock.value + dt) % 600; let nw = 0;
      let n = 0, k = 0, n2 = 0, nd = 0; for (const w of slots) { if (!w.on) continue; w.t += dt; if (w.fl >= 0) w.fl += dt; if (w.t < 0) continue; if (!swordAt(w, o)) { w.on = false; w.at = null; continue; } if (camera) { D.set(0, 0, -0.5 * o.s.z).applyQuaternion(o.q).add(o.p); const d = Math.min(D.distanceTo(camera.position), o.p.distanceTo(camera.position) + 0.4), k1 = 0.22 + 0.78 * smooth(clamp01((d - 0.7) / 2.3)); if (k1 < 1) { o.p.lerp(D.set(0, 0, -o.s.z).applyQuaternion(o.q).add(o.p), 1 - k1); o.s.multiplyScalar(k1); o.streak *= k1; } }   // right before the face it draws in towards its own point: it must not shut the view
        if (w.look.rift && slits) { seeds.setX(nw, (w.i * 0.381 + w.gen * 0.27) % 1); slits.setMatrixAt(nw++, M.compose(o.p, o.q, o.s)); if (o.streak > 0.05) { o.s.set(w.s, w.s, o.streak); smoke.setColorAt(k, c3.setHex(w.look.smoke)); smoke.setMatrixAt(k++, M.compose(o.p, o.q, o.s)); } continue; }
        if (w.look.moon && mesh2.userData.has) { mesh2.setColorAt(n2, c3.setHex(w.look.body)); c3.setHex(w.look.line); line2.setXYZ(n2, c3.r, c3.g, c3.b); mesh2.setMatrixAt(n2++, M.compose(o.p, o.q, o.s)); if (w.kind === 'crown') { const f = w.fl < 0 ? 1 : 1 - smooth(clamp01(w.fl / (w.T * 0.5))); if (f > 0.02) { D.set(0, 0, -0.35 * o.s.z).applyQuaternion(o.q).add(o.p); P1.copy(D).sub(camera?.position ?? D).normalize().multiplyScalar(0.9); D.add(P1); aPh.setXY(nd, 6.2832 * (0.5 + (w.a / SPAN) * -0.46), f * smooth(clamp01(w.t / 0.4))); disc.setMatrixAt(nd++, M.compose(D, camera?.quaternion ?? o.q, T1.setScalar(0.62 * (0.4 + 0.6 * f)))); } } if (o.streak > 0.05) { o.s.set(w.s, w.s, o.streak); smoke.setColorAt(k, c3.setHex(w.look.smoke)); smoke.setMatrixAt(k++, M.compose(o.p, o.q, o.s)); } continue; }
        mesh.setColorAt(n, c3.setHex(w.look.body)); c3.setHex(w.look.line); line.setXYZ(n, c3.r, c3.g, c3.b); mesh.setMatrixAt(n++, M.compose(o.p, o.q, o.s)); if (o.streak > 0.05) { o.s.set(w.s, w.s, o.streak); smoke.setColorAt(k, c3.setHex(w.look.smoke)); smoke.setMatrixAt(k++, M.compose(o.p, o.q, o.s)); } }
      if (slits && (nw || slits.count)) { slits.count = nw; slits.visible = nw > 0; if (nw) slits.instanceMatrix.needsUpdate = seeds.needsUpdate = true; }
      if (n2 || mesh2.count) { mesh2.count = n2; mesh2.visible = n2 > 0; if (n2) mesh2.instanceMatrix.needsUpdate = mesh2.instanceColor.needsUpdate = line2.needsUpdate = true; } if (nd || disc.count) { disc.count = nd; disc.visible = nd > 0; if (nd) disc.instanceMatrix.needsUpdate = aPh.needsUpdate = true; }
      if (n || mesh.count) { mesh.count = n; mesh.visible = has && n > 0; if (n) mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = line.needsUpdate = true; } if (k || smoke.count) { smoke.count = k; smoke.visible = has && k > 0; if (k) smoke.instanceMatrix.needsUpdate = smoke.instanceColor.needsUpdate = true; }
    },
    reset() { for (const w of slots) { w.on = false; w.at = null; } after.length = 0; mesh.count = smoke.count = mesh2.count = disc.count = 0; mesh.visible = smoke.visible = mesh2.visible = disc.visible = sun.visible = false; sunK = seamK = 0; haunt = 0; near = 15; stalkT = 6; if (stalker) { stalker.visible = stalker.userData.on = false; stalker.material.uniforms.uTear.value = 0; } for (const c of cracks) { c.visible = false; c.userData.t = 9; } if (slits) { slits.count = 0; slits.visible = seam.visible = false; } },
  };
}
