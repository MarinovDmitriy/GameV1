import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// the config with its Vite GLB imports turned into file paths
const src = readFileSync(new URL('../../src/enemies/newBossSkins.js', import.meta.url), 'utf8')
  .replace(/^import (\w+) from '([^']+\.glb)[^']*';/gm, "const $1 = '$2';");
const { NEW_SKINS } = await import('data:text/javascript;base64,' + Buffer.from(src).toString('base64'));
const clipsOf = (path) => {
  const b = readFileSync(new URL('../../src/enemies/' + path, import.meta.url)), j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString());
  return Object.fromEntries(j.animations.map((a) => [a.name, Math.max(...a.samplers.map((s) => j.accessors[s.input].max[0]))]));
};
test('every clip a sculpted boss names is in its GLB, and every stated blow lies inside its clip', () => {
  for (const [id, c] of Object.entries(NEW_SKINS)) {
    const has = clipsOf(c.glb), want = new Set([c.idle, c.hit, ...c.die, c.move.idle, c.move.run[0], c.move.sprint[0]]);
    for (const s of Object.values(c.moves)) for (const x of [s].flat()) typeof x === 'string' ? want.add(x) : (want.add(x.c), want.add(x.out ?? x.c));
    for (const n of want) assert.ok(n in has, `${id}: ${n}`);
    for (const [n, i] of Object.entries(c.impacts ?? {})) assert.ok(i > 0 && i < has[n], `${id}: blow of ${n}`);
    for (const s of Object.values(c.moves)) if (s.c) assert.ok((s.i ?? s.h[1]) <= has[s.c] && s.h[0] < s.h[1], `${id}: ${s.c}`);
  }
});
