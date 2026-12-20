// Renders the active boss (one THREE.Group, animated parts), hazard projectiles (moths, flasks, glaives, orbs),
// hazard pools (ground discs) and the Bell shrine.
import * as THREE from 'three';
import { buildBoss, buildBell, buildGlaive, buildMoth, buildFlask, buildWyrmSegment, buildHeadOrb, bossLitMaterials } from './bossMeshes.js';

const SEGS = 9;
export const BOSS_SCALE = 1.25;   // bosses read small at 20 m; hit capsules use the same factor (bossAI)

export function makeBossRender(scene) {
  const cache = {};   // id → {group, parts, extra}
  let cur = null, curId = null;

  // --- bell
  const bell = buildBell(); bell.group.visible = false; scene.add(bell.group);
  const beams = []; bell.group.traverse((o) => { if (o.name === 'beam') beams.push(o); });

  // --- projectile pools by kind (clones, tiny counts)
  const orbProto = buildHeadOrb(); for (const m of orbProto.userData.tintMats) m.color.set(0xffd27a);
  const makers = { glaive: buildGlaive, moth: buildMoth, flask: buildFlask, orb: () => orbProto.clone() };
  const projPool = {}; for (const k in makers) projPool[k] = [];
  const getProj = (kind, i) => { const p = projPool[kind]; while (p.length <= i) { const o = makers[kind](); scene.add(o); p.push(o); } return p[i]; };

  // --- pools: instanced discs
  const NP = 24, discGeo = new THREE.CircleGeometry(1, 20); discGeo.rotateX(-Math.PI / 2);
  const discs = new THREE.InstancedMesh(discGeo, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.38, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), NP);
  discs.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(NP * 3), 3); discs.frustumCulled = false; scene.add(discs);
  const m4 = new THREE.Matrix4(), col = new THREE.Color(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);

  function get(id) {
    if (!cache[id]) {
      let r; try { r = buildBoss(id); } catch { r = { group: new THREE.Group(), parts: {} }; }   // skinned-only bosses (stalker)
      const e = { ...r, extra: [] };
      if (id === 'wyrm') for (let i = 0; i < SEGS; i++) { const g = buildWyrmSegment(); g.visible = false; scene.add(g); e.extra.push(g); }
      r.group.visible = false; scene.add(r.group); cache[id] = e;
    }
    return cache[id];
  }
  function hide() { for (const mat of lit) mat.emissive.setRGB(0, 0, 0); if (cur) { cur.group.visible = false; for (const g of cur.extra) g.visible = false; } cur = null; curId = null; }

  const lit = bossLitMaterials(), flashC = new THREE.Color(), enrage = new THREE.Color(0xff2040), hitC = new THREE.Color(1, 0.95, 0.9);
  let t = 0;
  return {
    prewarm(ids) { for (const id of ids) get(id); },
    // boss: bossAI state or null; bellState: makeBell() state
    update(dt, boss, hazards, bellState, skinnedHas = null) {
      t += dt;
      // ---- boss
      if (!boss) hide();
      else {
        const id = boss.def.id; if (curId !== id) { hide(); cur = get(id); curId = id; }
        const { m } = boss, g = cur.group, P = cur.parts ?? {};
        const dead = m.state === 'dead' || !m.active, dk = dead ? Math.max(0, m.dieT / 1.2) : 1;
        g.visible = !m.hidden && (m.active || dead) && !skinnedHas?.(id);   // real model drawn by skinnedMobs
        const sc = BOSS_SCALE * (0.5 + 0.5 * dk) * (1 + 0.05 * m.hitFlash) * (boss.intro > 0 ? 1 - boss.intro / 1.6 * 0.6 : 1);
        g.scale.setScalar(id === 'choir' ? 1 : sc);
        if (id === 'choir') { g.position.set(boss.cx, m.y - boss.cfg.hover, boss.cz); g.rotation.y = 0; }
        else { g.position.set(m.x, m.y - (1 - dk) * 2, m.z); g.rotation.y = m.yaw; }
        const ph2 = boss.phase === 2, mv = boss.move, k = boss.mt;
        // hit flash (white) + phase-2 ember pulse (red) on the shared lit materials
        flashC.setRGB(0, 0, 0);
        if (ph2) flashC.copy(enrage).multiplyScalar(0.08 + 0.06 * Math.sin(t * 5));
        if (m.hitFlash > 0) flashC.lerp(hitC, Math.min(1, m.hitFlash) * 0.35);
        if (dead) flashC.setRGB(1, 0.8, 0.6).multiplyScalar(1 - dk);
        for (const mat of lit) mat.emissive.copy(flashC);
        // part animation (all optional; models may omit parts)
        const wob = Math.sin(t * 2);
        if (P.body) P.body.position.y = Math.sin(t * 1.6) * 0.06;
        if (P.sigil) { P.sigil.rotation.y = t * (ph2 ? 2.5 : 1.2); P.sigil.rotation.z = Math.sin(t) * 0.2; }
        if (P.staff) P.staff.rotation.x = mv === 'holyBeams' || mv === 'acolyteRing' ? -0.7 * Math.min(1, k * 3) : wob * 0.05;
        if (P.armL && P.armR) { const up = mv === 'leapSlam' && k < 0.4 ? -1.2 : mv === 'swipe' ? -1.4 * Math.sin(Math.min(1, k / 0.8) * Math.PI) : wob * 0.15; P.armL.rotation.x = up; P.armR.rotation.x = mv === 'swipe' ? up * 0.4 : -wob * 0.15; }
        if (P.head) P.head.rotation.y = Math.sin(t * 0.7) * 0.25;
        if (P.fistL && P.fistR) { const raise = (mv === 'shockwave' || mv === 'stomp') && k < 0.9 ? -1.6 * (k / 0.9) : (mv === 'shockwave' || mv === 'stomp') ? 0.4 : 0; P.fistL.rotation.x = raise; P.fistR.rotation.x = raise; }
        if (P.eye) P.eye.scale.setScalar(mv === 'eyeLaser' ? 1.3 + 0.15 * Math.sin(t * 30) : 1);
        if (P.torso) P.torso.rotation.y = mv === 'eyeLaser' ? 0 : Math.sin(t * 0.5) * 0.1;
        if (P.glaive) { P.glaive.visible = !boss.glaiveOut; P.glaive.rotation.x = mv === 'glaiveDash' ? -1.2 : mv === 'swipe' ? -2 * Math.sin(Math.min(1, k / 0.8) * Math.PI) : 0; }
        if (P.cape) P.cape.rotation.x = 0.1 + Math.sin(t * 2.3) * 0.06 + (mv === 'glaiveDash' && k > 0.85 ? 0.5 : 0);
        if (P.wingL && P.wingR) { const f = Math.sin(t * (mv === 'dive' ? 16 : 7)) * 0.5; P.wingL.rotation.z = f; P.wingR.rotation.z = -f; }
        if (P.heads) {
          const ents = [m, ...boss.parts];
          P.heads.forEach((h, i) => { const e = ents[i]; if (!e) return; h.position.set(e.x - g.position.x, e.y + e.height * 0.5 - g.position.y, e.z - g.position.z); h.rotation.y = e.yaw; h.scale.setScalar(sc); });
        }
        if (P.jaw) P.jaw.rotation.x = mv === 'burrow' || mv === 'arcLeap' ? 0.6 : 0.1 + Math.sin(t * 3) * 0.08;
        if (P.heldFlask) P.heldFlask.visible = mv !== 'flasks';
        if (P.tanks) P.tanks.position.y = Math.sin(t * 3) * 0.03;
        if (P.crown) P.crown.rotation.y = t * 0.4;
        if (P.eyes) P.eyes.visible = true;
        if (P.sword) P.sword.rotation.x = -0.9 + (mv === 'teleportStrike' ? -1.2 : mv === 'swipe' ? -1.6 * Math.sin(Math.min(1, k / 0.8) * Math.PI) : 0);
        if (P.halo) { P.halo.rotation.z = t * (ph2 ? 1.6 : 0.6); }
        if (P.wings) P.wings.rotation.y = Math.sin(t * 1.2) * 0.08;
        if (P.phase2) P.phase2.visible = ph2;
        if (P.horn) P.horn.rotation.x = mv === 'shockwave' ? -0.8 : 0;
        // wyrm body
        cur.extra.forEach((sg, i) => {
          const e = boss.parts[i]; if (!e) { sg.visible = false; return; }
          sg.visible = !e.hidden && g.visible !== false && !(dead && dk <= 0);
          sg.position.set(e.x, e.y + 1.0 * sc - (1 - dk) * 2, e.z); sg.rotation.y = e.yaw; sg.scale.setScalar(sc * (1 - i * 0.045));
        });
      }
      // ---- projectiles
      const used = {}; for (const k in projPool) used[k] = 0;
      for (const p of hazards.projs) {
        const kind = makers[p.kind] ? p.kind : 'orb', o = getProj(kind, used[kind]++);
        o.visible = true; o.position.set(p.x, p.y, p.z);
        if (kind === 'orb') { o.scale.setScalar(p.r * 1.8 * (0.9 + 0.15 * Math.sin(t * 12 + p.age * 7))); o.rotation.y = p.age * 4; }
        else if (kind === 'glaive') o.rotation.y = p.age * (p.spin || 14);
        else { const sp = Math.hypot(p.vx ?? 0, p.vz ?? 0); if (sp > 0.01) o.rotation.y = Math.atan2(p.vx, p.vz); if (kind === 'flask') o.rotation.x = p.age * 9;
          const w = o.userData.wings; if (w) { const f = Math.sin(t * 28 + p.age * 3) * 0.8; w[0].rotation.z = f; w[1].rotation.z = -f; } }
      }
      for (const k in projPool) for (let i = used[k]; i < projPool[k].length; i++) projPool[k][i].visible = false;
      // ---- pools
      let n = 0;
      for (const o of hazards.pools) {
        if (n >= NP) break;
        const life = Math.min(1, o.t / 0.5, (o.max - o.t) / 0.3 + 0.2);
        m4.compose(v.set(o.x, o.y + 0.04 + n * 0.002, o.z), q.setFromAxisAngle(Y, t * 0.3 + n), s.set(o.r * life, 1, o.r * life));
        discs.setMatrixAt(n, m4); discs.setColorAt(n, col.set(o.color).multiplyScalar(0.6 + 0.2 * Math.sin(t * 4 + n))); n++;
      }
      discs.count = n; discs.instanceMatrix.needsUpdate = true; if (discs.instanceColor) discs.instanceColor.needsUpdate = true;
      // ---- bell
      const bs = bellState, show = bs && bs.phase !== 'idle';
      bell.group.visible = !!show;
      if (show) {
        bell.group.position.set(bs.x, bs.y, bs.z);
        const swing = bs.toll > 0 ? Math.sin(t * 6) * 0.5 * Math.min(1, bs.toll) : bs.phase === 'tolling' ? Math.sin(t * 1.5) * 0.06 : 0;
        bell.bell.rotation.x = swing;
        for (const o of beams) o.visible = bs.phase === 'ready';
      }
    },
    reset() { hide(); },
  };
}
