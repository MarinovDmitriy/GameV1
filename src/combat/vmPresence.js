// VICTORIA does not stay in the holster. While another weapon is in the hands something of her is left at the edge of sight.
//   "She Never Looks Away"  - now and then a feather comes down past the left or the right edge, and an eye opens on the back of the left hand (of the right one, if
//                             that is the only one there), looks up, and closes the moment it is looked at: when the weapon is held up, or used, or the head is lowered;
//   "A Standing Ovation"    - after a kill two gloves come up in the lower corner and clap. Once, slowly.
// Small, dark, never near the middle. Nothing here is drawn while nothing happens.
import * as THREE from 'three';
import { loadSeraph, seraphReady, makeSeraphActor } from './vmSeraph.js';
import { loadOvation, ovationReady } from './vmOvation.js';
import { makeGloves } from './gloves.js';
import { makeFeathers } from './plumes.js';

const { max, min, sin, exp, PI, abs } = Math, clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
export const KEEP = { eye: [7, 15], stay: [3.4, 5.6], feather: [13, 24], clap: 6.5, clapT: 2.3 };
const EYE = 0.60;   // how large the eye on the hand is, against the one on the gun
export function makePresence(scene, camera, arms, h) {
  let eye = null, plume = null, pair = null; const S = { wait: 5, open: 0, stay: 0, want: 0, side: 'L', drop: 6, clap: -1, rest: 0, run: 0, seen: 0, few: false }, stage = { on: true, up: 0, lo: 0, lid: 0, pupil: 0.4 }, D = { stage };
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), M = new THREE.Matrix4(), rnd = (r) => r[0] + Math.random() * (r[1] - r[0]);
  function hide() { if (eye) eye.root.visible = false; if (plume) plume.clear(); if (pair) pair.mesh.visible = false; S.open = 0; S.want = 0; S.clap = -1; }
  return {
    S, get parts() { return { eye, plume, pair }; }, hide,
    /** Something has died by another hand of hers. */ applaud(skin) { if (skin === 'victoria.y' && S.clap < 0 && S.rest <= 0 && ovationReady()) { S.clap = 0; S.rest = KEEP.clap; } },
    peek() { S.wait = 0; }, shed() { S.drop = 0; },
    /** skin: of the VICTORIA that is carried and not held, or null; o: { calm: nothing is being done, looked: the hand is looked at } */
    update(dt, skin, o) {
      if (!skin) { if (S.on) hide(); S.on = null; return; } if (S.on !== skin) { hide(); S.on = skin; S.wait = 4; S.drop = 5; }
      if (skin === 'victoria.x') {
        if (!seraphReady()) { loadSeraph(); return; } const env = h.env(); if (!env) return;
        if (!eye) { eye = makeSeraphActor(env, { wings: false }); eye.group.position.copy(eye.E).negate(); eye.root = new THREE.Group(); eye.root.add(eye.group); eye.root.visible = false; scene.add(eye.root); plume = makeFeathers(1, env, 4.2); scene.add(plume.mesh); plume.mesh.material.envMapIntensity = 3.2; h.prep?.(eye.root); h.prep?.(plume.mesh); }
        if (!h.few() && (S.drop -= dt) <= 0) { S.drop = rnd(KEEP.feather); const s = Math.random() < 0.6 ? -1 : 1, t = Math.tan(camera.fov * PI / 360), z = 0.85; camera.getWorldPosition(a); plume.burst(a.x + s * z * t * camera.aspect * (0.70 + 0.16 * Math.random()), a.y + z * t * 1.12, a.z - z, 0.03, 0.17, z * t * 2.5); } plume.update(dt);
        const B = arms._dbg?.bones, has = B && arms.shown; S.side = has && arms.has?.('L') === false ? 'R' : 'L'; S.wait -= dt; const shy = !o.calm || o.looked; if (S.want && ((S.stay -= dt) <= 0 || shy)) { S.want = 0; S.wait = rnd(KEEP.eye); S.quick = shy; } else if (!S.want && S.wait <= 0 && !shy && has) { S.want = 1; S.stay = rnd(KEEP.stay); }
        S.open += (S.want - S.open) * (1 - exp(-(S.want ? 3.4 : S.quick ? 20 : 5) * dt)); const on = has && S.open > 0.02; eye.root.visible = !!on; if (!on) return;
        const s = S.side; B[`${s}_wrist`].getWorldPosition(a); B[`${s}_middle1`].getWorldPosition(b); B[`${s}_point1`].getWorldPosition(c); B[`${s}_pink1`].getWorldPosition(X); Y.subVectors(b, a); const L = Y.length(); Y.normalize(); X.sub(c); Z.crossVectors(X, Y).multiplyScalar(s === 'R' ? 1 : -1).normalize(); X.crossVectors(Y, Z).normalize(); camera.getWorldPosition(c); c.sub(a).normalize();
        // it sits at the root of the hand, on whichever side of it can see you: a hand that holds a gun from below turns its back away
        let co = c.dot(Z), si = c.dot(X); const n = 1 / Math.hypot(co, si); co *= n; si *= n; const th = 1 / Math.hypot(co / 0.225, si / 0.330); Z.multiplyScalar(co).addScaledVector(X, si).normalize(); X.crossVectors(Y, Z).normalize(); camera.getWorldPosition(c);
        a.addScaledVector(Y, L * 0.24).addScaledVector(Z, L * th - EYE * (0.013 + 0.018 * (1 - ease(S.open * 1.4)))); c.sub(a).normalize(); Z.lerp(c, 0.8).normalize(); X.crossVectors(Y, Z).normalize(); Y.crossVectors(Z, X); M.makeBasis(X, Y, Z); eye.root.position.copy(a); eye.root.quaternion.setFromRotationMatrix(M); eye.root.scale.setScalar(EYE * (0.55 + 0.45 * ease(S.open * 1.6)));
        stage.lid = max(0, 1.05 * ease((S.open - 0.30) / 0.6)); stage.pupil = 0.62 - 0.40 * S.open; eye.rig.S.blT = max(eye.rig.S.blT, 0.4); eye.rig.drive(dt, D); eye.gone.value = 1 - ease(S.open * 3);
        return;
      }
      if (skin !== 'victoria.y') return; if (S.rest > 0) S.rest -= dt; if (!ovationReady()) { loadOvation(); return; } const env = h.env(); if (!env) return;
      if (!pair) { pair = makeGloves(1, env); pair.mesh.name = 'gloves'; pair.U.uRing.value = 0; pair.U.uSize.value = 2.5; pair.U.uSink.value = 0.24; pair.U.uWay.value = 0.45; if (pair.mesh.material.envMapIntensity != null) pair.mesh.material.envMapIntensity *= 1.7; scene.add(pair.mesh); h.prep?.(pair.mesh); }
      if (S.clap < 0) return; const t = (S.clap += dt), T = KEEP.clapT; if (t > T) { S.clap = -1; pair.mesh.visible = false; return; } const k = Math.tan(camera.fov * PI / 360), z = 0.62; camera.getWorldPosition(a);
      pair.mesh.visible = true; pair.mesh.position.set(a.x - z * k * camera.aspect * 0.74, a.y - z * k * 0.70, a.z - z); pair.U.uRise.value = ease(t / 0.55) * (1 - ease((t - 1.65) / 0.55)); pair.U.uApart.value = 1.25; const u = clamp((t - 0.45) / 1.05); pair.U.uClap.value = 0.35 + 0.65 * (u < 0.45 ? 0.23 * ease(u / 0.45) : u < 0.62 ? 0.23 + 0.77 * ((u - 0.45) / 0.17) ** 2 : 1 + 0.40 * ease((u - 0.72) / 0.28));
    },
  };
}
