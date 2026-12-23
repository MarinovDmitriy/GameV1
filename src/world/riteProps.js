// What a rite puts into the world: bonfires, side altars with candles, bone mounds, ropes. Built when a rite begins, gone when it ends.
// One merged mesh for the solid part, one draw for all flames, one for the light on the floor.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { flames, smoke } from './loc/flames.js';
import { drawn } from './rites.js';

const rnd = (n) => { const v = Math.sin(n * 91.7 + 13.1) * 43758.5; return v - Math.floor(v); };
const C = new THREE.Color(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), W = new THREE.Vector3();
function bit(out, g, color, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  const o = g.index ? g.toNonIndexed() : g.clone(); o.applyMatrix4(M.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), W.set(sx, sy, sz)));
  const n = o.attributes.position.count, c = new Float32Array(n * 3); C.set(color); for (let i = 0; i < n; i++) { const k = 0.82 + 0.3 * rnd(i + x * 7 + z * 3); c[i * 3] = C.r * k; c[i * 3 + 1] = C.g * k; c[i * 3 + 2] = C.b * k; }
  o.setAttribute('color', new THREE.BufferAttribute(c, 3)); o.deleteAttribute('uv'); o.computeVertexNormals(); out.push(o);
}
const G = {
  box: new THREE.BoxGeometry(1, 1, 1), log: new THREE.CylinderGeometry(0.13, 0.17, 1, 7), rock: new THREE.IcosahedronGeometry(1, 0), wax: new THREE.CylinderGeometry(0.05, 0.065, 1, 7),
  skull: new THREE.IcosahedronGeometry(0.2, 1), bone: new THREE.CylinderGeometry(0.05, 0.07, 1, 5), dome: new THREE.SphereGeometry(1, 18, 5, 0, Math.PI * 2, 0, Math.PI / 2),
};
const BUILD = {
  cloister(z, out, fire, smk, lit) {
    for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283, s = 0.24 + 0.12 * rnd(i); bit(out, G.rock, 0x4a4c56, z.x + Math.sin(a) * 1.25, z.y + 0.1, z.z + Math.cos(a) * 1.25, a, i, 0, s * 1.2, s, s); }
    for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; bit(out, G.log, 0x2a1810, z.x + Math.sin(a) * 0.42, z.y + 0.55, z.z + Math.cos(a) * 0.42, Math.cos(a) * -0.62, 0, Math.sin(a) * 0.62, 1, 1.5, 1); }
    fire.push([z.x, z.y + 0.1, z.z, 2.1, 2.9], [z.x + 0.3, z.y + 0.1, z.z - 0.2, 1.5, 2.1], [z.x - 0.35, z.y + 0.1, z.z + 0.2, 1.4, 1.8]); smk.push([z.x, z.y + 1.6, z.z, 2.4, 5]); lit.push([z.x, z.y + 0.06, z.z, 5.2]);
  },
  monastery(z, out, fire, smk, lit) {
    bit(out, G.box, 0x3c3840, z.x, z.y + 0.12, z.z, 0, 0, 0, 2.1, 0.24, 1.3); bit(out, G.box, 0x4a4650, z.x, z.y + 0.6, z.z, 0, 0, 0, 1.6, 0.8, 0.8); bit(out, G.box, 0x5a5560, z.x, z.y + 1.05, z.z, 0, 0, 0, 1.9, 0.12, 1.05);
    bit(out, G.box, 0x5a0812, z.x, z.y + 1.12, z.z, 0, 0, 0, 0.7, 0.03, 1.1); for (const k of [-1, 1]) bit(out, G.box, 0x4a0610, z.x, z.y + 0.82, z.z + k * 0.54, 0, 0, 0, 0.7, 0.62, 0.03);
    bit(out, G.box, 0xb08a40, z.x, z.y + 1.62, z.z, 0, 0, 0, 0.07, 1, 0.07); bit(out, G.box, 0xb08a40, z.x, z.y + 1.8, z.z, 0, 0, 0, 0.5, 0.07, 0.07);
    for (let i = 0; i < 6; i++) { const x = z.x + (i < 3 ? -0.82 + i * 0.22 : 0.38 + (i - 3) * 0.22), h = 0.22 + 0.3 * rnd(i + 2); bit(out, G.wax, 0xd8c8a4, x, z.y + 1.11 + h / 2, z.z + (rnd(i) - 0.5) * 0.5, 0, 0, 0, 1, h, 1); fire.push([x, z.y + 1.09 + h, z.z + (rnd(i) - 0.5) * 0.5, 0.2, 0.46]); }
    lit.push([z.x, z.y + 0.06, z.z, 3]);
  },
  ossuary(z, out, fire, smk, lit) {
    bit(out, G.dome, 0x6a6048, z.x, z.y - 0.05, z.z, 0, rnd(z.x) * 6, 0, z.r, 0.36, z.r);
    for (let i = 0; i < 42; i++) { const a = i * 2.4, d = z.r * (0.35 + 0.62 * rnd(i + z.x)), y = z.y + 0.34 * Math.sqrt(Math.max(0, 1 - (d / z.r) ** 2)); if (i % 3 === 0) bit(out, G.skull, 0xc8b890, z.x + Math.sin(a) * d, y + 0.08, z.z + Math.cos(a) * d, i, i * 2, 0, 1, 1.1, 1.2); else bit(out, G.bone, 0xb8a880, z.x + Math.sin(a) * d, y + 0.04, z.z + Math.cos(a) * d, 1.4, a * 3, i, 1, 0.5 + rnd(i) * 0.5, 1); }
    for (const k of [-1, 1]) { const x = z.x + k * z.r * 0.72; bit(out, G.bone, 0xa89870, x, z.y + 1.1, z.z, 0, 0, k * 0.08, 1.7, 2.1, 1.7); bit(out, G.skull, 0xd8c8a0, x, z.y + 2.2, z.z, 0, 0, 0, 1.3, 1.4, 1.4); fire.push([x, z.y + 2.25, z.z, 0.7, 1.2]); }
    lit.push([z.x, z.y + 0.42, z.z, z.r * 1.05]);
  },
  coven(z, out, fire, smk, lit) {   // an inverted star scratched in chalk and gold, six black candles that light as it draws itself
    const r = z.r, pt = (k) => [Math.sin(k * 0.8 * Math.PI) * r * 0.9, Math.cos(k * 0.8 * Math.PI) * r * 0.9];
    for (let k = 0; k < 5; k++) { const [ax, az] = pt(k), [bx, bz] = pt(k + 1); bit(out, G.box, 0x8a6cb0, z.x + (ax + bx) / 2, z.y + 0.02, z.z + (az + bz) / 2, 0, Math.atan2(bx - ax, bz - az), 0, 0.07, 0.02, Math.hypot(bx - ax, bz - az)); }
    for (let k = 0; k < 28; k++) { const a = k / 28 * 6.283; bit(out, G.box, 0xa88850, z.x + Math.sin(a) * r * 0.94, z.y + 0.02, z.z + Math.cos(a) * r * 0.94, 0, a, 0, r * 0.215, 0.02, 0.06); }
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + 0.3, x = z.x + Math.sin(a) * r * 1.06, w = z.z + Math.cos(a) * r * 1.06, h = 0.3 + 0.35 * rnd(i + z.x); bit(out, G.wax, 0x1a141e, x, z.y + h / 2, w, 0, 0, 0, 1.7, h, 1.7); bit(out, G.skull, 0xb8a890, x + Math.sin(a) * 0.3, z.y + 0.16, w + Math.cos(a) * 0.3, 0, a, 0, 0.9, 0.95, 1.1); fire.push([x, z.y + h - 0.03, w, 0.42, 0.95]); }
    lit.push([z.x, z.y + 0.06, z.z, r * 1.35]);
  },
};
const TINT = { ossuary: { a: 0xc8ffe0, b: 0x20e090, c: 0x064a30 }, coven: { a: 0xf6dcff, b: 0xa638ff, c: 0x35108a } }, POOL = { coven: 0x9a40ff, cloister: 0xff8a30, monastery: 0xffb050, ossuary: 0x30d890 };

export function makeRiteProps(scene) {
  let cur = null, g = null, ropes = null, flameO = null, base = null, litO = null, t = 0, up = 0, warmN = 0;
  const solid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, flatShading: true });
  const ropeM = new THREE.MeshStandardMaterial({ color: 0x8a6a42, roughness: 1, emissive: 0x2a1606 });
  let ropeG = null;
  const pool = (list, color) => {
    const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 });
    m.onBeforeCompile = (s) => { s.vertexShader = 'varying vec2 vP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position.xy;'); s.fragmentShader = 'varying vec2 vP;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n{ float d = clamp( 1.0 - length( vP ), 0.0, 1.0 ); diffuseColor.a *= d * d; }'); };
    const o = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 28), m, list.length); list.forEach(([x, y, z, r], i) => o.setMatrixAt(i, M.compose(V.set(x, y, z), Q.setFromEuler(E.set(-Math.PI / 2, 0, 0)), W.set(r, r, 1)))); o.frustumCulled = false; return o;
  };
  function clear() { if (!g) return; scene.remove(g); g.traverse((o) => { if (o.geometry && o.geometry !== ropeG) o.geometry.dispose();  o.isInstancedMesh && o.dispose(); });   // materials are left alone: a disposed one takes its compiled shader along
    g = ropes = flameO = litO = null; }
  function build(R) {
    g = new THREE.Group(); scene.add(g); up = 0;
    if (R.id === 'hangedwood') {
      ropeG ??= (() => { const a = new THREE.CylinderGeometry(0.045, 0.045, 9, 5); a.translate(0, -4.5, 0); const k = new THREE.CylinderGeometry(0.1, 0.09, 0.42, 6); k.translate(0, -9.1, 0); const l = new THREE.TorusGeometry(0.34, 0.05, 5, 16); l.scale(0.8, 1.15, 1); l.translate(0, -9.68, 0); return mergeGeometries([a, k, l]); })();
      ropes = new THREE.InstancedMesh(ropeG, ropeM, R.zones.length); ropes.frustumCulled = false; g.add(ropes); return;
    }
    const make = BUILD[R.id]; if (!make) return;
    const out = [], fire = [], smk = [], lit = []; for (const z of R.zones) make(z, out, fire, smk, lit);
    const o = new THREE.Mesh(mergeGeometries(out), solid); o.castShadow = o.receiveShadow = false; o.frustumCulled = false; g.add(o); out.forEach((q) => q.dispose());
    const kit = { mesh: (gg, m) => { const q = new THREE.Mesh(gg, m); g.add(q); return q; } };
    flameO = flames(kit, fire, { fog: 0.006, ...TINT[R.id] }); base = Float32Array.from(flameO.geometry.attributes.iSize.array); if (smk.length) smoke(kit, smk, { a: 0x3a2a26, b: 0x18181e, opacity: 0.35 });
    litO = pool(lit, POOL[R.id]); g.add(litO);
  }
  return {
    update(dt, R) {
      if (!R && warmN > 0) { warmN--; return; }
      if (R !== cur && (R?.id !== cur?.id || !R || R.zones !== cur?.zones)) { clear(); cur = R; if (R) build(R); }
      if (!R || !g) return;
      t += dt; up = Math.min(1, up + dt * 1.4);
      if (ropes) { R.zones.forEach((z, i) => { const c = Math.min(1, (z.cd ?? 0) / 0.6); ropes.setMatrixAt(i, M.compose(V.set(z.x, z.y + 11.9 + c * 2.6 + (1 - up) * 6, z.z), Q.setFromEuler(E.set(Math.sin(t * 1.1 + i * 2) * 0.05 * (1 + c * 2), i * 1.3, Math.cos(t * 0.9 + i) * 0.05 * (1 + c * 2))), W.set(1, 1, 1))); }); ropes.instanceMatrix.needsUpdate = true; return; }
      if ((R.id === 'monastery' || R.id === 'coven') && flameO) {   // six candles per altar, lit one after another as you pray (or as the circle draws itself)
        const lit = (z) => (R.id === 'coven' ? drawn(R, z) : z.k);
        const a = flameO.geometry.attributes.iSize; let ch = false;
        for (let i = 0; i < a.count; i++) { const k = Math.max(0, Math.min(1, lit(R.zones[Math.floor(i / 6)]) * 6 - (i % 6))), w = base[i * 2] * k; if (Math.abs(a.array[i * 2] - w) > 0.002) { a.array[i * 2] = w; a.array[i * 2 + 1] = base[i * 2 + 1] * k; ch = true; } }
        if (ch) a.needsUpdate = true;
      }
      if (litO) litO.material.opacity = up * (R.id === 'monastery' ? 0.12 + 0.4 * R.zones.reduce((s, z) => s + z.k, 0) / R.zones.length : R.id === 'coven' ? 0.1 + 0.5 * Math.max(...R.zones.map((z) => drawn(R, z))) : 0.5) * (0.9 + 0.1 * Math.sin(t * 11) * Math.sin(t * 7.3));
      g.position.y = (1 - up) * -1.4;   // rises out of the floor
    },
    /** Build a stand-in out of sight so its shaders compile behind the loading screen; the next update clears it. */
    warm(id) { clear(); cur = { id, zones: [{ x: 0, y: -60, z: 0, r: 4, k: 0 }] }; build(cur); warmN = 4; },
    get on() { return !!g; },
  };
}
