// What is seen while the eye holds you in the air (ascent.js). One sheet between the world and the gun: the hand and the gun stay clear, and so does the place where you aim.
//   any VICTORIA            the edges go dark;
//   "She Never Looks Away"  1 s: the edges. 2 s: eyes open in them. 3 s: more of them, bigger, and the world swims. 4 s: they reach inward, and behind them is the one they belong to: you look out through her pupil. She blinks, and you fall.
// Drawn only while it lasts; the middle of the screen costs nothing (discard).
import * as THREE from 'three';
import { FLIGHT } from './ascent.js';

const FRAG = `precision highp float; varying vec2 vP; uniform float uT, uOn, uOwn, uClk, uSwim, uBlink, uAsp;
float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
// one eye in a cell. xyz: colour, w: cover
vec4 eye(vec2 p, float s, float seed, float from, float lim) {
  vec2 g = p * s + seed * 7.3, id = floor(g), q = fract(g) - 0.5; float a = h1(id + seed), b = h1(id * 1.7 + seed + 3.1), c = h1(id * 2.3 + seed + 9.7); vec2 at = ((id + 0.5) - seed * 7.3) / s; float r = length(at * vec2(0.86, 1.0));
  float open = smoothstep(from + a * 0.9, from + a * 0.9 + 0.28, uT) * smoothstep(lim - 0.03, lim + 0.05, r) * step(b, 0.74); if (open <= 0.0) return vec4(0.0); float bl = fract(uClk * (0.17 + 0.15 * c) + a * 7.0); open *= 1.0 - smoothstep(0.045, 0.0, abs(bl - 0.5));
  q += (vec2(b, c) - 0.5) * 0.16; float an = (a - 0.5) * 1.5 + atan(at.y, at.x) * 0.25; q = mat2(cos(an), sin(an), -sin(an), cos(an)) * q; float w = 0.24 + 0.10 * c; q /= w; float px = s / w * 0.0022, arc = max(0.0, 1.0 - q.x * q.x), up = 0.62 * open * pow(arc, 0.62) * (1.0 + 0.25 * q.x), lo = -0.42 * open * pow(arc, 0.85), d = max(q.y - up, lo - q.y), in_ = smoothstep(px, -px, d) * step(abs(q.x), 1.0);
  float lid = exp(-max(d, 0.0) * 9.0) * step(abs(q.x), 1.25) * open; vec2 dir = normalize(-at + 1e-4), z = q - mat2(cos(an), sin(an), -sin(an), cos(an)) * dir * vec2(0.26, 0.12) - vec2(0.0, 0.06); float ri = length(z), ir = smoothstep(0.43, 0.38, ri), pu = smoothstep(px, -px, abs(z.x) - 0.085 * max(0.0, 1.0 - z.y * z.y * 7.5)), fib = 0.45 + 0.55 * vn(vec2(atan(z.y, z.x) * 7.0, ri * 3.0));
  vec3 col = mix(vec3(0.115, 0.080, 0.092), vec3(0.055, 0.016, 0.030), smoothstep(0.5, 1.0, abs(q.x))); col = mix(col, mix(vec3(0.46, 0.075, 0.185), vec3(0.070, 0.008, 0.026), smoothstep(0.10, 0.42, ri)) * fib, ir) * (1.0 - pu * ir); col *= smoothstep(-0.02, 0.24, up - q.y) * 0.9 + 0.1; col += vec3(0.30, 0.27, 0.34) * smoothstep(0.075, 0.03, length(z - vec2(-0.13, 0.15)));
  return vec4(mix(vec3(0.012, 0.006, 0.014), col, in_), max(in_, 0.92 * lid) * smoothstep(0.0, 0.15, open));
}
void main() {
  vec2 p = vec2(vP.x * uAsp, vP.y); p *= 1.0 / max(1.0, uAsp * 0.62); float r = length(p * vec2(0.86, 1.0)), a = atan(p.y, p.x), n = vn(vec2(a * 2.5, r * 3.0 - uClk * 0.35)) * 0.6 + vn(p * 6.0 + uClk * vec2(0.13, -0.21)) * 0.4;
  float k = clamp(uT, 0.0, 4.0), in0 = mix(0.98, uOwn > 0.5 ? 0.50 : 0.66, k * 0.25); if (r < 0.24 && uBlink <= 0.0) discard;
  float dark = smoothstep(in0 - 0.10, in0 + 0.52, r + (n - 0.5) * 0.34) * 0.93; vec3 c = mix(vec3(0.010, 0.006, 0.014), vec3(0.058, 0.014, 0.030), n * n); float A = dark;
  if (uOwn > 0.5) {
    float g = smoothstep(2.75, 3.55, uT);      // the one behind them: her iris fills everything, her pupil is the window you shoot through
    if (g > 0.0) { float sl = abs(p.x) - mix(0.62, 0.335, smoothstep(3.0, 3.9, uT)) * sqrt(max(0.0, 1.0 - p.y * p.y * 0.72)) + 0.022 * (vn(p * 9.0) - 0.5), rim = smoothstep(0.0, 0.20, sl), st = vn(vec2(a * 16.0, r * 2.2)) * 0.6 + vn(vec2(a * 37.0 + 5.0, r * 4.0)) * 0.4, col = smoothstep(0.02, 0.10, sl) * smoothstep(0.34, 0.12, sl), ed = smoothstep(1.02, 0.80, r); vec3 ic = mix(vec3(0.036, 0.004, 0.014), vec3(0.205, 0.034, 0.084), smoothstep(0.30, 0.78, st)) + vec3(0.17, 0.065, 0.095) * col * st; ic *= ed; c = mix(c, ic, g); A = max(A, g * rim * 0.90); }
    float lim = mix(0.86, 0.40, smoothstep(1.0, 4.0, uT)); vec2 sw = uSwim * 0.010 * vec2(sin(uClk * 2.1 + p.y * 7.0), cos(uClk * 1.7 + p.x * 6.0)); vec4 e = eye(p + sw, 5.2, 0.31, 1.0, lim + 0.10); c = mix(c, e.rgb, e.a); A = max(A, e.a * 0.96); if (uT > 1.9) { e = eye(p + sw, 2.7, 0.77, 2.0, lim + 0.16); c = mix(c, e.rgb, e.a); A = max(A, e.a * 0.97); }
  }
  if (uBlink > 0.0) { float l = abs(p.y + 0.10 * p.x * p.x) - (1.0 - uBlink) * 1.05; float b = smoothstep(0.03, -0.03, -l) * 0.90; c = mix(c, vec3(0.030, 0.012, 0.026) * (0.7 + 0.6 * n), b); A = max(A, b); }
  A *= uOn; if (A < 0.004) discard; gl_FragColor = vec4(c, A);
}`;

export function makeFlightVeil(scene) {
  const U = { uT: { value: 0 }, uOn: { value: 0 }, uOwn: { value: 0 }, uClk: { value: 0 }, uSwim: { value: 0 }, uBlink: { value: 0 }, uAsp: { value: 1.6 } };
  const mat = new THREE.ShaderMaterial({ name: 'flightveil', uniforms: U, vertexShader: 'varying vec2 vP; void main() { vP = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: FRAG, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.renderOrder = -1000; mesh.visible = false; scene.add(mesh);
  let on = 0, t = 0, fall = 9;
  return {
    mesh, U,
    /** left: seconds of the flight that are left (0: none), own: the skin with the eye, calm: the picture may not swim, asp: width / height. */
    update(dt, left, own, calm, asp) {
      const up = left > 0; if (up) { if (on < 0.01) { t = 0; U.uClk.value = Math.random() * 40; } t = Math.max(t, FLIGHT.time - left); fall = 0; } else fall += dt;
      on += ((up ? 1 : 0) - on) * (1 - Math.exp(-(up ? 7 : 5.5) * dt)); if (!up && on < 0.02) on = 0; mesh.visible = on > 0; if (!mesh.visible) return;
      U.uClk.value += dt; U.uT.value = t; U.uOn.value = on; U.uOwn.value = own ? 1 : 0; U.uAsp.value = asp; U.uSwim.value = calm ? 0 : Math.min(1, Math.max(0, t - 1.9)); U.uBlink.value = own && !up && t > 3 ? Math.sin(Math.PI * Math.min(1, fall / 0.26)) : 0;
    },
    /** The world swims with it: a slow roll and a breath of the lens, never the place you aim at. */
    sway(camera, calm) { if (calm || on <= 0) return; const k = on * Math.min(1, Math.max(0, t - 1.7) / 1.6), c = U.uClk.value; if (k <= 0) return; camera.rotation.z += 0.030 * k * Math.sin(c * 1.5); camera.fov += 2.6 * k * Math.sin(c * 1.15 + 1); camera.updateProjectionMatrix(); },
    reset() { on = 0; t = 0; mesh.visible = false; },
  };
}
