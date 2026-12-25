// Rites: what makes each location play differently. Every place has one rule of its own that wakes every minute or two.
// run.rite is plain data ({id, t, zones, ...}): saved with the run and mirrored to a co-op client, which ticks the same function for its own player.
// The host alone moves the shared world (hazards, zone progress, the horde); each player is judged and blessed on their own side.
import { addRing, addLine, addPool } from '../enemies/hazards.js';
import { mobDmgMul } from '../progression/difficulty.js';

export const RITE = { first: 40, every: [70, 95] };
const B = (name, t, K) => ({ name, t, K });
export const RITES = {
  monastery: { name: 'Vespers', t: 45, color: '#ffc870', text: 'LIGHT THE THREE ALTARS BEFORE THE HYMN ENDS', win: 'THE CHOIR SINGS FOR YOU', lose: 'THE CANDLES GUTTER OUT', bless: B('Hymn', 30, { dmg: 1.4 }), heal: 0.35 },
  ossuary:   { name: 'The Black Tide', t: 24, color: '#50ffb8', text: 'THE WATER IS RISING · STAND ON THE BONE ISLES, LET IT TAKE THE HORDE', win: 'THE TIDE GOES OUT', lose: '', bless: B('Undertow', 25, { leech: 0.0105 }) },
  cathedral: { name: 'Cinderfall', t: 22, color: '#ff7a30', text: 'THE ROOF IS COMING DOWN · IT BURNS THEM AS WELL AS YOU', win: 'UNBURNED', lose: 'THE EMBERS SETTLE', bless: B('Unburned', 30, { dmg: 1.35 }) },
  cloister:  { name: 'The Long Cold', t: 30, color: '#9fd8ff', text: 'STAY WARM · THE THREE FIRES ARE ALL THERE IS', win: 'THE COLD LETS GO', lose: 'YOU ARE STILL SHIVERING', bless: B('Embers', 30, { cd: 2 }) },
  hangedwood:{ name: 'The Nooses', t: 35, color: '#ffa050', text: 'LEAD THE DAMNED UNDER THE ROPES · HANG {n}', need: 14, win: 'THE BRANCHES ARE FULL', lose: 'THE ROPES HANG EMPTY', bless: B('Harvest', 30, { chest: 4, xp: 1.3 }) },
  foundry:   { name: 'The Pour', t: 26, color: '#ff8a20', text: 'MOLTEN BRONZE IS COMING DOWN THE CHANNELS', win: 'TEMPERED', lose: 'THE BRONZE COOLS', bless: B('Tempered', 30, { dmg: 1.2, hurt: 0.75 }) },
  throne:    { name: 'The Verdict', t: 24, color: '#ff2a3c', text: '', win: 'ACQUITTED', lose: 'GUILTY', bless: B('Acquitted', 35, { dmg: 1.3, xp: 1.3 }) },
  coven:     { name: 'The Summoning', t: 30, color: '#c080ff', text: 'FOUR CIRCLES ARE DRAWING THEMSELVES · STAND IN THEM, BREAK THREE', need: 3, win: 'NOBODY ANSWERS THEM', lose: 'SOMETHING HAS ANSWERED', bless: B('Heresy', 30, { dmg: 1.25, cd: 1.5 }) },
};
export const LAWS = { move: 'THOU SHALT NOT STAND STILL', earth: 'THOU SHALT NOT LEAVE THE GROUND', blood: 'THOU SHALT NOT CEASE KILLING' };
export const riteText = (R) => (R.id === 'throne' ? LAWS[R.law] : RITES[R.id].text.replace('{n}', RITES[R.id].need ?? ''));
/** The Summoning: how far a circle has drawn itself, 0..1. The four begin one after another. */
export const DRAW = { first: 2, gap: 5, time: 10 };
export const drawn = (R, z) => (z.done ? 0 : Math.max(0, Math.min(1, (RITES.coven.t - R.t - z.at) / DRAW.time)) * (1 - z.k));
const inside = (P, z) => Math.hypot(P.x - z.x, P.z - z.z) < z.r && P.y - z.y < 4;

// ctx: { host, run, rng, player, players: [..], hazards, half, spot(x, z, lo, hi) → {x,y,z}, hurt(dmg, who), slow(s), heal(k), foes(test, dmg), hang(z) → n,
//        moving, sync(), start(R), done(R, won) }
export function startRite(place, ctx) {
  const D = RITES[place], P = ctx.player, R = { id: place, t: D.t, zones: [], beat: 0, hit: 0, n: 0 };
  const ring = (n, lo, hi, r) => { const a0 = ctx.rng.next() * 6.283; for (let i = 0; i < n; i++) { const p = ctx.spot(P.x, P.z, lo, hi, a0 + (i / n) * 6.283, R.zones); R.zones.push({ x: p.x, y: p.y, z: p.z, r, k: 0 }); } };
  if (place === 'monastery') ring(3, 12, 26, 2.8);
  if (place === 'ossuary') ring(3, 6, 16, 4.6);
  if (place === 'cloister') ring(3, 5, 17, 5);
  if (place === 'hangedwood') ring(7, 6, 18, 2.6);
  if (place === 'coven') { ring(4, 8, 19, 2.8); R.zones.forEach((z, i) => { z.at = DRAW.first + i * DRAW.gap; }); }
  if (place === 'throne') R.law = ctx.rng.pick(Object.keys(LAWS));
  return R;
}

/** One step. Returns true when the rite is over (ctx.done has been called). */
export function tickRite(R, dt, ctx) {
  const D = RITES[R.id], P = ctx.player, run = ctx.run, dmg = 16 * mobDmgMul(run.mobLevel), age = D.t - R.t, on = age > 3;   // three seconds to read it
  R.t -= dt; R.hurtT = Math.max(0, (R.hurtT ?? 0) - dt);
  const end = (won) => { ctx.done(R, won); return true; };
  if (R.id === 'monastery') {
    if (ctx.host) for (const z of R.zones) if (z.k < 1 && ctx.players.some((p) => inside(p, z))) { z.k = Math.min(1, z.k + dt / 1.8); if (z.k >= 1 || (R.beat += dt) > 0.4) { R.beat = 0; ctx.sync(); } }
    if (R.zones.every((z) => z.k >= 1)) return end(true);
  } else if (R.id === 'ossuary') {
    const safe = (o) => R.zones.some((z) => Math.hypot(o.x - z.x, o.z - z.z) < z.r);
    if (on && !safe(P) && P.y < 1.2) { ctx.slow(0.3); if (R.hurtT <= 0) { R.hurtT = 0.6; R.hit++; ctx.hurt(dmg * 0.35, 'the black tide'); } }
    if (on && ctx.host && (R.beat -= dt) <= 0) { R.beat = 1; ctx.drown((m) => !safe(m) && m.y < 1.2, 0.055); }
  } else if (R.id === 'cathedral') {
    if (on && ctx.host && R.t > 1.2 && (R.beat -= dt) <= 0) { R.beat = 0.3; const a = ctx.rng.next() * 6.283, d = ctx.rng.next() < 0.22 ? 0 : 2 + ctx.rng.next() * 15, x = P.x + Math.sin(a) * d, z = P.z + Math.cos(a) * d; addRing(ctx.hazards, x, ctx.floor(x, z), z, 2.8, 1.3, dmg, { vis: 'meteor', color: 0xff7a30, foe: ctx.foe, who: 'the falling roof' }); }
  } else if (R.id === 'cloister') {
    const warm = R.zones.some((z) => inside(P, z));
    if (on) R.cold = Math.max(0, Math.min(1, (R.cold ?? 0) + (warm ? -dt / 1.6 : dt / 7)));
    if ((R.cold ?? 0) >= 1) { ctx.slow(0.4); if (R.hurtT <= 0) { R.hurtT = 1; R.hit++; ctx.hurt(ctx.maxHp * 0.07, 'the cold'); } }
  } else if (R.id === 'hangedwood') {
    for (const z of R.zones) {
      z.cd = Math.max(0, (z.cd ?? 0) - dt);
      if (z.cd > 0) continue;
      if (inside(P, z) && P.y - z.y < 1 && R.hurtT <= 0) { R.hurtT = 1.5; z.cd = 3; ctx.slow(1.2); ctx.hurt(dmg * 0.9, 'a noose'); }
      if (ctx.host && z.cd <= 0) { const n = ctx.hang(z); if (n) { z.cd = 1.1; R.n += n; ctx.sync(); } }
    }
    if (R.n >= D.need) return end(true);
  } else if (R.id === 'foundry') {
    if (on && ctx.host && R.t > 2.2 && (R.beat -= dt) <= 0) {
      R.beat = 2.7; const a = ctx.rng.next() < 0.5 ? 0 : Math.PI / 2, L = 26;
      for (const o0 of [-8, 0, 8]) {
        const o = o0 + (ctx.rng.next() - 0.5) * 5, x = P.x + Math.cos(a) * o, z = P.z - Math.sin(a) * o, y = ctx.floor(x, z);
        addLine(ctx.hazards, x - Math.sin(a) * L, y + 1, z - Math.cos(a) * L, x + Math.sin(a) * L, y + 1, z + Math.cos(a) * L, 1.7, 1.6, dmg * 1.1, { color: 0xff8a20, foe: ctx.foe, who: 'molten bronze',
          onBoom: () => { for (let k = -2; k <= 2; k++) { const px = x + Math.sin(a) * k * 6, pz = z + Math.cos(a) * k * 6; addPool(ctx.hazards, px, ctx.floor(px, pz), pz, 2.4, 3, dmg * 0.8, { color: 0xff6a10, who: 'molten bronze' }); } } });
      }
    }
  } else if (R.id === 'coven') {
    if (ctx.host) for (const z of R.zones) {
      if (z.done || z.k >= 1 || age < z.at) continue;
      if (ctx.players.some((p) => inside(p, z))) { z.k = Math.min(1, z.k + dt / 1.6); if (z.k >= 1) R.n++; if (z.k >= 1 || (R.beat += dt) > 0.4) { R.beat = 0; ctx.sync(); } }
      if (z.k < 1 && age >= z.at + DRAW.time) { z.done = 1; R.hit++; addRing(ctx.hazards, z.x, z.y, z.z, 6.5, 1.1, dmg * 1.3, { color: 0xb050ff, who: 'the summoning' }); ctx.raise?.(z); ctx.sync(); }
    }
    if (R.zones.every((z) => z.done || z.k >= 1)) return end(R.n >= D.need);
  } else if (R.id === 'throne' && on) {
    R.sin = (R.law === 'move' ? !ctx.moving : R.law === 'earth' ? !P.onGround : run.kills === R.kills) ? (R.sin ?? 0) + dt : 0; R.kills = run.kills;
    if (R.sin > { move: 0.9, earth: 0.25, blood: 5 }[R.law] && R.hurtT <= 0) { R.hurtT = 1.6; R.sin = 0; R.hit++; ctx.judge(dmg * 1.4); }
  }
  if (R.t <= 0) return end({ monastery: false, hangedwood: false, coven: R.n >= (D.need ?? 0), ossuary: R.hit <= 3, cathedral: R.hit === 0, foundry: R.hit === 0, cloister: R.hit <= 1, throne: R.hit <= 2 }[R.id]);
  return false;
}
