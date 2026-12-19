// Photo-scanned CC0 PBR sets (Poly Haven, see src/assets/tex/LICENSES.md; rebuilt by tools/fetch-textures.mjs).
// Every set is albedo (sRGB) + OpenGL normal + ARM (R = AO, G = roughness). Textures are shared by all materials
// of a set (one GPU upload each) and tile in WORLD METRES: texture.repeat = 1 / metres-per-tile, so geometry UVs
// must be in metres too — or let the material project them from world space (worldUV, see below).
import * as THREE from 'three';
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

// [albedo, normal, arm, metres per texture tile]
const SETS = {
  floor: [floorAlb, floorNrm, floorArm, 4.5],   // large_grey_tiles: ~3×3 slabs per tile → ~1.5 m flagstones
  wall: [wallAlb, wallNrm, wallArm, 5.6],       // rock_wall_08: rough granite rubble courses
  slab: [slabAlb, slabNrm, slabArm, 3.0],       // medieval_blocks_03: dressed ashlar for daises / platforms / cover
  wood: [woodAlb, woodNrm, woodArm, 2.4],       // rough_wood (grain rotated along U)
};

const cache = {};
const loader = new THREE.TextureLoader();
function load(url, srgb, metres) {
  const t = loader.load(url);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / metres, 1 / metres);
  t.anisotropy = 16;   // clamped to the GPU maximum by three.js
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
export function pbrMaterial(name, { color = 0xffffff, worldUV = false, breakup = 0, normalScale = 1, aoMapIntensity = 1, roughness = 1, flatShading = false, envMapIntensity = 1 } = {}) {
  const t = pbrTextures(name);
  const m = new THREE.MeshStandardMaterial({
    map: t.map, normalMap: t.normalMap, normalScale: new THREE.Vector2(normalScale, normalScale),
    roughnessMap: t.arm, aoMap: t.arm, aoMapIntensity, color, roughness, metalness: 0, flatShading, envMapIntensity,
  });
  if (worldUV || breakup) {
    m.onBeforeCompile = (sh) => {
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
    m.customProgramCacheKey = () => `pbr:${worldUV ? 1 : 0}:${breakup}`;
  }
  return m;
}

// Multiply a geometry's UVs (e.g. to put them in metres for pbrMaterial without worldUV).
export function scaleUV(geo, su, sv) {
  const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  return geo;
}
