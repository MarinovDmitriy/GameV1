// XP "soul shards": pooled, merged when the pool is full, magnet pull. Two instanced draw calls for every orb:
//   shard — faceted teal crystal (alternating facet brightness, white-hot tips), spins/bobs, points along its flight when pulled
//   wisp  — camera-facing additive glow billboard that stretches into a comet tail along the screen-space velocity
import * as THREE from 'three';

const MAX = 360, BASE_MAGNET = 4.5, PICK = 0.9, HOME_AFTER = 2.5;   // RoR-style: orbs fly to you on their own, magnet just makes it instant
// tiers by value: colour (linear via THREE.Color), shard scale, glow size (m) — v0.11: −30% size
const TIERS = [
  { max: 12, color: 0x18d6b0, shard: 0.525, glow: 0.56 },
  { max: 40, color: 0x2ff0e0, shard: 0.7, glow: 0.7 },
  { max: Infinity, color: 0x8ffff0, shard: 1.015, glow: 0.98 },
];
const tierOf = (v) => TIERS.find((t) => v <= t.max);

// double-pointed hexagonal shard, non-indexed, facets alternate bright/dim so it reads as cut crystal even unlit
function shardGeometry() {
  const N = 6, top = [0, 0.34, 0], bot = [0, -0.24, 0], ring = [];
  for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2; ring.push([Math.cos(a) * 0.12, 0.02 + (i % 2) * 0.05, Math.sin(a) * 0.12]); }
  const pos = [], col = [];
  const tri = (a, b, c, ka, kb, kc) => { pos.push(...a, ...b, ...c); col.push(ka, ka, ka, kb, kb, kb, kc, kc, kc); };
  for (let i = 0; i < N; i++) {
    const a = ring[i], b = ring[(i + 1) % N], k = i % 2 ? 0.55 : 0.85;
    tri(top, b, a, 1.6, k, k);          // upper facets: white-hot tip
    tri(bot, a, b, 1.2, k * 0.7, k * 0.7);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}

const WISP_VERT = `
attribute vec4 iVel;   // xyz world velocity, w = alpha
varying vec2 vP; varying float vLen; varying vec3 vCol; varying float vA;
void main() {
  vec3 center = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  float size = length(instanceMatrix[0].xyz);
  vec4 mv = viewMatrix * vec4(center, 1.0);
  vec2 sv = (viewMatrix * vec4(iVel.xyz, 0.0)).xy;
  float sl = length(sv);
  vec2 ax = sl > 0.05 ? sv / sl : vec2(0.0, 1.0), ay = vec2(ax.y, -ax.x);
  float stretch = 1.0 + min(sl * 0.09, 2.2);
  float along = position.y * stretch - (stretch - 1.0) * 0.5;   // head stays on the orb, tail trails behind
  mv.xy += (ax * along + ay * position.x) * size;
  vP = vec2(position.x, along); vLen = stretch; vCol = instanceColor; vA = iVel.w;
  gl_Position = projectionMatrix * mv;
}`;
const WISP_FRAG = `
varying vec2 vP; varying float vLen; varying vec3 vCol; varying float vA;
void main() {
  float r2 = dot(vP, vP);
  float r = sqrt(r2), head = max(0.0, 1.0 - r * 2.0); head = head * head * head * 0.6 + exp(-r2 * 90.0) * 0.5;
  float t = clamp(-vP.y / max(vLen - 0.5, 0.01), 0.0, 1.0);
  float tw = max(0.0, 1.0 - abs(vP.x) / (0.16 * (1.0 - t) + 0.015));
  float tail = vP.y < 0.0 ? tw * tw * (1.0 - t) * (1.0 - t) * 0.55 * smoothstep(1.05, 1.5, vLen) : 0.0;
  float core = exp(-r2 * 220.0);
  vec3 col = vCol * (head + tail) + vec3(0.85, 1.0, 0.97) * core * 0.9;
  gl_FragColor = vec4(col * vA, 1.0);
  #include <colorspace_fragment>
}`;

export function makeOrbs(scene) {
  const list = Array.from({ length: MAX }, () => ({ active: false }));
  const shard = new THREE.InstancedMesh(shardGeometry(), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), MAX);
  shard.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3);
  shard.frustumCulled = false; scene.add(shard);
  const quad = new THREE.PlaneGeometry(1, 1);
  const iVel = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); iVel.setUsage(THREE.DynamicDrawUsage);
  quad.setAttribute('iVel', iVel);
  const wisp = new THREE.InstancedMesh(quad, new THREE.ShaderMaterial({ vertexShader: WISP_VERT, fragmentShader: WISP_FRAG,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), MAX);
  wisp.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3);
  wisp.frustumCulled = false; wisp.renderOrder = 2; scene.add(wisp);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color();
  const dir = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  let t = 0;
  return {
    list,
    drop(x, y, z, value) {
      let o = list.find((k) => !k.active);
      if (!o) { // merge into the nearest orb
        let best = null, bd = 1e9; for (const k of list) { const d = (k.x - x) ** 2 + (k.z - z) ** 2; if (d < bd) { bd = d; best = k; } }
        best.value += value; return;
      }
      Object.assign(o, { active: true, x, y: y + 0.6, z, vx: (Math.random() - 0.5) * 3, vy: 3 + Math.random() * 2, vz: (Math.random() - 0.5) * 3, value, pulled: false, age: 0, seed: Math.random() * 6, rx: 0, ry: 0, rz: 0 });
    },
    reset() { for (const o of list) o.active = false; },
    // returns xp collected this tick
    update(dt, player, magnetPct = 0) {
      t += dt; let got = 0; const R = BASE_MAGNET * (1 + magnetPct);
      for (const o of list) {
        if (!o.active) continue;
        o.age += dt;
        const dx = player.x - o.x, dy = player.y + 0.45 - o.y, dz = player.z - o.z, d = Math.hypot(dx, dy, dz);   // waist height: never flies into the camera
        if ((d < R && o.age > 0.35) || o.age > HOME_AFTER) o.pulled = true;
        if (o.pulled) {
          const sp = (d < R ? 9 : 14) + o.age * 6; o.x += dx / d * sp * dt; o.y += dy / d * sp * dt; o.z += dz / d * sp * dt;
          o.rx = dx / d * sp; o.ry = dy / d * sp; o.rz = dz / d * sp;
          if (d < PICK) { got += o.value; o.active = false; }
        } else {
          o.vy -= 14 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; o.vx *= 0.96; o.vz *= 0.96;
          if (o.y < 0.45) { o.y = 0.45; o.vy = 0; }
          o.rx = o.vx; o.ry = o.vy; o.rz = o.vz;
        }
      }
      let i = 0;
      for (const o of list) {
        if (!o.active) continue;
        const tier = tierOf(o.value), pop = Math.min(1, o.age / 0.15), pulse = 1 + 0.12 * Math.sin(t * 7 + o.seed * 3);
        const y = o.y + (o.pulled ? 0 : Math.sin(t * 3 + o.seed) * 0.08);
        // shard: idle spin + tilt; in flight it points along its velocity
        const sp = Math.hypot(o.rx, o.ry, o.rz);
        q.setFromEuler(e.set(0.25 * Math.sin(t * 1.7 + o.seed), t * 2.4 + o.seed, 0.3));
        if (o.pulled && sp > 1) { q2.setFromUnitVectors(UP, dir.set(o.rx / sp, o.ry / sp, o.rz / sp)); q.slerp(q2, Math.min(1, o.age * 2)); }
        const ss = tier.shard * pop * pulse;
        m4.compose(v.set(o.x, y, o.z), q, s.set(ss, ss, ss));
        c.set(tier.color);
        shard.setMatrixAt(i, m4); shard.setColorAt(i, c);
        const gs = tier.glow * pop * pulse;
        m4.compose(v, q.identity(), s.set(gs, gs, gs));
        wisp.setMatrixAt(i, m4); wisp.setColorAt(i, c);
        iVel.setXYZW(i, o.rx, o.ry, o.rz, 0.85);
        i++;
      }
      shard.count = wisp.count = i;
      shard.instanceMatrix.needsUpdate = wisp.instanceMatrix.needsUpdate = true;
      shard.instanceColor.needsUpdate = wisp.instanceColor.needsUpdate = true; iVel.needsUpdate = true;
      return got;
    },
  };
}
