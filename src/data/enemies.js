export const MOBS = {
  ghoul:      { name: 'Ghoul',      hp: 60,   dmg: 8,  cost: 8,   weight: 50, fromStage: 0, speed: 6.5, radius: 0.5, kind: 'melee' },
  acolyte:    { name: 'Acolyte',    hp: 45,   dmg: 10, cost: 12,  weight: 25.5, fromStage: 0, speed: 3.5, radius: 0.5, kind: 'ranged', range: 28 },
  juggernaut: { name: 'Juggernaut', hp: 400,  dmg: 20, cost: 40,  weight: 15, fromStage: 0, speed: 2.6, radius: 1.1, kind: 'melee' },
  warden:     { name: 'Warden',     hp: 1500, dmg: 30, cost: 200, weight: 5,  fromStage: 1, speed: 3.2, radius: 1.3, kind: 'elite' },
};
export const AFFIXES = {
  ashen:      { tier: 1, name: 'Ashen',      color: '#ff5a1f' },
  stormbound: { tier: 1, name: 'Stormbound', color: '#57b8ff' },
  rimebound:  { tier: 1, name: 'Rimebound',  color: '#bff4ff' },
  blighted:   { tier: 2, name: 'Blighted',   color: '#6bff4a' },
  hallowed:   { tier: 2, name: 'Hallowed',   color: '#fff3b0' },
};
