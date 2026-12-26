// What the world looks like at this moment, for things that bend it (the broken edge of the rift). One copy of the screen, taken only while something needs it, and never on the barest preset.
import * as THREE from 'three'; import { GFX } from '../core/gfx.js';
/** Uniforms, shared by every material that bends the world: uWarp 0 = there is no copy, draw without it. */
export const WORLD = { uWorld: { value: null }, uWarp: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) } };
export const mayWarp = () => (GFX.gunTex ?? 512) > 128;   // everywhere but on 'bare', where everything that can be given up is
const size = new THREE.Vector2(); let last = -1;
export function grabWorld(renderer) {
  if (!mayWarp() || renderer.getRenderTarget()) { WORLD.uWarp.value = 0; return false; }
  const f = renderer.info.render.frame; if (f === last && WORLD.uWarp.value) return true; last = f;   // one copy for each pass
  renderer.getDrawingBufferSize(size); const w = Math.floor(size.x), h = Math.floor(size.y); if (w < 2 || h < 2) return false; let t = WORLD.uWorld.value;
  if (!t || t.image.width !== w || t.image.height !== h) { t?.dispose(); t = WORLD.uWorld.value = new THREE.FramebufferTexture(w, h); t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; WORLD.uRes.value.set(w, h); }
  renderer.copyFramebufferToTexture(t); WORLD.uWarp.value = 1; return true;
}
/** The world as seen past a bent edge. Colours are those of the screen: write them out as they are, after tone mapping. */
export const BEND = 'uniform sampler2D uWorld; uniform float uWarp; uniform vec2 uRes; vec3 worldAt(vec2 off) { return texture2D(uWorld, clamp((gl_FragCoord.xy + off * uRes.y) / uRes, 0.002, 0.998)).rgb; }';
