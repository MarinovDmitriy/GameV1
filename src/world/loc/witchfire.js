// Soft procedural fire: one instanced draw of upright camera-facing quads, the flame itself is noise in the fragment
// shader (white-hot root, coloured tongues, licks that tear off at the top). add([x, y, z, scale]) with y = fire base.
import * as THREE from 'three';
import { autoTick } from './common.js';

export function witchfire(kit, spots, { color = 0x40ffb0, core = 0xe0fff0, w = 1.7, h = 2.3 } = {}) {
  const g = new THREE.PlaneGeometry(1, 1); g.translate(0, 0.5, 0);
  const u = { uT: { value: 0 }, uC: { value: new THREE.Color(color) }, uK: { value: new THREE.Color(core) }, uS: { value: new THREE.Vector2(w, h) } };
  const m = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: /* glsl */`uniform vec2 uS; varying vec2 vU; varying float vP, vF;
      void main() {
        vec3 c = ( modelMatrix * instanceMatrix * vec4( 0.0, 0.0, 0.0, 1.0 ) ).xyz; float s = length( instanceMatrix[ 0 ].xyz );
        vec3 d = cameraPosition - c; vec2 r = normalize( vec2( d.z, -d.x ) + 1e-5 );
        vec3 p = c + vec3( r.x, 0.0, r.y ) * position.x * uS.x * s + vec3( 0.0, position.y * uS.y * s, 0.0 );
        vU = vec2( position.x + 0.5, position.y ); vP = c.x * 1.7 + c.z * 2.3;
        vec4 mv = viewMatrix * vec4( p, 1.0 ); vF = exp( - pow( length( mv.xyz ) * 0.011, 2.0 ) ); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */`uniform float uT; uniform vec3 uC, uK; varying vec2 vU; varying float vP, vF;
      float h_( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
      float n_( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( h_( i ), h_( i + vec2( 1, 0 ) ), f.x ), mix( h_( i + vec2( 0, 1 ) ), h_( i + vec2( 1, 1 ) ), f.x ), f.y ); }
      void main() {
        float y = vU.y; vec2 q = vec2( vU.x * 3.2 + vP, y * 2.6 - uT * 2.1 );
        float n = n_( q ) * 0.62 + n_( q * 2.3 + 5.0 ) * 0.38;
        float x = ( vU.x - 0.5 ) * 2.0 + ( n_( vec2( vP, y * 1.6 - uT * 1.3 ) ) - 0.5 ) * 0.9 * y;
        float body = 0.62 * pow( max( 0.0, 1.0 - y ), 0.55 ) * smoothstep( -0.06, 0.16, y + 0.05 );
        float f = body - abs( x ) + ( n - 0.5 ) * 0.75 * ( 0.35 + y );
        float a = smoothstep( 0.0, 0.32, f ), k = smoothstep( 0.22, 0.62, f ) * ( 1.0 - y * 0.8 );
        gl_FragColor = vec4( mix( uC, uK, k ) * ( 0.55 + 0.9 * k ), a * vF * smoothstep( 0.0, 0.05, y ) );
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  m.userData.tick = (t) => { u.uT.value = t; };
  const im = new THREE.InstancedMesh(g, m, Math.max(1, spots.length)), mx = new THREE.Matrix4(); im.count = spots.length;
  spots.forEach(([x, y, z, s = 1], i) => im.setMatrixAt(i, mx.makeScale(s, s, s).setPosition(x, y, z)));
  im.frustumCulled = false; im.renderOrder = 3; kit.obj(im); return autoTick(im);
}
