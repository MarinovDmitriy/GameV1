import { SCALING, LABELS } from '../data/balance.js';
export const coeff = (tSec, stage, D) => (1 + SCALING.timeK * D * tSec / 60) * SCALING.stageMul ** stage;
export const mobLevel = (C) => 1 + (C - 1) / SCALING.levelPerCoeff;
export const mobHpMul = (lvl) => 1 + SCALING.mobHpPerLevel * (lvl - 1);
export const mobDmgMul = (lvl) => 1 + SCALING.mobDmgPerLevel * (lvl - 1);
export const label = (C) => { let n = LABELS[0][1]; for (const [c, name] of LABELS) if (C >= c) n = name; return n; };
export const labelIndex = (C) => { let i = 0; LABELS.forEach(([c], k) => { if (C >= c) i = k; }); return i; };
