// What a Condemned weapon leaves of the ones it kills: real pieces thrown out of the body, dark, never a flash. One small pool of instances a kind,
// made on the first kill with it. mark(kind, x, y, z, height, floor) from the kill of the local player; looks only.
import * as THREE from 'three';
import { chipGeometry } from './vmRift.js';
import { feather } from './vmCondemned.js';
import { attire } from './vmHeadsman.js';
import { crystal, kit, tube, V3 } from './vmGrowth.js';

const N = 48, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = V3(), P = V3(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
const plain = (g) => { const o = (g.index ? g.toNonIndexed() : g.clone()); for (const k of Object.keys(o.attributes)) if (k !== 'position' && k !== 'normal') o.deleteAttribute(k); if (!o.attributes.normal) o.computeVertexNormals(); return o; };
const bone = () => new THREE.LatheGeometry([[0, -0.5], [0.13, -0.47], [0.15, -0.4], [0.07, -0.3], [0.055, 0], [0.07, 0.3], [0.15, 0.4], [0.13, 0.47], [0, 0.5]].map(([x, y]) => new THREE.Vector2(x, y)), 8);
const nail = () => new THREE.LatheGeometry([[0, -0.5], [0.03, -0.3], [0.045, 0.4], [0.14, 0.42], [0.13, 0.48], [0, 0.5]].map(([x, y]) => new THREE.Vector2(x, y)), 6);
const petal = () => { const g = new THREE.PlaneGeometry(0.34, 1, 2, 6), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const k = a.getY(i) + 0.5; a.setX(i, a.getX(i) * Math.sin(Math.PI * Math.min(1, 0.1 + k * 0.88))); a.setZ(i, 0.35 * k * k - Math.abs(a.getX(i)) * 0.5); } g.computeVertexNormals(); return g; };
const noose = () => tube([V3(0, 5, 0), V3(0, 2, 0), V3(0, 0.62, 0), V3(0.2, 0.36, 0), V3(0.16, 0.06, 0), V3(-0.04, 0, 0), V3(-0.2, 0.2, 0), V3(-0.1, 0.5, 0), V3(0.02, 0.6, 0.02)], 0.028, 5);
/** A sliver of the moon: a sickle, thick at the back and sharp at both horns. */
const sickle = () => { const s = new THREE.Shape(); s.absarc(0, 0, 0.5, -1.35, 1.35, false); s.absarc(-0.19, 0, 0.545, 1.10, -1.10, true); const g = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.02, bevelSegments: 1, curveSegments: 9 }); return plain(g.translate(0, 0, -0.025)); };
/** A piece of the rope, cut at both ends. */
const cutrope = () => tube([V3(-0.5, 0, 0), V3(-0.22, 0.13, 0.05), V3(0.08, -0.04, -0.06), V3(0.34, 0.09, 0.04), V3(0.5, 0, 0)], 0.055, 5);
// n pieces a kill, size, how fast they leave, gravity, life, colours, glow; up: rises instead of falling
const KIND = {
  bone: { geo: bone, n: 7, s: 0.42, v: 4.5, g: -13, t: 1.5, c: [0x7a6a4e, 0x54452f, 0x3a0c0a], r: 0.6, blood: 0x1c5a3c },
  bell: { geo: () => kit?.jaw && plain(kit.jaw), n: 3, s: 0.5, v: 3.4, g: -11, t: 1.5, c: [0x5a4a34, 0x2c1c12], r: 0.5, wave: 0x7a3208 },
  ash: { geo: () => crystal(3).scale(0.4, 0.9, 0.12), n: 9, s: 0.22, v: 2.2, g: 1.6, t: 1.7, c: [0x0c0908, 0x1a0c08, 0x6a1a06], r: 0.9, smoke: 0x120a08, ember: 0xa03408 },
  ice: { geo: () => crystal(8).scale(0.16, 1, 0.1), n: 8, s: 0.5, v: 5, g: -9, t: 1.3, c: [0x10283c, 0x1c4460, 0x081420], r: 0.08, smoke: 0x0c1c2a },
  rope: { geo: noose, n: 1, s: 1, v: 0, g: 0, t: 1.1, c: [0x4a3c24], r: 0.95, up: 6, smoke: 0x0a0c06 },
  block: { geo: () => attire() && plain(attire().hood).scale(8, 8, 8), n: 1, s: 0.72, v: 0.9, g: -7.5, t: 2.6, c: [0x2a1a10, 0x1c120c, 0x33211a], r: 0.72, flat: true, smoke: 0x0b0908, blood: 0x4a0408, also: 'cutrope' },   // he is gone; the hood was never his, and it stays
  cutrope: { geo: cutrope, n: 5, s: 0.36, v: 3.6, g: -11, t: 1.6, c: [0x5a4630, 0x3a2a1a, 0x4a1a12], r: 0.95 },
  melt: { geo: () => new THREE.SphereGeometry(0.5, 7, 5).scale(0.7, 1.2, 0.7), n: 9, s: 0.2, v: 5, g: -15, t: 1.1, c: [0x7a2006, 0x3a0e04, 0x180a06], glow: 0.8, r: 0.4, smoke: 0x140806 },
  petal: { geo: petal, n: 14, s: 0.34, v: 3.2, g: -2.2, t: 2.2, c: [0x6a0410, 0x3a0208, 0x8a0a14], r: 0.5, flat: true, blood: 0x5a0408 },
  verdict: { geo: () => feather().clone().scale(0.13, 1, 0.13), n: 10, s: 0.6, v: 4.2, g: -3.4, t: 1.9, c: [0x0c0a0b, 0x5a1c34, 0x7a2a48], m: 0.35, r: 0.45, flat: true, smoke: 0x0c0508, ember: 0x8a2048 },
  hand: { geo: () => kit?.ghosthand && plain(kit.ghosthand), n: 6, s: 0.42, v: 4.2, g: -10, t: 1.7, c: [0x9a8e80, 0x6a5c54, 0x7a2a22], r: 0.5, blood: 0x5a0408 },
  moon: { geo: sickle, n: 9, s: 0.36, v: 2.6, g: 0.9, t: 1.9, c: [0x05070d, 0x0a0e1a, 0x5c6a86], m: 0.75, r: 0.16, flat: true, smoke: 0x0a1228 },   // they do not fall: they go up
  rift: { geo: chipGeometry, n: 14, s: 0.15, v: 3.9, g: -7, t: 1.9, c: [0x16131a, 0x2a252b, 0x3a0608], m: 0.1, r: 0.14, smoke: 0x080406, blood: 0x4a0408 },   // what broke was the place he stood in
  nail: { geo: nail, n: 8, s: 0.55, v: 5.5, g: -13, t: 1.4, c: [0x2c2624, 0x3a1410], m: 1, r: 0.4, blood: 0x5a0408 },
};
export function makeDeathMarks(scene, fx, detail = () => 1) {
  const pools = {}; let last = 0;
  function pool(k) {
    if (pools[k]) return pools[k]; const D = KIND[k], g = D.geo(); if (!g) return null; const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: D.r, metalness: D.m ?? 0, side: D.flat ? THREE.DoubleSide : THREE.FrontSide }); if (D.glow) { mat.emissive.setHex(D.c[0]); mat.emissiveIntensity = D.glow; }
    const im = new THREE.InstancedMesh(g, mat, N); im.frustumCulled = false; im.visible = false; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); for (let i = 0; i < N; i++) { im.setMatrixAt(i, ZERO); im.setColorAt(i, new THREE.Color(D.c[i % D.c.length])); } scene.add(im); return (pools[k] = { D, im, next: 0, L: Array.from({ length: N }, () => ({ t: 0 })) });
  }
  return {
    KIND,
    mark(kind, x, y, z, h = 1.7, floor = y, more = false) {
      const now = performance.now(), D = KIND[kind]; if (!D || !more && now - last < 45) return; if (D.also) this.mark(D.also, x, y, z, h, floor, true); last = now; const q = pool(kind); if (!q) return; const n = Math.max(1, Math.round(D.n * Math.min(1, detail()))), big = Math.min(2, Math.max(0.7, h / 1.7)); q.im.visible = true;
      for (let i = 0; i < n; i++) { const o = q.L[q.next]; q.next = (q.next + 1) % N; const a = i / n * 6.283 + Math.random(), v = D.v * (0.4 + Math.random() * 0.8); Object.assign(o, { t: D.t * (0.7 + 0.5 * Math.random()), x: x + Math.cos(a) * 0.2, y: D.up ? y + h * 0.72 : y + h * (0.35 + 0.5 * Math.random()), z: z + Math.sin(a) * 0.2, vx: Math.cos(a) * v, vy: v * (0.5 + 0.7 * Math.random()), vz: Math.sin(a) * v, rx: Math.random() * 6, ry: Math.random() * 6, wx: (Math.random() - 0.5) * 14, wy: (Math.random() - 0.5) * 12, s: D.s * big * (D.up ? 1 : 0.6 + 0.7 * Math.random()), floor }); }
      const mid = y + h * 0.55; if (D.smoke) for (let i = 0; i < 4; i++) fx.emit(x, mid, z, (Math.random() - 0.5) * 2, D.up ? 5 : 1.2, (Math.random() - 0.5) * 2, 0.7 + Math.random() * 0.6, D.smoke, 0.8, { grow: 1.2, drag: 2, a: 0.7 }); if (D.ember) fx.sparks(x, mid, z, D.ember, 6, 4); if (D.blood) fx.im.splash(x, mid, z, 0.9 * big, D.blood, 0.35, 0); if (D.wave) fx.im.wall(x, y, z, 0.3, 2.2 * big, 0.7, D.wave, 0.5, 0.6);
    },
    update(dt) {
      for (const k in pools) { const q = pools[k]; if (!q.im.visible) continue; const D = q.D; let any = false;
        for (let i = 0; i < N; i++) { const o = q.L[i]; if (o.t <= 0) continue; o.t -= dt; if (o.t <= 0) { q.im.setMatrixAt(i, ZERO); continue; } any = true;
          if (D.up) { const k1 = 1 - o.t / D.t; o.y += dt * D.up * Math.max(0, k1 - 0.35) * 3; E.set(0, o.ry, Math.sin(o.t * 9) * 0.08); } else { o.vy += D.g * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; o.rx += o.wx * dt; o.ry += o.wy * dt; if (o.y < o.floor + 0.06 && o.vy < 0) { o.y = o.floor + 0.06; o.vy *= -0.28; o.vx *= 0.5; o.vz *= 0.5; o.wx *= 0.4; o.wy *= 0.4; } E.set(o.rx, o.ry, 0); }
          const s = o.s * Math.min(1, o.t * 4); q.im.setMatrixAt(i, M.compose(P.set(o.x, o.y, o.z), Q.setFromEuler(E), S.set(s, s, s))); }
        q.im.instanceMatrix.needsUpdate = true; q.im.visible = any; }
    },
    reset() { for (const k in pools) { pools[k].im.visible = false; pools[k].L.forEach((o, i) => { o.t = 0; pools[k].im.setMatrixAt(i, ZERO); }); } },
  };
}
/** Crosshair marks of the Condemned, 34x34, drawn once; the colour comes from the page (currentColor). */
const mk = (d) => `<svg viewBox="-17 -17 34 34" width="34" height="34" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">${d}</svg>`, four = (d) => [0, 90, 180, 270].map((a) => `<g transform="rotate(${a + 45})">${d}</g>`).join('');
/** "After You": a noose laid of real strands with its knot, in two halves that a blade can part, and the blade: dark steel, only the edge has light on it. */
function noosed() {
  const R = 10.8, n = 26, arc = (a, b) => { let d = ''; for (let i = 0; i < n; i++) { const g = -90 + (i + 0.5) * 360 / n, q = (g + 360) % 360; if (!(a < b ? q >= a && q < b : q >= a || q < b)) continue; const p = (r, o) => { const w = (g + o) * Math.PI / 180, k = r * (1 + 0.012 * Math.sin(i * 2.4)); return `${(Math.cos(w) * k).toFixed(2)} ${(Math.sin(w) * k).toFixed(2)}`; }; d += `M${p(R - 1.15, -6.5)}Q${p(R - 0.5, 1.5)} ${p(R + 1.15, 6.5)}`; } return d; }, s = 'stroke-width="1.55"';
  return mk(`<g class="a"><path ${s} d="${arc(161, 341)}"/><path stroke-width="1.5" d="M-1.9-10.9L1.9-11.7M-1.9-12.7L1.9-13.5M-1.8-14.5L1.8-15.3M-.5-16.2L.6-19.6"/></g><g class="b"><path ${s} d="${arc(341, 161)}"/></g><g class="k"><path fill="#23262b" stroke="#0b0c0e" stroke-width=".6" d="M-13.5-6.8V1.8L13.5-7.4V-6.8z"/><path stroke="#c3ccd4" stroke-width="1" stroke-linecap="butt" d="M-13.5 1.8L13.5-7.4"/></g>`).replace('<svg ', '<svg style="overflow:visible" ');
}
/** "She Never Looks Away": six wings that beat once at every hit; at a death they fall shut over an eye that has seen it. Right side drawn, the left one is its mirror. */
function seraph() {
  const w = [34, 90, 146].map((a, i) => `<g transform="rotate(${a})"><path class="w w${i}" fill="currentColor" stroke="none" d="M-.5-6.2C-1.7-9-1.4-13 1.5-16.6 1.9-15 2-13.9 1.8-12.8L3-13.2C3-11.7 2.6-10.7 2-9.8L2.9-9.9C2.4-8.2 1.3-6.9-.5-6.2z"/></g>`).join('');
  return mk(`<g>${w}</g><g transform="scale(-1 1)">${w}</g><g class="e"><path stroke-width="1.3" d="M-5.4 0Q0-5 5.4 0Q0 5-5.4 0"/><ellipse class="i" rx=".9" ry="2.1" fill="currentColor" stroke="none"/></g>`);
}
export const HITMARKS = {
  block: noosed(),
  moon: mk('<path fill="currentColor" stroke="none" d="M4.2-13.4A14 14 0 1 0 4.2 13.4A12.2 12.2 0 0 1 4.2-13.4z"/><circle class="full" r="13.4" stroke-width="1.5" pathLength="100" stroke-dasharray="100"/>'),
  rift: mk('<g class="p" style="transform-origin:50% 50%"><path fill="currentColor" stroke="none" d="M-1-16.5L1.8-10.6 -1.6-8.2zM11.5-11.8L7.4-5.6 5.6-8.4zM16.2 2L9.6 3 9.4-.8zM9.4 13.2L4.6 8 7.8 6.2zM-3 16.4L-3.2 9.4 .4 9.6zM-13 10.4L-7.4 5.4 -6 8.4zM-16.4-3L-9.4-3.6 -9.8 .2zM-9.8-13.4L-5.2-8 -8.4-6.4z"/></g><path class="eye" style="transform-origin:0 0" stroke-width="1.4" d="M-6 0Q0-4.8 6 0Q0 4.8-6 0M-1 0a1 1 0 1 0 2 0a1 1 0 1 0-2 0"/>'),
  blades: mk(four('<path fill="currentColor" stroke="none" d="M0-4.6L-1.15-6.4V-11.4H1.15V-6.4zM-2.9-11.6H2.9V-12.7H-2.9zM-.6-12.7H.6V-15.6H-.6zM0-17l1 1.1-1 1.1-1-1.1z"/>')),
  hand: mk(four('<path d="M-2.4-6.5V-10.5L-3.4-13M-0.8-7V-14.6M0.9-7V-14.8M2.4-6.5V-13.2"/>')),
  bone: mk(four('<path d="M0-8V-14M-1.8-15.2a1.4 1.4 0 0 1 1.8 0a1.4 1.4 0 0 1 1.8 0"/>')), bell: mk(four('<path d="M-3-7.5Q-2-13 0-14Q2-13 3-7.5M0-7V-5.6"/>')), ash: mk(four('<path d="M0-7Q-3.4-10 0-15Q3-10.5 0-7"/>')), ice: mk(four('<path d="M0-6.5V-15M-2.6-12.5L0-10L2.6-12.5"/>')),
  petal: mk(four('<path d="M0-6.5Q-3.2-9 -1-13.5Q0-15.5 1.6-15Q3-10 0-6.5"/>')), verdict: seraph(),
  rope: mk(four('<path d="M0-15V-11.5M0-11.5a2.3 2.7 0 1 0 .1 0"/>')), melt: mk(four('<path d="M0-14.5C-1-11.5-2.4-10.4-2.4-8.6a2.4 2.4 0 0 0 4.8 0C2.4-10.4 1-11.5 0-14.5"/>')), nail: mk(four('<path d="M-2.4-14.6H2.4M0-14.6V-6"/>')),
};
