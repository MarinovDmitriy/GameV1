// Flying eyes: the Gazer (rams) and the Weeper (spits globes). One instanced mesh per kind plus one for the globes, so three
// draw calls at most and none while there are no eyes. Models: tools/pipeline/py/eye.py, which also explains uv1 / uv2.
// Reads mob state only (state, velocity, yaw), so host, client and solo draw the same thing.
import * as THREE from 'three';
import { glbParts } from '../world/glbProps.js';
import { MAX_MOBS } from './mobs.js';

const CAP = 48, GLOBES = 60;
const LOOK = {
  gazer: { glow: 0xff3014, rest: 0.4, calm: [0, -0.35, 0], flesh: 0x7a0c12 },
  weeper: { glow: 0xff7a1c, rest: 1.1, calm: [0, 0, 0], flesh: 0x3a0a18 },
};
const VH = `attribute vec2 uv1; attribute vec2 uv2; attribute vec4 iA; attribute vec4 iV; attribute vec4 iE; uniform float uT;
varying float vPart; varying vec4 vI; varying vec4 vE; varying float vTip;`;
// iA = (wind-up, jaw, hit flash, seed)  iV = (drag of the nerves, stun)  iE = (elite colour, strength)
const VB = `#include <begin_vertex>
  vPart = uv2.x; vI = iA; vE = iE; vTip = uv1.x;
  { float w = uv1.x, w2 = w * w, ph = uv1.y * 6.2832 + iA.w * 40.0;
    if (w > 0.0) {
      transformed.xy *= 1.0 + w * iA.x * 0.7;
      transformed += iV.xyz * w2 * 1.7;
      transformed += vec3(sin(uT * 2.6 + ph + w * 5.0), cos(uT * 2.1 + ph * 1.7 + w * 4.0), sin(uT * 1.9 + ph * 0.6 + w * 3.0)) * w * (0.16 + 0.12 * iA.x);
    }
    if (uv2.y > 0.0) { float a = uv2.y * iA.y * 0.5, c = cos(a), s = sin(a); transformed.yz = vec2(c * transformed.y - s * transformed.z, s * transformed.y + c * transformed.z); }
    if (uv2.x > 5.5) { float f = fract(uT * 0.4 + uv1.y + iA.w * 7.0); transformed *= mix(0.86, 1.0, smoothstep(0.0, 0.4, f)); float d = max(0.0, f - 0.4); transformed.y -= d * d * 11.0; }
  }`;
const FH = `uniform float uT; uniform vec3 uGlow; varying float vPart; varying vec4 vI; varying vec4 vE; varying float vTip;`;

export function makeEyeMobs(scene, fx) {
  const uT = { value: 0 }, sets = {}, mem = Array.from({ length: MAX_MOBS }, () => ({ gen: -1 }));
  const at = (g, name, n, size) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * size), size).setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, a); return a; };
  const inst = (g, m, n) => { const im = new THREE.InstancedMesh(g, m, n); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false; im.count = 0; im.visible = false; scene.add(im); return im; };
  function build(type) {
    const src = glbParts(type)?.[0]; if (!src) return null;
    const g = src.g.clone(), mat = src.m.clone(), glow = { value: new THREE.Color(LOOK[type].glow) };
    mat.side = THREE.DoubleSide; mat.metalness = 0; mat.roughness = 0.5;
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uT = uT; sh.uniforms.uGlow = glow;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + VH).replace('#include <begin_vertex>', VB);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + FH)
        .replace('#include <color_fragment>', `#include <color_fragment>
  vec3 base = diffuseColor.rgb; float wet = step(vPart, 1.5), iris = wet * step(0.5, vPart), iron = step(3.5, vPart) * step(vPart, 4.5), maw = step(4.5, vPart) * step(vPart, 5.5), drip = step(5.5, vPart);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.22, 0.01, 0.015), maw * 0.85); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.3, 0.0, 0.01), drip);
  diffuseColor.rgb = mix(diffuseColor.rgb, vE.rgb * (0.25 + dot(base, vec3(0.5))), vE.a * 0.6 * (1.0 - iris));`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
  roughnessFactor = mix(mix(mix(0.55, 0.4, iron), 0.16, wet), 0.12, max(maw, drip));`)
        .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
  metalnessFactor = iron * 0.55;`)
        .replace('#include <opaque_fragment>', `
  { vec3 Vd = normalize(vViewPosition); float fr = pow(1.0 - abs(dot(normal, Vd)), 2.6), pulse = 0.85 + 0.15 * sin(uT * 5.0 + vI.w * 30.0), wind = vI.x;
    outgoingLight += base * 0.34;                                                   // legible on the darkest maps
    outgoingLight += iris * base * (0.7 + 1.1 * wind) * pulse;
    outgoingLight += uGlow * (wet - iris) * wind * (0.03 + 0.5 * clamp((base.r - base.g) * 2.0, 0.0, 1.0));   // the veins light up
    outgoingLight += uGlow * maw * (0.12 + 0.9 * vI.y);
    outgoingLight += uGlow * (1.0 - wet) * vTip * vTip * wind * 0.22;                       // light runs down the nerves
    outgoingLight += mix(uGlow * 0.22 + vec3(0.05, 0.03, 0.05), vE.rgb * (1.3 + 0.4 * pulse), vE.a) * fr * (1.0 + 0.25 * wind);
    outgoingLight += vec3(1.0, 0.85, 0.75) * vI.z * 0.35; }
#include <opaque_fragment>`);
    };
    mat.customProgramCacheKey = () => 'eye-mob';
    return { im: inst(g, mat, CAP), A: at(g, 'iA', CAP, 4), V: at(g, 'iV', CAP, 4), E: at(g, 'iE', CAP, 4), n: 0 };
  }

  // ---- globes: a clot of blood with light inside and a torn tail. Local +Z is the way it flies.
  const gg = new THREE.IcosahedronGeometry(1, 3), gA = at(gg, 'iA', GLOBES, 2);
  const globes = inst(gg, new THREE.ShaderMaterial({ uniforms: { uT }, toneMapped: false,
    vertexShader: `attribute vec2 iA; uniform float uT; varying vec3 vN; varying vec3 vV; varying vec3 vP; varying float vK;
void main(){ vec3 p = position; float back = max(0.0, -p.z), t = uT * 7.0 + iA.x * 6.0; vP = p; vK = back;
  p *= 1.0 + 0.09 * sin(p.x * 5.0 + t) * sin(p.y * 4.0 - t * 0.8) + 0.05 * sin(p.z * 9.0 + t);
  p.xy *= 1.0 - back * 0.62; p.z -= back * back * 2.3 * iA.y; p.x += sin(p.z * 2.2 + t) * 0.16 * back; p.y += cos(p.z * 1.9 + t) * 0.16 * back;
  vec4 w = modelMatrix * instanceMatrix * vec4(p, 1.0); vN = normalize(mat3(instanceMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uT; varying vec3 vN; varying vec3 vV; varying vec3 vP; varying float vK;
void main(){ float f = clamp(dot(normalize(vN), normalize(vV)), 0.0, 1.0), t = uT * 2.4;
  float n = sin(vP.x * 6.0 + t + 2.0 * sin(vP.y * 5.0 - t)) * sin(vP.y * 7.0 + 1.7 * sin(vP.z * 6.0 + t)); float crack = smoothstep(0.34, 0.0, abs(n));
  vec3 c = mix(vec3(0.16, 0.0, 0.01), vec3(0.62, 0.02, 0.02), pow(f, 1.5)); c += vec3(1.0, 0.3, 0.06) * crack * (0.35 + 0.65 * f) * (1.0 - 0.7 * vK); c += vec3(1.0, 0.62, 0.28) * smoothstep(0.72, 1.0, f) * 0.75 * (1.0 - vK);
  c += vec3(1.0, 0.12, 0.05) * pow(1.0 - f, 3.0) * 0.8; gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}` }), GLOBES);

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(), el = new THREE.Color(), d3 = new THREE.Vector3(), FWD = new THREE.Vector3(0, 0, 1);
  const rnd = () => Math.random() - 0.5;
  /** Where a globe bursts (every machine sees its own copy of the globe hit something). */
  fx.globe = (x, y, z) => { fx.im.splash(x, y, z, 1.5, 0xa00a14, 0.42, 0); fx.im.ball(x, y, z, 0.3, 1.15, 0xff3a18, 0.26, 0.15); for (let i = 0; i < 9; i++) fx.emit(x, y, z, rnd() * 7, 1 + Math.random() * 4, rnd() * 7, 0.16 + Math.random() * 0.16, i % 3 ? 0x8e0810 : 0xff5a28, 0.45, { g: -13, drag: 0.6, a: 0.95 }); };
  /** A rammer has met a wall. */
  fx.bonk = (x, y, z) => { fx.im.splash(x, y, z, 1.1, 0x9a0a14, 0.35, 0); fx.im.splash(x, y, z, 1.3, 0xb8a898, 0.3, 2); fx.sparks(x, y, z, 0xffc890, 10, 6); };
  return {
    sets,
    /** Death: the ball bursts. Blood, jelly, and a pool on the floor below. */
    burst(m, groundY) {
      const h = m.height ?? 1.1, r = h * 0.55, y = m.y + h * 0.5, L = LOOK[m.type] ?? LOOK.gazer, elite = m.affix ? m.eliteColor : null;
      fx.im.ball(m.x, y, m.z, r * 0.8, r * 1.6, 0x4a0408, 0.3, 0.95); fx.im.splash(m.x, y, m.z, r * 3.4, 0xa8101a, 0.5, 0); fx.im.splash(m.x, y, m.z, r * 2.2, elite ?? L.glow, 0.2, 1);
      fx.im.crack(m.x, groundY, m.z, 1.5 + r, 0x8e0e1c, 5, 1);
      for (let i = 0; i < 22; i++) { const a = Math.random() * 6.283, v = 2 + Math.random() * 6; fx.emit(m.x, y, m.z, Math.cos(a) * v, Math.random() * 6 - 1, Math.sin(a) * v, 0.16 + Math.random() * 0.24, i % 4 ? (i % 2 ? 0x8a0710 : L.flesh) : 0xd8c0a4, 0.55 + Math.random() * 0.35, { g: -14, drag: 0.5, a: 0.95 }); }
    },
    update(dt, mobs, P, hazards) {
      uT.value = (uT.value + dt) % 3600; const t = uT.value;
      for (const type in LOOK) { const S = sets[type] ??= build(type); if (S) S.n = 0; }
      for (const m of mobs.list) {
        const L = m.active && LOOK[m.type], S = L && sets[m.type]; if (!S || S.n >= CAP || m.state === 'dead' || m.hidden) continue;
        const M = mem[m.i], h = m.height, cy = m.y + h * 0.5;
        if (M.gen !== m.gen) Object.assign(M, { gen: m.gen, y: m.y, vx: 0, vy: 0, vz: 0, pitch: 0, wind: 0, jaw: 0, lx: 0, ly: 0, lz: 0, stun: 0, drip: Math.random() });
        const k = (r) => 1 - Math.exp(-r * dt);
        if (dt > 0) { const vy = (m.y - M.y) / dt; M.y = m.y; M.vx += (m.vx - M.vx) * k(9); M.vy += (Math.max(-25, Math.min(25, vy)) - M.vy) * k(9); M.vz += (m.vz - M.vz) * k(9); }
        const sp = Math.hypot(M.vx, M.vz), ram = m.type === 'gazer' && m.state === 'recover' && sp > 8, stun = m.type === 'gazer' && m.state === 'recover' && !ram && m.t > 0.25, wind = m.state === 'windup' ? Math.min(1, m.t / 0.6) : m.type === 'weeper' && m.state === 'recover' ? Math.max(0, 1 - m.t / 0.7) : ram ? 0.8 : 0;
        M.wind += (wind - M.wind) * k(14); M.jaw += ((ram || (m.state === 'windup' && m.t > 0.35) ? 1 : 0.12 + 0.12 * Math.sin(t * 2 + m.i)) - M.jaw) * k(16); M.stun += ((stun ? 1 : 0) - M.stun) * k(8);
        // the gaze
        const dx = P.x - m.x, dz = P.z - m.z, want = ram ? -Math.atan2(M.vy, sp) : -Math.atan2(P.y + 1.4 - cy, Math.max(0.6, Math.hypot(dx, dz)));
        M.pitch += (Math.max(-1.1, Math.min(1.1, want + M.stun * 0.7 - (m.type === 'gazer' && !stun ? 0.24 : 0))) - M.pitch) * k(10);
        const shake = m.state === 'windup' ? M.wind * (m.type === 'gazer' ? 0.075 : 0.03) : 0, life = m.state === 'spawn' ? Math.max(0.05, 1 - m.spawnT / 0.6) : 1;
        const swell = life * (1 + (m.type === 'weeper' ? 0.2 : 0.09) * M.wind + 0.02 * Math.sin(t * 3 + m.i)) * (1 + 0.07 * m.hitFlash);
        const c = Math.cos(m.yaw), n = Math.sin(m.yaw), side = M.vx * c - M.vz * n;
        q.setFromEuler(e.set(M.pitch, m.yaw, -side * 0.045 + M.stun * Math.sin(t * 17) * 0.4 + 0.05 * Math.sin(t * 1.3 + m.i), 'YXZ'));
        m4.compose(p.set(m.x + rnd() * shake, cy + rnd() * shake, m.z + rnd() * shake), q, s.setScalar(h * 0.5 * swell)); S.im.setMatrixAt(S.n, m4);
        // nerves drag behind: world velocity turned into the model's space, plus their own weight
        const g = 0.055, cl = (v) => Math.max(-1.4, Math.min(1.4, v)); d3.set(cl(-M.vx * g), cl(-M.vy * g) + L.calm[1] - M.stun * 0.8, cl(-M.vz * g)).applyQuaternion(q.invert());
        M.lx += (d3.x - M.lx) * k(6); M.ly += (d3.y - M.ly) * k(6); M.lz += (d3.z - M.lz) * k(6);
        S.A.setXYZW(S.n, M.wind, Math.max(0, M.jaw), Math.min(1, m.hitFlash), (m.i * 0.618) % 1); S.V.setXYZW(S.n, M.lx, M.ly, M.lz, M.stun);
        if (m.affix || m.elite) { el.set(m.eliteColor ?? 0xffffff); S.E.setXYZW(S.n, el.r, el.g, el.b, 1); } else S.E.setXYZW(S.n, 0, 0, 0, 0);
        S.n++;
        // air effects: blood torn off by speed, light drawn in by the weeper, a drop now and then
        if (dx * dx + dz * dz > 45 * 45 || dt <= 0) continue;
        if (ram && Math.random() < dt * 60) fx.emit(m.x - M.vx * 0.03 + rnd() * 0.5, cy + rnd() * 0.5, m.z - M.vz * 0.03 + rnd() * 0.5, M.vx * 0.15, 0.4, M.vz * 0.15, 0.22 + Math.random() * 0.25, Math.random() < 0.3 ? 0xff4a20 : 0x7a0810, 0.4, { grow: 0.6, drag: 1.5, a: 0.8 });
        if (m.type === 'weeper' && m.state === 'windup' && Math.random() < dt * 45) { const a = Math.random() * 6.283, r = 1.5, X = m.x + n * h * 0.55, Z = m.z + c * h * 0.55; fx.emit(X + Math.cos(a) * r * c, cy + Math.sin(a) * r, Z - Math.cos(a) * r * n, -Math.cos(a) * c * r * 3, -Math.sin(a) * r * 3, Math.cos(a) * n * r * 3, 0.16, Math.random() < 0.5 ? 0xff7a2a : 0xb01018, 0.32, { a: 0.95 }); }
        if ((M.drip -= dt) < 0) { M.drip = 0.5 + Math.random() * 0.9; fx.emit(m.x + rnd() * h * 0.5, m.y - 0.05, m.z + rnd() * h * 0.5, 0, 0, 0, 0.09, 0x8a0710, 0.7, { g: -9, a: 0.95 }); }
      }
      for (const type in sets) { const S = sets[type]; if (!S) continue; S.im.count = S.n; S.im.visible = S.n > 0; if (S.n) S.im.instanceMatrix.needsUpdate = S.A.needsUpdate = S.V.needsUpdate = S.E.needsUpdate = true; }
      let ng = 0;
      for (const o of hazards.projs) {
        if (o.kind !== 'globe' || ng >= GLOBES) continue;
        d3.set(o.vx, o.vy, o.vz).normalize(); const born = Math.min(1, o.age * 6);
        m4.compose(p.set(o.x, o.y, o.z), q.setFromUnitVectors(FWD, d3), s.setScalar(o.r * 1.05 * (0.4 + 0.6 * born))); globes.setMatrixAt(ng, m4); gA.setXY(ng, (o.id * 0.37) % 1, born); ng++;
        if (dt > 0 && Math.random() < dt * 34) fx.emit(o.x - d3.x * o.r + rnd() * 0.3, o.y - d3.y * o.r + rnd() * 0.3, o.z - d3.z * o.r + rnd() * 0.3, d3.x * 1.5, 0, d3.z * 1.5, 0.12 + Math.random() * 0.2, Math.random() < 0.35 ? 0xff5a22 : 0x860810, 0.5, { g: -3, grow: 0.2, drag: 1, a: 0.85 });
      }
      globes.count = ng; globes.visible = ng > 0; if (ng) globes.instanceMatrix.needsUpdate = gA.needsUpdate = true;
    },
  };
}
