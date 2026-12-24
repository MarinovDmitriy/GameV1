// The hunter's profile: a name, lifetime totals (kept in deeds.js meta) and a backup file with everything the game stores in this browser.
import { META_KEY, loadMeta } from './deeds.js';
import { HISTORY_KEY, loadHistory } from './history.js';
import { SAVE_KEY } from './save.js';
import { WALLET_KEY } from './wallet.js';
const FRIENDS_KEY = 'lastbell.friends.v1';   // net/friends.js: the hunter's own code and the list

export const PROFILE_KEY = 'lastbell.profile.v1', SETTINGS_KEY = 'lastbell.settings.v1';
const KEYS = [PROFILE_KEY, META_KEY, WALLET_KEY, HISTORY_KEY, SAVE_KEY, SETTINGS_KEY, FRIENDS_KEY];   // the co-op relay password is left out on purpose
export const cleanName = (s) => String(s ?? '').replace(/[<>&"'`]/g, '').replace(/\s+/g, ' ').trim().slice(0, 18);

export function loadProfile(storage) {
  let p = null; try { p = JSON.parse(storage.getItem(PROFILE_KEY) || 'null'); } catch { /* broken: start clean */ }
  return { name: cleanName(p?.name) || 'Hunter', since: Number.isFinite(p?.since) ? p.since : null };
}
export function saveProfile(storage, p) { try { storage.setItem(PROFILE_KEY, JSON.stringify(p)); return true; } catch { return false; } }

/** Highest entry of a { key: number } table → [key, n] or null. */
export const top = (o) => Object.entries(o ?? {}).reduce((b, e) => (!b || e[1] > b[1] ? e : b), null);

export function profileStats(storage) {
  const m = loadMeta(storage), h = loadHistory(storage), p = loadProfile(storage);
  return { ...p, since: p.since ?? h[h.length - 1]?.date ?? null, m, avg: m.runs ? m.time / m.runs : 0, foe: top(m.byType), nemesis: top(m.killers), weapon: top(m.byWeapon), last: h[0] ?? null };
}

export function exportAll(storage) {
  const data = {}; for (const k of KEYS) { const v = storage.getItem(k); if (v) data[k] = JSON.parse(v); }
  return JSON.stringify({ game: 'LAST BELL', v: 1, date: Date.now(), data });
}
/** Replace everything with a backup. Returns false (and changes nothing) unless the text really is one. */
export function importAll(storage, text) {
  let f; try { f = JSON.parse(text); } catch { return false; }
  if (f?.game !== 'LAST BELL' || f.v !== 1 || !f.data || typeof f.data !== 'object') return false;
  const got = KEYS.filter((k) => f.data[k] && typeof f.data[k] === 'object'); if (!got.length) return false;
  if (/[<>]/.test(JSON.stringify(got.map((k) => f.data[k])))) return false;   // menus print these texts as HTML: a backup never holds markup
  const old = KEYS.map((k) => [k, storage.getItem(k)]);
  try { for (const k of KEYS) if (got.includes(k)) storage.setItem(k, JSON.stringify(f.data[k])); else if (k !== SETTINGS_KEY && k !== FRIENDS_KEY) storage.removeItem(k); return true; }
  catch { for (const [k, v] of old) { try { if (v === null) storage.removeItem(k); else storage.setItem(k, v); } catch { /* full: keep what fits */ } } return false; }
}
/** Forget the hunter: progress, history, saved vigil. Settings and friends stay. */
export function eraseAll(storage) { for (const k of KEYS) if (k !== SETTINGS_KEY && k !== FRIENDS_KEY) storage.removeItem(k); }
