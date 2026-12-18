import { XP, SCALING } from '../data/balance.js';
export const xpToNext = (level) => XP.base * XP.growth ** (level - 1);
export const killXp = (cost, C, xpPct = 0) => cost * C * (1 + xpPct);
export const playerDmgMul = (level) => 1 + SCALING.playerDmgPerLevel * (level - 1);
export const playerHpMul = (level) => 1 + SCALING.playerHpPerLevel * (level - 1);
