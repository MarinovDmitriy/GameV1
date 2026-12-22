// Living fire and smoke for set pieces: upright camera-facing quads, all instances in one draw call, flame shape and
// colour computed in the shader (no textures). list = [[x, y, z, width, height], ...] with y = the base of the flame.
import * as THREE from 'three';
import { autoTick } from './common.js';

const VERT = /* glsl */`
  attribute vec3 iPos; attribute vec2 iSize; attribute float iSeed; varying vec2 vUv; varying float vS, vFog;
  uniform float uFog;
  void main() {
    vUv = uv; vS = iSeed;
    vec3 toCam = cameraPosition - iPos; vec2 f = normalize( toCam.xz + 1e-4 ); vec3 right = vec3( f.y, 0.0, -f.x );
    vec3 p = iPos + right * position.x * iSize.x + vec3( 0.0, ( position.y + 0.5 ) * iSize.y, 0.0 );
    vec4 mv = viewMatrix * vec4( p, 1.0 ); vFog = exp( - uFog * uFog * mv.z * mv.z ); gl_Position = projectionMatrix * mv;
  }`;
const NOISE = /* glsl */`
  uniform float uT; uniform vec3 uA, uB, uC; uniform float uO; varying vec2 vUv; varying float vS, vFog;
  float h_( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
  float n_( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f );
    return mix( mix( h_( i ), h_( i + vec2( 1, 0 ) ), f.x ), mix( h_( i + vec2( 0, 1 ) ), h_( i + vec2( 1, 1 ) ), f.x ), f.y ); }
  float f_( vec2 p ) { return n_( p ) * 0.5 + n_( p * 2.1 + 3.7 ) * 0.3 + n_( p * 4.3 + 9.1 ) * 0.2; }`;
const FIRE = NOISE + /* glsl */`
  void main() {
    float y = vUv.y, t = uT * ( 0.9 + 0.3 * fract( vS * 7.0 ) ) + vS * 40.0;
    float a = f_( vec2( vUv.x * 3.2 + vS * 17.0, y * 1.9 - t * 1.25 ) ), b = n_( vec2( vUv.x * 7.0 - vS * 5.0, y * 4.6 - t * 2.4 ) );
    float x = ( vUv.x - 0.5 ) * 2.0 + ( a - 0.5 ) * 1.5 * y + sin( t * 1.7 + y * 4.0 ) * 0.09 * y;
    float w = 0.72 * pow( max( 0.0, 1.0 - y ), 0.65 ) * smoothstep( -0.12, 0.16, y ) + 0.02;
    float k = 1.0 - smoothstep( 0.1, 1.0, abs( x ) / w );
    k *= smoothstep( 0.18, 0.55, a * 0.8 + b * 0.35 + ( 0.55 - y ) * 0.75 ) * smoothstep( 0.0, 0.2, y + ( b - 0.5 ) * 0.1 ) * smoothstep( 1.0, 0.8, y );
    float core = k * ( 0.35 + 0.95 * a );
    vec3 c = mix( uC, uB, smoothstep( 0.05, 0.5, core ) ); c = mix( c, uA, smoothstep( 0.52, 1.0, core ) * ( 1.0 - y ) );
    gl_FragColor = vec4( c * k * uO * vFog, 1.0 );
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
const SMOKE = NOISE + /* glsl */`
  void main() {
    float y = vUv.y, t = uT * 0.16 + vS * 30.0;
    float a = f_( vec2( vUv.x * 2.4 + vS * 11.0, y * 2.2 - t ) ), b = f_( vec2( vUv.x * 5.0 - vS * 3.0, y * 5.0 - t * 1.7 ) );
    float x = abs( ( vUv.x - 0.5 ) * 2.0 + ( a - 0.5 ) * 0.9 * y ), w = 0.34 + 0.6 * y;
    float k = ( 1.0 - smoothstep( w * 0.35, w, x ) ) * smoothstep( 0.0, 0.2, y ) * smoothstep( 1.0, 0.3, y ) * smoothstep( 1.0, 0.7, abs( vUv.x - 0.5 ) * 2.0 ) * smoothstep( 0.25, 0.7, a * 0.7 + b * 0.5 );
    vec3 c = mix( uA, uB, smoothstep( 0.0, 0.55, y + ( b - 0.5 ) * 0.4 ) );
    gl_FragColor = vec4( c, k * uO );
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

function sheet(kit, list, seed, opt, frag, blending) {
  const base = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.index = base.index; g.setAttribute('position', base.attributes.position); g.setAttribute('uv', base.attributes.uv);
  const n = list.length, P = new Float32Array(n * 3), Z = new Float32Array(n * 2), I = new Float32Array(n);
  list.forEach(([x, y, z, w, h], i) => { P.set([x, y, z], i * 3); Z.set([w, h], i * 2); I[i] = (Math.sin(i * 12.9898 + seed) * 43758.5453) % 1; if (I[i] < 0) I[i] += 1; });
  g.setAttribute('iPos', new THREE.InstancedBufferAttribute(P, 3)); g.setAttribute('iSize', new THREE.InstancedBufferAttribute(Z, 2)); g.setAttribute('iSeed', new THREE.InstancedBufferAttribute(I, 1)); g.instanceCount = n;
  const col = (c) => new THREE.Color(c);
  const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: frag, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending,
    uniforms: { uT: { value: 0 }, uFog: { value: opt.fog ?? 0.008 }, uO: { value: opt.opacity }, uA: { value: col(opt.a) }, uB: { value: col(opt.b) }, uC: { value: col(opt.c ?? 0) } } });
  m.userData.tick = (t) => { m.uniforms.uT.value = t; };
  const o = kit.mesh(g, m, null, 'flames'); o.frustumCulled = false; o.renderOrder = opt.order ?? 3; autoTick(o); return o;
}
export const flames = (kit, list, o = {}) => list.length && sheet(kit, list, 1.3, { a: 0xffc878, b: 0xff6a10, c: 0x7a1003, opacity: 1.15, ...o }, FIRE, THREE.AdditiveBlending);
export const smoke = (kit, list, o = {}) => list.length && sheet(kit, list, 4.1, { a: 0x5a1a0a, b: 0x140a0a, opacity: 0.6, order: 2, ...o }, SMOKE, THREE.NormalBlending);
