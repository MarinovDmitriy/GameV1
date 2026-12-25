// SAYONARA "After You", out in the world: what it leaves on the bodies it is saying goodbye to, and what comes down on them at the farewell.
// A turn of rope round the neck for every hit, five to a row, the last one still loose; then, out of the dark above, the frame, and what hangs in it. Pools, no allocation per frame, everything is hidden by what stands before it.
import * as THREE from 'three';
import { SKIN } from './vmTime.js';
import { rope, machine, loadHeadsman } from './vmHeadsman.js';
const MAX = 380, LAST = 40, FULL = 15, TALL = 1.45, O = new THREE.Object3D(), GONE = new THREE.Matrix4().makeScale(0, 0, 0), c01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x), sm = (x) => { x = c01(x); return x * x * (3 - 2 * x); };
export function makeNooseMarks(scene) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, emissive: 0x0b0805 }), dye = (g) => { const c = g.attributes.color; for (let i = 0; i < c.count; i++) { const s = c.getZ(i); c.setXYZ(i, 0.05 + 0.42 * s, 0.035 + 0.335 * s, 0.02 + 0.21 * s); } return g; };
  const turn = new THREE.InstancedMesh(dye(rope((k, o) => o.set(Math.cos(k * 6.2832), 0.07 * Math.sin(k * 6.2832 * 2), Math.sin(k * 6.2832)), 26, 0.095, 9, 6)), mat, MAX), tail = new THREE.InstancedMesh(dye(rope((k, o) => (k < 0.26 ? o.set(0.13 * Math.cos(k * 72), -k * 0.9, 0.13 * Math.sin(k * 72)) : o.set(0.05 * Math.sin(k * 9), -k * 1.5 + 0.156, 0.04 * Math.sin(k * 7))), 34, 0.075, 9, 6)), mat, 40), all = [turn, tail]; for (const m of all) { m.frustumCulled = false; m.count = 0; m.visible = false; scene.add(m); }
  const pulled = Array.from({ length: LAST }, () => ({ t: 9, m: null, g: 0, r: 0, x: 0, y: 0, z: 0 })); let next = 0, was = 0;
  return { meshes: all, reset() { for (const m of all) { m.count = 0; m.visible = false; } for (const s of pulled) { s.t = 9; s.m = null; } },
    /** The farewell on one body: what was wound round it is one loop now, and it is drawn tight. */
    pull(m, n) { const s = pulled[next]; next = (next + 1) % LAST; s.t = 0; s.m = m; s.g = m.gen; s.r = Math.min(0.62, Math.max(0.125, (m.radius ?? 0.5) * 0.40)); s.x = m.x; s.z = m.z; s.y = m.y + (m.height ?? 1.8) * 0.76; },
    update(t, marks, cam) {
      let i = 0, b = 0, sum = 0; const dt = Math.min(0.1, Math.max(0, t - was)); was = t; for (const [, k] of marks.map) sum += k.n;
      for (const s of pulled) { if (s.t > 0.55) { s.m = null; continue; } s.t += dt; const m = s.m; if (m?.active && m.gen === s.g && m.state !== 'dead') { s.x = m.x; s.z = m.z; s.y = m.y + (m.height ?? 1.8) * 0.76; } const k = sm(s.t / 0.13), R = s.r * (1.30 - 0.62 * k) * (1 - sm((s.t - 0.38) / 0.17)); if (i > MAX - 3) continue;
        for (let j = 0; j < 2; j++) { O.position.set(s.x, s.y + (j - 0.5) * s.r * 0.19, s.z); O.rotation.set(0.10 * (1 - k), j * 2.4, 0.06); O.scale.set(R, s.r, R); O.updateMatrix(); turn.setMatrixAt(i++, O.matrix); }
        if (b < 40) { const a = Math.atan2(cam.x - s.x, cam.z - s.z); O.position.set(s.x + Math.sin(a) * R, s.y + s.r * 2.9 * k, s.z + Math.cos(a) * R); O.rotation.set(0, a, 0); O.scale.set(s.r * 0.6, s.r * 1.9 * k + 0.001, s.r * 0.6); O.updateMatrix(); tail.setMatrixAt(b++, O.matrix); } }      // somebody up there has the other end
      for (const [m, k] of marks.map) {
        if (k.n < 1 || !m.active) continue; const h = m.height ?? 1.8, full = k.n / FULL, r = Math.min(0.62, Math.max(0.125, (m.radius ?? 0.5) * 0.40)) * (1.16 - 0.24 * full), y = m.y + h * 0.76, a = Math.atan2(cam.x - m.x, cam.z - m.z), th = r * 0.19;
        const far = sum > MAX - 90 && Math.hypot(cam.x - m.x, cam.z - m.z) > 11 ? 3 : 1;      // in a crowd one turn stands for three on those who are far
        for (let j = 0; j < k.n && i < MAX; j += far) { const row = j % 5, lay = Math.floor(j / 5), last = k.n - j < 1.5, w = Math.sin(j * 7.3 + 1), R = r * (1 + 0.17 * lay + (last ? 0.24 : 0)); O.position.set(m.x, y + (row - 2) * th - (last ? th * 1.2 : 0), m.z); O.rotation.set(0.05 * w + (last ? 0.16 + 0.04 * Math.sin(t * 2.2) : 0), a + j * 2.4, 0.05 * Math.cos(j * 5.1)); O.scale.set(R, r, R); O.updateMatrix(); turn.setMatrixAt(i++, O.matrix); }
        if (b < 40) { const R = r * (1.12 + 0.17 * Math.floor((k.n - 1) / 5)); O.position.set(m.x + Math.sin(a + 0.35) * R, y - th * 1.5, m.z + Math.cos(a + 0.35) * R); O.rotation.set(0, a, 0.10 * Math.sin(t * 1.9 + b)); O.scale.set(r, r * (0.9 + 1.5 * full), r); O.updateMatrix(); tail.setMatrixAt(b++, O.matrix); }
      }
      turn.count = i; tail.count = b; for (const m of all) { m.visible = i > 0; if (i) m.instanceMatrix.needsUpdate = true; }
    } };
}
/** The farewell. drop(m, n, beat): one body. All of one goodbye are weighed against each other first: the great blade is for the few who carry most and stand nearest, the others only feel the rope (makeNooseMarks: pull). */
export function makeBlocks(scene, few = () => false) {
  const N = 4, S = Array.from({ length: N }, () => ({ t: 9, x: 0, y: 0, z: 0, a: 0, s: 1, k: 1, hit: false })); const wish = Array.from({ length: 4 }, () => ({ m: null, n: 0, w: 0, beat: false })); let M = null, asked = false, some = false, ax = 0, az = 0;
  const mat = new THREE.ShaderMaterial({ uniforms: { uT: SKIN.time }, vertexShader: `attribute vec2 aF; attribute float aK; attribute vec3 color; varying vec3 vN, vE, vP, vC; varying vec2 vF; varying float vK;
    void main() { vP = position; vC = color; vF = aF; vK = aK; mat4 w = modelMatrix * instanceMatrix; vec4 p = w * vec4(position, 1.0); vN = normalize(mat3(w) * normal); vE = cameraPosition - p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`,
    fragmentShader: `varying vec3 vN, vE, vP, vC; varying vec2 vF; varying float vK; uniform float uT; float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    void main() { vec3 n = normalize(vN), e = normalize(vE); if (!gl_FrontFacing) n = -n; float rim = pow(1.0 - clamp(dot(n, e), 0.0, 1.0), 2.5), up = clamp(n.y * 0.5 + 0.5, 0.0, 1.0), ed = 1.0 - smoothstep(0.0010, 0.0040, vP.y - (vP.x + 0.0232) * 0.34), grain = 0.5 + 0.5 * sin(vP.x * 2600.0 + 5.0 * sin(vP.y * 90.0));
      vec3 c = vec3(0.0012, 0.0013, 0.0016) + vec3(0.030, 0.034, 0.041) * (rim * 0.55 + vC.b * vC.b * vC.b * 0.45 * up); if (vK > 0.5) { c += vec3(0.0030, 0.0034, 0.0040) * grain; c = mix(c, vec3(0.40, 0.445, 0.50) * (0.80 + 0.20 * grain), ed); }
      float a = vF.x * (1.0 - smoothstep(vF.y - 0.030, vF.y, vP.y)); if (a <= h1(floor(gl_FragCoord.xy) + 0.5) * 0.98 + 0.01) discard; gl_FragColor = vec4(c, 1.0);      // it does not grow pale, it comes apart into the dark\n #include <colorspace_fragment>
    }`.replace('; #include', ';\n#include') });
  function build() { if (M || asked) return; asked = true; loadHeadsman().then(() => { const K = machine(); if (!K) { asked = false; return; } M = [K.rails, K.blade].map((g0, i) => { const g = g0.clone(), f = new THREE.InstancedBufferAttribute(new Float32Array(N * 2), 2).setUsage(THREE.DynamicDrawUsage); g.setAttribute('aF', f); g.setAttribute('aK', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(i), 1)); const m = new THREE.InstancedMesh(g, mat, N); m.frustumCulled = false; m.visible = false; m.renderOrder = 2; for (let j = 0; j < N; j++) m.setMatrixAt(j, GONE); scene.add(m); return m; }); }); }
  function raise(q, i) {
    const m = q.m, n = q.n, s = S.reduce((a, b) => (b.t > a.t ? b : a)), h = m.height ?? 1.8, w = Math.min(4.2, Math.max(1.05, (m.radius ?? 0.5) * 2.7)); s.t = 0; s.x = m.x; s.y = m.y + h * 0.76; s.z = m.z; s.a = Math.atan2(ax - m.x, az - m.z) + Math.sin(i * 7 + n) * 0.22;
    s.s = w * (0.80 + 0.30 * n / FULL) / 0.0464 * (q.beat ? 1.12 : 1); s.k = 0.55 + 0.45 * n / FULL; s.hit = false; q.m = null;
  }
  return { build, get list() { return S; }, reset() { for (const s of S) s.t = 9; for (const q of wish) q.m = null; some = false; if (M) for (const m of M) m.visible = false; },
    drop(m, n, beat, cam) {
      build(); const d = Math.hypot(m.x - cam.x, m.z - cam.z); if (n < 2 || d > 42 || d < 0.9) return; const most = few() ? 2 : N, w = n / FULL + (m.boss ? 1 : 0) - d / 30; let lo = 0;
      for (let i = 1; i < most; i++) if ((wish[i].m ? wish[i].w : -99) < (wish[lo].m ? wish[lo].w : -99)) lo = i; const q = wish[lo]; if (q.m && q.w >= w) return; q.m = m; q.n = n; q.w = w; q.beat = beat; some = true; ax = cam.x; az = cam.z;
    },
    /** hit(s): a blade has come to rest */
    update(dt, hit) {
      if (some) { some = false; for (let i = 0; i < wish.length; i++) if (wish[i].m) raise(wish[i], i); } if (!M) return; let on = false; for (let i = 0; i < N; i++) { const s = S[i]; if (s.t >= 0.8) { for (const m of M) m.setMatrixAt(i, GONE); continue; } on = true; s.t += dt; const fall = c01((s.t - 0.035) / 0.115), land = Math.max(0, s.t - 0.150), shake = land > 0 ? Math.exp(-land * 22) * Math.sin(land * 130) : 0, out = 1 - sm((s.t - 0.44) / 0.34), up = 0.150 * (1 - fall * fall); if (land > 0 && !s.hit) { s.hit = true; hit?.(s); }
        // the space of the machine: its axle is the origin, the moon for the neck 0.1085 below it. At first there is only the top of it, and even that is mostly dark
        O.rotation.set(0, s.a, 0); O.scale.set(s.s, s.s * TALL, s.s); O.position.set(s.x, s.y + 0.1085 * TALL * s.s + 0.006 * s.s * shake, s.z); O.updateMatrix(); M[0].setMatrixAt(i, O.matrix); O.scale.y = s.s; O.position.y += (-0.1085 * TALL - 0.0075 + up) * s.s + 0.010 * s.s * shake; O.updateMatrix(); M[1].setMatrixAt(i, O.matrix);
        const a = out * sm(s.t / 0.045) * 1.02; M[0].geometry.attributes.aF.setXY(i, a, 0.012); M[1].geometry.attributes.aF.setXY(i, a, 0.012 + 0.2); }
      for (const m of M) { m.visible = on; if (on) { m.instanceMatrix.needsUpdate = true; m.geometry.attributes.aF.needsUpdate = true; } }
    } };
}
