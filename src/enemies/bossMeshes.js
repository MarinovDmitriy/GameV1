// One entry point for every boss model (set A: bosses 1-5 + Bell, set B: bosses 6-10 + projectiles).
import { buildBossA, BOSS_MESH_A, bossMaterialsA } from './bossMeshesA.js';
import { buildBossB, BOSS_MESH_B, bossMaterialsB } from './bossMeshesB.js';
export { buildBell, buildGlaive, buildMoth } from './bossMeshesA.js';
export { buildFlask, buildWyrmSegment, buildHeadOrb } from './bossMeshesB.js';
export const BOSS_MESH = { ...BOSS_MESH_A, ...BOSS_MESH_B };
export const buildBoss = (id) => (BOSS_MESH_A[id] ? buildBossA(id) : buildBossB(id));
// Lit materials shared by every boss (one boss alive at a time → a hit flash can tint them directly).
export const bossLitMaterials = () => [bossMaterialsA().body, bossMaterialsB().body, bossMaterialsB().dark];
