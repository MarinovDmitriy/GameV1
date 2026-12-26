// The eyelid that is opened in the air when "She Never Looks Away" is called (vmStage.js, seraphDraw): two fingers draw a line, the line is a lid, and out of the dark behind it comes the eye with its gun.
// A sheet in the space of the view. What is behind it is hidden by it, so the gun really comes through. Drawn only while it is open.
import * as THREE from 'three';

const FRAG = `varying vec2 vP; uniform float uCut, uOpen, uT;
float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
void main() {
  float x = vP.x / 0.86, arc = pow(max(0.0, 1.0 - x * x), 0.72), here = smoothstep(uCut + 0.02, uCut - 0.34, x) * step(abs(x), 1.0); if (here <= 0.0) discard;
  float y = vP.y + 0.10 * x * x - 0.03, o = (0.018 + 0.60 * uOpen) * here * arc, up = o * (1.0 + 0.16 * x), lo = -0.72 * o, d = max(y - up, lo - y), n = vn(vec2(x * 9.0, d * 14.0)), fine = vn(vec2(x * 34.0, d * 6.0 + 3.0));
  vec3 c; float a;
  if (d < 0.0) {      // the dark she lives in; the wet edge of the lid lights it a little
    float e = exp(d * 26.0), v = smoothstep(0.62, 0.86, vn(vec2(x * 5.0 + uT * 0.2, y * 7.0 - uT * 0.35)) * 0.6 + 0.4 * n); c = vec3(0.005, 0.002, 0.004) + vec3(0.075, 0.014, 0.034) * v * (0.3 + e) + vec3(0.190, 0.036, 0.075) * e * (0.5 + 0.5 * fine) + vec3(0.20, 0.17, 0.24) * smoothstep(0.012, 0.0, abs(d + 0.014)) * smoothstep(0.55, 0.8, fine); a = 1.0;
  } else {            // the lid itself: thin skin that is only air a finger further on
    float fold = 0.5 + 0.5 * cos(d * 92.0 + 1.6 * n), w = 0.17 + 0.10 * uOpen; c = mix(vec3(0.022, 0.012, 0.016), vec3(0.090, 0.040, 0.054), fold * (0.4 + 0.6 * n)) * (0.55 + 0.45 * smoothstep(0.0, 0.03, d)); a = smoothstep(w, 0.0, d + 0.05 * (n - 0.5)) * here * smoothstep(0.0, 0.25, arc); a *= a;
    float k = y > 0.0 ? 1.0 : 0.6, q = x * 15.0 + (y > 0.0 ? 1.0 : -1.0) * d * x * 16.0, id = floor(q), L = (0.12 + 0.13 * h1(vec2(id, k))) * k * uOpen * arc, l = smoothstep(0.24 * (1.0 - d / max(L, 1e-3)), 0.0, abs(fract(q) - 0.5)) * step(d, L); c = mix(c, vec3(0.008, 0.005, 0.010), l); a = max(a, l * 0.95);
  }
  if (a < 0.01) discard; gl_FragColor = vec4(c, a); #include <colorspace_fragment>
}`.replace('; #include', ';\n #include');

export function makeAirLid(root) {
  const U = { uCut: { value: -1 }, uOpen: { value: 0 }, uT: { value: 0 } }, m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ name: 'airlid', uniforms: U, vertexShader: 'varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: FRAG, transparent: true, depthWrite: true }));
  m.name = 'airlid'; m.frustumCulled = false; m.visible = false; m.renderOrder = 6; m.position.set(0.085, -0.045, -0.60); m.scale.set(0.335, 0.225, 1); root.add(m);
  return { m, /** cut: how far the fingers have come, -1..1.4; open: 0..1 */ set(cut, open, dt) { m.visible = cut > -1; U.uCut.value = cut; U.uOpen.value = open; U.uT.value += dt; }, off() { m.visible = false; } };
}
