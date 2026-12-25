// The eleventh box: the butcher's table. Hands for the hunter, worn with every weapon and seen by the partner. One pair for each Condemned coat of a gun of tier IV or V,
// and a few plain ones, so that not every pull is the prize. Pure data and dice, like wardrobe.js. Nothing here changes a number of the fight.
import { WEAPONS } from '../data/weapons.js';
import { SKINS, RARITY } from './skins.js';
export const TABLE = { cost: 200, pity: 40, refund: { cold: 80, condemned: 160 }, share: { 4: 75, 5: 25 } };   // share: which tier a Condemned pair comes from, %
export const CUT = { cold: { n: 'Cold Cuts', c: '#a89c86', w: 98 }, condemned: { n: RARITY.condemned.n, c: RARITY.condemned.c, w: 2 } };
export const CUTS = ['cold', 'condemned'];
// look = a row of combat/handFx.js; of = the coat it was made for; tint, glow = what of it is seen on the partner
const h = (look, r, name, text, tint, o = {}) => ({ id: `h.${look}`, kind: 'hands', r, look, name, text, tint, glow: 0, ...o });
export const HANDS = Object.fromEntries([
  h('climb', 'condemned', 'A Finger an Hour', 'He felt it as far as the wrist. After that he only watched.', 0x4a6a86, { of: 'nocturne.x', glow: 0x123c70 }),
  h('kick', 'condemned', 'It Kicks', 'They were poured in one piece. Somebody should have looked in the mould first.', 0x7a5228, { of: 'doomsday.x', glow: 0x5a1c04, metal: 1 }),
  h('sing', 'condemned', 'Read From Left to Right', 'Every nail is a note. The knuckles know the words.', 0x7c6448, { of: 'organ.x', glow: 0x300806 }),
  h('plume', 'condemned', 'Nothing Flew Away', 'They grew back wherever she was plucked. She is still looking for the one who did it.', 0x3a2656, { of: 'victoria.x', glow: 0x240a48 }),
  h('ovation', 'condemned', 'Encore, Encore', 'The gloves were white when they began to clap. They were not allowed to stop.', 0xb8a88c, { of: 'victoria.y', glow: 0x240406 }),
  h('higan', 'condemned', 'What Came Up in Autumn', 'It flowers after the leaves are gone. It does not need the rest of you either.', 0x7a1c1c, { of: 'sayonara.x', glow: 0x3a0406 }),
  h('held', 'condemned', 'Still Holding On', 'You pulled her out. Look whose fingers those are.', 0x6a8484, { of: 'sayonara.y', glow: 0x06262c }),
  h('moon', 'condemned', 'Porcelain, Then Weather', 'They mended it with silver. Nobody has explained what is on the other side of the glaze.', 0x5c78a8, { of: 'unburied.x', glow: 0x0c1c48 }),
  h('rift', 'condemned', 'One Nail Is Not Mine', 'It broke like a window. There was a view.', 0x6c5c5c, { of: 'unburied.y', glow: 0x3c0606 }),
  h('bog', 'cold', 'Kept in Peat', 'Two thousand years, and he has not let go of the rope.', 0x3a2414),
  h('bite', 'cold', 'Colder Than Expected', 'He took the gloves off to count his fingers.', 0x6a5c60),
  h('char', 'cold', 'He Reached In', 'There was somebody in there. Then there was not.', 0x201a18),
  h('clerk', 'cold', 'Out of Paper', 'The clerk wrote down everyone. The last entry is on the inside.', 0x6e6250),
  h('tallow', 'cold', 'Five Wicks', 'While they burn, nobody in the house wakes up.', 0x9a865c),
  h('five', 'cold', 'Five Donors', 'They have never agreed on anything. The thumb was the last to join.', 0x7a675c),
].map((s) => [s.id, { ...s, tier: s.of ? WEAPONS[SKINS[s.of].gun].tier : 0 }]));
const LIST = Object.values(HANDS), of = (r, tier) => LIST.filter((s) => s.r === r && (!tier || s.tier === tier));
/** The odds as they are rolled, in %: [{ r, tier, n name, c colour, w }]. Printed on the table. A tier that holds nothing new gives its share to the other while that one still does. */
export function handOdds(w = null) {
  const own = w?.hands ?? [], fresh = (t) => of('condemned', t).some((s) => !own.includes(s.id)), T = [4, 5], open = T.filter(fresh), L = open.length ? open : T, sum = L.reduce((n, t) => n + TABLE.share[t], 0);
  return [{ r: 'cold', tier: 0, w: CUT.cold.w }, ...T.map((tier) => ({ r: 'condemned', tier, w: L.includes(tier) ? CUT.condemned.w * TABLE.share[tier] / sum : 0 }))].map((o) => ({ ...o, n: CUT[o.r].n, c: CUT[o.r].c }));
}
/** One pull. w.hands = owned ids, w.handsN = pulls since the last Condemned pair. A double falls only where nothing new is left; it gives coins back. */
export function openTable(w, rnd = Math.random) {
  if (w.coins < TABLE.cost) return null; w.coins -= TABLE.cost; w.handsN = (w.handsN ?? 0) + 1; const O = handOdds(w), [cold, ...doom] = O; let r = rnd() * 100, g = r < cold.w ? 'cold' : 'condemned'; const pity = g === 'cold' && w.handsN >= TABLE.pity; if (pity) g = 'condemned';
  let tier = 0; if (g === 'condemned') { w.handsN = 0; let q = rnd() * CUT.condemned.w; tier = 5; for (const o of doom) if ((q -= o.w) < 0) { tier = o.tier; break; } if (!doom.find((o) => o.tier === tier).w) tier = doom.find((o) => o.w).tier; }
  const all = of(g, tier), fresh = all.filter((s) => !w.hands.includes(s.id)), L = fresh.length ? fresh : all, s = L[Math.min(L.length - 1, Math.floor(rnd() * L.length))], refund = fresh.length ? 0 : TABLE.refund[g];
  if (fresh.length) w.hands.push(s.id); w.coins += refund; return { id: s.id, r: g, tier, fresh: !!fresh.length, refund, pity };
}
export const wornHands = (w) => (w.hands.includes(w.dress.hands) ? w.dress.hands : null);
// over the wire: 0 = his own. The order never changes: new hands go to the end
const WIRE = ['climb', 'kick', 'sing', 'plume', 'ovation', 'higan', 'held', 'moon', 'rift', 'bog', 'bite', 'char', 'clerk', 'tallow', 'five'].map((k) => `h.${k}`);
export const handsByte = (id) => WIRE.indexOf(id) + 1, handsOf = (n) => WIRE[n - 1] ?? null;
