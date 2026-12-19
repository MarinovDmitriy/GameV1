// Blender-built weapon viewmodels (tools/blender/*.py): GLB (meshopt + quantized) and baked AO and
// relief-normal textures, all inlined by esbuild. Parsed once at startup; until a model is parsed the
// procedural viewmodel from viewmodels.js stands in (the layer swaps it when onReady fires).
// Materials are rebuilt by name as noir physical materials: clearcoated black lacquer, mirror
// chrome and silver, polished gold, candy crimson, a heat-tinted iridescent barrel steel, and
// "ember" for the faint glow at the bottom of engraved recesses and runes (a slow pulse travels along it).
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import victoriaGlb from '../assets/weapons/victoria.glb';
import victoriaAo from '../assets/weapons/victoria_ao.webp';
import victoriaNrm from '../assets/weapons/victoria_nrm.webp';
import sayonaraGlb from '../assets/weapons/sayonara.glb';
import sayonaraAo from '../assets/weapons/sayonara_ao.webp';
import sayonaraNrm from '../assets/weapons/sayonara_nrm.webp';

const SRC = {
  victoria: { glb: victoriaGlb, ao: victoriaAo, nrm: victoriaNrm },
  sayonara: { glb: sayonaraGlb, ao: sayonaraAo, nrm: sayonaraNrm },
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
};

function b64buf(s) {
  const bin = atob(s), n = bin.length, a = new Uint8Array(n);
  for (let i = 0; i < n; i++) a[i] = bin.charCodeAt(i);
  return a.buffer;
}
function tex(url, srgb) {
  const t = new THREE.TextureLoader().load(url);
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
      loader.parse(b64buf(SRC[id].glb), '', (gltf) => {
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
      }, (e) => console.warn('weapon glb', id, e));
    }
  });
}

/** Parsed template for id ({ scene, set, tris }) or null while it is still loading. */
export function glbTemplate(id) { return READY[id] ?? null; }
