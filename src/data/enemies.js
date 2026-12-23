// weight = director card weight (one card = one mob, or one pack for `pack`). Acolyte keeps its stage-0 share (~28%);
// the new archetypes come in over the stages. eliteOnly: never picked as a card, only as `eliteForm` of an elite roll.
export const MOBS = {
  ghoul:        { name: 'Ghoul',        hp: 60,   dmg: 8,  cost: 8,   weight: 37,   fromStage: 0, speed: 6.5, radius: 0.5,  kind: 'melee', eliteForm: 'champion' },
  imp:          { name: 'Imp',          hp: 16,   dmg: 4,  cost: 12,  weight: 8,    fromStage: 0, speed: 7.6, radius: 0.32, kind: 'melee', pack: [5, 8] },
  acolyte:      { name: 'Acolyte',      hp: 45,   dmg: 10, cost: 12,  weight: 21,   fromStage: 0, speed: 3.5, radius: 0.5,  kind: 'ranged', range: 28 },
  bloater:      { name: 'Bloater',      hp: 110,  dmg: 22, cost: 14,  weight: 6,    fromStage: 0, speed: 2.3, radius: 0.8,  kind: 'melee' },
  juggernaut:   { name: 'Juggernaut',   hp: 400,  dmg: 20, cost: 40,  weight: 12,   fromStage: 0, speed: 2.6, radius: 1.1,  kind: 'melee' },
  wraith:       { name: 'Wraith',       hp: 70,   dmg: 14, cost: 18,  weight: 6,    fromStage: 1, speed: 5.4, radius: 0.55, kind: 'melee' },
  shieldbearer: { name: 'Shieldbearer', hp: 300,  dmg: 16, cost: 30,  weight: 6,    fromStage: 1, speed: 2.7, radius: 0.85, kind: 'melee' },
  warden:       { name: 'Warden',       hp: 1500, dmg: 30, cost: 200, weight: 5,    fromStage: 1, speed: 3.2, radius: 1.3,  kind: 'elite' },
  flayed:       { name: 'Nailbound',    hp: 170,  dmg: 13, cost: 22,  weight: 7,    fromStage: 1, speed: 4.4, radius: 0.65, kind: 'melee' },
  priest:       { name: 'Plague Priest', hp: 110, dmg: 16, cost: 26,  weight: 4,    fromStage: 2, speed: 2.8, radius: 0.55, kind: 'ranged', range: 26 },
  gazer:        { name: 'Gazer',        hp: 80,   dmg: 15, cost: 18,  weight: 6,    fromStage: 1, speed: 5.2, radius: 0.58, kind: 'melee' },
  weeper:       { name: 'Weeper',       hp: 95,   dmg: 9,  cost: 26,  weight: 5,    fromStage: 2, speed: 3.6, radius: 0.62, kind: 'ranged', range: 24 },
  champion:     { name: 'Ghoul Champion', hp: 150, dmg: 16, cost: 8,  weight: 0,    fromStage: 0, speed: 6.0, radius: 0.75, kind: 'melee', eliteOnly: true },
};
export const AFFIXES = {
  ashen:      { tier: 1, name: 'Ashen',      color: '#ff5a1f' },
  stormbound: { tier: 1, name: 'Stormbound', color: '#57b8ff' },
  rimebound:  { tier: 1, name: 'Rimebound',  color: '#bff4ff' },
  blighted:   { tier: 2, name: 'Blighted',   color: '#6bff4a' },
  hallowed:   { tier: 2, name: 'Hallowed',   color: '#fff3b0' },
};
