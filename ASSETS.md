# ASSETS — разбор релиза `assets-1` (2026-12-19)

Источник: GitHub Release `assets-1` (51 zip + 29 usdz, ~760 МБ). Всё прогнано через Blender (bpy 5.x): трисы, кости, анимации, превью.
Превью-листы (не в репо): пересобрать — распаковать, прогнать `tools/blender/asset-survey.py -- <model> <out.png> <out.json>` через bpy-python (импорт → статы → Cycles-превью 320px).
Розовый на превью = текстура не подцепилась автоматически, не брак модели.

**Лицензии:** всё скачано с Sketchfab как «free downloadable». Sketchfab-ссылки/авторов в архивах нет (кроме omiri).
Перед релизом — заполнить `CREDITS` (автор + лицензия, CC BY / CC BY-NC / Standard) для каждого ассета, который реально попал в игру.
NC-лицензия для некоммерческой игры «для двоих» — ок, но проверить.

Легенда: ✅ в игру · 🔧 в игру после доработки (децимация/ретекстур/риг) · 👁 референс · 🗑 мусор/чужой IP

## Ядро вьюмодели
| # | ассет | трисы | риг | вердикт | зачем |
|---|---|---|---|---|---|
| 27 | fps-arms (arms1.fbx) | 7k | 46 костей, без анимаций | ✅ | Руки в кожаных перчатках-митенках — основа вьюмодели «как в Apex». Анимации делаем сами (Blender → GLB). Нуар — идеально. |

## Огнестрел
Стиль: нуар + реалистичное фэнтези. Современные военные пушки — только референс пропорций/механики, в игру не идут.
| # | ассет | трисы | вердикт | зачем |
|---|---|---|---|---|
| 74 | Vampire_Hunter_Gun_Blade (usdz) | 48k | 🔧 | Ящик с револьвером-клинком охотника на вампиров. Главный кандидат в базу **SaYo / SAYONARA** (гравировку SAYONARA сохранить). Ящик — декор/осмотр. |
| 67 | Smoking_Gun | 66k | 🔧 | Латунный стимпанк-ствол — кандидат на **Dragonmaw** (огнемёт) / Censer Arc. |
| 58 | Gun_Leonel | 18k | 🔧 | Фэнтези-ручная пушка с фиолетовыми рунами → перекрасить в кровь: **Runebreaker**. |
| 65 | Rotary_Cannon_Machine_Gun | 42k | 🔧 | Дерево + барабан: база для **Victoria** (автомат, VERDICT) или **Ossuary**. Гравировку VICTORIA сохранить. |
| 24 | thompson-sub-machine-gun (glb) | 4k | 🔧 | Томпсон с барабаном, дерево+металл — нуар 20-х. **Rattler** или Victoria-альтернатива. Лёгкий. |
| 08 | tactical-tommy-gun | 9k | 👁 | Дубль томпсона в тактическом обвесе — хуже 24. |
| 55 / 44 | Flintlock_Rifle / flintlock-musket | 49k / 150k | 🔧 | Кремнёвка — **Bolt Thrower** / Iron Psalm (готика). 44 тяжёлый, брать 55. |
| 60 | Homemade_gun | 33k | 🔧 | Самопал-обрез → **Gravecaller** (дробовик). |
| 63 | MP_40 | 15k | 👁 | Пропорции/механика SMG. |
| 49 | Agram_2000 | 25k | 👁 | Референс компактного SMG + разборка. |
| 38 | m240b | 88k | 👁 | Референс пулемёта (Requiem/Ossuary). |
| 02,22,31,57,62,71,56 | colt m5, assault-rifle, m4a1 (AI-генерёнка), Rhino, MP5, VXR-60, G32 | — | 👁 | Современный милитари/сай-фай — не наш стиль. Только референс. |
| 07,20,39,41 | peacemaker, futuristic SMG, rockets-gun, m254 | — | 🗑 | Сай-фай. |
| 09 | shotgun (оранжевый «бензопила») | 13k | 🗑 | Мультяшный, не стиль. |
| 05,59,64,19 | Overwatch Viper, Halo BR, Sombra, Halo rail (+gun.zip) | — | 🗑 | Чужой IP. Не класть. |

## Клинки (слот 2)
| # | ассет | трисы | вердикт | зачем |
|---|---|---|---|---|
| 46 | dark-fantasy-sword | 114k | 🔧 децимация → ~6k + нормалка | Длинный тёмный меч → **Katana**-замена / **Nocturne**. |
| 30 | sword-deceiver | 33k | 🔧 | Изящный тёмный клинок → **Katana** (стартовый) или **Wave Blade**. |
| 76 | Vampire_Sword | 4k | ✅ | Чёрный меч с красными камнями — готов почти как есть. **Nocturne** (T4) / Wave Blade. |
| 77 | Vampiric_Sword | 4k | ✅ | Кроваво-фиолетовый клинок — **Gemini Edge** (парный). |
| 45 | ornate-vampire-dagger (.blend) | 10k | ✅ | Орнаментальный кинжал → **Twin Fangs** (×2). |
| 13 | vampire-dagger-low-poly | 1k | 🔧 | Запасной кинжал (текстура не подцепилась). |
| 42 | vlads-impaler | 66k | 🔧 децимация | Два кривых клинка с крыльями — **Gemini Edge** или Twin Fangs. |
| 25 | the-bloody-mary (HolyAxe) | 20k | ✅ | Окровавленный топор/булава → **Gravemaul**. |
| 78 | Vampyr_scythe | 1M | 🗑 | Коса удаляется из игры (Soul Reaper). |
| 26, 61 | vampire-killer (Castlevania), Lucille | — | 🗑 | Чужой IP. |
| — | silver-bladed-weapons set (.dae) | ? | ❓ | Blender 5 не читает Collada — проверить через trimesh/assimp. |

## Мобы и боссы
Бюджет моба: ≤3–5k трис (до 260 на экране, инстансинг + GPU-скиннинг). Боссы: до ~30k.
| # | ассет | трисы | риг/анимации | вердикт | зачем |
|---|---|---|---|---|---|
| 36 | vampirical-blight-queen | 23k | 25 костей, **14 анимаций** (Walk, Leap, Vomit/Spray attack, Lay_Egg, Burrow, Take_Damage, Idle…) | ✅✅ | Готовый босс-паук → **Carrion Matriarch** (Lay_Egg = спавн мелочи). Текстуры подцепить вручную. |
| 29 | unvermeidlich ghost (DOE Ghost) | 3k | 69 костей, 5 анимаций (Chasing, Stalking ×3) | ✅ | Лёгкий призрак с анимациями → **wraith**. |
| 18 | blood-demon | 28k | 102 кости, анимации + постамент | 🔧 | Кровавый демон → **juggernaut** / элита (децимация, убрать постамент). |
| 11 | demon (LP.FBX) | 12k | нет | 🔧 риг | Рогатый демон в робе → **ghoul**-замена или priest. Нужна децимация до ~4k + риг. |
| 04 | daemonium | 17k | нет | 🔧 | Многорукий дух → **acolyte**/маг. Текстура не подцепилась. |
| 32 | dark-fantasy-monk (PSX) | 0.7k | нет | ✅ | Монах в капюшоне, очень лёгкий → **acolyte**/**priest**. Под стиль даже без PBR. |
| 48 | gluttony-nosferatu | 9k | нет | 🔧 | Крылатая тварь → летун (**wraith**-альт / imp). |
| 35 | leech | 16k | нет | 🔧 | Мясной мешок → **bloater**. |
| 50 / 28 | Black_Demon (usdz / obj) | 816k | нет | 🔧 тяжело | Скульпт: децимация + бейк нормалки → **босс** (The Unlit King / Herald). |
| 51 | Demon (четвероногий) | 626k | нет | 🔧 тяжело | Скульпт-зверь → босс **Ossuary Wyrm**-альт / элита. |
| 66 | Scary vampire with coat | 617k | нет | 🔧 тяжело | Вампир в плаще → босс **The Hollow Bishop** / Unlit King. |
| 47 | vampire-set-for-free | 16k | нет | 🔧 риг | Вампир в доспехе → **The Iron Penitent** / shieldbearer. |
| 72, 75, 68, 69 | Vampire_A_Lusth, Vampire_Rigged, Aristocrats ♀♂ | 15–50k | 65–163 кости | 👁/🔧 | Риги-гуманоиды: доноры скелета для авторига. Аристократы мультяшные — не стиль. |
| 54, 73, 16, 34 | Female vampire trench, Vampire Encounter, princess, armor N7 | — | — | 👁 | Персонажи/референсы образа. Не мобы. |
| 53 | Ahzrak (DOOM) | — | — | 🗑 | Чужой IP. |
| 15, 43 | vampire-costume (Goat Simulator), omiri (VRM аниме) | — | — | 🗑 | Рип/аниме. |

## Пропсы, карты, UI
| # | ассет | трисы | вердикт | зачем |
|---|---|---|---|---|
| 06 | coffin (THEEND) | 5k | ✅✅ | Гроб с **анимацией открытия/закрытия** → новый вид **Reliquary 777**. |
| 12 | coffin.1 | 5k | 🔧 | Второй гроб — декор карт. |
| 37 | vampire-eye | 2k | ✅ | Глаз-сфера с вампирской радужкой → **миньон-глаз** (карта призыва); вариации — свои шейдеры (вертикальный зрачок, мутный, кровавый). |
| 01 | skull-lantern | 217k | 🔧 децимация | Череп-фонарь → замена факелов/свечей (и жёлтых сфер над огнями). |
| 17 | modular-dungeon | 284k, ~1150 деталей | 🔧 | Арки, ступени, колонны, мебель → **рельеф карт** (этап 7) и починка колонн зимней карты. |
| 21 | dead-body-covered | 1.5k | ✅ | Декор карт. |
| 52 | Demon_Room (гнездо из костей) | 231k | 🔧 | Декор арены босса / место призыва. |
| 70 | VESPERFANG mask | 300k → 34k | ✅ | **The Bloodmoon Mask**: торговец модификаторами (выбор пользователя). Конвертация `tools/pipeline/py/mask.py`, 1K webp. |
| 23 | vampires-gaze (бюст) | 1.3M | 👁 | Скульпт для титульного экрана (рендер в 2D), в 3D не тянуть. |
| 10 | rock pack | 2k | 🔧 | Low-poly камни, сойдут как мелкий декор под PBR. |
| 03 | military crate | 10k | 🗑 | Не стиль. |
| 14 | low-poly treasure chest | 0.4k | 🗑 | Мультяшный (WoW-стиль). Гроб лучше. |
| 33, 40 | chicken-gun forest, industrial building | — | 🗑 | Не стиль / чужой IP. |
| — | vampire-main-character-der-hunger (.rar) | — | ❓ | RAR не распакован (нет unrar) — низкий приоритет. |

## Референсы HUD (от пользователя, `ref/hud/`)
- `hud-bars-dark.jpg` — тёмные металлические полосы с кровавой заливкой и круглым гнездом слева (= глаз уровня + HP/XP).
- `hud-frames-gold.jpg` — фэнтези-рамки с золотыми листьями. Брать **форму и золото как акцент**, бирюзовые/зелёные камни → кровавые.
- `hud-diablo-sheet.jpg` — спрайт-лист: чёрно-багровые панели, готические уголки, кнопки, кресты. **Основной ориентир** для панели оружия/иконок.

## Решения / порядок использования
1. **Этап 1:** fps-arms в вьюмодель + масштаб/дуло/отдача; гроб → сундук 777; skull-lantern → вместо жёлтых сфер.
2. **Этап 4:** vampire-eye → миньон; призрак/монах/blight-queen — первые настоящие мобы и босс (проверить производительность на 260 мобах: LOD + инстансинг).
3. **Этап 5:** прототип Victoria (rotary cannon / thompson как база + свои гравировки) → одобрение → остальные пушки по таблице.
4. **Этап 6:** клинки: Vampire_Sword, Vampiric_Sword, ornate dagger, HolyAxe, sword-deceiver, dark-fantasy-sword.
5. **Этап 7:** modular-dungeon для рельефа.
6. Финал: `CREDITS` в меню.

---
# Партия 2 — релизы `assets-2…5` (2026-12-19, ~2.9 ГБ)

Ключевая находка: **`sk_mutant` — ровно скелет UE5 Manny** (pelvis, spine_01…05, neck_01/02, metacarpals),
а **Paragon Animations Retargeted to Manny** (5385 FBX-клипов, 32 героя) сделаны под тот же скелет → садятся на мутанта напрямую, без ретаргета.
Bento-персонажи используют UE4-подобные имена (spine_01…03, clavicle_l, upperarm_l) → ретаргет Paragon/Manny на них — простой маппинг имён.
⚠ Paragon по EULA Epic — «только для Unreal Engine». Пользователь в курсе, решение — его (игра для двоих, не продаётся).

## Мобы / боссы
| # | ассет | трисы | риг / анимации | вердикт | зачем |
|---|---|---|---|---|---|
| 19 | **sk_mutant** + mutant_textures (3 скина) | 12k | 88 костей = Manny, анимаций нет | ✅✅ | Основной гуманоид-моб: **ghoul** (скин 1), **juggernaut** (крупный, скин 2), **champion/элиты** (скин 3). Анимации — Paragon (Khaimera/Grux/Revenant: Jog, Melee attacks, Death_A/B, HitReact). Децимация → ~4k для орды, полный — для элит. |
| — | **Paragon anims → Manny** | — | 5385 клипов | ✅ | Библиотека анимаций для мутанта и (через маппинг) Bento. Брать: Khaimera (звериные атаки/прыжки), Grux (тяжёлые удары → juggernaut), Revenant/Wraith (стрелки/маги), Kallari/Shinbi-подобные — быстрые. ~5–15 клипов на моба, не тащить всё. |
| 04 | **Bento Knight** | 533k (тело 343k) | 70 костей, 313 клипов (km_attack_combo/overhead/slash/thrust, block, parry, death fwd/back, walk/run/sprint, hit react) | 🔧 децимация ×30–60 | **shieldbearer / warden**, босс **The Iron Penitent**. Длинный меч в комплекте. Текстуры 4K → 1K. |
| 05 | **Bento Witch** | 441k | 78 костей, 667 клипов (cast_bolt, cast_beam_hold, circle_summon, ground_slam, shield_ward, levitate, 7 смертей…) | 🔧 децимация | **acolyte** (cast_bolt / beam_hold = наш луч с прицелом!) и **priest** (fling = колбы, circle_summon). Босс **The Choir**-ведьма. |
| 03 | **Bento Goblin** | 480k | 78 костей, 282 клипа (leap_attack, stab_frenzy, roar, spear) | 🔧 децимация | **imp** (стаи, leap_attack), копейщик. |
| 12 | Idle.fbx — крылатый жнец с косой | 21k | 160 костей (Bip001), 1 клип idle | 🔧 | Готовый вид босса **Herald of the Last Bell** / The Unlit King. Анимации атак — свои (процедурные/ключи в Blender). |
| 14 | **Iron Stalker** (мех-паук со скорпионьим хвостом) | 322k, 97 мешей | 297 костей, IdleBreathing | 🔧 тяжело | Босс **Ossuary Wyrm**-замена / элита-паук. Ходьбу делать процедурно (IK ног). Архив был обрезан — FBX и 10 из 14 текстур спасены. |
| 22-23 | Tomb Soul (призрак) | ? | 131 кость, Crawl + Idle | ✅ | Ползущий призрак → **wraith**/ползун. Меш — `TombSoul-TPose.glb`. |
| 02 | Arachnid Alien Head (lite) | 28k | 36 костей, 9 FBX-анимаций (walk 4 стороны, attack, jump, dead, hit) | 🔧 ретекстур | Голова-паук → мелкий ползун/**imp**-вариант. Перекрасить в плоть/кость, иначе сай-фай. |
| 09-10 | Free Zombies v0.98 (10 вариантов ♂♀) | ~2k | 31 кость (bip), 10 клипов (walk, run, attack L/R, idle…) | 👁/🔧 | Технически идеальны для орды (2k трис), но стиль «офисный зомби». Как запасной лоу-поли-слой/LOD. |

## Оружие / вьюмодель
| # | ассет | вердикт | зачем |
|---|---|---|---|
| 16 | m4_animations (FPS-руки + M4: Draw, Fire, Holster, Reload, Reload_Empty) | ✅ | **Готовые FPS-анимации рук** (43 кости) — база для вьюмодели в стиле Apex: доставание/убирание/выстрел. M4 выкинуть, руки+клипы оставить/ретаргетнуть на fps-arms. |
| — | Modern Gun Shooting Mocap Pack | 👁 | Мокап от третьего лица — для кооп-аватара (напарник с пушкой), не для вьюмодели. |
| 20 | Solitude Ember (молот-«движок», анимация Ember_Drive) | 🔧 | Чёрно-золотой механический молот → альтернатива **Gravemaul** (анимация поршня = финишер SUNDER). |

## Карты / декор
Пользователь: карты будут **больше 80 м** (этап 7 — переделка карт). Сканы по 1–2M трис — только после децимации + запекания, коллизия — простые прокси.
| # | ассет | трисы | вердикт | зачем |
|---|---|---|---|---|
| 17 | **old church interior** (.blend) | 545k | ✅✅ | Готический интерьер с витражами — эталон стиля для Monastery/Cathedral. Разобрать на модули (окна, арки, своды). |
| 21 | **St Pancras crypt** (скан) | 1.96M | 🔧 | Склеп с колоннами и арками → карта «Crypt» / Drowned Ossuary. Децимация + бейк. |
| 13 | **Inquisitor's throne room** | 522k, 47 текстур | ✅ | Трон, хоругви, жаровни → **арена босса** / декор. |
| 15 | Lincoln's Inn great hall (скан) | 981k | 🔧 | Большой зал с деревянной крышей → новая карта / Monastery. |
| 08 | Genbaku dome ruins | 348k | 🔧 | Руины без крыши → открытая карта-руины. |
| 11 | Hintze Hall (музей, скан) | 2M | 👁 | Архитектура музея — референс, не стиль (викторианский музей). |
| 18 | postwar city exterior | 295k | 🗑 | Не стиль (и превью пустое). |
| 07 | **Angel statue scan** | 25k | ✅ | Статуя ангела → декор всех карт (готика идеально). |
| 06 | Dwarf statue | 2k | ✅ | Статуя воина на постаменте → декор/колонны зала. |
| 01 | English oak set (3 дерева) | 28k | ✅ | Мёртвые/тёмные дубы → внешние карты, кладбище. |
| — | free_texture.zip | — | ❓ | 3 текстуры, не разобраны. |

## Итог: кто кем становится (план)
- **ghoul / juggernaut / champion** — mutant (3 скина) + Paragon (Khaimera/Grux).
- **imp** — Bento Goblin (leap_attack, stab_frenzy) или Arachnid head.
- **acolyte / priest** — Bento Witch (cast_bolt, beam_hold, fling, circle_summon).
- **shieldbearer / warden** — Bento Knight (block, parry, combo).
- **wraith** — Tomb Soul (crawl) / DOE Ghost (партия 1).
- **Боссы**: Iron Penitent = Knight, Carrion Matriarch = Blight Queen (п.1), Herald = крылатый жнец, Wyrm-замена = Iron Stalker, Choir = Witch.
- **Вьюмодель** — fps-arms (п.1) + клипы m4_animations.
- **Карты** — old church + crypt + throne room + modular dungeon (п.1) + статуи/дубы.

# Партия 3 — релизы `assets-6`, `assets-7` (2026-12-20)
Пересборка: `tools/blender/rebuild_batch3.sh` (пути — к распакованным архивам; шаги: pack_to_glb → retarget → build_glb_mob).
Инструменты: `pack_to_glb.py` (FBX + клипы → GLB, текстуры по правилам), `retarget.py` (клипы с любого гуманоида на любой:
UE/Manny, Mixamo/HumanIK, Biped, Bento; держит 30 fps), `clip-stats.py` (длительность, импакт, шаг H/с, лёг ли в смерти),
`clip-sheet.py` (контакт-лист кадров).

| ассет | вердикт | что стало |
|---|---|---|
| **Zombie Monster** (assets-6, 6 текстур, 14k трис, 9 клипов) | ✅ | **Iron Penitent** (босс): slam / scream (лазер) / leap (stomp), 2 смерти. Часть файлов в rar битая (4.jpg, 8.jpg, .meta) — нужные albedo/normal целые. |
| **Demon.fbx** (26 клипов, без текстур) | ✅ | **Unlit King** (босс): tele (douse) / claw (blink strike) / kick (swipe), шар в руке светится. Тонируется в чёрный в игре. |
| **Necromancer pack** (11 клипов, без текстур) | ✅ | **Plague Priest**: atkA (взмах косой-посохом) / cast, смерть лёжа. Родная ходьба слишком медленная → ноги FengMao + свои руки (режим OWN в retarget). |
| **Ork pack** (12 клипов, texture.zip) | ✅ | **Juggernaut**: два удара топором, рёв, ранение, смерть. `atack1` битый (сплошная T-поза) — выкинут. |
| **Monster_4** (sk_monster_4, UE4-скелет, текстуры) | ✅ | Новый моб **Nailbound** (flayed): клипы Grux ретаргетом; в ярости (<50% HP) переходит на спринт. |
| ParagonAnimationsRetargetedToManny | ✅ | Источник клипов: Serath → Herald (hover, cast, 3 атаки, dive, land, взмах крыльев, смерть, хит), Countess → wraith (atkB/atkC/hit/cast), Grux → Nailbound, FengMao → ходьба некроманта. |
| demow40k crawler | 🔧 | Битый бинд: меш в 0.1, кости ×100 и повёрнуты; Umeyama-подгонка не спасла. Не используется. |
| four hands monster | 🔧 | 51k трис, только idle. Кандидат в босса после децимации и ретаргета. |
| hellish dog | 🔧 | Без рига. |
| demon base mesh / Demon_apose_clean | 🔧 | 152 кости, без анимаций — запасной демон под ретаргет. |
| Monster_UE / Monster1_Demo | 🔧 | UE4-скелет, текстуры только в .uasset. |
| Halloween Ghost | 🗑 | Мультяшная простыня без рига — не стиль. |
| MonsterUproject / Monster_Demo | 🗑 | UE pak/uasset — не вытащить. |
| Sword / axe | 👁 | Пропсы — кандидаты в клинки/декор. |
| Infinite, 3D Head Scan (Lee Perry-Smith, www.triplegangers.com) | ✅ | CC BY 3.0, из репозитория three.js (examples/models/gltf/LeePerrySmith). Кожа и рельеф лиц «They Are Closer»: `tools/skins/rift_scan.py` → `rift_faces.py`.  Голова приговорённого («After You»): `tools/skins/condemned.py` → `condemned.glb`, `condemned.webp`, `condemned_n.webp`. Указан в титрах. |
| MakeHuman base mesh (руки охотника, `assets/weapons/arms.glb`) | ✅ | CC0. Из них же, перелепленные и перекрашенные, руки приговорённого в колодках («After You»): `tools/skins/condemned.py hand` → `condemned.glb`, `condemned_hand.webp`, `condemned_hand_n.webp`. |
| Палач в мире («After You»), `assets/skins/hangman.glb`, `hangman_c.webp`, `hangman_n.webp` | ✅ | своё: `tools/skins/hangman.py` (ткань считается в `hangman_cloth.c`) |
