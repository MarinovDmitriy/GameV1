// Run history + records (localStorage). Pure helpers take a Storage-like object so they are unit-testable.
import { WEAPONS, SLOTS } from '../data/weapons.js';
import { DIFFICULTIES } from '../data/balance.js';
import { label } from './difficulty.js';

export const HISTORY_KEY = 'lastbell.history.v1';
export const HISTORY_MAX = 50;

// Damage in the best rolling 1 s window ("top aggregated hit"): 20 buckets × 50 ms.
export function addBurst(run, dmg) {
  const idx = Math.floor(run.t * 20);
  if (!run.burstBuf) { run.burstBuf = new Float64Array(20); run.burstIdx = idx; }
  const b = run.burstBuf;
  if (idx !== run.burstIdx) { for (let i = run.burstIdx + 1; i <= Math.min(idx, run.burstIdx + 20); i++) b[i % 20] = 0; run.burstIdx = idx; }
  b[idx % 20] += dmg;
  let s = 0; for (let i = 0; i < 20; i++) s += b[i];
  if (s > (run.topBurst ?? 0)) run.topBurst = s;
}

export function makeRecord(run, outcome, cause = '') {
  return {
    v: 1, date: Date.now(), outcome, cause,
    difficulty: run.difficulty, time: Math.round(run.t), level: run.level, stage: run.stage, bosses: run.bossKills ?? 0,
    kills: run.kills, combo: Math.max(run.bestCombo ?? 0, run.comboNow ?? 0), killsByType: { ...run.killsByType }, elites: run.elites ?? 0, chests: run.chests ?? 0,
    topHit: Math.round(run.topHit), topBurst: Math.round(run.topBurst ?? 0), damage: Math.round(run.damageDealt),
    label: label(run.C), loadout: SLOTS.map((s) => run.loadout[s] ?? null), picks: run.picks.length, souls: Math.round(run.purse?.souls ?? 0), coins: run.purse?.coins ?? 0,
    cursed: Object.keys(run.stats).filter((k) => k.startsWith('cursed_')).map((k) => k.slice(7)),
  };
}

export function loadHistory(storage) {
  try { const a = JSON.parse(storage.getItem(HISTORY_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch { return []; }
}
export function saveRecord(storage, rec) {
  const h = loadHistory(storage); h.unshift(rec); h.length = Math.min(h.length, HISTORY_MAX);
  try { storage.setItem(HISTORY_KEY, JSON.stringify(h)); } catch { /* storage full / private mode: keep playing */ }
  return h;
}
// Records over all saved runs (the list is capped, records survive as long as their run is in it — 50 runs is plenty)
export function records(h) {
  const best = (f) => h.reduce((b, r) => (!b || f(r) > f(b) ? r : b), null);
  return { longest: best((r) => r.time), kills: best((r) => r.kills), topHit: best((r) => r.topHit), burst: best((r) => r.topBurst), bosses: best((r) => r.bosses), combo: best((r) => r.combo ?? 0) };
}
export const weaponName = (id) => (id ? WEAPONS[id]?.name ?? id : '—');
export const diffName = (id) => DIFFICULTIES[id]?.name ?? id;
