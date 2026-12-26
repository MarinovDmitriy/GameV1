// GLTFLoader that respects the texture budget (GFX.texMax, mobTex, gunTex). A glTF texture arrives as an ImageBitmap that stays decoded in
// memory next to its GPU copy, so on phones it is shrunk right after parsing: a 1K map costs 1.4 MB twice instead of 5.6 MB twice.
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { GFX } from './gfx.js';

export function shrinkImage(img, max) {
  const w = img?.width, h = img?.height; if (!(Math.max(w, h) > max) || typeof document === 'undefined') return img;
  const k = max / Math.max(w, h), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
  const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, c.width, c.height); img.close?.(); return c;
}
/** max: what its textures are held to. Guns, hands and effects by default; the place and the creatures ask for their own. */
export function gltfLoader(max = GFX.gunTex) {
  const L = new GLTFLoader(), parse = L.parse.bind(L);
  L.parse = (buf, path, ok, err) => parse(buf, path, (gltf) => {
    const seen = new Set();
    if (max < 2048) gltf.scene.traverse((o) => { for (const m of [].concat(o.material ?? [])) for (const k in m) { const s = m[k]?.isTexture && m[k].source; if (s && !seen.has(s)) { seen.add(s); s.data = shrinkImage(s.data, max); s.needsUpdate = true; } } });
    ok(gltf);
  }, err);
  return L;
}
