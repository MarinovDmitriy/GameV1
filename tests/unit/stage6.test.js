import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeRun } from '../../src/progression/run.js';
import { addBurst, makeRecord, loadHistory, saveRecord, records, HISTORY_MAX } from '../../src/progression/history.js';

const mem = () => { const d = {}; return { getItem: (k) => d[k] ?? null, setItem: (k, v) => { d[k] = String(v); } }; };

test('best second: rolling 1 s window, old damage falls out', () => {
  const run = makeRun('requiem', 1);
  for (let i = 0; i < 10; i++) { run.t = i * 0.1; addBurst(run, 100); }   // 1000 within 1 s
  assert.equal(run.topBurst, 1000);
  run.t = 5; addBurst(run, 50);                                          // 4 s later: window is fresh
  run.t = 5.5; addBurst(run, 50);
  assert.equal(run.topBurst, 1000);
  for (let i = 0; i < 20; i++) { run.t = 10 + i * 0.05; addBurst(run, 80); }   // 1600 in one second
  assert.equal(run.topBurst, 1600);
});

test('history: newest first, capped, survives garbage, records pick the best run', () => {
  const st = mem();
  st.setItem('lastbell.history.v1', '{not json'); assert.deepEqual(loadHistory(st), []);
  for (let i = 0; i < HISTORY_MAX + 7; i++) {
    const run = makeRun(i % 2 ? 'vigil' : 'damnation', i); run.t = 60 + i; run.kills = 1000 - i; run.topHit = i * 10; run.level = 5;
    saveRecord(st, makeRecord(run, 'fallen', 'Ghoul'));
  }
  const h = loadHistory(st);
  assert.equal(h.length, HISTORY_MAX);
  assert.equal(h[0].time, 60 + HISTORY_MAX + 6);
  const r = records(h);
  assert.equal(r.longest, h[0]); assert.equal(r.topHit, h[0]);
  assert.equal(r.kills.kills, Math.max(...h.map((x) => x.kills)));
  assert.equal(h[0].cause, 'Ghoul'); assert.deepEqual(h[0].loadout, ['sayo', 'katana', null]);
});

test('records on an empty history are null', () => {
  const r = records([]); assert.equal(r.longest, null); assert.equal(r.burst, null);
});
