// Renders the app icon (bell over a blood-red ring) to src/assets/icon-{192,512}.png. Run once: node tools/make-icon.mjs
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="#0d0a10"/>
<circle cx="256" cy="256" r="196" fill="none" stroke="#e23a44" stroke-width="14"/>
<path d="M256 120c-12 0-20 9-20 20v10c-52 12-82 58-82 118v58l-30 34h264l-30-34v-58c0-60-30-106-82-118v-10c0-11-8-20-20-20z" fill="#d8c8a8"/>
<circle cx="256" cy="384" r="26" fill="#d8c8a8"/><rect x="150" y="352" width="212" height="8" fill="#0d0a10"/></svg>`;
const b = await chromium.launch();
for (const n of [192, 512]) {
  const p = await b.newPage({ viewport: { width: n, height: n } });
  await p.setContent(`<body style="margin:0">${svg.replace('<svg ', `<svg width="${n}" height="${n}" `)}</body>`);
  await p.screenshot({ path: `src/assets/icon-${n}.png` });
}
await b.close();
