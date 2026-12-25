import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { NEWS, unseenNews, NEWS_KEY } from '../../src/data/news.js';
const store = (v) => { const m = new Map(v ? [[NEWS_KEY, v]] : []); return { getItem: (k) => m.get(k) ?? null, setItem: (k, x) => m.set(k, x) }; };
test('this very release has its notice, short enough to read', () => {
  assert.equal(NEWS[0].v, JSON.parse(readFileSync(new URL('../../package.json', import.meta.url))).version, 'add an entry to src/data/news.js'); assert.ok(readFileSync(new URL('../../src/main.js', import.meta.url), 'utf8').includes(`const VERSION = '${NEWS[0].v} `));
  for (const n of NEWS.flatMap((o) => [o, o.ru])) { assert.ok(n.lines.length <= 6); for (const l of n.lines) assert.ok(l.length < 190 && !/[<>]/.test(l)); }
});
test('shown once; a newcomer is left alone; missed releases come together, three at most', () => {
  const s = store(); assert.equal(unseenNews(s, false).length, 0); assert.equal(unseenNews(s, true).length, 0);
  const t = store(); assert.equal(unseenNews(t, true)[0].v, NEWS[0].v); assert.equal(unseenNews(t, true).length, 0);
  const L = ['0.10.0', '0.9.1', '0.9.0', '0.8.0', '0.7.0'].map((v) => ({ v })); assert.deepEqual(unseenNews(store('0.9.0'), true, L).map((n) => n.v), ['0.10.0', '0.9.1']); assert.equal(unseenNews(store('0.7.0'), true, L).length, 3);
  assert.deepEqual(unseenNews({ getItem() { throw 1; } }, true), []);
});
