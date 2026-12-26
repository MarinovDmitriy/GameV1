// The place and the creatures drawn small, everything else drawn sharp. Settings → Graphics → Map & Monsters: Resolution.
//   1. the world (layer 0) goes into a small picture of its own, colour and depth;
//   2. that picture is stretched over the screen, a little sharpened, and its depth is written into the depth of the screen;
//   3. the effects (everything under `fx`, layer 1) are drawn over it at full size and are still hidden by the walls;
//   4. guns and hands follow in main.js, as always, at full size.
// At 1 none of this happens: one pass, straight to the screen.
import * as THREE from 'three';

const VERT = 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }';
// Depth is linear over a flat surface on the screen, so between four samples of one plane it is exact, and marks lying on the floor do not flicker.
// Where the four do not lie in a plane there is an edge, and the nearest sample is taken as it is.
const FRAG = `precision highp float; precision highp sampler2D; uniform sampler2D uC, uD; uniform vec2 uTo; uniform float uSharp;
  void main() {
    ivec2 S = textureSize(uC, 0), M = S - 1; vec2 uv = gl_FragCoord.xy / uTo, px = 1.0 / vec2(S), p = uv * vec2(S) - 0.5, f = fract(p); ivec2 i = ivec2(floor(p));
    // Edges: a stair of large pixels is drawn along its own slope (five reads, one direction), flat places are sharpened instead.
    vec3 c = texture2D(uC, uv).rgb;
    if (uSharp > 0.0) {
      vec3 a = texture2D(uC, uv + vec2(px.x, 0.0)).rgb, b = texture2D(uC, uv - vec2(px.x, 0.0)).rgb, d = texture2D(uC, uv + vec2(0.0, px.y)).rgb, e = texture2D(uC, uv - vec2(0.0, px.y)).rgb;
      const vec3 L = vec3(0.3, 0.59, 0.11); float gx = dot(a - b, L), gy = dot(d - e, L), g = length(vec2(gx, gy)), l = dot(c, L), edge = smoothstep(0.10, 0.45, g / (l + 0.12));
      vec3 lo = min(c, min(min(a, b), min(d, e))), hi = max(c, max(max(a, b), max(d, e))), s = clamp(c + (c - (a + b + d + e) * 0.25) * uSharp, lo, hi);
      if (edge > 0.0) { vec2 t = vec2(-gy, gx) / max(g, 1e-4) * px; vec3 m = (c * 2.0 + texture2D(uC, uv + t * 0.8).rgb + texture2D(uC, uv - t * 0.8).rgb + texture2D(uC, uv + t * 1.9).rgb + texture2D(uC, uv - t * 1.9).rgb) / 6.0; s = mix(s, m, edge); }
      c = s;
    }
    float A = texelFetch(uD, clamp(i, ivec2(0), M), 0).r, B = texelFetch(uD, clamp(i + ivec2(1, 0), ivec2(0), M), 0).r, C = texelFetch(uD, clamp(i + ivec2(0, 1), ivec2(0), M), 0).r, D = texelFetch(uD, clamp(i + ivec2(1, 1), ivec2(0), M), 0).r;
    float span = max(max(A, B), max(C, D)) - min(min(A, B), min(C, D));
    gl_FragDepth = abs(A + D - B - C) > 0.25 * span + 3e-7 ? (f.x < 0.5 ? (f.y < 0.5 ? A : C) : (f.y < 0.5 ? B : D)) : mix(mix(A, B, f.x), mix(C, D, f.x), f.y);
    gl_FragColor = vec4(c, 1.0);
  }`;

export function makeSplit(renderer, scene, camera) {
  const fx = new THREE.Object3D(); fx.name = 'fx'; scene.add(fx); camera.layers.mask = 3;
  const U = { uC: { value: null }, uD: { value: null }, uTo: { value: new THREE.Vector2() }, uSharp: { value: 0 } }, size = new THREE.Vector2();
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ name: 'worldup', uniforms: U, vertexShader: VERT, fragmentShader: FRAG, depthFunc: THREE.AlwaysDepth, toneMapped: false })); quad.frustumCulled = false;
  const flat = new THREE.Scene(), eye = new THREE.Camera(); flat.add(quad);
  let rt = null, seen = 0; const dots = [];   // three.js sizes dots by the screen, whatever they are drawn into
  // a lamp lights both passes: with a different number of lamps every shader would be built twice
  const lamp = (o) => { if (o.isLight) o.layers.mask = 3; else if (o.isPoints && o.material.isPointsMaterial && o.layers.mask === 1 && !dots.includes(o.material)) dots.push(o.material); }, sharp = (o) => { if (o.isLight) o.layers.mask = 3; else if (o.layers.mask === 1) o.layers.mask = 2; };
  function target(w, h) {
    if (rt && rt.width === w && rt.height === h) return rt; drop();
    rt = new THREE.WebGLRenderTarget(w, h, { depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType), generateMipmaps: false, samples: 0 });
    rt.texture.colorSpace = renderer.outputColorSpace; rt.isXRRenderTarget = true;   // three.js then writes finished colours, exactly as for the screen, with the very same shaders
    U.uC.value = rt.texture; U.uD.value = rt.depthTexture; return rt;
  }
  function drop() { rt?.depthTexture.dispose(); rt?.dispose(); rt = null; }
  return {
    fx, drop, lamps() { dots.length = 0; scene.traverse(lamp); }, get size() { return rt ? [rt.width, rt.height] : null; },
    /** k: the side of the small picture against the side of the screen. */
    render(k) {
      if (!(k < 0.995)) { if (rt) drop(); renderer.clear(); renderer.render(scene, camera); return; }
      renderer.getDrawingBufferSize(size); const t = target(Math.max(16, Math.round(size.x * k)), Math.max(16, Math.round(size.y * k)));
      fx.traverse(sharp); if (seen++ % 60 === 0) { dots.length = 0; scene.traverse(lamp); }
      renderer.setRenderTarget(t); renderer.clear(); camera.layers.mask = 1;
      for (const m of dots) m.size *= k; renderer.render(scene, camera); for (const m of dots) m.size /= k;
      renderer.setRenderTarget(null); renderer.clear(); U.uTo.value.copy(size); U.uSharp.value = k > 0.9 ? 0.3 : 0.7; renderer.render(flat, eye);
      const bg = scene.background; scene.background = null; scene.matrixWorldAutoUpdate = false; camera.layers.mask = 2; renderer.render(scene, camera);
      camera.layers.mask = 3; scene.matrixWorldAutoUpdate = true; scene.background = bg;
    },
  };
}
