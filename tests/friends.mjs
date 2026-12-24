// Friends end-to-end: two browsers and a local signal server, through the real menus: add by code, accept, call, answer, play; a call into a solo vigil; coming back after a reload.
import { createRequire } from 'node:module'; import { mkdirSync } from 'node:fs'; import { resolve } from 'node:path';
const require = createRequire(import.meta.url), { chromium } = require('playwright'), { PeerServer } = require('peer'); mkdirSync('tests/out', { recursive: true });
const PORT = 9900 + (process.pid % 90), server = PeerServer({ port: PORT, path: '/', host: '127.0.0.1' });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files', '--disable-features=WebRtcHideLocalIpsWithMdns'] });
const fail = [], errors = [], sleep = (ms) => new Promise((r) => setTimeout(r, ms)), check = (c, m) => { if (!c) fail.push(m); console.log(`${c ? 'ok  ' : 'FAIL'} ${m}`); };
const url = 'file://' + resolve('docs/index.html') + `?peer=127.0.0.1:${PORT}`;
async function ready(p) { await p.goto(url); await p.waitForFunction(() => window.__SAYO?.loop.fps > 0, null, { timeout: 60000 }); await p.evaluate(() => { window.__SAYO.renderer.render = () => {}; }); await p.keyboard.press('KeyP'); await p.waitForFunction(() => /Play Together/.test(document.querySelector('#menu-title.on')?.textContent), null, { timeout: 10000 }); await sleep(500); }
async function open(name, size) {
  const ctx = await browser.newContext({ viewport: size }), p = await ctx.newPage(); p.on('pageerror', (e) => errors.push(`${name}: ${e}`)); p.on('console', (m) => { if (m.type() === 'error' && !/WebSocket|net::|favicon/.test(m.text())) errors.push(`${name}: ${m.text()}`); });
  await p.addInitScript((n) => { if (!localStorage.getItem('lastbell.profile.v1')) localStorage.setItem('lastbell.profile.v1', JSON.stringify({ name: n, since: 1 })); }, name); await ready(p); return p;
}
const until = (p, fn, a, ms = 20000) => p.waitForFunction(fn, a, { timeout: ms }).then(() => true, async () => { console.log('   state', await p.evaluate(() => { const S = window.__SAYO; return JSON.stringify([S.fsm.state, S.menus.active, S.friends.status, S.friends.list(), S.friends.asks, S.coop.net?.status, document.querySelector('.menu.on .sub')?.textContent]); })); return false; });
const item = async (p, t) => { await p.locator('.menu.on .item', { hasText: t }).first().click({ timeout: 8000 }); await sleep(150); };
const shot = async (p, n) => { await sleep(600); await p.screenshot({ path: `tests/out/friends-${n}.png` }); };
const H = await open('SAYONARA', { width: 960, height: 540 }), C = await open('Vika', { width: 800, height: 360 });

await item(C, 'Play Together'); check(await until(C, () => window.__SAYO.friends.status === 'on'), 'the code is alive at the signal server');
const code = await C.evaluate(() => window.__SAYO.friends.id); await shot(C, '1-menu'); await item(C, 'Back');
await item(H, 'Play Together'); await item(H, 'Enter a Code'); await sleep(350); await H.keyboard.type(code.toLowerCase().slice(0, 7), { delay: 60 }); await H.keyboard.press('Backspace'); await H.keyboard.type(code.slice(6), { delay: 60 }); await shot(H, '2-slab');
check((await H.locator('#slab .s').textContent()) === code, 'the typed code stands on the slab'); await H.keyboard.press('Enter');
check(await until(C, () => /SAYONARA WANTS TO BE YOUR FRIEND/.test(document.querySelector('#call.on')?.textContent)), 'the request pops up in the title menu'); await shot(C, '3-ask');
await sleep(400); await C.locator('#call .r div').first().click(); check(await until(H, () => window.__SAYO.friends.list()[0]?.on && window.__SAYO.friends.list()[0].name === 'Vika'), 'accepted: the friend is in the list, by name, online'); await sleep(300); await shot(H, '4-list');
await H.evaluate(() => { const w = window.__SAYO.wallet; w.ward.push('c.morning'); w.dress.coat = 'c.morning'; });
await item(H, 'Vika'); check(await until(C, () => /SAYONARA CALLS YOU/.test(document.querySelector('#call.on')?.textContent)), 'one press opens a lobby and the call pops up'); check(await C.evaluate(() => /What the Morning Left/.test(document.querySelector('#call.on').textContent) && !!document.querySelector('#call .plate.last')), 'the call wears the coat of the one who calls'); await shot(C, '5-call'); await shot(H, '6-lobby');
await sleep(400); await C.keyboard.press('Escape'); check(await until(H, () => /CANNOT COME/.test(document.querySelector('#menu-lobby.on')?.textContent)), 'a refusal is told');
await sleep(1200); await item(H, 'Call Vika'); await until(C, () => document.querySelector('#call.on')); await sleep(400); await C.keyboard.press('Enter');
check(await until(H, () => window.__SAYO.coop.connected) && await until(C, () => window.__SAYO.coop.connected), 'answered: both in the lobby'); check(await until(H, () => /VIKA IS HERE/.test(document.querySelector('#menu-lobby.on')?.textContent)), 'the partner has a name'); await shot(H, '7-ready');
await item(H, 'Begin the Vigil'); check(await until(C, () => window.__SAYO.fsm.state === 'playing' && window.__SAYO.coop.isClient), 'the vigil for two begins');
await C.evaluate(() => { const S = window.__SAYO; S.coop.leave(); S.fsm.go('title'); }); await until(H, () => !window.__SAYO.coop.active); await H.evaluate(() => { const S = window.__SAYO; S.fsm.go('pause'); S.fsm.go('title'); });
// a call into a vigil played alone
await C.evaluate(() => { const S = window.__SAYO; S.startRun(); S.setGod(true); S.director.credits = -1e12; S.director.hordeT = 1e9; }); await sleep(2500);
await H.keyboard.press('KeyP'); await sleep(300); await item(H, 'Play Together'); check(await until(H, () => window.__SAYO.friends.list()[0]?.st === 'solo'), 'the list says: in a vigil alone'); await item(H, 'Vika'); await sleep(2500);
await C.evaluate(() => { const S = window.__SAYO; if (S.fsm.state === 'playing') S.fsm.go('pause'); }); await shot(C, '8-pause'); await item(C, 'Answer SAYONARA');
check(await until(C, () => window.__SAYO.coop.connected), 'answered from the pause menu'); check(await C.evaluate(() => !!localStorage.getItem('lastbell.save.v1') || Object.keys(localStorage).some((k) => /save|vigil/.test(k))), 'the lone vigil was saved');
// a reload keeps the friend, both sides see it
server.on('error', (e) => console.log('   server', String(e))); await ready(C); check(await until(C, () => window.__SAYO.friends.list()[0]?.on, null, 30000) && await until(H, () => window.__SAYO.friends.list()[0]?.on, null, 30000), 'back after a reload, seen again on both sides');
await C.context().close(); check(await until(H, () => !window.__SAYO.friends.list()[0]?.on, null, 30000), 'gone when the game is closed');
check(!errors.length, `no page errors${errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''}`); await browser.close(); server.close?.(); console.log(fail.length ? `FRIENDS FAIL ${fail.length}` : 'FRIENDS OK'); process.exit(fail.length ? 1 : 0);
