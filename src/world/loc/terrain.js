// Outdoor relief for the box/cylinder collision world: a hill is a smooth lathe mound (visual) over a stack of
// concentric cylinder tiers 0.25 m apart (walkable — under the 0.55 m step, so players, mobs and bosses climb it).
// The tiers are fitted so the visible surface stays within ±0.13 m of where feet stand.
import * as THREE from 'three';
import { M } from './kit.js';
import { canvas, fbm, tex } from './art.js';
import { makeRng } from '../../core/rng.js';

const TIER = 0.25;
// cosine profile: height at radius ρ, and the radius at which the mound is y high
const hAt = (r, h, rho) => (rho >= r ? 0 : h * (0.5 + 0.5 * Math.cos(Math.PI * rho / r)));
const rAt = (r, h, y) => (r / Math.PI) * Math.acos(Math.max(-1, Math.min(1, 2 * y / h - 1)));

export function hill(kit, mat, cx, cz, r, h, { seg = 28, rings = 12, wobble = 0.05, seed = 0 } = {}) {
  const pts = [];
  for (let i = 0; i <= rings; i++) { const rho = r * (1 - i / rings) * 1.04; pts.push(new THREE.Vector2(Math.max(0.001, rho), hAt(r, h, rho))); }
  const g = new THREE.LatheGeometry(pts, seg);
  // break the perfect circle a little (kept small so the tiers still fit)
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 + wobble * Math.sin(a * 3 + seed) + wobble * 0.6 * Math.sin(a * 5 + seed * 2.3);
    p.setX(i, x * k); p.setZ(i, z * k);
  }
  g.computeVertexNormals();
  kit.add(mat, g, M(cx, 0, cz)); g.dispose();
  const n = Math.floor(h / TIER);
  for (let i = 1; i <= n; i++) { const top = i * TIER, rr = rAt(r, h, top - TIER / 2) * (1 - wobble * 1.6); if (rr > 0.4) kit.cyl(cx, cz, rr, top); }
  kit.occupy(cx, cz, r * 0.6);
  return (x, z) => hAt(r, h, Math.hypot(x - cx, z - cz) / (1 - wobble * 1.6));   // surface height (for placing props)
}

// A ring of broken cliff blocks along the border (rubble walls the world edge hides behind)
export function cliffs(kit, mat, H, rng, { hMin = 7, hMax = 16, step = 5 } = {}) {
  const rock = new THREE.DodecahedronGeometry(1, 0);
  for (const side of [0, 1, 2, 3]) for (let t = -H - 4; t <= H + 4; t += step * rng.range(0.7, 1.2)) {
    const inset = rng.range(-1, 2.5), x = side < 2 ? t : (side === 2 ? -H - inset : H + inset), z = side < 2 ? (side === 0 ? -H - inset : H + inset) : t;
    const hh = rng.range(hMin, hMax), w = rng.range(4, 8);
    kit.add(mat, rock, M(x, hh * 0.35, z, rng.next() * 6, w, hh, rng.range(3.5, 6), rng.range(-0.2, 0.2), rng.range(-0.2, 0.2)));
    if (rng.next() < 0.5) kit.add(mat, rock, M(x + rng.range(-3, 3), 0.6, z + rng.range(-3, 3), rng.next() * 6, rng.range(1.2, 2.5), rng.range(0.8, 1.6), rng.range(1.2, 2.5)));
  }
  rock.dispose();
}

// Forest floor: packed earth, leaf litter, pale twigs, tufts of dead grass. World-planar UVs (any mesh: plain or
// hill), two scales mixed so it never reads as a tile, bump from the same height field.
export function earthMaterial(kit, { dirt = [58, 44, 32], litter = [96, 60, 30], grass = [92, 84, 48], seed = 7, scale = 0.22 } = {}) {
  const S = 512, rng = makeRng(seed), N = fbm(S, S, 6, 5, rng), N2 = fbm(S, S, 24, 3, rng);
  const [c, x] = canvas(S), img = x.createImageData(S, S), d = img.data, [hc, hx] = canvas(S), himg = hx.createImageData(S, S), hd = himg.data;
  for (let i = 0; i < S * S; i++) {
    const n = N[i], m = N2[i], leaf = Math.max(0, Math.min(1, (m - 0.52) * 6)), k = 0.55 + n * 0.8;
    let r = dirt[0] * k, g = dirt[1] * k, b = dirt[2] * k;
    r += (litter[0] - r) * leaf * 0.8; g += (litter[1] - g) * leaf * 0.8; b += (litter[2] - b) * leaf * 0.8;
    d.set([r, g, b, 255], i * 4); const h = 90 + n * 120 + leaf * 50; hd.set([h, h, h, 255], i * 4);
  }
  x.putImageData(img, 0, 0); hx.putImageData(himg, 0, 0);
  const wrap = (ctx, f) => { for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) { ctx.save(); ctx.translate(dx, dy); f(ctx); ctx.restore(); } };
  // twigs + stones (also into the height map)
  for (let k = 0; k < 260; k++) {
    const px = rng.next() * S, py = rng.next() * S, a = rng.next() * 6.28, L = rng.range(4, 16), w = rng.range(0.8, 2);
    const twig = (ctx, col) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + Math.cos(a) * L, py + Math.sin(a) * L); ctx.stroke(); };
    wrap(x, (ctx) => twig(ctx, `rgba(${150 + rng.int(0, 40)},${120 + rng.int(0, 30)},90,0.55)`)); wrap(hx, (ctx) => twig(ctx, 'rgba(255,255,255,0.6)'));
  }
  for (let k = 0; k < 90; k++) {
    const px = rng.next() * S, py = rng.next() * S, r = rng.range(1.5, 5);
    wrap(x, (ctx) => { ctx.fillStyle = `rgba(${110 + rng.int(0, 30)},${104 + rng.int(0, 30)},${96 + rng.int(0, 20)},0.8)`; ctx.beginPath(); ctx.ellipse(px, py, r, r * 0.7, rng.next() * 3, 0, 6.28); ctx.fill(); });
    wrap(hx, (ctx) => { ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.ellipse(px, py, r, r * 0.7, 0, 0, 6.28); ctx.fill(); });
  }
  // dead grass tufts
  for (let k = 0; k < 140; k++) {
    const px = rng.next() * S, py = rng.next() * S;
    for (let b = 0; b < 7; b++) { const a = -Math.PI / 2 + rng.range(-0.9, 0.9), L = rng.range(3, 9);
      wrap(x, (ctx) => { ctx.strokeStyle = `rgba(${grass[0] + rng.int(-10, 25)},${grass[1] + rng.int(-10, 20)},${grass[2]},0.75)`; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + Math.cos(a) * L, py + Math.sin(a) * L); ctx.stroke(); }); }
  }
  const map = kit.tex(tex(c, { repeat: true })), bump = kit.tex(tex(hc, { srgb: false, repeat: true }));
  const m = new THREE.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 2.2, roughness: 0.95 });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp_;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWp_ = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <uv_pars_fragment>', 'varying vec3 vWp_; vec2 vMapUv; vec2 vBumpMapUv;')
      .replace('void main() {', `void main() {\n vMapUv = vWp_.xz * ${scale.toFixed(3)}; vBumpMapUv = vMapUv;`)
      .replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb *= 0.7 + 0.6 * texture2D( map, vMapUv * 0.123 + 0.37 ).g * 2.2;');
  };
  m.customProgramCacheKey = () => 'earth' + scale;
  return m;
}

// Deep snow: world-planar, no UVs needed (plain, hills, drifts, roofs). Wind ripples and soft dunes perturb the normal,
// hollows go blue, crests catch the moon, ice crystals glitter as the camera moves.
export function snowMaterial({ color = 0x93a2bd, shade = 0x4c5f8a, sparkle = 1 } = {}) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.62 }), sc = new THREE.Color(shade);
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uShade = { value: sc };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSn_;').replace('#include <project_vertex>', /* glsl */`#include <project_vertex>
      { vec4 p_ = vec4( transformed, 1.0 );
        #ifdef USE_INSTANCING
          p_ = instanceMatrix * p_;
        #endif
        vSn_ = ( modelMatrix * p_ ).xyz; }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', /* glsl */`#include <common>
      varying vec3 vSn_; uniform vec3 uShade;
      float sH_( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
      float sN_( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( sH_( i ), sH_( i + vec2( 1, 0 ) ), f.x ), mix( sH_( i + vec2( 0, 1 ) ), sH_( i + vec2( 1, 1 ) ), f.x ), f.y ); }
      float sF_( vec2 p ) { float w = sN_( p * 0.23 ); return w * 0.9 + sN_( p * 0.8 + 3.7 ) * 0.38 + sN_( vec2( p.x * 0.9 + p.y * 0.5, ( p.y - p.x * 0.35 ) * 3.1 ) + w * 3.0 ) * 0.17 + sN_( p * 6.5 ) * 0.045; }`)
      .replace('#include <map_fragment>', /* glsl */`#include <map_fragment>
      vec2 sP_ = vSn_.xz + vSn_.y * vec2( 0.37, 0.61 ); float sD_ = length( vViewPosition ), sE_ = 0.05 + sD_ * 0.003;
      float s0_ = sF_( sP_ ), sx_ = sF_( sP_ + vec2( sE_, 0.0 ) ), sz_ = sF_( sP_ + vec2( 0.0, sE_ ) );
      diffuseColor.rgb = mix( uShade, diffuseColor.rgb, smoothstep( 0.35, 0.95, s0_ ) );`)
      .replace('#include <normal_fragment_maps>', /* glsl */`#include <normal_fragment_maps>
      { vec3 g_ = vec3( s0_ - sx_, 0.0, s0_ - sz_ ) / sE_ * 0.42 / ( 1.0 + sD_ * 0.02 ); normal = normalize( normal + ( viewMatrix * vec4( g_, 0.0 ) ).xyz ); }`)
      .replace('#include <opaque_fragment>', /* glsl */`#include <opaque_fragment>
      { vec2 c_ = floor( vSn_.xz * 26.0 ); float r_ = sH_( c_ ), t_ = sH_( c_ + floor( cameraPosition.xz * 2.2 ) + 7.0 );
        gl_FragColor.rgb += vec3( 0.75, 0.88, 1.0 ) * step( 0.985, r_ ) * step( 0.72, t_ ) * smoothstep( 16.0, 2.0, sD_ ) * ${sparkle.toFixed(2)} * smoothstep( 0.45, 0.1, length( fract( vSn_.xz * 26.0 ) - 0.5 ) ) * 0.55; }`);
  };
  m.customProgramCacheKey = () => 'snow' + sparkle;
  return m;
}
