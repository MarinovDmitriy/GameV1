// The Mask's table: a small scene of its own behind the shop. She sits above, whatever you are looking at hangs before her, a chained coffin is the case.
// Drawn instead of the world while the table is open, so it costs less than the title screen. No reads of the screen, no shadows, no real lights moved.
import * as THREE from 'three';
import { makeReliquaries } from '../world/reliquary3d.js';
import { glbParts } from '../world/glbProps.js';
import { glbTemplate } from '../combat/vmGlb.js';
import { WEAPONS } from '../data/weapons.js';

const ease = (x) => 1 - (1 - Math.min(1, Math.max(0, x))) ** 3;
function floorTexture() {   // worn stone, a ring of cut signs, old blood in the middle
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'); g.fillStyle = '#1a1416'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${i % 2 ? '70,54,52' : '4,2,3'},${0.03 + (i % 7) * 0.012})`; const a = i * 2.399, r = Math.sqrt(i / 900) * 270; g.beginPath(); g.ellipse(256 + Math.cos(a) * r, 256 + Math.sin(a) * r, 6 + (i * 7) % 19, 3 + (i * 5) % 11, a, 0, 7); g.fill(); }
  const b = g.createRadialGradient(256, 256, 0, 256, 256, 150); b.addColorStop(0, 'rgba(70,2,8,.95)'); b.addColorStop(0.55, 'rgba(48,2,6,.7)'); b.addColorStop(1, 'rgba(20,0,2,0)'); g.fillStyle = b; g.fillRect(0, 0, S, S);
  g.strokeStyle = 'rgba(150,18,26,.75)'; for (const [r, w] of [[176, 3], [214, 2]]) { g.lineWidth = w; g.beginPath(); g.arc(256, 256, r, 0, 7); g.stroke(); }
  g.lineWidth = 2.5; for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; g.save(); g.translate(256 + Math.cos(a) * 195, 256 + Math.sin(a) * 195); g.rotate(a + 1.57); g.beginPath(); g.moveTo(0, -10); g.lineTo(0, 10); g.moveTo(-6, i % 3 ? 3 : -4); g.lineTo(6, i % 2 ? 3 : -4); if (i % 4 === 0) { g.moveTo(-6, 10); g.lineTo(6, 10); } g.stroke(); g.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function makeShowcase() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x030102); scene.fog = new THREE.Fog(0x030102, 4.5, 11);
  const camera = new THREE.PerspectiveCamera(38, 1, 0.05, 30); let built = false, chests = null, coffin = null, mask = null, embers = null, halo = null, t = 0;
  const rack = new THREE.Group(); scene.add(rack); const made = {}; let cur = null, curId = null, showT = 0, spin = 0.5, spinV = 0, want = null, rise = 0, tone = new THREE.Color(0x8a0a16), side = 0, lift = 0;
  function build() {
    built = true;
    scene.add(new THREE.HemisphereLight(0x6a5a70, 0x1a0406, 0.9));
    const key = new THREE.DirectionalLight(0xffd2a0, 1.9); key.position.set(-2.2, 3, 3); scene.add(key);
    const rim = new THREE.DirectionalLight(0xc01020, 2.4); rim.position.set(2.5, 1.4, -2.5); scene.add(rim);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(4.2, 48), new THREE.MeshStandardMaterial({ map: floorTexture(), roughness: 0.62, metalness: 0.1 })); floor.rotation.x = -Math.PI / 2; scene.add(floor);
    const n = 90, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) p.set([(Math.random() - 0.5) * 5, Math.random() * 3, (Math.random() - 0.7) * 3], i * 3);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); embers = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xd04a22, size: 0.018, transparent: true, opacity: 0.8, depthWrite: false })); embers.frustumCulled = false; scene.add(embers);
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), r = x.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,.5)'); r.addColorStop(0.4, 'rgba(255,255,255,.16)'); r.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = r; x.fillRect(0, 0, 64, 64);
    halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), color: tone, transparent: true, opacity: 0, depthWrite: false, fog: false })); halo.scale.set(3.4, 2.2, 1); halo.position.set(0, 0.95, -0.7); scene.add(halo);
    chests = makeReliquaries(scene);
  }
  function hang(id) {   // a gun lies along -z, a blade stands on +y: both are laid level, about a metre and a half long
    if (made[id]) return made[id]; const tpl = glbTemplate(id); if (!tpl) return null;
    const blade = WEAPONS[id].slot === 2, o = new THREE.Group(), one = tpl.scene.clone(true); if (blade) one.rotation.z = -Math.PI / 2 + 0.0; else one.rotation.y = Math.PI / 2;
    const w = new THREE.Group(); w.add(one); w.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(w), s = b.getSize(new THREE.Vector3()), k = Math.min(1.5 / Math.max(s.x, 0.01), 0.8 / Math.max(s.y, 0.01)), m = b.getCenter(new THREE.Vector3());
    one.position.sub(m); w.scale.setScalar(k); o.add(w);
    if (WEAPONS[id].dual) { w.position.set(0, 0.13, 0.1); const q = w.clone(true); q.position.set(0, -0.13, -0.1); q.rotation.y = Math.PI; o.add(q); w.scale.multiplyScalar(0.86); q.scale.multiplyScalar(0.86); }
    return (made[id] = o);
  }
  const api = {
    scene, camera,
    /** What hangs before her: a weapon id, or null for the coffin alone. from: it rises out of the coffin. */
    show(id, from = false) { want = id; if (id === curId && !from) return; if (cur) { rack.remove(cur); cur = null; } curId = null; showT = 0; rise = from ? 1 : 0; spin = 0.5; spinV = 0; },
    coffin(on = true) { if (!built) build(); if (on) { if (!coffin || coffin.state !== 'idle') coffin = chests.spawn(0, 0, 0.1, 0); } else { chests.reset(); coffin = null; } },
    burst() { if (coffin) chests.open(coffin); coffin = null; },
    tone(hex) { tone.set(hex).lerp(new THREE.Color(0x5a0a10), 0.45); if (halo) halo.material.color.copy(tone); },
    /** Where the free space between the panels is: -1 (left) .. 1 (right). */
    set side(v) { side = v; }, set lift(v) { lift = v; },   // lift: how far up a tall screen the centre moves, share of the height
    drag(dx) { spinV = Math.max(-14, Math.min(14, dx * 0.6)); },
    update(dt, aspect) {
      if (!built) build(); t += dt; showT += dt;
      if (!mask) { const P = glbParts('merchant'); if (P) { mask = new THREE.Group(); for (const { g, m } of P) { const q = m.clone(); q.emissive = new THREE.Color(0xffffff); q.emissiveMap = q.map; q.emissiveIntensity = 0.16; q.side = THREE.DoubleSide; mask.add(new THREE.Mesh(g, q)); }
        const b = new THREE.Box3().setFromObject(mask), s = b.getSize(new THREE.Vector3()), m = b.getCenter(new THREE.Vector3()); for (const o of mask.children) o.position.sub(m); const w = new THREE.Group(); w.add(mask); mask.scale.setScalar(1.7 / s.y); scene.add(w); mask = w; } }
      if (mask) { mask.position.set(Math.sin(t * 0.37) * 0.05, 2.3 + Math.sin(t * 0.8) * 0.035, -2.2); mask.rotation.set(0.2 + Math.sin(t * 0.5) * 0.02, Math.sin(t * 0.31) * 0.1, Math.sin(t * 0.43) * 0.03); }
      if (want && curId !== want) { const o = hang(want); if (o) { cur = o; curId = want; rack.add(o); showT = 0; } }
      if (cur) { spin += (0.35 + spinV) * dt; spinV *= Math.exp(-3 * dt); const k = ease(showT / (rise ? 1.1 : 0.45)); cur.rotation.set(0, spin, 0.05 * Math.sin(t * 0.9)); cur.position.set(0, rise ? 0.3 + 0.75 * k : 0.98 + 0.02 * Math.sin(t * 1.1), 0.45); cur.scale.setScalar(0.4 + 0.6 * k); }
      halo.material.opacity = cur ? 0.2 * ease(showT / 0.6) + (rise ? 0.3 * Math.max(0, 1 - showT / 1.4) : 0) : 0;
      const p = embers.geometry.attributes.position; for (let i = 0; i < p.count; i++) { let y = p.getY(i) + dt * (0.1 + (i % 7) * 0.03); if (y > 3) y = 0; p.setY(i, y); p.setX(i, p.getX(i) + Math.sin(t * 0.7 + i) * 0.0009); } p.needsUpdate = true;
      chests.update(dt);
      const tall = aspect < 1, D = tall ? 5.6 : 4.6; camera.aspect = aspect; camera.position.set(Math.sin(t * 0.21) * 0.05, 1.5, D); camera.lookAt(0, tall ? 1.0 : 1.16, 0);
      camera.setViewOffset(1000, 1000, -side * 500, lift * 1000, 1000, 1000); camera.updateProjectionMatrix();
    },
    /** Leaves nothing but the shared pieces behind. */
    clear() { if (!built) return; chests.reset(); coffin = null; if (cur) rack.remove(cur); cur = null; curId = want = null; },
  };
  return api;
}
