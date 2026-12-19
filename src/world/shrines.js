// Shrines (RoR2 interactables), dark-fantasy flavour. Logic is plain data; makeShrineRender draws them.
//   chance   — Shrine of Chance: pay 15% max HP, 45% to receive a card (3 gifts, then it goes dark)
//   combat   — Shrine of Combat: summons an elite pack; slay it and a reliquary rises at the shrine
//   mountain — Shrine of the Mountain: the next Bell boss has double HP, its rewards are doubled
//   relic    — Relic Altar: take the relic it holds (replaces yours)
import * as THREE from 'three';
import { RELIC_IDS } from '../progression/relics.js';

export const SHRINE = { first: 45, every: 150, maxAlive: 4, chanceCost: 0.15, chanceP: 0.45, chanceGifts: 3 };
export const SHRINE_TYPES = {
  chance:   { name: 'Shrine of Chance',   color: 0xffc94a, verb: 'PRAY (15% HP)' },
  combat:   { name: 'Shrine of Combat',   color: 0xff3048, verb: 'CHALLENGE' },
  mountain: { name: 'Shrine of the Mountain', color: 0x9fd8ff, verb: 'INVOKE' },
  relic:    { name: 'Relic Altar',        color: 0xb07aff, verb: 'TAKE' },
};
const WEIGHTS = { chance: 40, combat: 25, mountain: 12, relic: 23 };

export function makeShrines() { return { list: [], t: 0, seq: 0, spawned: 0 }; }

// ctx: { rng, player, half, groundY(x,z), blocked(x,z) }
export function tickShrines(S, dt, ctx) {
  S.t += dt;
  const due = SHRINE.first + S.spawned * SHRINE.every;
  if (S.t < due || S.list.filter((s) => s.state !== 'gone').length >= SHRINE.maxAlive) return null;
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
  const s = { id: ++S.seq, type, x, z, y: ctx.groundY(x, z), state: 'idle', gifts: 0, relic: type === 'relic' ? ctx.rng.pick(RELIC_IDS) : null, t: 0, pack: [] };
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
    update(dt, S) {
      for (const s of S.list) {
        let v = views.get(s.id); if (!v) { v = build(s); views.set(s.id, v); }
        s.t += dt;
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
