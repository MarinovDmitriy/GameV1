// Wailing Mask allies (v0.15): a floating blood-eye instead of the old blue wisp. One shared shader sphere per eye
// (pooled, max 16): milky bloodshot sclera, a dark-crimson iris, vertical slit pupil that narrows when it fires,
// a heavy lid that blinks. The eye turns to look at whatever it is about to shoot (else at the player's aim).
import * as THREE from 'three';

const VS = `varying vec3 vN; varying vec3 vP; varying vec3 vV;
void main(){ vP = position; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position,1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`;
// local +Z is the gaze. uK.x = pupil width, uK.y = lid (0 open..1 shut), uK.z = flare, uK.w = time
const FS = `varying vec3 vN; varying vec3 vP; varying vec3 vV; uniform vec4 uK;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
void main(){
  vec3 p = normalize(vP);
  // lid: a band closing from top and bottom over the front hemisphere
  float lid = abs(p.y) - (1.0 - uK.y) * 0.98;
  float ang = acos(clamp(p.z, -1.0, 1.0));            // 0 at gaze centre
  vec2 q = p.xy;
  // sclera: milky, pinker toward the back, veins crawling toward the iris
  float th = atan(p.y, p.x);
  float vr = 1.0 - abs(n2(vec2(th * 5.0 + n2(vec2(ang * 6.0, th * 3.0)) * 2.0, ang * 3.0)) * 2.0 - 1.0);
  float vein = smoothstep(0.88, 0.98, vr);
  vec3 col = mix(vec3(0.62, 0.55, 0.5), vec3(0.42, 0.1, 0.09), smoothstep(0.6, 2.6, ang));
  col *= 0.92 + 0.08 * n2(p.xy * 7.0 + p.z * 3.0);
  col = mix(col, vec3(0.45, 0.02, 0.03), vein * smoothstep(0.3, 0.8, ang) * 0.9);
  // optic stalk at the back: a dark knot
  col = mix(col, vec3(0.12, 0.01, 0.02), smoothstep(2.75, 2.95, ang));
  // iris: dark crimson with radial fibres and a hot inner ring
  float r = length(q) * step(0.0, p.z);
  float iris = (1.0 - smoothstep(0.43, 0.46, r)) * step(0.0, p.z);
  float fib = n2(vec2(atan(q.y, q.x) * 9.0, r * 30.0));
  vec3 ic = mix(vec3(0.32, 0.01, 0.02), vec3(0.85, 0.1, 0.05), smoothstep(0.42, 0.12, r) * 0.7 + fib * 0.3);
  ic += vec3(1.0, 0.35, 0.1) * smoothstep(0.08, 0.0, abs(r - 0.2)) * (0.5 + uK.z);
  col = mix(col, ic, iris);
  // vertical slit pupil
  float pw = uK.x * (1.0 - 0.6 * uK.z);
  float pupil = (1.0 - smoothstep(pw, pw + 0.02, abs(q.x) / max(0.001, 1.0 - pow(q.y / 0.4, 2.0)))) * step(abs(q.y), 0.4) * step(0.0, p.z);
  col = mix(col, vec3(0.01, 0.0, 0.0), pupil);
  // wet highlight + rim darkening
  float spec = pow(max(dot(reflect(-vV, vN), normalize(vec3(0.3, 0.8, 0.5))), 0.0), 40.0);
  col *= 0.55 + 0.45 * pow(max(dot(vN, vV), 0.0), 0.6);
  col += spec * 0.8;
  // lid skin: dark, wrinkled, bloody edge
  if (lid > 0.0) col = mix(vec3(0.16, 0.05, 0.05), vec3(0.06, 0.01, 0.01), n2(p.xz * 18.0)) * (lid < 0.05 ? 2.4 : 1.0);
  gl_FragColor = vec4(col, 1.0);
}`;

export function makeEyeAllies(scene, N = 16) {
  const geo = new THREE.SphereGeometry(0.28, 28, 20);
  const eyes = [];
  for (let i = 0; i < N; i++) {
    const mat = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: { uK: { value: new THREE.Vector4(0.08, 0, 0, 0) } } });
    const m = new THREE.Mesh(geo, mat); m.visible = false; scene.add(m);
    eyes.push({ mesh: m, blink: 2 + Math.random() * 3, flare: 0, look: new THREE.Vector3() });
  }
  const tmp = new THREE.Vector3();
  return {
    /** ghosts: [{x,y,z,t,...}]; target(i) -> {x,y,z} | null; dt */
    update(ghosts, dt, time, aim) {
      for (let i = 0; i < N; i++) {
        const E = eyes[i], g = ghosts[i], m = E.mesh;
        if (!g) { m.visible = false; continue; }
        m.visible = true;
        const k = Math.min(1, ((g.life ?? 15) - g.t) * 3, g.t * 1.5);          // swell in, shrink out
        m.scale.setScalar(Math.max(0.01, k) * (1 + 0.04 * Math.sin(time * 5 + i)));
        m.position.set(g.x, g.y, g.z);
        if (g.lx !== undefined) tmp.set(g.lx, g.ly, g.lz); else tmp.set(aim.x, aim.y, aim.z);
        E.look.lerp(tmp, Math.min(1, dt * 8)); m.lookAt(E.look);
        if ((E.blink -= dt) < 0) E.blink = 2.5 + Math.random() * 4;
        const lid = E.blink < 0.14 ? Math.sin((E.blink / 0.14) * Math.PI) : 0;
        E.flare = g.fired ? 1 : Math.max(0, E.flare - dt * 4); g.fired = false;
        m.material.uniforms.uK.value.set(0.075, lid * 0.95, E.flare, time);
      }
    },
    reset() { for (const E of eyes) E.mesh.visible = false; },
  };
}
