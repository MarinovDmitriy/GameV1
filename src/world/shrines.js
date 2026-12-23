// Shrines (RoR2 interactables), dark-fantasy flavour. Logic is plain data; makeShrineRender draws them.
//   chance   — Shrine of Chance: pay 15% max HP, 45% to receive a card (3 gifts, then it goes dark)
//   combat   — Shrine of Combat: summons an elite pack; slay it and a reliquary rises at the shrine
//   mountain — Shrine of the Mountain: the next Bell boss has double HP, its rewards are doubled
//   press    — Press of Flesh: shows one card; each use takes a random card of the same rarity from you and gives the one on show (3 uses)
//   quest    — Restless Grave: an errand (progression/quests.js)
//   merchant — the Bloodmoon Mask: three dark bargains, one is yours for the run (progression/pacts.js); leaves after a while
//   relic    — Relic Altar: take the relic it holds (replaces yours)
import * as THREE from 'three';
import { glbParts } from './glbProps.js';
import { RELIC_IDS } from '../progression/relics.js';

export const SHRINE = { first: 45, every: 150, maxAlive: 4, chanceCost: 0.15, chanceP: 0.45, chanceGifts: 3 };
export const SHRINE_TYPES = {
  chance:   { name: 'Shrine of Chance',   color: 0xffc94a, verb: 'PRAY (15% HP)' },
  combat:   { name: 'Shrine of Combat',   color: 0xff3048, verb: 'CHALLENGE' },
  mountain: { name: 'Shrine of the Mountain', color: 0x9fd8ff, verb: 'INVOKE' },
  press:    { name: 'Press of Flesh',     color: 0xc01828, verb: 'FEED IT A CARD' },
  quest:    { name: 'Restless Grave',     color: 0x8fc8ff, verb: 'HEAR THE DEAD' },
  merchant: { name: 'The Bloodmoon Mask',  color: 0xd0142a, verb: 'BARGAIN' },
  relic:    { name: 'Relic Altar',        color: 0xb07aff, verb: 'TAKE' },
};
const WEIGHTS = { chance: 40, combat: 25, mountain: 12, relic: 20, press: 22 };

const PRESS_COLOR = { white: 0xd8d0c4, blue: 0x5a9aff, purple: 0xb060ff, gold: 0xffc040 };

export function makeShrines() { return { list: [], t: 0, seq: 0, spawned: 0 }; }

// ctx: { rng, player, half, groundY(x,z), blocked(x,z) }
export function tickShrines(S, dt, ctx) {
  S.t += dt;
  const due = SHRINE.first + S.spawned * SHRINE.every;
  if (S.t < due || S.list.filter((s) => s.state !== 'gone' && WEIGHTS[s.type]).length >= SHRINE.maxAlive) return null;
  S.spawned++;
  // first one is always a Relic Altar so every run gets to try relics early
  const type = S.spawned === 1 ? 'relic' : ctx.rng.weighted(WEIGHTS);
  return spawnShrine(S, type, ctx);
}
export function spawnShrine(S, type, ctx, at = null) {
  let x, z;
  if (at) ({ x, z } = at);
  else for (let k = 0; k < 30; k++) {
    const H = ctx.half - 6; x = ctx.rng.range(-H, H); z = ctx.rng.range(-H, H);
    if (Math.hypot(x - ctx.player.x, z - ctx.player.z) > 14 && !ctx.blocked?.(x, z) && S.list.every((o) => Math.hypot(o.x - x, o.z - z) > 10)) break;
  }
  const press = type === 'press' ? ctx.pressCard?.() ?? null : null; if (type === 'press' && !press) type = 'chance';
  const s = { press, id: ++S.seq, type, x, z, y: ctx.groundY(x, z), state: 'idle', gifts: 0, relic: type === 'relic' ? ctx.rng.pick(RELIC_IDS) : null, t: 0, pack: [] };
  S.list.push(s);
  return s;
}
export const nearestShrine = (S, x, z, r) => {
  let best = null, bd = r;
  for (const s of S.list) { if (s.state !== 'idle') continue; const d = Math.hypot(s.x - x, s.z - z); if (d < bd) { bd = d; best = s; } }
  return best;
};

// ---------------------------------------------------------------- render
export function makeShrineRender(scene) {
  const stone = new THREE.MeshStandardMaterial({ color: 0x2a2630, roughness: 0.9, flatShading: true });
  const trim = new THREE.MeshStandardMaterial({ color: 0x5a4a3a, roughness: 0.5, metalness: 0.6, flatShading: true });
  const geo = {
    base: new THREE.CylinderGeometry(1.4, 1.7, 0.4, 8), step: new THREE.CylinderGeometry(1.0, 1.2, 0.35, 8),
    pillar: new THREE.CylinderGeometry(0.35, 0.5, 1.6, 6), cap: new THREE.CylinderGeometry(0.75, 0.45, 0.3, 8),
    crystal: new THREE.OctahedronGeometry(0.42), ring: new THREE.TorusGeometry(1.25, 0.05, 4, 32),
    beam: new THREE.CylinderGeometry(0.25, 0.6, 14, 10, 1, true),
  };
  const views = new Map();
  // the Bloodmoon Mask: it hangs in the air over a pool of blood and looks at you
  function buildMerchant(s) {
    const g = new THREE.Group(), who = new THREE.Group(); g.add(who);
    for (const { g: geo2, m } of glbParts('merchant') ?? []) { const mat = m.clone(); mat.emissive = new THREE.Color(0xffffff); mat.emissiveMap = mat.map; mat.emissiveIntensity = 0.32; mat.side = THREE.DoubleSide; who.add(new THREE.Mesh(geo2, mat)); }
    const glow = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
    const eyes = [-1, 1].map((k) => { const o = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), glow(0xff1a2a, 0.95)); o.scale.set(1.7, 0.7, 0.6); o.position.set(k * 0.2, 0.07, 0.05); who.add(o); return o; });
    who.position.y = 1.75;
    const beamM = glow(0xd0142a, 0.16), beam = new THREE.Mesh(geo.beam, beamM); beam.position.y = 9; g.add(beam);
    const poolM = new THREE.MeshStandardMaterial({ color: 0x3a0208, roughness: 0.08, metalness: 0.2 }), pool = new THREE.Mesh(new THREE.CircleGeometry(1.25, 28), poolM); pool.rotation.x = -Math.PI / 2; pool.position.y = 0.03; g.add(pool);
    // three drops circle it: the three bargains
    const wares = [0, 1, 2].map(() => { const o = new THREE.Mesh(geo.crystal, glow(0xff2a40, 0.85)); o.scale.set(0.16, 0.3, 0.16); g.add(o); return o; });
    g.position.set(s.x, s.y, s.z); scene.add(g);
    return { g, who, eyes, wares, beamM, merchant: true };
  }
  // the Press of Flesh: a black screw press with iron jaws, blood in the trough and the promised card hanging in the light
  function buildPress(s) {
    const g = new THREE.Group(), iron = new THREE.MeshStandardMaterial({ color: 0x1c181c, roughness: 0.45, metalness: 0.8, flatShading: true }), gore = new THREE.MeshStandardMaterial({ color: 0x4a0208, roughness: 0.12, metalness: 0.15 }), bone = new THREE.MeshStandardMaterial({ color: 0xb8a888, roughness: 0.8, flatShading: true });
    const c = new THREE.Color(PRESS_COLOR[s.press.rarity] ?? 0xc01828), glow = new THREE.MeshBasicMaterial({ color: c, toneMapped: false }), beamM = new THREE.MeshBasicMaterial({ color: 0xc01828, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
    const put = (gg, m, x, y, z, rz = 0, rx = 0) => { const o = new THREE.Mesh(gg, m); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); g.add(o); return o; }, B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
    put(B(2.3, 0.35, 1.5), iron, 0, 0.18, 0); put(B(1.7, 0.45, 1.1), iron, 0, 0.55, 0); put(B(1.5, 0.06, 0.9), gore, 0, 0.8, 0);
    for (const k of [-1, 1]) { put(B(0.24, 2.7, 0.34), iron, k * 1.0, 1.6, 0); put(new THREE.ConeGeometry(0.16, 0.7, 5), iron, k * 1.0, 3.3, 0); for (let i = 0; i < 5; i++) put(new THREE.ConeGeometry(0.055, 0.26, 4), bone, -0.6 + i * 0.3, 0.93, k * 0.42, 0, k * 0.25); }
    put(B(2.3, 0.3, 0.42), iron, 0, 2.95, 0);
    const jaw = new THREE.Group(); g.add(jaw); const J = (o) => { g.remove(o); jaw.add(o); }; J(put(B(1.6, 0.3, 0.95), iron, 0, 0, 0)); J(put(new THREE.CylinderGeometry(0.11, 0.11, 1.5, 8), iron, 0, 0.8, 0)); for (let i = 0; i < 5; i++) for (const k of [-1, 1]) J(put(new THREE.ConeGeometry(0.06, 0.3, 4), bone, -0.6 + i * 0.3, -0.28, k * 0.4, Math.PI));
    const crystal = put(B(0.62, 0.92, 0.04), new THREE.MeshStandardMaterial({ color: 0x12080a, roughness: 0.5 }), 0, 1.65, 0.75); const rim = new THREE.LineSegments(new THREE.EdgesGeometry(B(0.66, 0.96, 0.05)), new THREE.LineBasicMaterial({ color: c, toneMapped: false })); crystal.add(rim); const gem = new THREE.Mesh(geo.crystal, glow); gem.scale.set(0.4, 0.6, 0.12); crystal.add(gem);
    const beam = put(geo.beam, beamM, 0, 10, 0); g.position.set(s.x, s.y, s.z); scene.add(g);
    return { g, jaw, crystal, beamM, press: true, slam: 0, gifts: s.gifts };
  }
  function build(s) {
    const c = new THREE.Color(SHRINE_TYPES[s.type].color), g = new THREE.Group();
    const glow = new THREE.MeshBasicMaterial({ color: c, toneMapped: false });
    const beamM = new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
    const add = (gg, m, y) => { const o = new THREE.Mesh(gg, m); o.position.y = y; g.add(o); return o; };
    add(geo.base, stone, 0.2); add(geo.step, stone, 0.55); add(geo.pillar, stone, 1.5); add(geo.cap, trim, 2.4);
    const ring = add(geo.ring, glow, 0.42); ring.rotation.x = Math.PI / 2;
    const crystal = add(geo.crystal, glow, 3.15);
    const beam = add(geo.beam, beamM, 9);
    g.position.set(s.x, s.y, s.z); scene.add(g);
    return { g, glow, beamM, crystal, ring, beam };
  }
  return {
    update(dt, S, P = null) {
      for (const s of S.list) {
        let v = views.get(s.id); if (!v) { v = s.type === 'merchant' ? buildMerchant(s) : s.type === 'press' ? buildPress(s) : build(s); if (v.merchant && P) v.g.rotation.y = Math.atan2(P.x - s.x, P.z - s.z); views.set(s.id, v); }
        s.t += dt;
        if (v.press) {
          if (s.gifts !== v.gifts) { v.gifts = s.gifts; v.slam = 1; } v.slam = Math.max(0, v.slam - dt * 0.8);
          const on = s.state === 'idle', q = v.slam; v.jaw.position.y = q > 0.8 ? 1.05 + (1 - (1 - q) / 0.2) * 1.05 : 2.1 - q * 1.31 + Math.sin(s.t * 0.7) * 0.03; v.crystal.visible = on; v.beamM.opacity = on ? 0.12 + 0.05 * Math.sin(s.t * 2) : 0;
          v.crystal.position.y = 1.65 + Math.sin(s.t * 1.4) * 0.06; v.crystal.rotation.y = Math.sin(s.t * 0.8) * 0.35; if (P && Math.hypot(P.x - s.x, P.z - s.z) < 14) v.g.rotation.y += Math.atan2(Math.sin(Math.atan2(P.x - s.x, P.z - s.z) - v.g.rotation.y), Math.cos(Math.atan2(P.x - s.x, P.z - s.z) - v.g.rotation.y)) * Math.min(1, dt * 1.2);
          v.g.visible = s.state !== 'gone'; continue;
        }
        if (v.merchant) {
          const on = s.state === 'idle', k = Math.min(1, s.t * 1.6); v.g.visible = on; if (!on) continue;
          if (P) { const a = Math.atan2(P.x - s.x, P.z - s.z) - v.g.rotation.y - v.who.rotation.y; v.who.rotation.y += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(1, dt * 3); v.who.rotation.x = -Math.min(0.25, 0.5 / Math.max(1, Math.hypot(P.x - s.x, P.z - s.z))) + Math.sin(s.t * 0.8) * 0.04; }
          v.who.position.y = 1.75 + Math.sin(s.t * 1.3) * 0.09; v.who.rotation.z = Math.sin(s.t * 0.9) * 0.05; v.who.scale.setScalar(k * 1.05);
          v.eyes.forEach((o) => { o.material.opacity = 0.65 + 0.35 * Math.sin(s.t * 3.1); });
          v.wares.forEach((o, i) => { const a = s.t * 0.9 + i * 2.094; o.position.set(Math.sin(a) * 1.15, 1.5 + Math.sin(s.t * 1.7 + i * 2) * 0.22, Math.cos(a) * 1.15); o.rotation.y = s.t * 2; }); v.beamM.opacity = 0.12 + 0.05 * Math.sin(s.t * 2.4);
          continue;
        }
        const dark = s.state !== 'idle';
        v.crystal.rotation.y += dt * (dark ? 0.2 : 1.4); v.crystal.position.y = 3.15 + Math.sin(s.t * 2) * (dark ? 0.02 : 0.12);
        v.crystal.visible = s.state !== 'gone' || s.t < 0.6;
        v.glow.color.setHex(dark ? 0x3a3440 : SHRINE_TYPES[s.type].color);
        v.beamM.opacity = dark ? 0 : 0.14 + 0.05 * Math.sin(s.t * 3);
        v.ring.scale.setScalar(1 + (dark ? 0 : 0.04 * Math.sin(s.t * 4)));
      }
      for (const [id, v] of views) if (!S.list.some((s) => s.id === id)) { scene.remove(v.g); views.delete(id); }
    },
    reset() { for (const v of views.values()) scene.remove(v.g); views.clear(); },
  };
}
