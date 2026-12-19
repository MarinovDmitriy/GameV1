# LAST BELL — где остановились (v0.9.0)

## Готово и в main-ветке `claude/sayo-dev`
- Инвентарь (тачпад / Tab / I), реликвии (L2 / G), святилища, баланс сундуков (элитки 1%, pity), Unholy Frenzy раз в 8 с.
- Портал: 2-й босс на локации = Grand (HP ×2 + аффикс) → после смерти портал, F / □ — переход. Сейчас локация одна, переход = та же карта (`LOC_FALLBACK` в main.js).
- Дэш: по взгляду в 3D, 12 м, дэш в небо, боковой/задний; карты Razor Wake / Skyfall Hammer / Wraith Momentum.
- Орда (director.js HORDE), счётчик комбо + рекорд в истории.
- Новые вьюмодели всех пушек + 6 новых пушек (Gravemaul, Bolt Thrower, Censer Arc, Runebreaker, Soul Reaper, Requiem).
- Анимации мобов (GPU-скиннинг), новые модели, орбы опыта = бирюзовые осколки душ.
- UI: карточки по редкостям с анимациями, меню, док скиллов рядом со слотами.

## Не доделано — лежит в ветке `claude/sayo-wip` (не проверено, не интегрировано)
1. **4 локации** (агент остановлен на середине): `src/world/locations.js`, `src/world/loc/`, новые текстуры brick/cloif/marb/moss/slate, правки arena.js/collision.js/lighting.js/pbr.js.
   Дальше: доделать `buildLocation(scene,id,seed)` → {name, world, colliders, torchSpots, candleSpots, spawnPoint, bellSpots, lightingPalette, dispose()};
   в main.js заменить `LOC_FALLBACK` на `LOCATIONS`, в `loadLocation()` — dispose старой, build новой, `Object.assign(arena.world, L.world)`, пересоздать lighting; проверить `tools/shot-portal.mjs`.
2. **Новые враги** (агент почти закончил, шли smoke/softlock — проходили): enemies.js, mobs.js, hazards.js, affixes.js, director.js, meshes.js, mobRender.js, coop.js, tests/unit/mobs2.test.js.
   Дальше: прогнать `npm run check` (coop отдельно, порт 9123), стресс-тест микса, скрины tests/out/mobs3, слить в основную ветку.
3. Карта больше + фрески/гравировки + разнообразие декора — часть задачи локаций.

## Потом
- Плейтест «от лица игрока» после интеграции, баланс новых пушек/мобов.
- Мелочи: магазин SMG похож на палку, гильзы дробовика латунные, молния Censer тонкая (fx.js ribbon), лезвие Soul Reaper тонкое в покое.
- Проверить FPS на телефоне (шейдер анимации мобов, PBR).

## Обновление v0.9.0
Готово: 4 локации + портал, 6 новых врагов, нерф магов, сундуки чаще, дэш по направлению движения (КД 3 с),
механика клинков (комбо/финишеры/вампиризм/карты), инвентарь на D-pad ↑.
В работе на момент v0.9.0 (агенты, незакоммичено в рабочей папке):
- Анимации ближнего боя + новые клинки (парные кинжалы/катаны, T4) — src/combat/melee/*.
- Blender-прототип Victoria/SAYONARA (tools/blender/, src/assets/weapons/) — нуар, без грязи.
Дальше: перевести остальные огнестрелы на Blender-пайплайн, если прототип зайдёт.
