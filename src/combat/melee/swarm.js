// The other swords of The Unburied: dark copies that come for a moment and are gone. They live in the world, so both hunters see them.
//   fan   - seven leave the shoulders together and run down the line (third strike)
//   rain  - they fall along the line and stay standing in the floor for a breath (heavy)
//   wheel - they circle the hunter (dash)
//   graves- they come up through the floor round the place of the fall (plunge)
// One InstancedMesh, no allocations while they fly; every pose is a function of the slot's own time.
import * as THREE from 'three';
import { gltfLoader } from '../../core/gltf.js';
import { assetBuffer } from '../../core/assets.js';
import echoGlb from '../../assets/weapons/unburied_echo.glb';
import { aimQuat } from './flying.js';

export const SWARM = 28;
let geo = null; const waiting = [];
/** The shared light blade (tip -Z, flat ±Y, guard at the origin). */
export function echoGeometry(cb) {
  if (geo) { cb(geo); return; } waiting.push(cb); if (waiting.length > 1 || typeof document === 'undefined') return;
  assetBuffer(echoGlb).then((b) => gltfLoader().parse(b, '', (g) => { g.scene.traverse((o) => { if (o.isMesh) geo ??= o.geometry; }); for (const f of waiting.splice(0)) f(geo); }, (e) => console.warn('echo glb', e))).catch((e) => console.warn('echo glb', e));
}
/** Black steel with a wet red edge where it turns away from the eye. Never bright. */
export function echoMaterial(opts = {}) {
  const m = new THREE.MeshStandardMaterial({ name: 'echo', color: 0x2a2529, roughness: 0.42, metalness: 0.35, ...opts });
  m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ float rim = 1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))); totalEmissiveRadiance += vec3(0.30, 0.014, 0.016) * pow(rim, 3.0) + vec3(0.010, 0.008, 0.010); }'); };
  m.customProgramCacheKey = () => 'echo'; return m;
}

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x), out3 = (x) => 1 - (1 - x) ** 3, smooth = (x) => x * x * (3 - 2 * x);
const D = new THREE.Vector3(), U = new THREE.Vector3();
/** Pose of one sword at second t of its life → false once it is over. o = { p, q, s: Vector3 } */
export function swordAt(w, t, o) {
  const [T1, T2, T3] = w.T; if (t >= T3) return false; const f = t > T2 ? smooth(clamp01((t - T2) / (T3 - T2))) : 0; let thin = 1 - f;
  if (w.kind === 'fan') { const g = clamp01((t - 0.05) / (T1 - 0.05)), k = g * g * (2 - g) + 0.02 * clamp01(t / 0.05); o.p.set(w.x + w.dx * w.L * k, w.y - 0.25 * k, w.z + w.dz * w.L * k); D.set(w.dx, -0.02, w.dz); U.set(Math.sin(w.a) * w.dz, Math.cos(w.a), -Math.sin(w.a) * w.dx); }
  else if (w.kind === 'rain') {
    const k = clamp01(t / T1), h = 7 * (1 - k * k), sh = t > T1 ? Math.exp(-(t - T1) * 11) * Math.sin((t - T1) * 70) * 0.05 : 0; D.set(w.dx * 0.32 + sh, -1, w.dz * 0.32).normalize();
    o.p.set(w.x - D.x * (0.62 * w.s) - w.dx * 0.32 * h, w.y + 0.62 * w.s + h - f * 0.5, w.z - D.z * (0.62 * w.s) - w.dz * 0.32 * h); U.set(Math.cos(w.a), 0, Math.sin(w.a));
  } else if (w.kind === 'wheel') {
    const c = w.at(), a = w.a + 9.5 * t, r = 1.45 + 0.35 * out3(clamp01(t / T3)), ca = Math.cos(a), sa = Math.sin(a); o.p.set(c.x + ca * r, c.y + 0.95 + 0.12 * Math.sin(w.a * 3), c.z + sa * r); D.set(-sa, 0.05, ca); U.set(ca * 0.4, 1, sa * 0.4); thin *= smooth(clamp01(t / 0.08));
  } else {   // graves
    const k = out3(clamp01(t / T1)); D.set(w.dx * 0.34, 1, w.dz * 0.34).normalize(); const up = -1.15 + 1.1 * k - 1.2 * f; o.p.set(w.x + D.x * up * w.s, w.y + up * w.s, w.z + D.z * up * w.s); U.set(Math.cos(w.a), 0, Math.sin(w.a)); thin = 1;
  }
  aimQuat(D, U, o.q); const n = Math.max(0.001, thin) * w.s; o.s.set(n, n, w.s * (0.7 + 0.3 * thin)); return true;
}

export function makeSwarm(scene) {
  const mesh = new THREE.InstancedMesh(new THREE.BufferGeometry(), echoMaterial(), SWARM); mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.frustumCulled = false; mesh.count = 0; mesh.visible = false; scene.add(mesh);
  let has = false; echoGeometry((g) => { mesh.geometry = g; has = true; });
  const slots = Array.from({ length: SWARM }, () => ({ on: false, t: 0, T: [0, 0, 0], kind: '', x: 0, y: 0, z: 0, dx: 0, dz: 1, a: 0, s: 1, L: 0, at: null })); let next = 0;
  const M = new THREE.Matrix4(), o = { p: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3() };
  const add = (kind, delay, T1, T2, T3, x, y, z, dx, dz, a, s = 1, L = 0, at = null) => { const w = slots[next]; next = (next + 1) % SWARM; w.on = true; w.kind = kind; w.t = -delay; w.T[0] = T1; w.T[1] = T2; w.T[2] = T3; w.x = x; w.y = y; w.z = z; w.dx = dx; w.dz = dz; w.a = a; w.s = s; w.L = L; w.at = at; };
  return {
    mesh, slots, get busy() { return slots.some((w) => w.on); },
    /** y = the floor under the hunter; (fx, fz) = where they look, on the flat. */
    fan(x, y, z, fx, fz, L) { for (let i = -3; i <= 3; i++) { const a = i * 0.075, c = Math.cos(a), s = Math.sin(a), dx = fx * c - fz * s, dz = fz * c + fx * s; if (i) add('fan', 0.03 * Math.abs(i), 0.36, 0.33, 0.5, x - fz * i * 0.42 + fx * 1.6, y + 1.3 + 0.2 * (3 - Math.abs(i)), z + fx * i * 0.42 + fz * 1.6, dx, dz, i * 0.35, 1.3, L * (1 - 0.05 * Math.abs(i))); } },
    rain(x, y, z, fx, fz, L) { const n = 9; for (let i = 0; i < n; i++) { const d = 1.6 + (L - 1.6) * (i + 0.6) / n, e = (i % 2 ? 1 : -1) * (0.35 + 0.35 * ((i * 7) % 3) / 2); add('rain', 0.022 * i, 0.15, 0.75 + 0.03 * i, 1.1 + 0.03 * i, x + fx * d - fz * e, y, z + fz * d + fx * e, fx, fz, i * 1.3, 1.6); } },
    wheel(at) { for (let i = 0; i < 5; i++) add('wheel', 0, 0.1, 0.36, 0.52, 0, 0, 0, 0, 1, i * Math.PI * 0.4, 0.85, 0, at); },
    graves(x, y, z, r) { const n = 9; for (let i = 0; i < n; i++) { const a = i * Math.PI * 2 / n + 0.2, c = Math.cos(a), s = Math.sin(a), R = r * (i % 2 ? 0.72 : 0.48); add('graves', 0.015 * i, 0.12, 0.6, 0.95, x + c * R, y, z + s * R, c, s, a, 1.5); } },
    update(dt) {
      let n = 0; for (const w of slots) { if (!w.on) continue; w.t += dt; if (w.t < 0) continue; if (!swordAt(w, w.t, o)) { w.on = false; w.at = null; continue; } mesh.setMatrixAt(n++, M.compose(o.p, o.q, o.s)); }
      if (n || mesh.count) { mesh.count = n; mesh.visible = has && n > 0; if (n) mesh.instanceMatrix.needsUpdate = true; }
    },
    reset() { for (const w of slots) { w.on = false; w.at = null; } mesh.count = 0; mesh.visible = false; },
  };
}
