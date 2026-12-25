// The partner, as seen by the other player: the huntress in the long coat, rigged (tools/pipeline/py/partner.py) and posed every frame by
// partnerPose.js: strides tied to the real speed, aim, recoil, cuts, jumps, dashes. She carries the weapon the partner really holds.
// A fallen partner is a body on the floor under a dark crimson mark; raised, she gets back up.
import * as THREE from 'three';
import { gltfLoader } from '../core/gltf.js';
import { assetBuffer } from '../core/assets.js';
import { WEAPONS } from '../data/weapons.js';
import { glbTemplate } from '../combat/vmGlb.js';
import { makeFlyer } from '../combat/melee/flying.js';
import { LONE } from '../combat/melee/course.js';
import { makePartnerPose, BONES } from './partnerPose.js';
import { GRIPS } from '../combat/vmArms.js';
import { dress } from '../combat/vmSkin.js';
import { BODY } from '../combat/vmBody.js';
import { SKINS } from '../progression/skins.js';
import { WARDROBE } from '../progression/wardrobe.js';
import { HANDS } from '../progression/hands.js';
import { ready } from '../combat/vmSignature.js';
import { makeCreature } from '../combat/vmSignature2.js';
import { hasFamiliar, makeFamiliar } from '../combat/vmFamiliars.js';
import { coatable, markCoat, wornOver, loadGrowthKit } from './coatLook.js';
import partnerGlb from '../assets/partner.glb';

const HEIGHT = 1.8;

/** The Unburied is not held: a stiff copy of it flies before its hunter, moved by the same code as in the first person. */
function afloat(scene) { const o = new THREE.Group(); scene.traverse((m) => { if (m.isMesh) o.add(new THREE.Mesh(m.geometry, m.material)); }); return o; }
const longGun = (w) => !!GRIPS[w]?.L;   // held with both hands
// The held weapon in world size: geometry of the viewmodel's GLB with plain materials (the physical ones are for a gun 40 cm from the eye)
function makeHeld(parent, prep) {
  const g = new THREE.Group(), gl = new THREE.Group(); parent.add(g, gl); const made = {}; let id = null, cur = null, off = null, soul = null; const A = new THREE.Vector3(), B = new THREE.Vector3(), GM = new THREE.Matrix4(), PM = [new THREE.Matrix4(), new THREE.Matrix4()], HOV = { p: new THREE.Vector3(), s: 1.7 }, souls = {};
  const plain = new Map(), matOf = (m) => { let q = plain.get(m); if (!q) plain.set(m, q = new THREE.MeshStandardMaterial({ map: m.map ?? null, color: m.color ?? 0x888888, metalness: Math.min(0.55, m.metalness ?? 0), roughness: Math.max(0.35, m.roughness ?? 0.5), emissive: m.emissive ?? 0, emissiveMap: m.emissiveMap ?? null, emissiveIntensity: Math.min(0.8, m.emissiveIntensity ?? 0) })); return q; };
  function build(w, skin, hand = 0) {
    const W = WEAPONS[w], tpl = glbTemplate(w), blade = W.slot === 2, o = new THREE.Group(); o.userData.stub = !tpl;
    if (tpl) {
      const c = w === 'unburied' ? afloat(tpl.scene) : tpl.scene.clone(true); c.traverse((m) => { if (m.isMesh) { if (!skin || SKINS[skin].body) m.material = matOf(m.material); m.frustumCulled = false; m.castShadow = true; } }); c.userData.side = hand ? 0 : 1; if (skin && !SKINS[skin].body) dress(c, SKINS[skin], blade, w); c.updateMatrixWorld(true); if (w === 'unburied') { o.add(c); o.userData.gun = c; return o; }
      const b = new THREE.Box3().setFromObject(c); const len = blade ? b.max.y : -b.min.z; c.scale.multiplyScalar(Math.min(1.5, Math.max(0.3, (blade ? 1.22 * len : longGun(w) ? Math.max(0.48, len) : 0.62 * len) / Math.max(0.05, len)))); o.add(c); o.userData.gun = c;   // true to size: a rifle is a rifle
    } else {
      const m = new THREE.MeshStandardMaterial({ color: blade ? 0xb8bcc8 : 0x2a2a30, metalness: 0.5, roughness: 0.4 }), L = blade ? 1 : W.slot === 1 ? 0.3 : 0.7;
      const q = new THREE.Mesh(new THREE.BoxGeometry(blade ? 0.015 : 0.04, blade ? L : 0.06, blade ? 0.05 : L), m); if (blade) q.position.y = L / 2 + 0.05; else q.position.set(0, 0.04, -L / 2 + 0.05); o.add(q);
    }
    return o;
  }
  const get = (w, skin, hand) => { const k = `${w}|${skin ?? ''}|${hand}`; if (!made[k] || (made[k].userData.stub && glbTemplate(w))) made[k] = build(w, skin, hand); return made[k]; };
  function set(w, skin = null) {
    if (skin && SKINS[skin]?.gun !== w) skin = null; const k = `${w}|${skin ?? ''}`; if (k === id && !(cur?.userData.stub && glbTemplate(w))) return;
    id = k; if (cur) cur.removeFromParent(); if (off) gl.remove(off); if (soul) parent.remove(soul.root); cur = off = soul = null; if (!WEAPONS[w]) return;
    cur = get(w, skin, 0); g.add(cur); if (GRIPS[w]?.dual) { off = get(w, skin, 1); gl.add(off); }
  }
  // what lives in a Condemned weapon, seen from a distance: it takes off when the partner looks the weapon over, and goes back when they are done
  function tick(t, dt, act, look) {
    const s = SKINS[id?.split('|')[1]], fam = s?.r === 'condemned' && !s.creature && !s.body && hasFamiliar(s.gun); if (!fam && !s?.creature || !cur?.userData.gun) return; if (!ready()) { loadGrowthKit(); return; }
    const env = Object.values(glbTemplate(s.gun)?.set.mats ?? {}).find((m) => m.envMap)?.envMap;
    if (!soul) { soul = souls[s.id]; if (!soul) { soul = souls[s.id] = fam ? makeFamiliar(s.gun, env, { few: true }) : makeCreature(s.creature, env, { few: true }); prep?.(soul.root); } soul.seen = look; parent.add(soul.root); }
    if (look !== soul.seen) { soul.seen = look; if (look) soul.fly?.(fam ? 3.9 : undefined); else soul.land?.(); }
    if (act) { soul.last = t; (soul.at ??= [-9, -9])[(soul.k = 1 - (soul.k ?? 0))] = t; } const shot = t - (soul.last ?? -9), into = (M, h) => { h.updateMatrix(); const c = h.children[0]; c.updateMatrix(); const q = c.userData.gun ?? c.children[0]; q.updateMatrix(); return M.copy(h.matrix).multiply(c.matrix).multiply(q.matrix); };
    if (soul.halves) { A.set(-0.5, 1.62, -1.6); HOV.p.set(-0.02, 1.62, -0.62); into(PM[0], gl); into(PM[1], g); soul.update(t, dt, { guns: PM, eye: A, hover: HOV, n: 0.4, shots: (soul.at ?? [-9, -9]).map((x) => t - x), thick: 1.6 }); return; }
    g.updateMatrix(); cur.updateMatrix(); const q = cur.userData.gun; q.updateMatrix(); GM.copy(g.matrix).multiply(cur.matrix).multiply(q.matrix); A.set(-0.5, 1.62, -1.6); HOV.p.set(fam ? -0.05 : -0.02, 1.62, -0.62); soul.update(t, dt, { gun: GM, eye: A, hover: HOV, n: shot < 2 ? 26 : 14, shot });
  }
  // a sword with a body of its own (vmMoon.js) stands in the place of the bare one
  const moons = {}; let moon = null; const MA = new THREE.Matrix4(), look = new THREE.Vector3(), lookL = new THREE.Vector3(); let mt = 0;
  function embody(dt) {
    const kind = SKINS[id?.split('|')[1]]?.body, B = BODY[kind], on = !!B && !!fly; if (moon && moon.kind !== kind) { if (moon.on) { moon.on = false; moon.dispose(); } if (on) moon = null; } if (!on) { if (moon?.on) { moon.on = false; moon.dispose(); for (const c of steel.children) c.visible = true; } return; }
    if (!B.ready()) { B.load(); return; } if (!moon) moon = moons[kind] ?? null; if (!moon) { moon = moons[kind] = B.make(Object.values(glbTemplate('unburied')?.set.mats ?? {}).find((m) => m.envMap)?.envMap, { few: true }); prep?.(moon.root); prep?.(moon.loose); moon.loose.children[0].onBeforeRender = (r, s, c) => look.setFromMatrixPosition(c.matrixWorld); }
    if (!moon.on || moon.root.parent !== steel) { moon.on = true; steel.add(moon.root); air.add(moon.loose); moon.fresh(); } for (const c of steel.children) c.visible = c === moon.root;
    moon.loose.position.copy(fly.still.cp); moon.loose.quaternion.copy(fly.still.cq); moon.loose.updateWorldMatrix(true, false); lookL.copy(look).applyMatrix4(MA.copy(moon.loose.matrixWorld).invert()); moon.update(mt += dt, dt, { fly, fed: 0.4, lotus: null, eye: lookL });
  }
  // the flying sword: orders come one by one
  const air = new THREE.Group(), steel = new THREE.Group(); air.position.y = 1.5; air.add(steel); parent.add(air); let fly = null, blow = 0; const eyeP = new THREE.Vector3(), eyeQ = new THREE.Quaternion(), eyeS = new THREE.Vector3();
  /** pitch: where the partner looks; at() → { x, y, z, yaw } of the partner in the world, for the swords that come along. */
  function flight(dt, act, pitch, dash, at, ghostCrown, art, prey, hunt) {
    if (art) { ghostCrown?.(at, id?.split('|')[1]); if (fly && id?.startsWith('unburied|')) fly.strike('crown', 1, { dist: 3, reach: 6 }); }
    const on = id?.startsWith('unburied|') && cur && !cur.userData.stub; air.visible = !!on; if (!on) { fly = null; embody(dt); return; }
    if (cur.parent !== steel) { steel.clear(); steel.add(cur); } if (!fly) { fly = makeFlyer(new THREE.Object3D(), steel, {}); fly.summon(); blow = 0; } fly.style = SKINS[id.split('|')[1]]?.body ?? null;
    air.rotation.x = pitch * 0.6; air.updateWorldMatrix(true, false); air.matrixWorld.decompose(eyeP, eyeQ, eyeS); fly.see(eyeP, eyeQ, 1);   // it flies in the world here too, at the same bodies
    if (hunt || (act && !dash)) {
      const fin = blow % 3 === 2, G = prey?.({ x: eyeP.x, y: eyeP.y, z: eyeP.z }, at().yaw, pitch, hunt ? 6 : fin ? 4 : 1, hunt ? 24 : 15) ?? []; blow++;
      if (hunt) { if (G.length) fly.hunt(['serpent', 'bolt', 'rings'][blow % 3], G); else fly.strike('millstone', 1, { dist: 5, reach: 8 }); }
      else if (G.length && (Math.hypot(G[0].x - eyeP.x, G[0].z - eyeP.z) > 4.6 || Math.random() < 0.55)) fly.hunt(G.length > 1 ? ['serpent', 'needle', 'rings'][blow % 3] : LONE[Math.floor(Math.random() * LONE.length)], G);
      else fly.strike(fly.next(fin), 1, G.length ? { at: G[0], live: G[0].live, reach: 14 } : { dist: 4, reach: 8 });
    } else if (act) fly.strike('sweep', 1, { dist: 4, reach: 8 });
    fly.update(dt); embody(dt);
  }
  return { g, get moon() { return moon; }, gl, set, tick, flight };
}

/** bare: only the hunter, no marks over the head (the hall dresses one). */
export function makeAvatar(scene, bare = false, prep = null, ghostCrown = null, prey = null) {
  const g = new THREE.Group(); g.visible = false;
  const body = new THREE.Group(); g.add(body);
  const glow = new THREE.MeshBasicMaterial({ color: 0xff3048, transparent: true, opacity: 0.9, depthWrite: false });
  const sigil = new THREE.Mesh(new THREE.OctahedronGeometry(0.11), glow); sigil.position.y = 2.25; sigil.visible = !bare; g.add(sigil);
  // over the fallen: a tall dim shaft and a ring on the floor, seen across a nave
  const mark = new THREE.MeshBasicMaterial({ color: 0xa00818, transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.3, 5, 10, 1, true), mark); shaft.position.y = 2.5; shaft.visible = false; g.add(shaft);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.03, 4, 32), glow); ring.rotation.x = Math.PI / 2; ring.position.y = 0.05; ring.visible = false; g.add(ring);
  // stand-in until the GLB arrives: a dark silhouette of the same size
  const stub = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.4, HEIGHT, 8), new THREE.MeshStandardMaterial({ color: 0x2a2428, roughness: 0.9 }));
  stub.position.y = HEIGHT / 2; body.add(stub);
  const held = makeHeld(body, prep), mats = [], coats = []; let rig = null, coat = null, over = [], paw = null, skin = null, metal0 = 0; const GLOW = new THREE.Color();   // paw: what his hands are made of; skin: what is worn on them (progression/hands.js)
  assetBuffer(partnerGlb).then((buf) => gltfLoader().parse(buf, '', (gltf) => {
    const s = gltf.scene, bones = {}, rest = {}, restInv = {}, q0 = {}; s.updateMatrixWorld(true);
    s.traverse((o) => {
      if (o.isBone && BONES.includes(o.name)) bones[o.name] = o;
      if (!o.isMesh) return;
      const m = o.material; m.side = THREE.FrontSide; m.transparent = false; m.metalness = Math.min(m.metalness, 0.4);
      if (m.map) { m.emissiveMap = m.map; m.emissive = new THREE.Color(0xb0a098); }   // readable in the dark naves
      if (m.name === 'glove') { paw = m; metal0 = m.metalness; } else markCoat(o); coats.push(coatable(m, m.name !== 'glove')); mats.push(m); o.frustumCulled = false; o.castShadow = true;
    });
    for (const b of BONES) { restInv[b] = bones[b].matrixWorld.clone().invert(); rest[b] = bones[b].getWorldPosition(new THREE.Vector3()); q0[b] = bones[b].getWorldQuaternion(new THREE.Quaternion()); }
    const pq = (b) => (bones[b].parent.isBone ? null : bones[b].parent.getWorldQuaternion(new THREE.Quaternion()));
    rig = { bones, q0, rest, restInv, pose: makePartnerPose(rest), rootQ: pq('hips').invert(), rootM: bones.hips.parent.matrixWorld.clone().invert() };
    body.remove(stub); body.add(s);
  })).catch((e) => console.warn('partner', e));
  scene.add(g);
  const qw = {}; for (const b of BONES) qw[b] = new THREE.Quaternion(); const qi = new THREE.Quaternion();
  function apply() {   // model-space rotations → local bone quaternions
    const { bones, q0, pose, rootQ, rootM } = rig;
    for (const b of BONES) {
      qw[b].copy(pose.D[b]).multiply(q0[b]); const o = bones[b], p = o.parent;
      if (b === 'hips') { o.quaternion.copy(rootQ).multiply(qw[b]); o.position.copy(pose.P.hips).applyMatrix4(rootM); }
      else o.quaternion.copy(qi.copy(qw[p.name]).invert()).multiply(qw[b]);
    }
    held.g.position.copy(pose.weapon.p); held.g.quaternion.copy(pose.weapon.q); held.gl.position.copy(pose.weaponL.p); held.gl.quaternion.copy(pose.weaponL.q);
  }
  /** Dresses the hunter in a coat of the wardrobe (null: the old one). */
  function wear(id) {
    if (!rig || (coat?.id ?? null) === (id ?? null)) return; const c = WARDROBE[id] ?? null; if (c?.on && !ready()) { loadGrowthKit(); return; }
    coat = c; for (const f of coats) f(c); for (const o of over) { o.removeFromParent(); o.geometry.dispose(); } over = [];
    const env = Object.values(glbTemplate('sayo')?.set.mats ?? {}).find((m) => m.envMap)?.envMap ?? null; for (const { bone, mesh } of wornOver(c, env)) { mesh.matrixAutoUpdate = false; mesh.matrix.copy(rig.restInv[bone]); rig.bones[bone].add(mesh); over.push(mesh); }
  }
  const s = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, t: 0, alive: null, on: false, n: -1, nx: 0, ny: 0, nz: 0, vx: 0, vz: 0, age: 0, act: null, cast: null, stale: 0 };
  const snap = (P) => Object.assign(s, { x: P.x, y: P.y, z: P.z, nx: P.x, ny: P.y, nz: P.z, vx: 0, vz: 0, age: 0 });
  return {
    group: g, wear, get rig() { return rig; }, state: s,
    // 20 poses a second arrive over the network: between them the partner is carried on along their last velocity, then eased
    update(dt, P) {
      if (!P || !P.present) { g.visible = false; s.on = false; return; }
      g.visible = true; s.t += dt;
      const alive = !!P.alive; if (!s.on || alive !== s.alive || Math.hypot(P.x - s.x, P.z - s.z) > 8) { snap(P); if (!s.on) { s.yaw = P.yaw; s.act = P.act; s.cast = P.cast; s.art = P.art; } }
      s.on = true; s.alive = alive; s.age += dt;
      const fresh = P.n !== undefined ? P.n !== s.n : P.x !== s.nx || P.z !== s.nz || s.age > 0.1;
      if (fresh) {
        const T = Math.max(0.03, Math.min(0.2, s.age)), k = 0.6; let vx = (P.x - s.nx) / T, vz = (P.z - s.nz) / T; const v = Math.hypot(vx, vz); if (v > 60) { vx = vz = 0; }
        s.vx += (vx - s.vx) * k; s.vz += (vz - s.vz) * k; if (v < 0.05) s.vx = s.vz = 0; Object.assign(s, { n: P.n, nx: P.x, ny: P.y, nz: P.z, age: 0 });
      }
      const ex = Math.min(s.age, 0.09), k = 1 - Math.exp(-dt * 13), px = s.x, pz = s.z;
      s.x += s.vx * dt; s.z += s.vz * dt; s.x += (s.nx + s.vx * ex - s.x) * k; s.z += (s.nz + s.vz * ex - s.z) * k; s.y += (P.y - s.y) * (1 - Math.exp(-dt * 18));
      if (s.age > 0.25) s.vx = s.vz = 0;   // silence on the line: stop, do not run off
      if (alive) { let dy = P.yaw - s.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); s.yaw += dy * k; s.pitch += (P.pitch - s.pitch) * k; if (P.weapon) s.weapon = P.weapon; }   // a body keeps lying the way it fell
      const mx = s.x - px, mz = s.z - pz, dist = Math.hypot(mx, mz), c = Math.cos(s.yaw), n = Math.sin(s.yaw), id = s.weapon ?? 'sayo', W = WEAPONS[id];
      const act = s.act !== undefined && P.act !== undefined && P.act !== s.act, cast = s.cast !== undefined && P.cast !== undefined && P.cast !== s.cast, art = s.art !== undefined && P.art !== undefined && P.art !== s.art; const hunt = s.hunt !== undefined && P.hunt !== undefined && P.hunt !== s.hunt; s.act = P.act; s.cast = P.cast; s.art = P.art; s.hunt = P.hunt;
      g.position.set(s.x, s.y, s.z); g.rotation.y = s.yaw; held.set(id, P.skin); wear(P.coat); if (paw && (skin?.id ?? null) !== (P.hands ?? null)) { skin = HANDS[P.hands] ?? null; paw.color.setHex(skin?.tint ?? 0xffffff); if (skin) paw.color.multiplyScalar(2.2); paw.metalness = skin ? (skin.metal ? 0.7 : 0.1) : metal0; }
      if (rig && dt > 0) {
        rig.pose.step({ dt, dist, lx: (mx * c - mz * n) / dt, lz: (mx * n + mz * c) / dt, pitch: s.pitch, ground: P.onGround !== false, dash: !!P.dashing, dead: !alive, kind: W?.slot === 2 ? 'blade' : longGun(id) ? 'heavy' : 'gun', dual: !!GRIPS[id]?.dual, act, cast, firing: !!P.firing, look: !!P.look });
        apply(); held.tick(s.t, dt, act, !!P.look && alive); held.flight(dt, act && alive, s.pitch, !!P.dashing, () => s, ghostCrown, art && alive, prey, hunt && alive);
      }
      // the fall: knees first, then flat on the back; the same way up again
      const d = rig ? rig.pose.state.dead : alive ? 0 : 1, f = alive ? d * d * (3 - 2 * d) : d * d;
      body.rotation.x = f * 1.55; body.position.set(0, f * 0.06 - Math.sin(Math.min(1, d) * Math.PI) * (alive ? 0.36 : 0.12), -f * 0.75);
      const tint = P.sande && alive ? 0x3a9ab0 : 0xb0a098; for (const m of mats) if (m.emissiveMap) m.emissive.setHex(tint); if (paw && skin) { paw.emissive.setHex(skin.tint).multiplyScalar(1.5).add(GLOW.setHex(skin.glow)); if (P.sande && alive) paw.emissive.lerp(GLOW.setHex(tint), 0.5); }
      const pulse = 0.5 + 0.5 * Math.sin(s.t * 2.4); sigil.rotation.y = s.t * 2; sigil.position.y = (alive ? 2.25 : 1.1) + Math.sin(s.t * 2.5) * 0.06; sigil.scale.setScalar(alive ? 1 : 1.7);
      glow.color.setHex(alive ? 0xff3048 : 0x8a0614); shaft.visible = ring.visible = !alive; mark.opacity = 0.08 + 0.07 * pulse; ring.scale.setScalar(1 + 0.08 * pulse);
    },
  };
}
