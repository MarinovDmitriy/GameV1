// What outlives a vigil: souls (from every body), coins (from bosses) and the guns they bought. Local, one per browser; each hunter of a co-op pair earns
// for themselves. Nothing here can be bought with real money. Everything that pays asks counts(run): a vigil given up to the Trials earns nothing.
import { WEAPONS, START_LOADOUT } from '../data/weapons.js';
import { DIFFICULTIES } from '../data/balance.js';
import { counts } from './deeds.js';
import { SKINS, PLACES } from './skins.js';
import { WARDROBE } from './wardrobe.js';
import { HANDS } from './hands.js';

export const WALLET_KEY = 'lastbell.wallet.v1';
export const COINS = [1, 3, 10, 15, 20, 25, 30, 40];            // a Bell answered, by place
export const SOULS_PER_COST = 1 / 8;
export const GUN_CASE = { cost: 600, per: 45, odds: { 1: 61.5, 2: 28, 3: 8, 4: 1.7, 5: 0.8 }, buy: 3, debtPerKill: 0.6, debtMax: 2600 };
// How good a gun is beside its own tier (tools: fight() of balance.mjs over 40 000 HP), held to ±20 %
const WORTH = { crossbow: 0.8, shotgun: 0.82, midwife: 1.09, smg: 1.16, sunday: 1.16, maul: 1, daggers: 1, butcher: 0.8, censer: 0.82, cinder: 1.07, rifle: 1.08, harpoon: 1.09, locust: 1.09, widow: 1.18, twinkatana: 0.92, waveblade: 1.08,
  rail: 1, carillon: 0.81, runecannon: 0.87, stormcrow: 1.08, skullmg: 1.12, absolver: 1.15, beam: 1.19, autodafe: 1.2, reaper: 0.8, flail: 0.92, chakram: 1.2, sayonara: 1, victoria: 1, unburied: 1 };

const ZERO = { v: 1, souls: 0, coins: 0, guns: [], opened: 0, skins: [], wear: {}, luck: {}, log: [], ward: [], wardN: 0, hands: [], handsN: 0, dress: {}, redeemedPromos: [] };
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
function coats(w) {   // skins that still exist, worn ones that are owned, counters that are numbers
  const skins = [...new Set(Array.isArray(w.skins) ? w.skins : [])].filter((id) => SKINS[id]), luck = {}; for (const p in PLACES) { const q = obj(w.luck)[p]; if (q) luck[p] = { n: int(q.n), g: int(q.g), c: int(q.c) }; }
  const ward = [...new Set(Array.isArray(w.ward) ? w.ward : [])].filter((id) => WARDROBE[id]), dress = {}; for (const k of ['coat', 'face']) { const id = obj(w.dress)[k]; if (ward.includes(id) && WARDROBE[id].kind === k) dress[k] = id; }
  const hands = [...new Set(Array.isArray(w.hands) ? w.hands : [])].filter((id) => HANDS[id]); { const id = obj(w.dress).hands; if (hands.includes(id)) dress.hands = id; }
  return { ward, dress, hands, handsN: int(w.handsN), wardN: int(w.wardN), skins, wear: Object.fromEntries(Object.entries(obj(w.wear)).filter(([g, id]) => skins.includes(id) && SKINS[id].gun === g)), luck, log: (Array.isArray(w.log) ? w.log : []).filter((x) => SKINS[x?.id]).slice(0, 40).map((x) => ({ id: x.id, d: int(x.d) })) };
}
const int = (v) => (Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
/** meta (deeds.js): hunters from before there was a wallet are paid an old debt once, for what they have already killed. */
export function loadWallet(storage, meta = null) {
  let w = null; try { w = JSON.parse(storage.getItem(WALLET_KEY) || 'null'); } catch { /* broken: start clean */ }
  if (!w || typeof w !== 'object') return { ...ZERO, guns: [], skins: [], wear: {}, luck: {}, log: [], ward: [], hands: [], dress: {}, redeemedPromos: [], souls: meta ? Math.min(GUN_CASE.debtMax, Math.floor((meta.kills ?? 0) * GUN_CASE.debtPerKill)) : 0 };
  return { ...ZERO, ...w, souls: Number.isFinite(w.souls) && w.souls > 0 ? w.souls : 0, coins: int(w.coins), opened: int(w.opened), guns: [...new Set(Array.isArray(w.guns) ? w.guns : [])].filter((id) => WEAPONS[id]), ...coats(w), redeemedPromos: cleanPromos(w.redeemedPromos) };
}
const cleanPromos = (v) => [...new Set(Array.isArray(v) ? v.filter((x) => typeof x === 'string' && /^[A-Z0-9-]{1,48}$/.test(x)) : [])];
export function saveWallet(storage, w) { try { storage.setItem(WALLET_KEY, JSON.stringify(w)); return true; } catch { return false; } }

/** Coins for a Bell: never less than one. */
export const coinsFor = (difficulty, loc) => Math.max(1, Math.round(COINS[Math.max(0, Math.min(COINS.length - 1, loc))] * (DIFFICULTIES[difficulty]?.coins ?? 1)));
/** Pay for a kill / for a Bell. Returns what was paid (0 in a vigil that does not count). run.purse keeps this vigil's own total for the last page. */
export function earnSouls(run, w, cost) { if (!counts(run) || !(cost > 0)) return 0; const n = cost * SOULS_PER_COST * (DIFFICULTIES[run.difficulty]?.souls ?? 1); w.souls += n; (run.purse ??= { souls: 0, coins: 0 }).souls += n; return n; }
export function earnCoins(run, w, loc) { if (!counts(run)) return 0; const n = coinsFor(run.difficulty, loc); w.coins += n; (run.purse ??= { souls: 0, coins: 0 }).coins += n; return n; }

/** Every gun this hunter may walk in with. deeds: guns given by deeds. */
export const arsenal = (w, deeds = []) => [...new Set([START_LOADOUT[1], START_LOADOUT[2], ...deeds, ...w.guns])].filter((id) => WEAPONS[id]);
export const caseCost = (w) => GUN_CASE.cost + GUN_CASE.per * w.opened;
const left = (have) => { const o = {}; for (const id in WEAPONS) { const t = WEAPONS[id].tier; if (t > 0 && !have.includes(id)) (o[t] ??= []).push(id); } return o; };
/** The odds as they stand now, in %: a tier that holds nothing new gives its share to the others. Printed on the case, and exactly what is rolled. */
export function caseOdds(have) {
  const L = left(have), t = Object.keys(GUN_CASE.odds).filter((k) => L[k]?.length), sum = t.reduce((s, k) => s + GUN_CASE.odds[k], 0);
  return Object.fromEntries(t.map((k) => [k, GUN_CASE.odds[k] / sum * 100]));
}
/** Open one: never a double. Returns { id, tier } or null (too poor, or nothing left to win). */
export function openGunCase(w, have, rnd = Math.random) {
  const odds = caseOdds(have), keys = Object.keys(odds), cost = caseCost(w); if (!keys.length || w.souls < cost) return null;
  let r = rnd() * 100, tier = keys[keys.length - 1]; for (const k of keys) if ((r -= odds[k]) < 0) { tier = k; break; }
  const pool = left(have)[tier], id = pool[Math.min(pool.length - 1, Math.floor(rnd() * pool.length))];
  w.souls -= cost; w.opened++; w.guns.push(id); return { id, tier: +tier };
}
/** A gun of your choice costs three times what it is worth on average in cases. */
export const gunPrice = (id) => { const t = WEAPONS[id].tier; return t ? Math.round(GUN_CASE.buy * GUN_CASE.cost / (4 * GUN_CASE.odds[t] / 100) * (WORTH[id] ?? 1) / 10) * 10 : 0; };
export function buyGun(w, have, id) { const p = gunPrice(id); if (!WEAPONS[id] || have.includes(id) || w.souls < p) return false; w.souls -= p; w.guns.push(id); return true; }

// One explicitly published code per major update, not per hotfix, rebuild or launch.
// Keep old IDs in this table and in the wallet so players can skip releases without losing compensation.
export const UPDATE_COMPENSATION = 260;
export const UPDATE_PROMOS = Object.freeze({ 'INVITATION260': UPDATE_COMPENSATION, 'AFTERYOU600': 600, 'HEARTINHAND': { souls: 25000, coins: 260 } });      // the second one: for those who paid the old prices of the hall
export function redeemUpdatePromo(storage, wallet, raw) {
  const code = typeof raw === 'string' ? raw.trim().toUpperCase() : '';
  if (!Object.hasOwn(UPDATE_PROMOS, code)) return { status: 'invalid' };
  const claimed = cleanPromos(wallet.redeemedPromos), disk = loadWallet(storage).redeemedPromos;
  if (claimed.includes(code) || disk.includes(code)) return { status: 'used' };
  const gift = UPDATE_PROMOS[code], coins = gift.coins ?? gift, souls = gift.souls ?? 0, next = { ...wallet, coins: int(wallet.coins) + coins, souls: (Number.isFinite(wallet.souls) ? wallet.souls : 0) + souls, redeemedPromos: [...new Set([...claimed, ...disk]), code] };
  // Persist currency and claim in a single storage record. Never award if saving fails.
  if (!saveWallet(storage, next)) return { status: 'save-failed' };
  Object.assign(wallet, next); return { status: 'ok', coins, ...(souls && { souls }) };
}
