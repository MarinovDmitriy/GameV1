// What VICTORIA's two Condemned do in the world when a VERDICT is passed (and, larger, when nothing has missed for thirty rounds).
//   wings  - "She Never Looks Away": behind the one who is judged four wings and one eye unfold in the air. It looks at you, then down at them, and closes over them.
//   ring   - "A Standing Ovation": gloved hands come out of the floor round them and clap in a light that has no lamp, and then all drop at the same moment.
// They stand behind or around the judged and in the depth of the world: whoever is in front stays in front. One of each is made, it is moved about and never made again;
// a new one does not start before the old is over and REST has passed. Looks only.
import * as THREE from 'three';
import { GFX } from '../core/gfx.js';
import { SKIN } from './vmTime.js';
import { loadSeraph, seraphReady, makeSeraphActor } from './vmSeraph.js';
import { loadOvation, ovationReady } from './vmOvation.js';
import { makeGloves } from './gloves.js';
import { makeFeathers } from './plumes.js';

const { min, max, sin, cos, exp, PI } = Math, clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
export const ACT = { wings: 1.95, ring: 2.50, rest: 3.2, wait: 0.02 };
/** The way of the wings: here 0..1, open, shut, and where it looks (0 at you, 1 at them). */
export function wingsAt(t) { return { here: ease(t / 0.24) * (1 - ease((t - 1.42) / 0.46)), open: ease((t - 0.04) / 0.32), shut: ease((t - 0.98) / 0.30), down: ease((t - 0.52) / 0.16) }; }
export function ringAt(t) { return { rise: 1.4 * ease(t / 0.55) * (1 - ease((t - 2.02) / 0.13)), rate: 2.1 + 2.4 * ease((t - 0.5) / 0.8), lit: ease((t - 0.08) / 0.35) * (1 - ease((t - 2.02) / 0.10)) }; }
const KIND = { 'victoria.x': 'wings', 'victoria.y': 'ring' };

function coneMesh() {   // dust in a light: brighter along the middle, nothing at the rim, gone before the floor and before the top
  const g = new THREE.CylinderGeometry(0.34, 1, 1, 40, 1, true); g.translate(0, 0.5, 0); const U = { uLit: { value: 0 }, uT: SKIN.time, uTint: { value: new THREE.Color(0.150, 0.114, 0.088) } };
  const m = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide, vertexShader: 'varying vec3 vN, vV; varying vec2 vU; void main() { vU = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }', fragmentShader: 'varying vec3 vN, vV; varying vec2 vU; uniform float uLit, uT; uniform vec3 uTint; void main() { vec3 v = normalize(vV); float f = abs(dot(normalize(vN.xz + 1e-5), normalize(v.xz + 1e-5))), d = 0.82 + 0.18 * sin(vU.x * 44.0 + uT * 0.5) * sin(vU.y * 9.0 - uT * 0.7 + vU.x * 12.0); gl_FragColor = vec4(uTint * pow(f, 2.6) * d * smoothstep(1.0, 0.45, vU.y) * smoothstep(0.0, 0.10, vU.y) * uLit, 1.0); }' });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; const f = new THREE.PlaneGeometry(2, 2); f.rotateX(-PI / 2); const p = new THREE.Mesh(f, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, vertexShader: 'varying vec2 vU; void main() { vU = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 vU; uniform float uLit; uniform vec3 uTint; void main() { float r = length(vU); gl_FragColor = vec4(uTint * 0.9 * smoothstep(1.0, 0.72, r) * (0.75 + 0.25 * r) * uLit, 1.0); }' })); p.frustumCulled = false; return { cone: o, pool: p, U };
}

/** h: { env() → the light the weapons are seen in, prep(object): compile it ahead, ground(x, z, y) → the floor } */
export function makeWorldActs(scene, h) {
  let wings = null, ring = null; const W = { t: -1, m: null, s: 1, x: 0, y: 0, z: 0, up: 0, fall: false }, R = { t: -1, n: 0 }, rest = { wings: 0, ring: 0 }, full = { wings: false, ring: false }, stage = { on: true, up: 0, lo: 0, lid: 1, pupil: 0.3, shut: 0 }, D = { stage }, few = () => GFX.particles < 0.6;
  function build(kind) {
    if (few()) return false; if (kind === 'wings') { if (wings) return true; if (!seraphReady()) { loadSeraph(); return false; } const env = h.env(); if (!env) return false; wings = makeSeraphActor(env, { big: 1.75 }); wings.feathers = makeFeathers(9, env); const g = (wings.root = new THREE.Group()); g.visible = false; wings.group.position.copy(wings.E).negate(); g.add(wings.group); scene.add(g, wings.feathers.mesh); h.prep?.(g); h.prep?.(wings.feathers.mesh); return true; }
    if (ring) return true; if (!ovationReady()) { loadOvation(); return false; } const env = h.env(); if (!env) return false; { const G = makeGloves(8, env), C = coneMesh(); ring = { mesh: G.mesh, U: G.U, cone: C.cone, pool: C.pool, L: C.U, root: new THREE.Group() }; } ring.mesh.visible = true; ring.root.visible = false; ring.root.add(ring.mesh, ring.cone, ring.pool); scene.add(ring.root); h.prep?.(ring.root); return true;
  }
  return {
    /** A gun of this skin has come into the hands: be ready before it is needed. */ wake(skin) { if (KIND[skin]) build(KIND[skin]); },
    /** skin: whose, m: who, eye: from where, top: nothing has missed for thirty rounds */
    judge(skin, m, eye, top = false) {
      const k = KIND[skin]; if (!k || !m) return false; const first = top && !full[k]; full[k] = top; if (rest[k] > 0 && !(first && (k === 'wings' ? W.t : R.t) < 0)) return false; if (!build(k)) return false; const big = top ? 1.18 : 1, r = m.radius ?? 0.5, H = m.height ?? 1.8, dx = m.x - eye.x, dz = m.z - eye.z, d = Math.hypot(dx, dz) || 1; rest[k] = ACT[k] + ACT.rest;
      if (k === 'wings') { W.t = -ACT.wait; W.m = m; W.s = clamp(24 + d * 0.75 + 4.5 * max(0, H - 1.8), 24, 64) * big; W.x = m.x; W.y = m.y; W.z = m.z; W.up = H; W.r = r; W.ax = dx / d; W.az = dz / d; W.fall = false; const g = wings.root; g.scale.setScalar(W.s); g.rotation.set(0, Math.atan2(-dx, -dz), 0); }
      else { R.t = 0; R.n = 0; const y = h.ground?.(m.x, m.z, m.y) ?? m.y, q = clamp(0.75 + 0.22 * H, 0.9, 2.4) * big, g = ring.root; g.position.set(m.x, y, m.z); g.rotation.y = (m.x * 3.7 + m.z) % 6.28; ring.U.uRing.value = r + 0.85 * q; ring.U.uSize.value = 19 * q; ring.U.uStand.value = 0.42 * q; ring.U.uSink.value = 2.1 * q; ring.cone.scale.set(r + 1.6 * q, 6.4 * q, r + 1.6 * q); ring.pool.scale.setScalar(r + 1.75 * q); }
      return true;
    },
    get busy() { return W.t > -1 && W.m !== null || R.t >= 0; }, get dbg() { return { W, R, wings, ring }; },
    update(dt) {
      if (rest.wings > 0) rest.wings -= dt; if (rest.ring > 0) rest.ring -= dt;
      if (W.m) {
        W.t += dt; const t = W.t; if (t > ACT.wings) { W.m = null; W.t = -1; wings.root.visible = false; } else {
          const m = W.m; if (m.active && m.state !== 'dead') { W.x = m.x; W.y = m.y; W.z = m.z; } const A = wingsAt(t), s = W.s, g = wings.root, back = W.r + 0.35 + 0.030 * s; g.visible = t >= 0; g.position.set(W.x + W.ax * back, W.y + W.up + 0.068 * s - 0.052 * s * A.shut + 0.05 * sin(t * 2.6), W.z + W.az * back); wings.gone.value = 1 - A.here; g.scale.setScalar(s * (0.62 + 0.38 * A.open)); g.rotation.x = 0.10 * A.open + 0.34 * A.shut;
          stage.up = 0.04 + 1.0 * A.open + 0.05 * sin(t * 6); stage.lo = 0.04 + 0.95 * A.open - 0.05 * sin(t * 6); stage.shut = A.shut; stage.lid = 0.15 + 0.95 * ease((t - 0.22) / 0.16) - 1.0 * ease((t - 1.16) / 0.12); stage.pupil = 0.75 - 0.62 * ease((t - 0.50) / 0.20); wings.rig.S.blT = 9; wings.rig.drive(dt, D); wings.rig.U.uAim.value.set(0, 0.084 - (W.up * 0.5 + 0.05 * s) / s, 0.104 + back / s, 0.62 * A.down); wings.rig.U.uStreak.value = A.open;
          if (!W.fall && t > 1.36) { W.fall = true; wings.feathers.burst(W.x, W.y + W.up + 0.3, W.z, 0.8 + 0.02 * s, 0.022 * s); }
        }
      }
      if (wings) wings.feathers.update(dt);
      if (R.t >= 0) { R.t += dt; if (R.t > ACT.ring) { R.t = -1; ring.root.visible = false; } else { const A = ringAt(R.t); ring.root.visible = true; R.n += dt * A.rate; ring.U.uRise.value = A.rise; ring.U.uClap.value = R.n; ring.L.uLit.value = A.lit * (0.90 + 0.10 * sin(R.t * 31)); } }
    },
    reset() { W.m = null; W.t = -1; R.t = -1; rest.wings = rest.ring = 0; full.wings = full.ring = false; if (wings) { wings.root.visible = false; wings.feathers.clear(); } if (ring) ring.root.visible = false; },
  };
}
