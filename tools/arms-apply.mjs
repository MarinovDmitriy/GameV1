// Bake solved hands (tests/out/arms/fingers.json from tools/arms-fingers.mjs) into GRIPS in src/combat/vmArms.js:
//   node tools/arms-apply.mjs [id ...]      (default: every weapon in the json; other fields of an entry — melee, dual, sh, on — stay)
import { readFileSync, writeFileSync } from 'node:fs';
const FILE = 'src/combat/vmArms.js', all = JSON.parse(readFileSync(`tests/out/arms/${process.env.JSON ?? 'fingers'}.json`)), ids = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(all);
let src = readFileSync(FILE, 'utf8');
const a = src.indexOf('export const GRIPS = {'), b = src.indexOf('\n};', a);
const table = src.slice(a, b).split('\n');
const lit = (v) => (Array.isArray(v) ? `[${v.join(', ')}]` : v && typeof v === 'object' ? `{ ${Object.entries(v).map(([k, x]) => `${k}: ${lit(x)}`).join(', ')} }` : typeof v === 'string' ? `'${v}'` : String(v));
for (const id of ids) {
  const i = table.findIndex((l) => l.trimStart().startsWith(id + ':')); let cur = {};
  if (i >= 0) cur = Function(`return ({${table[i]}})`)()[id];
  for (const s of ['R', 'L']) if (all[id]?.[s]) cur[s] = { ...cur[s], ...all[id][s] };
  const line = `  ${(id + ':').padEnd(11)}${lit(cur)},`;
  if (i >= 0) table[i] = line; else table.push(line);
  console.log('baked', id, Object.keys(all[id] ?? {}).join('+'));
}
writeFileSync(FILE, src.slice(0, a) + table.join('\n') + src.slice(b));
