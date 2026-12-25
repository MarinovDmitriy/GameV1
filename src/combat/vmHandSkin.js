// The hands of the hunter in the skins of the butcher's table (progression/hands.js). The same mesh, the same bones, the same grips: only what the hand is made of changes.
// A skin is three sheets painted by tools/skins/hands.py (colour; slope and gloss; metal, what is alive, and where along it one is) and a few lines of shader that keep it alive.
// Everything alive is laid by the rest pose of the hand in millimetres: H.x from the wrist to the fingers, H.y across (thumb is +), H.z out of the back. Only the worn pair is ever loaded.
import * as THREE from 'three';
import { assetUrl } from '../core/assets.js';
import { SKIN } from './vmTime.js';
import { grungeTexture } from './vmNoir.js';
import { SHEETS } from './handSheets.js';
import { FX, LOOK } from './handFx.js';

export const WRIST = 0.6952, MID = [1.392, -0.056];
const C = (h) => new THREE.Color(h), TX = {};
function sheet(url, srgb) { const t = new THREE.TextureLoader().load(assetUrl(url)); t.flipY = false; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
const sheetsOf = (k) => (TX[k] ??= { c: sheet(SHEETS[k][0], true), n: sheet(SHEETS[k][1]), m: sheet(SHEETS[k][2]) });
/** How the atlas of the old hand is unfolded onto the new sheets (tools/skins/handkit.py: reuv). */
export function reuv(g) { const u = g.attributes.uv, o = new Float32Array(u.count * 2); for (let i = 0; i < u.count; i++) { const x = u.getX(i), y = u.getY(i), arm = y > 0.667; o[i * 2] = arm ? 0.56 + x * 0.78 : x / 0.7; o[i * 2 + 1] = arm ? 0.705 + (y - 0.667) * 0.86 : y / 0.7; } g.setAttribute('uv', new THREE.BufferAttribute(o, 2)); return g; }

const HEAD_V = `#include <common>
  varying vec3 hP, hN, hE;`, SKIN_V = `#include <skinning_vertex>
  { hP = vec3(abs(position.x) - ${WRIST}, position.z, position.y - ${MID[0]}) * 1000.0; hN = vec3(position.x < 0.0 ? -normal.x : normal.x, normal.z, normal.y);
    vec3 e = (inverse(modelViewMatrix) * vec4(0.0, 0.0, 0.0, 1.0)).xyz - transformed;
    #ifdef USE_SKINNING
      e = transpose(mat3(skinMatrix)) * e;
    #endif
    hE = vec3(position.x < 0.0 ? -e.x : e.x, e.z, e.y); }`;
const LIB = `
  varying vec3 hP, hN, hE; uniform sampler2D uM, uGr; uniform float uT, uKill, uShot; uniform vec4 uA;
  float hh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } vec2 hh2(vec2 p) { return vec2(hh(p), hh(p + 37.2)); }
  vec3 tri3(vec3 p, vec3 n) { vec3 w = pow(abs(n), vec3(4.0)); w /= w.x + w.y + w.z; return texture2D(uGr, p.zy).rgb * w.x + texture2D(uGr, p.zx).rgb * w.y + texture2D(uGr, p.xy).rgb * w.z; }
  float sst(float a, float b, float x) { return smoothstep(a, b, x); }`;
/** One material for the bare hand. L: a row of LOOK (handFx.js) */
export function handMaterial(id, env) {
  const L = LOOK[id], S = sheetsOf(id), m = new THREE.MeshPhysicalMaterial({ name: 'bare', map: S.c, normalMap: S.n, roughness: 1, metalness: 1, envMap: env, envMapIntensity: L.env ?? 1, clearcoat: L.coat ?? 0, clearcoatRoughness: L.coatR ?? 0.2, sheen: L.sheen ?? 0, sheenColor: C(L.sheenC ?? 0), sheenRoughness: 0.5 });
  const U = { uM: { value: S.m }, uGr: { value: grungeTexture() }, uT: SKIN.time, uKill: SKIN.kill, uShot: SKIN.shot, uA: { value: new THREE.Vector4(...(L.a ?? [0, 0, 0, 0])) } }; m.userData.U = U;
  m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', HEAD_V).replace('#include <skinning_vertex>', SKIN_V);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n${LIB}\n${FX[L.fx].def ?? ''}`).replace('#include <normal_fragment_maps>', `
      vec3 glow = vec3(0.0); {
        vec3 tn = texture2D(normalMap, vNormalMapUv).xyz, M = texture2D(uM, vMapUv).rgb, H = hP, n0 = normalize(hN), E = normalize(hE); vec2 s2 = (tn.xy * 2.0 - 1.0) * ${(L.bump ?? 1).toFixed(2)}; float rg = tn.z, mt = M.r, lv = M.g, ph = M.b, bump = 0.0, keepN = 1.0; vec3 col = diffuseColor.rgb;
        vec2 T = vec2(dot(H, vec3(0.96792, 0.06523, -0.24266)), dot(H, vec3(0.0, -0.96572, -0.25960)) - 75.0); float sd = step(smoothstep(-0.02, 0.4, n0.z), smoothstep(0.05, 0.35, dot(n0, vec3(-0.25128, 0.25128, -0.93476))));   // the mound of the thumb and the heel of the palm: what is seen of a hand that holds a gun
        float fv = max(0.0, dot(n0, E)); vec3 In = -(E - n0 * dot(E, n0)) / max(0.25, dot(E, n0));   // In: how far a thing one millimetre under the skin is shifted
        ${FX[L.fx].body}
        s2 *= keepN; normal = normalize(tbn * vec3(s2, sqrt(max(0.05, 1.0 - dot(s2, s2)))));
        ${FX[L.fx].bumps ? `{ vec3 vp = -vViewPosition, sX = dFdx(vp), sY = dFdy(vp), r1 = cross(sY, normal), r2 = cross(normal, sX); float dt2 = dot(sX, r1) * faceDirection, am = length(sX) / (length(dFdx(hP)) + 1e-6); vec3 gr = sign(dt2) * (dFdx(bump) * r1 + dFdy(bump) * r2) * am / max(abs(dt2), 1e-12); float gl = length(gr); gr *= 1.1 / (1.1 + gl); normal = normalize(normal - gr); }` : ''}
        diffuseColor.rgb = col; roughnessFactor = clamp(rg, 0.06, 1.0); metalnessFactor = clamp(mt, 0.0, 1.0); }`)
      .replace('#include <clearcoat_normal_fragment_maps>', L.coatN ? '#include <clearcoat_normal_fragment_maps>\n clearcoatNormal = normalize(mix(clearcoatNormal, normal, 0.6));' : '#include <clearcoat_normal_fragment_maps>')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += glow;')
      // the lamps are orange and blue; a hand keeps most of its own colour under them
      .replace('#include <opaque_fragment>', `{ vec3 l = outgoingLight - totalEmissiveRadiance; float y = dot(l, vec3(0.32, 0.48, 0.20)); vec3 own = normalize(diffuseColor.rgb + 0.004); own /= dot(own, vec3(0.32, 0.48, 0.20)); outgoingLight = mix(y * mix(vec3(1.0), own, ${(L.own ?? 0.75).toFixed(2)}), l, ${(L.lamp ?? 0.35).toFixed(2)}) * ${(L.gain ?? 1.15).toFixed(2)} + totalEmissiveRadiance; }\n#include <opaque_fragment>`); };
  m.customProgramCacheKey = () => `hand-${L.fx}-${id}`; return m;
}

// ---- the nails ---------------------------------------------------------------------------------------------------------------------------
const CLAWS = new WeakMap(); const NAMES = ['thumb', 'point', 'middle', 'ring', 'pink'];
/** Which finger, how far along the nail (0 root .. 1 tip), and its own axes; found once per mesh. */
function clawParts(mesh) {
  const g = mesh.geometry; if (CLAWS.has(g)) return CLAWS.get(g); const P = g.attributes.position, I = g.attributes.skinIndex, bones = mesh.skeleton.bones, inv = mesh.skeleton.boneInverses, f = new Uint8Array(P.count), t = new Float32Array(P.count), v = new THREE.Vector3(), O = [], at = (b) => new THREE.Vector3().setFromMatrixPosition(inv[b].clone().invert());
  for (let i = 0; i < P.count; i++) { const n = bones[I.getX(i)].name; f[i] = NAMES.findIndex((q) => n.includes(q)) + (n[0] === 'L' ? 5 : 0); }
  for (let k = 0; k < 10; k++) { const s = k > 4 ? 'L' : 'R', nm = NAMES[k % 5], b3 = bones.findIndex((b) => b.name === `${s}_${nm}3`), b4 = bones.findIndex((b) => b.name === `${s}_${nm}4`), o = at(b3), d = at(b4).sub(o).normalize(); let lo = 9, hi = -9; for (let i = 0; i < P.count; i++) if (f[i] === k) { const q = v.fromBufferAttribute(P, i).sub(o).dot(d); lo = Math.min(lo, q); hi = Math.max(hi, q); } const root = o.clone().addScaledVector(d, lo), c = new THREE.Vector3(); let n = 0; for (let i = 0; i < P.count; i++) if (f[i] === k) { v.fromBufferAttribute(P, i); const q = v.clone().sub(root).dot(d) / (hi - lo); t[i] = q; if (q < 0.25) { c.add(v); n++; } } c.divideScalar(n || 1); c.addScaledVector(d, -c.clone().sub(root).dot(d)); O.push({ c, d, l: hi - lo, up: new THREE.Vector3(0, 1, 0).addScaledVector(d, -d.y).normalize() }); }
  const r = { f, t, O }; CLAWS.set(g, r); return r;
}
/** The nails of a skin: each finger { len, wide, thin, curl } times what the old claw is; pal: per finger a colour set. */
function clawGeometry(mesh, L) {
  const { f, t, O } = clawParts(mesh), g = mesh.geometry.clone(), P = g.attributes.position, a = new Float32Array(P.count * 2), v = new THREE.Vector3(), q = new THREE.Vector3(), z = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) {
    const o = O[f[i]], n = L.nail, w = { len: 1, wide: 1, thin: 1, blunt: 0, ...n, ...(n.of?.[NAMES[f[i] % 5]] ?? {}) }, k = t[i]; v.fromBufferAttribute(P, i).sub(o.c); const h = v.dot(o.d); q.copy(o.d).multiplyScalar(h); v.sub(q); z.crossVectors(o.d, o.up); const y = v.dot(o.up), x = v.dot(z), e = Math.min(1, Math.max(0, (k - 0.12) / 0.3));
    const nh = h > 0 ? h * (w.len + (1 - w.len) * (1 - e) * 0.35) : h, big = 1 + w.blunt * k * 1.1; v.copy(o.d).multiplyScalar(nh).addScaledVector(o.up, y * (1 + (w.thin - 1) * e) * big - (w.drop ?? 0) * k * k * o.l).addScaledVector(z, x * (1 + (w.wide - 1) * e) * big).add(o.c); P.setXYZ(i, v.x, v.y, v.z); a[i * 2] = k; a[i * 2 + 1] = w.id ?? 0;
  }
  g.setAttribute('aC', new THREE.BufferAttribute(a, 2)); g.computeVertexNormals(); return g;
}
function clawMaterial(L, env) {
  const N = L.nail, two = [N, ...(N.sets ?? [])], m = new THREE.MeshPhysicalMaterial({ name: 'bare_claw', envMap: env, envMapIntensity: N.env ?? 1.3, roughness: N.rough ?? 0.16, metalness: N.metal ?? 0, clearcoat: N.coat ?? 0.8, clearcoatRoughness: 0.08 });
  const U = { uGr: { value: grungeTexture() }, uT: SKIN.time, uKill: SKIN.kill, uN0: { value: two.concat(two).slice(0, 2).map((s) => C(s.root)) }, uN1: { value: two.concat(two).slice(0, 2).map((s) => C(s.mid)) }, uN2: { value: two.concat(two).slice(0, 2).map((s) => C(s.tip)) }, uNG: { value: C(N.glow ?? 0) }, uNK: { value: new THREE.Vector3(N.line ?? 0, N.flaw ?? 0.3, N.glowK ?? 0) } };
  m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, U); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aC; varying vec2 vC; varying vec3 hP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvC = aC; hP = position * 1000.0;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vC; varying vec3 hP; uniform sampler2D uGr; uniform float uT, uKill; uniform vec3 uN0[2], uN1[2], uN2[2], uNG, uNK;')
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      float nk = clamp(vC.x, 0.0, 1.0); { int s = vC.y > 0.5 ? 1 : 0; vec3 g = texture2D(uGr, hP.xz * 0.045 + hP.y * 0.02).rgb, f = texture2D(uGr, vec2(hP.x * 0.02, hP.z * 0.3 + hP.y * 0.2)).rgb; float w = nk + (g.r - 0.5) * 0.22; vec3 c = mix(uN0[s], uN1[s], smoothstep(0.05, 0.42, w)); c = mix(c, uN2[s], smoothstep(0.50, 0.95, w)); c *= 1.0 - uNK.y * 0.55 * smoothstep(0.45, 0.8, f.g); c *= 0.35 + 0.65 * smoothstep(0.0, 0.16, nk); diffuseColor.rgb = c; roughnessFactor += uNK.y * 0.35 * smoothstep(0.4, 0.8, g.b); }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += uNG * smoothstep(0.55, 0.0, nk) * (uNK.z * (0.6 + 0.4 * sin(uT * 1.7 + hP.z)) + uKill * uNK.z);'); };
  m.customProgramCacheKey = () => 'handclaw'; return m;
}
// ---- rings and chain: the old gold, kept, thinned out or taken off -------------------------------------------------------------------------
const GOLD = new WeakMap();
function goldParts(g, what) {   // 'rings' | 'chain'
  const k = GOLD.get(g) ?? {}; GOLD.set(g, k); if (k[what]) return k[what]; const I = g.index, P = g.attributes.position, par = new Int32Array(P.count).map((_, i) => i), find = (i) => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; }; for (let i = 0; i < I.count; i += 3) { const a = find(I.getX(i)); par[find(I.getX(i + 1))] = a; par[find(I.getX(i + 2))] = a; }
  const B = {}; for (let i = 0; i < P.count; i++) { const b = (B[find(i)] ??= [9, -9, 9, -9]), y = P.getY(i), z = P.getZ(i); b[0] = Math.min(b[0], y); b[1] = Math.max(b[1], y); b[2] = Math.min(b[2], z); b[3] = Math.max(b[3], z); } const ring = (i) => { const b = B[find(i)]; return b[1] - b[0] > 0.013 && b[3] - b[2] > 0.013; };
  const out = []; for (let i = 0; i < I.count; i += 3) if (ring(I.getX(i)) === (what === 'rings')) out.push(I.getX(i), I.getX(i + 1), I.getX(i + 2)); const o = g.clone(); o.setIndex(out); return (k[what] = o);
}

const SHARED = new WeakMap();
/** Dresses the parts of one pair of arms ({ bare, bare_claw, bare_gold, bare_wrap }: skinned meshes) in the hands id, or takes them off (null). */
export function makeHandWear(parts, env) {
  const old = {}; for (const k in parts) old[k] = { m: parts[k].material, g: parts[k].geometry }; let now = null, extra = []; const kept = {};
  const G0 = parts.bare.geometry, C0 = parts.bare_claw.geometry; if (!SHARED.has(G0)) SHARED.set(G0, reuv(G0.clone())); if (!SHARED.has(C0)) SHARED.set(C0, {}); const bare2 = SHARED.get(G0), nails = SHARED.get(C0);   // the same for every pair there is: the worn one and those in the hall
  function put(id) {
    if (id === now) return; now = id; for (const o of extra) o.removeFromParent(); extra = []; for (const k in parts) { parts[k].material = old[k].m; parts[k].geometry = old[k].g; parts[k].visible = true; } const L = LOOK[id]; if (!L) { now = null; return; }
    const K = kept[id] ??= { bare: handMaterial(id, env), claw: clawMaterial(L, env), nails: (nails[id] ??= clawGeometry(parts.bare_claw, L)), gold: null, wrap: null }; parts.bare.geometry = bare2; parts.bare.material = K.bare; parts.bare_claw.geometry = K.nails; parts.bare_claw.material = K.claw;
    if (!L.gold) parts.bare_gold.visible = false; else { parts.bare_gold.geometry = goldParts(old.bare_gold.g, L.gold.what); parts.bare_gold.material = K.gold ??= Object.assign(old.bare_gold.m.clone(), { name: 'bare_gold', color: C(L.gold.c), roughness: L.gold.r ?? 0.35, envMapIntensity: L.gold.env ?? 1.6 }); }
    parts.bare_wrap.material = K.wrap ??= Object.assign(old.bare_wrap.m.clone(), { name: 'bare_wrap', color: C(L.wrap ?? 0x5a4a46) });
    if (L.extra) { const bones = Object.fromEntries(parts.bare.skeleton.bones.map((b) => [b.name, b])); for (const s of ['R', 'L']) { const o = (K[s] ??= L.extra(env, parts.bare.material.userData.U)); if (!o) continue; o.position.set(s === 'R' ? WRIST : -WRIST, -bones.R_wrist.userData.y0, -bones.R_wrist.userData.z0); o.scale.x = s === 'R' ? 1 : -1; bones[`${s}_wrist`].add(o); extra.push(o); } }
  }
  // where the wrist stands at rest, for whatever is laid over the back of the hand
  { const S = parts.bare.skeleton, i = S.bones.findIndex((b) => b.name === 'R_wrist'), v = new THREE.Vector3().setFromMatrixPosition(S.boneInverses[i].clone().invert()); S.bones[i].userData.y0 = v.y; S.bones[i].userData.z0 = v.z; }
  return { put, get now() { return now; } };
}
