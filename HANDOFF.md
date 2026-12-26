# LAST BELL — HANDOFF (v0.29.4 «flayed», 2026-12-23; что нового в 0.19 и 0.20: NEXT.md)

## 0.60.0 — After You (2026-12-26)
- `sayonara.y`: `vmHeadsman.js` (both guns, `KIT`, `MEN` state, swap in the farewell), `condemned.glb` + `condemned_hand*.webp` (face: Lee Perry-Smith scan, CC BY 3.0, **the credits line must stay**; hand: MakeHuman CC0), `headsman.glb/.py`, blades and figure in the world: `hangman.js`, `HANG`/`hangmanAt`/`hangmanFor` in `actTimes.js`, leftovers `deathMarks.js` kind `block`.
- `pairGrip.js` `seatGrip()`: the wrist socket is measured in the rest pose, never in the middle of a spin (`tests/unit/arm-seat.test.js`).
- Hands: `tableUi.js` slot 3, `trialsUi.js` tab 5; `tryHands`/`handsOn()` in `main.js` hold the pair tried on in Trials.
- Odds and prices: `skins.js` RARITY/COFFIN, `hands.js` CUT/TABLE, `wardrobe.js`, `wallet.js` GUN_CASE. Refunds must stay well under the price of a pull, there is a test.
- Second promo code in `wallet.js`, not in the news on purpose.

## 0.59.0 — The Last Invitation (2026-12-26)
- SAYONARA: `src/combat/sayonaraBloom.js` (morph meshes, only base), `sayonaraSeal.js`, `invitation.js`, `invitationFx.js`, `skills.js`, `viewmodelLayer.js`, `pairGrip.js`/ `vmReload.js`; showcase uses the same model details. Existing remote representation unchanged; new FX sent through existing event without changing SNAP.
- R1/E owns invitation while SAYONARA is carried in slot 1, whatever is in the hand; sword arts, dash, cards and echo remain. Per-target 15 petals independent of magazine; bonus marks limited to 8 and 0.65s.
- Major-update promos in `src/progression/wallet.js`; unique code per major version, preserve redeemed IDs. 0.59.0: INVITATION260, 260 boss coins.
- SaYo explicitly requested immediate release despite prior browser-suite readiness timeouts. The build and 360 unit tests passed before version metadata changes; 24 sampled first-person frames checked, not physical-device FPS. Network, showcase/skins and real fight QA still pending; see NARA_NOTES.md. Do not claim five green suites.

> **Новый чат: сначала читать `NEXT.md`** — там последний статус, требования и порядок работ.

> **Новый чат: читай этот файл первым и целиком.** Дальше по надобности: `ASSETS.md` (что из ассетов куда), DESIGN.md (старый дизайн-док), `src/data/*.js` — источник правды для чисел.
> Live: **https://marinovdmitriy.github.io/GameV1/** · репо `MarinovDmitriy/GameV1`, ветка **`claude/sayo-dev`**.

## 0. Кто и как общаться
- Пользователь русскоязычный, на «ты», без воды, юмор/сарказм/мат — норм, любит логику. Игра для него и его девушки (кооп). Механики Risk of Rain 2 «пиздить» можно и нужно.
- **Рабочий стиль (важно, он это повторял много раз):**
  - Не спрашивать подтверждений. Брать БОЛЬШОЙ кусок за один заход, разбить на пункты, делать подряд, тестировать по ходу самому (скрины/цифры — смотреть, а не надеяться), чинить, и **пушить один раз в конце** с отчётом + чек-листом «на что посмотреть».
  - Не гонять его в чат 10 раз — каждое сообщение = прокрутка всей истории = токены.
  - После пуша напоминать **Ctrl+F5**.
  - Ответы — на русском, всё в игре — на английском.
- Он сам кидает ассеты (модели/анимации) в GitHub Releases и ждёт, что ты их разберёшь и используешь по максимуму.

## 1. Жёсткие правила (НЕ нарушать)
- Гравировки **VICTORIA** (автомат) и **SAYONARA** (парные револьверы) — никогда не убирать (золотые 3D-буквы в Blender-моделях).
- Никакой вибрации геймпада и никакого звука/аудио.
- Кулдауны не ниже 30% от базы (`PLAYER.cdFloor = 0.30`).
- Бесконечные патроны, без перезарядки. Всё оружие — хитскан. Исключение по прямой просьбе: Wave Blade бросает летящие волны каждым ударом.
- Стиль: **кровавый нуар + реалистичное дарк-фэнтези, золото акцентом.** Без грязи/ржавчины, без мультяшности, без RoR2-минимализма/неоновых квадратиков, без сай-фая и современной военки.
- Магам (acolyte) резать только спавнрейт, не урон.
- Не класть приватные данные пользователя (email) во внешние запросы.
- Не делать рекреацию чужой игры 1:1; чужие IP (Halo, Overwatch, DOOM и т.п.) — только референс.
- Лицензии ассетов пользователю пофиг (Sketchfab free). Титры: «спасибо всем хорошим людям» (`src/ui/credits.js`).
- **Анимации:** клипы из больших паков можно давать мобам, у которых своих нет, но разным типам — разные источники (разные герои Paragon и т.п.), чтобы не было копирки. Анимации сильно не урезать (проц не грузят).
- **Дизайн:** не просто «скопировал модель и покрасил». У каждого моба/босса должны быть СВОИ детали/изюминка (см. план, п. 3). Раньше процедурные модели были оригинальнее — планка такая.

## 2. Репо, сборка, тесты, деплой
- Локально `/home/user/GameV1`. Если в новом контейнере нет: `add_repo` MarinovDmitriy/GameV1 (access push), `git clone -b claude/sayo-dev https://github.com/MarinovDmitriy/GameV1.git`.
- Стек: Three.js r187, esbuild (`build.mjs`). `docs/index.html` (~1.3 МБ) + ассеты отдельными файлами `docs/assets/*-[hash]` (file-loader: glb, webp, png, jpg, woff2). Прелоадер в `index.template.html` (#boot, прогресс, `window.__ASSET_BLOB`), бандл обёрнут в `window.__BOOT`, service worker кэширует. Доступ к ассету в коде: `assetUrl(import)` / `assetBuffer()` из `src/core/assets.js`. Pages раздаёт `docs/` из ветки — **собранный docs коммитится**.
- Команды: `npm run build` · `npm test` (92 юнит-теста) · `npm run smoke` · `npm run softlock` (18 сценариев) · `npm run coop` (порт 9123; при EADDRINUSE убить старый `tests/coop.mjs`) · `node tools/stress.mjs` (400 мобов, считает draw calls/трис) · `npm run check` = всё.
- Playwright глобальный (`NODE_PATH=$(npm root -g)`), Chromium SwiftShader args: `--use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist --allow-file-access-from-files`. Скрипты запускать ИЗ папки репо. Софт-рендер медленный → маленькие вьюпорты. Тест-хуки: `window.__SAYO` (startRun, setGod, spawnMob, input, director, arena, portal, run, player, combat…).
- Версия: `const VERSION` в `src/main.js` (сейчас `'0.16.0 — covenants'`), видна на титуле. `package.json` version не синхронизирован (пофиг).
- Коммит: `git -c user.name="SaYo Dev" -c user.email="noreply@anthropic.com" commit` + трейлеры `Co-Authored-By:` / `Claude-Session:` из системного напоминания. Пуш: `git push origin claude/sayo-dev` (ретраи при сетевых ошибках).
- `gh`: GraphQL закрыт → только REST. Релизы: `gh api repos/MarinovDmitriy/GameV1/releases`; скачать ассет: `gh api -H "Accept: application/octet-stream" repos/MarinovDmitriy/GameV1/releases/assets/<id> > file`.
- Не делать `git stash`, пока работают агенты.

## 2b. Карта кода (src/)
- `main.js` — склейка всего: FSM, run, локации, портал, колокол, комбо-счётчик, combatCtx/combatFx, кооп-хуки, `window.__SAYO` (тест-хуки: startRun, setGod, spawnMob, input, director, arena, portal, enterPortal, run, player, combat).
- `core/` — assets.js (assetUrl/assetBuffer), gfx.js (пресеты графики), loop (fixed 60 Hz; `dt` реальное, `wdt` мировое — Сандевистан/хитстоп), fsm, pool, rng, events.
- `input/input.js` + `stick.js` — геймпад (основной) + KB/M; режим `st.mode` 'pad'/'kbm' переключается в настройках.
- `player/` — controller.js (движение, прыжок, дэш), camera.js, skills.js.
- `combat/` — combat.js (стрельба/клинки/урон/IMPLEMENTED_CARDS), viewmodels.js (процедурные модели пушек), viewmodelLayer.js (слой вьюмодели, анимации), vmGlb.js (Blender GLB Victoria/SAYONARA, материалы), `melee/` (anim.js — кейфрейм-анимации клинков, models.js+geo.js — модели 7 клинков, worldFx.js — эффекты попаданий + хитстоп, healFx.js — вампиризм-искры), fx.js, aimAssist.js, skills.js.
- `data/` — balance.js, cards.js, weapons.js, enemies.js, bosses.js (ЧИСЛА ТУТ).
- `enemies/` — director.js (спавн, орда), mobs.js (AI), skinnedMobs.js (модели мобов/боссов, см. п.4), meshes.js (хитбоксы голов MOB_MESH, процедурный фолбэк), mobRender.js/bossRender (старые процедурные боссы), affixes.js, elites.js, hazards.js, boss*.js (10 боссов).
- `progression/` — run.js (статы, hurt/heal), cards.js (оффер карт), xp.js, orbs.js, relics.js, reliquary.js (сундук 777), difficulty.js, history.js.
- `world/` — locations.js + `loc/*` (7 локаций), arena.js, collision.js, lighting.js, pbr.js, bell.js (Колокол), portal.js, shrines.js, reliquary3d.js.
- `ui/` — hud.js + hudArt.js + fonts.js (HUD v3), credits.js, cardsUi.js, menus.js, inventoryUi.js, spinUi.js, crosshair.js.
- `net/` — кооп PeerJS (host-authoritative): net.js, coop.js, snapshot.js, avatar.js.
- tests/unit/*.test.js, tests/{smoke,softlock,coop,play}.mjs; tools/shot-*.mjs — скриншот-скрипты, tools/sim.py — симуляция экономики.

## 3. Ассет-пайплайн (Blender)
- **В новом контейнере ничего из scratchpad нет.** Поставить заново:
  - Blender как модуль: `python3.13 -m venv bvenv && bvenv/bin/pip install bpy` (Blender 5.x). Запуск: `bvenv/bin/python -I script.py -- args`.
  - RAR: `apt-get install -y unar`. Blender 5 не читает .dae. Рендер превью только Cycles CPU (нет EGL), 12 сэмплов, 320 px.
- Скрипты в репо (`tools/blender/`):
  - `build.mjs` — оружие (Victoria/SAYONARA и др.) → `src/assets/weapons/*.glb`.
  - `build_mob.py` — FBX + клипы → децимация (~5k трис) → GLB (мутант-пайплайн, клипы Paragon в NLA).
  - `build_glb_mob.py` — Bento/прочие: weld швов → decimate → join в один multi-material меш, WebP 1K/512, клипы → NLA, + `_lod.glb`. **Грабля:** у action бывает несколько slots (у ведьмы первый — посох) → берётся слот `'OB'+armature.name`.
  - `rebuild_mutant.sh`, `rebuild_bento.sh` — точные команды пересборки mutant/knight/witch (какие клипы под какими именами).
- Paragon (анимации под UE5 Manny) — архив `paragonanimationsretargetedtomanny.zip` из assets-2..5. Мутант имеет скелет Manny → клипы встают без ретаргета. **Не брать:** смерти Khaimera (сальто в воздухе), minionsManny (обрываются посреди падения под ragdoll). Брать смерти, которые заканчиваются лёжа (gideon, Kallari, Belica, Drongo, Dekker…). Клипы с root motion — заменять на in-place (иначе «телепорты»); при бейке горизонтальный root всё равно гасится.
- Готовые мобы в `src/assets/mobs/`: `mutant.glb` (+_lod), `knight.glb`, `witch.glb`, `goblin.glb`, `ghost.glb`, `queen.glb` (Blight Queen), `reaper.glb` (крылатый жнец, только idle) и т.д. — см. `ls src/assets/mobs`.

## 4. Рендер мобов/боссов — `src/enemies/skinnedMobs.js`
- Инстансинг + GPU-скиннинг: все клипы запекаются @30 fps в RGBA float DataTexture, вершинный шейдер скинит через texelFetch, кроссфейд двух клипов, dissolve/burn при смерти, rim, hit flash, tint, процедурные неоновые узоры.
- Общий program key `skinned-mob-v4` (один шейдер на всех; цвета — uniforms, иначе 60 компиляций и фризы).
- Атрибут `restPos` (bind-pose, нормализованное пространство) — для узоров (у FBX-ригов было расхождение юнитов ×100).
- Узоры: GLSL `markings(pat,…)`, `cfg.pat` 1–10 (вены, трещины, шевроны, руны, филигрань…), `cfg.veinC` цвет. Таблица по типам — в конфиге `SKINNED` / `SKINNED_BOSS` в файле.
- Атака: windup стартует так, чтобы кадр удара совпал с уроном в симуляции, хвост доигрывается (`S.tail`). Скорость анимации из смещения позиции (боссы двигаются позицией), rate 0.6–1.5.
- LOD: дальние мобы → `_lod.glb`. Бюджет: 400 мобов ≈ 147 draw calls / 1.55M трис.
- **Дальние модели делает `tools/make-lod.mjs`** (quadric edge collapse, сварка по позиции, без рваных швов): старые `_lod` ведьмы, рыцаря, некроманта и орка были кашей из осколков. Детали из `mobDetails.js` (щит, меч, рога) теперь есть и вдали. У боссов на ригах рыцаря и ведьмы LOD нет.
- **Походка меряется при запекании** (`gaitOf`): по подошвам находится шаг, контакт пришивается к полу. В кадре `gait()` делит настоящую скорость между темпом клипа и длиной шага (`iC.w`, шейдер двигает бедро/голень/стопу по осям, ничего не растягивая). Пределы: `cfg.cad`, `cfg.warp`. Ноги повёрнуты по ходу, грудь и голова к игроку.
- **Удар**: кадр удара (`c.imp`) ищется при запекании по самой быстрой кисти/оружию/голове; `windUp()` взводит сразу, держит, последние ~0,3 с идут на полной скорости.
- **Язык тела** — `src/enemies/bodyLanguage.js` (`MANNER`: свой нрав у каждого моба и босса): тики шеи, спазмы, хромота, принюхивание, замах и пролёт, отдача от попаданий, бешенство второй фазы, брюхо Bloater. Чистые числа → 5 матриц в строке `uPose` → вершинный шейдер. Только рядом с камерой (15/26/40 м по качеству).
- **Лаборатория:** `node tools/anim-lab.mjs walk|strikes|film '^(ghoul|bishop)$'` (скольжение стоп, промах удара, контактные листы; `FAR=1` — дальние модели вблизи, `PHASE=2`, `MOVES=swipe,death`). Новый клип или босс — сначала прогнать её.
- Маппинг мобов: ghoul=мутант+Khaimera; juggernaut=мутант+Grux (`j_*`); champion=мутант+Crunch (`c_*`); bloater=мутант+Riktor (`b_*`, раздувается, взрыв `fx.explode`); imp=Bento Goblin (бес, +15%); shieldbearer=Bento Knight (щита НЕТ — блок клинком); warden=Knight (`w_run` in-place); acolyte/priest=Bento Witch; wraith=DOE ghost (2 клипа, смерти нет → распыл).
- Боссы: Penitent=мутант 10 м (+Greystone), Unlit King=мутант (+Countess), Bellwarden=Knight, Bishop/Verdigris=Witch, Carrion Matriarch=queen.glb, Herald=reaper.glb (только idle). Mother of Moths, The Choir, Ossuary Wyrm — ещё старые процедурные (`bossRender`).
- Игрока выталкивает из больших тел: `BODY_R` в `main.js` (после updatePlayer), матриарх держит дистанцию `keep [3.6,5]` (bossAI.js).

## 5. HUD — `src/ui/hud.js` + `hudArt.js` + `fonts.js`
- Шрифты Cinzel/Cormorant (woff2 в `src/assets/fonts`, FontFace API). **Грабля Chromium:** `background-clip:text` + `filter` = тусклое золото → сплошной цвет + text-shadow.
- Элементы: рунический сигил уровня (вращающееся латинское кольцо, золотая дуга XP, пульсирующее ядро) · HP-колба с кровью (волна, пузыри, пульс ускоряется при низком HP, `.low` <30%) · счётчик убийств сверху по центру с черепом · часы + 9 свечей сложности · док: плашки оружия (свой SVG-силуэт на каждый из 18 id, камни тира) и круглые печати навыков (откат по кругу) · босс-бар со шпилями · баннеры · леттербокс `hud.cinema(secs)` для интро босса.
- Пользователь одобрил направление v3 после жёсткой критики v2 («0 души»). Референсы `ref/hud/*.jpg` — только палитра, не копировать.
- Интро босса (main.js): cinema 2.8 с, `rig.shake`, мелочь в 18 м дохнет по очереди (хост; толстяки не взрываются).

## 6. Управление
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

## 7. Ключевые механики и числа
### Игрок (`PLAYER`)
- HP 100, скорость 7.5, прыжок 7.2, гравитация 22.
- Дэш: 12 м за 0.2 с, **КД 3 с**, i-frames 0.22, FOV-кик. Направление: по стику движения (горизонтально); без ввода — по камере с учётом pitch (дэш в небо). На земле вниз не уходит. Заряды дэша — карта Phantom.
- Wave: радиус 15, хил 2% за попадание, КД 12. Sandevistan: мир ×0.6 (медленнее на 40%) на 8 с, КД 40.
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
- Спавн-вариации: масштаб 0.85–1.2, цветовые варианты (variants). Смерть: на земле — клип смерти + проваливание/тление; в воздухе — кровавый распыл (0.4 с).
### Колокол и боссы (`BELL`)
- Колокол появляется через 60 с (и через 60 с после босса), удержание 60 с, автозвон через 240 с, броня босса 80/60/40/20/0% по минутам, кредиты ×2 во время удержания. HP босса = 2100 × 6^(…) (см. bossHpBase/bossHpMul).
- 10 боссов: The Hollow Bishop, Carrion Matriarch, The Iron Penitent, The Bellwarden, Mother of Moths, The Choir, Ossuary Wyrm, Lady Verdigris, The Unlit King (тьма), Herald of the Last Bell. Порядок цикличен, bell.bossIndex сохраняется между локациями.
- Смерть босса: серия взрывов, столб искр, золотая волна, звон.
### Локации и портал
- 7 локаций (`src/world/loc`, порядок и цвет портала в `LOCATIONS`): Monastery Nave, Drowned Ossuary, Burning Cathedral, Frozen Cloister, Hanged Wood, Bell Foundry, The Inquisitor's Hall. half = 80 м. `buildLocation(scene,id,seed)` → {name, world, colliders, torchSpots, candleSpots, spawnPoint, bellSpots, lightingPalette, dispose}.
- 2-й босс на локации (`PORTAL.grandAt 2`) = GRAND (HP ×2, аффикс T2) → через 1.6 с открывается портал-вихрь; □/F — переход (fade, сброс мобов/орбов/сундуков, цикл по всем картам). В коопе хост шлёт 'loc'.
### Лут
- Сундук (Reliquary 777): случайный ~раз в 5–6 мин (`CHEST.X 5200, cPer 0.4`), элита 1%, pity 480 с без сундука → следующий килл гарантированно дропает.
- Рулетка тиров оружия: обычный сундук T1 45 / T2 32 / T3 17 / T4 6; боссовый 15/35/35/15; сначала оружие, без дублей, реликвия вместо оружия 10%. T3 с 1-й стадии, T4 с 3-й.
- Реликвии (L2/G), святилища (shrines.js).
### Карты (level-up, `src/data/cards.js`)
- Редкости: White 62 / Blue 27 / Purple 9 / Gold 2; босс-награда Purple 80 / Gold 20; шанс Cursed-карты в оффере 4%. Карты стакаются.
- Слотовый урон slot1/2/3: +5/10/15/30% по редкости (запрос пользователя).
- Полный список id: slot1 slot2 slot3 hourglass(cdr) phantom(dashCharges) vitality(flatHp) ironvigil(hpPct) litany(fireRate) chamber(magPct) eye(crit) guillotine(critDmg) sin(dmg%) pact(leech) boneplate(armor) tide(regen) wraith(move) hymn(waveRadius) gravepull(magnet) ashes(xp) harvest(healOnKill) frozen(sandeTime) rites(lowHpDmg) echo(waveEcho) headsman closeq sanctified(boss) rosary(bleed) spark(chain) lantern(killBlast) charm(bomb) spear boneward saintward(block) feather(extraJumps) chalice aegis mantle scythe predator pyre bands fuel(relicCdr) catalyst(killCdr) burstheart daggers cannon mask catseye(luck) unholy(eliteNoCd, Unholy Frenzy сброс раз в 8 с) holywater writ(execute) razor(dashBlade) skyfall(slam) momentum(dashDmg).
- Клинковые (style:'melee', приоритет при игре от мили через `styleBias()` в main.js): dancer(meleeMove) bloodedge(meleeLeech) riposte(meleeDashCdr) cleave(meleeReach) rite(finisherDmg) guard(meleeGuard).
- Cursed: halo shroud rot heresy gesture eclipse.
- **Убраны из пула по просьбе:** moss (стой — хил), whip (мувспид вне боя) — список в combat.js ~стр. 478. Карты нужно реализовать в IMPLEMENTED_CARDS (combat.js), иначе они не выпадают.
- «Обойма» (chamber/magPct) = рампа урона: каждый выстрел подряд в магазине +2% (`MAG_RAMP`), перезарядка косметическая.

## 8. Оружие (`src/data/weapons.js`, TIER_POOL)
С 0.32 слотов ДВА: 1 — весь огнестрел, 2 — клинки. Старт: SaYo + Katana, остальное покупается за столом Маски до забега. Старые сейвы с тремя слотами `save.js` переводит сам.
| id | имя | слот | тир | тип | dmg | rate |
|---|---|---|---|---|---|---|
| sayo | SaYo (револьвер) | 1 | 0 | ray | 30 | 4 |
| sayonara | SAYONARA (парные, гравировка) | 1 | 4 | ray | 60 | 12 |
| katana | Katana | 2 | 0 | melee | 45 | 2.5 |
| daggers | Twin Fangs | 2 | 1 | melee dual | 24 | 6 |
| maul | Gravemaul | 2 | 1 | melee | 95 | 1.15 |
| twinkatana | Gemini Edge | 2 | 2 | melee dual | 52 | 4 |
| waveblade | Wave Blade | 2 | 2 | melee | 70 | 2.2 |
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
- Тап = удар сразу, буфер 0.22 с → комбо из 3, 3-й — финишер оружия (Katana IAIDO, Wave TIDEBREAK, Maul SUNDER, Fangs flurry ×5, Gemini X-cut (без блинка), Nocturne LAST RITES — разлом 16 м). Окно комбо 1.1 с.
- Удержание = автоповтор серии обычных ударов (заряженного heavy больше НЕТ, v0.10.1).
- Удар во время/0.3 с после дэша — режет весь путь ×1.6. Удар в воздухе >1.6 м — plunge (AoE растёт с высотой).
- Lunge/блинк УДАЛЕНЫ (v0.10.1). Guard: 20% (+карта guard, макс 60%) снижения урона 0.6 с после удара. Мувспид +10% с клинком.
- Вампиризм: 3% урона, кап 3.5% max HP за удар (+meleeLeech карты). Хитстоп 32–130 мс (в коопе выключен).

## 8b. Кооп
- PeerJS P2P, каждый на своём устройстве, из разных мест. Хост авторитарный: снапшоты мобов/орбов, клиент шлёт ввод/попадания. Коды комнат в меню. Тест: `npm run coop` (локальный peer-сервер, порт 9123).
- Хитстоп и некоторые локальные эффекты в коопе отключены. Wipe = оба упали.

## 8c. Что добавлено в 0.16 (системы)
> Полный список чисел и описаний для игрока: `СПРАВОЧНИК.md`. Он генерируется: `node tools/make-codex.mjs` (русские тексты в
> `tools/codex-ru.mjs`; нет описания нового оружия/карты → скрипт падает с ошибкой). После правок баланса перегенерировать.
- **Особенность у каждого оружия** — поля в `weapons.js`, логика в `combat.js`, тексты для игрока в `TRAIT`.
- **8 новых стволов/клинков:** hexnail, carillon (слот 1) · flail, chakram (слот 2) · harpoon, cinder, rail, beam (слот 3). Модели
  собраны с нуля генераторами `tools/blender/{id}.py` + `arms_lib.py`; живые детали — `combat/vmArsenal.js`, цепь и кольца — `combat/melee/arsenal.js`.
- **Статусы мобов** (`NO_STATUS`, `tickStatus` в mobs.js): горение (прыгает с умершего), приковывание, клейма, гвозди.
- **Ковенанты** `progression/covenants.js`: 7 семей карт, бонусы за 3 и 5 РАЗНЫХ карт. **Знамения** `omens.js`: 7 событий, хост рассылает `omen`.
  **Обеты** `vows.js`: испытание на локацию. **Подвиги/Оружейная** `deeds.js`: мета-прогресс в localStorage `lastbell.meta.v1`, открывает стартовое, не силу.
- **Рероллы** карт: 2 + 1 за босса (□ / F). 8 новых карт, 2 новых проклятых.
- **Анимации клинков** переписаны (`melee/anim.js`): задаётся только позиция кулака и направление клинка, поворот вычисляется из руки (`armQuat`).
  Лента следа гаснет у самой камеры (в шейдере). Смотреть: `tools/shot-swings.mjs <id> [s0 s1 s2 heavy dash plunge equip | fire burst]`.
- **Карты:** `loc/flames.js` (живой огонь и дым, один draw call), `loc/dressing.js` (`lightPools` — свет на полу, `grass`, `shroud`),
  `stampKit()` в glbProps.js — модульные наборы. Скрины: `tools/shot-locations.mjs <id>` (ещё проверяет карманы и подъёмы).
- **Тесты:** smoke делится на независимые части `node tests/smoke.mjs play|menu|sandbox`; `tests/arsenal-live.mjs weapons1|weapons2|systems` — живая проверка 0.16.
- Известное: gltfpack в своё время срезал UV у Victoria и SAYONARA (запечённые тени не видны; сами золотые буквы — геометрия, они на месте).
  Флаги в `tools/blender/build.mjs` исправлены, но модели намеренно НЕ пересобраны: изменится вид любимых пушек, сначала сравнить.

## 8d. Что добавлено в 0.17
- **Вьюмодель** (`viewmodelLayer.js` `VM_RANGE/VM_PRESETS/setPlace`): ползунки двигают КАМЕРУ слоя рук, не оружие, поэтому хват не ломается. `settings.vm = {gun, melee, bob}`.
- **Сохранение** (`progression/save.js`, `saveRun/continueRun/applySave` в main.js): `lastbell.save.v1`. Не пишется при боссе, выборе карт, в коопе. Новое поле в `makeRun()` переживает старый сейв само; живые объекты (не plain) в run не класть.
- **Профиль** (`progression/profile.js`): имя, итоги (meta), экспорт/импорт. Тест: `node tests/save.mjs`.
- **Плавность** (`core/interp.js`): симуляция 60 Гц, рендер интерполирует игрока, мобов и снаряды, мышь применяется каждый кадр. Раньше на 144 Гц 58% кадров повторяли прошлый. Всё новое, что движется в `update`, рисовать через `interp`.
- **Прогрев** (`core/warm.js`): шейдеры и текстуры компилируются под чёрным экраном (`holdWorld`) и на титуле. `core/perf.js`: js/gpu ms и худший кадр по F3.
- **Телефон** (пресет `phone` в gfx.js, сам ставится на мобильных): текстуры ≤512 (`core/gltf.js` + `capabilities.maxTextureSize`), 130 мобов, 60 FPS, прогрев только видимого. Текстуры 513–586 МБ → 113–146 МБ. При потере WebGL: сейв и экран перезагрузки.
- **Колокол** (`BELL.armour`): через минуту, броня босса 80/60/40/20/0% по минутам, на нуле звонит сам. `m.dr` в `absorb`.
- **Элитки**: HP ≤ 45% обычного босса (`ELITE_CAP`), щит элиты пропускает 40%, щит и Hallowed не перемножаются. Карты на капе не выпадают (`rollCard`).
- **Баги из фидбека** (`tests/unit/reports.test.js`): стойкость босса оставалась в слоте пула (мобы получали 2% урона); HP боссов теперь растёт монотонно (`bossHpAfter`); КД реликвии не сбрасывается при смене; рывок в воздухе идёт по взгляду.

## 8e. Что добавлено в 0.18
- **ПРАВИЛО ПОСЛЕДНЕЙ КАРТЫ:** ПОСЛЕДНЯЯ локация списка `LOCATIONS`, какая бы она ни была, зовёт пачки боссов: 1-й звонок 2, 2-й 3, 3-й 5 (`BELL.pack`, `packHp`), третий открывает путь дальше. Добавил новую карту в конец, правило само перешло к ней (`lastPlace()` в main.js), старая последняя снова обычная. `bell.boss` ведущий, `bell.pack[]` остальные, `bossesOf/thinPack` в world/bell.js. На экране ОДНА общая полоска и общее имя (`PACK_NAMES`), HP у каждого свои. В пачке тяжёлую атаку (`HEAVY`) держит только один босс.
- **Атаки боссов:** `enemies/bossMoves.js` (16 больших атак, `MOVE_CALL` подсказки), у каждого `sig`, с неё начинается вторая фаза. Опасности: `hazards.js` (cones, novas, shock с проёмами, pull, `foe` = доля HP орды). Рисует `enemies/attackRender.js` (декали на полу, лучи, стены, шипы).
- **Обряды** `world/rites.js`: правило каждой локации, `run.rite`, награда `run.bless`. Новой локации нужен свой обряд в `RITES`. **Поручения** `progression/quests.js`: `run.quest`, берутся у могилы. **Знамения:** +5, **обеты:** +4. Склейка в main.js: `riteCtx`, `questCtx`, `tickPlace`, `placeZones`, `placeSigns` (метки: ui/markers.js).
- **Модификаторы** `progression/pacts.js`: действуют весь забег, читаются через `omenK/omenSum`. 12 обычных в меню сложности (`settings.pacts`, хост решает за двоих), 4 тайных (`secret`) только у The Bloodmoon Mask (алтарь `merchant` в shrines.js). Знаки: `ui/pactIcons.js`, каждому свой.
- **Призыватель:** `combat/minions.js` (числа), карты `style: 'summon'`, ковенант `brood`, проклятая `shepherd`. Баланс закреплён тестом `tests/unit/summoner.test.js` (`BALANCE=1` печатает отношения к стрелку). Воин = `style: 'melee'`.
- **Визуал ударов:** `combat/impacts.js` (объёмные стены, вспышки, дуги, трещины) и `enemies/mobSwings.js` (взмахи мобов).
- **Графика:** пресет `sharp` (Competitive), параметр `surface` (без карт нормалей), `wantsAA`, пункт Apply Now для того, что требует перезагрузки.
- `make-codex.mjs` читает таблицу `SHRINE` текстом: shrines.js тянет .glb, который умеет только esbuild.

**Вторая волна 0.18:**
- **Слияния** (`progression/unions.js`): по 3 копии двух карт → постоянный бонус. Подсказка на карте и в инвентаре. **Press of Flesh** (алтарь `press` в `shrines.js`): карта той же редкости за показанную, 3 раза; `sacrificial`/`removeCard` в `cards.js`. **Украденная корона**: 9% с аффиксной элиты, идёт через `run.bless`. **Night of Kin**: знамение, один вид мобов.
- **Обряды с предметами**: `world/riteProps.js` (костры, алтари, костяные острова, петли), прогрев шейдеров в `loadLocation`. Материалы намеренно не dispose: иначе шейдер компилируется заново посреди боя.
- **Сундук = гроб** (`reliquary3d.js`, `coffin.glb`, `tools/pipeline/py/coffin.py`).
- **Кооп:** напарник со скелетом (`net/partnerPose.js`, `net/avatar.js`, `tools/pipeline/py/partner.py`), фаза шага по пройденной дистанции, предел 2,5×. Поза в пакете 26 байт. Подъём павшего: `RAISE` в `balance.js`, `tickRaise` в `main.js`, сообщения `dead` (с координатами тела) и `raise`.
- **Удар по игроку:** `hud.struck(angle)` — мазок у края экрана. Когти на весь экран пользователь забраковал, не возвращать.
- **Не читать `clientWidth` в кадре:** это пересчёт вёрстки всего HUD (+0,5 мс). Ширина через ResizeObserver.
- Тесты: `tests/softlock.mjs` теперь проверяет призывателя, пресс, слияние, корону, все знамения и все поручения; `tests/coop.mjs` проверяет подъём и анимацию напарника. Порт сигналинга зависит от PID: два прогона на одной машине не мешают друг другу.

## 9. История версий (кратко)
- 0.1–0.10: управление, арена, оружие + сундук 777, колокол + 10 боссов, кооп (0.7), инвентарь/реликвии/святилища (0.8), клинки, Blender-пушки Victoria/SAYONARA.
- 0.10.1–0.10.2: фиксы стрельбы (крупнее, трассер из дула через NDC, отдача пружиной с капом скорости, подъём −25%), коса/lunge/heavy удалены, HP-бары только у боссов, орбы −30%, сундук «оружие первым без дублей».
- 0.11.0 «flesh»: ассеты вынесены из HTML, прелоадер + кэш, Graphics-пресеты (`src/core/gfx.js`, Low/Medium/High/Ultra/Custom, автодетект), FPS-счётчик, Credits, первый скин-моб (гуль).
- 0.11.1 «brutes»: джаггернаут/чемпион, распыл при смерти в воздухе.
- 0.12.0 «horde»: все обычные мобы — модели, LOD, общий шейдер.
- 0.13.0 «sovereigns»: боссы-модели, HUD v2, интро босса.
- 0.14.0 «reliquary»: HUD v3; маги анимированы (фикс слота), танки доигрывают замах, великаны без телепортов, смерти мутантов, взрыв камикадзе, боссы ходят, паук выталкивает, узоры по классам.

- 0.15: HUD-v3 меню, 2 новые локации, боссы на моделях, руки по поверхности оружия.
- 0.18.0 «pactum»: пачки боссов, большие атаки, обряды, поручения, модификаторы, призыватель, новый HP-бар, графика для телефонов.
- 0.16.0 «covenants»: 8 оружий, особенности, ковенанты/знамения/обеты/подвиги, переделка всех карт, 7-я локация, анимации клинков.

## 10. Открытый фидбек пользователя (не закрыто)
- **Боссы «ходят истуканом/летают»** — частично починено в 0.14 (ходьба по смещению), но анимаций приёмов у многих мало, Herald только idle. Проверить каждого в игре.
- **Нет уникальности:** мобы/боссы = перекрашенные одни и те же модели. Нужны свои детали (п. 11.3).
- «Ты или с 1 пака берёшь всё, или не переносишь анимации с других» → активнее комбинировать клипы из разных паков под каждого (ретаргет на нужный скелет, если надо).
- Призрак (wraith) — «летает пугало», анимаций мало.
- Не проверено глазами после 0.14: джаггернаут после приглушения узоров, филигрань рыцаря, узоры на боссах, интро в коопе у второго игрока, HUD на экранах <1280 px.
- Чек-лист прошлых версий: скольжение ног (беса/щитоносца), мобы почти чёрные под тёмным светом, жрец похож на воительницу, FPS в толпе, тряска интро.

## 11. ПЛАН — что делать дальше (по порядку)
1. **Разобрать новые ассеты (пользователь прервал «Стой», ничего не скачано):**
   - `assets-6`: `Zombie+Monster+package.rar` **1.35 ГБ** — пользователь сказал «идеально подойдёт для босса».
   - `assets-7` (19 файлов): `animation+fbx.1.zip` 24M, `animation+fbx.zip` 5M, `Animation+Idle.rar` 8M, `animation+pack.rar` 29M, `Base+mesh+FBX.zip`, `demon+Base+mesh.fbx`, `Demon.fbx`, `Demon_apose_clean.fbx`, `demow40k+maya.fbx`, `fbx_blend_textures.rar` 189M, `four+hands+monster+real+size.fbx`, `Halloween_Ghost.fbx.zip` 10M, `helish+dog+3dmax.fbx`, `Monster+UE.fbx`, `Monster1_Demo.fbx`, `MonsterUproject.zip` 275M, `Monster_Demo.zip` 192M, `Sword.fbx`, `texture.zip` 136M.
   - Задача: найти модели/анимации для существующих мобов и боссов (особенно Herald, wraith — Halloween_Ghost?, Moths/Choir/Wyrm, демоны → боссы/элита, адская собака → новый быстрый моб). Лишних мобов с нормальными анимациями — можно добавлять в игру как новые типы (статы в `src/data/enemies.js`, спавн в director). Анимации не урезать. Дописать `ASSETS.md` («Партия 3»).
   - Качать в scratchpad, каждую распаковку — в свою пустую папку; диска ~50 ГБ.
2. **Анимации:** у каждого моба/босса полный набор (idle, walk/run, 2–3 атаки, hit, death) из РАЗНЫХ источников. Herald и wraith — в первую очередь. Если клипов нет — Mixamo (пользователь может залить туда модель).
3. **Уникальные детали на кость** (рога, нимбы, цепи, колокола у Bellwarden, свечи у Bishop, шипы, черепа, клетка, капюшоны): маленькая геометрия, жёстко привязанная к одной кости (`skinIndex`/`skinWeight` = 1 кость), вершины в rest-pose пространстве (`inverse(norm·meshWorld)`), отдельные группы материалов (железо/кость/свечение). Каждому типу — своё. Щитоносцу — настоящий щит.
4. Механический паук (Iron Stalker, 10/14 текстур) — отдельный босс. Модели для Moths/Choir/Wyrm.
5. **Этап 4 VFX:** брызги крови/искры/вспышки вместо «расходящихся волн»; карта-миньон — глаз вместо синей тучки (варианты: вертикальный зрачок, мутный, тёмно-кровавый).
6. **Этап 5 огнестрел:** перепил всех пушек (нуар + фэнтези, Apex-подача, руки fps-arms с анимациями из ассетов). Сначала ОДИН прототип Victoria → одобрение → остальные. Гравировки сохранить. Кандидаты моделей — ASSETS.md.
7. **Этап 6 клинки:** новые анимации (Dark Messiah/Chivalry/Dying Light), без отскока от брони, не «тычок палочкой», клинок в кадре. Скины из ассетов (ASSETS.md).
8. **Этап 7 карты:** больше 80 м (half=80 сейчас), рельеф (карнизы, ступени, неровный пол), киты из ассетов (церковь с витражами, склеп St Pancras, тронный зал инквизитора, modular-dungeon). Сканы прореживать + простая коллизия. Зелёную карту (отражения) не сломать.
9. **Этап 8:** главное меню/титул в стиле HUD v3 (Cinzel/Cormorant, кровь+золото).
- Хвосты: камера внутри толпы после дэш-удара; мёртвый путь `kind==='blade'` в viewmodelLayer.js.

## v0.21 «black iron» — оружие переделано
- **Модели** собраны из ганов пользователя (релиз `assets-1`): `tools/pipeline/py/noir_gun.py` (конвертер) + `noir_guns_cfg.py` (что откуда, перекраска, доп. детали) → `tools/pipeline/gt/gunpack.mjs` (сжатие; **позиции не квантовать и пустые узлы не выкидывать**, иначе едут оси курков и пропадает `muzzle`). Новые: `vesper` (MP5), `absolver` (ACR), `reaper` (коса).
- **Отделка** `combat/vmNoir.js`: потёртости, царапины, грязь и кровь процедурно поверх любого материала; крови больше после убийств (`bloodyKill`).
- **Суставы рук** (`combat/armFit.js`): предплечье ищется по цене (пределы запястья, поворот ладони, локоть ниже и снаружи, рукав мимо глаза и второй руки), быстро крутиться не может.
  Ключи взмахов подогнаны заранее: `melee/solved.js` ГЕНЕРИРУЕТСЯ. Поменял `SHAPES`/`SPEC` в `melee/anim.js` → `node tools/swing-solve.mjs [id…] [shape=a,b]` (по одному процессу!), тест напомнит.
  Проверка: `node tools/arms-audit.mjs [id…]` меряет каждый кадр каждого действия и печатает невозможные позы; `ONLY=fin STRIPS=папка VIEWS=fp,side` снимает ленты кадров, `HZ=60`, `PLACE='{"dual":{"x":5}}'`.
- **Парное оружие:** свой набор `settings.vm.dual`; `x` это не сдвиг, а расстояние между руками, поэтому перекосить пару нельзя. Обычный сдвиг стволов и клинков на пары не действует.
- **Руки:** ориентиры в `tools/arms-fingers.mjs` HINT → `arms-apply.mjs` → `arms-check.mjs` (проникновение < 1 мм). `JSON=имя` позволяет считать параллельно.
- **Эффекты клинков** `melee/worldFx.js`: только объёмные дуги, стены и лужи крови (`fx.im`), плоских линий и крестов нет. След клинка — рваная кровавая лента (`melee/anim.js` trailFS).

## v0.22 «danse macabre» — анимации боссов
- **Ритм:** `src/enemies/bossPose.js` (чистая логика, тест `bosspose.test.js`). Кадр удара клипа ставится на момент урона. `['a','b']` — серия, свой взмах на каждый удар; `{c,h:[a,b],out}` — держит позу и бьёт на выпуске. `turn` — поза перехода во 2 фазу.
- **Клипы:** у каждого босса свой герой Paragon: Gideon→bishop, Muriel→choir, Morigesh→verdigris, Kwang→bellwarden, Narbash→penitent, Kallari→unlit, FengMao→herald. Пересборка: `tools/blender/rebuild_bosses.sh` (retarget.py: FINGERS, LIMB, STAFF) → `tools/pipeline/gt/injectclips.mjs`. matriarch, stalker, moths на родных клипах, wyrm см. v0.23.
- **Грабли:** GLB писать с `VertexLayout.SEPARATE`: игра читает attribute.array напрямую, чередующийся буфер рвёт меш в лоскуты. Запечённые клипы общие на GLB: нужен union по всем типам.
- **Ткань:** `drape()/skirt()` в `mobDetails.js`, вес на несколько костей; материалы `D_robe*` получают тёмную изнанку (uCloth).
- **Плёнки:** `MOVES=all PHASE=1|2 OUT=... node tools/preview-skinned.mjs '^boss_(bishop)$'`; в игре `tools/shot-boss.mjs <index>`.
- **Колокол:** свой материал `bellMaterial()` в `bossMeshesA.js` (бронза, дуб, кровь) вместо общего с лиловым контуром.

## v0.23 «ossuary» — костяной червь заново
- **Модель:** `tools/pipeline/py/wyrm.py` (SDF → marching cubes → децимация, AO в цветах вершин) → `src/assets/mobs/wyrm.glb`: head, jaw, vert, rib.
- **Рендер:** `src/enemies/wyrm.js`. Сплайн через голову и 9 капсул; позвонки и рёбра инстансами, жила перестраивается каждый кадр. Рёбра шагают от пройденного пути. `slams()` — моменты ударов головой, `rear()` — подъём. Камни и бугор, рассыпание при смерти там же.
- **AI** (`bossAI.js`): голова рулит (`b.hd`), боком не ходит; `emerge` — появление из пола; `burrow` под полом кружит, чтобы втянуть всё тело; след `b.trail` растёт по пути, а не по времени.
- **Плёнка:** `node tools/preview-wyrm.mjs out.png '[["burrow",1,4.4]]'`. Тест: `wyrm.test.js`.

## v0.24 «signatures» — подписные стволы и правки по тесту
- **Victoria и SAYONARA** — личные стволы пользователя и его девушки. Детали: `extra_victoria` / `extra_sayonara` в `noir_guns_cfg.py` (розы, крылья, корона с 8 рубинами `gem0..7`; паучьи лилии, клинок, колокольчик `swing`). Рубины считают выстрелы до VERDICT (`viewmodelLayer.js`, `st.gem`).
- **Портрет ствола без рук:** `node tools/gun-beauty.mjs <id>`. `tools/shot-vm-ingame.mjs` теперь снимает спокойный хват (`INSPECT=1` — показ при первом доставании).
- **Грабли:** gunpack склеивает материалы с одинаковыми свойствами, имя не смотрит. Поэтому `named()` даёт каждому свой цвет, иначе всё становится `iron` (так было с rail, censer, crossbow, organ, reaper в 0.21–0.23).
- **Отделка:** на стволах крови и ржавчины нет (просьба пользователя), на клинках осталась.
- **Огнемёт удалён** (`flamer`), старые сохранения чистит `unpackRun`.
- **Баланс:** `BELL.packHp` 0.7 / 0.65 / 0.6; `DIRECTOR.perPlace` +6% мобов за каждую новую карту; Blood Tithe 60 с.
- **Эффекты** (`impacts.js`): шар, внутри которого камера, почти прозрачен (`vF`).
- **Кандидаты в боссы** из `assets-1`/`assets-7`, никем не заняты: Demon.usdz (рогатый зверь, 626k), black-demon.zip (816k), four+hands+monster (51k), demon+Base+mesh (21k, 152 кости), Vampire_Encounter.usdz (дама в вуали, 514k), Scary_ominus_vampire (617k), vampire-set (16k), blood-demon (28k).

## v0.25 «black mass» — хоррор, 8-я карта, пачки боссов
- **Тон по словам пользователя:** кровавый хоррор с элементами нуара и слэшера. «Безумие, а не фото на паспорт»: в артах поза, гримаса, рывок, кровь.
- **Последняя карта:** The Violet Coven (`world/loc/coven.js`), 4 Колокола по 2/4/6/8 боссов (`BELL.pack`). Правило привязано к ПОСЛЕДНЕЙ в `LOCATIONS`. В толпе (`bossCtx.waits/busy/others`): двое давят, остальные держат кольцо, бьют одновременно не больше трёх, друг в друга не влезают.
- **Боссы:** stag, widow, sixfold (`enemies/newBosses.js`, `newBossSkins.js`, `py/sculpt_*.py`). Новые добавлять в конец списка: сейвы и кооп хранят номер.
- **Катсцены:** `ui/arrival.js` (полёт камеры), `ui/bossFace.js` + `data/bossLines.js`, `ui/deathMaw.js`. Под автоматикой (`navigator.webdriver`) выключены, тест включает их `window.__scenes = true`.
- **Арты лиц:** `py/boss_face.py` (поза из анимации босса, голова возвращается на место замера, рвётся рот, брызги) → `py/face_post.py`. Маска: `py/grin_mask.py` (calm, grin, `gape`) → `grin_post.py`. Рама 777: `tools/glb2obj.mjs` → `py/reliquary.py` → `reliquary_post.py`.
- **Отвергнуто пользователем:** маска в 777; лицо маски, растянутое вдвое; «лям зубов» в глотке (внутри должна быть просто чернота); контур маски без деталей.
- **Ухмыляющаяся маска:** `progression/wager.js`, замер сложности ботом `node tools/wager-sim.mjs 12`. Бот не уворачивается по-человечески, это нижняя граница.
- **Призыватель** теперь поддержка: кап глаз `MINION.cap`, вес карт `STYLE_WEIGHT`.
- **Меню:** `ui/menuFace.js` (лицо в темноте за меню).

## v0.26 «the full table» — все новые боссы
- Ещё 7 боссов (count, horn, wing, duke, clutch, hunter, tyrant), всего 21. Индексы 11–20 новые, порядок не менять. Пересборка моделей: `tools/pipeline/rebuild_sculpts.sh` (целиком не прогонялся).
- Обычный забег: карты 1–7 дают боссов 0–6, Ковен (2+4+6+8 = 20) показывает всех остальных.
- Лица: `F` в `py/boss_face.py`, `off=(...)` прячет меши (глаза, вуаль). Катсцены отсчитывают настоящее время, иначе на слабых устройствах после CSS-анимации висит чёрный экран.
- Не проверено: баланс новых боссов на ощупь, FPS телефона в бою с 8 боссами (≈343 тыс. треугольников).

## v0.27 «the hostess» — правки по тесту, хозяйка игры
- **Лор:** Маска хозяйка игры. Она звонит в Колокол, рассаживает гостей и ест проигравших. Её реплика есть у каждой карты (`mask` в `world/locations.js`, показывает `ui/arrival.js`), в 777, в конце круга и на смерти. Новые тексты про неё держать в этом тоне. Она же иконка приложения (`assets/icon-*.png`).
- **Тела-части** (певицы Хора, позвонки червя): `mobs.update` убивает `m.part`, если хозяин мёртв. Раньше Колокол забывал босса раньше, чем убирал части.
- **Сцены:** лицо босса 5,2 с, приход маски 6,2 с, уход 5,4 с (`wagerUi.leave`: захлопывает пасть и говорит). После сцены классы снимаются: CSS-анимация иначе проигрывается заново при каждом показе #hud, так маска и вылезала после лица босса.
- **Зависание после зимней карты НЕ воспроизведено** (117 переходов без ошибок). Подстелено: `core/loop.js` продолжает кадры после исключения и пишет ошибку на экран и в localStorage `sayo-last-error`; ожидание прогрева и декодирования картинок ограничено по времени; портал не ставится на крышу. Главный подозреваемый: память телефона.
- **Боссы по требованию:** при `GFX.texMax < 2048` `skinned.want(ids)` держит только живых и следующих по очереди (`wantBosses` в main.js), остальное выгружается вместе с текстурами. На ПК грузятся все.
- **777:** `tools/pipeline/py/reliquary.py` (рама с руками, надпись, 4 знака) → `reliquary_post.py`. Шрифт Eater (OFL) = `GORE` в `ui/fonts.js`, только для крупных заголовков. Маски и цветного свечения за знаками там нет, так просил пользователь.

## v0.28 «the armoury» — у каждого ствола своя сборка
- **Узы** (`progression/bonds.js`): `BONDS[id] = { f: семья, t: [3 карты, 5 карт] }`, `give` поверх полей из `data/weapons.js`. Ствол в руках берётся только через `weaponOf(run)` → `forge(run, id)` (узы + закалка, кэш, у результата есть `id`). Таблицу `WEAPONS` не менять на лету. Кровь и Выводок намеренно слабее остальных: на них был неубиваемый билд пользователя.
- **Закалка:** `run.bossDmg` копит урон по боссу за ствол, `temper(run)` после победы поднимает лучший на тир (`temperMul`). Сохраняется в `run.temper`.
- **Реликварий** чаще даёт оружие семей, чьи карты уже есть (`affinity`).
- **Видно игроку:** строка STRENGTHENS / AWAKENS на карте (`cards.arms` = loadout), семья и кружки в инвентаре, `+N` закалки, подсказка в 777, баннер ковенанта.
- **11 новых стволов**, все в слоте 3: midwife (MP40), sunday (Thompson), widow (M4A1), locust (G32), butcher (дробовик с бензопилой), martyr (мушкет), pallbearer (VXR), digger (Rhino), autodafe (Tommy), stormcrow (M254), doomsday (ракетница). Конфиги и украшения (`extra_<id>`, `skull`, `thorns`, `crown`, `engrave`) в `noir_guns_cfg.py`. `place` в конфиге ставит деталь, лежащую рядом со стволом; `wide` расширяет плоскую модель. Череп: `node tools/glb2obj.mjs src/assets/env/skull.glb <root>/skull.obj`.
- **Не взяты** halobr, halorail, sombra: узнаваемые чужие игры.
- **Новый ствол регистрировать:** weapons.js (WEAPONS, TIER_POOL, TRAIT), bonds.js, vmGlb.js, viewmodelLayer.js FEEL, viewmodels.js GUN_POSE + ARSENAL_GUNS, vmArms.js (arms-fingers → arms-apply → arms-check), hudArt.js + tools/icons.mjs + icons_outline.py, codex-ru.mjs (RU_WEAPONS, RU_BONDS), arsenal-live.mjs. Тест `bonds.test.js` ругается на забытое.
- Не проверено: баланс уз и закалки на ощупь.

## v0.29 «flayed» — карточки в хорроре и проверка всего кода
- **Карточки** (`ui/cardsUi.js`): содранная кожа на раме из костей, 5 рам по редкости: white кости, blue череп, purple череп и шипы, gold позолота и рога, cursed (и сделки Маски) чёрные кости и мёртвые руки. Рендер: `reliquary.py objdir arms.glb Eater.ttf out 40 card1 … card5`, потом `cards_post.py out src/assets/faces`. Картинка 3.1 × 4.6 вокруг карты 2.35 × 3.4, те же числа в CSS (`::before`). Имена и заголовок шрифтом Eater, цвет редкости в глазах черепа, подписи и цифрах.
- **Бот** `tests/soak.mjs <доля> <из> [секунд]`: случайные билды, все карты и боссы, ищет ошибки, NaN, выход за карту, вечные экраны, рост памяти. Полный круг: доли 0…7 из 8, по две сразу.
- **Починено:** ссылка-приглашение `?join=КОД` никогда не обрабатывалась (теперь первое нажатие ведёт в лобби, проверяет `coop.mjs`); битые настройки или закрытое хранилище не давали игре запуститься (`readJson`); убийства сбивали откат реликвии до нуля (`shaveRelic`: не ниже 30% базы); закалка считала урон сверх HP босса.
- Утечек нет: число текстур выходит на полку после первой загрузки всего.

### v0.29.1 — закалка порезана, карты в коопе без паузы
- **Закалка** (`TEMPER` в `bonds.js`): раньше каждый босс поднимал ствол на целый тир, враги умирали с тычка. Теперь каждый второй босс, максимум 3 раза, шаг +25% (T1, T2), +15% (T3), +8% (T4). Старые сейвы упираются в тот же потолок.
- **Кооп:** выбор карты (уровень, дань босса, обет) не останавливает мир (`pickingLive`, `setBusy('cards')`). Выбирающий неуязвим, его HP не падает ни от чего, и ещё `SAFE_AFTER` = 1 с после выбора. Портал ждёт, пока напарник выберет. Сундуки, 777, инвентарь, пауза и сделка Маски по-прежнему останавливают обоих. В одиночку пауза на картах осталась.
- **v0.29.2:** после любой другой паузы (сундук, 777, инвентарь, меню, Маска, загрузка карты) та же секунда щита `safeT`, в коопе у обоих. Удар, посланный по сети до остановки мира, больше не бьёт того, кто уже на паузе (`hurtLocal`).
- **v0.29.4, у каждой карты свой Колокол:** `src/enemies/bellLooks.js` (палитра, свет, «одежда» колокола и рамы), строит `buildBell(id)`, меняет `bossRender.setPlace(id)` в `loadLocation`. Новая карта = новая запись в `BELL_LOOKS` (юнит-тест следит). Без записи берётся монастырский. Снимки карт и колоколов без HUD: `tools/shot-bells.mjs`.
- **Книги:** `books/last-bell-codex.pdf` (все числа с картинками) и `books/last-bell-lore-1.pdf` + `LORE-1.md` (первая глава лора). Лор живёт в `books/src/lore1.mjs`, перепечатать: `node tools/make-codex.mjs`, `node books/src/mk.mjs`, `python -I books/src/bed.py FILES`. Канон: восемь колоколов = восемь отслоившихся миров, хозяйка одна (Маска); VICTORIA отлита глухой дочерью литейщика из последнего колокола, SAYONARA её подруге Сайо; одна из двоих теперь носит маску, кто именно, не раскрывать.
- **v0.29.3, пауз в коопе НЕТ вообще** (это отменяет всё про общую паузу выше): `openLive()` = меню, настройки, инвентарь, 777, карты; мир идёт, открывший стоит неуязвимый (`safeT`) и ещё 1 с после. `partnerBusy` удалён, есть `remote.picking` (карты/777, портал ждёт) и `remote.away` (меню/инвентарь, подпись AWAY). Хост в свёрнутой вкладке крутит мир воркером (`loop.pump`), гость без снапшотов дольше 1.2 с неуязвим. В одиночке пауза как была.
- **Краш гостя на боссах:** `plainHazard` превращал массивы в объекты, у атаки `canon` (нова, `safe`) гость ловил `safe is not iterable` каждый кадр и не видел светлых кругов. Функция теперь в `hazards.js`, тест `tests/unit/hazard-net.test.js`.
- **777:** одно нажатие любой кнопки закрывает целиком, приз пишется баннером. Картинки декодируются заранее, фильтры blur/drop-shadow/blend сняты, текстуры приза грузятся по одной (`vm.warmUp`), ствол меняется после закрытия.
- `node tests/soak-coop.mjs [шард] [всего] [сек]`: хост и гость против всех боссов, все атаки обеих фаз, все карты.
- Гринд, гача, косметика: пользователь обсуждает с девушкой, НЕ вводить без его слова.

### v0.30.0 — броня («the hide»)
- **`src/combat/armor.js`**: `m.arm` (родная), `m.flay` (доля, снятая первым порезом, берётся максимум, НЕ складывается), `m.torn` (содрано пулями). Урон ×100/(100+A), пол −25. Числа в `ARMOR` (balance.js), снимается в `damageMob`, считается в `absorb(m, dmg, src, pen)`.
- **Стойкость босса** теперь `refillFort(m, dt, run, n)`: `BOSS_FORT.minT` по сложности, голый босс отдаёт HP в 1,6 раза быстрее, в пачке бой короче. Во второй фазе лопается 40% остатка брони.
- **Семья Rust**: coffinnail, firstcut, judas, leper, bonesaw, dirge, carcass + проклятая `naked`, союз Skinned Alive. К ней перешли Absolver, rifle, crossbow, harpoon (у них `tear` / `pen` в дарах).
- **Кооп:** гость шлёт сырой урон + tear/flay/pen (`d`), хост снимает броню у себя, остаток на боссах едет в `bell.hides`.
- **`node tools/balance.mjs <vigil|requiem|damnation> [сиды]`**: честные забеги пяти манер (сильнейший, разумный, клинок, случайный, слабейший) против 14 боссов настоящим боевым кодом. Итог на Requiem: сильнейший ~60 с на босса (было 30), случайный 65–85, Damnation ~90, Vigil ~30.

## v0.31.0 «the open eye» — модели перед скинами
- **Victoria:** крыльев нет, вместо розы на щеке живой глаз. GLB держит гнездо (`living_eye` в `noir_guns_cfg.py`): пустышки `eye0/1`, веки `lidu*/lidd*` смоделированы ЗАКРЫТЫМИ (петля вдоль ствола), `tear*`. Яблоко, взгляд, моргание, зрачок, слёзы: `src/combat/vmEye.js` (вызов из `viewmodelLayer.js`, `st.verdictT`). По крышке хребет.
- **Hexnail** новый: база «Monster Hunter's .666» (jeandiz, CC BY, есть в титрах) из Objaverse, гвозди `coffin_nail`. **Corvid Rings**: ножи вместо лепестков. **Carillon** чёрный, зубы в раструбе. **Rattler** скелет змеи, **Longinus** рёбра, **Vesper** свечи и чётки, **Runebreaker** перекрашен (`rune_paint.py` + `gt/repaint.mjs`).
- Плотность при упаковке: victoria 0.55, rail 0.55, smg 0.4 (ratio у gunpack). Objaverse качается с huggingface (metadata/000-NNN.json.gz, glbs/000-NNN/uid.glb), брать только by/cc0 и писать автора в титры.
- **Боссы в крови:** `src/enemies/gore.js` (`GORE[id] = [кровь, грязь, раны, seed, контур]`), слой считается по позе покоя, на Plain-графике без ран. Портреты всех: `node tools/boss-portraits.mjs`.
- Кооп-тест под нагрузкой: браузер теряет захват мыши и игра уходит в паузу, теперь тест сам выходит из неё (`__keepPause`).

## v0.31.1 — Victoria кормится серией попаданий (идея Вики)
`src/combat/judge.js`: `run.streak` = попадания подряд (потолок 30), урон ×0.15→×1.4, промах делит серию пополам, каждая обойма (50) начинает с нуля, край босса не растит и не рвёт, до серии 8 VERDICT молчит. Серия и множитель под прицелом, глаз на стволе скучает при малой серии и звереет при большой. Любому стволу включается флагом `judge: true`.
**SAYONARA = дуэль** (SaYonara — ник пользователя, парень: в текстах ОН, не "она"; VICTORIA — она) (`judge.js DUEL`, флаг `duel: true`): в тело ×0.18, голова (верхние 24% тела) +1 лепесток, промах −2, последний патрон барабана (30, свой счётчик `run.duelN`) бьёт ×0.7 за лепесток (до ×10.5) и обнуляет. Лепестки под прицелом.

## Темно, а не ярко (слово пользователя: вспышки режут глаза)
Всё, что рисуется светом, идёт через `src/combat/dusk.js` (потолок яркости, белое и кремовое становится углём), смешивание «экран» вместо сложения. Новые эффекты только так. Мерить: `node tools/glare.mjs <папка> <стволы…>`, доля почти белых пикселей должна быть около нуля. Было у Twin Fangs 5.7%, у Victoria 6.6%.

## Боссы и стены
`bossAI.js barrier()` стоит после каждого шага любого босса (кроме червя под полом): что бы ни двигало тело, в камень оно не войдёт. Упёрся в колонну, обходит (`b.around`), рывок об неё обрывается. Тест `barrier.test.js` гоняет всех 21.

Декорации без барьера ищет `node tools/barriers.mjs 0 1` (по 1-2 карты, память): видимая геометрия на высоте груди против коллайдеров. Полоски толщиной 0.3 это лицо стен, норма.

Колокол и Trials: вызов конкретного босса это `bell.trial` (один, не идёт в счёт карты, метка снимается с его смертью), "Ring the Bell" это настоящий колокол с пачкой. Скан `oakBare` стоит на тонком корешке, поэтому топится на 1.15 м.
`tests/save.mjs` гонять ОДИН и с лимитом 170 с.

## Мозги боссов (`bossMind.js`)
Жалоба Вики: "они рил стоят кастуют, я туда-сюда, доджу". Теперь каждый босс: ходит во время каста (`WALK_CAST`), бьёт на упреждение (`LEAD`, шанс и длина на каждый приём, так что и бег, и остановка рискованны), подкидывает быстрые удары (`press`), наказывает рывок, во 2-й фазе отскакивает (`slip`). Всё по сложности в `MIND`. Приёмы с безопасным местом (клетка, круг, дверь) НЕ упреждают. Приёмы видят игрока через `aim` (подмена `ctx.player` на время вызова). В пачке больше двух боссов быстрые удары выключены. Попаданий в минуту по бегущему: было 9.5 на любой сложности, стало 10.7 / 14.4 / 18.3 (vigil / requiem / grave), тест `bossmind.test.js`.

## Триалс
`run.tested` ставит `markTested()` при первом использовании, в коопе у обоих; `counts(run)` в `deeds.js` обязаны спрашивать все будущие награды (монеты, души, задания). Манекен `src/world/dummy.js`, счётчик `progression/meter.js`, выбор стволов и карт `src/ui/trialsUi.js`.
- **Сложности ×5 Perdition и ×8 Open Grave** (`balance.js DIFFICULTIES`, броня ×2/×2.4, `BOSS_FORT.minT` 290/340). Прогон `node tools/balance.mjs grave 3`: сильный билд бьёт босса ~127 с, вменяемый ~131 с; к середине забега один удар босса почти смертелен.

## v0.32.0 «the table is set» — два слота и экономика
- `progression/wallet.js`: души с каждого убитого, монеты с боссов (1/3/10/15/20/25/30/40 по картам), кейс оружия без дублей, прямая покупка втрое дороже. Ключ `lastbell.wallet.v1`, входит в бэкап профиля. Всё спрашивает `counts(run)`: Trials не платит.
- Оружие берут ДО забега, поэтому стволы «просыпаются»: `WAKE`/`wakeMul(tier, stage)` в `bonds.js`, первые 4 босса усиливают любой ствол, лучший тир сильнее стартового примерно на треть.
- 777 в забеге: карта, ствол взаймы до конца забега или реликвия (`reel` в `reliquary.js`).
- Экран: `ui/tableUi.js` (DOM) поверх `ui/showcase.js` (своя 3D-сцена, мир под ней не рисуется), лента кейса `ui/reelUi.js` общая, пригодится скинам.
- Грабли: из боя в `title` FSM пускает только через `pause`; тесты, которые открывают стол, обязаны это помнить.

## v0.33.0 «one more» — игровой зал и скины
- `ui/hallUi.js` (меню → One More, отдельно от арсенала): девять ящиков в ряд (`ui/caskets.js`, у каждой карты свой, открывается по-своему), железный за души даёт ствол, остальные за монеты дают скины. Режимы: browse / inside / spin / look / ten. Гроб 777 живёт только в забеге. Маски в зале нет (слово пользователя).
- `ui/showcase.js`: сцена зала. Стена с рисунками (с 0.39 `wall_<place>.webp`, шейдер дрожащей линии), `row/burst/shut/tension/tone/drag/zoom/show(id, from, skin)`.
- `ui/reelUi.js`: бирки на проволоке мимо костяного крюка. Только transform, экран не читаем. Редкие бирки запечатаны до показа.
- Скины: `progression/skins.js` (список, шансы, гарантии), `combat/vmSkin.js` (триплан по рельефу, `dress`, `reliefTexture`, `feedSkin`), `vm.skins(fn)`/`vm.redress()`. Рельефы `tools/skins/relief.mjs` + `pack.py`, картинки `tools/skins/thumbs.mjs` + `thumbs.py` → `t_<place>.webp` (столбцы bare/a/b/c/g/x). После правки цвета скина картинки переснять.
- Грабли: `showcase` создаётся раньше `wallet`, поэтому `vm.skins` висит после `loadWallet`; рельеф грузится лениво, без прогрева первый ствол карты чёрный.

## v0.34.0 «gilded» — 16 золочёных скинов
- На стволе растут предметы: `combat/vmGrowth.js` (рецепты wax/bone/eyes/ice/root/forge/nails/faces), место ищется лучом по модели `at(t, angle)`: t 0 затвор … 1 дуло, угол 0 верх, ±90 бока, 180 низ. Один материал на всё, часы общие в `vmTime.js`. Скульптуры `assets/skins/kit.glb` из `tools/skins/growkit.py`.
- Параметры каждого скина в `GILDED` (`progression/skins.js`). У дула от первого лица почти ничего не видно, поэтому главное ставить на t 0.05..0.35, угол −20..−65.
- Рельеф гаснет там, где ложится мельче пикселя (`far` в `vmSkin.js`), иначе рябит.
- Картинки только золота: `node tools/skins/thumbs.mjs <папка> all g`, потом `thumbs.py`.
- `setViewOffset` зала берёт ширину с учётом пропорций: в 0.33.0 всё в зале было сплющено.

## v0.35.0 «condemned» — семь Смертников
- `combat/vmCondemned.js` добавляет рецепты heads/spine/ribs/heart/wings/wisps/shards/crows. Движутся на видеокарте: виды hinge (петля: челюсти, рёбра, перья), heart, wisp, shard в `vmGrowth.js`. Толчок от выстрела и удара `jolt()` (`SKIN.shot`), от убийства `feedSkin()` (`SKIN.kill`).
- `combat/deathMarks.js`: что остаётся от убитых (поле `burst` скина) и свои метки попадания (`HITMARKS`, `hud.hitStyle`). Инстансы, по 48 на вид, не чаще раза в 45 мс.
- Смена: `st.wake` в `viewmodelLayer.js`, ствол выворачивается в руках 0.85 с, выстрел её обрывает.
- Голова, которую должен видеть игрок, ставится на t 0.14..0.24, угол −30..−66 и смотрит `f: [-0.62, 0.2, 0.72]` (на хозяина). Ближе к дулу её закроет прицел.

## v0.36.0 «she never looks away» — сигны Смертника
- `combat/vmSignature.js`: у двух сигн есть СУЩЕСТВО (`skin.creature`), оно живёт в сцене рук и в витрине из одной фабрики. `makeAngel` (VICTORIA.x): глаз, шесть крыльев из лезвий, железные веки, хвост из позвонков. Сидит слева на стволе (perch), серия `judged.n`: <8 отворачивается, >18 раскрывается и горит, VERDICT = взмах. `fly(sec)` взлёт к лицу (смена ствола, осмотр), `land()` по выстрелу: прицел свободен за 0.25 с. Правое крыло на насесте закрыто, иначе лезет в прицел.
- `makePair` (SAYONARA.x): половинки лица на двух револьверах сходятся при осмотре, кровавая нить (шаг пружины не длиннее 0.05 с, иначе взрывается), лилии раскрываются от лепестков (`SKIN.fold` = увядание, `judged.petals`).
- Осмотр в руках: **V** / D-pad вниз (`input.state.look2` → `vm.inspect()`). Выстрел обрывает.
- Виды роста fan (крыло) и petal (лилия); личные uniforms материала: `material(env, own)`.
- Смерти мобов: burst `verdict` (чёрные перья) и `petal` (лепестки), хитмаркеры в `HITMARKS`.
- Фото для полосы: `showcase.photo` сначала усаживает существо. Гравировки VICTORIA / SAYONARA проверять на превью: глаз однажды накрыл половину слова.

## v0.37.0 «somebody else's coat»: кооп и гардероб
- `progression/wardrobe.js`: 12 пальто (`c.*`) и 10 интерфейсов (`f.*`), десятый ящик зала (`vestry`, 60 монет, 90/8.5/1.5, гарантия 60). В кошельке: `ward`, `wardN`, `dress {coat, face}`.
- Поза напарника теперь 28 байт: 26 = скин (номер в `skinsOf(weapon)` + 1), 27 = пальто. Старые длины читаются. ПОРЯДОК скинов и пальто не менять, только дописывать в конец.
- `net/avatar.js`: стволы в реальном размере, длинные держит двумя руками, парные в обеих, скины видны, существо сигны упрощено. `makeAvatar(scene, true)` = только фигура, она же манекен в витрине (`showcase`, id `c.*`).
- `net/coatLook.js`: `coatable(material, body, scale)` красит ткань шейдером по атрибуту `aCoat` (1 пальто и шляпа, 0.5 ноги, 0 лицо), `wornOver` вешает вещи (клюв, нимб, крылья...). Рукава первого лица: `vm.wear(coat)`.
- `ui/hudSkins.js`: `skinCss` перекрашивает CSS интерфейса целиком ОДИН раз при надевании, в кадре не работает. Красный цвет опасности не трогает. Мотив углов рисуется SVG. Кровь: `blood.paint([5 цветов])`. Надеть всё сразу: `putOn()` в main.js.
- Картинки пальто: `node tools/skins/coats.mjs <dir>` → `coats.py <dir> src/assets/skins/t_vestry.webp`.
- hudSkins не импортирует fonts.js: тот тянет woff2, а unit-тесты идут без сборщика.

## v0.38.0 «call it by its name»: имена, взрывы, книги
- Двенадцать стволов переименованы (только `name` в `data/weapons.js`, id прежние): First Toll, Old Oath, The Woodcutter, Riptide, Blood Twins, The Doorman, Crucifier, Lightning Rod, Glutton, Bell Breaker, Evil Eye, Dies Irae.
- `impacts.js`, `ball` с w = 0: взрыв теперь копоть с тлеющими жилами. Раньше был светящийся шар с гранями на пол-экрана.
- Телефон: живой скин сигны стоит +47 тыс. треугольников и +10 вызовов к голому стволу (VICTORIA 100 → 147 тыс., мир около 161 тыс.). Резать не стали.
- Софтверный рендер в контейнере временами замирает на 5–10 с за кадр. Прежде чем винить код, мерить старую сборку в том же окне.
- Том 1 лора («Ещё разок», 15 глав) вычитан. `node books/src/mk.mjs [codex|lore]` печатает его прямо из `books/src/lore/*.md`, в «Книге мёртвых» добавлена галерея скинов и пальто. Из старого `lore1.mjs` берутся только описания колоколов.

## v0.39.0 «ten rooms» — у каждого ящика своя комната
- `ui/hallPlaces.js`: 10 комнат: стена (`assets/skins/wall_<place>.webp`, рисует `tools/skins/walls.py`: красный канал = мел, зелёный = что горит, синий = насколько качается), пол (canvas), свет, воздух, `mv` = как рисунок двигается. `showcase.rooms()` смешивает две соседние комнаты, пока идёшь между ящиками (шаг `STEP` 4.6).
- `ui/hallTheme.js`: рамка кнопок (border-image из SVG; svg обязан иметь width/height 60, иначе нарезка едет), стрелки, метки вместо точек, форма бирки, указатель рулетки. `#hall[data-b=…]` включает тему.
- `ui/reelUi.js`: у каждого ящика своя машина (`MOVE` + row / col / hoist): провод с бирками, лифт из крипты, барабан ниш, роза-колесо, карты подо льдом, верёвки, цепная таль рывками, перелистывание страниц, вращающаяся сцена, вешала. Общее у всех одно число `p`; результат решён до старта.
- `ui/caskets.js`: ящики собраны из геометрии (черепа, лица, руки из `kit.glb`), принтов на них больше нет.
- SAYONARA.x переделана (`tools/skins/oni.py` → `oni.glb`, `vmSignature.makePair`): демон, разрезанный пополам, половины сидят на пистолетах, при осмотре и победах срастаются.
- `combat/vmDraw.js`: у девяти Смертников своё доставание (`DRAW`) и редкое шевеление (`STIR`). `combat/vmHands.js` (генерит `tools/skins/hands.mjs`): капсулы рук, `vmGrowth.clearHands` не даёт наростам лезть сквозь пальцы и рукав. Менял хват или наросты → перегенерить `hands.mjs`.
- `vmSkin.js`: у Stained и Carved принт сшит из повёрнутых лоскутов (`sewn`, одно чтение текстуры); ничего не светится, пока текстура не загрузилась (`uSkOn`).
- Trials → Skins: любой скин на ствол в руках (`trySkin` в main.js), только в незачётном забеге, в кошелёк не пишется.

## v0.40.0 «they come out» — дорогие анимации Смертников
- Баг: `doEquip` снимал со сцены `cur.soul.root` и не вешал обратно (`dressUp` выходит раньше, скин тот же). После смены ствола у SAYONARA пропадал демон, у VICTORIA ангел. Проверка в `tests/softlock.mjs`.
- `combat/vmFamiliars.js`: сцена у семи остальных (`SHOW[gun]`): колокола и звонарь, три голодных черепа, горящие колёса с глазами, затмение из осколков, вороны, сердце на цепях, руки с короной. Интерфейс как у существ сигн (`fly / land / update`). Актёры вылетают из `SEAT` (координаты ствола), сцена = `hover`. `piece` хранит меш в 1/10 размера: грязь в шейдере считается в метрах, иначе полосы.
- Осмотр (V) и первое доставание: полный рост перед лицом. Смена ствола: последняя треть сцены, меньше и левее, прицел открыт. Выстрел отправляет всё домой.
- VICTORIA.x на стволе живая: смотрит на тебя, отводит взгляд, моргает, раз в 8–15 с взлетает (`S.peek`), горит от убийств. SAYONARA.x: половинки болтают (`S.talk`) и смеются над трупами.
- `vm.foresee(ids, renderer)`: существа строятся в начале забега, а не посреди драки (50–135 мс в контейнере). `few` (частицы < 0.6) = меньше актёров.

## v0.41.0 «who drew this» — стены зала
- Каждую стену рисовал один псих из игры (`BY` в `ui/hallPlaces.js`): железный ящик = двое игроков и кто-то до них; Nave = Бруно (мел, лоб), Ossuary = Wyrm / сорок утонувших (пальцами на ощупь), Cathedral = Оттон (сажа, рты зачёркнуты), Cloister = Mother of Moths, Wood = Widow (нитка), Foundry = Verdigris (улыбки в банках), Hall = Penitent (гвоздь), Coven = Count (языком), Vestry = Scarlet Fallen.
- Конвейер: `tools/skins/sitters.py` (bpy: модели игры позируют, серая глина) → `madwalls.py` + `madauthors.py` (рвут тон на штрихи рукой автора, `HAND`) → `scraps.py` (те же стены в цвете, маленькие: бирки и страница Look inside). Каналы `wall_*.webp`: R рисунок, G что горит, B лицо автора.
- `showcase.js`: `uD` = гаснет лампа (раз в 9–23 с, `dark()` для съёмки), рисунки уходят, проступает B. При рулетке (`uK`) лицо тоже проступает. Рисунок продолжается на полу. Далёкие стены выгружаются (11 МБ каждая).
- Бирки: у каждой свой кусок стены (`--sc`, `--p`), сверху знак комнаты.
- Осмотр ствола: V / крестовина вниз.
- v0.41.1: `ui/scare.js`: из браузинга кейсов, не раньше третьего затухания, шанс 22%, не чаще раза в 90 с экран чернеет целиком и вылезает автор стены (`lunge / stare / peek / nothing`, последний = пустышка). Клик или кнопка прерывает и ничего не покупает. Настройка Jump Scares, `hall.scare(kind)` для проверки.

## v0.42.0 «they found their feet» — походки и удары
- **Шаг боссов:** `tools/pipeline/py/sculpt_walk.py` (клип с `gait=dict(...)` в `sculpt_clips.py`): из трусцы Paragon строится тяжёлый шаг, подошва стоит намертво (двухкостный IK), таз приседает, удар шага идёт вверх по телу. Wing, Tyrant, Clutch, Horn, Count, Duke. Набедренные тряпки привязаны к тазу.
- **Мобы:** новые клипы собирает `tools/pipeline/gt/mixclips.mjs` по рецептам `gt/mixes/`; лишние клипы из mutant / goblin / ghost выброшены. Bloater: брюхо висит на рёбрах (`bodyMatrices`), раздувается в три приёма (`heave`). Acolyte намеренно плывёт над полом, его slip% ничего не значит. Warden: три замаха под его 1,0 с. Глаза: `eyeMoves.js`.
- **Пауки:** `cfg.tread` (matriarch, stalker): ноги ставятся IK при запекании. `cfg.alias`: тот же клип с другим моментом удара. `MANNER.hang`: choir, moths, herald висят как утопленники.
- **bossPose / drive:** взмах доигрывается после конца приёма, ноги возвращаются в клип до смены.
- **Червь:** `wyrmGait.js` (рёбра стоят на полу и переставляются), череп следит за игроком, под землёй бежит бугор, смерть с хвоста.
- **Каналы тела:** `CH = 21`, 19 = брюхо вперёд, 20 = hang.
- **Лаборатория:** новые режимы `feet`, `clips`, `speeds`, `EVAL`. `tools/floaters.mjs`: ищет висящее в воздухе.
- **Кооп:** бит `look` в позе: напарник видит, как ты осматриваешь ствол, и что из него вылезает (`avatar.js`).

## v0.43.0 «every blow has a face» — удары
- **Замах никогда не стоит:** `windUp` / `bossPose` / `drive`: тело сжимается всю дорогу, последний рывок назад быстрый, потом занос и тяжёлый возврат. Удержания (`{c,h}`) дышат. Момент удара прежний.
- **Старые боссы:** `src/enemies/forge.js`: клипы, записанные кодом, запекаются при загрузке (GLB не тронуты). На телефонах и low / medium рига орды печёт только клипы орды, босс на той же риге грузит свои при вызове.
- **Новые боссы:** `tools/pipeline/gt/strikes.mjs` + `gt/strikes/<boss>.mjs`: ключевые позы → клип 30 к/с, ноги на IK, ткань и хвосты симулируются. Шаг в `rebuild_sculpts.sh`. Тест `tests/unit/bossclips.test.js` проверяет, что каждый названный клип существует.
- **Походки:** `rig_walk.py` (k_walk, v_walk в общих knight / witch.glb, старые клипы побайтно те же), `gt/plantfeet.mjs` + `gt/plant/` для мобов.
- **Рывки:** смешивание босса раньше шагало дважды за кадр; шаг после приёма продолжается с нужной фазы; замах орды ждёт до 0,1 с, пока доиграет прошлое смешивание.
- **Wraith:** когти смыкаются в момент касания (`diveEta`).
- **Лаборатория:** `WAY=left|right|back`, `TRACE=1`, колонка `snap` в `strikes` (рывок кадра против соседей; `pop` считает и просто быстрый взмах).

## v0.44.0 «who is calling» — друзья без ссылок
- `src/net/friends.js`: у каждого постоянный код из 8 букв = id отдельного PeerJS-пира (`lastbell-v1-h-КОД`), постоянный `token` держит id за владельцем и после перезагрузки. Кто пришёл вторым, звонит первому; дальше канал живёт, пинг раз в 5 с, тишина 20 с = ушёл. Незнакомец может только попроситься (`add`). Хранилище `lastbell.friends.v1` (в бэкапе есть, «Erase Profile» его не трогает).
- Сервис стартует при запуске, только если друзья уже есть; иначе при открытии Play Together. **Старт отложен через setTimeout**: `options()` читает `coop`, который объявлен ниже по файлу.
- `summonUi.js`: плита для кода (5 букв = лобби, 8 = друг, ссылка тоже читается; ввод по `e.code`) и окно вызова. Вызов в забеге: баннер и пункт паузы `Answer` (сначала `saveRun`).
- В лобби стороны обмениваются `who` {id, name, ver}: имя, «добавить в друзья», предупреждение о разных версиях.
- Портреты: `tools/skins/summons.mjs` (рендер модели в плаще) → `summons.py` (рисует безумие, 2 кадра) → `src/assets/summons/<плащ>.webp`. Новый плащ = строка в POSE и CFG, ветка в draw() и импорт в `portraits.js`.
- `peerOptions`: добавлены публичные TURN из умолчаний PeerJS.


## v0.45.0 «the price of mercy»
- Души и монеты умножаются на сложность (`balance.js` DIFFICULTIES → `wallet.js`). Каждому игроку платят по сложности общего забега.
- `data/news.js` + `ui/newsUi.js`: патчноут один раз после обновы (`lastbell.seen.v1`); новичку не показывается. Кириллица: `cormorant-cyr*.woff2` через unicodeRange.

## v0.45.1
- `tickCombat`: `cool` не уходит ниже −dt. Раньше молчащий ствол копил долг и отдавал его пачкой в одном тике (с самой Stage 2). Сторож: `tests/unit/trigger.test.js`.

## v0.46.0 «read the bargain»
- Знаки модификаторов: `python -I tools/pipeline/py/pacts_ink.py <outdir> [id]` → `src/assets/pacts`: каждый знак это лицо из `assets/faces`, с которым что-то сделали (монеты в глазницах, гвозди, часы). Реквизит из Blender пользователь забраковал. `pactIcons.js` чистый (для node), картинки подключает `pactArt.js`.
- `PACTS.plus/minus`: строки «даёт / забирает», `pactDeal()`. Панель `side` в menus.js: наведение меняет только текст (`tell`), пустая панель скрыта; в паузе `pactsNow`.

## v0.48.0 «flesh and bone»
Руки от первого лица сделаны заново (`src/assets/weapons/arms.glb`, 84 кости). Перчаток нет (слово пользователя: «перчатки нахуй выбрось», скины на руки потом).
- **Конвейер** (`tools/pipeline/py/`, bpy + numpy): `hands_fit.py` натягивает кисть MakeHuman (CC0) на наши суставы, результат лежит в `tools/pipeline/data/hands_fit.npz`; `hands_build.py <старый arms.glb из коммита 0a3e247> <fit.npz> <префикс>` лепит и красит; `hands_glb.py -- <префикс> 9000 <out.glb>` прореживает, зеркалит и пишет GLB (рядом с префиксом нужен `<префикс>.old.glb`: тот же старый файл, из него кожа рукава).
- **Два комплекта на одном скелете**, по имени материала: `hand`, `sleeve`, `gold` (всё обычное оружие) и `bare*` (мёртвая рука для летающего меча: `bare, bare_claw, bare_gold, bare_wrap, bare_sleeve`). Включает `GRIPS[id].bare`, свечение трещин `arms.ichor`. Скин на руку в будущем = новые текстуры того же листа.
- **Скорость**: ненадетый комплект вынут из сцены (`dress` в vmArms.js), чтобы не компилировать его шейдеры зря. ВНИМАНИЕ К ЗАМЕРАМ: облачная машина через ~13 с полной нагрузки режет процессор вдвое, прежние цифры «в 4–6 раз медленнее» были в основном этим. Мерить `tools/frame-time.mjs`: короткие заходы, пауза 10 с, сравнивать быструю четверть кадров. 0.47, 0.48 и летающий меч дают одно и то же (230–234 мс на программном рендере). Настоящий телефон не мерян.
- **Кости**: `palm1..4` между запястьем и пальцами, `<палец><k>h` в каждом суставе (половина поворота + утолщение, ведёт `solve` в vmArms.js).
- **Запястье клинков**: `SLACK` (наклон в кулаке), `BEND/TURN` (кулак проворачивается вокруг рукояти, если сгиб больше 64°).
- **Проверка**: `KEEP=1 node tools/arms-fingers.mjs` пересадить хваты, `arms-apply.mjs` запечь, `arms-closeup.mjs` крупные планы, `arms-audit.mjs` суставы во всех движениях (все 30 стволов с перезарядкой: 0 нарушений на 726 проверок; у клинков остались перевороты предплечья на резких замахах).

## v0.47.0 «empty hands»
- Перезарядка: логика `combat/reload.js` (числа RELOAD, `reload`/`shells` у оружия), движения `combat/vmReload.js` (таблица RELOADS, OWN для Смертников). Смотреть покадрово: `node tools/preview-reload.mjs <outdir> id[:skin],… k,…`; `DRAW=1` вместо долей перезарядки берёт секунды осмотра, `t@n` держит серию n.
- `carried()` отдаёт место нового магазина в координатах ствола, за ним летит живность скина. Живность тикает ПОСЛЕ перезарядки, иначе отстаёт на кадр.
- Вторые Смертники: `combat/vmSignature2.js` (makeOvation, makeDrowned, makeCreature), формы `tools/skins/ghost.py` → `assets/skins/ghost.glb`. Лист `t_coven.webp` на 7 колонок (`ui/thumbs.js` WIDE), остальные на 6.
- Метка финишера: `.fin` в hud.js, `chain` из main.js.

## v0.49.0 «The Unburied»: летающий меч

- `src/combat/melee/flying.js`: `makeFlyer(hand, sword, bones)`. Рука и меч отдельные объекты, каждая поза чистая функция времени (`steel(t)`, `palm(t)`), новый приказ всегда начинается с текущей позы. Удары в `CUTS`: `arc(...)` = поворот в одной плоскости (нормаль плоскости = плоскость клинка, оси перевернуться не могут), `line(...)` = укол. Чтобы добавить приём: запись в `CUTS` (at, wind, snap, hit) и выбор имени в `strike()` в melee/anim.js.
- Плоскость удара не должна проходить через глаз, иначе след видно ребром, как нитку.
- Цепи: `chains`, верле, кости `c<k>_<0..4>`; модель собирает `tools/pipeline/py/flying_sword.py`. Клон только через SkeletonUtils.
- Поза пальцев `seal` в armPoses.js; `GRIPS.unburied.bare` включает проклятую руку, `fly.glow` → `arms.ichor`. `arms.prewarm` греет её текстуры и шейдеры заранее.
- Характер: `src/combat/feud.js` (счёт, вражда, клятва), поля `run.feudN/feudT/oath`, вызовы в combat.js (`meleeStrike`, `killProcs`, `tickCombat`) и main.js (`bossArrives`, `bossFallen`). Проверки `tests/unit/{flying,feud}.test.js`.
- Смотреть: `node tools/preview-fly.mjs <папка> 0,1,2,h`.

## v0.50.0 «The Procession»: рой мечей

- `src/combat/melee/swarm.js`: `makeSwarm(scene)` → `fan / rain / wheel / graves`, один InstancedMesh на 28 мест, поза = `swordAt(w, t, o)` от своего времени. Только вид, урон считает combat.js и relics.js. Вызовы: `finisher` и `plunge/melee(dash)` в worldFx.js и main.js при `w.feud`.
- Тяжёлого с удержания в игре НЕТ (убран в v0.11, ветка `mode === 'heavy'` в meleeStrike ниоткуда не вызывается).
- **Навык оружия на L2 / G** (`relics.js`: `ARTS`, `weaponArt`, `relicOf`, `relicDef`): у оружия есть поле `art`, и пока оно в лодауте, навык заменяет реликвию (`run.relic` хранится и спит). Кулдаун общий с реликвией. У меча `procession`: 800% по линии 15 м. Напарнику уходит битом 64 в флагах позы (`art`, переворачивается с каждым вызовом).
- Лёгкий клинок `unburied_echo.glb` (700 тр.) делает `tools/pipeline/py/sword_echo.py`. Материал `echoMaterial`: чёрная сталь, красный только по краю (ярче нельзя: получались красные пластмассовые мечи).
- flying.js: удары `sweep` (рывок) и `dive` (падение: `hold` держит замах до касания пола), эхо за клинком `fly.count` 0..3 (из `feudNow.marks`), `apart()` не даёт стали пройти через кисть, когда приказ перебивает другой.
- Напарник: `held.flight` в net/avatar.js гоняет тот же `makeFlyer` перед телом. По сети приходит только счётчик ударов `act`, поэтому падение у напарника выглядит как обычный удар.
- Проверки: `tests/unit/{flying,swarm}.test.js`.

## v0.51.0 «The Long Arm»: меч в полный размах

- flying.js: удар задаётся в `e = {D, S, L}` (метры до середины удара, размер клинка, длина линии), их считает `strike(name, k, {dist, reach})`. Генераторы `arc / disc / thrust / drop`. Плоскость взмаха наклонена к камере (`fwd` с боковой составляющей), иначе дуга видна ниткой. `next(fin)` выбирает удар по стороне, где сталь остановилась (`from`/`to`), без повтора трёх последних.
- След: `remember()` пишет путь 240 раз в секунду, он не рвётся между приказами; ширина падает на медленном клинке. Две ленты: цвет (`uHaze` 1, `wakeOf(skin)` в skins.js) и чёрная дымка (2).
- Урон по касанию: `sendBlade` в combat.js шлёт приказ, `cb.sent` ждёт время, которое вернула анимация, потом `meleeStrike(..., sent)`. Поле оружия `send` это запасное время без анимации.
- feud.js: серия до 100, урон от первых `bite` = 30, `feudReach` даёт дальность, линию и сужение дуги.
- Руки: набор `bare` единственный, телесный вырезан из arms.glb (`tools/pipeline/py/arms_prune.py`).
- Хитмаркер `HITMARKS.blades`, класс `.hm.blades`.
- **Навык меча** переехал: `combat/swordArt.js` (`ARTS`, `weaponArt`, `callProcession`, `processionSteps`), он занимает место сандевистана (`skills.js`: ветка `weaponArt(run)`, общий `sandeCd`, `artT` против повтора). Реликвия на L2 к мечу больше не относится. `main.js`: `callArt` меняет слот и ставит `artCall`, `vm.equip(id, true)` достаёт меч без опускания пистолета. Картинка: `melee/swarm.js` (`crown / loose / land / fall`), цвета копий `echoLook(skin)` в skins.js. Напарник прогоняет те же шаги без урона (`ghostCrown`). Смотреть: `tools/preview-swarm.mjs`.
- **С обычными ударами рой не звать.** Пользователь прямо сказал: рой это навык.
- Толщина меча: `tools/pipeline/py/sword_bulk.py` (уже применён), копия: `sword_echo.py`.
- **Загрузка:** index.template.html рвёт запрос, если 10 с нет байтов, и просит заново (6 раз). Проверка: `tests/boot-stall.mjs`.
- **Листы картинок `t_<place>.webp`: строка = место ствола в `CARVED`.** Новое оружие добавлять только в конец списка места и дописывать строку в лист.

## v0.52.0 «The Serpent»: меч видит цель
- `src/combat/hunt.js`: `aimAt` (ближайший к прицелу, стены закрывают), `chainFrom` (следующие, прыжок до 9 м), `goalOf`, навык `HUNTS.serpent` + `callHunt`, `weaponHunt(run)`; кулдаун `run.huntCd`, `shaveRelic` режет его вполовину. Навык на месте реликвии (`callSerpent` в main.js), реликвия спит (`relicCtx.asleep`).
- `melee/course.js` строит гладкий путь через цели, `melee/flying.js`: `see()` (глаз мира), `strike(…, { at, live })`, `hunt(style, goals)`, `off` (вторая рука), `sign` (жест). Выбор удара или пролёта: `melee/anim.js order()`. Урон: `combat.js sendBlade` кладёт в `cb.sent` по записи на каждую цель (`spot`).
- Руки: жесты `SIGNS` в `vmArms.js`, вторая рука через `offHand`/`MIRROR`. **`combat/muscle.js`**: критически демпфированные `pull`/`turn`; любую новую цель для кисти и пальцев вести через них, иначе будут рывки.
- Скины меча `matter: soot|bone|glass` в `vmSwordCoat.js` читают маски (золото, сталь, ткань) из текстуры меча.
- Кооп: бит 128 в байте флагов `snapshot.js` = «Змейка»; `avatar.js flight()` сам ищет цели призраку через `prey` из main.js. Нужна одинаковая версия у обоих.
- Проверка: `tools/preview-hunt.mjs` (пути; `AUDIT=60` скорость и рывки рук, `SIGNS=1` жесты крупно, `COATS=…` скины).
- **0.52.1:** `flying.js`: `frame(p, r, g)` вынимает сталь из тряски группы рук (рука в `g`, меч в неподвижной рамке); `heed`/`drift` = инерция от движения глаза; `HOMES` + `whirl` = возвраты; `inspect()` = осмотр; `fall()` = удары сверху, высота от FOV (`e.H`). `combat.js` передаёт `ahead`, когда целей нет. `worldFx.swordFall` = удар об пол.
- Ногти: `hands_build.py`, блок `bare_claw` (после сборки `hands_glb.py`, потом `arms_prune.py … bare`). Смотреть вблизи: `NAILS=1 node tools/preview-hunt.mjs <папка>`; возвраты `HOMES=whirl,flip,…`, осмотр `LOOK=1`.
- **0.53.0, тач:** `src/input/touch.js` (правила и слой `#tc`, редактор `#tce`), режим `'touch'` в `input.js`; кольца `#sk-*` и плашки `.sl` HUD сами служат кнопками (`body.touch`), попадание считается только в момент касания. Раскладка в vh от правого нижнего угла: `PLACE`, своя в `settings.touch = { a, p }`. Иконки: `tools/touch-icons.mjs` → `tools/pipeline/py/touch_icons.py`. Проверка: `node tests/touch.mjs` (мультитач через CDP), снимки `tests/out/touch-*.png`.
- **0.53.1, меч:** движение вдоль взгляда на экране не видно, поэтому `course.js lone()` ведёт меч сквозь одиночную цель поперёк взгляда, а клинок развёрнут плашмя к глазу (`far`). Удар не позже 0.43 с. Жест = `HANDS.<имя>.R/L` в `flying.js`: список мест [когда, где, пальцы, тыл ладони, знак]; левая пишется как правая и зеркалится. Навык через многих = `rolling`. Смотреть: `STRIP="hook:6,=crown:0" IDLE=1 node tools/preview-hunt.mjs <dir>`.
- **0.54.0, смертник меча:** скин с полем `body` = своё тело (`src/combat/vmMoon.js`: осколки, кисть, саван, нить, туман, лотос), стиль движений `STYLE.moon` в `flying.js` (удары `ring: true`). Модель: `tools/skins/moon.py` (`check` считает пересечения деталей с полумесяцем), после неё ОБЯЗАТЕЛЬНО `moon_echo.py` (лёгкая копия для Процессии). Шлейф в `anim.js` при `uThr`; `flow()` сводит его в точку на разворотах. Смотреть: `tools/preview-moon.mjs`, `SKIN=unburied.x FEUD=0.7 STRIP=… tools/preview-hunt.mjs`, `MOON=1 tools/preview-swarm.mjs`. Предпросмотры НЕ видят ошибок `main.js`: обязательно запускать саму игру со скином. Однострочные функции: комментарий только `/* */`.
- **Новые тела (черновик 0.58.0):** VICTORIA.y `vmOvation.js`, DOOMSDAY.x `vmFurnace.js`, AUTODAFE.x `vmSaint.js` + `tools/skins/{ovation,furnace,saint,bodykit}.py`; у тела может быть своя перезарядка и доставание (`rig.own`, `rig.draw`).
- **VICTORIA = Проклятый глаз (0.58.0, дизайн игрока, числа не менять без него):** `judge.js` CURSE, EYE_AT, `tickJudge`. HUD прячут классы `eye2`/`eye3`. `run.rage` теперь только картинка: пока глаз держит (80+), смертники летают. Старых VIOLENCE и «полноты» нет.
- **На паузе, лежит в `wip/paused.bundle`** (`git fetch wip/paused.bundle 'refs/heads/*:refs/heads/*'`): `wip/headsman` (After You, ~75%: осталось лицо приговорённого, надпись, рукояти, капюшон), `wip/hands` (руки палача и приговорённого, ~60%), `wip/victoria3` (мелочи, ~50%), `wip/night` (NOCTURNE, скин готов, конфликты слияния).
- **VICTORIA в воздухе (0.58.0):** `vmStage.js` (полёт), `worldActs.js`, `vmPresence.js`, `actTimes.js`. Её взрывы рисует `blast` в main.js по цвету `HER`: без шара на цели.
- **5 тир:** обе сигны обязаны быть сильнее любой пушки 4 тира и по боссу, и по толпе, при меткости 55 и 90 % (замер `tools/bench-guns.mjs`). Штрафов за промах нет ни у одной.
- **Глаз VICTORIA:** `makeEyes` создаётся по `id`, а не `curId` (в момент сборки там ещё прошлое оружие).
- **Вампиризм (0.58.0)** урезан на 40 % в самих числах, тексты карт совпадают.
- **Плавность (черновик 0.58.0):** `vmReload.js`: поза перезарядки = желание `P`, ствол идёт за ним пружиной `B` (`weigh/lay`, остаток гаснет сам после `stop`), рука ходит по дугам (`arc`), патроны не одинаковые. `viewmodelLayer.js`: инерция взгляда на пружине и не зависит от FPS, шаг `sin²` без излома, качка гаснет в прыжке плавно, обычный осмотр в две фазы (`LOOK`).
- **Руки (черновик 0.58.0):** `progression/hands.js` (ящик `shambles`, 200 монет, 98/1,5/0,5 %, гарант 40), `combat/vmHandSkin.js`, `handSheets.js`, `ui/caskets.js`.
- **0.57.0, каллиграфия:** `src/combat/melee/riftInk.js` (мазки в мире, знак на третьем ударе, `press` = лицо сквозь мир, на телефоне выключен; тяжело: уменьшить `POOL` и `uReach`). Лица: `tools/skins/rift_scan.py` → `rift_faces.py`, основа: скан Lee Perry-Smith из three.js, **CC BY 3.0, строку в титрах не убирать**. Просмотр: `tools/preview-ink.mjs`.
- **0.55.0, второй смертник меча (`unburied.y`, `body: 'rift'`):** `src/combat/vmRift.js` (окно с глубиной, осколки, руки на краю, скример, копии, `breakMaterial` для неба и трещин, `tug()` = закрывается рывками). Удары `STYLE.rift` в `flying.js`, шлейф `uThr 2` в `anim.js`, небо и трещины-наблюдатели (`haunt`, `onSlam`) в `swarm.js`. Лица: `tools/skins/rift_faces.py`, железо: `rift.py`, после него ОБЯЗАТЕЛЬНО `rift_echo.py`. Смотреть: `tools/preview-rift.mjs`, `RIFT=1` и `HAUNT=1 tools/preview-swarm.mjs`, `SKIN=unburied.y tools/preview-moon.mjs <dir> rift,scare`.
- **0.55.1:** `src/combat/worldCopy.js` = копия экрана для искажения (`grabWorld` из `onBeforeRender`, одна на проход; выключена только на пресете bare). Присутствие: `haunted()` в `main.js` → `swarm.haunt(сила, меч в полёте)`; `cracks` = щели с глазом, `stalker` = фигура на краю зрения (исчезает под взглядом, `near` уменьшается). Смена лиц в ульте: `uWho2/uMix`, смешиваются высоты. Стук пальца: `S.knock`. Смотреть: `STALK=1 tools/preview-swarm.mjs <dir>`.
- **0.56.0, тела смертников (`shell` в `skins.js`):** `src/combat/vmShell.js` прячет старые меши слоями и растит новое тело на узлах оружия, `pair(env)` = то, что живёт между двумя пистолетами (`tickTie` в `viewmodelLayer.js`). SAYONARA.x = `vmHigan.js` + `tools/skins/higan.py`; SAYONARA.y = `vmDrowned.js` + `tools/skins/drowned.py` (`fresh=a,b` пересчитывает только эти части, остальное из кэша). VICTORIA.x = `vmSeraph.js` + `tools/skins/seraph.py` (`named`: имя вырезано в самом теле, `rig.drive` получает серию, выстрел, вердикт). Просмотр: `tools/preview-gun.mjs`.
- **Гравировка:** `src/combat/vmEngrave.js`, `carve(material, id, { place, pos, where })` вызывать последней; `goldText` больше нет. Осмотр с надписями: `src/combat/vmShow.js` + `src/ui/inscription.js`.
- **Механика SAYONARA:** `judge.js` (`DUEL`, `plant`, `slip`, `tickMarks`), прощание в `combat.js` (`goodbye`), цветы на врагах `src/combat/lilyMarks.js`. Зон головы в игре больше нет.
