import test from 'node:test';
import assert from 'node:assert/strict';
import { BELL_LOOKS, bellRadius } from '../../src/enemies/bellLooks.js';
import { readFileSync } from 'node:fs';

test('every location has a Bell of its own', () => {
  const ids = [...readFileSync('src/world/locations.js', 'utf8').matchAll(/\{ id: '([a-z]+)', portal/g)].map((m) => m[1]);
  assert.equal(ids.length, 8);
  for (const id of ids) assert.ok(BELL_LOOKS[id], id);
  assert.equal(new Set(ids.map((id) => BELL_LOOKS[id].light)).size, 8);
});
test('the bell profile widens towards the lip', () => { for (let y = -0.5; y > -3; y -= 0.1) assert.ok(bellRadius(y - 0.1) >= bellRadius(y)); });
