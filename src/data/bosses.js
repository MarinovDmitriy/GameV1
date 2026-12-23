import { NEW_BOSSES } from '../enemies/newBosses.js';
export const BOSSES = [
  { id: 'bishop',    name: 'The Hollow Bishop',       moves: ['lanceMarch', 'holyBeams'] },
  { id: 'matriarch', name: 'Carrion Matriarch',       moves: ['leapSlam', 'brood'] },
  { id: 'penitent',  name: 'The Iron Penitent',       moves: ['shockwave', 'eyeLaser'] },
  { id: 'bellwarden',name: 'The Bellwarden',          moves: ['glaiveDash', 'boomerangGlaive'] },
  { id: 'moths',     name: 'Mother of Moths',         moves: ['mothSwarm', 'darkPatches'] },
  { id: 'choir',     name: 'The Choir',               moves: ['crossBeams', 'harmony'] },
  { id: 'wyrm',      name: 'Ossuary Wyrm',            moves: ['burrow', 'arcLeap'] },
  { id: 'stalker',   name: 'The Iron Stalker',        moves: ['tailSting', 'leapSlam'] },
  { id: 'verdigris', name: 'Lady Verdigris',          moves: ['poisonPools', 'flasks'] },
  { id: 'unlit',     name: 'The Unlit King',          moves: ['douseTorches', 'teleportStrike'] },
  { id: 'herald',    name: 'Herald of the Last Bell', moves: ['mixed', 'phase2'] },
  ...NEW_BOSSES,   // after the Herald: saves and the co-op protocol keep a boss by its number
];
