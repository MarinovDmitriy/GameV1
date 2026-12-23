// "Reliquary 777": a vampire's coffin that something still lives in. Chained shut, a horned skull on the lid, hellfire in the cracks;
// dark red light breathes out of the gap under the lid and black smoke crawls from it over the floor.
// Opening: the chains burst link by link, the lid is thrown back, arms of shadow reach out of the smoke.
// Model: assets/env/coffin.glb (tools/pipeline/py/coffin.py), nodes kit_body / kit_lid / kit_chainL / kit_chainR on one atlas.
// Draw calls per chest: body, lid, 2 chains, leak, smoke, beam (+ arms while it opens). No real lights.
// Model space: origin at floor centre, front faces +Z, metres. Footprint 1.75 x 0.85, the horns reach 1.4.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { glbParts } from './glbProps.js';

const MAX_ALIVE = 6;
const SPAWN_T = 0.4, OPEN_T = 0.5, GONE_T = 1.5;
const HINGE = [0, 0.5416, -0.40], SEAM = 0.56, SUNK = -1.5;
const RIM = [[-0.84, 0.215], [-0.48, 0.392], [0.84, 0.22], [0.84, -0.22], [-0.48, -0.392], [-0.84, -0.215]];   // outline of the coffin (x, z)

// n points along the outline with their outward normals
function rim(n) {
  const L = RIM.map((a, i) => { const b = RIM[(i + 1) % RIM.length]; return Math.hypot(b[0] - a[0], b[1] - a[1]); }), tot = L.reduce((a, b) => a + b, 0), out = [];
  for (let k = 0; k < n; k++) {
    let t = k / n * tot, i = 0; while (t > L[i]) t -= L[i++];
    const a = RIM[i], b = RIM[(i + 1) % RIM.length], u = t / L[i], x = a[0] + (b[0] - a[0]) * u, z = a[1] + (b[1] - a[1]) * u;
    let nx = -(b[1] - a[1]) / L[i], nz = (b[0] - a[0]) / L[i]; if (nx * x + nz * z < 0) { nx = -nx; nz = -nz; }
    out.push({ x, z, nx, nz });
  }
  return out;
}
function noiseTexture(N = 128) {   // r: three octaves, g: one coarse octave; tiles
  const d = new Uint8Array(N * N * 4), oct = (cells, salt) => {
    const g = Float32Array.from({ length: cells * cells }, (_, i) => { const v = Math.sin((i + 1) * 91.7 + salt * 213.3) * 43758.5453; return v - Math.floor(v); });
    return (x, y) => { const u = x / N * cells, v = y / N * cells, i = Math.floor(u), j = Math.floor(v); let f = u - i, h = v - j; f = f * f * (3 - 2 * f); h = h * h * (3 - 2 * h);
      const at = (a, b) => g[(b % cells) * cells + (a % cells)]; return (at(i, j) * (1 - f) + at(i + 1, j) * f) * (1 - h) + (at(i, j + 1) * (1 - f) + at(i + 1, j + 1) * f) * h; };
  };
  const a = oct(6, 1), b = oct(13, 2), c = oct(31, 3), e = oct(5, 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = (y * N + x) * 4; d[k] = (a(x, y) * 0.55 + b(x, y) * 0.3 + c(x, y) * 0.15) * 255; d[k + 1] = e(x, y) * 255; d[k + 3] = 255; }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

// ---------------------------------------------------------------- effect geometry
function leakGeometry() {   // aL: x along the rim, y 0 at the gap .. 1 at the end of the ray, z: 0 ray / 1 the glowing inside
  const P = rim(48), pos = [], a = [], idx = [];
  const fan = (dy, out, sx) => { const base = pos.length / 3; for (let i = 0; i <= 48; i++) { const p = P[i % 48]; for (const v of [0, 1]) { pos.push(p.x + p.nx * (0.012 + out * v), SEAM + dy * v, p.z + p.nz * (0.012 + out * v)); a.push(i / 48 * sx, v, 0); } } for (let i = 0; i < 48; i++) { const o = base + i * 2; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } };
  fan(0.20, 0.30, 1); fan(-0.16, 0.26, 1.5);
  const c = pos.length / 3; pos.push(0, SEAM - 0.13, 0); a.push(0, 0, 1);
  for (let i = 0; i <= 48; i++) { const p = P[i % 48]; pos.push(p.x * 0.93, SEAM - 0.09, p.z * 0.93); a.push(0, 1, 1); }
  for (let i = 0; i < 48; i++) idx.push(c, c + 1 + i, c + 2 + i);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aL', new THREE.Float32BufferAttribute(a, 3)); g.setIndex(idx); return g;
}
const CRAWL = 30, BURST = 26;
function smokeGeometry() {   // instanced puffs: aO start on the rim + outward normal, aS seeds, w = 1 for the puffs of the burst
  const q = new THREE.PlaneGeometry(2, 2), g = new THREE.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.attributes.position);
  const n = CRAWL + BURST, P = rim(CRAWL), o = new Float32Array(n * 4), s = new Float32Array(n * 4), r = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5; return v - Math.floor(v); };
  for (let i = 0; i < n; i++) {
    if (i < CRAWL) { const p = P[(i * 7) % CRAWL]; o.set([p.x, p.z, p.nx, p.nz], i * 4); }
    else { const t = r(i, 5) * 6.283; o.set([(r(i, 6) - 0.5) * 1.3, (r(i, 7) - 0.5) * 0.4, Math.cos(t), Math.sin(t)], i * 4); }
    s.set([r(i, 1), r(i, 2), r(i, 3), i < CRAWL ? 0 : 1], i * 4);
  }
  g.setAttribute('aO', new THREE.InstancedBufferAttribute(o, 4)); g.setAttribute('aS', new THREE.InstancedBufferAttribute(s, 4)); g.instanceCount = n; return g;
}
function armGeometry() {   // arms with clawed hands; aB: root of the arm + seed, aT: 0 at the root .. 1 at the claw tips
  const list = [], v = (x, y, z) => new THREE.Vector3(x, y, z);
  const tube = (pts, r0, r1, base, seed, t0, t1, seg, sides) => {
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, 1, sides, false);
    const c = new THREE.CatmullRomCurve3(pts), p = g.attributes.position, n = p.count, T = new Float32Array(n), B = new Float32Array(n * 4), q = v(0, 0, 0);
    for (let i = 0; i < n; i++) { const u = Math.floor(i / (sides + 1)) / seg, r = (r0 + (r1 - r0) * u) * (1 + 0.16 * Math.sin(u * 23 + seed * 40)); c.getPointAt(u, q); p.setXYZ(i, q.x + (p.getX(i) - q.x) * r, q.y + (p.getY(i) - q.y) * r, q.z + (p.getZ(i) - q.z) * r); T[i] = t0 + (t1 - t0) * u; B.set([base.x, base.y, base.z, seed], i * 4); }
    g.deleteAttribute('uv'); g.setAttribute('aT', new THREE.BufferAttribute(T, 1)); g.setAttribute('aB', new THREE.BufferAttribute(B, 4)); list.push(g);
  };
  [[-0.55, 0.05, -0.35, 1.0, 0.45], [-0.28, 0.1, 0.0, 1.35, 0.75], [0.02, -0.05, 0.12, 1.15, 0.5], [0.3, 0.08, 0.2, 1.45, 0.6], [0.58, 0, 0.5, 0.95, 0.45]].forEach(([x, z, lx, h, lz], k) => {
    const seed = (k * 0.37 + 0.1) % 1, b = v(x, 0.3, z), elbow = v(x + lx * 0.7 + (k % 2 ? 0.1 : -0.1), 0.3 + h * 0.62, z - 0.12), wrist = v(x + lx, 0.3 + h, z + lz * 0.55);
    tube([b, v(x + lx * 0.25, 0.3 + h * 0.3, z - 0.05), elbow, wrist], 0.075, 0.034, b, seed, 0, 0.7, 14, 6);
    tube([wrist, v(wrist.x, wrist.y + 0.06, wrist.z + 0.02), v(wrist.x, wrist.y + 0.12, wrist.z + 0.05)], 0.036, 0.062, b, seed, 0.7, 0.76, 4, 7);   // palm
    for (let f = 0; f < 5; f++) {   // four fingers and a thumb: reaching up, spread, the talons hooked towards the prey
      const a = (f - 2) * 0.36, sx = Math.sin(a), l = f === 0 ? 0.24 : 0.36 - Math.abs(f - 2) * 0.03, w = v(wrist.x + sx * 0.10, wrist.y + (f === 0 ? 0.06 : 0.11), wrist.z + 0.045);
      tube([w, v(w.x + sx * l * 0.5, w.y + l * 0.45, w.z - 0.02), v(w.x + sx * l * 0.8, w.y + l * 0.82, w.z + l * 0.16), v(w.x + sx * l * 0.75, w.y + l * 0.78, w.z + l * 0.62)], 0.027, 0.003, b, seed, 0.76, 1, 9, 5);
    }
  });
  const g = mergeGeometries(list); list.forEach((x) => x.dispose()); return g;
}
function beamGeometry() {
  const g = new THREE.CylinderGeometry(0.5, 0.36, 26, 14, 10, true); g.translate(0, 13, 0);
  const p = g.attributes.position, n = p.count, a = new Float32Array(n);
  for (let i = 0; i < n; i++) { const y = 26 * Math.pow(p.getY(i) / 26, 1.7), t = y / 26; p.setY(i, y); a[i] = Math.pow(1 - t, 1.5) * Math.min(1, Math.max(0, (y - 0.7) / 2.4)) ** 1.5; }
  g.setAttribute('aK', new THREE.BufferAttribute(a, 1)); return g;
}
// Every link of a chain is its own island: give each vertex the centre of its link and a throw direction, so the shader can burst it
function chainGeometry(src) {
  const g = src.clone(), n = g.attributes.position.count, p = g.attributes.position, up = Int32Array.from({ length: n }, (_, i) => i), at = new Map();
  const find = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  for (let i = 0; i < n; i++) { const k = `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`; if (at.has(k)) up[find(i)] = find(at.get(k)); else at.set(k, i); }
  if (g.index) for (let i = 0; i < g.index.count; i += 3) { const a = find(g.index.getX(i)); up[find(g.index.getX(i + 1))] = a; up[find(g.index.getX(i + 2))] = find(a); }
  const sum = new Map(); for (let i = 0; i < n; i++) { const r = find(i), s = sum.get(r) ?? [0, 0, 0, 0]; s[0] += p.getX(i); s[1] += p.getY(i); s[2] += p.getZ(i); s[3]++; sum.set(r, s); }
  const c = new Float32Array(n * 3), w = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const r = find(i), s = sum.get(r), x = s[0] / s[3], y = s[1] / s[3], z = s[2] / s[3], h = (k) => { const v = Math.sin(r * 12.9 + k * 78.2) * 43758.5; return v - Math.floor(v); };
    c.set([x, y, z], i * 3); w.set([(h(1) - 0.5) * 3.2, 1.2 + h(2) * 3.2 + y, (Math.abs(z) > 0.1 ? Math.sign(z) : h(3) - 0.5) * (1 + h(4) * 3), h(5)], i * 4);
  }
  g.setAttribute('aCen', new THREE.BufferAttribute(c, 3)); g.setAttribute('aThrow', new THREE.BufferAttribute(w, 4)); return g;
}
// the coffin stands in its own red light: a fill on the albedo and a rim, so that it reads in the darkest corner without a real lamp
const HELL = `#include <emissivemap_fragment>
      totalEmissiveRadiance += diffuseColor.rgb * vec3(0.34, 0.20, 0.20) * (0.55 + 0.45 * normal.y) + vec3(0.030, 0.001, 0.002) * pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 4.0);`;
function hellLit(m) { m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', HELL); }; m.customProgramCacheKey = () => 'reliquary-coffin'; }
function burstable(m) {   // uSnap: seconds since the chain broke (0 = whole)
  const u = m.userData.uSnap = { value: 0 };
  m.onBeforeCompile = (s) => {
    s.uniforms.uSnap = u; s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', HELL);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec3 aCen; attribute vec4 aThrow; uniform float uSnap;
      vec3 spin(vec3 p, float a){ vec3 k = normalize(vec3(aThrow.w - 0.5, 0.4, aThrow.x * 0.3)); return p * cos(a) + cross(k, p) * sin(a) + k * dot(k, p) * (1.0 - cos(a)); }`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
      float sT = max(0.0, uSnap - aThrow.w * 0.10), sA = sT * (9.0 + aThrow.w * 14.0); objectNormal = spin(objectNormal, sA);`)
      .replace('#include <begin_vertex>', `vec3 transformed = aCen + spin(position - aCen, sA) + vec3(aThrow.x, aThrow.y, aThrow.z) * sT; transformed.y -= 5.5 * sT * sT;
      transformed.y = max(transformed.y, min(position.y, 0.02 + (position.y - aCen.y)));`);
  };
  m.customProgramCacheKey = () => 'reliquary-chain'; return m;
}

let GEO = null, MAT = null, MODEL = null;
function buildShared() {
  if (GEO) return;
  GEO = { leak: leakGeometry(), smoke: smokeGeometry(), arms: armGeometry(), beam: beamGeometry() };
  const uTime = { value: 0 }, uN = { value: noiseTexture() }, uni = (o) => ({ uTime, uN, uOpen: { value: 0 }, uLeak: { value: 0 }, uFade: { value: 1 }, ...o });
  const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false };
  MAT = {
    uTime,
    leak: new THREE.ShaderMaterial({ ...add, uniforms: uni(),
      vertexShader: `attribute vec3 aL; varying vec3 vL; varying vec3 vP; uniform float uLeak;
        void main(){ vL = aL; vec3 p = position; if (aL.z < 0.5 && aL.y > 0.5) { p.xz *= 1.0 + 0.10 * uLeak; p.y += (p.y - ${SEAM.toFixed(2)}) * uLeak * 0.7; } vP = p; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
      fragmentShader: `uniform float uTime, uLeak, uOpen, uFade; uniform sampler2D uN; varying vec3 vL; varying vec3 vP;
        void main(){ float i;
          if (vL.z > 0.5) { float n = texture2D(uN, vP.xz * 0.9 + vec2(uTime * 0.05, -uTime * 0.09)).r, m = texture2D(uN, vP.xz * 1.7 - vec2(uTime * 0.11, 0.0)).r; i = smoothstep(0.25, 0.75, n * 0.6 + m * 0.5) * 1.3 + 0.15; }
          else { float n = texture2D(uN, vec2(vL.x * 3.0, uTime * 0.05 + vL.y * 0.05)).r, m = texture2D(uN, vec2(vL.x * 7.0 + 0.3, uTime * 0.13)).g;
            i = pow(1.0 - vL.y, 2.2) * smoothstep(0.34, 0.72, n * 0.65 + m * 0.4) * 1.25 + pow(1.0 - vL.y, 14.0) * 0.8; }
          i *= uLeak * uFade * (vL.z < 0.5 && vP.y < 0.548 ? 0.36 : 1.0); gl_FragColor = vec4(vec3(0.44, 0.010, 0.010) * i + vec3(0.42, 0.07, 0.025) * min(i * i * i, 3.0) * 0.16, 1.0); }` }),
    smoke: new THREE.ShaderMaterial({ transparent: true, depthWrite: false, premultipliedAlpha: true, toneMapped: false, uniforms: uni(),
      vertexShader: `attribute vec4 aO; attribute vec4 aS; varying vec2 vU; varying vec4 vS; varying float vA; varying float vH; varying vec3 vW; uniform float uTime, uOpen;
        void main(){ vec3 p; float sz, k, a, sq = 1.0;
          if (aS.w < 0.5) {   // spills over the edge, falls, creeps away along the floor
            k = fract(uTime / (4.2 + aS.x * 2.6) + aS.y); float fall = smoothstep(0.02, 0.36, k), run = pow(k, 0.85);
            vec2 d = normalize(aO.zw + (vec2(aS.z, aS.x) - 0.5) * 0.9); p = vec3(aO.x, mix(${SEAM.toFixed(2)}, 0.13 + aS.z * 0.07, fall), aO.y); p.xz += d * (0.05 + run * (0.55 + aS.z * 0.75));
            p.x += sin(uTime * 0.7 + aS.y * 20.0) * 0.08 * k; sz = mix(0.13, 0.62 + aS.x * 0.25, smoothstep(0.0, 0.8, k)); sq = mix(1.0, 0.55, fall);
            a = smoothstep(0.0, 0.12, k) * (1.0 - smoothstep(0.55, 1.0, k)) * 0.96; vH = (1.0 - smoothstep(0.0, 0.42, k)) * 0.9;
          } else {            // the burst: a boiling column out of the open coffin
            k = (uOpen - 0.10 - aS.x * 0.45) / (1.0 + aS.y * 0.55); if (uOpen <= 0.0 || k <= 0.0 || k >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
            float e = 1.0 - pow(1.0 - k, 2.4); p = vec3(aO.x, 0.45, aO.y); p.xz += aO.zw * e * (0.35 + aS.z * 0.7); p.y += e * (0.7 + aS.y * 1.5); sz = 0.20 + e * (0.38 + aS.z * 0.3);
            a = smoothstep(0.0, 0.10, k) * (1.0 - smoothstep(0.45, 1.0, k)); vH = 1.0 - smoothstep(0.0, 0.7, k);
          }
          vec4 w = modelMatrix * vec4(p, 1.0); vec3 R = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), U = normalize(mix(vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]), vec3(0.0, 1.0, 0.0), 0.5));
          float dist = distance(cameraPosition, w.xyz); a *= (1.0 - smoothstep(34.0, 46.0, dist)) * smoothstep(0.4, 1.7, dist); if (a <= 0.003) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
          w.xyz += R * position.x * sz * 1.15 + U * position.y * sz * sq; vU = position.xy; vS = vec4(aS.xyz, k); vA = a; vW = vec3(position.x * sz, w.y - modelMatrix[3].y, sz); gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform float uTime, uLeak, uFade; uniform sampler2D uN; varying vec2 vU; varying vec4 vS; varying float vA; varying float vH; varying vec3 vW;
        void main(){ vec2 q = vU * 0.23 + vS.xy * 7.0; float slow = uTime * 0.03; vec2 warp = vec2(texture2D(uN, q * 0.8 + slow).g, texture2D(uN, q * 0.8 - slow + 0.4).g) - 0.5;
          float n = texture2D(uN, q + warp * 0.35 + vec2(0.0, -vS.w * 0.22)).r, f = texture2D(uN, q * 2.7 + warp * 0.6 + vec2(slow, vS.w * 0.3)).r;
          float d = length(vU) + (n - 0.5) * 1.5 + (f - 0.5) * 0.45, a = smoothstep(1.02, 0.38, d) * smoothstep(1.0, 0.8, length(vU)) * vA * uFade * smoothstep(0.0, 0.16, vW.y);
          if (a < 0.004) discard;
          float ridge = smoothstep(0.46, 0.66, f) * smoothstep(0.35, 0.6, n), lit = vH * uLeak; vec3 c = vec3(0.010, 0.006, 0.009) + vec3(0.030, 0.018, 0.022) * ridge + vec3(0.62, 0.018, 0.014) * lit * (0.10 + 0.75 * ridge);
          gl_FragColor = vec4(c * a, a * 0.93); }` }),
    arms: new THREE.ShaderMaterial({ transparent: true, depthWrite: true, side: THREE.DoubleSide, toneMapped: false, uniforms: uni(),
      vertexShader: `attribute vec4 aB; attribute float aT; varying float vT; varying vec3 vN; varying vec3 vW; varying vec3 vO; uniform float uOpen;
        void main(){ float t = uOpen - 0.12 - aB.w * 0.16, grow = 1.0 - pow(1.0 - clamp(t / 0.34, 0.0, 1.0), 3.0), back = smoothstep(0.75, 1.5, t); grow *= 1.0 - back;
          vec3 p = aB.xyz + (position - aB.xyz) * vec3(0.35 + 0.65 * grow, grow, grow); float s = aT * aT;
          p.x += sin(uOpen * 7.0 + aB.w * 30.0 + aT * 3.0) * 0.13 * s; p.z += cos(uOpen * 5.0 + aB.w * 17.0 + aT * 4.0) * 0.10 * s; p.y -= smoothstep(0.7, 1.0, aT) * 0.10 * sin(clamp(t * 3.5, 0.0, 3.14));
          vT = aT; vO = position; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(p, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; if (grow < 0.02) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`,
      fragmentShader: `uniform float uTime, uOpen; uniform sampler2D uN; varying float vT; varying vec3 vN; varying vec3 vW; varying vec3 vO;
        void main(){ float n = texture2D(uN, vec2(vO.x + vO.z, vO.y) * 0.8 + vec2(0.0, -uTime * 0.35)).r, f = 1.0 - abs(dot(normalize(vN), normalize(cameraPosition - vW)));
          float gone = smoothstep(0.9, 1.6, uOpen); if (n < gone * 0.9 + 0.12 * f) discard;
          float vein = smoothstep(0.05, 0.0, abs(n - 0.5)) * (1.0 - vT); gl_FragColor = vec4(vec3(0.010, 0.005, 0.007) + vec3(0.60, 0.02, 0.014) * (pow(f, 3.0) * (0.75 - 0.35 * vT) + vein * 0.45 + smoothstep(0.08, 0.0, n - gone * 0.9) * gone), 1.0); }` }),
    beam: new THREE.ShaderMaterial({ ...add, uniforms: uni(),
      vertexShader: `attribute float aK; varying float vK; varying float vF; varying vec2 vU; varying float vY;
        void main(){ vK = aK; vU = uv; vY = position.y; vec4 mv = modelViewMatrix * vec4(position, 1.0); vF = abs(dot(normalize(normalMatrix * normal), normalize(-mv.xyz))); gl_Position = projectionMatrix * mv; }`,
      // smoke drifts up through the light and eats holes in it
      fragmentShader: `uniform float uTime, uLeak; uniform sampler2D uN; varying float vK; varying float vF; varying vec2 vU; varying float vY;
        void main(){ float n = texture2D(uN, vec2(vU.x * 2.0, vY * 0.16 - uTime * 0.16)).r, m = texture2D(uN, vec2(vU.x * 3.0 + 0.5, vY * 0.05 - uTime * 0.07)).g, s = smoothstep(0.38, 0.64, n * 0.7 + m * 0.35);
          float core = pow(vF, 7.0) * vK; vec3 c = vec3(0.46, 0.007, 0.012) * vK * pow(vF, 2.0) * (0.10 + 1.0 * s) + vec3(0.42, 0.030, 0.020) * core * (0.10 + 0.6 * s * s); gl_FragColor = vec4(c * (0.8 + 0.2 * uLeak), 1.0); }` }),
  };
}
// once coffin.glb is in memory: one shared material for the coffin, a burstable twin for the chains
function buildModel() {
  if (MODEL) return MODEL;
  const get = (k) => glbParts(`coffin:${k}`)?.[0], b = get('body'); if (!b || !get('chainR')) return null;
  const lid = get('lid').g.clone(); lid.translate(-HINGE[0], -HINGE[1], -HINGE[2]);
  const mat = b.m.clone(); mat.emissive.setHex(0xffffff); mat.envMapIntensity = 0.8; hellLit(mat);
  const chain = b.m.clone(); chain.emissive.setHex(0x1a0405); chain.emissiveMap = null; 
  MAT.coffin = mat; MAT.chain = chain;
  return (MODEL = { body: b.g, lid, chains: [chainGeometry(get('chainL').g), chainGeometry(get('chainR').g)] });
}

const ease = (t) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);

export function makeReliquaries(scene) {
  buildShared();
  const list = [];
  let time = 0, proto = null;

  const own = (m) => { const c = m.clone(); for (const k of ['uTime', 'uN']) c.uniforms[k] = m.uniforms[k]; return c; };   // own open / leak values, shared clock and noise
  const fx = (g, m, order) => { const o = new THREE.Mesh(g, own(m)); o.renderOrder = order; o.frustumCulled = false; return o; };
  function dress(c) {   // the model may arrive after the first chest of a restored run
    const M = buildModel(); if (!M) return;
    c.body.add(new THREE.Mesh(M.body, MAT.coffin)); c.lid.add(new THREE.Mesh(M.lid, MAT.coffin));
    c.chains = M.chains.map((g) => { const o = new THREE.Mesh(g, burstable(MAT.chain.clone())); o.frustumCulled = false; c.body.add(o); return o; });
  }
  function makeChest(x, y, z, yaw) {
    const root = new THREE.Group(); root.position.set(x, y, z); root.rotation.y = yaw;
    const body = new THREE.Group(), lid = new THREE.Group(); lid.position.fromArray(HINGE); body.add(lid);
    const leak = fx(GEO.leak, MAT.leak, 1), beam = fx(GEO.beam, MAT.beam, 2), smoke = fx(GEO.smoke, MAT.smoke, 3), arms = fx(GEO.arms, MAT.arms, 2);
    body.add(leak, arms); arms.visible = false; root.add(body, beam, smoke); scene.add(root);
    const c = { x, y, z, yaw, state: 'idle', t: 0, root, body, lid, beam, leak, smoke, arms, chains: null, knock: 2 + Math.random() * 3, seed: Math.random() * 9 };
    dress(c); return c;
  }
  const mine = (c) => [c.beam, c.leak, c.smoke, c.arms, ...(c.chains ?? [])];
  function remove(c) {
    scene.remove(c.root); c.state = 'gone'; for (const o of mine(c)) o.material.dispose();
    const i = list.indexOf(c); if (i >= 0) list.splice(i, 1);
  }
  const glow = (c, leak, open) => { for (const o of [c.beam, c.leak, c.smoke, c.arms]) { o.material.uniforms.uLeak.value = leak; o.material.uniforms.uOpen.value = open; } };

  return {
    list,
    spawn(x, y, z, yaw = 0) {
      while (list.length >= MAX_ALIVE) remove(list[0]);
      const c = makeChest(x, y, z, yaw); c.spawnT = 0; list.push(c);
      c.body.position.y = SUNK; c.beam.scale.set(0.01, 0.01, 0.01);
      return c;
    },
    nearest(px, pz, r) {
      let best = null, bd = r * r;
      for (const c of list) {
        if (c.state !== 'idle') continue;
        const d = (c.x - px) ** 2 + (c.z - pz) ** 2;
        if (d <= bd) { bd = d; best = c; }
      }
      return best;
    },
    open(c) { if (c && c.state === 'idle') { c.state = 'opening'; c.t = 0; c.spawnT = 9; c.body.position.y = 0; c.arms.visible = true; } },
    reset() { while (list.length) remove(list[list.length - 1]); },
    update(dt) {
      time += dt; MAT.uTime.value = time;
      if (!proto && buildModel()) { proto = makeChest(0, -500, 0, 0); proto.root.visible = false; }   // never drawn: lets the warm-up compile the shaders
      if (MAT.coffin) MAT.coffin.emissiveIntensity = 1.15 + 0.4 * Math.sin(time * 1.9) + 0.14 * Math.sin(time * 11.3) * Math.sin(time * 4.1);
      for (let i = list.length - 1; i >= 0; i--) {
        const c = list[i];
        if (!c.chains) dress(c);
        if (c.state === 'idle') {
          // it breathes; every few seconds something inside throws itself against the lid, two or three blows in a row
          let hit = 0; c.knock -= dt; if (c.knock < 0) { const k = -c.knock, n = Math.floor(k / 0.21), u = (k % 0.21) / 0.21; if (n < 3) hit = Math.sin(Math.min(1, u * 1.8) * Math.PI) * [1, 0.6, 1.25][n]; else c.knock = 3 + Math.random() * 4.5; }
          const br = 0.5 + 0.5 * Math.sin(time * 1.9 + c.seed), side = Math.sin(c.seed * 7 + Math.floor(-c.knock / 0.21) * 2.1);
          c.lid.rotation.set(-0.012 * br - 0.085 * hit, 0, 0.03 * hit * side); c.lid.position.y = HINGE[1] + 0.004 * br + 0.02 * hit; c.body.rotation.z = 0.007 * hit * side;
          if (c.chains) for (const o of c.chains) { o.position.y = 0.022 * hit; o.rotation.x = 0.02 * hit * side; }
          let rise = 0;
          if (c.spawnT < SPAWN_T + 0.35) {   // heaved out of the ground
            c.spawnT += dt;
            const k = ease(c.spawnT / SPAWN_T), f = 1 - Math.min(1, c.spawnT / (SPAWN_T + 0.35)), w = k * (1 + 1.6 * f);
            c.body.position.y = SUNK * (1 - k); c.beam.scale.set(w, k, w); rise = f;
            if (f <= 0) { c.body.position.y = 0; c.beam.scale.set(1, 1, 1); }
          }
          glow(c, 0.5 + 0.35 * br + 0.9 * hit + rise, 0);
        } else if (c.state === 'opening') {
          c.t += dt;
          const t = c.t, l = Math.max(0, t - 0.08), k = ease(l / OPEN_T), sink = t > OPEN_T + 0.3 ? ease((t - OPEN_T - 0.3) / (GONE_T - 0.3)) : 0;
          if (c.chains) for (const o of c.chains) { o.position.y = -c.body.position.y; o.rotation.x = 0; o.material.userData.uSnap.value = t; o.visible = t < 1.7; }
          // the lid is thrown back, twists off its hinge and comes down leaning behind the coffin
          c.lid.rotation.set(-2.05 * k + (l > OPEN_T && l < OPEN_T + 0.25 ? 0.09 * Math.sin((l - OPEN_T) * 40) * (OPEN_T + 0.25 - l) * 4 : 0), 0.22 * k, 0.14 * Math.sin(k * Math.PI));
          c.lid.position.set(0.08 * k, HINGE[1] + 0.42 * Math.sin(k * Math.PI) - 0.1 * k, HINGE[2] - 0.2 * k); c.body.rotation.z = t < 0.35 ? 0.012 * Math.sin(t * 90) * (1 - t / 0.35) : 0;
          const flare = t < 0.2 ? 1 + 1.3 * (t / 0.2) : 1 + 1.3 * Math.max(0, 1 - (t - 0.2) / 1.1);
          glow(c, flare * (1 - sink), t);
          const bw = t < 0.3 ? 1 + 0.9 * (t / 0.3) : 1.9 * Math.max(0, 1 - (t - 0.3) / 1.1); c.beam.scale.set(bw, 1 + 0.2 * Math.min(1, t * 4), bw);
          c.smoke.material.uniforms.uFade.value = 1 - Math.max(0, (t - 1.35) / (OPEN_T + GONE_T - 1.35));
          c.body.position.y = -1.9 * sink; c.arms.position.y = 1.5 * sink;
          if (t >= OPEN_T + GONE_T) remove(c);
        }
      }
    },
  };
}
