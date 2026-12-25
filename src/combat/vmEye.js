// Victoria's living eye (v0.31). The gun's GLB holds the socket: empties eye0 / eye1 (left / right cheek), lids lidu* / lidd* modelled
// CLOSED and hinged on the corners (rotation about the gun's long axis), and tear* hanging from the lower lid. The ball is drawn here:
// wet, bloodshot, a slit pupil, an iris that sits behind the cornea (parallax). It watches the one who holds the gun.
import * as THREE from 'three';

export const EYE = { R: 0.0235, tilt: 0.30, open: 0.66, cone: 0.62, blink: 0.15 };
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const ease = (x) => x * x * (3 - 2 * x);

/** dead: 0 the burning eye, 1 a drowned one: milk, a grey iris, a round pupil that does not shine. */
export function eyeMaterial(env, dead = 0) {
  const U = { uPupil: { value: 0.3 }, uRage: { value: 0 }, uT: { value: 0 }, uDead: { value: dead }, uWarp: { value: 0 } };
  const m = new THREE.MeshPhysicalMaterial({ name: 'eye', color: 0xffffff, metalness: 0, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.04, envMap: env ?? null, envMapIntensity: 1.1, emissive: 0xffffff, emissiveIntensity: 1 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vEo; varying vec3 vEv;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        vEo = normalize(position); { mat3 n3 = mat3(modelViewMatrix); vEv = normalize(transpose(n3) * (-mvPosition.xyz)); }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vEo; varying vec3 vEv; uniform float uPupil, uRage, uT, uDead, uWarp;
      float eh(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
      float en(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(eh(i), eh(i+vec2(1,0)), f.x), mix(eh(i+vec2(0,1)), eh(i+vec2(1,1)), f.x), f.y); }
      float ef(vec2 p){ return en(p)*.55 + en(p*2.1+3.7)*.3 + en(p*4.3+9.1)*.15; }
      vec3 eEmit;
      vec3 eyeAt(vec3 d, vec3 v){
        if (uWarp > .001) { float q = uT*2.3; d.xy += uWarp*vec2(sin(d.y*9.+q)+.5*sin(d.y*21.-q*2.7), sin(d.x*8.-q*1.3)+.5*sin(d.x*19.+q*2.1)); d = normalize(d); }   // cursed: what looks at you does not keep its shape
        float ang = acos(clamp(d.z, -1., 1.)), IR = .60;
        // sclera: old ivory, yellow toward the back, veins crawling in from the corners
        vec3 col = mix(vec3(.42,.31,.22), vec3(.26,.05,.04), smoothstep(.55, 1.35, ang));
        float a = atan(d.y, d.x), wob = ef(vec2(a*3., ang*5.))*1.6;
        float v1 = abs(sin(a*7. + wob*3.2 + sin(ang*9.)*.35)), v2 = abs(sin(a*15. + wob*6. + ang*4.));
        float veins = (1.-smoothstep(.0,.10+.05*uRage, v1))*.95 + (1.-smoothstep(.0,.13, v2))*.55;
        veins *= smoothstep(IR-.06, IR+.22-.15*uRage, ang)*(.55+.45*en(d.xy*14.));
        col = mix(col, vec3(.32,.008,.012), clamp(veins*(.75+.5*uRage), 0., .95));
        col = mix(col, vec3(.30,.02,.02), uRage*.45*en(d.xy*4.+2.));
        eEmit = vec3(0.);
        // iris: seen through the cornea, so the plane slides under the surface as the view turns
        vec2 p = d.xy - v.xy/max(v.z,.35)*.085*(1.-smoothstep(IR*.8, IR*1.15, ang));
        float r = length(p)/sin(IR), ia = atan(p.y,p.x);
        if (ang < IR + .05) {
          float fib = ef(vec2(ia*11., r*2.2 + ef(vec2(ia*5., 1.))*1.5)), fine = en(vec2(ia*46., r*5.));
          vec3 ir = mix(vec3(.46,.10,.014), vec3(.24,.004,.008), smoothstep(.15,.80,r));
          ir *= .38 + 1.15*pow(fib, 1.3) + .35*fine*smoothstep(.2,.7,r);
          float collar = smoothstep(.10,.0, abs(r-.46-.06*fib)); ir += vec3(.50,.13,.02)*collar*.35;
          float slitH = .90, w = mix(.055,.40,uPupil), y = clamp(p.y/sin(IR)/slitH, -1., 1.);
          float edge = w*pow(max(0.,1.-y*y), .75)*(1.+.10*(fib-.5)), px = abs(p.x)/sin(IR);
          float pup = smoothstep(edge+.035, edge-.012, px)*step(abs(p.y/sin(IR)), slitH);
          float rim = smoothstep(edge+.20, edge+.02, px)*(1.-pup)*step(abs(p.y/sin(IR)), slitH);
          ir = mix(ir, vec3(.002,.0,.001), pup); ir *= 1.-smoothstep(.80,1.02,r)*.93;
          float mask = 1.-smoothstep(IR-.035, IR+.035, ang);
          col = mix(col, ir, mask);
          eEmit = mask*(1.-pup)*(1.-smoothstep(.7,1.,r))*(vec3(.75,.05,.012)*fib*(.10+1.15*uRage) + vec3(1.,.13,.02)*rim*(.16+1.7*uRage));
          eEmit += mask*pup*vec3(.35,.0,.004)*uRage*smoothstep(.5,0.,px/max(edge,.01));   // something behind the pupil looks back
        }
        if (uDead > .5) { float q = length(d.xy - v.xy/max(v.z,.35)*.06), ir = 1.-smoothstep(.46,.50,q), pu = 1.-smoothstep(0., .035, q-(.05+.30*uPupil)); vec3 milk = mix(vec3(.62,.60,.55), vec3(.30,.10,.08), clamp(veins*.55+smoothstep(.8,1.4,ang)*.7,0.,1.));
          col = mix(milk, vec3(.30,.34,.35)*(.55+.6*ef(vec2(a*9.,q*4.)))*(1.-.75*smoothstep(.34,.47,q)), ir); col = mix(col, vec3(.004), pu); eEmit = col*.10; }
        return col;
      }`)
      .replace('#include <map_fragment>', 'diffuseColor.rgb = eyeAt(normalize(vEo), normalize(vEv));')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = eEmit*(1. + 28.*uWarp);');
  };
  m.customProgramCacheKey = () => 'victoria-eye-5';
  return { m, U };
}

let GEO = null;
/** root = the cloned gun. Returns { update(t, dt, s) } or null when the model has no sockets. s: { look: world point of the player's eye,
 *  shot: seconds since the last shot, rubies: 0..8 lit, verdict: seconds since VERDICT (large when none) } */
export function makeEyes(root, env) {
  const eyes = [];
  for (const i of [0, 1]) {
    const at = root.getObjectByName(`eye${i}`); if (!at) continue;
    GEO ??= new THREE.SphereGeometry(1, 40, 28);
    const { m, U } = eyeMaterial(env), ball = new THREE.Mesh(GEO, m), holder = new THREE.Group();
    holder.position.copy(at.position); ball.scale.setScalar(EYE.R); holder.add(ball); at.parent.add(holder); at.visible = false;
    const sd = i ? 1 : -1, n = new THREE.Vector3(sd * Math.cos(EYE.tilt), Math.sin(EYE.tilt), 0);
    ball.name = `eyeball${i}`; ball.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
    const tear = root.getObjectByName(`tear${i}`); if (tear) { tear.userData.s = tear.scale.clone(); tear.visible = false; }
    eyes.push({ sd, n, holder, ball, U, up: root.getObjectByName(`lidu${i}`), dn: root.getObjectByName(`lidd${i}`), tear, cry: 0 });
  }
  if (!eyes.length) return null;
  const S = { next: 1.5, bl: 1, dbl: 0, sac: new THREE.Vector2(), sacT: 0, pupil: 0.3, open: 0, away: 0, awayN: 5 };
  const v = new THREE.Vector3(), z = new THREE.Vector3(), x = new THREE.Vector3(), y = new THREE.Vector3(), M = new THREE.Matrix4(), q = new THREE.Quaternion(), inv = new THREE.Matrix4();
  return {
    eyes, S,
    wake() { S.open = 0; S.bl = 1; S.next = 0.9; },          // drawn: it was asleep
    update(t, dt, { look, shot = 9, rubies = 0, verdict = 99, acc = 0.7, curse = 0, hunger = 0 }) {
      const jerk = curse && Math.sin(t * 2.1) + Math.sin(t * 5.7) > 1.35 ? 1 : 0, rage = Math.max(curse * 0.2 * (0.8 + 0.2 * Math.sin(t * (2 + curse + 9 * hunger))), verdict < 2.6 ? clamp(1 - (verdict - 0.9) / 1.7, 0, 1) : Math.max((rubies / 8) ** 2 * 0.38, clamp((acc - 0.8) / 0.2, 0, 1) * 0.45));
      // blinking: irregular, sometimes twice; never in the second it passes its verdict
      S.next -= dt; if (S.next <= 0 && verdict > 1.6) { S.bl = 0; S.dbl = S.dbl ? 0 : +(Math.random() < 0.22); S.next = S.dbl ? 0.24 : (1.7 + Math.random() * 4.2) / (1 + 0.55 * curse); }
      S.bl = Math.min(1, S.bl + dt / EYE.blink / 1.6);
      const shut = Math.sin(Math.PI * ease(S.bl));
      const lazy = clamp((0.62 - acc) / 0.3, 0, 1) * 0.10;   // hungry: the lid hangs a little, it never sleeps in your hands
      S.open += ((0.94 - lazy + 0.13 * (rubies / 8) + (verdict < 1.8 ? 0.26 : 0)) - S.open) * (1 - Math.exp(-dt * (verdict < 0.4 ? 26 : 5)));
      const flinch = shot < 0.16 ? 0.16 * (1 - shot / 0.16) : 0, op = clamp(S.open - flinch, 0, 1.25) * (1 - shut) * EYE.open;
      // pupil: a hair-line at the flash, wide in the dark between shots, a pin when all eight stones burn
      const want = verdict < 1.4 ? 0.95 : shot < 0.35 ? 0.02 : 0.30 + 0.10 * Math.sin(t * 0.9) + 0.05 * Math.sin(t * 5.3) - 0.16 * (rubies / 8) + 0.5 * hunger + (curse > 2 ? 0.12 * jerk : 0);
      S.pupil += (want - S.pupil) * (1 - Math.exp(-dt * (shot < 0.35 ? 24 : 5)));
      S.sacT -= dt; if (S.sacT <= 0) { S.sacT = 0.3 + Math.random() * 1.5; S.sac.set((Math.random() - 0.5) * 0.15, (Math.random() - 0.5) * 0.10); }
      S.awayN -= dt; if (S.awayN <= 0) { S.away = 0.5 + Math.random() * 0.7; S.awayN = 5 + Math.random() * 7; }   // sometimes it checks what is coming
      S.away = Math.max(0, S.away - dt);
      for (const e of eyes) {
        if (e.up) e.up.rotation.z = e.sd * op * 1.10; if (e.dn) e.dn.rotation.z = -e.sd * op * 0.72;
        inv.copy(e.holder.parent.matrixWorld).invert();
        const ahead = S.away > 0 || (shot < 0.7 && verdict > 2);
        if (look) v.copy(look).applyMatrix4(inv).sub(e.holder.position).normalize(); if (!look) v.set(e.n.x, e.n.y * 0.6, -0.55); else if (ahead) v.multiplyScalar(0.62).add(x.set(e.n.x, e.n.y * 0.6, -0.55).normalize().multiplyScalar(0.38));   // out of the corner: from behind the gun the iris is always seen, all white it looked shut
        v.normalize(); v.y += S.sac.y; v.z += S.sac.x; if (jerk && curse) { v.y += Math.sin(t * 53) * 0.012 * curse; v.z += Math.sin(t * 41) * 0.016 * curse; } if (verdict < 1.5) { v.y += Math.sin(t * 61) * 0.03; v.z += Math.sin(t * 47) * 0.03; } v.normalize();
        const c = v.dot(e.n), mx = Math.cos(EYE.cone); if (c < mx) { v.addScaledVector(e.n, -c).normalize().multiplyScalar(Math.sin(EYE.cone)).addScaledVector(e.n, mx); }   // it cannot roll out of its socket
        z.copy(v).normalize(); y.set(0, 1, 0); x.crossVectors(y, z).normalize(); y.crossVectors(z, x); M.makeBasis(x, y, z); q.setFromRotationMatrix(M);
        e.ball.quaternion.slerp(q, 1 - Math.exp(-dt * 22));
        e.U.uPupil.value = clamp(S.pupil, 0, 1); e.U.uRage.value += (rage - e.U.uRage.value) * (1 - Math.exp(-dt * 9)); e.U.uT.value = t; e.U.uWarp.value += (curse * 0.010 * (1 + jerk + 1.5 * hunger) - e.U.uWarp.value) * (1 - Math.exp(-dt * 6));
        if (e.tear) {   // blood runs after the verdict and dries slowly
          e.cry = verdict < 5 ? clamp((verdict - 0.25) / 1.3, 0, 1) : Math.max(0, e.cry - dt * 0.35);
          e.tear.visible = e.cry > 0.02; e.tear.scale.set(e.tear.userData.s.x, e.tear.userData.s.y * ease(e.cry), e.tear.userData.s.z);
        }
      }
    },
  };
}
