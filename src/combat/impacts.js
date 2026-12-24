// Volume for the fight: walls of blood and dust, bursting shells, claw and blade arcs, splashes, cracked floors.
// Five instanced meshes (five draw calls at most), everything animated in the shaders from one age value per instance.
// Colours are premultiplied: p.z ("body") moves a shape from pure light (0) to solid matter (1), so blood is dark and fire glows.
import * as THREE from 'three';
import { dusk } from './dusk.js';

// Noise comes from one small baked texture (r: three octaves, g: one): a fetch costs a phone a tenth of what hashing in the shader does.
const NOISE = `
uniform sampler2D uN;
vec2 nuv(vec3 p){ return p.xy * 0.125 + p.z * vec2(0.0463, 0.0771); }
float ns(vec3 p){ return texture2D(uN, nuv(p)).g; }
float fb(vec3 p){ return texture2D(uN, nuv(p)).r; }`;
export function noiseTexture(N = 128) {
  const d = new Uint8Array(N * N * 4), oct = (cells, salt) => {
    const g = Float32Array.from({ length: cells * cells }, (_, i) => { const v = Math.sin((i + 1) * 127.1 + salt * 311.7) * 43758.5453; return v - Math.floor(v); });
    return (x, y) => { const u = x / N * cells, v = y / N * cells, i = Math.floor(u), j = Math.floor(v); let f = u - i, h = v - j; f = f * f * (3 - 2 * f); h = h * h * (3 - 2 * h); const at = (a, b) => g[(b % cells) * cells + (a % cells)]; return (at(i, j) * (1 - f) + at(i + 1, j) * f) * (1 - h) + (at(i, j + 1) * (1 - f) + at(i + 1, j + 1) * f) * h; };
  };
  const a = oct(8, 1), b = oct(18, 2), c = oct(41, 3), e = oct(8, 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = (y * N + x) * 4; d[k] = (a(x, y) * 0.6 + b(x, y) * 0.28 + c(x, y) * 0.12) * 255; d[k + 1] = e(x, y) * 255; d[k + 3] = 255; }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
const HEAD = `attribute vec3 aC; attribute vec4 aP; varying vec3 vC; varying vec4 vP; varying vec2 vU; varying vec3 vO; varying vec3 vN2; varying vec3 vW; varying float vF;`;
const VS = `${HEAD}
void main(){ vF = 1.0; vC = aC; vP = aP; vU = uv; vO = position; vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0); vW = w.xyz; vN2 = normalize(mat3(instanceMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`;
const BALL_VS = `${HEAD}${NOISE}
void main(){ vC = aC; vP = aP; vU = uv; vO = position; float n = fb(position * 2.2 + aP.y * 31.0 + aP.x * 1.5);
  float R = length(instanceMatrix[0].xyz), D = distance(cameraPosition, (modelMatrix * instanceMatrix[3]).xyz); vF = mix(aP.w > 0.5 ? 0.3 : 0.1, 1.0, smoothstep(R * 1.05, R * 1.9 + 0.5, D));   // the eye is inside the shell: only a tint
  vec4 w = modelMatrix * instanceMatrix * vec4(position * (0.78 + n * 0.5), 1.0); vW = w.xyz; vN2 = normalize(mat3(instanceMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`;
// billboard: instance matrix holds position and size, aP.w the roll
const SPLASH_VS = `${HEAD}
void main(){ vC = aC; vP = aP; vU = uv; vO = position; vec4 c = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0); float s = length(instanceMatrix[0].xyz), a = aP.y * 6.283; vF = smoothstep(s * 0.35, s * 1.5, distance(cameraPosition, c.xyz)) * 0.9 + 0.1;
  vec2 q = mat2(cos(a), -sin(a), sin(a), cos(a)) * position.xy * s; vec4 v = viewMatrix * c; v.xy += q; v.z += min(0.6, s * 0.4); vW = c.xyz; vN2 = vec3(0.0); gl_Position = projectionMatrix * v; }`;
const FS_HEAD = `varying vec3 vC; varying vec4 vP; varying vec2 vU; varying vec3 vO; varying vec3 vN2; varying vec3 vW; varying float vF;${NOISE}
void put(vec3 c, float a){ a *= vF * (smoothstep(0.7, 3.6, distance(cameraPosition, vW)) * 0.94 + 0.06); if (a < 0.004) discard; gl_FragColor = vec4(c * a, a * vP.z); }`;
const FS = {
  // tongues leaning outwards, hot foot, ragged crest that falls as it spreads
  wall: `${FS_HEAD} void main(){ float k = vP.x, a = vU.x * 6.283; vec3 q = vec3(cos(a), sin(a), 0.0) * vP.w;
    float t = fb(vec3(q.xy * 2.2, vP.y * 40.0 + k * 1.4)) , top = (0.35 + t * 0.95) * (1.0 - k * k * 0.75);
    float fine = fb(vec3(q.xy * 6.0, vU.y * 3.0 - k * 6.0 + vP.y * 9.0));
    float al = smoothstep(top, top - 0.28, vU.y) * smoothstep(0.18, 0.55, fine + (1.0 - vU.y) * 0.45) * (1.0 - smoothstep(0.6, 1.0, k));
    float edge = smoothstep(0.3, 0.0, abs(vU.y - top + 0.14)); float bd = smoothstep(0.5, 0.9, vP.z); vec3 c = vC * mix(0.3 + fine * 0.9, 0.05 + fine * fine * 0.85, bd) + vC * edge * mix(0.9, 0.35, bd) + vC * 0.8 * pow(1.0 - vU.y, 6.0) * (1.0 - k) * mix(0.9, 0.4, bd);
    put(c, al * 0.95); }`,
  // a shell that boils, then tears open
  ball: `${FS_HEAD} void main(){ float k = vP.x; vec3 V = normalize(cameraPosition - vW); float f = 1.0 - abs(dot(normalize(vN2), V));
    float n = fb(vO * 3.0 + vP.y * 31.0 - vec3(0.0, k * 2.0, 0.0)); float cut = smoothstep(k * 1.25 - 0.25, k * 1.25, n + 0.12);
    float hot = smoothstep(0.25, 0.0, abs(n + 0.12 - k * 1.25)); float al = cut * (vP.w > 0.5 ? pow(f, 1.8) : 0.55 + 0.45 * f) * (1.0 - smoothstep(0.7, 1.0, k));
    if (vP.w < 0.5) {   // a blast: soot first, embers in the seams, no lit shell and no hard outline
      float g = fb(vO * 5.5 + vP.y * 17.0 + vec3(0.0, -k * 1.6, 0.0)), seam = smoothstep(0.13, 0.0, abs(g - 0.5)) * (0.35 + 0.65 * n), soft = smoothstep(0.05, 0.6, 1.0 - f + (n - 0.5) * 0.5);
      float A = cut * soft * (1.0 - smoothstep(0.55, 1.0, k)) * vF * (smoothstep(0.7, 3.6, distance(cameraPosition, vW)) * 0.94 + 0.06); if (A < 0.004) discard; float cool = 1.0 - smoothstep(0.1, 0.8, k);
      vec3 q = vC * 0.045 + vC * seam * (0.15 + 0.75 * cool) + vC * hot * 0.3 * cool; gl_FragColor = vec4(q * A, A * max(vP.z, 0.7)); return; }
    vec3 c = vC * (0.35 + n) + vC * (hot * 1.5 + pow(1.0 - k, 6.0) * 0.4); put(c, al); }`,
  // u: along the swing, v: across it. w: 0 claws, 1 blade, 2 thrown crescent
  arc: `${FS_HEAD} void main(){ float k = vP.x, u = vU.x, v = vU.y, head = min(1.0, k * 2.6), tail = clamp((k - 0.25) * 1.5, 0.0, 1.0);
    float along = smoothstep(tail - 0.02, tail + 0.25, u) * smoothstep(head, head - 0.05, u); float thin = sin(clamp(u, 0.0, 1.0) * 3.1416); float m;
    if (vP.w < 0.5) { float w = 0.09 * thin + 0.01, g = 0.0; for (int i = 0; i < 3; i++) { float c0 = 0.2 + float(i) * 0.3 + (ns(vec3(u * 7.0, float(i) * 5.0, vP.y * 20.0)) - 0.5) * 0.05; g = max(g, smoothstep(w, w * 0.25, abs(v - c0))); } m = g; }
    else { float e = smoothstep(1.0, 0.94, v) * smoothstep(1.0 - 0.9 * thin, 1.0, v + 0.05); m = e * (0.65 + 0.5 * fb(vec3(u * 9.0, v * 3.0, vP.y * 17.0))); m = max(m, smoothstep(0.05 * thin + 0.004, 0.0, abs(v - 0.93))); }
    float a = m * along * (1.0 - smoothstep(0.6, 1.0, k)); float lead = smoothstep(0.22, 0.0, head - u);
    put(vC * (0.7 + 0.6 * m) + vC * (lead * 1.3 + pow(m, 5.0) * 0.6) * (1.0 - k), a); }`,
  // w: 0 blood, 1 star (crit / parry / muzzle), 2 smoke ring
  splash: `${FS_HEAD} void main(){ vec2 p = vU * 2.0 - 1.0; float k = vP.x, r = length(p), a = atan(p.y, p.x), g = 1.0 - pow(1.0 - k, 3.0); float al; vec3 c;
    if (vP.w < 0.5) { float en = ns(vec3(cos(a) * 1.6, sin(a) * 1.6, vP.y * 50.0)), sp = ns(vec3(cos(a) * 9.0, sin(a) * 9.0, vP.y * 80.0)); float R = (0.13 + en * 0.3 + sp * sp * sp * en * 2.1) * (0.4 + 0.65 * g); al = smoothstep(R, R - 0.07, r);
      float dn = ns(vec3(p * 9.0, vP.y * 50.0)); al = max(al, smoothstep(0.72, 0.8, dn) * smoothstep(R + 0.35, R, r) * step(0.12, g)); al *= smoothstep(k * 1.2 - 0.35, k * 1.2, ns(vec3(p * 5.0, 3.0)) + 0.1); c = vC * (0.18 + 0.75 * ns(vec3(p * 6.0, vP.y * 9.0))) + vC * 0.35 * smoothstep(0.1, 0.0, abs(r - R + 0.06)); }
    else if (vP.w < 1.5) { float j1 = ns(vec3(cos(a) * 3.1, sin(a) * 3.1, vP.y * 60.0)), j2 = ns(vec3(cos(a) * 11.0, sin(a) * 11.0, vP.y * 90.0)); float R = (0.1 + pow(j1, 2.0) * 0.5 + pow(j2, 5.0) * 1.3) * (0.55 + 0.6 * g) * (1.0 - k * 0.55);   // torn burst: splinters of any length, never a cross
      al = smoothstep(R, R * 0.3, r) * (1.0 - k); c = vC * (1.4 + smoothstep(0.3, 0.0, r) * (1.0 - k)); }
    else { float R = 0.25 + 0.7 * g; al = smoothstep(0.16, 0.0, abs(r - R)) * (1.0 - k) * (0.5 + 0.7 * ns(vec3(p * 5.0, vP.y * 30.0))); c = vC; }
    put(c, al); }`,
  // broken floor with light in the seams; w: 1 = pool of blood instead
  crack: `${FS_HEAD} void main(){ vec2 p = vU * 2.0 - 1.0; float k = vP.x, r = length(p), a = atan(p.y, p.x); float al; vec3 c;
    if (vP.w > 0.5) { float R = (0.55 + 0.4 * fb(vec3(cos(a), sin(a), vP.y * 40.0) * 2.0)) * min(1.0, k * 9.0); al = smoothstep(R, R - 0.06, r) * (1.0 - smoothstep(0.65, 1.0, k)) * 0.85; c = vC * (0.35 + 0.35 * smoothstep(R - 0.12, R, r)); }
    else { float wob = fb(vec3(p * 3.0, vP.y * 40.0)) - 0.5; float rays = abs(fract((a / 6.283 + wob * 0.16) * 9.0 + vP.y) - 0.5) * r * 1.4; float rings = abs(fract(r * 2.6 + wob * 0.9) - 0.5) * 0.55; float d = min(rays, rings + 0.05 + step(0.8, r));
      float line = smoothstep(0.035 * (1.15 - r), 0.0, d) * smoothstep(1.0, 0.55, r) * step(r, k * 14.0); al = line * (1.0 - smoothstep(0.5, 1.0, k)); c = mix(vec3(0.02, 0.01, 0.01), vC * 1.7, pow(1.0 - k, 1.6)); }
    put(c, al); }`,
};

export function makeImpacts(scene, scale = () => 1) {
  const up = new THREE.Vector3(0, 1, 0), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(), col = new THREE.Color();
  const arcGeo = (() => { const g = new THREE.PlaneGeometry(1, 1, 28, 1), P = g.attributes.position, U = g.attributes.uv; for (let i = 0; i < P.count; i++) { const a = (U.getX(i) - 0.5) * 2.3, r = 0.55 + 0.45 * U.getY(i); P.setXYZ(i, Math.sin(a) * r, 0, Math.cos(a) * r); } return g; })();   // a swing around +Z in the floor plane
  const wallGeo = new THREE.CylinderGeometry(1.06, 0.97, 1, 48, 5, true); wallGeo.translate(0, 0.5, 0);
  const flat = new THREE.PlaneGeometry(2, 2); flat.rotateX(-Math.PI / 2);
  const kinds = {}, uniforms = { uN: { value: noiseTexture() } };
  const def = (id, geo, vs, N, o = {}) => {
    const g = geo.clone(), C = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3), A = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4);
    C.setUsage(THREE.DynamicDrawUsage); A.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aC', C); g.setAttribute('aP', A);
    const mat = new THREE.ShaderMaterial({ uniforms, vertexShader: vs, fragmentShader: FS[id], transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation, ...o });
    const im = new THREE.InstancedMesh(g, mat, N); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false; im.count = 0; im.visible = false; im.renderOrder = 4; scene.add(im);
    kinds[id] = { im, C, A, N, live: [] };
  };
  def('crack', flat, VS, 40, { polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }); def('wall', wallGeo, VS, 24); def('ball', new THREE.IcosahedronGeometry(1, 4), BALL_VS, 24);
  def('arc', arcGeo, VS, 64); def('splash', new THREE.PlaneGeometry(2, 2), SPLASH_VS, 72);
  function add(id, o) { const K = kinds[id], cap = Math.max(6, Math.round(K.N * Math.min(1, scale()))); if (K.live.length >= cap) K.live.shift(); dusk(col.set(o.color)); o.body = Math.max(o.body, id === 'ball' && o.w > 0.5 ? 0.2 : 0.5); o.R = col.r; o.G = col.g; o.B = col.b; o.t = 0; o.seed = Math.random(); K.live.push(o); }
  return {
    hold: null,   // tests: draw everything at this age (0..1) and keep it
    /** Ring of matter running outwards from r0 to r1, h high. body 1 = blood / dust, 0 = light. */
    wall(x, y, z, r0, r1, h, color, life = 0.55, body = 0.8) { add('wall', { x, y, z, r0, r1, h, color, life, body, w: Math.min(3.2, 0.8 + r1 * 0.16) }); },
    /** Boiling shell. rim = only its outline (time spheres, wards). */
    ball(x, y, z, r0, r1, color, life = 0.4, body = 0.4, rim = 0) { add('ball', { x, y, z, r0, r1, color, life, body, w: rim }); },
    /** Swing in front of a body. type 0 claws, 1 blade. tilt rolls the plane, flip changes the hand. */
    arc(x, y, z, yaw, r, color, life = 0.3, type = 0, tilt = 0.5, flip = 1, body = 0.35) { add('arc', { x, y, z, yaw, r0: r, r1: r * 1.12, color, life, body, w: type, tilt, flip }); },
    /** Billboard: type 0 blood, 1 star, 2 smoke ring. */
    splash(x, y, z, r, color, life = 0.25, type = 0, body = type === 0 ? 0.95 : 0) { add('splash', { x, y, z, r0: r, r1: r, color, life, body, w: type }); },
    /** Floor: cracks with glowing seams, or a pool of blood. */
    crack(x, y, z, r, color, life = 1.6, pool = 0) { add('crack', { x, y: y + 0.045, z, r0: r, r1: r, color, life, body: 0.9, w: pool, yaw: Math.random() * 6.283 }); },
    update(dt) {
      for (const id in kinds) {
        const K = kinds[id], L = K.live; let n = 0;
        for (let i = L.length - 1; i >= 0; i--) if (this.hold !== null) L[i].t = this.hold * L[i].life; else if ((L[i].t += dt) >= L[i].life) L.splice(i, 1);
        for (const o of L) {
          const k = o.t / o.life, g = 1 - (1 - k) ** 2.4, r = o.r0 + (o.r1 - o.r0) * g;
          p.set(o.x, o.y, o.z);
          if (id === 'wall') { q.setFromAxisAngle(up, o.seed * 6.283); s.set(r, o.h * (0.55 + 0.45 * Math.sin(Math.min(1, k * 2.2) * 1.5708)), r); }
          else if (id === 'arc') { e.set(0, o.yaw, o.tilt * o.flip, 'YXZ'); q.setFromEuler(e); s.set(r * o.flip, r, r); }
          else if (id === 'crack') { q.setFromAxisAngle(up, o.yaw); s.setScalar(r); }
          else { q.identity(); s.setScalar(Math.max(0.01, r)); }
          K.im.setMatrixAt(n, m4.compose(p, q, s)); K.C.setXYZ(n, o.R, o.G, o.B); K.A.setXYZW(n, k, o.seed, o.body, o.w); n++;
        }
        K.im.count = n; K.im.visible = n > 0; if (n) K.im.instanceMatrix.needsUpdate = K.C.needsUpdate = K.A.needsUpdate = true;
      }
    },
    reset() { for (const id in kinds) { kinds[id].live.length = 0; kinds[id].im.visible = false; } },
  };
}
