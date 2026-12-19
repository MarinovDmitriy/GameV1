// Photo-scanned CC0 PBR sets (Poly Haven, see src/assets/tex/LICENSES.md; rebuilt by tools/fetch-textures.mjs).
// Every set is albedo (sRGB) + OpenGL normal + ARM (R = AO, G = roughness). Textures are shared by all materials
// of a set (one GPU upload each) and tile in WORLD METRES: texture.repeat = 1 / metres-per-tile, so geometry UVs
// must be in metres too — or let the material project them from world space (worldUV, see below).
import * as THREE from 'three';
import { assetUrl } from '../core/assets.js';
import { GFX } from '../core/gfx.js';
import floorAlb from '../assets/tex/floor_alb.webp';
import floorNrm from '../assets/tex/floor_nrm.webp';
import floorArm from '../assets/tex/floor_arm.webp';
import wallAlb from '../assets/tex/wall_alb.webp';
import wallNrm from '../assets/tex/wall_nrm.webp';
import wallArm from '../assets/tex/wall_arm.webp';
import slabAlb from '../assets/tex/slab_alb.webp';
import slabNrm from '../assets/tex/slab_nrm.webp';
import slabArm from '../assets/tex/slab_arm.webp';
import woodAlb from '../assets/tex/wood_alb.webp';
import woodNrm from '../assets/tex/wood_nrm.webp';
import woodArm from '../assets/tex/wood_arm.webp';
import cloifAlb from '../assets/tex/cloif_alb.webp';
import cloifNrm from '../assets/tex/cloif_nrm.webp';
import cloifArm from '../assets/tex/cloif_arm.webp';
import brickAlb from '../assets/tex/brick_alb.webp';
import brickNrm from '../assets/tex/brick_nrm.webp';
import brickArm from '../assets/tex/brick_arm.webp';
import marbAlb from '../assets/tex/marb_alb.webp';
import marbNrm from '../assets/tex/marb_nrm.webp';
import marbArm from '../assets/tex/marb_arm.webp';
import mossAlb from '../assets/tex/moss_alb.webp';
import mossNrm from '../assets/tex/moss_nrm.webp';
import mossArm from '../assets/tex/moss_arm.webp';
import slateAlb from '../assets/tex/slate_alb.webp';
import slateNrm from '../assets/tex/slate_nrm.webp';
import slateArm from '../assets/tex/slate_arm.webp';

// [albedo, normal, arm, metres per texture tile]
const SETS = {
  floor: [floorAlb, floorNrm, floorArm, 4.5],   // large_grey_tiles: ~3×3 slabs per tile → ~1.5 m flagstones
  wall: [wallAlb, wallNrm, wallArm, 5.6],       // rock_wall_08: rough granite rubble courses
  slab: [slabAlb, slabNrm, slabArm, 3.0],       // medieval_blocks_03: dressed ashlar for daises / platforms / cover
  wood: [woodAlb, woodNrm, woodArm, 2.4],       // rough_wood (grain rotated along U)
  cloif: [cloifAlb, cloifNrm, cloifArm, 4.0],   // monastery_stone_floor: irregular flagstones (cloister)
  brick: [brickAlb, brickNrm, brickArm, 3.2],   // church_bricks_03 (cathedral walls)
  marb: [marbAlb, marbNrm, marbArm, 6.0],       // checkered_pavement_tiles: 0.6 m checks (cathedral floor)
  moss: [mossAlb, mossNrm, mossArm, 3.2],       // mossy_cobblestone (ossuary floor)
  slate: [slateAlb, slateNrm, slateArm, 4.0],   // castle_wall_slates (cloister / ossuary masonry)
};

const cache = {};
const loader = new THREE.TextureLoader();
function load(url, srgb, metres) {
  const t = loader.load(assetUrl(url));
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / metres, 1 / metres);
  t.anisotropy = GFX.aniso ?? 8;   // Settings → Graphics; clamped to the GPU maximum by three.js
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
export function pbrTextures(name) {
  if (!cache[name]) { const [a, n, r, m] = SETS[name]; cache[name] = { map: load(a, true, m), normalMap: load(n, false, m), arm: load(r, false, m) }; }
  return cache[name];
}

// MeshStandardMaterial for a set.
//  worldUV: project UVs from world position along the dominant axis of the world normal (box mapping).
//           Works for anything with flat faces (boxes, instanced or not, planes, flat-shaded polyhedra);
//           smooth curved meshes should keep their own metre UVs.
//  breakup: low-frequency world-space value noise that darkens/lightens the albedo to hide tiling on large areas.
//  overlay: { type: 'snow' | 'soot' | 'wet', amount = 1 } — world-space weathering (location looks): snow settles on
//           up-facing surfaces and drifts against wall feet, soot chars + glowing ember cracks on floors, wet darkens
//           and polishes puddles (specular glints from torches) and grows moss on wall feet.
export function pbrMaterial(name, { color = 0xffffff, worldUV = false, breakup = 0, normalScale = 1, aoMapIntensity = 1, roughness = 1, flatShading = false, envMapIntensity = 1, overlay = null } = {}) {
  const t = pbrTextures(name);
  const m = new THREE.MeshStandardMaterial({
    map: t.map, normalMap: t.normalMap, normalScale: new THREE.Vector2(normalScale, normalScale),
    roughnessMap: t.arm, aoMap: t.arm, aoMapIntensity, color, roughness, metalness: 0, flatShading, envMapIntensity,
  });
  if (worldUV || breakup || overlay) {
    m.onBeforeCompile = (sh) => {
      if (overlay) applyOverlay(sh, overlay);
      if (worldUV) {
        sh.vertexShader = sh.vertexShader.replace('#include <uv_vertex>', /* glsl */`
          vec4 wPos_ = vec4( position, 1.0 ); vec3 wNrm_ = normal;
          #ifdef USE_INSTANCING
            wPos_ = instanceMatrix * wPos_; wNrm_ = mat3( instanceMatrix ) * wNrm_;
          #endif
          wPos_ = modelMatrix * wPos_; wNrm_ = abs( normalize( mat3( modelMatrix ) * wNrm_ ) );
          vec2 wUv_ = wNrm_.y >= max( wNrm_.x, wNrm_.z ) ? wPos_.xz : ( wNrm_.x >= wNrm_.z ? vec2( wPos_.z, wPos_.y ) : wPos_.xy );
          #undef MAP_UV
          #define MAP_UV wUv_
          #undef NORMALMAP_UV
          #define NORMALMAP_UV wUv_
          #undef ROUGHNESSMAP_UV
          #define ROUGHNESSMAP_UV wUv_
          #undef AOMAP_UV
          #define AOMAP_UV wUv_
          #include <uv_vertex>`);
      }
      if (breakup) {
        sh.fragmentShader = sh.fragmentShader
          .replace('#include <common>', /* glsl */`#include <common>
            float bkHash_( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
            float bkNoise_( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f );
              return mix( mix( bkHash_( i ), bkHash_( i + vec2( 1, 0 ) ), f.x ), mix( bkHash_( i + vec2( 0, 1 ) ), bkHash_( i + vec2( 1, 1 ) ), f.x ), f.y ); }`)
          .replace('#include <map_fragment>', /* glsl */`#include <map_fragment>
            #ifdef USE_MAP
              { vec2 q = vMapUv; float n = bkNoise_( q * 0.37 ) * 0.6 + bkNoise_( q * 1.3 + 17.0 ) * 0.4;
                diffuseColor.rgb *= 1.0 + ( n - 0.5 ) * ${(breakup * 2).toFixed(3)}; }
            #endif`);
      }
    };
    m.customProgramCacheKey = () => `pbr:${worldUV ? 1 : 0}:${breakup}:${overlay ? overlay.type + (overlay.amount ?? 1) : ''}`;
  }
  return m;
}

// Multiply a geometry's UVs (e.g. to put them in metres for pbrMaterial without worldUV).
export function scaleUV(geo, su, sv) {
  const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  return geo;
}

// ---- world-space weathering overlays (see pbrMaterial)
const OVL_NOISE = /* glsl */`
  varying vec3 vOvlP_; varying vec3 vOvlN_;
  float ovH_( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
  float ovN_( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f );
    return mix( mix( ovH_( i ), ovH_( i + vec2( 1, 0 ) ), f.x ), mix( ovH_( i + vec2( 0, 1 ) ), ovH_( i + vec2( 1, 1 ) ), f.x ), f.y ); }
  float ovF_( vec2 p ) { return ovN_( p ) * 0.55 + ovN_( p * 2.1 + 7.3 ) * 0.3 + ovN_( p * 4.7 + 3.1 ) * 0.15; }`;
export function applyOverlay(sh, { type, amount = 1 }) {
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vOvlP_; varying vec3 vOvlN_;')
    .replace('#include <project_vertex>', /* glsl */`#include <project_vertex>
      { vec4 p_ = vec4( transformed, 1.0 ); vec3 n_ = objectNormal;
        #ifdef USE_INSTANCING
          p_ = instanceMatrix * p_; n_ = mat3( instanceMatrix ) * n_;
        #endif
        vOvlP_ = ( modelMatrix * p_ ).xyz; vOvlN_ = normalize( mat3( modelMatrix ) * n_ ); }`);
  const A = amount.toFixed(3);
  let frag = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + OVL_NOISE);
  if (type === 'snow') {
    frag = frag.replace('#include <map_fragment>', /* glsl */`#include <map_fragment>
      float snowK_ = 0.0;
      { vec3 n = normalize( vOvlN_ ); float f = ovF_( vOvlP_.xz * 0.11 ), g = ovN_( vOvlP_.xz * 1.7 );
        float up = smoothstep( 0.35, 0.9, n.y ) * smoothstep( 0.42, 0.62, f * 0.85 + g * 0.2 + n.y * 0.12 );
        float drift = ( 1.0 - smoothstep( 0.0, 0.25 + f * 1.1, vOvlP_.y ) ) * smoothstep( 0.2, 0.0, abs( n.y ) ) * smoothstep( 0.3, 0.55, f );
        snowK_ = clamp( max( up, drift ), 0.0, 1.0 ) * ${A};
        vec3 snowC = mix( vec3( 0.34, 0.38, 0.47 ), vec3( 0.45, 0.5, 0.6 ), g );
        diffuseColor.rgb = mix( diffuseColor.rgb, snowC, snowK_ ); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix( roughnessFactor, 0.55, snowK_ );')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = normalize( mix( normal, nonPerturbedNormal, snowK_ * 0.85 ) );');
  } else if (type === 'soot') {
    frag = frag.replace('#include <map_fragment>', /* glsl */`#include <map_fragment>
      float sootK_ = 0.0, emberK_ = 0.0;
      { vec3 n = normalize( vOvlN_ ); float f = ovF_( vOvlP_.xz * 0.07 + vOvlP_.y * 0.05 ), g = ovN_( vOvlP_.xz * 0.9 + vOvlP_.y * 0.7 );
        sootK_ = smoothstep( 0.32, 0.72, f * 0.8 + g * 0.3 ) * ${A};
        diffuseColor.rgb *= mix( 1.0, 0.22, sootK_ );
        if ( n.y > 0.8 ) { float r = 1.0 - abs( ovN_( vOvlP_.xz * 0.35 ) * 2.0 - 1.0 ), r2 = 1.0 - abs( ovN_( vOvlP_.xz * 0.8 + 11.0 ) * 2.0 - 1.0 );
          emberK_ = ( smoothstep( 0.982, 0.998, r ) + smoothstep( 0.985, 0.998, r2 ) * 0.6 ) * smoothstep( 0.62, 0.85, f ) * ${A}; } }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3( 1.0, 0.3, 0.05 ) * emberK_ * 1.6;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix( roughnessFactor, 1.0, sootK_ );');
  } else if (type === 'wet') {
    frag = frag.replace('#include <map_fragment>', /* glsl */`#include <map_fragment>
      float wetK_ = 0.0;
      { vec3 n = normalize( vOvlN_ ); float f = ovF_( vOvlP_.xz * 0.09 );
        float pud = smoothstep( 0.45, 0.62, f ) * smoothstep( 0.6, 0.95, n.y );
        float moss = ( 1.0 - smoothstep( 0.0, 0.6 + f * 2.2, vOvlP_.y ) ) * smoothstep( 0.5, 0.1, abs( n.y ) );
        wetK_ = pud * ${A};
        diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( 0.55, 0.85, 0.6 ) * 0.7, moss * ${A} );
        diffuseColor.rgb *= 1.0 - 0.5 * wetK_; }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix( roughnessFactor, 0.12, wetK_ );')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = normalize( mix( normal, nonPerturbedNormal, wetK_ * 0.9 ) );');
  }
  sh.fragmentShader = frag;
}
