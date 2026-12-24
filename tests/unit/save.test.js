import test from 'node:test';
import assert from 'node:assert/strict';
import { makeRun, addXp, levelUp, tickRun } from '../../src/progression/run.js';
import { packRun, unpackRun, writeSave, loadSave, clearSave, plain, SAVE_KEY } from '../../src/progression/save.js';
import { loadProfile, saveProfile, exportAll, importAll, eraseAll, profileStats, cleanName, PROFILE_KEY, SETTINGS_KEY } from '../../src/progression/profile.js';
import { loadMeta, saveMeta, recordRun, applyArmoury, META_KEY } from '../../src/progression/deeds.js';
import { addBurst, makeRecord, saveRecord } from '../../src/progression/history.js';
import { makeRng } from '../../src/core/rng.js';

const store = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, String(v)), removeItem: (k) => void m.delete(k), m }; };
function played() {
  const run = makeRun('damnation', 5); applyArmoury(run, loadMeta(store()));
  for (let i = 0; i < 600; i++) tickRun(run, 1); addXp(run, 5000); while (run.pendingLevels > 1) levelUp(run);
  Object.assign(run, { stage: 3, kills: 412, relic: 'opus', relicCd: 12, killsByType: { ghoul: 400 }, killsByWeapon: { katana: 300 }, lastHitBy: 'Imp' });
  run.owned[1].push('rail'); run.loadout[1] = 'rail'; run.stats.dmgPct = 0.4; run.stacks.sin = 3; run.picks.push('sin'); run.cardRar.sin = { white: 3 }; addBurst(run, 50);
  return run;
}
test('save: a run survives the round trip exactly', () => {
  const st = store(), run = played(); assert.ok(writeSave(st, { run: packRun(run), loc: 2, locSeed: 9 }));
  const s = loadSave(st); assert.equal(s.loc, 2);
  const want = { ...run }; delete want.burstBuf; delete want.burstIdx; assert.deepEqual(s.run, want);
  clearSave(st); assert.equal(loadSave(st), null);
});
test('save: broken or foreign data never loads, unknown content is dropped', () => {
  const st = store(); for (const bad of ['{oops', 'null', '[]', '{"v":2}', '{"v":1,"loc":0,"run":{}}']) { st.setItem(SAVE_KEY, bad); assert.equal(loadSave(st), null, bad); }
  const r = packRun(played()); assert.equal(unpackRun({ ...r, hp: 0 }), null); assert.equal(unpackRun({ ...r, difficulty: 'x' }), null);
  writeSave(st, { run: r, loc: 99 }); assert.equal(loadSave(st), null);
  const o = unpackRun({ ...r, loadout: { 1: 'gone', 2: 'katana', 3: 'gone' }, owned: { 1: ['gone'], 2: ['katana'], 3: ['gone'] }, relic: 'gone', slot: 3 });
  assert.equal(o.loadout[1], 'sayo'); assert.equal(o.loadout[3], undefined); assert.equal(o.slot, 1); assert.equal(o.relic, null);
  const old = { ...r }; delete old.killsByWeapon; assert.deepEqual(unpackRun(old).killsByWeapon, {});   // a field newer than the save
});
test('save: live objects and non-finite numbers stay out', () => {
  assert.deepEqual(plain({ a: 1, f: () => 1, b: new Float32Array(2), c: NaN, d: [1, { e: 2 }] }), { a: 1, d: [1, { e: 2 }] });
});
test('rng goes on from its saved state', () => { const a = makeRng(3); a.next(); a.next(); const b = makeRng(a.state()); assert.equal(a.next(), b.next()); });

test('profile: totals, nemesis, favourite weapon; old profiles are filled in from history once', () => {
  const st = store(), run = played(); saveRecord(st, makeRecord(run, 'fallen', 'Imp'));
  st.setItem(META_KEY, JSON.stringify({ runs: 1, kills: 412, done: ['first'] }));   // written by 0.16
  let m = loadMeta(st); assert.equal(m.time, 600); assert.equal(m.killers.Imp, 1); assert.deepEqual(m.done, ['first']);
  recordRun(m, run, 'fallen'); saveMeta(st, m); m = loadMeta(st); assert.equal(m.time, 1200); assert.equal(m.deaths, 2);
  const p = profileStats(st); assert.equal(p.weapon[0], 'katana'); assert.equal(p.nemesis[0], 'Imp'); assert.equal(p.foe[0], 'ghoul');
  assert.deepEqual(loadMeta(store()).byType, {});   // nothing leaks between profiles
});
test('profile: backup and restore; anything else is refused and changes nothing', () => {
  const a = store(); saveProfile(a, { name: 'Victor', since: 1 }); writeSave(a, { run: packRun(played()), loc: 0 }); a.setItem('lastbell.turn.v1', '{"credential":"x"}');
  const file = exportAll(a); assert.ok(!file.includes('credential'));
  const b = store(); b.setItem(SETTINGS_KEY, '{"fov":90}'); assert.ok(importAll(b, file));
  assert.equal(loadProfile(b).name, 'Victor'); assert.ok(loadSave(b)); assert.equal(b.getItem(SETTINGS_KEY), '{"fov":90}');
  const before = [...b.m]; for (const bad of ['', '{}', '{"game":"LAST BELL","v":1,"data":{}}', file.replace('Victor', '<img onerror=1>')]) assert.equal(importAll(b, bad), false);
  assert.deepEqual([...b.m], before);
  eraseAll(b); assert.equal(b.getItem(PROFILE_KEY), null); assert.equal(b.getItem(SETTINGS_KEY), '{"fov":90}');
  assert.equal(cleanName('  <b>A  "x"</b>  '), 'bA x/b'); assert.equal(loadProfile(store()).name, 'Hunter');
});
