// The hall: a small scene of its own. A long dark wall somebody has been drawing on for years, nine boxes in front of it, and whatever you are looking at
// hanging before the wall. Drawn instead of the world, so it costs less than the title screen. No shadows; nothing is read back from the screen.
import * as THREE from 'three';
import { glbTemplate } from '../combat/vmGlb.js';
import { WEAPONS } from '../data/weapons.js';
import { dress, tickSkins, reliefTexture } from '../combat/vmSkin.js';
import { loadGrowthKit } from '../combat/vmGrowth.js';
import { makeAngel, makePair, ready } from '../combat/vmSignature.js';
import { SKIN } from '../combat/vmTime.js';
import { SKINS } from '../progression/skins.js';
import { CASKETS, makeCasket } from './caskets.js';
import { makeAvatar } from '../net/avatar.js';
import { assetUrl } from '../core/assets.js';
import wallUrl from '../assets/skins/wall.webp';

const ease = (x) => 1 - (1 - Math.min(1, Math.max(0, x))) ** 3, STEP = 3.4;
// The chalk of every place: one pale colour, never bright
export const CHALK = { iron: 0x8c867a, monastery: 0xa08c66, ossuary: 0x7f9a88, cathedral: 0xa8705a, cloister: 0x86a0b0, hangedwood: 0x9a9462, foundry: 0xb07c4c, throne: 0x9e625c, coven: 0x8f7aa4, vestry: 0x9c8868 };
export function makeShowcase() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x0b0b0c); scene.fog = new THREE.Fog(0x0b0b0c, 6, 13);
  const camera = new THREE.PerspectiveCamera(38, 1, 0.05, 40), rack = new THREE.Group(); scene.add(rack);
  let built = false, dust = null, halo = null, t = 0, wall = null, key = null, shadeM = null, shadeG = null; const made = {}, boxes = {};
  let cur = null, curId = null, coat = null, showT = 0, spin = 0.5, spinV = 0, tilt = 0, tiltV = 0, want = null, rise = 0, side = 0, lift = 0, held = false, zoom = 1, zoomTo = 1, near = false;
  let row = false, at = 0, atTo = 0, openT = -1, openSpeed = 1, tense = 0, tenseTo = 0; const tone = new THREE.Color(0x8c867a), chalk = new THREE.Color(CHALK.iron), chalkTo = new THREE.Color(CHALK.iron);
  const W = { uMap: { value: null }, uT: { value: 0 }, uInk: { value: chalk }, uK: { value: 0 }, uHot: { value: tone }, uC: { value: new THREE.Vector2() } };
  function build() {
    built = true;
    scene.add(new THREE.HemisphereLight(0x8a8a92, 0x141214, 1.0)); key = new THREE.DirectionalLight(0xffe2c0, 2.6); key.position.set(-2.6, 3.2, 3.2); scene.add(key, key.target);
    const rim = new THREE.DirectionalLight(0x9aa6b4, 2.2); rim.position.set(2.5, 1.4, -2.5); scene.add(rim);
    const T = new THREE.TextureLoader().load(assetUrl(wallUrl)); T.wrapS = T.wrapT = THREE.RepeatWrapping; T.anisotropy = 4; W.uMap.value = T;
    // the drawings never quite hold still: a line is redrawn eight times a second, and harder the more there is at stake
    wall = new THREE.Mesh(new THREE.PlaneGeometry(60, 9), new THREE.ShaderMaterial({ uniforms: W, vertexShader: 'varying vec3 p; void main(){ vec4 w = modelMatrix * vec4(position, 1.); p = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: `varying vec3 p; uniform sampler2D uMap; uniform float uT, uK; uniform vec3 uInk, uHot; uniform vec2 uC;
      float h(vec2 q){ return fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453); }
      float n(vec2 q){ vec2 i = floor(q), f = fract(q); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      void main(){ vec2 uv = p.xy / vec2(9.0, 4.5) + vec2(0., .02); float f = floor(uT * (7. + 6. * uK)); vec2 j = vec2(n(uv * 26. + f * 3.7), n(uv * 26. + f * 5.1 + 40.)) - .5; uv += j * (.0022 + .009 * uK);
        float d = length((p.xy - uC) * vec2(.8, 1.)), l = texture2D(uMap, uv).r, st = n(p.xy * 2.2) * .5 + n(p.xy * 9.) * .3 + n(p.xy * 41.) * .2;
        vec3 c = vec3(.0105, .0105, .0115) * (.4 + .9 * st) + vec3(.006) * smoothstep(3.2, 0., d);
        float lit = .045 + .2 * smoothstep(3.4, .3, d); lit *= .82 + .18 * n(vec2(uT * .7, 3.)); vec3 ink = mix(uInk, uHot, uK * .85); c += ink * l * (lit * (1. - .55 * uK) + uK * (.5 + .5 * sin(uT * 7.5 - d * 2.6)) * smoothstep(4.5, .3, d) * .9);
        c *= smoothstep(-.5, 1.1, p.y); gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })); wall.position.set(0, 2.4, -1.9); scene.add(wall);
    const fg = document.createElement('canvas'); fg.width = fg.height = 256; const g = fg.getContext('2d'); g.fillStyle = '#121213'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 1400; i++) { const a = i * 2.399, r = (i * 71) % 256, q = (i * 137) % 256; g.fillStyle = `rgba(${i % 3 ? '40,40,42' : '4,4,5'},${0.05 + (i % 7) * 0.02})`; g.beginPath(); g.ellipse(r, q, 2 + i % 9, 1 + i % 4, a, 0, 7); g.fill(); }
    const ft = new THREE.CanvasTexture(fg); ft.colorSpace = THREE.SRGBColorSpace; ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(24, 4); const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 10), new THREE.MeshStandardMaterial({ map: ft, color: 0x9a9a9e, roughness: 0.7, metalness: 0 })); floor.rotation.x = -Math.PI / 2; floor.position.z = 2.5; scene.add(floor);
    const N = 90, P = new Float32Array(N * 3); for (let i = 0; i < N; i++) P.set([(Math.random() - 0.5) * 6, Math.random() * 3, (Math.random() - 0.5) * 3], i * 3);
    const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(P, 3)); dust = new THREE.Points(dg, new THREE.PointsMaterial({ color: 0x9a948a, size: 0.012, transparent: true, opacity: 0.5, depthWrite: false })); dust.frustumCulled = false; scene.add(dust);
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), r = x.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,.5)'); r.addColorStop(0.4, 'rgba(255,255,255,.16)'); r.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = r; x.fillRect(0, 0, 64, 64);
    halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), color: tone, transparent: true, opacity: 0, depthWrite: false, fog: false })); halo.scale.set(3.6, 2.3, 1); halo.position.set(0, 1.0, -0.7); scene.add(halo);
    const sc = document.createElement('canvas'); sc.width = sc.height = 64; const sx = sc.getContext('2d'), sr = sx.createRadialGradient(32, 32, 6, 32, 32, 32); sr.addColorStop(0, 'rgba(0,0,0,1)'); sr.addColorStop(0.55, 'rgba(0,0,0,.8)'); sr.addColorStop(1, 'rgba(0,0,0,0)'); sx.fillStyle = sr; sx.fillRect(0, 0, 64, 64); shadeM = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false }); shadeG = new THREE.PlaneGeometry(2.5, 1.7); shadeG.rotateX(-Math.PI / 2);
    for (const id of CASKETS) if (id !== 'iron' && id !== 'vestry') reliefTexture(id); loadGrowthKit();
  }
  // the hunter himself, for the coats: he stands and breathes, with your gun in his hand
  let doll = null; const DP = { present: true, alive: true, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, onGround: true, act: 0, cast: 0, n: 0, weapon: 'sayo', coat: null };
  function hunter() { if (!doll) { const o = new THREE.Group(), a = makeAvatar(o, true); o.scale.setScalar(0.62); o.rotation.y = Math.PI; doll = { o: new THREE.Group(), a }; o.position.y = -0.42; doll.o.add(o); } return doll; }
  function hang(id) {   // a gun lies along -z, a blade stands on +y: both are laid level, about a metre and a half long
    if (id.startsWith('c.')) { DP.coat = id; return hunter().o; } if (made[id]) return made[id]; const tpl = glbTemplate(id); if (!tpl) return null;
    const blade = WEAPONS[id].slot === 2, o = new THREE.Group(), one = tpl.scene.clone(true); if (blade) one.rotation.z = -Math.PI / 2; else one.rotation.y = Math.PI / 2;
    const w = new THREE.Group(); w.add(one); w.updateMatrixWorld(true); if (blade) { const z = new THREE.Box3().setFromObject(w).getSize(new THREE.Vector3()); if (z.z > z.y * 1.05) { const q = new THREE.Group(); q.rotation.x = Math.PI / 2; q.add(one); w.add(q); w.updateMatrixWorld(true); } }   // flat side to the eye
    const b = new THREE.Box3().setFromObject(w), s = b.getSize(new THREE.Vector3()), k = Math.min(1.5 / Math.max(s.x, 0.01), 0.8 / Math.max(s.y, 0.01)), m = b.getCenter(new THREE.Vector3());
    for (const c of w.children) c.position.sub(m); w.scale.setScalar(k); o.add(w);
    if (WEAPONS[id].dual) { w.position.set(0, 0.13, 0.1); const q = w.clone(true); q.position.set(0, -0.13, -0.1); q.rotation.y = Math.PI; o.add(q); w.scale.multiplyScalar(0.86); q.scale.multiplyScalar(0.86); }
    return (made[id] = o);
  }
  // the creature of a signature skin: it takes off as soon as the weapon has risen, then again every now and then
  let soul = null, soulT = 0; const G4 = new THREE.Matrix4(), HP = { p: new THREE.Vector3(), s: 2.5 }, EY = new THREE.Vector3(), TA = new THREE.Vector3(), TB = new THREE.Vector3();
  function ensoul() {
    if (soul && (soul.of !== cur || soul.skin !== coat?.id)) { scene.remove(soul.root); soul.faces?.forEach((f) => f.removeFromParent()); if (soul.pose) soul.pose(0); soul = null; } if (soul || !cur || !coat?.creature || !ready()) return;
    const env = scene.environment; soul = coat.creature === 'angel' ? makeAngel(env) : makePair(env); soul.kind = coat.creature; soul.of = cur; soul.skin = coat.id; soulT = 0; scene.add(soul.root);
    if (soul.kind === 'pair') { const [w, q] = cur.children, inner = [w, q].map((o) => { let r = null; o.traverse((c) => { if (!r && c.name === 'cylinder') r = c.parent; }); return r; }); soul.guns = inner; inner.forEach((r, i) => { const f = soul.faces[i ? 0 : 1]; f.rotation.set(-0.22, Math.PI, 0); f.scale.setScalar(0.092); f.position.set(i ? -0.031 : 0.031, 0.134, -0.004); r.add(f); });
      const P = [w, q].map((o) => ({ o, p: o.position.clone(), y: o.rotation.y, s: o.scale.x })); soul.pose = (j) => P.forEach((h, i) => { h.o.position.copy(h.p).lerp(TA.set((i ? 1 : -1) * 0.0315 * h.s, 0, 0.35), j); h.o.rotation.y = h.y + (i ? 1 : -1) * Math.PI / 2 * j; }); }
  }
  function tickSoul(dt) {
    soulT += dt; camera.getWorldPosition(EY); const T = soulT % 11;
    if (soul.kind === 'angel') { if (T > 1.3 && T - dt <= 1.3) soul.fly(4.6); let r = null; cur.traverse((c) => { if (!r && c.name === 'eye0') r = c.parent; }); r ??= cur; r.updateWorldMatrix(true, false); G4.copy(r.matrixWorld); HP.p.set(rack.position.x, 1.18, 1.75); soul.update(t, dt, { gun: G4, eye: EY, hover: HP, n: 14 + 14 * Math.sin(soulT * 0.4) }); return; }
    const j = ease((T - 1.2) / 0.9) * (1 - ease((T - 5.2) / 1.2)); soul.pose(j); if (j > 0) { spinV *= 1 - j; const near2 = Math.round(cur.rotation.y / 6.2832) * 6.2832; cur.rotation.y += (near2 + 0.12 * Math.sin(t * 0.8) - cur.rotation.y) * j; if (j > 0.98) spin = cur.rotation.y; }
    soul.guns.forEach((g, i) => { g.updateWorldMatrix(true, false); (i ? TB : TA).set(0, -0.022, -0.143).applyMatrix4(g.matrixWorld); }); SKIN.fold.value = 0.35 - 0.35 * Math.sin(soulT * 0.7); soul.update(t, dt, TA, TB, { join: j, thick: 1.8 });
  }
  const drop = () => { if (soul) { scene.remove(soul.root); soul.faces?.forEach((f) => f.removeFromParent()); soul.pose?.(0); soul = null; } if (cur) rack.remove(cur); cur = null; curId = null; };
  const api = {
    scene, camera,
    /** What hangs before the wall: a weapon id (and the coat on it) or null. from: it rises out of the open box, spinning. */
    show(id, from = false, skin = null) { want = id; coat = SKINS[skin] ?? null; if (id === curId && !from) { if (cur && WEAPONS[id]) dress(cur, coat, WEAPONS[id].slot === 2, id); return; } drop(); showT = 0; rise = from ? 1 : 0; spin = from ? -2.6 : 0.5; spinV = from ? 5.2 : 0; tilt = tiltV = 0; zoomTo = 1; },
    /** The row of boxes, standing at number i. */
    row(on, i = atTo, jump = false) { if (!built) build(); if (on && !row) jump = true; row = on; atTo = i; if (jump) at = i; chalkTo.setHex(CHALK[on ? CASKETS[i] : 'iron']); if (!on) { openT = -1; } },
    /** Opens the box you stand at (sec long). shut() closes it. */
    burst(sec = 1.1) { openT = 0; openSpeed = 1 / sec; }, shut() { openT = -1; const b = boxes[CASKETS[Math.round(atTo)]]; b?.open(0); },
    /** How much is at stake, 0..1: the drawings come alive in the colour of tone(). */
    tension(k) { tenseTo = k; },
    tone(hex) { tone.set(hex); if (halo) halo.material.color.copy(tone).lerp(new THREE.Color(0x3a3634), 0.45); },
    /** Where the free space is: side -1 (left) .. 1 (right), lift: up a tall screen, share of the height. */
    set side(v) { side = v; }, set lift(v) { lift = v; }, set near(v) { near = v; },
    /** The hand on it: turn (px since the last call), let go, come closer. */
    drag(dx, dy = 0) { held = true; spin += dx * 0.011; tilt = Math.max(-1.3, Math.min(1.3, tilt + dy * 0.009)); spinV = spinV * 0.5 + dx * 0.35; }, release() { held = false; }, zoom(d) { zoomTo = Math.max(0.7, Math.min(2.6, zoomTo * Math.exp(-d * 0.0012))); },
    /** For the tools. */
    get soul() { return soul; }, get cur() { return cur; }, pose(a) { spin = a; spinV = 0; if (cur) cur.rotation.set(0, a, 0); }, box: (id) => boxes[id],
    photo(R, w, h, a, bust = false) {   // the hanging weapon alone, over black and over white (the difference is its outline)
      soul?.pose?.(0); const out = [], bg = scene.background, keep = scene.children.filter((o) => o.visible && !o.isLight && o !== rack && o !== soul?.root); for (const o of keep) o.visible = false; const c2 = new THREE.PerspectiveCamera(24, w / h, 0.05, 20); c2.position.set(0, 1.02, 4.2); c2.lookAt(0, 0.98, 0.45); if (bust) { c2.position.set(0, 1.36, 2.5); c2.lookAt(0, 1.34, 0.45); c2.fov = 14.5; c2.updateProjectionMatrix(); }
      cur.rotation.set(0, a, 0); cur.position.set(0, 0.98, 0.45); cur.scale.setScalar(1); if (soul) { soulT = 0; if (soul.S) soul.S.flight = -1; for (let i = 0; i < 10; i++) tickSoul(0.1); }   // seated, as it hangs now
      for (const v of [0, 1]) { scene.background = new THREE.Color(v, v, v); R.clear(); R.render(scene, c2); out.push(R.domElement.toDataURL('image/png')); } scene.background = bg; for (const o of keep) o.visible = true; return out;
    },
    update(dt, aspect) {
      if (!built) build(); t += dt; showT += dt; tickSkins(dt); W.uT.value = t; if (!scene.environment) { const m = glbTemplate('sayo')?.set.mats; const e = m && Object.values(m).find((q) => q.envMap)?.envMap; if (e) { scene.environment = e; scene.environmentIntensity = 0.9; } }
      at += (atTo - at) * (1 - Math.exp(-7 * dt)); if (Math.abs(atTo - at) < 0.001) at = atTo; tense += (tenseTo - tense) * (1 - Math.exp(-5 * dt)); W.uK.value = tense; chalk.lerp(chalkTo, 1 - Math.exp(-4 * dt));
      const cx = row ? at * STEP : 0; if (openT >= 0) openT = Math.min(1, openT + dt * openSpeed);
      CASKETS.forEach((id, i) => { const seen = row && Math.abs(i - at) < 1.7 && !(doll && cur === doll.o); let b = boxes[id]; if (seen && !b) { b = boxes[id] = makeCasket(id); if (b) { b.group.position.set(i * STEP, 0, 0); if (id === 'vestry') b.group.scale.setScalar(0.8); scene.add(b.group); const q = new THREE.Mesh(shadeG, shadeM); q.position.y = 0.006; b.group.add(q); } } if (!b) return; b.group.visible = seen; if (!seen) return; b.update(dt); const mine = i === Math.round(atTo); if (mine && openT >= 0 && b.k !== openT) b.open(openT); else if ((!mine || openT < 0) && b.k > 0) b.open(0); b.group.rotation.y = -0.32 + 0.05 * Math.sin(t * 0.4 + i) + (i - at) * 0.25; });
      if (want && curId !== want) { const o = hang(want); if (o) { cur = o; curId = want; if (WEAPONS[want]) dress(o, coat, WEAPONS[want].slot === 2, want); rack.add(o); showT = 0; } }
      rack.position.x = cx;
      if (cur) { if (!held) { spin += (0.28 * (rise && showT < 1.6 ? 0 : 1) + spinV) * dt; spinV *= Math.exp(-(rise ? 2.1 : 3) * dt); tilt *= Math.exp(-0.7 * dt); } const k = ease(showT / (rise ? 1.0 : 0.4)); cur.rotation.set(tilt, spin, 0.04 * Math.sin(t * 0.9)); cur.position.set(0, rise ? 0.35 + 0.72 * k : 1.0 + 0.02 * Math.sin(t * 1.1), rise ? 0.75 * k : 0.55); cur.scale.setScalar(0.35 + 0.65 * k); }
      if (doll && cur === doll.o) { DP.n++; doll.a.update(dt, DP); }
      ensoul(); if (soul) tickSoul(dt);
      halo.position.x = cx; halo.material.opacity = cur ? 0.13 * ease(showT / 0.6) + (rise ? 0.35 * Math.max(0, 1 - showT / 1.6) : 0) : 0; W.uC.value.set(cx, 1.15); wall.position.x = Math.round(cx / 9) * 9; key.position.x = cx - 2.6; key.target.position.x = cx; dust.position.x = cx;
      const p = dust.geometry.attributes.position; for (let i = 0; i < p.count; i++) { let y = p.getY(i) + dt * (0.03 + (i % 7) * 0.012); if (y > 3) y = 0; p.setY(i, y); } p.needsUpdate = true;
      zoom += (zoomTo - zoom) * (1 - Math.exp(-8 * dt)); const tall = aspect < 1, D = (tall ? 5.4 : row && !cur ? 3.7 : near ? 3.5 : 4.3), sh = tense * tense * 0.012; camera.aspect = aspect; camera.zoom = zoom; camera.position.set(cx + Math.sin(t * 0.21) * 0.06 + Math.sin(t * 41) * sh, (row && !cur ? 1.3 : 1.35) + Math.sin(t * 53) * sh, D); camera.lookAt(cx, tall ? 0.95 : row && !cur ? 0.55 : 1.0, 0);
      camera.setViewOffset(1000 * aspect, 1000, -side * 500 * aspect, lift * 1000, 1000 * aspect, 1000); camera.updateProjectionMatrix();
    },
    clear() { if (!built) return; drop(); want = null; row = false; openT = -1; tense = tenseTo = 0; side = lift = 0; near = false; for (const id in boxes) { boxes[id]?.open(0); if (boxes[id]) boxes[id].group.visible = false; } },
  };
  return api;
}
