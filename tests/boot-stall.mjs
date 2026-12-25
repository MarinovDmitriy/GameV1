// A line that goes dead in the middle of a file, a cut-off file and a server error: the boot screen must ask again and get through. NODE_PATH=$(npm root -g) node tests/boot-stall.mjs
import { createRequire } from 'node:module'; import http from 'node:http'; import { readFileSync, existsSync } from 'node:fs'; import { extname, join } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright'), T = { '.html': 'text/html', '.js': 'text/javascript', '.webmanifest': 'application/json' }, seen = {}; let n = 0;
const srv = http.createServer((q, r) => {
  const u = q.url.split('?')[0], f = join('docs', u === '/' ? 'index.html' : u); if (!existsSync(f)) { r.writeHead(404); r.end(); return; } const b = readFileSync(f), first = !seen[u]; seen[u] = (seen[u] ?? 0) + 1;
  const h = { 'content-type': T[extname(f)] ?? 'application/octet-stream', 'content-length': b.length };
  if (u.includes('/assets/') && first) { n++; if (n === 40 || n === 90) { r.writeHead(200, h); r.write(b.subarray(0, b.length >> 1)); return; } if (n === 60) { r.writeHead(500); r.end(); return; } if (n === 70) { r.writeHead(200, h); r.write(b.subarray(0, b.length >> 1)); setTimeout(() => r.destroy(), 200); return; } if (n === 80) return; }
  r.writeHead(200, h); r.end(b);
}).listen(0); await new Promise((r) => srv.on('listening', r));
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 640, height: 360 } }); await p.addInitScript(() => { window.__STALL = 2000; });
await p.goto(`http://localhost:${srv.address().port}/`); let ok = true; try { await p.waitForFunction(() => window.__SAYO, null, { timeout: 60000 }); } catch { ok = false; }
const s = await p.evaluate(() => ({ have: Object.keys(window.__ASSET_BLOB).length, want: window.__ASSET_LIST.filter((a) => !/_q1-/.test(a.u)).length })); ok &&= s.have === s.want;
console.log(ok ? 'BOOT OK' : 'BOOT FAIL', s, 'asked twice:', Object.values(seen).filter((x) => x > 1).length); await b.close(); srv.closeAllConnections(); srv.close(); process.exit(ok ? 0 : 1);
