// Blender-built weapon viewmodels (tools/blender/*.py): GLB (meshopt + quantized) and baked AO and
// relief-normal textures, all inlined by esbuild. Parsed once at startup; until a model is parsed the
// procedural viewmodel from viewmodels.js stands in (the layer swaps it when onReady fires).
// Materials are rebuilt by name as noir physical materials: clearcoated black lacquer, mirror
// chrome and silver, polished gold, candy crimson, a heat-tinted iridescent barrel steel, and
// "ember" for the faint glow at the bottom of engraved recesses and runes (a slow pulse travels along it).
import * as THREE from 'three';
import { assetUrl, assetBuffer } from '../core/assets.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import victoriaGlb from '../assets/weapons/victoria.glb';
import victoriaAo from '../assets/weapons/victoria_ao.webp';
import victoriaNrm from '../assets/weapons/victoria_nrm.webp';
import sayonaraGlb from '../assets/weapons/sayonara.glb';
import sayonaraAo from '../assets/weapons/sayonara_ao.webp';
import sayonaraNrm from '../assets/weapons/sayonara_nrm.webp';

import sayoGlb from '../assets/weapons/sayo.glb';
import smgGlb from '../assets/weapons/smg.glb';
import runeGlb from '../assets/weapons/runecannon.glb';
import rifleGlb from '../assets/weapons/rifle.glb';
import skullGlb from '../assets/weapons/skullmg.glb';
import shotGlb from '../assets/weapons/shotgun.glb';
import katanaGlb from '../assets/weapons/katana.glb';
import waveGlb from '../assets/weapons/waveblade.glb';
import noctGlb from '../assets/weapons/nocturne.glb';
import geminiGlb from '../assets/weapons/twinkatana.glb';
import maulGlb from '../assets/weapons/maul.glb';
import daggersGlb from '../assets/weapons/daggers.glb';
// v0.16 arsenal (Blender-built)
import railGlb from '../assets/weapons/rail.glb';
import railAo from '../assets/weapons/rail_ao.webp';
import railNrm from '../assets/weapons/rail_nrm.webp';
import beamGlb from '../assets/weapons/beam.glb';
import beamAo from '../assets/weapons/beam_ao.webp';
import beamNrm from '../assets/weapons/beam_nrm.webp';
import harpoonGlb from '../assets/weapons/harpoon.glb';
import harpoonAo from '../assets/weapons/harpoon_ao.webp';
import harpoonNrm from '../assets/weapons/harpoon_nrm.webp';
import carillonGlb from '../assets/weapons/carillon.glb';
import carillonAo from '../assets/weapons/carillon_ao.webp';
import carillonNrm from '../assets/weapons/carillon_nrm.webp';
import hexnailGlb from '../assets/weapons/hexnail.glb';
import hexnailAo from '../assets/weapons/hexnail_ao.webp';
import hexnailNrm from '../assets/weapons/hexnail_nrm.webp';
import cinderGlb from '../assets/weapons/cinder.glb';
import cinderAo from '../assets/weapons/cinder_ao.webp';
import cinderNrm from '../assets/weapons/cinder_nrm.webp';
import chakramGlb from '../assets/weapons/chakram.glb';
import chakramAo from '../assets/weapons/chakram_ao.webp';
import chakramNrm from '../assets/weapons/chakram_nrm.webp';
import flailGlb from '../assets/weapons/flail.glb';
import flailAo from '../assets/weapons/flail_ao.webp';
import flailNrm from '../assets/weapons/flail_nrm.webp';

// asset guns (ASSETS.md, converted by tools/blender/convert_gun.py + tools/gunpack.mjs): their own PBR textures,
// upgraded to physical materials. grade: per-material-name overrides { c: colour multiplier, r: roughness scale,
// cc: clearcoat, ei: env intensity, e: emissive colour (uses the base map as emissive mask) }.
const SRC = {
  victoria: { glb: victoriaGlb, ao: victoriaAo, nrm: victoriaNrm },
  sayonara: { glb: sayonaraGlb, ao: sayonaraAo, nrm: sayonaraNrm },
  sayo:     { glb: sayoGlb, asset: true, grade: { default: { cc: 0.35, ccr: 0.2, ei: 2.6, c: 1.3 }, 'Blade_002': { ei: 2.2, r: 0.8 }, 'Pegangan_002': { cc: 0.6, ccr: 0.12 } } },
  runecannon: { glb: runeGlb, asset: true, grade: { default: { cc: 0.6, ccr: 0.1, ei: 2.4, ws: 0.15, ms: 0.25, mt: 0xd8d0d8, c: 1.2 }, Material_001: { e: 0xff2a1e } } },
  smg:      { glb: smgGlb, asset: true, grade: { default: { cc: 0.45, ccr: 0.15, ei: 2.4, c: 1.15 } } },
  // Iron Psalm: brass-and-chrome steam rifle with a bayonet (Smoking_Gun); Ossuary: drum-fed rotary (rust stripped to
  // blued steel + oiled walnut); Gravecaller: the homemade scattergun, blackened
  rifle:    { glb: rifleGlb, asset: true, grade: { default: { cc: 0.5, ccr: 0.12, ei: 2.4, c: 1.05 }, glow: { e: 0xff5a2a } } },
  skullmg:  { glb: skullGlb, asset: true, grade: { default: { cc: 0.5, ccr: 0.12, ei: 2.4, ws: 0.6, wv: 0.8, ms: 0.15, mt: 0x9a98a8, mr: 0.55, c: 1.1 } } },
  // blades (melee/models.js swaps them in): Sword Deceiver, dark-fantasy sword, Vampire Sword, Vampiric Sword pair,
  // the Bloody Mary holy axe, ornate vampire dagger pair
  katana:     { glb: katanaGlb, asset: true, grade: { default: { cc: 0.6, ccr: 0.08, ei: 2.6, c: 1.1, mr: 0.6, ms: 0.6 } } },
  waveblade:  { glb: waveGlb, asset: true, grade: { default: { cc: 0.6, ccr: 0.08, ei: 2.6, c: 1.1, mr: 0.6 } } },
  nocturne:   { glb: noctGlb, asset: true, grade: { default: { cc: 0.7, ccr: 0.06, ei: 2.6, c: 1.15 } } },
  twinkatana: { glb: geminiGlb, asset: true, grade: { default: { cc: 0.7, ccr: 0.06, ei: 2.6, c: 1.15 } } },
  maul:       { glb: maulGlb, asset: true, grade: { default: { cc: 0.5, ccr: 0.1, ei: 2.0, c: 0.55, ms: 0.3, mt: 0x9a9298, mr: 0.7 } } },
  daggers:    { glb: daggersGlb, asset: true, grade: { default: { cc: 0.6, ccr: 0.08, ei: 2.6, c: 1.15, e: 0xffffff } } },
  shotgun:  { glb: shotGlb, asset: true, grade: { default: { cc: 0.45, ccr: 0.15, ei: 2.2, ws: 0.6, wv: 0.85, ms: 0.12, mt: 0x8a8690, mr: 0.55, c: 1.1 } } },
  // v0.16 arsenal: built by tools/blender/<id>.py
  rail: { glb: railGlb, ao: railAo, nrm: railNrm },
  beam: { glb: beamGlb, ao: beamAo, nrm: beamNrm },
  harpoon: { glb: harpoonGlb, ao: harpoonAo, nrm: harpoonNrm },
  flail: { glb: flailGlb, ao: flailAo, nrm: flailNrm },
  chakram: { glb: chakramGlb, ao: chakramAo, nrm: chakramNrm },
  carillon: { glb: carillonGlb, ao: carillonAo, nrm: carillonNrm },
  hexnail: { glb: hexnailGlb, ao: hexnailAo, nrm: hexnailNrm },
  cinder: { glb: cinderGlb, ao: cinderAo, nrm: cinderNrm },
};
export const GLB_IDS = Object.keys(SRC);
const READY = {};

// physical definitions by material name. c colour (sRGB), m metalness, r roughness, cc clearcoat,
// ccr clearcoat roughness, ei env intensity, irid base iridescence, sheen, an anisotropy
const DEFS = {
  lacquer: { c: 0x15121a, m: 0.25, r: 0.3, cc: 1, ccr: 0.03, ei: 2.6 },
  gold:    { c: 0xffc860, m: 1, r: 0.22, ei: 3.2 },
  goldText:{ c: 0xffd27a, m: 1, r: 0.42, ei: 4.5 },          // lettering: satin so it reads against the dark recess
  crimson: { c: 0x5c0410, m: 0.25, r: 0.3, cc: 1, ccr: 0.04, ei: 1.5, sheen: 0.25, sheenC: 0x902030 },
  steel:   { c: 0xc8ccd6, m: 1, r: 0.2, ei: 3.2, irid: 0.3 },
  silver:  { c: 0xeef0f6, m: 1, r: 0.24, ei: 3.4 },
  gunmetal:{ c: 0x4a4c56, m: 1, r: 0.26, ei: 2.4, cc: 0.6, ccr: 0.08 },
  grip:    { c: 0x2a0710, m: 0.05, r: 0.42, cc: 0.5, ccr: 0.2, ei: 1.2, sheen: 0.25, sheenC: 0x902038 },
  blood:   { c: 0x6a0410, m: 0.1, r: 0.22, cc: 1, ccr: 0.03, ei: 1.5, sheen: 0.25, sheenC: 0x902030 },
  glass:   { c: 0x5a0a14, m: 0, r: 0.04, cc: 1, ccr: 0, ei: 2.4, op: 0.72 },
  // v0.16 arsenal
  iron:    { c: 0x44434c, m: 1, r: 0.36, ei: 2.6, cc: 0.5, ccr: 0.14 },                       // blackened, waxed iron
  edge:    { c: 0xf2f4fa, m: 1, r: 0.1, ei: 3.4 },                                            // ground, mirror-bright bevels
  brass:   { c: 0xcfa468, m: 1, r: 0.24, ei: 2.9, cc: 0.4, ccr: 0.08 },
  ivory:   { c: 0xd8c8a4, m: 0, r: 0.32, ei: 1.0, cc: 0.8, ccr: 0.1, sheen: 0.3, sheenC: 0xfff0d0 },
  walnut:  { c: 0x3a1a0e, m: 0, r: 0.38, ei: 1.3, cc: 1, ccr: 0.08 },
  leather: { c: 0x1c1216, m: 0.05, r: 0.5, ei: 1.1, cc: 0.35, ccr: 0.3, sheen: 0.35, sheenC: 0x6a4a50 },
  cloth:   { c: 0x4a0612, m: 0, r: 0.55, ei: 0.9, cc: 0.25, ccr: 0.35, sheen: 0.6, sheenC: 0xa02840 },
  rope:    { c: 0x8a6a40, m: 0, r: 0.8, ei: 0.6, sheen: 0.4, sheenC: 0xd0b080 },
  wax:     { c: 0x7a0612, m: 0, r: 0.22, ei: 1.5, cc: 1, ccr: 0.12, sheen: 0.4, sheenC: 0xff4050 },
  plume:   { c: 0x101018, m: 0.6, r: 0.3, ei: 2.6, cc: 1, ccr: 0.06, irid: 0.25 },          // raven feather steel: blue-green sheen
};
// self-lit parts of the v0.16 arsenal: `glow` is the emissive at level 1 (viewmodelLayer.js drives the level per part)
const GLOWS = {
  holy:  { c: 0xffd890, m: 0.6, r: 0.3, glow: 0xffb040, k: 0.35 },
  coal:  { c: 0x180604, m: 0, r: 0.9, glow: 0xff4a0c, k: 0.7 },
  amber: { c: 0x3a1402, m: 0.2, r: 0.1, glow: 0xff7a10, k: 0.3, cc: 1, rim: 1 },
};

function tex(url, srgb) {
  const t = new THREE.TextureLoader().load(assetUrl(url));
  t.flipY = false; t.anisotropy = 4;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Shared per-weapon material set; `update(t, heat)` drives the ember pulse and the barrel heat tint. */
function makeMats(src, env) {
  const ao = tex(src.ao, false), nrm = tex(src.nrm, false);
  const U = { uTime: { value: 0 }, uHeat: { value: 0 } };
  const mats = {};
  for (const [name, d] of Object.entries(DEFS)) {
    const m = new THREE.MeshPhysicalMaterial({
      name, color: d.c, metalness: d.m, roughness: d.r, envMap: env, envMapIntensity: d.ei,
      aoMap: ao, aoMapIntensity: 1, normalMap: nrm, normalScale: new THREE.Vector2(1, 1),
      clearcoat: d.cc ?? 0, clearcoatRoughness: d.ccr ?? 0,
    });
    if (d.irid) { m.iridescence = d.irid; m.iridescenceIOR = 1.7; m.iridescenceThicknessMinimum = 180; m.iridescenceThicknessMaximum = 420; }
    if (d.sheen) { m.sheen = d.sheen; m.sheenColor = new THREE.Color(d.sheenC); m.sheenRoughness = 0.35; }
    if (d.op) { m.transparent = true; m.opacity = d.op; }
    mats[name] = m;
  }
  for (const [name, d] of Object.entries(GLOWS)) {
    const m = new THREE.MeshPhysicalMaterial({ name, color: d.c, metalness: d.m, roughness: d.r, envMap: env, envMapIntensity: 2, aoMap: name === 'coal' ? ao : null,
      normalMap: nrm, clearcoat: d.cc ?? 0, emissive: d.glow, emissiveIntensity: d.k });
    if (d.rim) {   // glass with a fire inside: the glow sits in the core and dies toward the silhouette
      m.normalMap = null;
      m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { float nv = abs(dot(normalize(vNormal), normalize(vViewPosition))); totalEmissiveRadiance *= 0.12 + 1.7 * pow(nv, 2.6); totalEmissiveRadiance.g *= 0.55 + 0.6 * pow(nv, 6.0); }`); };
    }
    mats[name] = m;
  }
  // ember: near-black recess floor / rune channel with a faint glow; a soft pulse runs along the gun
  // (view depth), brighter with barrel heat. Never a flat neon sign.
  const ember = new THREE.MeshStandardMaterial({ name: 'ember', color: 0x050203, metalness: 0.3, roughness: 0.6, emissive: 0x7a1206,
    emissiveIntensity: 1, envMap: env, envMapIntensity: 0.6, aoMap: ao });
  ember.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = U.uTime; sh.uniforms.uHeat = U.uHeat;
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uTime; uniform float uHeat;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float wave = pow(0.5 + 0.5 * sin(dot(vViewPosition, vec3(-20.0, 16.0, 30.0)) - uTime * 2.6), 16.0);
        float flick = 0.9 + 0.1 * sin(uTime * 7.3 + vViewPosition.x * 90.0);
        totalEmissiveRadiance *= (0.06 + 0.22 * wave + 1.1 * uHeat) * flick;`);
  };
  mats.ember = ember;
  const steel = mats.steel, heatCol = new THREE.Color(), base = new THREE.Color(DEFS.steel.c);
  return {
    mats,
    update(t, heat) {
      U.uTime.value = t; U.uHeat.value = heat;
      // heat tint: iridescent film thickens (straw -> blue -> violet) and the steel darkens toward blued
      steel.iridescence = DEFS.steel.irid + heat * 0.7;
      steel.iridescenceThicknessMinimum = 180 + heat * 260; steel.iridescenceThicknessMaximum = 420 + heat * 520;
      steel.color.copy(base).multiplyScalar(1 - heat * 0.35);
      heatCol.setRGB(1, 0.28, 0.06).multiplyScalar(heat * heat * 0.5);
      steel.emissive.copy(heatCol);
    },
  };
}

/**
 * Start parsing every Blender weapon. env: the viewmodel environment map. onReady(id) fires per weapon.
 * Synchronous-feeling: data is inlined, parsing takes a few frames at startup.
 */
export function loadWeaponGlbs(env, onReady) {
  if (typeof document === 'undefined') return;
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  MeshoptDecoder.ready.then(() => {
    for (const id of GLB_IDS) {
      assetBuffer(SRC[id].glb).then((buf) => loader.parse(buf, '', (gltf) => {
        if (SRC[id].asset) { READY[id] = assetTemplate(gltf, SRC[id], env); onReady?.(id); return; }
        const set = makeMats(SRC[id], env);
        let tris = 0;
        gltf.scene.traverse((o) => {
          if (!o.isMesh) return;
          const m = set.mats[o.material.name];
          if (m) o.material = m;
          o.frustumCulled = false;
          // explicit tangents: derivative-based tangent frames break on tiny/degenerate UV islands (NaN sparkles)
          if (!o.geometry.attributes.tangent && o.geometry.index && o.geometry.attributes.uv) o.geometry.computeTangents();
          tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
        });
        READY[id] = { scene: gltf.scene, set, tris };
        onReady?.(id);
      }, (e) => console.warn('weapon glb', id, e))).catch((e) => console.warn('weapon glb', id, e));
    }
  });
}

/** Asset gun: keep the file's textures, rebuild every material as a physical one tuned for the dark arena. */
function assetTemplate(gltf, src, env) {
  const made = new Map();
  let tris = 0;
  gltf.scene.traverse((o) => {
    if (!o.isMesh) return;
    const m0 = o.material;
    if (!made.has(m0)) {
      const g = { ...src.grade?.default, ...src.grade?.[m0.name] };
      const m = new THREE.MeshPhysicalMaterial({ name: m0.name, map: m0.map, normalMap: m0.normalMap, normalScale: m0.normalScale,
        metalnessMap: m0.metalnessMap, roughnessMap: m0.roughnessMap, metalness: m0.metalness, roughness: Math.min(1, m0.roughness * (g.r ?? 1)),
        aoMap: m0.aoMap, color: m0.color.clone().multiplyScalar(g.c ?? 1), envMap: env, envMapIntensity: g.ei ?? 1.5,
        clearcoat: g.cc ?? 0, clearcoatRoughness: g.ccr ?? 0.2, side: m0.side });
      if (g.e) { m.emissive = new THREE.Color(g.e); m.emissiveMap = m0.emissiveMap ?? m0.map; }
      // colour grade split by the metalness map: strip rust/dirt off the metal (desaturate, tint, polish),
      // deepen the wood/leather (saturation, value) — clean noir, never grime
      if (g.ms != null || g.ws != null || g.mt != null || g.wv != null) {
        const mt = new THREE.Color(g.mt ?? 0xffffff);
        m.onBeforeCompile = (sh) => {
          sh.fragmentShader = sh.fragmentShader.replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
            { float lum = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114)); float mk = smoothstep(0.25, 0.75, metalnessFactor);
              vec3 metal = mix(vec3(lum), diffuseColor.rgb, ${(g.ms ?? 1).toFixed(3)}) * vec3(${mt.r.toFixed(3)}, ${mt.g.toFixed(3)}, ${mt.b.toFixed(3)});
              vec3 wood = mix(vec3(lum), diffuseColor.rgb, ${(g.ws ?? 1).toFixed(3)}) * ${(g.wv ?? 1).toFixed(3)};
              diffuseColor.rgb = mix(wood, metal, mk);
              roughnessFactor = mix(roughnessFactor, roughnessFactor * ${(g.mr ?? 1).toFixed(3)}, mk); }`);
        };
        m.customProgramCacheKey = () => `asset-${m0.name}-${JSON.stringify(g)}`;
      }
      for (const t of [m.map, m.normalMap, m.metalnessMap]) if (t) t.anisotropy = 4;
      made.set(m0, m);
    }
    o.material = made.get(m0);
    o.frustumCulled = false;
    tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
  });
  return { scene: gltf.scene, set: { mats: Object.fromEntries([...made.values()].map((m) => [m.name, m])), update() {} }, tris };
}

/** Parsed template for id ({ scene, set, tris }) or null while it is still loading. */
export function glbTemplate(id) { return READY[id] ?? null; }
