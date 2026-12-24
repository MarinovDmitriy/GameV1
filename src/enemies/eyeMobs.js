// Flying eyes: the Gazer (rams) and the Weeper (spits globes). One instanced mesh per kind plus one for the globes, so three
// draw calls at most and none while there are no eyes. Models: tools/pipeline/py/eye.py, which also explains uv1 / uv2.
// Reads mob state only (state, velocity, yaw), so host, client and solo draw the same thing.
import * as THREE from 'three';
import { glbParts } from '../world/glbProps.js';
import { MAX_MOBS, AI } from './mobs.js';
import { rear, gulp, spit } from './eyeMoves.js';

const CAP = 48, GLOBES = 60, HUSKS = 12, THROE = 0.12, HUSK = 1.7;
const LOOK = {
  gazer: { glow: 0xff3014, rest: 0.4, calm: [0, -0.35, 0], iris: 0.461, flesh: 0x7a0c12 },
  weeper: { glow: 0xff7a1c, rest: 1.1, calm: [0, 0, 0], iris: 0.568, flesh: 0x3a0a18 },
};
const VH = `attribute vec2 uv1; attribute vec2 uv2; attribute vec4 iA; attribute vec4 iV; attribute vec4 iE; uniform float uT;
varying float vPart; varying vec4 vI; varying vec4 vE; varying float vTip; varying vec3 vL;`;
// iA = (wind-up, jaw, hit flash, seed)  iV = (drag of the nerves, how wide the pupil is)  iE = (elite colour, strength)
const VB = `#include <begin_vertex>
  vPart = uv2.x; vI = iA; vE = iE; vTip = uv1.x; vL = vec3(position.xy, iV.w);
  { float w = uv1.x, w2 = w * w, ph = uv1.y * 6.2832 + iA.w * 40.0;
    if (w > 0.0) {
      transformed.xy *= 1.0 + w * iA.x * 0.7;
      transformed += iV.xyz * w2 * 1.7;
      transformed += vec3(sin(uT * 2.6 + ph + w * 5.0), cos(uT * 2.1 + ph * 1.7 + w * 4.0), sin(uT * 1.9 + ph * 0.6 + w * 3.0)) * w * (0.16 + 0.12 * iA.x);
    }
    if (uv2.y > 0.0) { float a = uv2.y * iA.y * 0.5, c = cos(a), s = sin(a); transformed.yz = vec2(c * transformed.y - s * transformed.z, s * transformed.y + c * transformed.z); }
    if (uv2.x > 5.5) { float f = fract(uT * 0.4 + uv1.y + iA.w * 7.0); transformed *= mix(0.86, 1.0, smoothstep(0.0, 0.4, f)); float d = max(0.0, f - 0.4); transformed.y -= d * d * 11.0; }
  }`;
const FH = `uniform float uT; uniform float uIris; uniform vec3 uGlow; varying float vPart; varying vec4 vI; varying vec4 vE; varying float vTip; varying vec3 vL;`;

export function makeEyeMobs(scene, fx) {
  const uT = { value: 0 }, sets = {}, mem = Array.from({ length: MAX_MOBS }, () => ({ gen: -1 }));
  const at = (g, name, n, size) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * size), size).setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, a); return a; };
  const inst = (g, m, n) => { const im = new THREE.InstancedMesh(g, m, n); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false; im.count = 0; im.visible = false; scene.add(im); return im; };
  function build(type) {
    const src = glbParts(type)?.[0]; if (!src) return null;
    const g = src.g.clone(), mat = src.m.clone(), glow = { value: new THREE.Color(LOOK[type].glow) };
    mat.side = THREE.DoubleSide; mat.metalness = 0; mat.roughness = 0.5;
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uT = uT; sh.uniforms.uGlow = glow; sh.uniforms.uIris = { value: LOOK[type].iris };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + VH).replace('#include <begin_vertex>', VB);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + FH)
        .replace('#include <color_fragment>', `#include <color_fragment>
  vec3 base = diffuseColor.rgb; float wet = step(vPart, 1.5), iris = wet * step(0.5, vPart), iron = step(3.5, vPart) * step(vPart, 4.5), maw = step(4.5, vPart) * step(vPart, 5.5), drip = step(5.5, vPart);
  vec2 pu = vL.xy / (uIris * vec2(0.1 + 0.56 * vL.z, 0.9)); float pupil = iris * smoothstep(1.1, 0.86, length(pu)) * smoothstep(0.02, 0.1, vL.z); diffuseColor.rgb *= 1.0 - 0.96 * pupil; base *= 1.0 - 0.96 * pupil;   // the slit opens wide while it only watches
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
    mat.customProgramCacheKey = () => 'eye-mob2';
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
  // dying ones: a last throe, then the ball bursts and its empty skin drops, folds up on the floor and is gone
  const husks = Array.from({ length: HUSKS }, () => ({ on: false, t: 0, type: '', x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, pitch: 0, roll: 0, spin: 0, h: 1, gy: 0, seed: 0, elite: null })); let hn = 0;
  function pop(o) {
    const r = o.h * 0.55, y = o.y, L = LOOK[o.type];
    fx.im.ball(o.x, y, o.z, r * 0.8, r * 1.6, 0x4a0408, 0.3, 0.95); fx.im.splash(o.x, y, o.z, r * 3.4, 0xa8101a, 0.5, 0); fx.im.splash(o.x, y, o.z, r * 2.2, o.elite ?? L.glow, 0.2, 1);
    fx.im.crack(o.x, o.gy, o.z, 1.5 + r, 0x8e0e1c, 5, 1);
    for (let i = 0; i < 22; i++) { const a = Math.random() * 6.283, v = 2 + Math.random() * 6; fx.emit(o.x, y, o.z, Math.cos(a) * v, Math.random() * 6 - 1, Math.sin(a) * v, 0.16 + Math.random() * 0.24, i % 4 ? (i % 2 ? 0x8a0710 : L.flesh) : 0xd8c0a4, 0.55 + Math.random() * 0.35, { g: -14, drag: 0.5, a: 0.95 }); }
  }
  function drawHusks(dt) {
    for (const o of husks) {
      const S = o.on && sets[o.type]; if (!S) continue; const was = o.t; o.t += dt; if (o.t >= HUSK) { o.on = false; continue; }
      let sx, sy, sz, wind = 0, jaw = 1, pup = 0, up = 0;
      if (o.t < THROE) { const k = o.t / THROE; sx = sy = 1 + 0.3 * k; sz = 1 + 0.12 * k; wind = k; pup = 0.4 + 0.6 * k; up = -0.5; }
      else {
        if (was < THROE) { pop(o); o.vy = 2.6; }
        const k = o.t - THROE, lie = o.y <= o.gy + 0.09 * o.h, fade = Math.min(1, (HUSK - o.t) / 0.35);
        if (!lie) { o.vy -= 17 * dt; o.x += o.vx * dt; o.y = Math.max(o.gy + 0.08 * o.h, o.y + o.vy * dt); o.z += o.vz * dt; o.roll += o.spin * dt; o.pitch += o.spin * 0.7 * dt; } else { const q = 1 - Math.exp(-14 * dt); o.pitch += (-1.45 - o.pitch) * q; o.roll += (0.2 * o.spin - o.roll) * q * 0.3; }   // ends on its back, staring up
        const soft = Math.exp(-9 * k), flap = 0.08 * Math.sin(k * 38) * soft; sx = (0.72 + 0.4 * soft + flap) * (lie ? 1.12 : 1) * fade; sy = (0.66 + 0.45 * soft - flap) * fade; sz = (lie ? 0.2 : 0.42 + 0.5 * soft) * fade; pup = 1; up = lie ? 0 : 0.6; wind = -0.55 * (1 - soft);   // the light in it goes out
       
      }
      if (S.n >= CAP) continue;
      const sh = o.t < THROE ? 0.05 * o.h : 0; q.setFromEuler(e.set(o.pitch, o.yaw, o.roll, 'YXZ')); s.set(sx, sy, sz).multiplyScalar(o.h * 0.5); m4.compose(p.set(o.x + rnd() * sh, o.y + rnd() * sh, o.z + rnd() * sh), q, s); S.im.setMatrixAt(S.n, m4);
      d3.set(-o.vx * 0.05, up, -o.vz * 0.05).applyQuaternion(q.invert()); S.A.setXYZW(S.n, wind, jaw, 0, o.seed); S.V.setXYZW(S.n, d3.x, d3.y, d3.z, pup); if (o.elite != null) { el.set(o.elite); S.E.setXYZW(S.n, el.r, el.g, el.b, 1); } else S.E.setXYZW(S.n, 0, 0, 0, 0); S.n++;
    }
  }
  return {
    sets,
    /** Death: the ball bursts. Blood, jelly, and a pool on the floor below. */
    burst(m, groundY) {
      const o = husks[hn = (hn + 1) % HUSKS]; if (o.on && o.t < THROE) pop(o);   // a massacre: the oldest one skips its last moment
      const M = mem[m.i], h = m.height ?? 1.1; o.on = true; o.t = 0; o.type = LOOK[m.type] ? m.type : 'gazer'; o.x = m.x; o.y = m.y + h * 0.5; o.z = m.z; o.vx = (m.vx ?? 0) * 0.35; o.vy = 0; o.vz = (m.vz ?? 0) * 0.35; o.yaw = m.yaw ?? 0; o.pitch = M?.gen === m.gen ? M.pitch : 0; o.roll = 0; o.spin = (rnd() < 0 ? -1 : 1) * (1.5 + Math.random() * 2); o.h = h; o.gy = groundY; o.seed = ((m.i ?? 0) * 0.618) % 1; o.elite = m.affix ? m.eliteColor : null;
      fx.im.splash(o.x, o.y, o.z, h, 0xa8101a, 0.25, 0);
    },
    update(dt, mobs, P, hazards) {
      uT.value = (uT.value + dt) % 3600; const t = uT.value;
      for (const type in LOOK) { const S = sets[type] ??= build(type); if (S) S.n = 0; }
      for (const m of mobs.list) {
        const L = m.active && LOOK[m.type], S = L && sets[m.type]; if (!S || S.n >= CAP || m.state === 'dead' || m.hidden) continue;
        const M = mem[m.i], h = m.height, cy = m.y + h * 0.5;
        if (M.gen !== m.gen) Object.assign(M, { gen: m.gen, y: m.y, vx: 0, vy: 0, vz: 0, pitch: 0, wind: 0, jaw: 0, lx: 0, ly: 0, lz: 0, stun: 0, drip: Math.random(), hf: 0, kp: 0, kpv: 0, kr: 0, krv: 0, kz: 0, kzv: 0, gx: 0, gy: 0, tx: 0, ty: 0, gt: 1 + Math.random() * 2, ph: Math.random() * 6, pup: 0.5, sq: 0, back: 0 });
        const k = (r) => 1 - Math.exp(-r * dt);
        if (dt > 0) { const vy = (m.y - M.y) / dt; M.y = m.y; M.vx += (m.vx - M.vx) * k(9); M.vy += (Math.max(-25, Math.min(25, vy)) - M.vy) * k(9); M.vz += (m.vz - M.vz) * k(9); }
        const sp = Math.hypot(M.vx, M.vz), ram = m.type === 'gazer' && m.state === 'recover' && sp > 8, stun = m.type === 'gazer' && m.state === 'recover' && !ram && m.t > 0.25, wind = m.state === 'windup' ? Math.min(1, m.t / 0.6) : m.type === 'weeper' && m.state === 'recover' ? Math.max(0, 1 - m.t / 0.7) : ram ? 0.8 : 0;
        M.wind += (wind - M.wind) * k(14); M.jaw += ((ram || (m.state === 'windup' && m.t > 0.35) ? 1 : 0.12 + 0.12 * Math.sin(t * 2 + m.i)) - M.jaw) * k(16); M.stun += ((stun ? 1 : 0) - M.stun) * k(8);
        // the gaze
        const dx = P.x - m.x, dz = P.z - m.z, want = ram ? -Math.atan2(M.vy, sp) : -Math.atan2(P.y + 1.4 - cy, Math.max(0.6, Math.hypot(dx, dz)));
        const gz = m.type === 'gazer', up = m.state === 'windup', u = up ? Math.min(1, m.t / AI[m.type].windup) : 0, c = Math.cos(m.yaw), n = Math.sin(m.yaw), side = M.vx * c - M.vz * n, fw = M.vx * n + M.vz * c, calm = m.state === 'move' && !stun;
        // while it only watches, the eye twitches away to something behind you and snaps back
        if ((M.gt -= dt) < 0) { if (M.tx || M.ty) { M.tx = M.ty = 0; M.gt = 0.9 + Math.random() * 2.4; } else { M.tx = rnd() * 1.1; M.ty = rnd() * 0.7; M.gt = 0.12 + Math.random() * 0.4; } }
        const gk = k(30); M.gx += ((calm ? M.tx : 0) - M.gx) * gk; M.gy += ((calm ? M.ty : 0) - M.gy) * gk;
        // a hit: punched back, the head snaps round, swings out
        if (m.hitFlash > M.hf + 0.2) { M.kzv -= 7; M.kpv -= 9; M.krv += (rnd() < 0 ? -1 : 1) * 13; M.pup = 1; } M.hf = m.hitFlash;
        const hs = Math.min(dt, 0.04); M.kzv += (-190 * M.kz - 15 * M.kzv) * hs; M.kz += M.kzv * hs; M.kpv += (-170 * M.kp - 11 * M.kpv) * hs; M.kp += M.kpv * hs; M.krv += (-150 * M.kr - 9 * M.krv) * hs; M.kr += M.krv * hs;
        // gazer: rears back, squashed like a spring, holds still, goes. weeper: three gulps with the head going back, every globe kicks it
        const rec = !gz && m.state === 'recover' ? spit(m.t, AI.weeper.shots, AI.weeper.gap) : 0, back = up ? (gz ? rear(u) * 0.24 : gulp(u) * 0.22) : rec * 0.34, bk = k(up || rec ? 24 : 10); M.back += (back - M.back) * bk; M.sq += ((ram ? 1 : up && gz ? -0.85 * rear(u) : -0.5 * rec) - M.sq) * k(ram ? 30 : 16);
        const tilt = up ? (gz ? -0.34 * rear(u) : -0.4 * gulp(u)) : -0.3 * rec;
        M.pitch += (Math.max(-1.1, Math.min(1.1, want + tilt + M.stun * 0.7 - (gz && !stun ? 0.24 : 0) + (calm ? fw * 0.022 : 0))) - M.pitch) * k(10);
        M.pup += ((ram || up ? 0 : stun ? 1 : calm ? 0.42 + 0.14 * Math.sin(t * 0.9 + m.i) + 0.4 * Math.min(1, Math.abs(M.gx) + Math.abs(M.gy)) : 0.25) - M.pup) * k(up ? 18 : 7);
        // swims through the air in strokes, faster when it has somewhere to go
        M.ph += dt * (2.2 + 0.7 * sp); const stroke = Math.sin(M.ph) + 0.35 * Math.sin(2 * M.ph + 0.6), beat = calm ? 0.035 + 0.05 * Math.min(1, sp / 4) : 0.015;
        const shake = up ? (gz ? 0.075 * u * (u < 0.8 ? 1 : 0.15) : 0.05 * u * u) : 0, life = m.state === 'spawn' ? Math.max(0.05, 1 - m.spawnT / 0.6) : 1;
        const swell = life * (1 + (gz ? 0.09 * M.wind : 0.3 * (up ? gulp(u) : 0.6 * rec)) + 0.02 * Math.sin(t * 3 + m.i)) * (1 + 0.07 * m.hitFlash), len = 1 + 0.24 * M.sq + beat * stroke, wid = 1 - 0.13 * M.sq - beat * 0.6 * stroke;
        q.setFromEuler(e.set(M.pitch + M.kp + M.gy, m.yaw + M.gx + (stun ? 0.5 * Math.sin(t * 5.3 + m.i) : 0), -side * 0.06 + M.kr + M.stun * Math.sin(t * 17) * 0.25 + 0.07 * Math.sin(t * 1.3 + m.i), 'YXZ'));
        const off = (M.kz - M.back) * h, bobY = (calm ? 0.05 * Math.cos(M.ph) : 0) * h;
        m4.compose(p.set(m.x + n * off + rnd() * shake, cy + bobY + rnd() * shake, m.z + c * off + rnd() * shake), q, s.set(wid, wid, len).multiplyScalar(h * 0.5 * swell)); S.im.setMatrixAt(S.n, m4);
        // nerves drag behind: world velocity turned into the model's space, plus their own weight
        const g = 0.055, cl = (v) => Math.max(-1.4, Math.min(1.4, v)); d3.set(cl(-M.vx * g), cl(-M.vy * g) + L.calm[1] - M.stun * 0.8, cl(-M.vz * g)).applyQuaternion(q.invert());
        M.lx += (d3.x - M.lx) * k(6); M.ly += (d3.y - M.ly) * k(6); M.lz += (d3.z - M.lz) * k(6);
        S.A.setXYZW(S.n, M.wind, Math.max(0, M.jaw), Math.min(1, m.hitFlash), (m.i * 0.618) % 1); S.V.setXYZW(S.n, M.lx, M.ly, M.lz + beat * 2.5 * Math.cos(M.ph), M.pup);
        if (m.affix || m.elite) { el.set(m.eliteColor ?? 0xffffff); S.E.setXYZW(S.n, el.r, el.g, el.b, 1); } else S.E.setXYZW(S.n, 0, 0, 0, 0);
        S.n++;
        // air effects: blood torn off by speed, light drawn in by the weeper, a drop now and then
        if (dx * dx + dz * dz > 45 * 45 || dt <= 0) continue;
        if (ram && Math.random() < dt * 60) fx.emit(m.x - M.vx * 0.03 + rnd() * 0.5, cy + rnd() * 0.5, m.z - M.vz * 0.03 + rnd() * 0.5, M.vx * 0.15, 0.4, M.vz * 0.15, 0.22 + Math.random() * 0.25, Math.random() < 0.3 ? 0xff4a20 : 0x7a0810, 0.4, { grow: 0.6, drag: 1.5, a: 0.8 });
        if (m.type === 'weeper' && m.state === 'windup' && Math.random() < dt * 45) { const a = Math.random() * 6.283, r = 1.5, X = m.x + n * h * 0.55, Z = m.z + c * h * 0.55; fx.emit(X + Math.cos(a) * r * c, cy + Math.sin(a) * r, Z - Math.cos(a) * r * n, -Math.cos(a) * c * r * 3, -Math.sin(a) * r * 3, Math.cos(a) * n * r * 3, 0.16, Math.random() < 0.5 ? 0xff7a2a : 0xb01018, 0.32, { a: 0.95 }); }
        if ((M.drip -= dt) < 0) { M.drip = 0.5 + Math.random() * 0.9; fx.emit(m.x + rnd() * h * 0.5, m.y - 0.05, m.z + rnd() * h * 0.5, 0, 0, 0, 0.09, 0x8a0710, 0.7, { g: -9, a: 0.95 }); }
      }
      drawHusks(dt);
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
