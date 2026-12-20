# LAST BELL — HANDOFF для нового чата (v0.10.0 → план v0.11, 2026-12-19)

> Читай этот файл ПЕРВЫМ. Потом при необходимости: DESIGN.md (дизайн-док, числа), PLAN.md (этапы), TODO.md (старые заметки), tests/CHECKLIST.md.
> Источник правды для чисел — `src/data/*.js`. DESIGN.md местами старее кода.

## 0. Кто, что, как общаться
- Пользователь русскоязычный. Стиль: на «ты», без воды, с юмором/сарказмом, любит логику. Матерится — норм.
- Игра для него и его девушки. «Пиздить» механики из Risk of Rain 2 можно и нужно.
- Он просит: **не спрашивать подтверждений — делать, тестировать «от лица игрока», пушить и кидать ссылку.**
- Токены у него кончаются быстро → экономить: минимум скринов (только ключевые кадры), необязательные тесты не гонять
  (достаточно `npm run build` + `npm test`; smoke/softlock/coop — только когда трогал соответствующее).
- Агенты (сабагенты) разрешены — «ты некромант, призывай». Но они жрут токены; давать им чёткие ТЗ и «build+test only, 2-3 скрина».
- Ответы пользователю — на русском. Всё в игре — на английском.

## 1. Жёсткие правила (не нарушать)
- Гравировки **VICTORIA** (автомат) и **SAYONARA** (парные револьверы) — НИКОГДА не убирать. Сейчас это объёмные золотые 3D-буквы в Blender-моделях.
- Никакой вибрации геймпада и никакого звука/аудио.
- Кулдауны не ниже 30% от базы (`PLAYER.cdFloor = 0.30`).
- Бесконечные патроны, без перезарядки. Всё оружие — хитскан (ray/cone/pellets/chain), никакой баллистики.
- Стиль: дарк-фэнтези/готика, оружие — «нуар» (чёрный лак, хром, золото, багровый), **без грязи и ржавчины**.
- Не класть приватные данные пользователя (email) во внешние запросы.
- Не делать рекреацию чужой игры 1:1 (механики RoR2 брать можно, названия/арт — свои).

## 2. Репо, сборка, деплой
- Репо: `MarinovDmitriy/gamev1` (GitHub), рабочая ветка **`claude/sayo-dev`**. Pages: **https://marinovdmitriy.github.io/GameV1/** (раздаётся `docs/index.html` из ветки).
- Локально: `/home/user/gamev1`. Если в новом чате репо нет — `add_repo` MarinovDmitriy/gamev1, clone, checkout `claude/sayo-dev`.
- Стек: Three.js r187 (npm), esbuild → **один файл** `docs/index.html` (~5.5 MB; build.mjs инлайнит .glb base64 и png/jpg/webp как dataurl).
- Скрипты: `npm run build` | `npm test` (node --test, 73 теста) | `npm run smoke` | `npm run softlock` (18 сценариев) | `npm run coop` (порт 9123; если EADDRINUSE — убить старый `tests/coop.mjs`) | `npm run check` = всё.
- Playwright глобальный: `NODE_PATH=$(npm root -g)`; Chromium args для SwiftShader: `['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']`. Софт-рендер медленный (~300 мс/кадр) → маленькие вьюпорты (400x225/640x300).
- Версия: `const VERSION = '...'` в `src/main.js` (сейчас `'0.12.0 — horde'`), показывается на титуле. После пуша просить Ctrl+F5.
- Коммиты: `git -c user.name="SaYo Dev" -c user.email="noreply@anthropic.com" commit` + трейлеры Co-Authored-By/Claude-Session из системного напоминания. Пуш: `git push origin claude/sayo-dev`.
- **Урок по git:** НЕ делать `git stash`, пока работают агенты. Чтобы залить закоммиченное при грязном дереве: `git worktree add --detach <scratch>/wt HEAD`, симлинк node_modules, build, commit, `git push origin HEAD:claude/sayo-dev`, потом в основном дереве `git reset -q <commit>` (mixed).
- Blender 5.3 как Python-модуль в venv (scratchpad `bvenv`, в новом контейнере его НЕТ — переустановить: `pip install bpy` в venv на Python 3.13). Пайплайн: `BLENDER_PY=<venv python> node tools/blender/build.mjs` → `src/assets/weapons/*.glb` + webp (gltfpack через npx, sharp). Сгенерённые файлы коммитятся.
- Сеть окружения «GameV1» разрешает polyhaven/ambientcg/quaternius/poly.pizza (CC0 текстуры/ассеты).

## 3. Карта кода (src/)
- `main.js` — склейка всего: FSM, run, локации, портал, колокол, комбо-счётчик, combatCtx/combatFx, кооп-хуки, `window.__SAYO` (тест-хуки: startRun, setGod, spawnMob, input, director, arena, portal, enterPortal, run, player, combat).
- `core/` — loop (fixed 60 Hz; `dt` реальное, `wdt` мировое — Сандевистан/хитстоп), fsm, pool, rng, events.
- `input/input.js` + `stick.js` — геймпад (основной) + KB/M; режим `st.mode` 'pad'/'kbm' переключается в настройках.
- `player/` — controller.js (движение, прыжок, дэш), camera.js, skills.js.
- `combat/` — combat.js (стрельба/клинки/урон/IMPLEMENTED_CARDS), viewmodels.js (процедурные модели пушек), viewmodelLayer.js (слой вьюмодели, анимации), vmGlb.js (Blender GLB Victoria/SAYONARA, материалы), `melee/` (anim.js — кейфрейм-анимации клинков, models.js+geo.js — модели 7 клинков, worldFx.js — эффекты попаданий + хитстоп, healFx.js — вампиризм-искры), fx.js, aimAssist.js, skills.js.
- `data/` — balance.js, cards.js, weapons.js, enemies.js, bosses.js (ЧИСЛА ТУТ).
- `enemies/` — director.js (спавн, орда), mobs.js (AI), meshes.js+mobRender.js (GPU-скиннинг, инстансинг), affixes.js, elites.js, hazards.js, boss*.js (10 боссов).
- `progression/` — run.js (статы, hurt/heal), cards.js (оффер карт), xp.js, orbs.js, relics.js, reliquary.js (сундук 777), difficulty.js, history.js.
- `world/` — locations.js + `loc/*` (4 локации), arena.js, collision.js, lighting.js, pbr.js, bell.js (Колокол), portal.js, shrines.js, reliquary3d.js.
- `ui/` — hud.js (Cyberpunk-стиль слева сверху, док слотов+скиллов), cardsUi.js, menus.js, inventoryUi.js, spinUi.js, crosshair.js.
- `net/` — кооп PeerJS (host-authoritative): net.js, coop.js, snapshot.js, avatar.js.
- tests/unit/*.test.js, tests/{smoke,softlock,coop,play}.mjs; tools/shot-*.mjs — скриншот-скрипты, tools/sim.py — симуляция экономики.

## 4. Управление
| Действие | DualSense | KB+M |
|---|---|---|
| Движение / обзор | LS / RS | WASD / мышь |
| Прыжок | ✕ (Cross) | Space |
| Дэш | L1 двойной тап (окно 260 мс) | Shift |
| Огонь | R2 | ЛКМ |
| Wave (волна, хил) | R1 | E |
| Sandevistan | L1+R1 | Q |
| Реликвия | L2 | G |
| Смена слота | △ | R / колесо |
| Взаимодействие (сундук, портал, святилище) | □ | F |
| Инвентарь | D-pad ↑ (тачпад запасной — Chrome на Windows его не отдаёт) | Tab / I |
| Пауза / назад | Options / ○ | Esc |
- Deadzone радиальная 0.13, кривая обзора 2.0, aim assist мягкий (pull в конусе, без замедления).
- Меню: D-pad/LS, подтверждение ✕ с защитой от удержания 250 мс. Стрелки значений в меню кликабельны мышью.

## 5. Ключевые механики и числа
### Игрок (`PLAYER`)
- HP 100, скорость 7.5, прыжок 7.2, гравитация 22.
- Дэш: 12 м за 0.2 с, **КД 3 с**, i-frames 0.22, FOV-кик. Направление: по стику движения (горизонтально); без ввода — по камере с учётом pitch (дэш в небо). На земле вниз не уходит. Заряды дэша — карта Phantom.
- Wave: радиус 15, хил 2% за попадание, КД 12. Sandevistan: мир ×0.4 на 8 с, КД 40.
### Скейлинг (RoR2-стиль, `SCALING`, DIFFICULTIES Vigil D1 / Requiem D2 / Damnation D3)
- Коэффициент сложности растёт со временем (timeK 0.0506 × D) и стадиями (×1.15). Уровень монстров = 0.33 на коэф. Моб +30% HP / +20% урон за уровень; игрок +3% урон / +4% HP за уровень.
- Метки: Dusk → Nightfall → … → THE BELL TOLLS → IT SEES YOU → NO ABSOLUTION.
- XP до уровня: `150 × 1.12^(lvl-1)`. Симуляция 10000+ киллов в tools/sim.py.
### Директор
- Кредиты: creditK 10 + 0.4 за коэф; спавн 18–45 м, предпочтительно в конусе 70° перед игроком; MAX_ALIVE 260.
- Элиты: T1 HP×4 урон×2 стоимость×6 шанс 30%; T2 HP×18 урон×6 с 5-й стадии. Аффиксы: Ashen, Stormbound, Rimebound, Blighted, Hallowed.
- Орда: первая на 140 с, потом каждые 150–210 с, 22 + 3/коэф (макс 64) мобов с HP×0.6.
- Маги (acolyte): макс 8 живых (лишние → гули), одновременно стреляют ≤3, прицел фиксируется за 0.55 с до луча, вес спавна 21. **Пользователь: магам резать только спавнрейт**, не урон.
### Мобы (`MOBS`: hp/dmg/вес/стоимость)
ghoul 60/8/37/8 · imp 16/4/8/12 (стаи) · acolyte 45/10/21/12 (луч) · bloater 110/22/6/14 (взрыв, бьёт и своих) · juggernaut 400/20/12/40 · wraith 70/14/6/18 (летает, пикирует) · shieldbearer 300/16/6/30 (спереди проходит 10% урона) · warden 1500/30/5/200 · priest 110/16/4/26 (колбы, замедляющие лужи) · champion 150/16/только элита.
- Спавн-вариации: масштаб 0.85–1.2, цвет акцентов, 1–2 обвеса. Смерть: фриз + вспышка/дымка.
### Колокол и боссы (`BELL`)
- Колокол появляется через 300 с (потом каждые 270), удержание 60 с (автозвон через 300 с), кредиты ×2 во время удержания. HP босса = 2100 × 6^(…) (см. bossHpBase/bossHpMul).
- 10 боссов: The Hollow Bishop, Carrion Matriarch, The Iron Penitent, The Bellwarden, Mother of Moths, The Choir, Ossuary Wyrm, Lady Verdigris, The Unlit King (тьма), Herald of the Last Bell. Порядок цикличен, bell.bossIndex сохраняется между локациями.
- Смерть босса: серия взрывов, столб искр, золотая волна, звон.
### Локации и портал
- 4 локации (`src/world/loc`): Monastery, Drowned Ossuary, Burning Cathedral, Snowbound Cloister. half = 80 м. `buildLocation(scene,id,seed)` → {name, world, colliders, torchSpots, candleSpots, spawnPoint, bellSpots, lightingPalette, dispose}.
- 2-й босс на локации (`PORTAL.grandAt 2`) = GRAND (HP ×2, аффикс T2) → через 1.6 с открывается портал-вихрь; □/F — переход (fade, сброс мобов/орбов/сундуков, цикл по 4 картам). В коопе хост шлёт 'loc'.
### Лут
- Сундук (Reliquary 777): случайный ~раз в 5–6 мин (`CHEST.X 5200, cPer 0.4`), элита 1%, pity 480 с без сундука → следующий килл гарантированно дропает.
- Рулетка тиров оружия: обычный сундук T1 55 / T2 30 / T3 12 / T4 3; боссовый 20/40/30/10. T3 с 1-й стадии, T4 с 3-й.
- Реликвии (L2/G), святилища (shrines.js).
### Карты (level-up, `src/data/cards.js`)
- Редкости: White 62 / Blue 27 / Purple 9 / Gold 2; босс-награда Purple 80 / Gold 20; шанс Cursed-карты в оффере 4%. Карты стакаются.
- Слотовый урон slot1/2/3: +5/10/15/30% по редкости (запрос пользователя).
- Полный список id: slot1 slot2 slot3 hourglass(cdr) phantom(dashCharges) vitality(flatHp) ironvigil(hpPct) litany(fireRate) chamber(magPct) eye(crit) guillotine(critDmg) sin(dmg%) pact(leech) boneplate(armor) tide(regen) wraith(move) hymn(waveRadius) gravepull(magnet) ashes(xp) harvest(healOnKill) frozen(sandeTime) rites(lowHpDmg) echo(waveEcho) headsman closeq sanctified(boss) rosary(bleed) spark(chain) lantern(killBlast) charm(bomb) spear boneward saintward(block) feather(extraJumps) chalice aegis mantle scythe predator pyre bands fuel(relicCdr) catalyst(killCdr) burstheart daggers cannon mask catseye(luck) unholy(eliteNoCd, Unholy Frenzy сброс раз в 8 с) holywater writ(execute) razor(dashBlade) skyfall(slam) momentum(dashDmg).
- Клинковые (style:'melee', приоритет при игре от мили через `styleBias()` в main.js): dancer(meleeMove) bloodedge(meleeLeech) riposte(meleeDashCdr) cleave(meleeReach) rite(finisherDmg) guard(meleeGuard).
- Cursed: halo shroud rot heresy gesture eclipse.
- **Убраны из пула по просьбе:** moss (стой — хил), whip (мувспид вне боя) — список в combat.js ~стр. 478. Карты нужно реализовать в IMPLEMENTED_CARDS (combat.js), иначе они не выпадают.
- «Обойма» (chamber/magPct) = рампа урона: каждый выстрел подряд в магазине +2% (`MAG_RAMP`), перезарядка косметическая.

## 6. Оружие (`src/data/weapons.js`, TIER_POOL)
Слот 1 — только револьверы; слот 2 — клинки; слот 3 — тяжёлое. Старт: SaYo + Katana.
| id | имя | слот | тир | тип | dmg | rate |
|---|---|---|---|---|---|---|
| sayo | SaYo (револьвер) | 1 | 0 | ray | 30 | 4 |
| sayonara | SAYONARA (парные, гравировка) | 1 | 4 | ray | 60 | 12 |
| katana | Katana | 2 | 0 | melee | 45 | 2.5 |
| daggers | Twin Fangs | 2 | 1 | melee dual | 24 | 6 |
| maul | Gravemaul | 2 | 1 | melee | 95 | 1.15 |
| twinkatana | Gemini Edge | 2 | 2 | melee dual | 52 | 4 |
| waveblade | Wave Blade | 2 | 2 | melee | 70 | 2.2 |
| reaper | Soul Reaper | 2 | 3 | melee | 130 | 2 |
| nocturne | Nocturne | 2 | 4 | melee | 250 | 2 |
| shotgun | Gravecaller | 3 | 1 | pellets | 14×N | 1.4 |
| smg | Rattler | 3 | 1 | ray | 12 | 14 |
| crossbow | Bolt Thrower | 3 | 1 | ray | 44 | 3.2 |
| rifle | Iron Psalm (pierce 1) | 3 | 2 | ray | 28 | 9 |
| censer | Censer Arc | 3 | 2 | chain | 24 | 8 |
| skullmg | Ossuary | 3 | 3 | ray | 34 | 12 |
| flamer | Dragonmaw | 3 | 3 | cone | 25 | 12 |
| runecannon | Runebreaker | 3 | 3 | ray | 250 | 1.35 |
| victoria | Victoria (гравировка) | 3 | 4 | ray, splash, VERDICT каждый 8-й ×3 | 70 | 10 |
| organ | Requiem (табличка REQUIEM) | 3 | 4 | ray | 30 | 24 |
### Ближний бой (MELEE + melee/*)
- Тап = удар сразу, буфер 0.22 с → комбо из 3, 3-й — финишер оружия (Katana IAIDO, Wave TIDEBREAK, Maul SUNDER, Reaper HARVEST, Fangs flurry ×5, Gemini X-cut с блинком, Nocturne LAST RITES — разлом 16 м). Окно комбо 1.1 с.
- Удержание >0.2 с = заряд, полный через 0.4 с → отпуск = heavy (spin 360° или cleave + линия по земле).
- Удар во время/0.3 с после дэша — режет весь путь ×1.6. Удар в воздухе >1.6 м — plunge (AoE растёт с высотой).
- Lunge до 4.5 м к цели. Guard: 20% (+карта guard, макс 60%) снижения урона 0.6 с после удара. Мувспид +10% с клинком.
- Вампиризм: 3% урона, кап 3.5% max HP за удар (+meleeLeech карты). Хитстоп 32–130 мс (в коопе выключен).

## 7. Кооп
- PeerJS P2P, каждый на своём устройстве, из разных мест. Хост авторитарный: снапшоты мобов/орбов, клиент шлёт ввод/попадания. Коды комнат в меню. Тест: `npm run coop` (локальный peer-сервер, порт 9123).
- Хитстоп и некоторые локальные эффекты в коопе отключены. Wipe = оба упали.

## 8. Что сделано по версиям (кратко)
0.1–0.6: этапы 1–6 (управление, арена, оружие+777, колокол+10 боссов, полировка, история/сложности/автопауза/динамическое разрешение). 0.7: кооп. 0.8: инвентарь, реликвии, святилища, вьюмодели, анимации мобов, PBR. 0.8.1: фикс инвентаря (D-pad↑), нерф магов, Verdict. 0.9.0: 4 локации+портал, 6 новых мобов, орды, комбо-счётчик, дэш по движению КД 3, механика клинков, сундуки чаще. **0.10.0:** слэшер-анимации клинков, 3 новых клинка, Blender GLB Victoria+SAYONARA (объёмные гравировки, клиркоут, осмотр при первом взятии, дымок, нагрев).

## 9. ПЛАН v0.11+ (фидбек пользователя по 0.10.0, 2026-12-19) — ДЕЛАТЬ ЭТО
Общий вектор: **нуар + реалистичное дарк-фэнтези + кровь, золото как акцент.** НЕ стиль RoR2 (минимализм/неон/квадратики) — ни в оружии, ни в мобах, ни в UI.
Тестировать в конце этапа (build+test + 2–3 ключевых скрина), не каждый шаг.

### Ассеты пользователя
- GitHub Release **`assets-1`** (80 файлов, ~700 МБ, zip с FBX/текстурами и .usdz). `gh release` не работает (GraphQL закрыт) → качать REST:
  `id=$(gh api repos/MarinovDmitriy/gamev1/releases/tags/assets-1 -q '.assets[]|select(.name=="X")|.id'); gh api -H "Accept: application/octet-stream" repos/MarinovDmitriy/gamev1/releases/assets/$id > X`
  (если 403 — сначала `add_repo` MarinovDmitriy/gamev1 access:push).
- Скачаны с Sketchfab как «free downloadable» → считать CC BY: делать титры с авторами (credits).
- Фанарт по чужим IP (Halo, Overwatch, DOOM Ahzrak, Castlevania Vampire Killer, Lucille, Chicken Gun) — ТОЛЬКО референс, в игру не класть.
- Есть: fps-arms (FBX + PBR текстуры), много пушек (m4a1, shotgun, thompson, mp40, flintlock, m240b, rotary cannon…), клинки (dark-fantasy-sword, vampire daggers, silver bladed set, vlads-impaler…), мобы-демоны/вампиры, coffin, сундук, skull-lantern, vampire-eye, modular-dungeon, камни.
- Партии assets-2…5 тоже разобраны (ASSETS.md, «Партия 2»): мутант = скелет Manny ← анимации Paragon; Bento Knight/Witch/Goblin (сотни клипов, 450–530k трис → децимация). Паук iron_stalker битый на источнике — не перезальют. Некоторые модели — референс «чуть изменить дизайн, анимации взять».
- Шаг 0: ✅ СДЕЛАНО → **ASSETS.md** (таблица «в игру / референс / мусор», кто какое оружие/моб/босс). HUD-референсы пользователя — `ref/hud/*.jpg` (тёмно-багровые панели, готические уголки, золото акцентом).
- Рендер в контейнере: Workbench/EEVEE не работают (нет EGL) → превью через Cycles CPU (12 сэмплов, 320px). Blender 5 не читает .dae.

### Сборка: загрузчик ресурсов + качество графики (в этап 1)
- Уйти от «всё base64 в один HTML»: ассеты отдельными файлами в `docs/assets/`, загрузочный экран с прогрессом (кровавый стиль), кэш Cache API/Service Worker (качается один раз, при обновлении — только изменённое). Pages: ≤100 МБ/файл, ~1 ГБ сайт.
- Настройка **Graphics: Low/Medium/High/Ultra** + Advanced: текстуры (512–1K…2K, качаются только под выбранный уровень, апгрейд докачивается в фоне), render scale, тени, отражения, частицы, пост-обработка, LOD мобов, детали карт. Автоопределение пресета по железу, FPS-счётчик рядом.
- Бюджет: оружие/руки — до 2K; мобы — жёстко пожаты (их до 260, инстансинг).

### Этап 1 — геймплей/баги/ощущение стрельбы
**v0.10.1 СДЕЛАНО:** HP-полоса элит убрана; орбы −30%; сундук: оружие первым, без дублей (spin(…, owned)), шансы T1-4 45/32/17/6 и босс 15/35/35/15, реликвия вместо оружия 10%;
колонны зимней карты (щель 0.6 м); ореолы факелов 1.15 м + туман (были «жёлтые сферы»); Soul Reaper удалён из пула/WEAPONS; lunge/блинк удалены;
удержание = автоповтор серии (heavy больше не вызывается); поза бега клинка — опущенная стойка в кадре (spec.sprint не используется);
HOLD.scaleK 0.72→1.0, dx 0.07, yawK 0.3; трассер из дула через NDC (у вьюмодели свой FOV 70); отдача — импульс скорости в пружину ≥0.9 критического демпфирования, джиттер ×0.3.
**v0.10.2:** баг «пушка улетает вверх» — импульсы копились в скорости пружины (кап был только на смещение) → теперь кап и на скорость; подъём/лифт −25% (RISE 0.75).
**ОСТАЛОСЬ в этапе 1:** загрузчик ассетов + Graphics-пресеты; экран CREDITS («спасибо всем хорошим людям» — авторы ассетов, пользователь лицензии не сохранил).
- HP-полоски только у боссов (у мобов/элит убрать; сейчас полоска элиты налезает на HP-цифры игрока).
- Орбы опыта −30% размер.
- Сундук 777: приоритет на ОРУЖИЕ (не карты), без дублей уже имеющегося; шанс 777 немного выше.
- Зимняя карта: у колонн нет частей, висят в воздухе. Жёлтые сферы над огнями на картах — убрать.
- Мили: удалить Soul Reaper (косу) из игры. Убрать lunge/притягивание к врагу полностью. Убрать заряженную атаку: удержание = автоповтор серии обычных ударов. Баг: при беге меч «улетает» (боб + поза анимации).
- Огнестрел-ощущение (как Apex): вьюмодел крупнее и ближе (сейчас «игрушка ×0.6»), трассер строго из точки дула, отдача пружиной с возвратом вместо дёрганья.
- Загрузчик + Graphics-ползунок (см. выше).


**v0.11.0 «flesh» — СДЕЛАНО:**
- Ассеты вынесены из HTML: `build.mjs` (esbuild file-loader → `docs/assets/*-[hash]`, `window.__ASSET_LIST`), прелоадер в `index.template.html` (#boot, XHR с прогрессом → `window.__ASSET_BLOB`), бандл обёрнут в `window.__BOOT`. `src/core/assets.js`: `assetUrl/assetBuffer/tierUrl`. SW `src/sw.template.js` → `docs/sw.js` (ассеты cache-first, страница network-first). Текстуры-тиры `*_q1`/`*_q2` (1K/2K), грузится только нужный.
- Графика: `src/core/gfx.js` — пресеты Low/Medium/High/Ultra/Custom (pixelCap, renderScale, lights, particles, texQ, aniso, antialias, mobDetail), автодетект по GPU. Меню Settings → Graphics, FPS-счётчик. Титры: `src/ui/credits.js`, пункт Credits на титуле.
- Первый настоящий моб: гуль = мутант (скелет UE5 Manny) + клипы Paragon (Khaimera). Пайплайн `tools/blender/build_mob.py` (децимация до 5k, клипы в NLA → GLB). Рендер `src/enemies/skinnedMobs.js`: анимации запечены в float-текстуру, InstancedMesh на скин, скиннинг texelFetch в шейдере, кроссфейд, трупы — death-клип + погружение + растворение. `mobRender.update(..., skip)` пропускает типы, которые рисует skinned. Голова гуля в MOB_MESH поднята под прямого мутанта.
- Тесты: chromium с `--allow-file-access-from-files`; smoke ждёт `loop.fps > 0`.
- **v0.11.1 «brutes»:** `mutant.glb` теперь один на троих (28 клипов): гуль = Khaimera, джаггернаут = Grux (`j_*`), чемпион = Crunch (`c_*`). Общий бейк на glb (`bakeH`), тип задаёт height/girth (масштаб инстанса), tint, rim, veins (пульсирующие кровавые вены в шейдере). Смерть в воздухе (подброс/отброс) → кровавый «распыл»: поза замирает, тело летит по баллистике и растворяется за 0.42 с + искры/дым крови; смерть на земле — death-клип, труп оседает на пол. Хитбоксы голов juggernaut/champion подогнаны под прямую модель.
- Правило пользователя: анимации из большого пака можно давать мобам без своих, но разные мобы — разные герои Paragon, чтобы не было копирки. Дизайн оригинальных моделей перекрашивать под кроваво-нуарный стиль (без мультяшности: «чтобы гоблины не бегали»).
- **v0.12.0 «horde»:** все обычные мобы теперь настоящие модели (`src/enemies/skinnedMobs.js`, SKINNED):
  - мутант (`mutant.glb`, 31 клип): ghoul=Khaimera, juggernaut=Grux `j_*`, champion=Crunch `c_*`, bloater=Riktor `b_*` (girth 1.95, `swell` — раздувается на замахе, всегда лопается);
  - Bento (`tools/blender/build_glb_mob.py`: weld → decimate → join в один multi-material меш, WebP 1K/512, клипы → NLA, плюс `_lod.glb`): imp=Goblin (сажево-красный бес с венами), shieldbearer=Knight (чернёная латы, клип `block` при `blockT`), warden=Knight ×4.6 (тусклое золото, клипы `w_*`), acolyte=Witch (чёрная, beam_hold), priest=Witch (бордовая, клипы `p_*`, бросок через голову);
  - wraith=DOE ghost (`ghost.glb`, Stalking/Chasing; `yOff` −0.45; клипа смерти нет → всегда кровавый распыл).
  - Рендер: glTF-материалы клонируются и красятся по имени (`mats: { Body: { tint, veins, hide } }`), `variants` = цветовые варианты; общий program key `skinned-mob-v1` (тинт/вены — uniforms). LOD: дальние мобы (22 м, Low 13 м, Ultra 34 м) рисуются `_lod.glb` с той же костной текстурой (порядок джойнтов совпадает — проверено). Стресс 400 мобов: 1.55 млн треугольников (без LOD было 3.4).
  - Головные хитбоксы MOB_MESH подогнаны под прямые модели. Процедурные меши остались только у боссов и как фолбэк до загрузки.
  - Тест-инструменты в scratchpad (не в репо): studio (пин мобов + свет), gallery. Для Blender-превью: Cycles CPU.
- Следом: боссы (Iron Penitent=Knight, Carrion Matriarch=Blight Queen, Herald=крылатый жнец, Iron Stalker), HUD этап 2.

### Этап 2 — HUD (расположение то же, вид новый, 2D-кровавый стиль, SVG/CSS)
- Уровень: 2D-кровавый глаз (одноцветный, без бровей), цифра уровня в зрачке, тёмно-красная с кровавой обводкой.
- HP — кровавая полоса. Опыт — матово-серая.
- Панель 3 оружий — мрачная/кровавая. Иконки навыков (Dash, Wave, Sande, реликвия, Bag) — свои кровавые иконки.
- Счётчик убийств — сверху по центру, кровавый стиль. Серия убийств (MASSACRE ×26) — кровавый с золотом. Таймер/сложность/стадия — в том же стиле.

### Этап 3 — появление босса
- Остальные мобы исчезают с анимацией смерти (не мгновенно).
- Мини-катсцена: тряска, камера наезжает на босса, экран жуткий (темнее/краснее, виньетка, искажение), карточка с именем, возврат управления.

### Этап 4 — VFX и дизайн
- Эффекты попаданий (сейчас «расходящиеся волны», скудно) → брызги крови/искры/вспышки.
- Карта-миньон: вместо синей тучки — мрачный глаз, случайные варианты (вертикальный зрачок, мутный без радужки, полностью тёмно-кровавый и т.п.).
- Мобы: убрать неоновые квадраты → цветные линии как вены/трайбл по телу. В идеале — модели из ассетов пользователя.

### Этап 5 — модели огнестрела
- Глобальная переработка всех пушек: нуар + реалистичное фэнтези, объём, органика, креатив. Референс подачи — Apex (крупно, в руках, руки от fps-arms).
- Сначала ОДИН прототип (Victoria) → одобрение пользователя → остальные. Без толпы агентов (прошлый раз токены ушли, результат не лучше).
- Гравировки VICTORIA/SAYONARA сохранить.

### Этап 6 — клинки
- Новые анимации: разнообразие, плавность, красота (референсы: Dark Messiah, Chivalry, Dying Light). **Без отскока от брони.** Не «тычок палочкой», клинок не улетает из кадра.
- Скины — реалистичное нуар-фэнтези.

### Этап 7 — карты: рельеф (нормал-карты, геометрия: карнизы, ступени, неровный пол). Зелёную карту (отражения) пользователь хвалит — не сломать.
### Этап 8 — главное меню и титул в новом стиле.

### Старые хвосты (низкий приоритет)
- Камера внутри толпы мобов после дэш-удара (near-plane / отталкивание).
- Направление разреза на теле по чётности комбо; мёртвый путь `kind==='blade'` в viewmodelLayer.js.
- `package.json` version не синхронизирован.

## v0.13.0 — sovereigns
- Bosses are skinned models in `SKINNED_BOSS` (skinnedMobs.js): Penitent=mutant+Greystone, Unlit=mutant+Countess, Bellwarden=knight, Bishop=witch, Verdigris=witch, Matriarch=queen.glb (Blight Queen), Herald=reaper.glb (idle only, heaves). Boss move → clip played once on move change. bossRender hides the procedural group when `skinned.hasBoss(id)`. Still procedural: moths, choir, wyrm.
- HUD stage 2 (hud.js): iron/brass `.frame`, blood-eye level medallion, blood HP bar, kill counter top-centre with skull, SVG skill icons, serif timer + difficulty track, ornate boss bar. Combo streak in main.js restyled blood/gold.
- Boss arrival cinematic: `hud.cinema(secs)` letterbox (hides HUD except banner), `rig.shake` camera rumble (camera.js), trash within 18 m of the Bell dies staggered (host only; bloaters don't explode).
- Next: Stalker (mech spider) as an extra boss, moths/choir/wyrm models, VFX stage 4, gun rework stage 5.

## v0.14.0 — reliquary
- HUD v3 (src/ui/hud.js + hudArt.js + fonts.js): Cinzel/Cormorant shipped as woff2 assets (FontFace API). Runic level sigil (rotating Latin ring, gold XP arc, heartbeat core), blood vial HP (wave edge, bubbles, sheen, pulse speeds up at low HP), kill tally with flourishes, clock + 9 candles (difficulty), weapon plaques with per-weapon SVG silhouettes + tier gems, round skill seals (conic cooldown, ready glint): dash=runner w/ afterimages, wave=bat+blood drop+ripples, sande=half face/half skull, bag=satchel. NOTE: no background-clip:text + filter (Chromium renders it dull) — solid gold + text-shadow.
- Mobs (partial, user paused this to get HUD first):
  - build_glb_mob.py picked action slot 0 = the staff, not the skeleton → witch clips were empty. Now picks 'OB'+armature slot. tools/blender/rebuild_bento.sh / rebuild_mutant.sh hold the exact build commands.
  - Attack clips play at native speed (windup starts late so the impact frame lands on the hit; follow-through plays out as S.tail). Anim rate capped 0.6–1.5. Root horizontal travel removed at bake (world-space, all clips).
  - Mutant deaths: Khaimera's were in-air flips → gideon/Kallari (ghoul), Grux+Drongo (juggernaut), Crunch+Belica (champion), Dekker (unlit). minionsManny deaths end mid-fall (ragdoll handoff) — don't use.
  - Warden walk clip had root motion (teleports) → km_walk_forward_inplace, native speed 3.3.
  - Bosses: speed from position delta (bossAI moves by position) → walk/idle clips now play. Player is shoved out of big bodies (BODY_R in main.js; matriarch keep [3.6,5]).
  - Bloater: fx.explode (core flash, fireball, blood chunks, double ring, smoke, point light) + shake. Imp +15%.
  - Skin markings: per-class neon patterns in the shader (cfg.pat 1–10, cfg.veinC), on a bind-pose 'restPos' attribute (FBX rigs had 100× unit mismatch). Rim softened.
- TODO: bone-attached unique details per boss/mob; Herald/ghost need more clips (Mixamo?); user is sending more animation packs.
