// The hall: a small scene of its own. A long dark wall somebody has been drawing on for years, the boxes in front of it, and whatever you are looking at
// hanging before the wall. Drawn instead of the world, so it costs less than the title screen. No shadows; nothing is read back from the screen.
import { clone as withBones } from 'three/examples/jsm/utils/SkeletonUtils.js';
import * as THREE from 'three';
import { glbTemplate } from '../combat/vmGlb.js';
import { makeSayonaraBloom } from '../combat/sayonaraBloom.js';
import { makeSayonaraSeal } from '../combat/sayonaraSeal.js';
import { WEAPONS } from '../data/weapons.js';
import { dress, tickSkins } from '../combat/vmSkin.js';
import { loadGrowthKit } from '../combat/vmGrowth.js';
import { ready } from '../combat/vmSignature.js';
import { makeCreature } from '../combat/vmSignature2.js';
import { hasFamiliar, makeFamiliar } from '../combat/vmFamiliars.js';
import { SKIN } from '../combat/vmTime.js'; import { tickEngrave } from '../combat/vmEngrave.js';
import { stillFlyer } from '../combat/vmMoon.js';
import { BODY } from '../combat/vmBody.js';
import { SKINS } from '../progression/skins.js';
import { CASKETS, makeCasket } from './caskets.js';
import { makeHandDoll } from '../combat/handDoll.js';
import { HANDS } from '../progression/hands.js';
import { makeAvatar } from '../net/avatar.js';
import { assetUrl } from '../core/assets.js';
import { ROOM, WALLS, floorMap } from './hallPlaces.js';

const ease = (x) => 1 - (1 - Math.min(1, Math.max(0, x))) ** 3, STEP = 4.6;
export function makeShowcase() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x0b0b0c); scene.fog = new THREE.Fog(0x0b0b0c, 6, 13);
  const camera = new THREE.PerspectiveCamera(38, 1, 0.05, 40), rack = new THREE.Group(); scene.add(rack);
  let built = false, dust = null, halo = null, t = 0, wall = null, floor = null, key = null, shadeM = null, shadeG = null; const made = {}, boxes = {};
  let sayoDisplay = null;
  let cur = null, curId = null, coat = null, showT = 0, spin = 0.5, spinV = 0, tilt = 0, tiltV = 0, want = null, rise = 0, side = 0, lift = 0, held = false, zoom = 1, zoomTo = 1, near = false;
  let row = false, at = 0, atTo = 0, openT = -1, openSpeed = 1, tense = 0, tenseTo = 0; const tone = new THREE.Color(0x8c867a), TX = {}, C1 = new THREE.Color();
  // wall and floor of two neighbouring rooms, one turning into the other as you walk (uM)
  const W = { uA: { value: null }, uB: { value: null }, uFa: { value: null }, uFb: { value: null }, uM: { value: 0 }, uX: { value: new THREE.Vector2() }, uS: { value: 1 }, uT: { value: 0 }, uK: { value: 0 }, uInk: { value: new THREE.Color() }, uSec: { value: new THREE.Color() }, uFl: { value: new THREE.Color() }, uHot: { value: tone }, uC: { value: new THREE.Vector2() }, uMv: { value: new THREE.Vector4() }, uD: { value: 0 } };
  const wallOf = (id) => { if (!TX[id]) { const q = TX[id] = new THREE.TextureLoader().load(assetUrl(WALLS[id])); q.wrapS = q.wrapT = THREE.ClampToEdgeWrapping; q.anisotropy = 4; } return TX[id]; };
  let ra = -1, rb = -1;
  function rooms() {   // which two rooms are in sight, and how far between them
    const i = row ? Math.max(0, Math.min(CASKETS.length - 1, Math.floor(at))) : roomAt, j = row ? Math.min(CASKETS.length - 1, i + 1) : i, f = row ? at - i : 0, k = f * f * (3 - 2 * f), A = ROOM[CASKETS[i]], B = ROOM[CASKETS[j]];
    if (ra !== i || rb !== j) { ra = i; rb = j; W.uA.value = wallOf(CASKETS[i]); W.uB.value = wallOf(CASKETS[j]); W.uFa.value = floorMap(A.floor); W.uFb.value = floorMap(B.floor); if (i) wallOf(CASKETS[i - 1]); for (const id in TX) if (Math.abs(CASKETS.indexOf(id) - i) > 3) { TX[id].dispose(); delete TX[id]; } }   // eleven megabytes each: only the near ones are kept
    const mix = (c, a, b) => c.setHex(a).lerp(C1.setHex(b), k); W.uM.value = k; W.uX.value.set(row ? i * STEP : 0, row ? j * STEP : 0); mix(W.uInk.value, A.ink, B.ink); mix(W.uSec.value, A.hot, B.hot); mix(W.uFl.value, A.fl, B.fl); mix(key.color, A.key, B.key); mix(rimL.color, A.rim, B.rim); W.uMv.value.set(...A.mv.map((v, n) => v + (B.mv[n] - v) * k)); const R = k < 0.5 ? A : B; if (air !== R.air) { air = R.air; dust.material.color.setHex(air[3]); dust.material.size = air[2]; }
  }
  let gone = 0, goneT = 9, sink = 0, rimL = null, air = null, roomAt = 0;
  function build() {
    built = true;
    scene.add(new THREE.HemisphereLight(0x8a8a92, 0x141214, 1.0)); key = new THREE.DirectionalLight(0xffe2c0, 2.6); key.position.set(-2.6, 3.2, 3.2); scene.add(key, key.target);
    rimL = new THREE.DirectionalLight(0x9aa6b4, 2.4); rimL.position.set(2.5, 1.4, -2.5); scene.add(rimL, rimL.target);
    // the drawings never quite hold still. Each room moves in its own way: a line redrawn by a shaking hand, heat, breath. Now and then the light fails (uD): the
    // drawings go, and what is left on the wall is the one who made them. It also comes closer while a box is being decided (uK)
    const VS = 'varying vec3 p; void main(){ vec4 w = modelMatrix * vec4(position, 1.); p = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', NOISE = `
      float h(vec2 q){ return fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453); }
      float n(vec2 q){ vec2 i = floor(q), f = fract(q); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }`, END = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}';
    wall = new THREE.Mesh(new THREE.PlaneGeometry(60, 9), new THREE.ShaderMaterial({ uniforms: W, vertexShader: VS, fragmentShader: `varying vec3 p; uniform sampler2D uA, uB; uniform float uT, uK, uM, uS, uD; uniform vec3 uInk, uHot, uSec; uniform vec2 uC, uX; uniform vec4 uMv; ${NOISE}
      vec3 look(sampler2D m, float x0, vec2 j){ vec2 q = vec2((p.x - x0) / uS, p.y / uS + 1.15), uv = vec2(q.x / 9. + .5, q.y / 4.5) + j; float z = n(p.xy * 3.1) * .10 + n(p.xy * 17.) * .03, e = smoothstep(z, z + .07, uv.x) * smoothstep(1. - z, .93 - z, uv.x) * smoothstep(1., .9, uv.y); return texture2D(m, uv).rgb * e; }
      void main(){ float f = floor(uT * (7. + 6. * uK)); vec2 a = p.xy * 2.9; vec2 j = (vec2(n(a + f * 3.7), n(a + f * 5.1 + 40.)) - .5) * (.0022 * uMv.x + .008 * uK); j.x += (n(vec2(p.x * 5., p.y * 3.4 - uT * 1.9)) - .5) * .006 * uMv.y;
        vec3 t = mix(look(uA, uX.x, j), look(uB, uX.y, j), uM); float d = length((p.xy - uC) * vec2(.62, .9)), st = n(p.xy * 2.2) * .5 + n(p.xy * 9.) * .3 + n(p.xy * 41.) * .2;
        vec3 c = mix(vec3(.0105), uInk * .03, .7) * (.35 + .95 * st) * (.7 + .7 * smoothstep(3.4, 0., d));
        float br = 1. + uMv.w * .28 * sin(uT * (.9 + 5.4 * uK) - d * 1.4), lit = (.11 + .22 * smoothstep(4.2, .4, d)) * (.84 + .16 * n(vec2(uT * .7, 3.))) * br; vec3 ink = mix(uInk, uHot, uK * .8); c *= 1. - .7 * uD; c += ink * t.r * (1. - .94 * uD) * (lit * (1. - .45 * uK) + uK * (.5 + .5 * sin(uT * 7.5 - d * 2.6)) * smoothstep(4.5, .3, d) * .7);
        float fl = .62 + .38 * n(vec2(p.x * 2.3, uT * (2. + 5. * uMv.y))); c += mix(uSec, uHot, uK * .7) * t.g * (.30 + .55 * uK) * fl * br * (1. - .8 * uD);
        c += mix(uInk, uHot, .22 + .3 * uK) * t.b * (.62 * uD + .16 * uK * uK * (.6 + .4 * sin(uT * 3.1))) * (.75 + .25 * n(vec2(p.y * 7., uT * 9.)));
        c *= smoothstep(-.35, .35, p.y); gl_FragColor = vec4(c, 1.); ${END}` })); wall.position.set(0, 2.4, -1.9); scene.add(wall);
    floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 10), new THREE.ShaderMaterial({ uniforms: W, vertexShader: VS, fragmentShader: `varying vec3 p; uniform sampler2D uFa, uFb, uA, uB; uniform float uM, uT, uK, uS, uD; uniform vec3 uFl, uSec, uHot, uInk; uniform vec2 uC, uX; uniform vec4 uMv; ${NOISE}
      void main(){ vec2 uv = p.xz / 2.4; float t = mix(texture2D(uFa, uv).r, texture2D(uFb, uv).r, uM), d = length((vec2(p.x - uC.x, p.z - .25)) * vec2(.72, 1.)), st = .6 + .8 * n(p.xz * 1.7 + 9.);
        float pool = smoothstep(2.6, .3, d); vec3 c = uFl * t * t * st * (.035 + .42 * pool);
        vec2 w = vec2((p.x - uC.x) * (1. + .10 * (p.z + 1.9)) + uC.x, (p.z + 1.9) / uS / 4.5 + .256); w.y = 1. - abs(1. - w.y); vec3 k = mix(texture2D(uA, vec2((w.x - uX.x) / uS / 9. + .5, w.y)).rgb, texture2D(uB, vec2((w.x - uX.y) / uS / 9. + .5, w.y)).rgb, uM); vec2 g = abs(vec2(w.x) - uX) / uS / 9.; k *= mix(smoothstep(.49, .38, g.x), smoothstep(.49, .38, g.y), uM);   // it did not stop at the wall
        c = c * (1. - .35 * k.r) + (uInk * k.r * .16 + uSec * k.g * .10) * (.25 + .75 * pool) * (.5 + .5 * st) * (1. - .85 * uD); c *= 1. - .5 * uD; c += mix(uSec, uHot, uK) * t * smoothstep(1.1, 0., p.z + 1.9) * (.05 + .05 * uMv.y + .12 * uK); c *= smoothstep(4.4, 1.2, p.z);
        gl_FragColor = vec4(c, 1.); ${END}` })); floor.rotation.x = -Math.PI / 2; floor.position.z = 2.5; scene.add(floor);
    const N = 90, P = new Float32Array(N * 3); for (let i = 0; i < N; i++) P.set([(Math.random() - 0.5) * 6, Math.random() * 3, (Math.random() - 0.5) * 3], i * 3);
    const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(P, 3)); dust = new THREE.Points(dg, new THREE.PointsMaterial({ color: 0x9a948a, size: 0.012, transparent: true, opacity: 0.5, depthWrite: false })); dust.frustumCulled = false; scene.add(dust);
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), r = x.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,.5)'); r.addColorStop(0.4, 'rgba(255,255,255,.16)'); r.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = r; x.fillRect(0, 0, 64, 64);
    halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), color: tone, transparent: true, opacity: 0, depthWrite: false, fog: false })); halo.scale.set(3.6, 2.3, 1); halo.position.set(0, 1.0, -0.7); scene.add(halo);
    const sc = document.createElement('canvas'); sc.width = sc.height = 64; const sx = sc.getContext('2d'), sr = sx.createRadialGradient(32, 32, 6, 32, 32, 32); sr.addColorStop(0, 'rgba(0,0,0,1)'); sr.addColorStop(0.55, 'rgba(0,0,0,.8)'); sr.addColorStop(1, 'rgba(0,0,0,0)'); sx.fillStyle = sr; sx.fillRect(0, 0, 64, 64); shadeM = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false }); shadeG = new THREE.PlaneGeometry(2.5, 1.7); shadeG.rotateX(-Math.PI / 2);
    loadGrowthKit();
  }
  // the hunter himself, for the coats: he stands and breathes, with your gun in his hand
  let doll = null; const DP = { present: true, alive: true, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, onGround: true, act: 0, cast: 0, n: 0, weapon: 'sayo', coat: null };
  function hunter() { if (!doll) { const o = new THREE.Group(), a = makeAvatar(o, true); o.scale.setScalar(0.62); o.rotation.y = Math.PI; doll = { o: new THREE.Group(), a }; o.position.y = -0.42; doll.o.add(o); } return doll; }
  // a hand from the butcher's table: it comes up shut, thinks about it, and opens. Then it hangs there and is not quite still
  let paw = null; function hand(id) { if (!paw) { const D = makeHandDoll(null, { hook: 9 }); if (!D) return null; const o = new THREE.Group(), q = new THREE.Group(); D.root.position.y = 0.21; q.add(D.root); q.scale.setScalar(2.5); o.add(q); paw = { o, D, gripT: 9 }; } if (paw.D.now !== HANDS[id].look) { paw.D.now = HANDS[id].look; paw.D.put(HANDS[id].look); } paw.gripT = rise ? 0 : 9; return paw.o; }
  function tickPaw(dt) { const D = paw.D, T = paw.gripT += dt; if (T < 5) { const a = 1 - (1 - Math.min(1, T / 0.25)) ** 2, open = Math.min(1, Math.max(0, (T - 1.15) / 0.9)), sq = T < 1.15 ? 0.06 * Math.sin(T * 34) * Math.min(1, T * 2) : 0; D.alive = open; if (T < 1.15) D.pose('slack', 'fist', a + sq); else if (T < 2.6) D.pose('fist', 'flat', open * open * (3 - 2 * open), 0.7); else D.pose('flat', 'slack', Math.min(1, (T - 2.6) / 1.4), 0.4); } else { D.alive = 1; D.pose('slack', 'claw', 0.10 + 0.12 * Math.sin(t * 0.6)); } D.update(dt); }
  function hang(id) {   // a gun lies along -z, a blade stands on +y: both are laid level, about a metre and a half long
    if (HANDS[id]) return hand(id); if (id.startsWith('c.')) { DP.coat = id; return hunter().o; } if (made[id]) return made[id]; const tpl = glbTemplate(id); if (!tpl) return null;
    const blade = WEAPONS[id].slot === 2, o = new THREE.Group(), flies = !!WEAPONS[id].feud, one = flies ? withBones(tpl.scene) : tpl.scene.clone(true); if (flies) one.setRotationFromMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(-1, 0, 0))); else if (blade) one.rotation.z = -Math.PI / 2; else one.rotation.y = Math.PI / 2;
    const w = new THREE.Group(); w.add(one); w.updateMatrixWorld(true); if (blade && !flies) { const z = new THREE.Box3().setFromObject(w).getSize(new THREE.Vector3()); if (z.z > z.y * 1.05) { const q = new THREE.Group(); q.rotation.x = Math.PI / 2; q.add(one); w.add(q); w.updateMatrixWorld(true); } }   // flat side to the eye
    const b = new THREE.Box3().setFromObject(w), s = b.getSize(new THREE.Vector3()), k = Math.min(1.5 / Math.max(s.x, 0.01), 0.8 / Math.max(s.y, 0.01)), m = b.getCenter(new THREE.Vector3());
    for (const c of w.children) c.position.sub(m); w.scale.setScalar(k); o.add(w);
    if (WEAPONS[id].dual) { w.position.set(0, 0.13, 0.1); const q = w.clone(true); q.position.set(0, -0.13, -0.1); q.rotation.y = Math.PI; o.add(q); w.scale.multiplyScalar(0.86); q.scale.multiplyScalar(0.86); if (id === 'sayonara') { const pair = [one,q.children[0]]; sayoDisplay = pair.map((root,i)=>({bloom:makeSayonaraBloom(root,!!i),seal:makeSayonaraSeal(root.getObjectByName('cylinder'))})); } }
    if (flies) o.userData.one = one; return (made[id] = o);
  }
  // the creature of a signature skin: it takes off as soon as the weapon has risen, then again every now and then
  let soul = null, soulT = 0; const G4 = new THREE.Matrix4(), HP = { p: new THREE.Vector3(), s: 2.5 }, EY = new THREE.Vector3(), PM = [new THREE.Matrix4(), new THREE.Matrix4()], PH = { p: HP.p, s: 3.4 };
  function ensoul() {
    if (soul && (soul.of !== cur || soul.skin !== coat?.id)) { scene.remove(soul.root); soul = null; } const fam = coat?.r === 'condemned' && !coat.creature && !coat.body && !coat.shell && hasFamiliar(coat.gun); if (soul || !cur || !fam && !coat?.creature || !ready()) return;
    const env = scene.environment; soul = fam ? makeFamiliar(coat.gun, env) : makeCreature(coat.creature, env); soul.kind ??= 'fam'; soul.of = cur; soul.skin = coat.id; soulT = 0; scene.add(soul.root);
    if (soul.kind === 'pair') soul.guns = cur.children.slice(0, 2).map((o) => { let r = null; o.traverse((c) => { if (!r && c.name === 'cylinder') r = c.parent; }); return r; });
  }
  /** A gun that grew (vmShell.js) shows what it does with a streak: opens, and closes again. */
  function tickShell() { SKIN.fold.value = 0.44 + 0.44 * Math.cos(Math.max(0, showT - 0.6) * 0.8); }
  function tickSoul(dt) {
    soulT += dt; camera.getWorldPosition(EY); const T = soulT % 11;
    if (soul.kind === 'fam') { if (T > 1.3 && T - dt <= 1.3) soul.fly(5.6); let r = null; cur.traverse((c) => { if (!r && c.userData.growth) r = c.parent; }); r ??= cur; r.updateWorldMatrix(true, false); G4.copy(r.matrixWorld); HP.p.set(rack.position.x, 1.12, 1.7); soul.update(t, dt, { gun: G4, eye: EY, hover: { p: HP.p, s: 2.6 } }); return; }
    if (soul.kind === 'angel') { if (T > 1.3 && T - dt <= 1.3) soul.fly(4.6); let r = null; cur.traverse((c) => { if (!r && c.name === 'eye0') r = c.parent; }); r ??= cur; r.updateWorldMatrix(true, false); G4.copy(r.matrixWorld); HP.p.set(rack.position.x, 1.18, 1.75); soul.update(t, dt, { gun: G4, eye: EY, hover: HP, n: 14 + 14 * Math.sin(soulT * 0.4) }); return; }
    if (T > 1.3 && T - dt <= 1.3) soul.fly(5.2); soul.guns.forEach((g, i) => { g.updateWorldMatrix(true, false); PM[i].copy(g.matrixWorld); }); HP.p.set(rack.position.x, 1.10, 1.7); SKIN.fold.value = 0.35 - 0.35 * Math.sin(soulT * 0.7); soul.update(t, dt, { guns: PM, eye: EY, hover: PH, n: 0.5 + 0.4 * Math.sin(soulT * 0.4), thick: 1.8 });
  }
  // a coat that is a sword of its own (vmMoon.js) hangs in the place of the bare one, with its flower beside it: grey, then awake, then grey again
  const moons = {}, charms = {}; let moon = null, lotus = null, inside = null; const HANG = stillFlyer(), mA = new THREE.Vector3(), mU = new THREE.Vector3(0, 1, 0), mD = new THREE.Vector3(0, 0, -1);
  const clothe = (o, id) => { dress(o, coat?.body ? null : coat, WEAPONS[id].slot === 2, id); if (id === 'sayonara') for (const a of sayoDisplay ?? []) { a.bloom.setVisible(!coat); if(a.seal)a.seal.mesh.visible=!coat; } };
  function embody(dt) {
    const one = coat?.body && cur?.userData.one || null; if (inside && (inside !== one || moon.kind !== coat?.body)) { for (const c of inside.children) c.visible = true; moon.dispose(); lotus.root.removeFromParent(); inside = null; }
    if (!one) return; const B = BODY[coat.body]; if (!B.ready()) { B.load(); return; } const env = Object.values(glbTemplate(coat.gun)?.set.mats ?? {}).find((m) => m.envMap)?.envMap ?? scene.environment; moon = moons[coat.body] ??= B.make(env); lotus = charms[coat.body] ??= B.charm(env);
    if (!inside) { inside = one; for (const c of one.children) c.visible = false; one.add(moon.root, moon.loose, lotus.root); moon.fresh(); } one.updateWorldMatrix(true, false); G4.copy(one.matrixWorld).invert(); camera.getWorldPosition(EY).applyMatrix4(G4);
    const k = 0.5 - 0.5 * Math.cos(Math.max(0, showT - 1) * 0.55); mA.set(0.27, 0.02, 0.30); lotus.update(t, dt, { at: mA, up: mU, along: mD, k, scale: 2.6 }); moon.update(t, dt, { fly: HANG, fed: k, lotus: lotus.eye ?? mA, eye: EY });
  }
  const drop = () => { if (soul) { scene.remove(soul.root); soul = null; } if (cur) rack.remove(cur); cur = null; curId = null; };
  const api = {
    scene, camera,
    /** What hangs before the wall: a weapon id (and the coat on it) or null. from: it rises out of the open box, spinning. */
    show(id, from = false, skin = null) { want = id; coat = SKINS[skin] ?? null; if (id === curId && !from) { if (cur && WEAPONS[id]) clothe(cur, id); return; } drop(); showT = 0; rise = from ? 1 : 0; spin = from ? -2.6 : 0.5; spinV = from ? 5.2 : 0; tilt = tiltV = 0; zoomTo = 1; },
    /** The row of boxes, standing at number i. */
    row(on, i = atTo, jump = false) { if (!built) build(); if (on && !row) jump = true; row = on; atTo = i; roomAt = i; if (jump) at = i; if (!on) { openT = -1; } },
    /** Opens the box you stand at (sec long). shut() closes it. */
    burst(sec = 1.1) { openT = 0; openSpeed = 1 / sec; }, shut() { openT = -1; const b = boxes[CASKETS[Math.round(atTo)]]; b?.open(0); },
    /** How much is at stake, 0..1: the drawings come alive in the colour of tone(). */
    tension(k) { tenseTo = k; },
    tone(hex) { tone.set(hex); if (halo) halo.material.color.copy(tone).lerp(new THREE.Color(0x3a3634), 0.45); },
    /** Where the free space is: side -1 (left) .. 1 (right), lift: up a tall screen, share of the height. */
    set side(v) { side = v; }, set lift(v) { lift = v; }, set near(v) { near = v; },
    /** The hand on it: turn (px since the last call), let go, come closer. */
    drag(dx, dy = 0) { held = true; spin += dx * 0.011; tilt = Math.max(-1.3, Math.min(1.3, tilt + dy * 0.009)); spinV = spinV * 0.5 + dx * 0.35; }, release() { held = false; }, zoom(d) { zoomTo = Math.max(0.7, Math.min(2.6, zoomTo * Math.exp(-d * 0.0012))); },
    /** The hand on the hook shuts and opens once more. */
    grip() { if (paw) paw.gripT = 0; },
    /** For the tools. */
    /** onDark: called when the lamp is about to fail. */
    onDark: null, dark() { goneT = 0.001; }, get soul() { return soul; }, get cur() { return cur; }, pose(a) { spin = a; spinV = 0; if (cur) cur.rotation.set(0, a, 0); }, box: (id) => boxes[id],
    photo(R, w, h, a, bust = false) {   // the hanging weapon alone, over black and over white (the difference is its outline)
      const out = [], bg = scene.background, keep = scene.children.filter((o) => o.visible && !o.isLight && o !== rack && o !== soul?.root); for (const o of keep) o.visible = false; const c2 = new THREE.PerspectiveCamera(24, w / h, 0.05, 20); c2.position.set(0, 1.02, 4.2); c2.lookAt(0, 0.98, 0.45); if (bust) { c2.position.set(0, 1.36, 2.5); c2.lookAt(0, 1.34, 0.45); c2.fov = 14.5; c2.updateProjectionMatrix(); }
      cur.rotation.set(0, a, 0); cur.position.set(0, 0.98, 0.45); cur.scale.setScalar(1); if (soul) { soulT = 0; if (soul.S) soul.S.flight = -1; for (let i = 0; i < 10; i++) tickSoul(0.1); }   // seated, as it hangs now
      for (const v of [0, 1]) { scene.background = new THREE.Color(v, v, v); R.clear(); R.render(scene, c2); out.push(R.domElement.toDataURL('image/png')); } scene.background = bg; for (const o of keep) o.visible = true; return out;
    },
    update(dt, aspect) {
      if (!built) build(); t += dt; showT += dt; tickSkins(dt); tickEngrave(dt, true); W.uT.value = t; if (!scene.environment) { const m = glbTemplate('sayo')?.set.mats; const e = m && Object.values(m).find((q) => q.envMap)?.envMap; if (e) { scene.environment = e; scene.environmentIntensity = 0.9; } }
      at += (atTo - at) * (1 - Math.exp(-7 * dt)); if (Math.abs(atTo - at) < 0.001) at = atTo; tense += (tenseTo - tense) * (1 - Math.exp(-5 * dt)); W.uK.value = tense;
      { const was = goneT; goneT -= dt; if (was > 0 && goneT <= 0 && !cur) api.onDark?.(); } if (goneT < -1.5) goneT = 9 + Math.random() * 14; { const u = -goneT; gone = u <= 0 || (cur && showT < 4) ? 0 : ease(Math.min(1, u / 0.12)) * (u > 0.3 && u < 0.4 ? 0.25 : 1) * (1 - ease(Math.max(0, (u - 1.15) / 0.35))); if (W.uD.value !== gone) { W.uD.value = gone; key.intensity = 2.6 - 2.1 * gone; rimL.intensity = 2.4 - 1.2 * gone; } }   // the lamp
      const cx = row ? at * STEP : 0; if (openT >= 0) openT = Math.min(1, openT + dt * openSpeed);
      const down = cur && (!rise || showT > 1.1) ? 1 : 0; sink += (down - sink) * (1 - Math.exp(-(down ? 3.2 : 9) * dt)); if (sink < 0.001) sink = 0;   // once the thing hangs there the box goes back into the ground, so nothing stands behind it
      CASKETS.forEach((id, i) => { const seen = row && sink < 0.97 && Math.abs(i - at) < 1.7 && !(doll && cur === doll.o); let b = boxes[id]; if (seen && !b) { b = boxes[id] = makeCasket(id); if (b) { b.group.position.set(i * STEP, 0, 0); if (id === 'vestry') b.group.scale.setScalar(0.8);  scene.add(b.group); const q = new THREE.Mesh(shadeG, shadeM); q.position.y = 0.006; b.group.add(q); } } if (!b) return; b.group.visible = seen; if (!seen) return; b.update(dt); const mine = i === Math.round(atTo); if (mine && openT >= 0 && b.k !== openT) b.open(openT); else if ((!mine || openT < 0) && b.k > 0) b.open(0); b.group.position.y = -1.9 * sink; b.group.rotation.y = -0.32 + 0.05 * Math.sin(t * 0.4 + i) + (i - at) * 0.25; });
      if (want && curId !== want) { const o = hang(want); if (o) { cur = o; curId = want; if (WEAPONS[want]) clothe(o, want); rack.add(o); showT = 0; } }
      rack.position.x = cx;
      if (cur) { if (!held) { spin += (0.28 * (rise && showT < 1.6 ? 0 : 1) + spinV) * dt; spinV *= Math.exp(-(rise ? 2.1 : 3) * dt); tilt *= Math.exp(-0.7 * dt); } const k = ease(showT / (rise ? 1.0 : 0.4)); cur.rotation.set(tilt, spin, 0.04 * Math.sin(t * 0.9)); cur.position.set(0, rise ? 0.35 + 0.72 * k : 1.0 + 0.02 * Math.sin(t * 1.1), rise ? 0.75 * k : 0.55); cur.scale.setScalar(0.35 + 0.65 * k); }
      if (curId === 'sayonara' && !coat) for (const a of sayoDisplay ?? []) { const k=7.5*(1-Math.cos(t*.7)); a.bloom.update(dt,t,k,0,0,0,0); a.seal?.update(k,dt); }
      if (paw && cur === paw.o) tickPaw(dt);
      if (doll && cur === doll.o) { DP.n++; doll.a.update(dt, DP); }
      ensoul(); if (soul) tickSoul(dt); else if (coat?.shell) tickShell(); embody(dt);
      halo.position.x = cx; halo.material.opacity = cur ? 0.13 * ease(showT / 0.6) + (rise ? 0.35 * Math.max(0, 1 - showT / 1.6) : 0) : 0; rooms(); W.uS.value = aspect < 1 ? 0.58 : 0.66; W.uC.value.set(cx, 1.15); wall.position.x = floor.position.x = cx; key.position.x = cx - 2.6; rimL.position.x = cx + 2.5; rimL.target.position.x = cx; key.target.position.x = cx; dust.position.x = cx;
      const p = dust.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const v = 0.6 + (i % 7) * 0.16; let y = p.getY(i) + dt * air[0] * v; if (y > 3) y = 0; else if (y < 0) y = 3; p.setY(i, y); p.setX(i, p.getX(i) + dt * air[1] * Math.sin(t * 0.8 + i * 1.7)); } p.needsUpdate = true;
      zoom += (zoomTo - zoom) * (1 - Math.exp(-8 * dt)); const tall = aspect < 1, D = (tall ? (row && !cur ? 6.4 : 5.4) : row && !cur ? 4.4 : near ? 3.5 : 4.3), sh = tense * tense * 0.012; camera.aspect = aspect; camera.zoom = zoom; camera.position.set(cx + Math.sin(t * 0.21) * 0.06 + Math.sin(t * 41) * sh, (row && !cur ? 1.3 : 1.35) + Math.sin(t * 53) * sh, D); camera.lookAt(cx, tall ? 0.95 : row && !cur ? 0.62 : 1.0, 0);
      camera.setViewOffset(1000 * aspect, 1000, -side * 500 * aspect, lift * 1000, 1000 * aspect, 1000); camera.updateProjectionMatrix();
    },
    clear() { if (!built) return; drop(); want = null; row = false; openT = -1; tense = tenseTo = 0; side = lift = 0; near = false; for (const id in boxes) { boxes[id]?.open(0); if (boxes[id]) boxes[id].group.visible = false; } },
  };
  return api;
}
