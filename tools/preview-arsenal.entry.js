// Weapon model stand (bundled by tools/preview-arsenal.mjs): one Blender weapon alone, big, with the in-game materials.
import * as THREE from 'three';
import { loadWeaponGlbs, glbTemplate, GLB_IDS } from '../src/combat/vmGlb.js';
import { envTex } from '../src/combat/viewmodels.js';
const W = 1200, H = 560;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.setClearColor(0x2c2a32);
document.body.appendChild(renderer.domElement);
const env = envTex(); let n = 0;
loadWeaponGlbs(env, () => { n++; if (n === GLB_IDS.length) window.__ready = true; });
const lights = () => { const g = new THREE.Group(); g.add(new THREE.HemisphereLight(0x8a80b0, 0x2a2018, 1.4)); const k = new THREE.DirectionalLight(0xffe0c0, 1.6); k.position.set(-1, 1.4, 0.8); g.add(k); const r = new THREE.DirectionalLight(0x8090ff, 1.2); r.position.set(0.8, 0.6, -1); g.add(r); return g; };
// view: [dir xyz, zoom, focus shift along the long axis (-1..1)]
window.__view = (id, d, zoom = 1, f = 0, post = null) => {
  const t = glbTemplate(id); if (!t) return null;
  const sc = new THREE.Scene(); sc.add(lights()); const o = t.scene.clone(true); sc.add(o);
  if (post) for (const [name, prop, ax, v] of post) { const p = o.getObjectByName(name); if (p) p[prop][ax] += v; }
  o.updateMatrixWorld(true); t.set.update(2.3, 0);
  const b = new THREE.Box3().setFromObject(o), c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3());
  const long = s.z >= s.y ? 'z' : 'y'; c[long] += (long === 'z' ? -1 : 1) * f * s[long] / 2;
  const cam = new THREE.PerspectiveCamera(20, W / H, 0.01, 20), dir = new THREE.Vector3(...d).normalize();
  const span = Math.max(s.z * Math.abs(dir.x) + s.x * Math.abs(dir.z) + s.z * Math.abs(dir.y), s.y * W / H, 0.12);
  cam.position.copy(c).addScaledVector(dir, span / zoom / (2 * Math.tan(10 * Math.PI / 180) * W / H) * 1.08); cam.lookAt(c);
  renderer.render(sc, cam); return [s.x, s.y, s.z].map((v) => +v.toFixed(3)).concat(t.tris);
};
