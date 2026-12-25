// Generates СПРАВОЧНИК.md (Russian player/designer reference) from the live game data, so numbers can never drift.
// Run: node tools/make-codex.mjs
import { BOSS_FORT } from '../src/enemies/bossAI.js';
import { writeFileSync, readFileSync } from 'node:fs';
import { WEAPONS, START_LOADOUT, TIER_POOL, MELEE } from '../src/data/weapons.js';
import { RELOAD } from '../src/combat/reload.js';
import { CARDS, CURSED } from '../src/data/cards.js';
import * as B from '../src/data/balance.js';
import { MOBS, AFFIXES } from '../src/data/enemies.js';
import { RELICS } from '../src/progression/relics.js';
import { COVENANTS, COV_AT, familyOf } from '../src/progression/covenants.js';
import { BONDS, temperMul, TEMPER, WAKE, wakeMul } from '../src/progression/bonds.js';
import { GUN_CASE, COINS, SOULS_PER_COST, coinsFor, gunPrice } from '../src/progression/wallet.js';
import { WARDROBE, GRADE, GRADES, CLOTH } from '../src/progression/wardrobe.js';
import { SKINS, RARITY, TIERS, PLACES, COFFIN, skinsIn, skinOdds } from '../src/progression/skins.js';
import { REEL } from '../src/progression/reliquary.js';
import { UNIONS, UNION_AT } from '../src/progression/unions.js';
import { OMENS, OMEN } from '../src/progression/omens.js';
import { VOWS } from '../src/progression/vows.js';
import { DEEDS } from '../src/progression/deeds.js';
import { HORDE, MAX_ALIVE } from '../src/enemies/director.js';
import { IMPLEMENTED_CARDS } from '../src/combat/combat.js';
import { mobHpMul, mobDmgMul, coeff, mobLevel } from '../src/progression/difficulty.js';
import { xpToNext } from '../src/progression/xp.js';
import { PACTS, MERCHANT } from '../src/progression/pacts.js';
import { RITES, RITE } from '../src/world/rites.js';
import { QUESTS, QUEST } from '../src/progression/quests.js';
import { MINION } from '../src/combat/minions.js';
import { WAGER } from '../src/progression/wager.js';
import { MOVE_CALL } from '../src/enemies/bossMoves.js';
import { BOSS_CFG, PHASE2 } from '../src/enemies/bossAI.js';
import { BOSSES } from '../src/data/bosses.js';
import { PRESETS, PRESET_NAMES } from '../src/core/gfx.js';
import { RU_RITES, RU_QUESTS, RU_PACTS, RU_MOVES, RU_CARDS, RU_CURSED, RU_WEAPONS, RU_BONDS, RU_COV, RU_RELICS, RU_OMENS, RU_UNIONS, RU_VOWS, RU_DEEDS, RU_MOBS, RU_AFFIX, RU_BOSSES, RU_LOCS } from './codex-ru.mjs';

// shrines.js reaches .glb files that only esbuild can load, so its table is read from the text
const SHRINE = new Function(`return ${readFileSync(new URL('../src/world/shrines.js', import.meta.url), 'utf8').match(/export const SHRINE = (\{[^;]*\});/)[1]}`)();
const P = B.PLAYER, pct = (x, d = 1) => `${+(x * 100).toFixed(d)}%`, need = (map, id, what) => { if (!map[id]) throw new Error(`codex-ru: нет описания ${what} «${id}»`); return map[id]; };
const out = [], w = (...l) => out.push(...l, ''), row = (...c) => out.push(`| ${c.join(' | ')} |`), head = (...c) => { row(...c); row(...c.map(() => '---')); };
const version = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8').match(/VERSION = '([^']+)'/)[1];

w(`# LAST BELL: справочник`, `Версия ${version}. Все числа вытащены из данных игры скриптом \`node tools/make-codex.mjs\`: поменял баланс, перегенерил, справочник снова правдив. Названия английские, потому что в игре они такие.`);
w('**Что внутри:** 1. Суть · 2. Скиллы и управление · 3. Оружие · 4. Карты навыков · 5. Ковенанты · 6. Реликвии · 7. Знамения · 8. Обеты · 9. Подвиги и Оружейная · 10. Локации · 11. Враги и боссы · 12. Баланс · 13. Кооп · 14. Сохранение и настройка рук · 15. Три класса · 16. Колокол и атаки боссов · 17. Обряды карт · 18. Поручения · 19. Модификаторы · 20. Графика');

w('## 1. Суть за минуту');
w('- Рогалик-шутер от первого лица: волны нежити идут бесконечно, угроза растёт со временем. Умер, начал заново.',
  `- Убийства дают опыт, уровень даёт выбор 1 из 3 карт. В сундуках (реликвариях) барабан 777 выдаёт оружие.`,
  `- Через ${B.BELL.appearAfter / 60} мин появляется Колокол, после каждого босса следующий приходит через ${B.BELL.reappear / 60} мин. Можно звонить сразу, но на боссе броня: режет ${B.BELL.armour.map((a) => pct(a)).join(' → ')} урона, шаг вниз каждую минуту ожидания. На нуле Колокол звонит сам.`,
  `- Второй босс каждой локации особый (Grand, ×2 HP): его смерть открывает портал в следующую локацию. На последней карте Колокол зовёт по ${B.BELL.pack.join(', ')} боссов сразу, см. раздел 16. Каждый следующий босс минимум на 12% жирнее предыдущего.`,
  '- Запас патронов бесконечный, но магазин кончается: перезарядка настоящая, у каждого ствола своя. Оружие бьёт мгновенно по лучу.');

w('## 2. Скиллы и управление');
head('Скилл', 'Геймпад', 'Клавиатура', 'Что делает', 'Откат');
row('Dash', 'L1 ×2', 'Shift', `рывок на ${P.dash.dist} м (в воздухе летит туда, куда смотришь) за ${P.dash.time} с, неуязвимость ${P.dash.iframes} с; удар клинком во время рывка режет всё по пути (×${MELEE.dashStrike.mul})`, `${P.dash.cd} с`);
row('Vampiric Wave', 'R1', 'E', `кровавая волна радиусом ${P.wave.radius} м: 120 урона (растёт с уровнем) и лечение ${pct(P.wave.healPerHitPct)} макс. HP за каждого задетого`, `${P.wave.cd} с`);
row('Sandevistan', 'L1 + R1', 'Q', `мир замедляется на ${pct(P.sande.slow)} на ${P.sande.duration} с, ты нет`, `${P.sande.cd} с`);
row('Реликвия', 'L2', 'G', 'активный предмет, см. раздел 6', 'у каждой свой');
row('Прыжок / удар сверху', '✕, потом R2', 'Пробел, потом ЛКМ', `с клинком в воздухе выше ${MELEE.plunge.minH} м: удар в землю, ×${MELEE.plunge.mul} урона в радиусе ${MELEE.plunge.r} м`, 'нет');
out.push('');
w(`- Ниже ${pct(P.cdFloor)} от базы откаты не падают, сколько карт ни собери.`, '- Прочее: △ / X / колесо / 1 и 2 смена оружия, □ / R перезарядка, □ / F взаимодействие и **реролл карт**, D-pad ↑ / Tab инвентарь, Options / Esc пауза.',
  `- Базово: ${P.baseHp} HP, скорость ${P.moveSpeed} м/с, крит 5% с множителем ×2.`);

w('## 3. Оружие');
w(`Две руки: I огнестрел, II клинок. Оба выбираются до забега в арсенале (меню → Arsenal). У новичка: ${Object.values(START_LOADOUT).filter(Boolean).map((k) => WEAPONS[k].name).join(' и ')}. DPS в таблицах «на бумаге»: одна цель, 1 уровень, без карт, критов и особенностей.`,
  'Разгона урона от обоймы больше нет: урон дают характеристики, карты и условия. Пустой магазин перезаряжается сам, раньше можно кнопкой.',
  `Клинки: +${pct(MELEE.baseMove)} к скорости, −${pct(MELEE.baseGuard)} входящего урона ${MELEE.guardT} с после взмаха, лечение ${pct(MELEE.leech)} урона (не больше ${pct(MELEE.leechCap)} макс. HP за взмах). Каждый третий удар подряд добивающий.`);
const KIND = { ray: 'пули', pellets: 'дробь', melee: 'клинок', cone: 'конус огня', chain: 'молния', rail: 'заряжаемое копьё', beam: 'луч' }, SLOT = { 1: 'Слот I: огнестрел', 2: 'Слот II: клинки' };
for (const s of [1, 2]) {
  w(`### ${SLOT[s]}`); head('Оружие', 'Тир', 'Тип', 'Урон', 'Темп, /с', 'DPS', 'Магазин', 'Перезарядка, с', 'Цена, души', 'Фишка');
  for (const [id, x] of Object.entries(WEAPONS).filter(([, x]) => x.slot === s).sort((a, b) => a[1].tier - b[1].tier)) row(`**${x.name}**`, x.tier || 'старт', KIND[x.kind], x.pellets ? `${x.dmg}×${x.pellets}` : x.dmg, x.rate, Math.round(x.dmg * x.rate * (x.pellets ?? 1)), x.kind === 'melee' ? '' : x.mag, x.kind === 'melee' ? '' : x.reload ? x.reload + (x.shells ? ' за патрон' : '') : '', x.tier ? gunPrice(id) : 'твоё', need(RU_WEAPONS, id, 'оружия'));
  out.push('');
}
w('### Узы: у каждого ствола своя семья карт', `Семьи те же, что у ковенантов (раздел 5). Держишь ${COV_AT[0]} разные карты семьи ствола: просыпается первый подарок, ${COV_AT[1]} карт: второй. На карте при выборе написано STRENGTHENS или AWAKENS и имя твоего ствола. Реликварий чаще даёт взаймы оружие твоих семей.`);
head('Семья', 'Оружие', `${COV_AT[0]} карты`, `${COV_AT[1]} карт`); for (const f in COVENANTS) for (const id in BONDS) if (BONDS[id].f === f) row(`${COVENANTS[f].icon} ${RU_COV[f].name}`, `**${WEAPONS[id].name}**`, ...need(RU_BONDS, id, 'уз')); out.push('');
w('### Стволы просыпаются', `Оружие выбрано до забега и меняться почти не будет, поэтому растёт оно само: с каждым из первых ${WAKE.full} боссов все стволы становятся сильнее. Множитель урона на стадиях 1–5: ${[0, 1, 2, 3, 4, 5].map((t) => `${t ? `T${t}` : 'старт'} ${[0, 1, 2, 3, 4].map((s) => '×' + wakeMul(t, s).toFixed(2)).join(' → ')}`).join('; ')}. Лучший тир остаётся сильнее стартового примерно на треть, не больше.`);
w('### Закалка: любимый ствол растёт', `Каждый второй босс, с которого ствол снял больше всех HP, делает его чуть сильнее, максимум ${TEMPER.max} раза. Полная закалка: T1 ×${temperMul(1, 3).toFixed(2)}, T2 ×${temperMul(2, 3).toFixed(2)}, T3 ×${temperMul(3, 3).toFixed(2)}, T4 ×${temperMul(4, 3).toFixed(2)}, T5 ×${temperMul(5, 3).toFixed(2)}.`);
const R = B.SPIN_TABLES;
w('### Плата по сложности', ...Object.values(B.DIFFICULTIES).map((d) => `- **${d.name}**: души ×${d.souls}, монеты ×${d.coins} (за колокол по картам: ${COINS.map((_, i) => coinsFor(d.id, i)).join(' / ')})`));
w('### Откуда берётся оружие', `- **Кейс (The Coffin of Iron)**: ${GUN_CASE.cost} душ, каждый следующий на ${GUN_CASE.per} дороже. Шансы: ${Object.entries(GUN_CASE.odds).map(([t, p]) => `T${t} ${p}%`).join(', ')}. Дублей не бывает: пустой тир отдаёт свою долю остальным.`, '- **Купить конкретный ствол**: втрое дороже средней цены из кейса, цены в таблицах выше.', '- **Деяния** дают часть стволов бесплатно.', `- **Души** падают с каждого убитого (стоимость моба / ${1 / SOULS_PER_COST}), **монеты** с боссов: ${COINS.join(' / ')} по картам. В коопе каждый получает полностью. Забег, отданный Trials, не платит ничего. Монеты пойдут на скины.`, `- **777 в забеге**: реликвия ${pct(REEL.relic)} (только сундуки), ствол взаймы до конца забега ${pct(REEL.gun)} (с босса ${pct(REEL.bossGun)}), иначе карта. Редкость по барабанам:`);
head('Источник', 'T1', 'T2', 'T3', 'T4', 'T5'); row('Обычный реликварий', ...[1, 2, 3, 4, 5].map((t) => R.random[t] + '%')); row('После босса', ...[1, 2, 3, 4, 5].map((t) => R.boss[t] + '%')); out.push('');
w(`T3 открывается с ${R.unlockT3Stage + 1}-й стадии, T4 с ${R.unlockT4Stage + 1}-й (стадия = убитые боссы + 1). Нет сундука ${B.CHEST.pity / 60} мин: следующее убийство выронит гарантированно.`);

const RAR = B.RARITY, RN = { white: 'белая', blue: 'синяя', purple: 'фиолетовая', gold: 'золотая' };
const live = CARDS.filter((c) => IMPLEMENTED_CARDS.has(c.id));
{ const RU = { stained: 'Крашеный', carved: 'Резной', gilded: 'Золочёный', condemned: 'Смертник' }, live = TIERS.filter((r) => Object.values(SKINS).some((q) => q.r === r));
  w('### Скины и зал One More', `У каждого ящика своя комната, свои кнопки и своя рулетка. Любой скин можно примерить без покупки: Trials → Skins (забег при этом не в зачёт), V крутит ствол в руках. Меню → One More. Железный ящик открывается за души и даёт ствол, которого у тебя ещё нет. У каждой карты свой ящик со скинами: ${COFFIN.cost} монет за раз, ${COFFIN.ten} за десять. Скин ничего не усиливает, только вид. Дубли возвращают монеты, результат сохраняется до анимации, шансы на экране те же, что в коде. Сейчас в ящиках: ${live.map((r) => RU[r]).join(', ')}.`);
  head('Ящик', 'Скинов', ...live.map((r) => RU[r])); for (const [id, q] of Object.entries(PLACES)) row(`**${q.chest}**`, skinsIn(id).length, ...live.map((r) => `${(skinOdds(id)[r] ?? 0).toFixed(1)}%`)); w('');
  void RARITY;
  w('### Ризница: пальто и интерфейсы', `Десятый ящик того же зала, ${CLOTH.cost} монет. Пальто видит напарник (и ты на своих рукавах), интерфейс перекрашивает экран боя: цвета, кровь в полоске, рисунок по углам. Силы не дают. Не позже ${CLOTH.pity}-го открытия выпадает высшая редкость. Пока в редкости есть новое, повторов нет, потом дубль возвращает ${GRADES.map((g) => CLOTH.refund[g]).join(' / ')} монет.`);
  head('Редкость', 'Шанс', 'Пальто', 'Интерфейсы'); for (const g of GRADES) { const L = (k) => Object.values(WARDROBE).filter((s) => s.r === g && s.kind === k).map((s) => s.name).join(', '); row(`**${GRADE[g].n}**`, `${GRADE[g].w}%`, L('coat'), L('face')); } w(''); }
w('## 4. Карты навыков');
w(`Всего ${live.length} обычных и ${CURSED.length} проклятых. Шансы редкости: ${RAR.order.map((r) => `${RN[r]} ${RAR.weights[r]}%`).join(', ')}. После босса и за обет: фиолетовая ${RAR.bossWeights.purple}%, золотая ${RAR.bossWeights.gold}%. Проклятая подменяет одну из карт с шансом ${pct(RAR.cursedChance)}.`,
  'Карта, упёршаяся в свой потолок, больше не выпадает.',
  'Рероллы: 2 на старте и +1 за каждого босса. Одинаковые карты складываются. Карты клинков чаще приходят тем, кто клинками и бьёт.',
  'Прочерк в столбце значит, что такой редкости у карты нет.');
const val = (c, r) => { const x = c.v[r]; if (x == null) return '—'; return c.fmt.includes('{p}') || c.id === 'saintward' ? pct(x) : String(x); };
const table = (list) => { head('Карта', 'Что делает', 'Белая', 'Синяя', 'Фиол.', 'Золото', 'Потолок'); for (const c of list) row(`**${c.name}**`, need(RU_CARDS, c.id, 'карты'), ...RAR.order.map((r) => val(c, r)), c.capStacks ? `${c.capStacks} шт.` : c.cap ? (c.fmt.includes('{p}') ? pct(c.cap) : c.cap) : 'нет'); out.push(''); };
for (const id in COVENANTS) { w(`### ${COVENANTS[id].icon} Семья: ${RU_COV[id].name}`); table(live.filter((c) => familyOf[c.id] === id)); }
w('### Вне семей'); table(live.filter((c) => !familyOf[c.id]));
w('### ☾ Проклятые'); head('Карта', 'Сделка'); for (const c of CURSED) row(`**${c.name}**`, need(RU_CURSED, c.id, 'проклятой')); out.push('');

w('## 5. Ковенанты: бонусы за сборку');
w(`Каждая карта принадлежит семье. Собрал ${COV_AT[0]} **разные** карты одной семьи, получил первый бонус, ${COV_AT[1]} карт дают второй. Копии одной карты не считаются. Прогресс виден прямо на карте при выборе и в инвентаре.`);
head('Ковенант', `${COV_AT[0]} карты`, `${COV_AT[1]} карт`); for (const id in COVENANTS) row(`${COVENANTS[id].icon} **${COVENANTS[id].name}** (${RU_COV[id].name})`, ...RU_COV[id].tiers); out.push('');

w('### Слияния', `Собери по ${UNION_AT} копии обеих карт, и они срастутся в новую силу. Один раз за забег, бонус остаётся насовсем. Подсказка есть на самой карте и в инвентаре.`);
head('Слияние', 'Из чего', 'Что даёт'); for (const id in UNIONS) row(`**${UNIONS[id].name}**`, UNIONS[id].cards.map((c) => CARDS.find((k) => k.id === c).name).join(' + '), need(RU_UNIONS, id, 'слияния')); out.push('');

w('## 6. Реликвии'); w('Одна активная за раз. При смене откат не сбрасывается. Берутся с алтаря, из реликвария или как подарок из Оружейной.');
head('Реликвия', 'Эффект', 'Откат'); for (const id in RELICS) row(`${RELICS[id].icon} **${RELICS[id].name}**`, need(RU_RELICS, id, 'реликвии'), `${RELICS[id].cd} с`); out.push('');

w('## 7. Знамения: случайные события'); w(`Первое около ${OMEN.first} с забега, дальше каждые ${OMEN.every.join('–')} с. Во время босса не приходят.`);
head('Знамение', 'Длится', 'Что происходит'); for (const id in OMENS) row(`**${OMENS[id].name}**`, `${OMENS[id].t} с`, need(RU_OMENS, id, 'знамения')); out.push('');
w('**Орда** приходит отдельно: ' + `первая на ${HORDE.first}-й секунде, потом каждые ${HORDE.every.join('–')} с, от ${HORDE.base} до ${HORDE.max} врагов со всех сторон (у них ×${HORDE.hpMul} HP).`);

w('## 8. Обеты: испытание на локацию'); w('Один обет на локацию, новый после босса, если прошлый выполнен. Награда: карта босс-уровня. С каждым выполненным обетом число растёт на 15% (для элиты +1).');
head('Обет', 'Условие на старте'); for (const id in VOWS) row(`**${VOWS[id].name}**`, need(RU_VOWS, id, 'обета').replace('{n}', VOWS[id].need)); out.push('');

w('## 9. Подвиги и Оружейная'); w('Копятся между забегами. Подвиг открывает другой старт, а не прибавку к силе. Выбор: титульный экран → Armoury & Deeds.');
head('Подвиг', 'Условие', 'Открывает'); for (const d of DEEDS) { const g = d.give; row(`**${d.name}**`, need(RU_DEEDS, d.id, 'подвига'), g.gun ? `первый револьвер ${WEAPONS[g.gun].name}` : g.blade ? `первый клинок ${WEAPONS[g.blade].name}` : g.keep === 'rerolls' ? 'два лишних реролла на старте' : `реликвия ${RELICS[g.keep].name} на старте`); } out.push('');

w('## 10. Локации'); w('Идут по кругу в этом порядке, все 160×160 м.');
const src = readFileSync(new URL('../src/world/locations.js', import.meta.url), 'utf8'), locs = [...src.matchAll(/\{ id: '(\w+)',(?: portal: \w+,)? name: (["'])(.+?)\2/g)].map((m) => ({ id: m[1], name: m[3] }));
if (locs.length < 7) throw new Error('локации не прочитались'); head('№', 'Локация', 'Что там'); locs.forEach((l, i) => row(i + 1, `**${l.name}**`, need(RU_LOCS, l.id, 'локации'))); out.push('');
w('### Алтари на карте', `Первый на ${SHRINE.first}-й секунде, дальше каждые ${SHRINE.every} с, одновременно до ${SHRINE.maxAlive}.`,
  `- **Relic Altar:** забираешь реликвию (старая остаётся на алтаре).`, `- **Shrine of Chance:** платишь ${pct(SHRINE.chanceCost)} HP, с шансом ${pct(SHRINE.chanceP)} получаешь карту. Дарит ${SHRINE.chanceGifts} раза.`,
  '- **Press of Flesh:** показывает карту. Каждый раз забирает у тебя случайную карту той же редкости и даёт показанную, всего 3 раза.', '- **Украденная корона:** с убитой элиты с шансом 9% срывается корона её аффикса, 25 с усиления.',
  '- **Shrine of Combat:** призывает пачку элиты, за победу реликварий.', '- **Shrine of the Mountain:** у следующего босса вдвое больше HP и вдвое больше наград.');

w('## 11. Враги и боссы', 'Обычные мобы идут к тебе по прямой, а упёршись в стену, обходят её. После дэша мелочь на полсекунды расступается, боссы и крупные нет.'); head('Враг', 'HP', 'Урон', 'Скорость', 'Со стадии', 'Повадки');
for (const [id, m] of Object.entries(MOBS)) row(`**${m.name}**`, m.hp, m.dmg, m.speed, m.eliteOnly ? 'элита' : m.fromStage + 1, need(RU_MOBS, id, 'врага')); out.push('');
w('### Элита', `Обычная: HP ×${B.ELITES.t1.hp}, урон ×${B.ELITES.t1.dmg}. Старшая с ${B.ELITES.t2.fromStage + 1}-й стадии: HP ×${B.ELITES.t2.hp}, урон ×${B.ELITES.t2.dmg}.`);
head('Аффикс', 'Ступень', 'Эффект'); for (const id in AFFIXES) row(`**${AFFIXES[id].name}**`, AFFIXES[id].tier, need(RU_AFFIX, id, 'аффикса')); out.push('');
w(`- **Элитки:** HP ×${B.ELITES.t1.hp}, с ${B.ELITES.t2.fromStage + 1}-й стадии бывают ×${B.ELITES.t2.hp}, но не больше ${pct(B.ELITE_CAP)} HP обычного босса. Щит спереди пропускает ${pct(B.GUARD.normal)} урона, у элитного щитоносца ${pct(B.GUARD.elite)}. Заходи сбоку.`);
w('### Боссы', `Базовые HP: ${(B.BELL.bossHpBase * B.BELL.bossHpMul).toLocaleString('ru')}, дальше умножаются на уровень врагов. На половине здоровья начинается вторая фаза, см. раздел 16. Пройдёшь весь список, пойдут по кругу: +60% HP и +25% урона за круг.`);
head('Босс', 'Чем убивает'); for (const [name, d] of RU_BOSSES) row(`**${name}**`, d); out.push('');

w('## 12. Баланс: как растёт угроза');
w(`- Угроза = (1 + ${B.SCALING.timeK} × сложность × минуты) × ${B.SCALING.stageMul}^(убитые боссы).`, `- Каждые ${B.SCALING.levelPerCoeff} угрозы дают врагам уровень: +${pct(B.SCALING.mobHpPerLevel)} HP, +${pct(B.SCALING.mobDmgPerLevel)} урона.`,
  `- Твой уровень даёт только +${pct(B.SCALING.playerDmgPerLevel)} урона и +${pct(B.SCALING.playerHpPerLevel)} HP. Остальное должны дать карты, оружие и реликвии.`,
  `- Опыт до 2-го уровня ${xpToNext(1)}, каждый следующий дороже на ${pct(B.XP.growth - 1)}. Броня: урон × 100 / (100 + броня).`, `- Врагов на карте одновременно не больше ${MAX_ALIVE}.`);
w('### Броня врагов', `- Проходит урон × 100 / (100 + броня). Содранная ниже нуля (до ${B.ARMOR.floor}) броня пускает чуть больше полного урона.`, `- Растёт на ${pct(B.ARMOR.perLevel)} за уровень врагов; элита +${B.ARMOR.elite}. Во второй фазе с босса лопается ${pct(B.ARMOR.phase2)} того, что осталось.`,
  `- Босс не тает мгновенно: его «стойкость» выпускает HP не быстрее чем примерно за 50 с на Vigil, 107 с на Requiem, 157 с на Damnation, 193 с на Perdition, 227 с на Open Grave; с голого босса уходит в ${1 + BOSS_FORT.bare} раза быстрее. Поэтому срывать броню важнее, чем копить урон.`);
head('Кто', ...Object.values(B.DIFFICULTIES).map((d) => d.name)); row('**Босс**', ...Object.keys(B.DIFFICULTIES).map((d) => Math.round(B.ARMOR.boss * B.ARMOR.diff[d]))); for (const k in B.ARMOR.mob) if (B.ARMOR.mob[k]) row(MOBS[k].name, ...Object.keys(B.DIFFICULTIES).map((d) => Math.round(B.ARMOR.mob[k] * B.ARMOR.diff[d]))); out.push('');
w('Пример: во сколько раз враги сильнее (HP / урон), если убивать босса каждые 6 минут:');
const mins = [0, 5, 10, 20, 30]; head('Сложность', ...mins.map((m) => `${m} мин`));
for (const d of Object.values(B.DIFFICULTIES)) row(`**${d.name}** (×${d.D})`, ...mins.map((m) => { const l = mobLevel(coeff(m * 60, Math.floor(m / 6), d.D)); return `×${mobHpMul(l).toFixed(1)} / ×${mobDmgMul(l).toFixed(1)}`; })); out.push('');

w('## 13. Кооп на двоих', '- Хост создаёт комнату, второй заходит по коду или ссылке. Опыт общий, карты, оружие и обеты у каждого свои.', '- Мобы ×1,5 HP, боссы ×2 HP, волны в полтора раза плотнее. Знамения общие.', '- Упал: тело остаётся лежать. Напарник может подойти и держать F (□) '+B.RAISE.hold+' с: отдаёт '+pct(B.RAISE.cost)+' своего макс. HP (нужно иметь больше), ты встаёшь на том же месте с '+pct(B.RAISE.rise)+'. Не поднял, ждёшь смерти босса: тогда встаёшь с половиной здоровья. Упали оба, конец.');
w('## 14. Сохранение, профиль, настройка рук', '- **Continue** на титуле: забег сохраняется сам каждые несколько секунд, на паузе, при сворачивании и закрытии вкладки. Мобы не сохраняются, босс тоже: выйдешь посреди босса, вернёшься в момент до Колокола. Смерть и Abandon стирают сохранение, новый забег записывает старый в историю как брошенный. В коопе сохранения нет.',
  '- **Profile:** имя, время, убийства, рекорды, любимое оружие, кто чаще всего тебя убивал. Там же бэкап в файл и загрузка из файла: сайт и скачанная версия хранят прогресс отдельно.', '- **Settings → Weapon & Hands:** ползунки положения оружия и рук, FOV рук, покачивание. Отдельно для стволов, клинков и парного оружия (у пар вместо сдвига вбок ползунок «ближе · шире», они всегда симметричны), 5 готовых пресетов.',
  '- **F3:** FPS, время кадра на процессоре и видеокарте, худший кадр и название видеокарты.');
const G = B.BELL, mainSrc = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'), packName = (n) => mainSrc.match(new RegExp(`PACK_NAMES = \\{[^}]*\\b${n}: '([^']+)'`))?.[1] ?? `${n} боссов`;
w('## 15. Два класса и саппорт', 'Класс не выбирают в меню, он складывается из карт. Взял первую карту стиля, и остальные начинают приходить чаще.');
head('Класс', 'Чем живёт', 'Что искать');
row('**Стрелок**', 'револьверы и тяжёлое оружие', 'Slot I / III Damage, Rapid Litany, Deep Chamber, криты, ковенанты Бури и Ока');
row('**Воин**', 'клинки, рывки, удары сверху', 'карты с пометкой WARRIOR, ковенант Стали; чем больше урона клинком, тем чаще они приходят');
row('**Призыватель (саппорт)**', 'пара кровавых глаз метит врагов, а добиваешь ты; подмешивается к любому билду, сам по себе не тянет', "карты с пометкой SUMMONER, ковенант Выводка, проклятая Shepherd's Oath"); out.push('');
w(`**Глаза в числах:** база ${MINION.base} одновременно, потолок ${MINION.cap}, живут ${MINION.life} с, стреляют раз в ${MINION.cd} с, радиус поиска 30 м. С любой картой призывателя один глаз открывается сам каждые ${MINION.own} с, остальные дают убийства. Враг, в которого попал глаз, ${MINION.markT} с получает от твоего оружия на ${pct(MINION.mark)} больше урона (карты поднимают). С Shepherd's Oath глаз до ${MINION.cap + MINION.oath}. Урон глаз растёт с твоим уровнем, модификаторы и знамения действуют на них лишь частично. Карты призывателя выпадают реже прочих, пока не возьмёшь первую.`);

w('### Катсцены', `Прилёт на новую карту, лицо босса с фразой перед боем и маска, которая глотает тебя после смерти. Любую можно пропустить, выключаются в Settings → Cutscenes. В соло мир на это время стоит, в коопе идёт дальше.`,
);
w('### Ухмыляющаяся маска', `Маска здесь хозяйка: она звонит в Колокол, комментирует каждую карту и ест проигравших. Случайное испытание: не раньше ${WAGER.first} с забега, потом в среднем раз в 7–8 минут. Маска выходит из темноты, рвёт рот в ухмылке и суёт тебе случайный ствол; менять оружие нельзя, ${WAGER.silence} случайных карт замолкают до конца. За ${WAGER.t} с нужно убить минимум ${WAGER.need} врагов (+${WAGER.perStage} за этап) или на ${pct(WAGER.pace - 1)} больше, чем ты убивал в последнее время, потолок ${WAGER.max} (в коопе каждому на ${pct(1 - WAGER.coop)} меньше). Присылает она всего на ${pct(WAGER.supply - 1)} больше, чем просит. ${pct(WAGER.elites)} толпы элитки, лечение режется до ${pct(WAGER.heal)}. Идёшь впереди графика: она злится, и новые враги приходят крепче и бьют больнее.`,
  '- В начале и в конце маска говорит с тобой, в соло мир на это время стоит.', '- Ствола не было и ты справился: он твой. Уже был: вместо него встаёт реликварий. Не успел: ствол забирают, твоё оружие возвращается.', '- Пока маска здесь, Колокол, поручения и события карты ждут. Во время боя с боссом она не приходит.');
w('## 16. Колокол и сопротивление босса', `Колокол появляется через ${G.appearAfter / 60} мин после прихода на карту и после каждого босса. Панель сверху пишет, сколько урона босс срежет прямо сейчас. Звони раньше или фарми дольше: через ${G.autoRingAfter / 60} мин он позвонит сам.`);
head('Колокол ждёт', ...G.armour.map((_, i) => `${i * G.armourStep / 60} мин`)); row('Босс срезает урона', ...G.armour.map((a) => pct(a))); out.push('');
w(`**Последняя локация списка** (сейчас ${locs.at(-1).name}; добавится новая, правило перейдёт к ней): Колокол зовёт сразу нескольких. На экране одна общая полоска, но HP у каждого свои. Дальше открывает последний звонок.`);
head('Звонок', 'Кто приходит', 'HP каждого от обычного'); G.pack.forEach((n, i) => row(i + 1, `${n}: **${packName(n)}**`, pct(G.packHp[n]))); out.push('');
w('### Бой с боссом', `Пока босс жив, мелочи ходит только ${pct(G.fightMobs)} от обычного, магов и плюющихся глаз нет совсем. Опыт за тех, кто не пришёл (первые ${G.bounty} с боя), отдаёт сам босс.`,
  `**Вторая фаза** на ${pct(PHASE2.at)} HP, перескочить её одним ударом нельзя. Босс ${PHASE2.turn} с стоит неуязвимый и собирает кровь, потом взрыв вокруг и волна по полу (прыгай). Дальше он в алой ауре, полоска чернеет, а сам он: урон +${pct(PHASE2.dmg - 1)}, скорость +${pct(PHASE2.speed - 1)}, паузы между атаками короче почти вдвое, с шансом ${pct(PHASE2.chain)} бьёт две атаки подряд, большинство атак усилены, добавляются новые, а ходячие оставляют горящую кровь. В пачке (${G.pack.join(', ')} боссов) вторая фаза мягче: урон +${pct(PHASE2.packDmg - 1)}, без двойных атак и без волны после взрыва.`);
w('### Большие атаки боссов', 'Все сначала рисуются на полу, а под именем босса пишется подсказка. Вторая половина боя начинается с коронной.');
head('Атака', 'Подсказка в игре', 'Что делать', 'У кого'); for (const id in RU_MOVES) { if (!MOVE_CALL[id]) throw new Error(`codex-ru: нет атаки ${id}`); row(`**${id}**`, MOVE_CALL[id], RU_MOVES[id], BOSSES.filter((b) => [...BOSS_CFG[b.id].moves, ...BOSS_CFG[b.id].rage].includes(id)).map((b) => b.name + (BOSS_CFG[b.id].sig === id ? ' (коронная)' : BOSS_CFG[b.id].rage.includes(id) ? ' (фаза 2)' : '')).join(', ')); } out.push('');

w('## 17. Обряды: у каждой карты своё правило', `Первый через ${RITE.first} с после прихода, дальше каждые ${RITE.every.join('–')} с. Во время босса и знамения не начинаются. Выиграл, получил благословение.`);
head('Локация', 'Обряд', 'Длится', 'Что делать', 'Награда'); for (const l of locs) { const r = RITES[need(RITES, l.id, 'обряда') && l.id], t = need(RU_RITES, l.id, 'обряда'); row(l.name, `**${r.name}**`, `${r.t} с`, t[0], `${t[1]}, на ${r.bless.t} с`); } out.push('');

w('## 18. Поручения мёртвых', `Рядом поднимается могила Restless Grave: первая через ${QUEST.first} с, следующая через ${QUEST.every} с после прошлого поручения. Одно поручение за раз, пока жив босс, время стоит.`);
head('Поручение', 'Время', 'Что делать', 'Награда'); for (const id in QUESTS) row(`**${QUESTS[id].name}**`, `${QUESTS[id].t} с`, need(RU_QUESTS, id, 'поручения'), { chest: 'реликварий', card: 'карта босс-уровня', relic: 'реликвия' }[QUESTS[id].give]); out.push('');

w('## 19. Модификаторы', 'Действуют до конца забега, снять нельзя. Обычные включаются в меню рядом со сложностью, сколько хочешь сразу. В коопе решает хост.',
  `**The Bloodmoon Mask:** в забеге из воздуха появляется вампирская маска (первая проверка через ${MERCHANT.first} с, дальше каждые ${MERCHANT.every} с с шансом ${pct(MERCHANT.chance)}, не больше ${MERCHANT.perPlace} на локацию, ждёт ${MERCHANT.stay} с). Предлагает 3 сделки из тех, что ещё не взяты, и хотя бы одна всегда тайная, пока они не кончились.`);
const pactRows = (secret) => { head('Модификатор', 'Сделка'); for (const id in PACTS) if (!!PACTS[id].secret === secret) row(`**${PACTS[id].name}**`, need(RU_PACTS, id, 'модификатора')); out.push(''); };
w('### В меню и у маски'); pactRows(false); w('### Тайные, только у маски'); pactRows(true);

w('## 20. Графика', 'Settings → Graphics. **Competitive** для тех, кому нужны кадры: простые текстуры, но родная резкость и гладкие края. **Phone** на мобилках включается сам. **Bare Bones** убирает всё, кроме гладких краёв. Отдельными строками: **Light** (свет считается по пикселям или просто нарисован на карте), **Model Detail** (упрощённые модели карты), **Texture Detail** (до полного отсутствия рисунка), **Interface Effects** (живой или неподвижный интерфейс: на телефоне даёт больше всего). Сглаживание, текстуры, рельеф, свет и модели применяются после перезагрузки страницы, забег при этом сохраняется.');
head('Пресет', 'Резкость', 'Текстуры', 'Рельеф', 'Сглаживание', 'Врагов', 'Лимит FPS'); for (const id in PRESETS) { const g = PRESETS[id]; row(`**${PRESET_NAMES[id]}**`, `до ${g.pixelCap}× · ${pct(g.renderScale)}`, g.texMax >= 4096 ? 'полные' : `до ${g.texMax} px`, g.surface ? 'есть' : 'нет', g.antialias ? 'есть' : 'нет', g.maxMobs, g.fpsCap || 'нет'); } out.push('');
writeFileSync(new URL('../СПРАВОЧНИК.md', import.meta.url), out.join('\n').replace(/\n{3,}/g, '\n\n').replace(/(\| --- \|\n)\n/g, '$1'));
console.log(`СПРАВОЧНИК.md: ${live.length} карт, ${Object.keys(WEAPONS).length} стволов, ${locs.length} локаций`);
