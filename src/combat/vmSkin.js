// Weapon skins: a coat laid over the finished noir materials (vmNoir.js) in weapon space, so it needs no UVs and rides along with moving parts.
// The picture is a relief tile per place (tools/skins: R,G slope, B height), projected from three sides; wear, scratches and blood go on top of it.
import * as THREE from 'three';
import { assetUrl } from '../core/assets.js';
import monastery from '../assets/skins/monastery.webp'; import ossuary from '../assets/skins/ossuary.webp'; import cathedral from '../assets/skins/cathedral.webp'; import cloister from '../assets/skins/cloister.webp';
import hangedwood from '../assets/skins/hangedwood.webp'; import foundry from '../assets/skins/foundry.webp'; import throne from '../assets/skins/throne.webp'; import coven from '../assets/skins/coven.webp';

const ART = { monastery, ossuary, cathedral, cloister, hangedwood, foundry, throne, coven }, TEX = {}, READY = {};   // READY: nothing glows before its picture is there
export function reliefTexture(k) {
  if (TEX[k] || typeof document === 'undefined') return TEX[k] ?? null; const t = new THREE.TextureLoader().load(assetUrl(ART[k]), () => { READY[k].value = 1; }); READY[k] = { value: 0 }; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return (TEX[k] = t);
}
import { SKIN, tickSkins, feedSkin, jolt } from './vmTime.js';
import './vmCondemned.js';
import { grow } from './vmGrowth.js';
import { swordCoat } from './vmSwordCoat.js';
import { shell } from './vmShell.js';
export { SKIN, tickSkins, feedSkin, jolt };

const KEEP = new Set(['goldText', 'ember']);   // the engravings VICTORIA and SAYONARA are never painted over
const GLOW = new Set(['holy', 'coal', 'amber', 'ruby', 'storm', 'flame', 'eye']), SOFT = new Set(['glass', 'petal', 'lily', 'silk']);   // GLOW: driven by the gun's own animation, left alone
const C = (h) => new THREE.Color(h);
function uniformsOf(s, blade) {
  return { uSkT: { value: reliefTexture(s.art) }, uSkS: { value: s.scale * (blade ? 0.8 : 1) }, uSkLo: { value: C(s.lo) }, uSkA: { value: C(s.mid) }, uSkB: { value: C(s.hi) }, uSkG: { value: C(s.glow ?? 0) },
    uSkMR: { value: new THREE.Vector4(s.mm ?? 0.6, s.mr ?? 0.5, s.hm ?? 1, s.hr ?? 0.3) }, uSkInk: { value: s.ink ?? 0.9 }, uSkSoft: { value: s.soft ?? 0.35 }, uSkP: { value: new THREE.Vector4(s.cut[0], s.cut[1], s.relief ?? 0, s.keep ?? 0.5) }, uSkL: { value: new THREE.Vector4(s.live ?? 0, s.flow ?? 0.5, s.base ?? 0, s.cover ?? 1) }, uSkOn: READY[s.art] ?? { value: 1 }, uTime: SKIN.time, uKill: SKIN.kill };
}
const made = new Map();
/** The material m in the coat s (skins.js). Shared: one per material and skin. */
export function skinned(m, s, blade) {
  if (s.matter) return swordCoat(m, s);
  if (GLOW.has(m.name) || (KEEP.has(m.name) && !(s.text && m.name === 'goldText'))) return m; const k = `${m.uuid}|${s.id}`; if (made.has(k)) return made.get(k);
  const c = m.clone(); made.set(k, c); if (m.name === 'goldText') { c.color.setHex(s.text); return c; }   // on a gilded coat the engraving turns pale so it can still be read
  c.userData = { ...m.userData, skin: s.id };
  if (m.emissiveMap) { c.emissive = m.emissive; Object.defineProperty(c, 'emissiveIntensity', { get: () => m.emissiveIntensity, set() {} }); }   // a lamp keeps breathing under the coat
  if (SOFT.has(m.name)) { c.color.lerp(C(s.glow || s.hi), 0.75); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; return c; }
  const U = uniformsOf(s, blade), live = !!s.live, sewn = s.r === 'stained' || s.r === 'carved', key = `skin-${blade ? 'b' : 'g'}-${live ? 1 : 0}${sewn ? 's' : ''}-`; c.userData.U = U; c.envMapIntensity = Math.min(m.envMapIntensity, s.env ?? 2.4); c.clearcoat = s.coat ?? c.clearcoat; c.clearcoatRoughness = s.coatR ?? c.clearcoatRoughness; if (s.irid) { c.iridescence = s.irid; c.iridescenceIOR = 1.8; c.iridescenceThicknessRange = [160, 480]; }
  c.onBeforeCompile = (sh, r) => {
    m.onBeforeCompile.call(c, sh, r); Object.assign(sh.uniforms, { ...U, uSkTime: U.uTime, uSkKill: U.uKill }); if (!sh.fragmentShader.includes('float nBlood = 0.0;')) return;
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D uSkT; uniform float uSkOn, uSkS, uSkTime, uSkKill, uSkSoft, uSkInk; uniform vec3 uSkLo, uSkA, uSkB, uSkG; uniform vec4 uSkMR, uSkP, uSkL;
      // one side of the projection: slope back into weapon space, height in w
      // the plain coats are sewn out of scraps of the print, every other one turned, so the eye finds no row of the same thing; one read, no extra cost
      ${sewn ? 'bool skTurn = false;' : ''}
      vec4 skSide(vec2 uv, vec3 U, vec3 V) { ${sewn ? 'if (skTurn) uv = vec2(-uv.y, uv.x) * 0.79 + vec2(0.23, 0.71);' : ''} vec3 t = texture2D(uSkT, uv).rgb; vec2 n = t.x + t.y < 0.01 ? vec2(0.0) : t.xy * 2.0 - 1.0; ${sewn ? 'if (skTurn) n = vec2(n.y, -n.x);' : ''} float nz = sqrt(max(0.12, 1.0 - dot(n, n))); return vec4(-(U * n.x + V * n.y) / nz, t.z); }`)
      .replace('float nBlood = 0.0;', `float nBlood = 0.0; vec3 skGrad = vec3(0.0), skGlow = vec3(0.0);
      {
        vec3 q = ${blade ? 'vec3(vNP.x, vNP.z, -vNP.y)' : 'vNP'}, dx = dFdx(q), dy = dFdy(q), fn = normalize(cross(dx, dy) + 1e-9), w = pow(abs(fn), vec3(7.0)); w /= w.x + w.y + w.z;
        float sx = fn.x > 0.0 ? -1.0 : 1.0, sz = fn.z > 0.0 ? 1.0 : -1.0, sy = fn.y > 0.0 ? 1.0 : -1.0;
        ${sewn ? 'float skF = sin(q.z * 19.0 + 1.8 * sin(q.y * 23.0 + 0.7)) + 0.9 * sin(q.y * 27.0 + q.z * 11.0 + 1.3) + 0.7 * sin(q.x * 31.0 - q.z * 7.0), skSeam = 1.0 - smoothstep(0.02, 0.10, abs(skF) / max(1.0, fwidth(skF) * 9.0)); skTurn = skF > 0.0;' : ''}
        vec4 k = skSide(vec2(q.z * sx, q.y) * uSkS, vec3(0.0, 0.0, sx), vec3(0.0, 1.0, 0.0)) * w.x + skSide(vec2(q.x, -q.z * sy) * uSkS + 0.37, vec3(1.0, 0.0, 0.0), vec3(0.0, 0.0, -sy)) * w.y + skSide(vec2(q.x * sz, q.y) * uSkS + 0.61, vec3(sz, 0.0, 0.0), vec3(0.0, 1.0, 0.0)) * w.z;
        skGrad = ${blade ? 'vec3(k.x, -k.z, k.y)' : 'k.xyz'} * uSkP.z * mix(uSkSoft, 1.0, smoothstep(0.2, 0.6, metalnessFactor)); float far = smoothstep(0.006, 0.03, max(length(dx), length(dy)) * uSkS); skGrad *= 1.0 - 0.85 * far; ${sewn ? 'k.xyz *= 1.0 - skSeam; skGrad *= 1.0 - skSeam; k.w *= 1.0 - 0.8 * skSeam;' : ''} float h = k.w, up = smoothstep(uSkP.y - 0.07, uSkP.y + 0.07, h), dn = 1.0 - smoothstep(uSkP.x - 0.06, uSkP.x + 0.06, h);
        float lum = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)), det = mix(1.0, clamp(lum * 5.0 + 0.25, 0.3, 1.5), uSkP.w), hollow = mix(1.0, 0.35 + 0.65 * smoothstep(0.0, 0.5, h), min(1.0, uSkP.z));
        float st = length(k.xyz), ink = mix(1.0, (1.0 - 0.72 * smoothstep(0.1, 1.15, st)) * (0.5 + 0.75 * smoothstep(uSkP.y - 0.1, 0.95, h) * up + 0.55 * (1.0 - up)), uSkInk), hard = smoothstep(0.2, 0.6, metalnessFactor), cov = uSkL.w * mix(uSkSoft, 1.0, hard); vec3 coat = mix(mix(uSkA, uSkLo, dn), uSkB, up); diffuseColor.rgb = mix(diffuseColor.rgb, coat * det * hollow * ink, cov);
        metalnessFactor = mix(metalnessFactor, mix(uSkMR.x, uSkMR.z, up) * (1.0 - dn * 0.6), cov); roughnessFactor = clamp(mix(roughnessFactor, mix(uSkMR.y, uSkMR.w, up) + (roughnessFactor - 0.4) * 0.35 + 0.22 * far, cov), 0.07, 1.0);
        ${live ? `// a living coat: light crawls through the hollows, a kill floods them
        float along = -q.z, crawl = pow(0.5 + 0.5 * sin(along * 13.0 + q.y * 9.0 - uSkTime * uSkL.y * 3.0 + h * 5.0), 5.0), beat = 0.75 + 0.25 * sin(uSkTime * 2.1) * sin(uSkTime * 0.83);
        float along0 = -q.z + q.y * 0.6, lip = smoothstep(0.12, 0.75, st) * (0.25 + 0.75 * dn), seam = lip * (0.4 + 0.6 * (0.5 + 0.5 * sin(along0 * 7.0 + h * 6.0)));
        skGlow = uSkG * seam * (uSkL.z + uSkL.x * crawl * beat + 0.7 * min(uSkKill, 1.0) * (0.35 + 0.65 * crawl));` : 'skGlow = uSkG * dn * uSkL.z;'}
      }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      if (uSkP.z > 0.0) { vec3 vp = -vViewPosition, sX = dFdx(vp), sY = dFdy(vp), r1 = cross(sY, normal), r2 = cross(normal, sX); float det2 = dot(sX, r1) * faceDirection, sc = length(sX) / (length(dFdx(vNP)) + 1e-7);
        vec3 gr = sign(det2) * (dot(skGrad, dFdx(vNP)) * r1 + dot(skGrad, dFdy(vNP)) * r2) * sc; normal = normalize(abs(det2) * normal - gr * (1.0 - nBlood * 0.7)); }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += skGlow * uSkOn;');
  };
  c.customProgramCacheKey = () => key + m.customProgramCacheKey.call(m); return c;
}
/** Puts the coat s over everything under root; null takes it off. The bare material is remembered on the mesh. */
export function dress(root, s, blade = false, gun = s?.gun) {
  grow(root, gun, s, blade); shell(root, s);
  root.traverse((o) => { if (!o.isMesh || Array.isArray(o.material) || o.userData.noSkin) return; const bare = o.userData.bare ?? (o.userData.bare = o.material); if (!bare.isMeshPhysicalMaterial || !o.geometry.attributes.aP) return; o.material = s ? skinned(bare, s, blade) : bare; });
}
