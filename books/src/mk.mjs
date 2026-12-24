// Prints the two books from live game data: books/last-bell-codex.pdf and books/last-bell-lore-1.pdf (+ LORE-1.md).
// Run after tools/make-codex.mjs: NODE_PATH=$(npm root -g) node books/src/mk.mjs [codex|lore], then python books/src/bed.py (needs pypdf)
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { WEAPONS as W, TIER_POOL, START_LOADOUT } from '../../src/data/weapons.js';
import { BOSSES } from '../../src/data/bosses.js';
import { MOBS } from '../../src/data/enemies.js';
import * as B from '../../src/data/balance.js';
import { mobHpMul, mobDmgMul, coeff, mobLevel } from '../../src/progression/difficulty.js';
import { xpToNext } from '../../src/progression/xp.js';
import { spin } from '../../src/progression/reliquary.js';
import { makeRng } from '../../src/core/rng.js';
import { TITLE, CH, WHO } from './lore1.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const S = resolve('books/src') + '/', only = process.argv[2];
const im = (n) => `data:image/jpeg;base64,${readFileSync(S + 'img/' + n + '.jpg').toString('base64')}`, has = (n) => existsSync(S + 'img/' + n + '.jpg');
const ff = (fam, file, x = '') => `@font-face{font-family:'${fam}';src:url(data:font/woff2;base64,${readFileSync(S + 'fonts/' + file + '.woff2').toString('base64')});${x}}`;
const CY = 'unicode-range:U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116;', LA = 'unicode-range:U+0000-00FF,U+0131,U+2000-206F,U+20AC,U+2212,U+00D7;';
const fonts = ff('Wet', 'rubik-wet-paint-cyrillic-400-normal', CY) + ff('Wet', 'rubik-wet-paint-latin-400-normal', LA) + ff('Eat', 'eater')
  + [['400-normal', ''], ['400-italic', 'font-style:italic;'], ['700-normal', 'font-weight:700;']].map(([f, x]) => ff('Gar', 'eb-garamond-cyrillic-' + f, x + CY) + ff('Gar', 'eb-garamond-latin-' + f, x + LA)).join('');
const inl = (t) => t.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`(.+?)`/g, '$1');
const css = `${fonts}
@page{size:120mm 213mm;margin:11mm 0 10mm;}@page full{margin:0}
*{box-sizing:border-box}html{-webkit-print-color-adjust:exact}body{margin:0;color:#dccfc0;font:11.4pt/1.42 Gar,'DejaVu Sans',serif}
main{padding:0 9mm}b{color:#f3e4d2}h1,h2,h3{font-weight:400;margin:0;break-after:avoid;break-inside:avoid}
h1{font:30pt/1.02 Wet;color:#c8141c;break-before:page;margin:0 0 4mm}h2{font:17pt/1.1 Wet;color:#d2202a;margin:7mm 0 2.5mm}h3{font:700 12.5pt/1.2 Gar;color:#e8b27a;margin:5mm 0 1.5mm}
p{margin:0 0 2.6mm;orphans:3;widows:3}.t7{font-size:8.6pt}.t7 td:nth-child(2){width:37%}.t7 th{font-size:7.6pt;padding-left:.6mm;padding-right:.6mm}ul{margin:0 0 3mm;padding-left:4.5mm}li{margin-bottom:1.2mm}li::marker{color:#a3141c;content:'† '}
table{width:100%;border-collapse:collapse;font-size:9.2pt;line-height:1.25;margin:0 0 4mm}td,th{padding:1.1mm 1.3mm;text-align:left;vertical-align:top;border-bottom:.25mm solid #4a1518}th{color:#d9645c;font-weight:700;border-bottom:.5mm solid #8c1118}tr{break-inside:avoid}thead{display:table-header-group}
.full{page:full;width:120mm;height:213mm;position:relative;overflow:hidden;break-after:page;break-inside:avoid}.full>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.shade{position:absolute;inset:0;background:linear-gradient(#0000 38%,#080304e8 74%,#050203)}
.k{break-inside:avoid}.card{break-inside:avoid;margin:0 0 4mm;background:#0a0506cc;border:.3mm solid #54161a}.card img{display:block;width:100%}.card .in{padding:2mm 2.8mm 2.4mm}
.n{font:14.5pt/1.05 Eat;color:#e2333a}.t{float:right;font-size:9.6pt;color:#c99867}.num{display:flex;gap:1.5mm;margin:1.6mm 0;font-size:9.4pt;color:#b89c8c}.num div{flex:1;border-top:.3mm solid #7a171c;padding-top:.8mm;line-height:1.1}.num b{display:block;font-size:13pt}
.sm{font-size:9.8pt;line-height:1.3;color:#c3ab9b}.g2{display:grid;grid-template-columns:1fr 1fr;gap:3mm;margin-bottom:3mm}.g2 .card{margin:0}.g2 .n{font-size:11.5pt}
.wide{width:120mm;margin:0 -9mm 4mm;position:relative;break-inside:avoid}.wide img{display:block;width:100%}`;
const doc = (body) => `<!doctype html><meta charset=utf8><style>${css}</style>${body}`;

// ---------------------------------------------------------------- the codex
const md = readFileSync('СПРАВОЧНИК.md', 'utf8'), byName = Object.fromEntries(Object.entries(W).map(([id, w]) => [w.name, id]));
const cells = (l) => l.slice(1, l.lastIndexOf('|')).split(' | ').map((c) => c.trim()), plain = (t) => t.replace(/\*\*/g, '');
const tbl = (h, r) => `<table${h.length > 6 ? ' class="t7"' : ''}><thead><tr>${h.map((c) => `<th>${inl(c)}</th>`).join('')}</tr></thead>${r.map((x) => `<tr>${x.map((c) => `<td>${inl(String(c))}</td>`).join('')}</tr>`).join('')}</table>`;
const f0 = (n) => Math.round(n).toLocaleString('ru-RU'), pc = (n) => (n >= 0.0995 ? (n * 100).toFixed(0) : (n * 100).toFixed(1).replace('.', ',')) + '%';
// 777 odds of the first reliquary, rolled with the game's own spin()
const N = 60000, rolls = (stage, boss) => { const r = makeRng(777 + stage + (boss ? 50 : 0)), c = {}; for (let i = 0; i < N; i++) { const s = spin(r, stage, boss, { ...START_LOADOUT }); c[s.weapon] = (c[s.weapon] ?? 0) + 1; } return (id) => (c[id] ?? 0) / N; };
const od = { a: rolls(0, false), b: rolls(1, false), c: rolls(3, false), d: rolls(3, true) };
const BOSS_HP = B.BELL.bossHpBase * B.BELL.bossHpMul;
function weaponCard(h, r) {
  const id = byName[plain(r[0])], g = (n) => r[h.indexOf(n)], dps = +g('DPS');
  const start = Object.values(START_LOADOUT).includes(id), late = od.c(id), boss = od.d(id);
  return `<div class="card"><img src="${im('g_' + id)}"><div class="in"><span class="t">${start ? 'стартовое' : 'тир ' + W[id].tier}, ${g('Тип')}</span><div class="n">${W[id].name}</div>
<div class="num"><div><b>${g('Урон')}</b>урон</div><div><b>${g('Темп, /с')}</b>в секунду</div><div><b>${g('DPS')}</b>DPS</div><div><b>${g('Магазин') || '∞'}</b>магазин</div><div><b>${f0(BOSS_HP / dps)} с</b>на 1-го босса</div></div>
<p style="margin:0">${inl(g('Фишка'))}</p>${start ? '' : `<div class="sm" style="margin-top:1mm">Шанс в 777: сундук ${pc(late)}, после босса ${pc(boss)}</div>`}</div></div>`;
}
const bossId = Object.fromEntries(BOSSES.map((b) => [b.name, b.id])), mobId = Object.fromEntries(Object.entries(MOBS).map(([id, m]) => [m.name, id]));
const at = (min, D) => mobLevel(coeff(min * 60, Math.floor(min / 6), D));
const pic = (src, name, body, tag = '') => `<div class="card"><img src="${im(src)}"><div class="in"><div class="n">${name}</div>${tag}<div class="sm">${body}</div></div></div>`;
const pairs = (a) => { let o = ''; for (let i = 0; i < a.length; i += 2) o += `<div class="g2 k">${a[i]}${a[i + 1] ?? ''}</div>`; return o; };
const special = (sec, h, rows) => {
  if (sec === 3 && h.includes('DPS')) return rows.map((r) => weaponCard(h, r)).join('');
  if (sec === 10 && h[1] === 'Локация') return rows.map((r, i) => `<div class="k"><div class="wide"><img src="${im('map' + i)}"${i ? '' : ' style="height:47mm;object-fit:cover"'}></div><h3 style="margin-top:0;font:17pt Eat;color:#e2333a">${plain(r[1])}</h3><p>${inl(r[2])}</p><div class="card" style="display:flex;align-items:center"><img src="${im('bell' + i)}" style="width:38mm"><div class="in sm">${CH.find((c) => c.img === i).bell}</div></div></div>`).join('');
  if (sec === 11 && h[0] === 'Враг') return pairs(rows.map((r) => { const id = mobId[plain(r[0])]; return pic('m_' + (has('m_' + id) ? id : 'ghoul'), plain(r[0]), inl(r[5]), `<div class="num"><div><b>${r[1]}</b>HP</div><div><b>${r[2]}</b>урон</div><div><b>${r[3]}</b>м/с</div></div>`); }));
  if (sec === 11 && h[0] === 'Босс') return pairs(rows.map((r) => pic('b_' + bossId[plain(r[0])], plain(r[0]), inl(r[1]))));
  return null;
};
function calc() {
  const T = [0, 5, 10, 20, 30], D = Object.values(B.DIFFICULTIES), ar = (n) => 100 / (100 + n), dmg = 26;
  const xp = [2, 5, 10, 20, 30].map((l) => { let s = 0; for (let i = 1; i < l; i++) s += xpToNext(i); return [l, f0(xpToNext(l - 1)), f0(s)]; });
  const guns = Object.keys(W).filter((id) => !Object.values(START_LOADOUT).includes(id)).sort((a, b) => W[a].tier - W[b].tier || (a < b ? -1 : 1));
  const rar = B.RARITY ?? {}, P3 = (p) => pc(1 - (1 - p) ** 3), white = 0.62; void rar; void white;
  return `<h1>Расчёты</h1><p>Всё посчитано функциями самой игры. Время условное: один босс каждые шесть минут.</p>
<h2>Сколько живёт босс</h2><p>Обычный босс без брони. Grand вдвое жирнее, каждый следующий хотя бы на 12% толще предыдущего.</p>${tbl(['Сложность', ...T.map((t) => t + ' мин')], D.map((d) => ['**' + d.name + '**', ...T.map((t) => f0(BOSS_HP * mobHpMul(at(t, d.D))))]))}
<h2>Как больно он бьёт</h2><p>Базовый урон ${dmg}. Слабая атака снимает 0,4 от него, самая тяжёлая 1,5. У тебя 100 HP. Считай сам.</p>${tbl(['Сложность', ...T.map((t) => t + ' мин')], D.map((d) => ['**' + d.name + '**', ...T.map((t) => { const m = dmg * mobDmgMul(at(t, d.D)); return `${f0(m * 0.4)}–${f0(m * 1.5)}`; })]))}
<h2>Мобы на Requiem</h2><p>HP и урон одного удара.</p>${tbl(['Моб', '0 мин', '10 мин', '20 мин', '30 мин'], Object.values(MOBS).filter((m) => m.name).map((m) => ['**' + m.name + '**', ...[0, 10, 20, 30].map((t) => { const l = at(t, 2); return `${f0(m.hp * mobHpMul(l))} / ${f0(m.dmg * mobDmgMul(l))}`; })]))}
<h2>Стая последней карты</h2><p>Каждый босс в стае тоньше обычного, зато их много. Сумма при боссе в 100%.</p>${tbl(['Колокол', 'Боссов', 'HP каждого', 'Вся стая'], B.BELL.pack.map((n, i) => { const k = B.BELL.packHp[n] ?? B.BELL.packHp[i]; return [i + 1, n, f0(k * 100) + '%', f0(k * n * 100) + '%']; }))}
<h2>777: шанс на каждый ствол</h2><p>Первая прокрутка со стартовым оружием, ${f0(N)} проб на столбец. Дальше шанс растёт: выпавшее повторно не приходит. Карты семьи ствола поднимают его вес до ×4.</p>${tbl(['Ствол', 'Тир', 'Ст. 1', 'Ст. 2', 'Ст. 4+', 'Босс, ст. 4+'], guns.map((id) => ['**' + W[id].name + '**', W[id].tier, ...[od.a, od.b, od.c, od.d].map((o) => (o(id) ? pc(o(id)) : '—'))]))}
<h2>Карты: что увидишь из трёх</h2>${tbl(['Редкость', 'Одна карта', 'Хотя бы одна из трёх'], [['Белая', '62%', P3(0.62)], ['Синяя', '27%', P3(0.27)], ['Фиолетовая', '9%', P3(0.09)], ['Золотая', '2%', P3(0.02)]])}
<h2>Опыт</h2>${tbl(['Уровень', 'Стоит', 'Всего с начала'], xp)}
<h2>Броня</h2>${tbl(['Броня', 'Доходит урона', 'HP стоят как'], [20, 40, 60, 100, 200].map((n) => [n, pc(ar(n)), '×' + (1 / ar(n)).toFixed(1).replace('.', ',')]))}`;
}
function codex() {
  const L = md.split('\n'); let out = '', sec = 0, ul = false, i = 0; const end = () => { if (ul) { out += '</ul>'; ul = false; } };
  for (; i < L.length; i++) {
    const l = L[i].trim(); let m;
    if ((m = l.match(/^## (\d+)\. (.*)/))) { end(); sec = +m[1]; if (sec === 13) out += calc(); if (sec !== 20) out += `<h1>${sec}. ${m[2].split(':')[0]}</h1>`; continue; }
    if (!sec || sec === 20 || !l) { end(); continue; }
    if ((m = l.match(/^###+ (.*)/))) { end(); out += `<h2>${m[1]}</h2>`; continue; }
    if (l[0] === '|') { end(); const h = cells(l), rows = []; i += 2; while (L[i]?.trim()[0] === '|') rows.push(cells(L[i++].trim())); i--; out += special(sec, h, rows) ?? tbl(h, rows); continue; }
    if (l.startsWith('- ')) { if (!ul) { out += '<ul>'; ul = true; } out += `<li>${inl(l.slice(2))}</li>`; continue; }
    end(); out += `<p>${inl(l)}</p>`;
  }
  end();
  return `<div class="full"><img src="${im('mask_grin')}"><div class="shade"></div><div style="position:absolute;left:9mm;right:9mm;bottom:16mm"><div style="font:40pt/.95 Eat;color:#d5161f">Last Bell</div><div style="font:19pt/1.1 Wet;color:#e7d6c6;margin:3mm 0">Книга мёртвых</div><p style="margin:0;color:#c9ad9c">Стволы, твари, боссы, карты, шансы и расчёты. Всё, что тебя убьёт, с точностью до единицы.</p></div></div><main>${out}</main>`;
}

// ---------------------------------------------------------------- the lore
function lore() {
  const para = (t, first) => t.startsWith('> ') ? `<p class="q">${inl(t.slice(2))}</p>` : `<p${first ? ' class="f"' : ''}>${inl(t)}</p>`;
  let o = `<style>main p{margin:0 0 3.1mm;hyphens:auto}body{font-size:12.6pt;line-height:1.46}.f::first-letter{font:37pt/.8 Wet;color:#c8141c;float:left;padding:1.2mm 1.6mm 0 0}.q{font:italic 15.5pt/1.3 Gar;color:#e2333a;text-align:center;margin:5mm 3mm 6mm!important;break-inside:avoid}h1{font-size:28pt}
.op{page:full;height:213mm;width:120mm;position:relative;overflow:hidden;break-before:page;break-after:page;break-inside:avoid}.op img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.op .w{position:absolute;left:9mm;right:9mm;bottom:15mm}
.bell{display:flex;gap:4mm;align-items:center;break-inside:avoid;margin:5mm 0;border-top:.3mm solid #7a171c;border-bottom:.3mm solid #7a171c;padding:3mm 0}.bell img{width:40mm;flex:none}.bell p{margin:0;font-style:italic;font-size:11.6pt;line-height:1.32}.fc{display:flex;flex-wrap:wrap;justify-content:center;gap:3mm;margin-top:6mm;break-inside:avoid}.fc div{width:47mm;text-align:center}.fc img{width:100%;display:block;margin-bottom:1.5mm}.fc .n{font-size:11pt}.who{display:flex;gap:3mm;align-items:center;margin-bottom:2.6mm;break-inside:avoid}.who img{width:21mm}.who .n{font-size:11.5pt;margin-bottom:.8mm}.who div{font-size:10.8pt;line-height:1.26}</style>
<div class="full"><img src="${im('mask_calm')}"><div class="shade"></div><div style="position:absolute;left:9mm;right:9mm;bottom:15mm"><div style="font:22pt Eat;color:#a9131b">Last Bell</div><div style="font:italic 13pt Gar;color:#c9ad9c;margin:3mm 0 1mm">Глава первая</div><div style="font:36pt/1 Wet;color:#d5161f">${TITLE}</div></div></div>`;
  for (const c of CH) {
    const bg = c.gun ? null : c.img != null ? 'map' + c.img : null;
    if (bg) o += `<div class="op"><img src="${im(bg)}"><div class="shade"></div><div class="w"><div style="font:14pt Eat;color:#c99867;margin-bottom:3mm">${c.sub}</div><div style="font:31pt/1.02 Wet;color:#d5161f">${c.h}</div></div></div><main>`;
    else o += `<main><h1>${c.h}</h1>${c.gun ? `<div class="wide"><img src="${im('g_' + c.gun)}"></div>` : ''}`;
    if (c.bell) o += `<div class="bell"><img src="${im('bell' + c.img)}"><p>${c.bell}</p></div>`;
    o += c.p.map((t, i) => para(t, i === 0)).join('') + (c.img != null ? `<div class="fc">${WHO.find((w) => w[1] === c.img)[2].map(([id]) => `<div><img src="${im('b_' + id)}"><span class="n">${BOSSES.find((b) => b.id === id).name}</span></div>`).join('')}</div>` : '') + '</main>';
  }
  o += `<main><h1>Кто откуда</h1>${WHO.map(([n, , l]) => `<h2 style="font:14pt Eat">${n}</h2>${l.map(([id, t]) => `<div class="who"><img src="${im('b_' + id)}"><div><div class="n">${BOSSES.find((b) => b.id === id).name}</div>${t}</div></div>`).join('')}`).join('')}</main><div class="full"><img src="${im('mask_gape')}"></div>`;
  writeFileSync('books/LORE-1.md', `# LAST BELL. Глава первая: ${TITLE}\n\n` + CH.map((c) => `## ${c.h}\n\n${c.sub ? `*${c.sub}*\n\n` : ''}${c.bell ? `> **Колокол.** ${c.bell}\n\n` : ''}${c.p.join('\n\n')}`).join('\n\n') + '\n\n## Кто откуда\n\n' + WHO.map(([n, , l]) => `**${n}**\n` + l.map(([id, t]) => `- ${BOSSES.find((b) => b.id === id).name}: ${t}`).join('\n')).join('\n\n') + '\n');
  return o;
}
const b = await chromium.launch(), p = await b.newPage();
for (const [n, f] of [['codex', codex], ['lore', lore]]) {
  if (only && only !== n) continue;
  await p.setContent(doc(f()), { waitUntil: 'load' }); await p.evaluate(() => document.fonts.ready);
  await p.pdf({ path: `books/last-bell-${n === 'lore' ? 'lore-1' : n}.pdf`, preferCSSPageSize: true, printBackground: true });
}
// the paper itself, laid under the pages by books/src/bed.py (a page background would print as a broken pattern)
await p.setContent(`<style>@page{size:120mm 213mm;margin:0}body{margin:0}img{display:block;width:120mm;height:213mm}</style><img src="${im('page0')}"><img src="${im('page1')}">`, { waitUntil: 'load' });
await p.pdf({ path: 'books/src/paper.pdf', preferCSSPageSize: true, printBackground: true });
await b.close();
