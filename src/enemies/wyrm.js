// Ossuary Wyrm: the look and the motion of its body. bossAI moves the head and nine hit capsules along its trail; here
// the same trail carries vertebrae, walking ribs and a cord of raw flesh (the numbers of the motion: wyrmGait.js). The model: tools/pipeline/py/wyrm.py.
import * as THREE from 'three';
import { gltfLoader } from '../core/gltf.js';
import { assetBuffer } from '../core/assets.js';
import { grungeTexture } from '../combat/vmNoir.js';
import { GFX } from '../core/gfx.js';
import { girth, footAt, heave, rearing, ripple, jolt, headLife, holds, agony, STRIDE, LAG, TURN, FALLS } from './wyrmGait.js';
import wyrmGlb from '../assets/mobs/wyrm.glb';

const SC = 1.25, STEP = 0.78, COUNT = 27, RINGS = 44, SIDES = 7, ROCKS = 96, SPINE = 1.5;   // SPINE: spine height above the floor, so rib claws touch it
const GAP = 2.4, BODY = GAP * 9, NECK = 0.95 * SC, DS = 0.24, NS = Math.ceil(BODY / DS) + 2;   // GAP: distance between bossAI's hit capsules
const MR = 30, MC = 9, MSTEP = 0.42;   // the ridge: rows, columns, step
const HINGE = [0, 1.28, -0.55], RIB_L = Math.hypot(0.86, 1.45, 0.22), RIB_R0 = new THREE.Vector3(0.86, -1.45, 0.22).normalize(), RIB_L0 = new THREE.Vector3(-0.86, -1.45, 0.22).normalize();
const COS = Array.from({ length: SIDES }, (_, j) => Math.cos(j / SIDES * 6.2832)), SIN = Array.from({ length: SIDES }, (_, j) => Math.sin(j / SIDES * 6.2832));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

function boneMaterial(name, stone = false) {
  const m = new THREE.MeshStandardMaterial({ name, vertexColors: !stone, color: stone ? 0x4a4248 : 0xffffff, roughness: 0.8, metalness: 0, flatShading: stone });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uGrunge = { value: grungeTexture() };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLP; varying vec3 vLN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLP = position; vLN = normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D uGrunge; varying vec3 vLP; varying vec3 vLN;
      vec3 tri(float s){ vec3 w = pow(abs(normalize(vLN)), vec3(4.0)); w /= w.x + w.y + w.z; return texture2D(uGrunge, vLP.zy * s).rgb * w.x + texture2D(uGrunge, vLP.zx * s + 0.37).rgb * w.y + texture2D(uGrunge, vLP.xy * s + 0.71).rgb * w.z; }`);
    if (!stone) sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', `
      float ao = vColor.r; vec3 g1 = tri(0.42), g2 = tri(1.7);
      vec3 ivory = mix(vec3(0.17, 0.125, 0.075), vec3(0.4, 0.335, 0.235), smoothstep(0.25, 0.75, g1.b));   // old, unevenly yellowed
      ivory *= mix(0.7, 1.1, g2.r) * (1.0 - 0.45 * g2.g);
      vec3 pit = vec3(0.075, 0.022, 0.016);                                                             // what is left in the hollows
      diffuseColor.rgb = mix(pit, ivory, smoothstep(0.18, 0.86, ao + (g2.b - 0.5) * 0.25));
      float gore = smoothstep(0.58, 0.8, g1.b * 0.6 + g1.r * 0.5 + (1.0 - ao) * 0.35);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.07, 0.004, 0.004), gore * 0.8);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(mix(0.62, 0.9, g2.r), 0.3, gore * 0.7);')
      .replace('#include <opaque_fragment>', 'float rimB = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 3.0);\n outgoingLight += diffuseColor.rgb * 0.18 + vec3(0.55, 0.2, 0.1) * rimB * 0.35 * ao;\n#include <opaque_fragment>');
    else sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= 0.45 + tri(0.9).b * 1.1;');
    // relief from the same texture (bump by screen-space derivatives)
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { float hB = (tri(1.7).b * 0.6 + tri(4.1).r * 0.4) * 0.03; vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition), r1 = cross(dpy, normal), r2 = cross(normal, dpx); float dt = dot(dpx, r1);
        vec3 gr = sign(dt) * (dFdx(hB) * r1 + dFdy(hB) * r2); normal = normalize(abs(dt) * normal - gr); }`);
  };
  m.customProgramCacheKey = () => 'wyrm-' + (stone ? 'stone' : 'bone');
  return m;
}

function glowTexture() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,0.9)'); r.addColorStop(0.3, 'rgba(255,255,255,0.28)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
const mirrored = (g) => {
  const o = g.clone(), p = o.attributes.position, n = o.attributes.normal, ix = o.index;
  for (let i = 0; i < p.count; i++) { p.setX(i, -p.getX(i)); n.setX(i, -n.getX(i)); }
  for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i); ix.setX(i, ix.getX(i + 1)); ix.setX(i + 1, a); }
  return o;
};

/** ground(x, z, y): floor height. fx: particles + impacts (optional). prey: a point it looks at, the eyes of whoever plays here (optional). */
export function makeWyrm(scene, { ground = () => 0, fx = null, prey = null } = {}) {
  const root = new THREE.Group(); root.visible = false; scene.add(root);
  const bone = boneMaterial('wyrm-bone'), stone = boneMaterial('wyrm-stone', true);
  const flesh = new THREE.MeshStandardMaterial({ name: 'wyrm-flesh', color: 0x4c0a0c, roughness: 0.36, metalness: 0.05 });
  const ember = new THREE.MeshBasicMaterial({ color: 0xff3a12, toneMapped: false });
  const halo = new THREE.SpriteMaterial({ map: glowTexture(), color: 0xff3a12, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false });
  const parts = { head: null, jaw: null, vert: null, ribR: null, ribL: null };

  // the cord: a tube rebuilt every frame
  const cg = new THREE.BufferGeometry(), cp = new Float32Array(RINGS * SIDES * 3), cn = new Float32Array(RINGS * SIDES * 3), ci = [];
  for (let r = 0; r < RINGS - 1; r++) for (let s = 0; s < SIDES; s++) { const a = r * SIDES + s, b = r * SIDES + (s + 1) % SIDES; ci.push(a, a + SIDES, b, b, a + SIDES, b + SIDES); }
  cg.setAttribute('position', new THREE.BufferAttribute(cp, 3).setUsage(THREE.DynamicDrawUsage)); cg.setAttribute('normal', new THREE.BufferAttribute(cn, 3).setUsage(THREE.DynamicDrawUsage)); cg.setIndex(ci);
  const cord = new THREE.Mesh(cg, flesh); cord.frustumCulled = false; root.add(cord);

  // broken floor: slabs thrown where it breaks through …
  const rg = new THREE.DodecahedronGeometry(1, 0); { const p = rg.attributes.position; for (let i = 0; i < p.count; i++) { const h = Math.sin(p.getX(i) * 7.1 + p.getY(i) * 3.3 + p.getZ(i) * 5.7); p.setXYZ(i, p.getX(i) * (1 + h * 0.18), p.getY(i) * 0.62, p.getZ(i) * (1 - h * 0.15)); } rg.computeVertexNormals(); }
  const rocks = new THREE.InstancedMesh(rg, stone, ROCKS); rocks.instanceMatrix.setUsage(THREE.DynamicDrawUsage); rocks.frustumCulled = false; rocks.count = 0; rocks.castShadow = true; scene.add(rocks);
  const pool = Array.from({ length: ROCKS }, () => ({ on: false, t: 0, x: 0, y: 0, z: 0, s: 1, vx: 0, vy: 0, vz: 0, wx: 0, wz: 0, rx: 0, ry: 0, rz: 0, floor: 0, life: 1, fly: false, rest: false })); let next = 0;
  function rock(x, y, z, s, floor, life) {
    const o = pool[next]; next = (next + 1) % ROCKS; o.on = true; o.t = 0; o.x = x; o.y = y; o.z = z; o.s = s; o.floor = floor; o.life = life; o.fly = o.rest = false; o.vx = o.vy = o.vz = o.wx = o.wz = 0; o.rx = Math.random() * 6; o.ry = Math.random() * 6; o.rz = Math.random() * 6; return o;
  }
  // … and the ridge of earth it pushes up while it runs below: a strip laid over the buried part of the body, its lumps fixed to the ground
  const mg = new THREE.BufferGeometry(), mp = new Float32Array(MR * MC * 3), mn = new Float32Array(MR * MC * 3).fill(0), mi = [];
  for (let i = 0; i < MR * MC; i++) mn[i * 3 + 1] = 1; for (let r = 0; r < MR - 1; r++) for (let c = 0; c < MC - 1; c++) { const a = r * MC + c; mi.push(a, a + 1, a + MC, a + 1, a + MC + 1, a + MC); }
  mg.setAttribute('position', new THREE.BufferAttribute(mp, 3).setUsage(THREE.DynamicDrawUsage)); mg.setAttribute('normal', new THREE.BufferAttribute(mn, 3)); mg.setIndex(mi);
  const ridge = new THREE.Mesh(mg, stone); ridge.frustumCulled = false; ridge.visible = false; ridge.receiveShadow = true; root.add(ridge);

  assetBuffer(wyrmGlb).then((buf) => gltfLoader(GFX.mobTex).parse(buf, '', (gltf) => {
    const G = {}; gltf.scene.updateMatrixWorld(true); gltf.scene.traverse((o) => { if (o.isMesh) for (const k of ['head', 'jaw', 'vert', 'rib']) if (o.name.startsWith(k)) G[k] = o.geometry; });
    const mesh = (g) => { const m = new THREE.Mesh(g, bone); m.castShadow = true; return m; }, inst = (g) => { const m = new THREE.InstancedMesh(g, bone, COUNT); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = true; m.count = 0; root.add(m); return m; };
    parts.head = mesh(G.head); parts.jaw = mesh(G.jaw); parts.jaw.position.set(...HINGE); parts.head.add(parts.jaw); parts.head.rotation.order = 'YXZ'; root.add(parts.head);
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), ember); e.position.set(s * 0.5, 1.74, 0.5); parts.head.add(e); const h = new THREE.Sprite(halo); h.position.set(s * 0.62, 1.74, 0.56); h.scale.setScalar(0.62); parts.head.add(h); }
    parts.vert = inst(G.vert); parts.ribR = inst(G.rib); parts.ribL = inst(mirrored(G.rib));
  }));

  const T = new THREE.Vector3(), U = new THREE.Vector3(0, 1, 0), S = new THREE.Vector3(), W = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), pu = new THREE.Vector3(0, 1, 0), F = new THREE.Vector3(), Fx = new THREE.Vector3();
  const m4 = new THREE.Matrix4(), m5 = new THREE.Matrix4(), q = new THREE.Quaternion(), qi = new THREE.Quaternion(), q2 = new THREE.Quaternion(), e3 = new THREE.Euler(), v = new THREE.Vector3(), sv = new THREE.Vector3(), AX = new THREE.Vector3(0, 0, 1), HEAD0 = new THREE.Vector3(0, 1.4, -0.95);
  let t = 0, st = null, wreck = null;

  // Where the skull has been, newest last: the body is drawn along it. It ends up where bossAI puts the hit capsules, without their steps,
  // and the co-op client can keep it from the positions it receives.
  const TN = 256, tr = new Float64Array(TN * 3), live = new Float64Array(3); let tn = 0;
  const bx = new Float64Array(NS), by = new Float64Array(NS), bz = new Float64Array(NS), px = new Float64Array(NS), py = new Float64Array(NS), pz = new Float64Array(NS), fl = new Float64Array(NS), BXYZ = [bx, by, bz];
  const push = (x, y, z) => { if (tn === TN) { tr.copyWithin(0, 96); tn -= 32; } tr[tn * 3] = x; tr[tn * 3 + 1] = y; tr[tn * 3 + 2] = z; tn++; };
  function seed(b) { tn = 0; const n = b.parts.length, l = b.parts[n - 1] ?? b.m; push(l.x, l.y - 4, l.z); for (let i = n - 1; i >= 0; i--) push(b.parts[i].x, b.parts[i].y, b.parts[i].z); }
  function layBody(m) {   // even steps back along the trail, corners rounded
    const l = (tn - 1) * 3; live[0] = m.x; live[1] = m.y; live[2] = m.z; if (tn < 2 || Math.hypot(m.x - tr[l], m.y - tr[l + 1], m.z - tr[l + 2]) > 0.15) push(m.x, m.y, m.z);
    let ax = m.x, ay = m.y, az = m.z, j = tn - 1, acc = 0, i = 0;
    for (; j >= 0 && i < NS; j--) {
      const cx = tr[j * 3], cy = tr[j * 3 + 1], cz = tr[j * 3 + 2], d = Math.hypot(cx - ax, cy - ay, cz - az);
      while (i < NS && acc + d >= i * DS) { const k = d > 1e-9 ? (i * DS - acc) / d : 0; bx[i] = ax + (cx - ax) * k; by[i] = ay + (cy - ay) * k; bz[i] = az + (cz - az) * k; i++; }
      acc += d; ax = cx; ay = cy; az = cz;
    }
    for (; i < NS; i++) { bx[i] = ax; by[i] = ay - (i * DS - acc); bz[i] = az; }
    for (let p = 0; p < 2; p++) for (const a of BXYZ) { let o = a[0]; for (let k = 1; k < NS - 1; k++) { const c = a[k]; a[k] = (o + 2 * c + a[k + 1]) / 4; o = c; } }
  }
  const at = (X, s) => { const f = clamp(s / DS, 0, NS - 1.001), i = f | 0; return X[i] + (X[i + 1] - X[i]) * (f - i); };
  const spine = (s, out) => { const f = clamp(s / DS, 0, NS - 1.001), i = f | 0, k = f - i; return out.set(px[i] + (px[i + 1] - px[i]) * k, py[i] + (py[i + 1] - py[i]) * k, pz[i] + (pz[i + 1] - pz[i]) * k); };
  const frame = (s, d) => {   // T along the body, U up, S across; pu carries the last U through the vertical
    spine(Math.max(0, s - d), A); spine(Math.min(BODY, s + d), B); T.subVectors(A, B); if (T.lengthSq() < 1e-4) T.set(Math.sin(st.yaw), 0, Math.cos(st.yaw)); T.normalize();
    U.set(0, 1 - Math.abs(T.y), 0).addScaledVector(pu, 0.15 + Math.abs(T.y)); U.addScaledVector(T, -U.dot(T)).normalize(); pu.copy(U); S.crossVectors(U, T).normalize();
  };

  function dust(x, y, z, n, k) {   // dull brown smoke low over the floor
    if (fx?.emit) for (let i = Math.ceil(n * (GFX.particles ?? 1)); i > 0; i--) { const a = Math.random() * 6.283; fx.emit(x + Math.cos(a) * 0.8, y, z + Math.sin(a) * 0.8, Math.cos(a) * k, 0.4 + Math.random() * k * 0.5, Math.sin(a) * k, 1 + Math.random(), 0x4a3e34, 0.7 + Math.random() * 0.4, { grow: 1.8, drag: 2.2, a: 0.3 }); }
  }
  function burst(x, y, z, n, power) {   // the floor gives way
    n = Math.ceil(n * Math.max(0.5, GFX.particles ?? 1));
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, r = 0.6 + Math.random() * 1.6, s = 0.1 + Math.random() ** 2 * 0.42, k = power * (0.35 + Math.random()), o = rock(x + Math.cos(a) * r, y + 0.1, z + Math.sin(a) * r, s, y, 3 + Math.random() * 2);
      o.fly = true; o.vx = Math.cos(a) * k * 0.55; o.vz = Math.sin(a) * k * 0.55; o.vy = k * (1.1 - s); o.wx = (Math.random() - 0.5) * 14; o.wz = (Math.random() - 0.5) * 14; }
    if (!fx || power < 4) return;
    dust(x, y + 0.3, z, power < 6 ? 3 : 6, power * 0.3); if (power < 6) { fx.im.crack(x, y, z, 2.4, 0x5a1c0c, 2.2); return; }
    fx.im.crack(x, y, z, 2.2 + power * 0.28, 0x7a2a10, 3.2); fx.im.wall(x, y, z, 0.8, 2.2 + power * 0.25, 0.25 + power * 0.14, 0x7c6c5a, 0.8, 0.95); fx.im.splash(x, y + 1.2, z, 1.6 + power * 0.18, 0x9a8672, 0.5, 2, 0.8);
  }
  function rim(x, y, z, r, n) {   // slabs heaved up round the hole it goes through, lying there while the body runs past
    for (let i = 0; i < n; i++) { const a = (i + Math.random() * 0.7) / n * 6.283, o = rock(x + Math.cos(a) * r, y, z + Math.sin(a) * r, 0.35 + Math.random() * 0.4, y, 3.4 + Math.random()); o.ry = -a; o.rx = 0.3; o.rz = -0.75; }
  }

  function pose(b, dt, dead) {
    const { m } = b, red = b.phase === 2, turning = b.turn > 0 && !dead, mv = turning ? 'turn' : dead ? null : b.move;
    if (!st || st.b !== b) { st = { b, x: m.x, y: m.y, z: m.z, gy: m.y, deep: 0, yaw: m.yaw, v: 0, walk: 0, jaw: 0, pitch: 0, dp: 0, look: 0, dl: 0, roll: 0, air: 0, vy: 0, age: 1e9, hit: -1, mv: null, turning: false, mound: 0, flinch: 0, fs: 1, fc: 0, flash: 0, off: 0, die: 0, side: b.parts.map(() => 0), pg: b.parts.map((p) => ground(p.x, p.z, Math.max(p.y, m.y) + 1.5)), pi: 0 }; seed(b); }
    const gy = dead ? st.gy : ground(m.x, m.z, Math.max(m.y, st.gy) + 1.5), deep = m.y - gy, idt = 1 / Math.max(dt, 1e-3), moved = dead ? 0 : Math.hypot(m.x - st.x, m.y - st.y, m.z - st.z);
    st.walk += Math.min(moved, 1.5); st.v += (Math.min(30, moved * idt) - st.v) * Math.min(1, dt * 10); st.vy += ((m.y - st.y) * idt - st.vy) * Math.min(1, dt * 25);
    if (!dead) {
      // through the floor and back
      if (deep < -0.9 && st.deep >= -0.9) { burst(m.x, gy, m.z, 14, 6); rim(m.x, gy, m.z, 1.9, 9); } else if (deep > -0.9 && st.deep <= -0.9) { burst(m.x, gy, m.z, 30, 11); rim(m.x, gy, m.z, 2.1, 11); }
      if (deep > 2.4) st.air = 1; else if (st.air && deep < 0.5) { st.air = 0; if (deep > -0.9) { burst(m.x, gy, m.z, 16, 7); st.age = 0; } }
      if (deep < -1.4 && (st.mound += moved) > 0.8) {
        st.mound = 0; for (let i = 0; i < 2; i++) { const a = m.yaw + (i ? 1.4 : -1.4) + (Math.random() - 0.5), r = 0.7 + Math.random() * 0.9, o = rock(m.x + Math.sin(a) * r, gy + 0.5, m.z + Math.cos(a) * r, 0.16 + Math.random() * 0.3, gy, 1.3 + Math.random() * 0.6); if (Math.random() < 0.6) { o.fly = true; o.vx = Math.sin(a) * 2.6; o.vz = Math.cos(a) * 2.6; o.vy = 2.5 + Math.random() * 3; o.wx = 6; o.wz = -5; } }
        dust(m.x, gy + 0.5, m.z, 1, 1.2);
      }
      for (let i = 0; i < 3 && b.parts.length; i++) { st.pi = (st.pi + 1) % b.parts.length; const p = b.parts[st.pi]; st.pg[st.pi] = ground(p.x, p.z, Math.max(p.y, gy) + 1.5); }
      for (let i = 0; i < b.parts.length; i++) { const p = b.parts[i], s = p.y - st.pg[i] > -0.9 ? 1 : -1; if (st.side[i] && s !== st.side[i] && Math.hypot(p.x - m.x, p.z - m.z) < 30) burst(p.x, st.pg[i], p.z, 2, 3); st.side[i] = s; }
      const p = b.parts[4]; layBody(m); if (p) { const s = GAP * 5, o = Math.hypot(at(bx, s) - p.x, at(by, s) - p.y, at(bz, s) - p.z); st.off = o > 2.5 ? st.off + dt : 0; if (st.off > 0.5) { st.off = 0; seed(b); layBody(m); } }   // lost it (a late client): take the capsules' word
      // a hit: the skull is knocked away from whoever shot; a stream of bullets shakes it, it does not freeze it
      st.fc -= dt; if (m.hitFlash > st.flash + 0.2 && st.fc <= 0) { st.fc = 0.22; st.flinch = 1; st.fs = -st.fs; st.dp += 2.6; st.dl += st.fs * 2.4; } st.flash = m.hitFlash;
    }
    st.flinch *= Math.exp(-dt * 7);
    // blows
    const R = rearing(mv, b.mt, red, turning ? TURN - b.turn : -1); let slam = 0;
    if (st.turning && !turning && !dead) slam = 2; else if (R.hit >= 0 && (R.hit !== st.hit || mv !== st.mv) && R.age < 0.3) slam = mv === 'coil' ? 0.5 : 1;
    st.turning = turning; st.hit = R.hit; st.mv = mv; st.age += dt;
    if (slam) { st.age = 0; if (mv !== 'arcLeap') burst(m.x + Math.sin(m.yaw) * 2.6, gy, m.z + Math.cos(m.yaw) * 2.6, slam > 1 ? 24 : 8, slam > 1 ? 10 : 5); }
    const kick = jolt(st.age), die = dead ? agony(st.die) : 0, up = dead ? die * 0.62 : R.up, back = dead ? die * 0.8 : R.back, shake = R.shake + die * 0.7, crawl = clamp(st.v / 4, 0, 1), high = clamp((deep - 0.8) / 1.5, 0, 1);
    // the spine: the trail, raised over the ribs, bent by what the skull is doing
    const fx0 = Math.sin(m.yaw), fz0 = Math.cos(m.yaw);
    for (let i = 0; i < NS; i++) {
      const s = i * DS, k = s / BODY, g = girth(k), vi = (s - NECK) / STEP, near = 1 - ss(0, 6.2, s), neck = 1 - ss(0, 3, s), pi = clamp(s / GAP - 1, 0, st.pg.length - 1), p0 = pi | 0, p1 = Math.min(p0 + 1, st.pg.length - 1), fk = clamp(s / GAP, 0, 1);
      const g1 = st.pg.length ? st.pg[p0] + (st.pg[p1] - st.pg[p0]) * (pi - p0) : gy; fl[i] = gy + (g1 - gy) * fk;
      const down = 1 - clamp((by[i] - fl[i]) / 1.2, 0, 1), w = heave(st.walk, vi) * crawl, tl = ss(0.55, 1, k);
      const y = SPINE * SC * g * (1 - 0.06 * (1 - crawl)) + (up > 0 ? up * 3.1 * near : up * 3.1 * neck) - Math.max(0, up) * 0.22 * ss(3, 6, s) * (1 - ss(6, 10, s)) + down * g * (0.17 * w + 0.045 * Math.sin(t * 1.7 - s * 0.5)) + 0.55 * g * ripple(st.age, s) * (1 - high) + 0.2 * kick * neck
        + shake * 0.09 * Math.sin(t * 31 - s * 1.3) * (0.3 + near) + (red ? 0.05 * g * Math.sin(t * 13 - s * 2.1) * Math.max(0, Math.sin(t * 1.9 - s * 0.35)) : 0);
      const j = i ? i : 1, tx = bx[j - 1] - bx[j], tz = bz[j - 1] - bz[j], l = Math.hypot(tx, tz) || 1;   // across the body: it rocks over the ribs that carry it, the tail lashes
      const lat = down * g * 0.13 * Math.sin(6.2832 * (st.walk / STRIDE + vi * LAG) + 1.2) * crawl + tl * 0.22 * Math.sin(t * (red ? 4.6 : 2.3) - s * 0.9) + R.side * 1.5 * near + shake * 0.07 * Math.sin(t * 27 + s) + st.flinch * st.fs * 0.3 * Math.sin(s * 0.9 + 0.8) * near;
      px[i] = bx[i] - fx0 * back * 1.4 * near + tz / l * lat; py[i] = by[i] + y; pz[i] = bz[i] - fz0 * back * 1.4 * near - tx / l * lat;
    }

    // skull
    const H = parts.head, L = headLife(t, red), hs = SC * (1 + 0.03 * m.hitFlash), busy = turning || dead || up > 0.05 || high > 0.3 || deep < -0.6; let want = 0, wp = -0.05, wr = L.cock * 0.3;
    if (prey && !dead) { const ex = prey.x - m.x, ez = prey.z - m.z, d = Math.hypot(ex, ez), a = Math.atan2(ex, ez) - m.yaw, r = Math.atan2(Math.sin(a), Math.cos(a)); want = clamp(r, -0.62, 0.62) * L.look; wp += clamp(Math.atan2(prey.y - (py[0] + 0.6), Math.max(3, d)), -0.3, 0.45) * L.look; }
    want += L.sweep * 0.55 * (1 - L.look); wp -= 0.16 * (1 - L.look) * (0.6 + 0.4 * Math.sin(t * 7));   // searching: low, sweeping, sniffing
    wp += 0.07 * crawl * heave(st.walk, -2.5);
    if (busy) { want *= clamp(1 - high - (deep < -0.6 ? 1 : 0), 0, 1) * 0.6; wr *= 0.5;
      wp = turning || dead ? 0.95 * Math.max(0, up) : up > 0.05 ? 0.62 * up * (R.back > 0.3 ? 1 : 0) - (R.back < 0.25 && R.hit < 0 ? 0.55 : 0) : Math.atan2(st.vy, Math.max(Math.sqrt(Math.max(0, st.v ** 2 - st.vy ** 2)), 1.5)); }
    if (st.age < 0.45 && !turning) wp = -0.24 * (1 - ss(0.2, 0.45, st.age));
    const n = Math.max(1, Math.ceil(dt / 0.02)), h = dt / n; for (let i = 0; i < n; i++) { st.dp += ((clamp(wp, -1.45, 1.35) - st.pitch) * 190 - st.dp * 19) * h; st.pitch += st.dp * h; st.dl += ((want - st.look) * 75 - st.dl * 12.5) * h; st.look += st.dl * h; }   // heavy: it swings past and comes back
    st.roll += (wr - st.roll) * Math.min(1, dt * 16);
    const air = clamp(Math.abs(deep) / 1.5, 0, 1), wide = dead ? 0.95 * die : Math.max(R.gape * 0.95, mv === 'burrow' && deep > -2 ? 0.8 * air : 0, st.air ? 0.75 : 0, b.intro > 0 ? 0.7 : 0, st.flinch * 0.42, st.age > 0.12 && st.age < 0.5 ? 0.3 : 0, 0.1 + 0.06 * Math.sin(t * 1.9) + 0.26 * L.chatter + 0.14 * (1 - L.look));
    st.jaw += (wide - st.jaw) * Math.min(1, dt * (wide < st.jaw ? 26 : 10));
    H.scale.setScalar(hs); H.rotation.set(-st.pitch - 0.22 * kick + shake * 0.05 * Math.sin(t * 37), m.yaw + st.look + shake * 0.06 * Math.sin(t * 29), st.roll - st.look * 0.28 + 0.05 * heave(st.walk, 0) * crawl + st.flinch * st.fs * 0.16);
    v.copy(HEAD0).multiplyScalar(hs).applyEuler(H.rotation); spine(NECK, T); H.position.copy(T).sub(v);   // the skull sits on the first vertebra
    parts.jaw.rotation.x = st.jaw; parts.jaw.rotation.z = 0.05 * Math.sin(t * 2.3) * (0.3 + L.chatter);

    // spine, ribs
    const cut = dead ? wreck.cut : COUNT; pu.set(0, 1, 0);
    for (let i = 0; i < COUNT; i++) {
      const s = NECK + i * STEP, k = i / (COUNT - 1), g = girth(k) * SC; frame(s, 0.5); if (i >= cut) continue; spine(s, W);
      frame2(s); const by0 = at(by, s), fy = at(fl, s), roll = clamp(bend * 0.5, -0.4, 0.4) * crawl + 0.07 * crawl * Math.sin(6.2832 * (st.walk / STRIDE + i * LAG) + 1.2);   // leans into the turn
      m4.makeBasis(S, U, T); q.setFromRotationMatrix(m4).multiply(q2.setFromAxisAngle(AX, roll)); m4.compose(W, q, sv.setScalar(g)); parts.vert.setMatrixAt(i, m4); qi.copy(q).invert();
      const rk = (i < 2 ? 0.55 : 1) * (0.75 + 0.25 * girth(k)), free = clamp((W.y - g * SPINE * 0.98 - fy - 0.35) / 0.9, 0, 1), under = by0 < fy - 0.6 ? 1 : 0, plant = (1 - free) * (1 - under), fast = clamp(st.v / 12, 0, 1);   // short ribs at the neck
      const flare = clamp(up, 0, 1) * (1 - ss(0, 7, s)) + shake * 0.4, hipY = -0.02;
      for (let sd = 1; sd >= -1; sd -= 2) {
        const hip = Fx.set(sd * 0.2 * g, hipY * g, 0).applyQuaternion(q).add(W);
        // loose in the air or under the floor: claws grope, swept back by the rush, spread wide when it rears
        F.set(sd * (0.86 + 0.42 * flare + 0.13 * Math.sin(t * (6 + 5 * shake) + i * 0.9 + sd)), -1.42 + 0.5 * flare, 0.2 - 0.75 * fast * (1 - plant) + 0.3 * Math.sin(t * 7.3 + i * 1.3 + sd * 1.7) * (1 - fast * 0.5)).multiplyScalar(rk);
        if (plant > 0) {   // a claw on the floor
          const f = footAt(st.walk, i, sd, g), w = (0.93 + 0.12 * (1 - crawl)) * g * rk + 0.2 * g, z = f.z * Math.min(1, 0.35 + st.walk) + 0.1 * g, c = s - z, c0 = Math.max(0, c);   // hangs on the place of the trail it was set down at, so it stays there in a turn too
          let tx = at(bx, Math.max(0, c0 - 0.3)) - at(bx, c0 + 0.3), tz = at(bz, Math.max(0, c0 - 0.3)) - at(bz, c0 + 0.3); const l = Math.hypot(tx, tz); if (l > 0.05) { tx /= l; tz /= l; } else { tx = Math.sin(st.yaw); tz = Math.cos(st.yaw); }
          B.set(at(bx, c0) + tz * sd * w + tx * (c0 - c), fy + 0.02 + f.h * 0.42 * g * crawl, at(bz, c0) - tx * sd * w + tz * (c0 - c)).sub(hip).applyQuaternion(qi).divideScalar(g);
          F.lerp(B, plant);
        }
        const len = F.length(), stretch = clamp(len / RIB_L, 0.6, 1.22), jit = red ? 0.02 * Math.sin(t * 23 + i * 2.7 + sd) : 0; F.divideScalar(len || 1); F.x += jit; F.normalize();
        q2.setFromUnitVectors(sd > 0 ? RIB_R0 : RIB_L0, F); m5.compose(v.set(sd * 0.2, hipY, 0), q2, sv.setScalar(stretch)); (sd > 0 ? parts.ribR : parts.ribL).setMatrixAt(i, m5.premultiply(m4));
      }
    }
    parts.vert.count = parts.ribR.count = parts.ribL.count = COUNT; parts.vert.instanceMatrix.needsUpdate = parts.ribR.instanceMatrix.needsUpdate = parts.ribL.instanceMatrix.needsUpdate = true;

    // cord: raw flesh, a pulse runs through it
    pu.set(0, 1, 0);
    for (let r = 0; r < RINGS; r++) {
      const s = 0.5 * SC + (r / (RINGS - 1)) * (BODY - 0.6 * SC), k = r / (RINGS - 1); frame(s, 0.3); spine(s, W);
      const rad = girth(k) * SC * (0.3 + 0.07 * Math.sin(s * 3.1) + (red ? 0.08 : 0.05) * Math.sin(t * (red ? 7.5 : 4) - s * 1.2) + 0.12 * ripple(st.age, s)) * (r === 0 || r === RINGS - 1 ? 0.2 : 1), sag = -0.16 * SC * girth(k);
      for (let j = 0; j < SIDES; j++) { const c = COS[j], d = SIN[j], o = (r * SIDES + j) * 3;
        cn[o] = S.x * c + U.x * d; cn[o + 1] = S.y * c + U.y * d; cn[o + 2] = S.z * c + U.z * d; cp[o] = W.x + cn[o] * rad + U.x * sag; cp[o + 1] = W.y + cn[o + 1] * rad + U.y * sag; cp[o + 2] = W.z + cn[o + 2] * rad + U.z * sag; }
    }
    cg.setDrawRange(0, dead ? Math.max(0, Math.floor((cut / COUNT) * (RINGS - 1)) - 1) * SIDES * 6 : Infinity);
    cg.attributes.position.needsUpdate = cg.attributes.normal.needsUpdate = true;
    if (!dead) { heap(); st.x = m.x; st.y = m.y; st.z = m.z; st.yaw = m.yaw; st.gy = gy; st.deep = deep; }
  }
  let bend = 0; function frame2(s) {   // how sharply the body turns here, to the left > 0
    const a = Math.max(0, s - 1.2), c = Math.min(BODY, s + 1.2), ax = at(bx, a) - at(bx, s), az = at(bz, a) - at(bz, s), ex = at(bx, s) - at(bx, c), ez = at(bz, s) - at(bz, c), l = Math.hypot(ax, az) * Math.hypot(ex, ez); bend = l > 0.2 ? -(ex * az - ez * ax) / l * -1 : 0;
  }
  /** The ridge over the buried front of the body: steep where the skull pushes, sinking behind it. */
  function heap() {
    let s0 = 0; while (s0 < NS && by[s0] > fl[s0] - 0.7) s0++;
    if (s0 >= NS - 4) { ridge.visible = false; return; }
    let cx = Math.cos(st.yaw), cz = -Math.sin(st.yaw);
    for (let r = 0; r < MR; r++) {
      const s = s0 * DS - 0.9 + r * MSTEP, q0 = Math.max(0, s), i = Math.min(NS - 2, (q0 / DS) | 0), dx = bx[i] - bx[i + 1], dz = bz[i] - bz[i + 1], l = Math.hypot(dx, dz), out = s < 0 ? -s : 0; if (l > 0.05) { cx = dz / l; cz = -dx / l; }
      const x0 = at(bx, q0) - cz * out, z0 = at(bz, q0) + cx * out, y0 = at(fl, q0), d = y0 - at(by, q0), h = 1.25 * ss(0.4, 2.2, d) * ss(-0.95, 0.7, s - s0 * DS) * (1 - ss(3.5, (MR - 2) * MSTEP, r * MSTEP));
      for (let c = 0; c < MC; c++) { const u = c / (MC - 1) * 2 - 1, w = 0.9 + 0.75 * h, x = x0 + cx * u * w, z = z0 + cz * u * w, lump = Math.sin(x * 3.1 + z * 1.7) * Math.sin(z * 2.9 - x * 1.3), o = (r * MC + c) * 3; mp[o] = x; mp[o + 1] = y0 - 0.06 + h * (1 - u * u) ** 1.4 * (0.88 + 0.24 * lump); mp[o + 2] = z; }
    }
    mg.attributes.position.needsUpdate = true; ridge.visible = true;
  }

  // death: nothing holds the bones together any more. It rears once, and falls apart from the tail to the skull.
  function shatter(b) { wreck = { t: 0, cut: COUNT, bits: [], b, skull: null }; st.die = 0; st.gy = Math.min(st.gy, ground(b.m.x, b.m.z, st.gy + 1.5)); ridge.visible = false; }
  function drop(im, i, kind) {
    im.getMatrixAt(i, m4); const o = { im, i, p: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3(), v: new THREE.Vector3(), w: new THREE.Vector3(), lq: new THREE.Quaternion(), f: 0, rest: 0, floor: 0, lie: 0, skull: null }; m4.decompose(o.p, o.q, o.s);
    const sd = kind === 'ribR' ? 1 : kind === 'ribL' ? -1 : Math.random() < 0.5 ? 1 : -1, k = 0.5 + Math.random() * 1.3; S.set(1, 0, 0).applyQuaternion(o.q); if (kind !== 'vert') S.set(sd, 0, 0).applyQuaternion(q2.copy(st.vq)); else st.vq.copy(o.q); S.y = 0; S.normalize();
    o.v.set(S.x * sd * k, kind === 'vert' ? 0.4 + Math.random() : 0.6 + Math.random() * 1.6, S.z * sd * k); if (kind !== 'vert') { o.v.x = S.x * k; o.v.z = S.z * k; } o.w.set(Math.random() - 0.5, (Math.random() - 0.5) * 0.6, Math.random() - 0.5).multiplyScalar(5);
    // how it comes to lie: a rib flat on its side, a vertebra rolled over
    if (kind === 'vert') o.lq.copy(o.q).multiply(q2.setFromAxisAngle(AX, sd * (1.1 + Math.random() * 0.7))); else { v.set(sd > 0 ? 0.86 : -0.86, -1.45, 0.22).normalize().applyQuaternion(o.q); F.copy(v); F.y = 0; if (F.lengthSq() < 0.02) F.copy(S); F.normalize(); F.y = -0.06; F.normalize(); o.lq.copy(o.q).premultiply(q2.setFromUnitVectors(v, F)); }
    o.floor = Math.max(ground(o.p.x, o.p.z, st.gy + 2), st.gy - 3); o.lie = kind === 'vert' ? 0.38 * o.s.x : 0.12 + Math.random() * 0.12; if (o.p.y < o.floor - 0.6) { o.rest = 2; }   // still in the earth: stays there
    wreck.bits.push(o);
  }
  function tickWreck(dt) {
    wreck.t += dt; const sink = Math.max(0, wreck.t - 7) * 0.7;
    if (!wreck.skull) {   // still coming apart
      st.die = wreck.t; const cut = Math.ceil(holds(wreck.t) * COUNT);
      pose(wreck.b, dt, true);
      while (wreck.cut > cut) { const i = --wreck.cut; st.vq ??= new THREE.Quaternion(); drop(parts.vert, i, 'vert'); drop(parts.ribR, i, 'ribR'); drop(parts.ribL, i, 'ribL'); if (fx && i % 4 === 0) { const o = wreck.bits[wreck.bits.length - 3]; if (!o.rest) fx.blood(o.p.x, o.p.y, o.p.z, 9, 0, 0.3, 0, 4, st.gy); } }
      if (wreck.t >= FALLS) { cord.visible = false; const H = parts.head; wreck.skull = { p: H.position, v: -0.5, f: 0, q: H.quaternion.clone(), to: new THREE.Quaternion().setFromEuler(new THREE.Euler(0.05, st.yaw + st.look, (st.look > 0 ? -1 : 1) * 0.42, 'YXZ')), vx: Math.sin(st.yaw) * 1.6, vz: Math.cos(st.yaw) * 1.6, down: H.position.y < st.gy - 1.5 ? 2 : 0 }; }
    } else {
      const o = wreck.skull, H = parts.head; if (o.down === 0) { o.v -= 20 * dt; o.p.y += o.v * dt; o.p.x += o.vx * dt; o.p.z += o.vz * dt; o.f = Math.min(1, o.f + dt * 1.6); const y = st.gy - 0.52 * SC; if (o.p.y < y) { o.p.y = y; if (o.v < -3) { burst(o.p.x, st.gy, o.p.z, 8, 5); o.v *= -0.22; o.vx *= 0.4; o.vz *= 0.4; } else o.down = 1; } } else o.f = Math.min(1, o.f + dt * 2.5);
      H.quaternion.slerpQuaternions(o.q, o.to, ss(0, 1, o.f)); parts.jaw.rotation.x = st.jaw += ((o.down ? 0.28 : 0.6) - st.jaw) * Math.min(1, dt * 9); o.y ??= 0; H.position.y -= sink - o.y; o.y = sink;
    }
    for (const o of wreck.bits) {
      if (!o.rest) { o.v.y -= 20 * dt; o.p.addScaledVector(o.v, dt); const y = o.floor + o.lie;
        if (o.p.y > y && !o.f) { const a = o.w.length() * dt; if (a > 1e-5) o.q.premultiply(q2.setFromAxisAngle(v.copy(o.w).normalize(), a)); }
        else { o.f = Math.min(1, o.f + dt * 3.2); o.q.slerp(o.lq, Math.min(1, dt * 13)); if (o.p.y < y) { o.p.y = y; o.v.x *= 0.6; o.v.z *= 0.6; o.v.y = o.v.y < -4 ? o.v.y * -0.25 : 0; } if (o.f >= 1) { o.rest = 1; o.p.y = y; } } }
      if (o.rest && !sink && o.drawn) continue; o.drawn = o.rest > 0; m4.compose(v.set(o.p.x, o.p.y - sink, o.p.z), o.q, o.s); o.im.setMatrixAt(o.i, m4); o.im.instanceMatrix.needsUpdate = true;
    }
    if (wreck.t > 9.5) { wreck = null; root.visible = false; st = null; }
  }

  return {
    root,
    materials: [bone, flesh],
    get ready() { return !!parts.vert; },
    /** b: the wyrm's bossAI state, or null when none is on the field. */
    update(dt, b, flash = null) {
      t += dt;
      if (b && parts.vert) {
        const dead = b.m.state === 'dead' || !b.m.active;
        if (dead) { if (st?.b === b && !wreck) shatter(b); }
        else { if (wreck) { wreck = null; st = null; } root.visible = cord.visible = true; pose(b, dt, false); if (flash) { bone.emissive.copy(flash); flesh.emissive.copy(flash); } const hot = b.turn > 0 ? 1.5 : 1, c = b.phase === 2 ? 0xff1030 : 0xff3a12; ember.color.set(c).multiplyScalar((1.6 + Math.sin(t * 5) * 0.4) * hot); halo.color.set(c); halo.opacity = 0.75 + Math.sin(t * 5) * 0.2; }
      } else if (!wreck) { root.visible = false; st = null; }
      if (wreck) { bone.emissive.setRGB(0, 0, 0); flesh.emissive.setRGB(0, 0, 0); const e = clamp(1 - wreck.t / 2.4, 0, 1) * (Math.sin(t * 41) * Math.sin(t * 13) > -0.3 ? 1 : 0.25); ember.color.setRGB(0.05 + 1.5 * e, 0.01 + 0.08 * e, 0.01 + 0.03 * e); halo.opacity = 0.7 * e; tickWreck(dt); }   // the eyes gutter out
      let k = 0;
      for (let i = 0; i < ROCKS; i++) { const o = pool[i]; if (!o.on) continue; o.t += dt; if (o.t > o.life) { o.on = false; continue; }
        if (o.fly && !o.rest) { o.vy -= 22 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; o.rx += o.wx * dt; o.rz += o.wz * dt; if (o.y < o.floor + o.s * 0.3 && o.vy < 0) { o.y = o.floor + o.s * 0.3; if (o.vy < -5) { o.vy *= -0.3; o.vx *= 0.5; o.vz *= 0.5; o.wx *= 0.5; o.wz *= 0.5; } else o.rest = true; } }
        const sink = o.s * 1.5 * ss(o.life - 0.6, o.life, o.t), y = o.fly ? o.y - sink : o.floor - o.s * 0.9 + o.s * 1.0 * ss(0, 0.16, o.t) - sink;
        m4.compose(v.set(o.x, y, o.z), q.setFromEuler(e3.set(o.rx, o.ry, o.rz)), sv.setScalar(o.s)); rocks.setMatrixAt(k++, m4); }
      rocks.count = k; rocks.visible = k > 0; if (k) rocks.instanceMatrix.needsUpdate = true;
    },
    reset() { wreck = null; st = null; for (const o of pool) o.on = false; rocks.count = 0; rocks.visible = root.visible = false; },
  };
}
