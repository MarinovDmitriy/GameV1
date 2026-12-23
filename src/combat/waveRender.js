// Flying crescents of blood: a curved front that stands up from the cut and a torn wake lying behind it.
import * as THREE from 'three';
const N = 16, SEG = 36, SPAN = 1.18;
function geo() {   // aK: 0 wake, 1 standing front. uv.x along the arc (-1..1), uv.y 0 at the tail / foot, 1 at the edge / crest
  const pos = [], uv = [], kind = [], idx = [];
  for (const k of [0, 1]) for (let i = 0; i <= SEG; i++) for (const v of [0, 1]) {
    const t = i / SEG * 2 - 1, a = t * SPAN, x = Math.sin(a), z = Math.cos(a) - 0.75, taper = Math.sqrt(Math.max(0, 1 - t * t));
    if (k) pos.push(x, (v - 0.4) * 0.62 * taper, z - Math.abs(v - 0.4) * 0.18); else pos.push(x * (v ? 1 : 0.82), 0, v ? z : z - 1.5 * taper - 0.05);
    uv.push(t, v); kind.push(k);
  }
  for (const k of [0, 1]) for (let i = 0; i < SEG; i++) { const b = k * (SEG + 1) * 2 + i * 2; idx.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aK', new THREE.Float32BufferAttribute(kind, 1)); g.setIndex(idx); return g;
}
const VS = `attribute float aK; attribute vec2 aP; varying vec2 vU; varying float vK; varying vec2 vP; void main(){ vU = uv; vK = aK; vP = aP; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }`;
const FS = `uniform float uT; varying vec2 vU; varying float vK; varying vec2 vP;
float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
void main(){
  float tip = 1.0 - pow(abs(vU.x), 3.0), s = vP.y * 40.0, al; vec3 c;
  if (vK > 0.5) { float w = n(vec2(vU.x * 9.0 + s, uT * 7.0)) * 0.35, e = 1.0 - abs(vU.y - 0.45) * 2.0 / (0.75 + w); float b = smoothstep(0.0, 0.45, e);
    c = mix(vec3(0.20, 0.003, 0.012), vec3(1.0, 0.10, 0.10), pow(max(e, 0.0), 1.6)) + vec3(1.0, 0.62, 0.45) * pow(max(e, 0.0), 7.0); al = b * tip; }
  else { float st = n(vec2(vU.x * 22.0 + s, vU.y * 1.6 + uT * 6.0)) * 0.65 + n(vec2(vU.x * 7.0 - s, vU.y * 3.0 + uT * 9.0)) * 0.35; float b = smoothstep(1.0 - vU.y, 1.25 - vU.y, st + 0.25);
    c = mix(vec3(0.10, 0.0, 0.008), vec3(0.72, 0.03, 0.05), vU.y * vU.y) + vec3(0.9, 0.25, 0.16) * smoothstep(0.86, 1.0, vU.y); al = b * tip * 0.9; }
  al *= vP.x; if (al < 0.01) discard; gl_FragColor = vec4(c * al, al); }`;
export function makeWaveRender(scene) {
  const g = geo(), P = new THREE.InstancedBufferAttribute(new Float32Array(N * 2), 2); P.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aP', P);
  const u = { uT: { value: 0 } }, mat = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  const im = new THREE.InstancedMesh(g, mat, N); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false; im.count = 0; im.visible = false; im.renderOrder = 5; scene.add(im);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
  return {
    update(dt, list) {
      u.uT.value = (u.uT.value + dt) % 100; const n = Math.min(N, list.length); im.visible = n > 0; im.count = n; if (!n) return;
      for (let i = 0; i < n; i++) {
        const w = list[i], grow = Math.min(1, 0.35 + w.d / 3), left = (w.reach - w.d) / (w.wall ? 1.5 : 6);
        p.set(w.x, w.y, w.z); e.set(-Math.asin(w.dy), Math.atan2(w.dx, w.dz), w.roll, 'YXZ'); q.setFromEuler(e); s.set(w.r * grow * 1.12, w.k * grow * 1.15, w.r * grow);
        im.setMatrixAt(i, m.compose(p, q, s)); P.setXY(i, Math.min(1, left), w.seed);
      }
      im.instanceMatrix.needsUpdate = true; P.needsUpdate = true;
    },
  };
}
