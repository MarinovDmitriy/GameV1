// One hand on every weapon (v0.21): the finish that makes a gun look used, not moulded. Added on top of any physical material:
//   worn edges    bare metal where the surface turns (curvature from screen-space derivatives, no baking)
//   scratches     hair lines and nicks that catch the light
//   grime         uneven sheen: broad smudges change the roughness, dirt sits on the wood and in the recesses
//   blood         blades only: dried splatter, thickest toward the business end; more of it the more you kill (NOIR.blood)
// Everything is laid by the rest position of the vertex (attribute aP, weapon space), so parts that move carry their dirt along.
import * as THREE from 'three';
import { assetUrl } from '../core/assets.js';
import grungeUrl from '../assets/weapons/grunge.webp';

export const NOIR = { blood: { value: 0.5 }, tex: { value: null } };
let fresh = 0;
/** A kill: the weapon gets wetter; dries slowly in tickBlood. */
export function bloodyKill(k = 0.05) { fresh = Math.min(1, fresh + k); }
export function tickBlood(dt) {
  fresh = Math.max(0, fresh - dt * 0.012);
  NOIR.blood.value += (0.5 + 0.5 * fresh - NOIR.blood.value) * Math.min(1, dt * 1.5);
}

function grunge() {
  if (!NOIR.tex.value && typeof document !== 'undefined') {
    const t = NOIR.tex.value = new THREE.TextureLoader().load(assetUrl(grungeUrl)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  }
  return NOIR.tex;
}

/** The shared worn-surface texture (r smudges, g scratches, b clouds). */
export const grungeTexture = () => grunge().value;

/** Bake the rest position (root space) of every mesh into attribute aP. fwd = which way the business end lies: 'z' guns (-Z), 'y' blades (+Y). */
export function restPositions(root) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), m = new THREE.Matrix4(), v = new THREE.Vector3();
  root.traverse((o) => {
    if (!o.isMesh || o.geometry.attributes.aP) return;
    const p = o.geometry.attributes.position, a = new Float32Array(p.count * 3); m.multiplyMatrices(inv, o.matrixWorld);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); a[i * 3] = v.x; a[i * 3 + 1] = v.y; a[i * 3 + 2] = v.z; }
    o.geometry.setAttribute('aP', new THREE.BufferAttribute(a, 3));
  });
}

/** Lay the finish over a material. o: wear, scratch, grime, blood (0..1 each), axis 'z' | 'y', from/to = where the blood fades in along the axis. */
export function noirFinish(m, o = {}) {
  const { wear = 0.8, scratch = 0.7, grime = 0.8, blood = 1, axis = 'z', from = 0.02, to = 0.5 } = o, prev = m.onBeforeCompile, key = `noir-${wear}-${scratch}-${grime}-${blood}-${axis}-${from}-${to}`;
  const prevKey = m.customProgramCacheKey.call(m);
  m.onBeforeCompile = (sh, r) => {
    prev?.call(m, sh, r);
    sh.uniforms.uGrunge = grunge(); sh.uniforms.uBlood = NOIR.blood;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aP; varying vec3 vNP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvNP = aP;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D uGrunge; uniform float uBlood; varying vec3 vNP;`)
      .replace('#include <normal_fragment_begin>', `
      float nBlood = 0.0;
      {
        vec3 nn = normalize(vNormal), dx = dFdx(vNP), dy = dFdy(vNP), fn = abs(normalize(cross(dx, dy) + 1e-9));
        vec3 w = pow(fn, vec3(4.0)); w /= w.x + w.y + w.z;
        vec3 g = texture2D(uGrunge, vNP.zy * 4.2).rgb * w.x + texture2D(uGrunge, vNP.zx * 4.2 + 0.31).rgb * w.y + texture2D(uGrunge, vNP.xy * 4.2 + 0.67).rgb * w.z;
        float cl = texture2D(uGrunge, vNP.zy * 1.1 + vNP.xx * 0.7).b, metal = smoothstep(0.3, 0.8, metalnessFactor);
        // edges: the normal turns fast over a short way
        float curv = length(fwidth(nn)) / (length(fwidth(vNP)) + 1e-5);
        float edge = smoothstep(90.0, 420.0, curv) * smoothstep(0.25, 0.7, g.b + 0.35 * cl) * ${wear.toFixed(3)};
        float scr = g.g * smoothstep(0.35, 0.75, cl) * ${scratch.toFixed(3)};
        float bare = clamp(max(edge, scr * 0.8), 0.0, 1.0);
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(diffuseColor.rgb * 1.7 + 0.015, vec3(0.42, 0.40, 0.39), metal), bare * 0.75);
        roughnessFactor = mix(roughnessFactor, 0.34, bare * 0.6);
        // smudges and dirt
        float dirt = smoothstep(0.42, 0.85, cl * 0.6 + g.b * 0.55) * ${grime.toFixed(3)};
        diffuseColor.rgb *= 1.0 - 0.45 * dirt; roughnessFactor = clamp(roughnessFactor + (g.b - 0.45) * 0.42 * ${grime.toFixed(3)} + 0.16 * dirt, 0.08, 1.0);
        // blood: height field cut by a threshold that drops toward the business end and with every kill
        float along = smoothstep(${from.toFixed(3)}, ${to.toFixed(3)}, ${axis === 'y' ? 'vNP.y' : '-vNP.z'});
        float amt = ${blood.toFixed(3)} * uBlood * (0.35 + 0.65 * along) * (0.55 + 0.9 * cl);
        vec3 fine = texture2D(uGrunge, vNP.zy * 13.0 + vNP.xx * 9.0 + 0.13).rgb;                 // torn borders, fine spray round the big stains
        float h = max(g.r + (fine.b - 0.5) * 0.7 - (1.0 - 0.95 * clamp(amt, 0.0, 1.0)), (fine.r + (g.b - 0.5) * 0.5) - (1.12 - 0.75 * clamp(amt, 0.0, 1.0)));
        nBlood = smoothstep(0.0, 0.16, h);
        float thick = smoothstep(0.02, 0.45, h);
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.10, 0.007, 0.006), vec3(0.045, 0.002, 0.003), thick), nBlood * 0.94);
        roughnessFactor = mix(roughnessFactor, mix(0.5, 0.16, thick), nBlood); metalnessFactor *= 1.0 - nBlood;
      }
      #include <normal_fragment_begin>`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance *= 1.0 - 0.85 * nBlood;');
  };
  m.customProgramCacheKey = () => key + prevKey;
  return m;
}
