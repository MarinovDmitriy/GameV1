// "Reliquary 777" — ornate low-poly reliquary chest with a tall golden light beam.
// Faceted primitives merged per material (flatShading), emissive accents unlit (toneMapped:false).
// Materials (5, shared by every chest): wood, iron, gold, glow (vertex-coloured, unlit), beam (additive shader).
// Geometries are built once and shared too; per-chest animation is transforms only.
// Model space: origin at floor centre, front faces +Z, metres. Footprint 1.4 × 0.9, height ~1.0.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const MAX_ALIVE = 6;
const SPAWN_T = 0.4, OPEN_T = 0.5, GONE_T = 1.5;
const BODY_H = 0.56, LID_Z0 = -0.4, LID_R = 0.36, LID_LEN = 1.28;

// ---------------------------------------------------------------- geometry builder
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();
function part(list, geo, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1], color = null) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (g !== geo) geo.dispose();
  g.deleteAttribute('uv');
  _e.set(r[0], r[1], r[2]); _q.setFromEuler(_e);
  g.applyMatrix4(_m.compose(_v.fromArray(p), _q, _s.fromArray(typeof s === 'number' ? [s, s, s] : s)));
  if (color != null) {
    _c.setHex(color);
    const n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = _c.r; a[i * 3 + 1] = _c.g; a[i * 3 + 2] = _c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  }
  list.push(g);
}
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const merge = (list) => { const g = mergeGeometries(list); list.forEach((x) => x.dispose()); g.computeBoundingSphere(); return g; };

let GEO = null, MAT = null;
function buildShared() {
  if (GEO) return;
  const W = 1.3, D = 0.8;
  // ---- body (static part)
  const wood = [], iron = [], gold = [], glow = [];
  part(wood, box(W, BODY_H - 0.1, D), [0, 0.1 + (BODY_H - 0.1) / 2, 0]);
  part(iron, box(1.4, 0.1, 0.9), [0, 0.05, 0]);                               // plinth
  part(iron, box(1.36, 0.05, 0.86), [0, BODY_H - 0.025, 0]);                  // rim band
  for (const x of [-0.36, 0.36]) {                                            // vertical straps (wrap front/back/bottom)
    part(iron, box(0.11, BODY_H - 0.1, D + 0.04), [x, 0.1 + (BODY_H - 0.1) / 2, 0]);
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {                       // gold corner caps + feet
    part(gold, box(0.14, BODY_H - 0.06, 0.14), [sx * (W / 2 - 0.04), 0.06 + (BODY_H - 0.06) / 2, sz * (D / 2 - 0.04)]);
    part(gold, new THREE.CylinderGeometry(0.05, 0.08, 0.1, 4), [sx * 0.62, 0.05, sz * 0.38], [0, Math.PI / 4, 0]);
  }
  for (const sx of [-1, 1]) {                                                 // side ring handles
    part(iron, new THREE.TorusGeometry(0.1, 0.022, 4, 8), [sx * 0.68, 0.34, 0], [0, Math.PI / 2, 0]);
    part(gold, box(0.03, 0.12, 0.22), [sx * 0.665, 0.42, 0]);
  }
  // front: gold lock escutcheon + skull-ish boss
  part(gold, new THREE.CylinderGeometry(0.11, 0.11, 0.04, 6), [0, 0.36, D / 2 + 0.02], [Math.PI / 2, 0, 0]);
  part(iron, box(0.035, 0.09, 0.03), [0, 0.35, D / 2 + 0.045]);
  part(gold, new THREE.ConeGeometry(0.07, 0.12, 4), [0, BODY_H - 0.06, D / 2 + 0.03], [Math.PI, Math.PI / 4, 0]); // hasp
  // inner floor of the chest (visible when open) + seam glow strip (lid crack)
  part(glow, box(W - 0.1, 0.02, D - 0.1), [0, BODY_H - 0.04, 0], [0, 0, 0], [1, 1, 1], 0xffb24a);
  part(glow, box(W + 0.03, 0.03, D + 0.03), [0, BODY_H + 0.012, 0], [0, 0, 0], [1, 1, 1], 0xffc05a);
  // ---- lid (pivots at the back hinge: local origin = hinge line at (0, BODY_H, LID_Z0))
  const lw = [], li = [], lg = [], ll = [];
  const zc = -LID_Z0;                                                          // lid centre z relative to hinge
  const vault = (r, len) => { const g = new THREE.CylinderGeometry(r, r, len, 6, 1, false, 0, Math.PI); return g; };
  // half-cylinder vault along X, flattened in Y
  part(lw, vault(LID_R + 0.04, LID_LEN), [0, 0.03, zc], [0, 0, Math.PI / 2], [0.62, 1, 1.12]);
  part(li, box(1.36, 0.06, 0.88), [0, 0.03, zc]);                              // lid rim
  for (const x of [-0.36, 0.36]) part(li, vault(LID_R + 0.06, 0.11), [x, 0.03, zc], [0, 0, Math.PI / 2], [0.62, 1, 1.12]);
  part(lg, vault(LID_R + 0.07, 0.05), [-0.665, 0.03, zc], [0, 0, Math.PI / 2], [0.62, 1, 1.12]);   // gold end ribs
  part(lg, vault(LID_R + 0.07, 0.05), [0.665, 0.03, zc], [0, 0, Math.PI / 2], [0.62, 1, 1.12]);
  // ridge finial: small gold cross on top
  const top = 0.03 + (LID_R + 0.04) * 0.62;
  part(lg, box(0.04, 0.2, 0.04), [0, top + 0.09, zc]);
  part(lg, box(0.13, 0.04, 0.04), [0, top + 0.12, zc]);
  part(lg, new THREE.OctahedronGeometry(0.05, 0), [0, top + 0.02, zc]);
  // three recessed rune windows on the front slope (slot-machine reels)
  const phi = 0.9, ea = (LID_R + 0.04) * 1.12, eb = (LID_R + 0.04) * 0.62;   // point on the vault ellipse
  const P = [0, 0.03 + eb * Math.sin(phi), zc + ea * Math.cos(phi)];
  const tilt = Math.atan2(Math.sin(phi) / eb, Math.cos(phi) / ea);            // normal elevation
  const N = [0, Math.sin(tilt), Math.cos(tilt)], at = (o) => [P[0], P[1] + N[1] * o, P[2] + N[2] * o];
  const R = [-tilt, 0, 0];
  for (let i = -1; i <= 1; i++) {
    const x = i * 0.25, q = (o) => { const a = at(o); a[0] = x; return a; };
    part(lg, box(0.21, 0.17, 0.04), q(-0.005), R);                                       // gold frame
    part(li, box(0.17, 0.13, 0.02), q(0.008), R);                                        // dark recess
    part(ll, box(0.13, 0.095, 0.006), q(0.02), R, [1, 1, 1], i === 0 ? 0xff6a2a : 0xffb030); // glowing reel
  }
  { const a = at(0.01); a[1] -= Math.cos(tilt) * 0.105; a[2] += Math.sin(tilt) * 0.105;
    part(lg, box(0.8, 0.025, 0.035), a, R); }                                            // gold sill under the reels
  // ---- beam + burst (vertex colour = intensity; shader adds view-dependent falloff)
  const beam = new THREE.CylinderGeometry(0.5, 0.36, 26, 12, 10, true);
  beam.translate(0, 13, 0);
  { const p = beam.attributes.position, n = p.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) p.setY(i, 26 * Math.pow(p.getY(i) / 26, 1.7));       // denser rings near the chest
    for (let i = 0; i < n; i++) { const y = p.getY(i), t = y / 26, k = Math.pow(1 - t, 1.5) * Math.min(1, Math.max(0, (y - 0.9) / 2.6)) ** 1.5; a[i * 3] = k; a[i * 3 + 1] = k; a[i * 3 + 2] = k; }
    beam.setAttribute('color', new THREE.BufferAttribute(a, 3)); beam.deleteAttribute('uv'); }
  const flare = new THREE.IcosahedronGeometry(1, 1);
  { const n = flare.attributes.position.count; flare.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(0.75), 3)); flare.deleteAttribute('uv'); }
  GEO = { wood: merge(wood), iron: merge(iron), gold: merge(gold), glow: merge(glow),
    lidWood: merge(lw), lidIron: merge(li), lidGold: merge(lg), lidGlow: merge(ll), beam, flare };

  MAT = {
    wood: new THREE.MeshStandardMaterial({ color: 0x2c1f22, roughness: 0.88, metalness: 0.0, flatShading: true, emissive: 0x0a0507, side: THREE.DoubleSide }),
    iron: new THREE.MeshStandardMaterial({ color: 0x3a3c4a, roughness: 0.45, metalness: 0.7, flatShading: true, emissive: 0x06070c }),
    gold: new THREE.MeshStandardMaterial({ color: 0xd8a84a, roughness: 0.35, metalness: 0.85, flatShading: true, emissive: 0x3a2808 }),
    glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
    beam: new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(0xffc861) } },
      vertexShader: `varying vec3 vC; varying float vF; varying float vY;
        void main(){ vC = color; vec4 mv = modelViewMatrix * vec4(position,1.0);
          vec3 n = normalize(normalMatrix * normal); vF = abs(dot(n, normalize(-mv.xyz))); vY = position.y;
          gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform float uTime; uniform vec3 uColor; varying vec3 vC; varying float vF; varying float vY;
        void main(){ float f = pow(vF, 2.2); float sh = 0.8 + 0.2 * sin(vY * 1.3 - uTime * 2.4);
          vec3 c = uColor * vC.r * f * sh * 0.75 + vec3(1.0,0.9,0.7) * pow(vF, 8.0) * vC.r * 0.35; gl_FragColor = vec4(c, 1.0); }`,
      vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
    }),
  };
}

export const RELIQUARY_TRIS = () => {
  buildShared();
  const t = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
  return Object.values(GEO).reduce((a, g) => a + t(g), 0);
};

const ease = (t) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);

export function makeReliquaries(scene) {
  buildShared();
  const list = [];
  let time = 0;

  function makeChest(x, y, z, yaw) {
    const root = new THREE.Group(); root.position.set(x, y, z); root.rotation.y = yaw;
    const body = new THREE.Group();
    body.add(new THREE.Mesh(GEO.wood, MAT.wood), new THREE.Mesh(GEO.iron, MAT.iron), new THREE.Mesh(GEO.gold, MAT.gold), new THREE.Mesh(GEO.glow, MAT.glow));
    const lid = new THREE.Group(); lid.position.set(0, BODY_H + 0.026, LID_Z0);
    lid.add(new THREE.Mesh(GEO.lidWood, MAT.wood), new THREE.Mesh(GEO.lidIron, MAT.iron), new THREE.Mesh(GEO.lidGold, MAT.gold), new THREE.Mesh(GEO.lidGlow, MAT.glow));
    body.add(lid);
    const beam = new THREE.Mesh(GEO.beam, MAT.beam); beam.renderOrder = 2; beam.frustumCulled = false;
    const flare = new THREE.Mesh(GEO.flare, MAT.beam); flare.position.y = 0.7; flare.renderOrder = 3; flare.visible = false;
    root.add(body, beam, flare);
    scene.add(root);
    return { x, y, z, yaw, state: 'idle', t: 0, root, body, lid, beam, flare };
  }
  function remove(c) {
    scene.remove(c.root); c.state = 'gone';
    const i = list.indexOf(c); if (i >= 0) list.splice(i, 1);
  }

  return {
    list,
    spawn(x, y, z, yaw = 0) {
      while (list.length >= MAX_ALIVE) remove(list[0]);
      const c = makeChest(x, y, z, yaw); c.spawnT = 0; list.push(c);
      c.body.position.y = -1.1; c.beam.scale.set(0.01, 0.01, 0.01);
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
    open(c) { if (c && c.state === 'idle') { c.state = 'opening'; c.t = 0; c.flare.visible = true; } },
    reset() { while (list.length) remove(list[list.length - 1]); },
    update(dt) {
      time += dt;
      MAT.beam.uniforms.uTime.value = time;
      const pulse = 0.82 + 0.28 * Math.sin(time * 2.6) + 0.08 * Math.sin(time * 7.3);
      MAT.glow.color.setScalar(pulse * 1.25);
      for (let i = list.length - 1; i >= 0; i--) {
        const c = list[i];
        if (c.state === 'idle') {
          if (c.spawnT < SPAWN_T + 0.35) {
            c.spawnT += dt;
            const k = ease(c.spawnT / SPAWN_T), u = Math.min(1, c.spawnT / (SPAWN_T + 0.35)), f = 1 - u;
            c.body.position.y = -1.1 * (1 - k);
            const w = k * (1 + 2.2 * f);                          // glow flash: beam over-wide, then settles
            c.beam.scale.set(w, k, w);
            c.flare.visible = f > 0;
            c.flare.scale.setScalar(Math.max(0.001, (0.25 + 1.1 * Math.sin(u * Math.PI)) * f));
          } else if (c.flare.visible) { c.flare.visible = false; c.beam.scale.set(1, 1, 1); c.body.position.y = 0; }
        }
        if (c.state === 'opening') {
          c.t += dt;
          const t = c.t;
          c.lid.rotation.x = -1.95 * ease(t / OPEN_T) + (t < OPEN_T + 0.25 && t > OPEN_T ? 0.08 * Math.sin((t - OPEN_T) * 40) * (OPEN_T + 0.25 - t) : 0);
          // burst: flare blooms out of the chest, beam flares wide then thins away
          const b = Math.min(1, t / 0.25), fade = Math.max(0, 1 - (t - 0.25) / 0.9);
          c.flare.visible = fade > 0;
          c.flare.scale.setScalar(Math.max(0.001, (0.3 + 0.75 * b) * fade));
          c.flare.position.y = BODY_H + 0.45 + t * 0.5 + c.body.position.y;
          const bw = t < 0.3 ? 1 + 1.1 * (t / 0.3) : 2.1 * Math.max(0, 1 - (t - 0.3) / 1.1);
          c.beam.scale.set(bw, 1 + 0.2 * b, bw);
          // sink & remove
          if (t > OPEN_T + 0.3) c.body.position.y = -1.9 * ease((t - OPEN_T - 0.3) / (GONE_T - 0.3));
          if (t >= OPEN_T + GONE_T) remove(c);
        }
      }
    },
  };
}
