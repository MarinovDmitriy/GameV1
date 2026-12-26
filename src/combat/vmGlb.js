// Blender-built weapon viewmodels (tools/blender/*.py): GLB (meshopt + quantized) and baked AO and
// relief-normal textures, all inlined by esbuild. Parsed once at startup; until a model is parsed the
// procedural viewmodel from viewmodels.js stands in (the layer swaps it when onReady fires).
// Materials are rebuilt by name as noir physical materials: clearcoated black lacquer, mirror
// chrome and silver, polished gold, candy crimson, a heat-tinted iridescent barrel steel, and
// "ember" for the faint glow at the bottom of engraved recesses and runes (a slow pulse travels along it).
import { carve } from './vmEngrave.js';
import * as THREE from 'three';
import { assetUrl, assetBuffer } from '../core/assets.js';
import { gltfLoader } from '../core/gltf.js';
import { noirFinish, restPositions } from './vmNoir.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import victoriaGlb from '../assets/weapons/victoria.glb';
import sayonaraGlb from '../assets/weapons/sayonara.glb';

import vesperGlb from '../assets/weapons/vesper.glb';
import absolverGlb from '../assets/weapons/absolver.glb';
import organGlb from '../assets/weapons/organ.glb';
import censerGlb from '../assets/weapons/censer.glb';
import crossbowGlb from '../assets/weapons/crossbow.glb';
import reaperGlb from '../assets/weapons/reaper.glb';
import sayoGlb from '../assets/weapons/sayo.glb';
import smgGlb from '../assets/weapons/smg.glb';
import runeGlb from '../assets/weapons/runecannon.glb';
import rifleGlb from '../assets/weapons/rifle.glb';
import skullGlb from '../assets/weapons/skullmg.glb';
import shotGlb from '../assets/weapons/shotgun.glb';
import unburiedGlb from '../assets/weapons/unburied.glb';
import katanaGlb from '../assets/weapons/katana.glb';
import waveGlb from '../assets/weapons/waveblade.glb';
import noctGlb from '../assets/weapons/nocturne.glb';
import geminiGlb from '../assets/weapons/twinkatana.glb';
import maulGlb from '../assets/weapons/maul.glb';
import daggersGlb from '../assets/weapons/daggers.glb';
// v0.28: the rest of the player's collection
import midwifeGlb from '../assets/weapons/midwife.glb';
import sundayGlb from '../assets/weapons/sunday.glb';
import widowGlb from '../assets/weapons/widow.glb';
import locustGlb from '../assets/weapons/locust.glb';
import butcherGlb from '../assets/weapons/butcher.glb';
import martyrGlb from '../assets/weapons/martyr.glb';
import pallbearerGlb from '../assets/weapons/pallbearer.glb';
import diggerGlb from '../assets/weapons/digger.glb';
import autodafeGlb from '../assets/weapons/autodafe.glb';
import stormcrowGlb from '../assets/weapons/stormcrow.glb';
import doomsdayGlb from '../assets/weapons/doomsday.glb';
// v0.16 arsenal (Blender-built)
import railGlb from '../assets/weapons/rail.glb';
import beamGlb from '../assets/weapons/beam.glb';
import harpoonGlb from '../assets/weapons/harpoon.glb';
import harpoonAo from '../assets/weapons/harpoon_ao.webp';
import harpoonNrm from '../assets/weapons/harpoon_nrm.webp';
import carillonGlb from '../assets/weapons/carillon.glb';
import carillonAo from '../assets/weapons/carillon_ao.webp';
import carillonNrm from '../assets/weapons/carillon_nrm.webp';
import hexnailGlb from '../assets/weapons/hexnail.glb';
import cinderGlb from '../assets/weapons/cinder.glb';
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
  // v0.21: guns from the player's own collection, turned noir by tools/pipeline/py/noir_gun.py
  victoria: { glb: victoriaGlb, asset: true, cut: 'victoria', grade: { default: { cc: 0.12, ccr: 0.5, ei: 1.35, c: 1.0 } } },
  sayonara: { glb: sayonaraGlb, asset: true, cut: 'sayonara', grade: { default: { cc: 0.34, ccr: 0.28, ei: 1.45, c: 0.77 } } },
  smg:      { glb: smgGlb, asset: true, grade: { default: { cc: 0.18, ccr: 0.4, ei: 2.3, c: 1.15 } } },
  vesper:   { glb: vesperGlb, asset: true, grade: { default: { cc: 0.18, ccr: 0.4, ei: 2.3, c: 0.85 } } },
  absolver: { glb: absolverGlb, asset: true, grade: { default: { cc: 0.18, ccr: 0.4, ei: 2.3, c: 1.15 } } },
  organ:    { glb: organGlb, asset: true, grade: { default: { cc: 0.18, ccr: 0.4, ei: 2.3, c: 1.15 } } },
  censer:   { glb: censerGlb, asset: true, grade: { default: { cc: 0.18, ccr: 0.4, ei: 2.3, c: 1.15 } } },
  crossbow: { glb: crossbowGlb, asset: true, grade: { default: { cc: 0.18, ccr: 0.4, ei: 2.3, c: 1.15 } } },
  cinder:   { glb: cinderGlb, asset: true, grade: { default: { cc: 0.18, ccr: 0.4, ei: 2.3, c: 1.15 } } },
  rail:     { glb: railGlb, asset: true, grade: { default: { cc: 0.18, ccr: 0.4, ei: 2.3, c: 0.62 } } },
  beam:     { glb: beamGlb, asset: true, grade: { default: { cc: 0.18, ccr: 0.4, ei: 2.3, c: 1.15 } } },
  midwife:   { glb: midwifeGlb, asset: true, grade: { default: { cc: 0.18, ccr: 0.4, ei: 2.3, c: 1.15 } } },
  sunday:    { glb: sundayGlb, asset: true, grade: { default: { cc: 0.18, ccr: 0.4, ei: 2.3, c: 1.15 } } },
  widow:     { glb: widowGlb, asset: true, grade: { default: { cc: 0.18, ccr: 0.4, ei: 2.3, c: 1.15 } } },
  locust:    { glb: locustGlb, asset: true, grade: { default: { cc: 0.18, ccr: 0.4, ei: 2.3, c: 1.15 } } },
  butcher:   { glb: butcherGlb, asset: true, grade: { default: { cc: 0.18, ccr: 0.4, ei: 2.3, c: 1.15 } } },
  martyr:    { glb: martyrGlb, asset: true, grade: { default: { cc: 0.18, ccr: 0.4, ei: 2.3, c: 1.15 } } },
  pallbearer:{ glb: pallbearerGlb, asset: true, grade: { default: { cc: 0.18, ccr: 0.4, ei: 2.3, c: 1.15 } } },
  digger:    { glb: diggerGlb, asset: true, grade: { default: { cc: 0.18, ccr: 0.4, ei: 2.3, c: 1.15 } } },
  autodafe:  { glb: autodafeGlb, asset: true, grade: { default: { cc: 0.18, ccr: 0.4, ei: 2.3, c: 1.15 } } },
  stormcrow: { glb: stormcrowGlb, asset: true, grade: { default: { cc: 0.18, ccr: 0.4, ei: 2.3, c: 1.15 } } },
  doomsday:  { glb: doomsdayGlb, asset: true, grade: { default: { cc: 0.18, ccr: 0.4, ei: 2.3, c: 1.15 } } },
  reaper:   { glb: reaperGlb, asset: true, blade: true, grade: { default: { cc: 0.2, ccr: 0.3, ei: 2.6, c: 1.2 }, n_Material_003: { cc: 0.3, ccr: 0.5, ei: 0.9, c: 1.2 } } },
  sayo:     { glb: sayoGlb, asset: true, grade: { default: { cc: 0.35, ccr: 0.2, ei: 2.6, c: 1.3 }, 'Blade_002': { ei: 2.2, r: 0.8 }, 'Pegangan_002': { cc: 0.6, ccr: 0.12 } } },
  runecannon: { glb: runeGlb, asset: true, grade: { default: { cc: 0.6, ccr: 0.1, ei: 2.4, ws: 0.15, ms: 0.25, mt: 0xd8d0d8, c: 1.2 }, Material_001: { e: 0xffffff } } },
  // Iron Psalm: brass-and-chrome steam rifle with a bayonet (Smoking_Gun); Ossuary: drum-fed rotary (rust stripped to
  // blued steel + oiled walnut); Gravecaller: the homemade scattergun, blackened
  rifle:    { glb: rifleGlb, asset: true, grade: { default: { cc: 0.5, ccr: 0.12, ei: 2.4, c: 1.05 }, glow: { e: 0xff5a2a } } },
  skullmg:  { glb: skullGlb, asset: true, grade: { default: { cc: 0.5, ccr: 0.12, ei: 2.4, ws: 0.6, wv: 0.8, ms: 0.15, mt: 0x9a98a8, mr: 0.55, c: 1.1 } } },
  // blades (melee/models.js swaps them in): Sword Deceiver, dark-fantasy sword, Vampire Sword, Vampiric Sword pair,
  // the Bloody Mary holy axe, ornate vampire dagger pair
  unburied:   { glb: unburiedGlb, asset: true, blade: true, finish: { axis: 'z', blood: 0, grime: 0, wear: 0, scratch: 0 }, grade: { default: { cc: 0.3, ccr: 0.2, ei: 2.2, c: 1.15 } } },
  katana:     { glb: katanaGlb, asset: true, blade: true, grade: { default: { cc: 0.6, ccr: 0.08, ei: 2.6, c: 1.1, mr: 0.6, ms: 0.6 } } },
  waveblade:  { glb: waveGlb, asset: true, blade: true, grade: { default: { cc: 0.6, ccr: 0.08, ei: 2.6, c: 1.1, mr: 0.6 } } },
  nocturne:   { glb: noctGlb, asset: true, blade: true, grade: { default: { cc: 0.7, ccr: 0.06, ei: 2.6, c: 1.15 } } },
  twinkatana: { glb: geminiGlb, asset: true, blade: true, grade: { default: { cc: 0.7, ccr: 0.06, ei: 2.6, c: 1.15 } } },
  maul:       { glb: maulGlb, asset: true, blade: true, grade: { default: { cc: 0.5, ccr: 0.1, ei: 2.0, c: 0.55, ms: 0.3, mt: 0x9a9298, mr: 0.7 } } },
  daggers:    { glb: daggersGlb, asset: true, blade: true, grade: { default: { cc: 0.15, ccr: 0.45, ei: 0.95, c: 0.42, e: 0x000000 } } },
  shotgun:  { glb: shotGlb, asset: true, grade: { default: { cc: 0.45, ccr: 0.15, ei: 2.2, ws: 0.6, wv: 0.85, ms: 0.12, mt: 0x8a8690, mr: 0.55, c: 1.1 } } },
  // v0.16 arsenal: built by tools/blender/<id>.py
  harpoon: { glb: harpoonGlb, ao: harpoonAo, nrm: harpoonNrm },
  flail: { glb: flailGlb, blade: true, ao: flailAo, nrm: flailNrm },
  chakram: { glb: chakramGlb, blade: true, ao: chakramAo, nrm: chakramNrm },
  carillon: { glb: carillonGlb, ao: carillonAo, nrm: carillonNrm },
  hexnail: { glb: hexnailGlb, asset: true, grade: { default: { cc: 0.15, ccr: 0.4, ei: 1.9, c: 0.72 } } },
};
export const GLB_IDS = Object.keys(SRC);
const READY = {};

// physical definitions by material name. c colour (sRGB), m metalness, r roughness, cc clearcoat,
// ccr clearcoat roughness, ei env intensity, irid base iridescence, sheen, an anisotropy
const DEFS = {
  // v0.21: everything has been carried through a war. Blackened, oiled, rubbed bare; gold is old and dull, never candy.
  lacquer: { c: 0x0e0d10, m: 0.75, r: 0.42, cc: 0.25, ccr: 0.3, ei: 2.0 },
  gold:    { c: 0x8a6430, m: 1, r: 0.42, ei: 2.0 },
  goldText:{ c: 0xb8894a, m: 1, r: 0.4, ei: 3.2 },          // lettering: satin so it reads against the dark steel
  crimson: { c: 0x2e040a, m: 0.2, r: 0.45, cc: 0.4, ccr: 0.25, ei: 1.3 },
  steel:   { c: 0x7c7a7c, m: 1, r: 0.36, ei: 2.3, irid: 0.12 },
  silver:  { c: 0x8e8c8c, m: 1, r: 0.38, ei: 2.3 },
  gunmetal:{ c: 0x2c2b2f, m: 1, r: 0.4, ei: 2.3, cc: 0.15, ccr: 0.3 },
  grip:    { c: 0x16080a, m: 0.0, r: 0.6, cc: 0.15, ccr: 0.4, ei: 1.0, sheen: 0.2, sheenC: 0x602028 },
  blood:   { c: 0x3a0308, m: 0.05, r: 0.24, cc: 0.8, ccr: 0.08, ei: 1.4 },
  glass:   { c: 0x4a0810, m: 0, r: 0.08, cc: 1, ccr: 0.04, ei: 2.0, op: 0.72 },
  iron:    { c: 0x2a282b, m: 1, r: 0.48, ei: 2.2, cc: 0.1, ccr: 0.4 },                       // blackened, waxed iron
  edge:    { c: 0xb4b2b0, m: 1, r: 0.22, ei: 2.8 },                                           // ground bevels
  oldgold: { c: 0xa87c3a, m: 1, r: 0.3, ei: 2.6, cc: 0.15, ccr: 0.25 },                      // signature guns: gilding that is cared for
  petal:   { c: 0x5c0510, m: 0, r: 0.46, ei: 0.8, sheen: 0.9, sheenC: 0xd02838, cc: 0.12, ccr: 0.5 },
  lily:    { c: 0x9a0814, m: 0, r: 0.4, ei: 0.8, sheen: 0.7, sheenC: 0xff4a4a, cc: 0.2, ccr: 0.4 },
  flesh:   { c: 0x3c0a0e, m: 0, r: 0.34, ei: 1.1, cc: 0.85, ccr: 0.16, sheen: 0.35, sheenC: 0xa03038 },    // raw, wet: grows into Victoria
  silk:    { c: 0x7a0612, m: 0, r: 0.55, ei: 0.8, sheen: 0.8, sheenC: 0xe04050 },
  brass:   { c: 0x7a5c34, m: 1, r: 0.42, ei: 2.1 },
  ivory:   { c: 0x9a8868, m: 0, r: 0.5, ei: 0.8, cc: 0.25, ccr: 0.35, sheen: 0.2, sheenC: 0xc0a880 },
  walnut:  { c: 0x24120b, m: 0, r: 0.5, ei: 1.0, cc: 0.4, ccr: 0.3 },
  leather: { c: 0x181011, m: 0.0, r: 0.62, ei: 0.9, cc: 0.12, ccr: 0.4, sheen: 0.25, sheenC: 0x5a4044 },
  cloth:   { c: 0x36050c, m: 0, r: 0.8, ei: 0.6, sheen: 0.5, sheenC: 0x702030 },
  rope:    { c: 0x5a4630, m: 0, r: 0.85, ei: 0.5, sheen: 0.3, sheenC: 0x908060 },
  wax:     { c: 0x4a0409, m: 0, r: 0.3, ei: 1.3, cc: 0.7, ccr: 0.2, sheen: 0.3, sheenC: 0xc03040 },
  plume:   { c: 0x0c0c12, m: 0.6, r: 0.38, ei: 2.2, cc: 0.5, ccr: 0.15, irid: 0.2 },          // raven feather steel
};
const SHINE = new Set(['glass', 'goldText', 'petal', 'lily', 'silk']);   // stay readable: no dirt on the engraving
// self-lit parts: `glow` is the emissive at level 1 (viewmodelLayer.js / vmArsenal.js drive the level per part)
const GLOWS = {
  holy:  { c: 0x1c0302, m: 0.4, r: 0.4, glow: 0xff2410, k: 0.35 },
  coal:  { c: 0x180604, m: 0, r: 0.9, glow: 0xff3a0a, k: 0.7 },
  amber: { c: 0x3a0402, m: 0.2, r: 0.1, glow: 0xff2a10, k: 0.3, cc: 1, rim: 1 },
  ruby:  { c: 0x4a0208, m: 0.1, r: 0.08, glow: 0xff1420, k: 0.25, cc: 1 },
  storm: { c: 0x200404, m: 0, r: 0.4, glow: 0xff5a3a, k: 2.2, basic: 1 },
  flame: { c: 0x200804, m: 0, r: 1, glow: 0xff7a28, k: 2, basic: 1 },
};
function defMaterial(name, env, ao, nrm) {
  const d = DEFS[name]; if (!d) return null;
  const m = new THREE.MeshPhysicalMaterial({
    name, color: d.c, metalness: d.m, roughness: d.r, envMap: env, envMapIntensity: d.ei,
    aoMap: ao ?? null, aoMapIntensity: 1, normalMap: nrm ?? null, normalScale: new THREE.Vector2(1, 1),
    clearcoat: d.cc ?? 0, clearcoatRoughness: d.ccr ?? 0,
  });
  if (d.irid) { m.iridescence = d.irid; m.iridescenceIOR = 1.7; m.iridescenceThicknessMinimum = 180; m.iridescenceThicknessMaximum = 420; }
  if (d.sheen) { m.sheen = d.sheen; m.sheenColor = new THREE.Color(d.sheenC); m.sheenRoughness = 0.35; }
  if (d.op) { m.transparent = true; m.opacity = d.op; }
  return m;
}
const finish = (blade) => (blade ? { axis: 'y', from: 0.05, to: 0.6, blood: 1.15 } : { axis: 'z', blood: 0, grime: 0.22, wear: 0.55, scratch: 0.45 });   // guns stay clean: rubbed edges and hair scratches only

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
  for (const name of Object.keys(DEFS)) { const m = mats[name] = defMaterial(name, env, ao, nrm); if (!SHINE.has(name)) noirFinish(m, finish(src.blade)); }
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
  const loader = gltfLoader().setMeshoptDecoder(MeshoptDecoder);
  MeshoptDecoder.ready.then(() => {
    for (const id of GLB_IDS) {
      assetBuffer(SRC[id].glb).then((buf) => loader.parse(buf, '', (gltf) => {
        if (SRC[id].asset) { READY[id] = assetTemplate(gltf, SRC[id], env); onReady?.(id); return; }
        const set = makeMats(SRC[id], env); restPositions(gltf.scene);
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
  if (src.cut) { const old = []; gltf.scene.traverse((o) => { if (o.isMesh && o.material.name === 'goldText') old.push(o); }); for (const o of old) o.removeFromParent(); }   // the raised letters of the model
  restPositions(gltf.scene);
  gltf.scene.traverse((o) => {
    if (!o.isMesh) return;
    const m0 = o.material;
    if (!made.has(m0) && !m0.map && GLOWS[m0.name]) {
      const d = GLOWS[m0.name]; made.set(m0, d.basic ? new THREE.MeshBasicMaterial({ name: m0.name, color: new THREE.Color(d.glow).multiplyScalar(d.k) })
        : new THREE.MeshPhysicalMaterial({ name: m0.name, color: d.c, metalness: d.m, roughness: d.r, envMap: env, emissive: d.glow, emissiveIntensity: d.k }));
    }
    if (!made.has(m0) && !m0.map && m0.name === 'ember') made.set(m0, new THREE.MeshStandardMaterial({ name: 'ember', color: 0x050203, roughness: 0.7, emissive: 0xff2408, emissiveIntensity: 0.1 }));
    if (!made.has(m0) && !m0.map && DEFS[m0.name]) { const m = defMaterial(m0.name, env); made.set(m0, SHINE.has(m0.name) ? m : noirFinish(m, finish(src.blade))); }
    if (!made.has(m0)) {
      const g = { ...src.grade?.default, ...src.grade?.[m0.name] };
      const m = new THREE.MeshPhysicalMaterial({ name: m0.name, map: m0.map, normalMap: m0.normalMap, normalScale: m0.normalScale,
        metalnessMap: m0.metalnessMap, roughnessMap: m0.roughnessMap, metalness: m0.metalness, roughness: Math.min(1, m0.roughness * (g.r ?? 1)),
        aoMap: m0.aoMap, color: m0.color.clone().multiplyScalar(g.c ?? 1), envMap: env, envMapIntensity: (g.ei ?? 1.5) * 1.35,
        clearcoat: g.cc ?? 0, clearcoatRoughness: g.ccr ?? 0.2, side: m0.side, alphaTest: m0.alphaTest });
      if (m0.emissiveMap && !g.e) { m.emissive = new THREE.Color(1, 1, 1); m.emissiveMap = m0.emissiveMap; m.emissiveIntensity = 0.9; }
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
      made.set(m0, noirFinish(m, { ...finish(src.blade), ...src.finish }));
      if (src.cut) carve(m, src.cut);   // its name is cut into the flank (vmEngrave.js)
    }
    o.material = made.get(m0);
    o.frustumCulled = false;
    tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
  });
  const hot = [...made.values()].find((m) => m.name === 'ember');
  return { scene: gltf.scene, set: { mats: Object.fromEntries([...made.values()].map((m) => [m.name, m])), update(t, heat) { if (hot) hot.emissiveIntensity = 0.08 + 2.2 * heat * heat; } }, tris };
}

/** Parsed template for id ({ scene, set, tris }) or null while it is still loading. */
export function glbTemplate(id) { return READY[id] ?? null; }
