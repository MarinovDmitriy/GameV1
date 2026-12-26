// Texture budgets by what a texture is for: the place, the creatures, or the guns with their hands and effects (the last one is the limit of the renderer itself).
import { shrinkImage } from './gltf.js';

const done = new WeakSet(), picture = (d) => !!d && !d.data && d.width > 0 && (typeof ImageBitmap === 'undefined' || d instanceof ImageBitmap || d instanceof HTMLImageElement || d instanceof HTMLCanvasElement);
/** Hold one texture to `max` pixels a side, whether its picture is here already or still on its way. */
export function capTexture(t, max) {
  const s = t?.source; if (!s || !(max < 4096) || done.has(s) || t.isRenderTargetTexture) return t; done.add(s);
  const fit = (d) => (picture(d) ? shrinkImage(d, max) : d); let v = s.data; const w = fit(v); if (w !== v) { v = w; t.needsUpdate = true; }
  Object.defineProperty(s, 'data', { configurable: true, enumerable: true, get: () => v, set: (d) => { v = fit(d); } }); return t;
}
export function capTextures(root, max) { if (max < 4096) root.traverse((o) => { for (const m of [].concat(o.material ?? [])) for (const k in m) if (m[k]?.isTexture) capTexture(m[k], max); }); }
