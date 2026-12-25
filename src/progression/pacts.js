// Dark bargains: run-long modifiers offered by the Bloodmoon Mask or taken in the menu before a run (an artifact each, RoR2 style). Good and bad in one hand, never undone.
import { pactIcon, pactDeal } from '../ui/pactIcons.js';
// K is read through omenK() like omens, rites and blessings, so a pact needs no code of its own unless it does something new:
//   dmg hurt xp credit chest cd · hp (your maximum) mobHp mobDmg mobSpeed move heal · leech (share of max HP per kill) drain (per second)
//   elites (everything spawned is an elite) · powder (the dead explode) · low (damage grows as you bleed) · events (omens and rites come sooner)
//   bossDmg · toll (share of the bosses' resistance that is left)
// secret: never shown in the menu, only the Mask knows them.
export const PACTS = {
  crowns:  { name: 'Court of Crowns',   icon: '♛', text: 'Only elites walk the night. They have 90% less health and strike far harder.', plus: ['Elites have −90% health', '+15% experience'], minus: ['Only elites', 'They hit 2.7× harder'], K: { elites: 2, mobDmg: 1.35, xp: 1.15 } },
  glass:   { name: 'Bones of Glass',    icon: '◇', text: 'You deal 200% more damage. Your maximum health falls by 65%.', plus: ['+200% damage'], minus: ['−65% max health'], K: { dmg: 3, hp: 0.35 } },
  legion:  { name: 'The Open Grave',    icon: '☠', text: 'Twice as many damned, each with 45% less health.', plus: ['Foes have −45% health', 'Twice the souls to reap'], minus: ['Twice as many foes'], K: { credit: 2, mobHp: 0.55 } },
  powder:  { name: 'Powder Blood',      icon: '✹', text: 'The dead burst a moment after they fall. It wounds them, and it wounds you.', plus: ['The dead blow up foes'], minus: ['And you'], K: { powder: 2 } },
  gallop:  { name: 'The Red Gallop',    icon: '➶', text: 'Everything is faster: you by 30%, the horde by 35%.', plus: ['You: +30% speed'], minus: ['Foes: +35% speed'], K: { move: 1.3, mobSpeed: 1.35 } },
  thirst:  { name: 'The Long Thirst',   icon: '♆', text: 'Every kill returns 0.9% of your health. Every second takes 0.7% of it.', plus: ['Kill: +0.9% health'], minus: ['Every second: −0.7% health'], K: { leech: 0.009, drain: 0.007 } },
  avarice: { name: "Avarice's Purse",   icon: '❖', text: 'Reliquaries fall three times as often. All foes have 40% more health.', plus: ['3× more reliquaries'], minus: ['Foes: +40% health'], K: { chest: 3, mobHp: 1.4 } },
  martyr:  { name: "Martyr's Fever",    icon: '⚸', text: 'The less health you have, the harder you hit: up to +180%. Healing is halved.', plus: ['Up to +180% damage when dying'], minus: ['−50% healing'], K: { low: 1.8, heal: 0.5 } },
  witch:   { name: "Witch's Hours",     icon: '⧗', text: 'Wave, Sandevistan and Relic recover twice as fast. Your weapons deal 20% less.', plus: ['Skills recover 2× faster'], minus: ['−20% weapon damage'], K: { cd: 2, dmg: 0.8 } },
  omenist: { name: 'Beloved of Omens',  icon: '☾', text: 'Omens and rites come twice as often. The horde strikes 20% harder.', plus: ['2× more omens and rites'], minus: ['Foes: +20% damage'], K: { events: 2, mobDmg: 1.2 } },
  hubris:  { name: "Hubris",            icon: '✠', text: 'Bosses resist only half as much and strike 50% harder.', plus: ['Bosses resist half as much'], minus: ['Bosses: +50% damage'], K: { toll: 0.5, bossDmg: 1.5 } },
  scholar: { name: 'The Black Primer',  icon: '✧', text: 'You learn 50% faster. Every wound is 25% deeper.', plus: ['+50% experience'], minus: ['+25% damage taken'], K: { xp: 1.5, hurt: 1.25 } },
  eclipse: { name: 'Crimson Eclipse',   icon: '●', secret: true, text: 'The damned pour out in packs: 60% more of them, 55% less health, 60% harder blows. You learn 25% faster.', plus: ['Foes: −55% health', '+25% experience'], minus: ['+60% foes, in packs', 'Foes: +60% damage'], K: { credit: 1.6, mobHp: 0.45, mobDmg: 1.6, xp: 1.25 } },
  titans:  { name: "Titans' Grave",     icon: '▲', secret: true, text: 'Few walk, but each is a giant: 60% fewer foes with three times the health, 15% slower. You learn twice as fast.', plus: ['−60% foes, 15% slower', '+100% experience'], minus: ['Foes: ×3 health'], K: { credit: 0.4, mobHp: 3, xp: 2, mobSpeed: 0.85 } },
  beggar:  { name: 'The Beggar King',   icon: '♔', secret: true, text: 'You deal 80% more damage. Reliquaries come four times more rarely.', plus: ['+80% damage'], minus: ['4× fewer reliquaries'], K: { dmg: 1.8, chest: 0.25 } },
  borrowed: { name: 'Borrowed Time',    icon: '⌛', secret: true, text: 'Wave, Sandevistan and Relic recover three times as fast. Your maximum health falls by 40%.', plus: ['Skills recover 3× faster'], minus: ['−40% max health'], K: { cd: 3, hp: 0.6 } },
};
export const MERCHANT = { first: 70, every: 45, chance: 0.38, stay: 80, perPlace: 1 };
/** Three bargains not struck yet, dressed for the card table. At least one is a secret while any secret is left. */
export function offerPacts(run, rng, n = 3) {
  const left = Object.keys(PACTS).filter((k) => !(run.pacts ?? []).includes(k)), out = [];
  while (out.length < n && left.length) { const dark = left.filter((k) => PACTS[k].secret), from = !out.length && dark.length ? dark : left, id = from[Math.floor(rng.next() * from.length)], P = PACTS[id]; left.splice(left.indexOf(id), 1); out.push({ id, name: P.name, rarity: 'cursed', pact: true, label: P.secret ? 'FORBIDDEN BARGAIN' : 'BARGAIN', icon: pactIcon(id), card: { fmt: pactDeal(P) } }); }
  return out;
}
export const MENU_PACTS = Object.keys(PACTS).filter((id) => !PACTS[id].secret);
export function strikePact(run, id) { if (!PACTS[id] || (run.pacts ??= []).includes(id)) return false; run.pacts.push(id); return true; }
