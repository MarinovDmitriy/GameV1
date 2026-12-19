# LAST BELL — Economy & Progression Design (v1)

Dark-fantasy FPS roguelite. Endless run. Language: English only.
All numbers below are validated by `sim.py` (Monte-Carlo, 400 runs, step 1 s, up to 200 min).

---

## 1. Difficulty (stolen from Risk of Rain 2)

```
C(t, s) = (1 + 0.0506 · D · t_minutes) · 1.15^s
```
- `D` — difficulty: **Vigil** = 1 (easy), **Requiem** = 2 (normal), **Damnation** = 3 (hard)
- `s` — bosses killed (each boss = "stage", ×1.15)
- Monster level: `Lm = 1 + (C − 1) / 0.33`
- Monster stats: `HP × (1 + 0.30·(Lm−1))`, `DMG × (1 + 0.20·(Lm−1))`

### Difficulty labels (top-right bar, RoR1-style)
| C ≥ | Label |
|---|---|
| 1.0 | Dusk |
| 1.6 | Nightfall |
| 2.3 | Vespers |
| 3.2 | Compline |
| 4.3 | Penance |
| 5.8 | Inquisition |
| 7.8 | THE BELL TOLLS |
| 10.5 | IT SEES YOU |
| 14.0 | NO ABSOLUTION |

## 2. Combat Director (spawns)
- Credits per second: `8 · (1 + 0.4·C)`
- Director picks the next spawn card first, then waits until it can afford it (RoR2 behaviour → natural waves).

| Monster | Base HP | Cost | Weight | From |
|---|---|---|---|---|
| Ghoul (fast melee) | 60 | 8 | 50 | start |
| Acolyte (ranged) | 45 | 12 | 30 | start |
| Juggernaut (tank) | 400 | 40 | 15 | start |
| Warden (mini-boss) | 1500 | 200 | 5 | after boss #1 |

**Elites** (if the director can afford it, 30% chance; the director spawns in waves every 3–5 s so credits pool):
- Tier 1 — HP ×4, DMG ×2, cost ×6: **Ashen** (fire trail), **Stormbound** (shield + sticky bolts), **Rimebound** (slow on hit, frost burst on death)
- Tier 2 (after boss #5, 30% chance) — HP ×18, DMG ×6, cost ×36: **Blighted** (healing −50%, spike urchins), **Hallowed** (makes nearby allies invisible)

Spawn: outside min radius from player and outside the frontal view cone.

## 3. Experience & player level
- XP per kill: `cost · C · (1 + XP bonus)` (elites give ×6 automatically via cost)
- XP for next level: `need(L) = 150 · 1.12^(L−1)`
- **Player level growth (RoR2-style, trimmed):** +3% base damage and +4% base HP per level
- Every level → full pause, choose 1 of 3 cards

## 4. The Bell (boss event, RoR2 teleporter analog)
- The Bell appears 5:00 into the run and 4:30 after each boss, far from the player. Player rings it (□ / Square, interact).
- Ringing = 60 s holdout with boosted spawns + boss appears.
- If ignored for 5 min, the Bell rings itself (anti-stall) — keeps the sim's ≈7.5 min average between bosses.
- Boss kill: stage +1 (C ×1.15), **guaranteed Reliquary spin (boss table)**, **boss card pick** (3 cards: Purple 80% / Gold 20%).
- Boss HP: `2100 · 6 · HP-scaling` (sim avg time between bosses ≈ 7.5 min).

### 10 bosses (rotation; after #10 the loop restarts with elite affixes on bosses)
1. **The Hollow Bishop** — summons rings of acolytes, telegraphed holy beam lines.
2. **Carrion Matriarch** — huge ghoul queen, leap slams, spawns broods.
3. **The Iron Penitent** — colossus, ground-slam shockwaves (jump over), eye laser sweep.
4. **The Bellwarden** — glaive knight, dashes, boomerang glaive throw.
5. **Mother of Moths** — flying, homing moth swarms (shootable), darkness patches.
6. **The Choir** — three floating heads, shared HP, crossing beam patterns.
7. **Ossuary Wyrm** — bone serpent burrowing through the floor, arcing leaps.
8. **Lady Verdigris** — plague alchemist, poison pools, area denial.
9. **The Unlit King** — extinguishes torches, only eyes visible, teleport strikes.
10. **Herald of the Last Bell** — mixes patterns of all previous bosses, phase 2 at 50%.

## 5. Weapons (3 hard slots, all hitscan, infinite ammo)
| Tier | Slot I (revolvers) | Slot II (melee) | Slot III (heavy) |
|---|---|---|---|
| T0 | **SaYo** revolver | Katana | — |
| T1 | | | Shotgun, SMG |
| T2 | | **Wave Blade** (piercing waves) | Rifle |
| T3 | | | **Skull MG** (purple eye fire), Flamethrower (cone) |
| T4 | **SAYONARA** dual revolvers (engraved "SAYONARA", zero spread) | | **Victoria** (engraved "VICTORIA", AoE splash) |

Sim DPS ref (single target / AoE factor): Revolver 120/1.0, Katana 112/1.6, Shotgun 157/1.4, SMG 168/1.0, Rifle 252/1.1, Wave Blade 154/3.0, Skull MG 408/1.3, Flamer 300/2.4, Victoria 550/2.0, SAYONARA 720/1.2. Added: Gravemaul 109/1.6 (+quake 0.55× r5.5), Bolt Thrower 141/1.5 (pierce 2), Censer Arc 192/2.9 (4-jump chain, 0.72 falloff), Runebreaker 338/1.8 (0.6× blast r4.8), Soul Reaper 260/2.2 (heal + soul wisps), Requiem 720/1.3 at full spin (216 at spin-up start).

## 6. Reliquary 777 (chest + slot reels)
**Random drop chance per kill:**
```
p = monster_cost / (9600 · (1 + 0.4·C))
```
→ chance falls as the hordes grow, so it's about **1 random chest per ~6-8 min** whatever the kill rate (v0.7.1: X 6500). Elites +1%. Pity: 10 min without a chest → the next kill drops one.
Examples: Ghoul at start 0.06%, late game ~0.01%; Warden ~0.4–1.5%.

**Spin tier table**
| | T1 | T2 | T3 | T4 |
|---|---|---|---|---|
| Random chest | 55 | 30 | 12 | 3 |
| Boss chest | 20 | 40 | 30 | 10 |

- T3 is locked until boss #1, T4 until boss #3 (weight redistributed).
- Within a tier: random weapon of that tier. T4 = **7-7-7 jackpot** animation.
- Duplicate or lower tier → consolation card (T1→White, T2→Blue, T3→Purple, T4→Gold).
- Reels are cosmetic: the outcome is rolled first, then the reels show a matching combo.

## 7. Cards
Rarity per card shown: **White 62% / Blue 27% / Purple 9% / Gold 2%**. Boss pick: Purple 80 / Gold 20.

| Card | White | Blue | Purple | Gold | Cap / rule |
|---|---|---|---|---|---|
| **Slot I / II / III Damage** | +5% | +10% | +15% | +30% | additive per slot |
| **Hourglass** (cooldowns) | −2% | −5% | −7% | −10% | multiplicative, floor 30% of base |
| **Phantom Step** (+1 dash charge) | — | — | +1 | — | max +2 |
| **Vitality** (flat base HP) | +10 | +20 | +35 | +60 | — |
| **Iron Vigil** (max HP %) | +5% | +10% | +15% | +25% | — |
| **Frenzy** (attack speed) | +4% | +8% | +12% | +20% | — |
| **Executioner's Eye** (crit chance) | +3% | +6% | +9% | +15% | overcap → crit dmg |
| **Guillotine** (crit damage) | +10% | +20% | +30% | +50% | base crit ×2 |
| **Sin** (all damage) | +3% | +6% | +9% | +15% | — |
| **Blood Pact** (lifesteal) | 0.5% | 1% | 1.5% | 3% | cap 10% |
| **Bone Plate** (armor) | +5 | +10 | +15 | +25 | dmg × 100/(100+armor) |
| **Sanguine Tide** (regen HP/s) | 0.3 | 0.6 | 1.0 | 2.0 | — |
| **Wraithwalk** (move speed) | +3% | +6% | +9% | +15% | cap +60% |
| **Hymn of Hunger** (vamp wave radius) | +5% | +10% | +15% | +25% | cap +100% |
| **Grave Pull** (XP magnet radius) | +10% | +20% | +30% | +50% | — |
| **Ashes of the Fallen** (XP gain) | +3% | +6% | +9% | +15% | — |
| **Bloody Harvest** (heal on kill) | — | 1 HP | 2 HP | 4 HP | — |
| **Frozen Hour** (Sandevistan +s) | — | — | +1 s | +2 s | cap +4 s |
| **Last Rites** (<25% HP dmg) | — | — | +30% | +60% | — |
| **Cathedral Echo** (wave repeats at 50%) | — | — | — | +1 | max 3 |

**Full pool (47 cards + 5 Cursed) lives in `src/data/cards.js`.** Added since v1:
- **Rapid Litany** (fire rate & swing speed, replaces "Frenzy") and **Deep Chamber** (magazine size).
- **Magazine = damage ramp**, because ammo is infinite: every consecutive shot in one magazine adds +2% damage; when the magazine ends, an instant cosmetic cycle resets the ramp. Bigger magazine means a higher peak (Victoria 45 → +90%). Melee uses its combo length the same way.
- RoR2-inspired: Headsman's Mark (Crowbar), Close Quarters (Focus Crystal), Sanctified Rounds (AP Rounds), Thorned Rosary (Tri-Tip), Heretic's Spark (Ukulele), Pyre Lantern (Gasoline), Grave Charm (Sticky Bomb), Spectral Spear (ATG), Bone Ward (Topaz Brooch), Saint's Ward (Tougher Times), Grave Moss (Bustling Fungus), Hunter's Haste (Red Whip), Raven Feather (Hopoo Feather), Blood Chalice (Infusion), Executioner's Writ (Old Guillotine), Saint's Aegis (Aegis).
- Gold: Burst Heart (Shatterspleen), Funeral Daggers (Ceremonial Dagger), Cathedral Cannon (Brilliant Behemoth), Wailing Mask (Happiest Mask), Black Cat's Eye (57 Leaf Clover), Unholy Frenzy (Brainstalks), Holy Water (Rejuvenation Rack).
- **Cursed** (Lunar analog, 4% chance to replace one offered card): Shattered Halo (Shaped Glass), Penitent's Shroud (Transcendence), Rotting Chalice (Corpsebloom), Heretic's Pact (Gesture of the Drowned), Eclipse Eye.
- Note: the sim models the core stats only; proc cards will be re-balanced via in-game telemetry in Stage 3.

## 8. Simulation results (v0.3: wave director, K=10, elites 30%)

| Difficulty | run length p10 / median / p90 | kills at death p10 / median / p90 |
|---|---|---|
| Vigil (D=1) | 118 / **142** / 164 min | 10 051 / **14 301** / 18 531 |
| Requiem (D=2) | 72 / **99** / 122 min | 5 466 / **9 191** / 13 236 |
| Damnation (D=3) | 39 / **73** / 98 min | 2 530 / **6 389** / 10 232 |

Full table: `tools/report_requiem.txt`. Older v0.2 numbers below for reference.

### v0.2 Simulation results (Requiem, 400 runs)

**Run length:** p10 70 min · median **93 min** · p90 111 min
**Kills at death:** p10 6 086 · median **10 384** · p90 15 514
Vigil (easy): median 133 min / 16k kills. Damnation: median 64 min / 6k kills, p10 dies at 29 min.

| Min | Kills | Kills/min | Level | Level-up every | C | Monster lvl | Chests |
|---|---|---|---|---|---|---|---|
| 5 | 252 | 50 | 14 | 23 s | 1.51 | 3 | 0 |
| 10 | 529 | 56 | 22 | 38 s | 2.01 | 4 | 1 |
| 20 | 990 | 48 | 33 | 60 s | 4.00 | 10 | 3 |
| 30 | 1 594 | 64 | 42 | 75 s | 6.14 | 17 | 4 |
| 45 | 2 885 | 98 | 52 | 100 s | 9.71 | 27 | 6 |
| 60 | 4 649 | 128 | 61 | 100 s | 16.36 | 48 | 9 |
| 75 | 6 868 | 162 | 69 | 100 s | 26.28 | 78 | 11 |
| 90 | 9 825 | 218 | 76 | 150 s | 35.56 | 106 | 14 |

**Weapons owned among runs that reached N kills:**
| | 500 | 1 000 | 2 500 | 5 000 | 10 000 |
|---|---|---|---|---|---|
| Wave Blade | 11% | 40% | 67% | 81% | 88% |
| Rifle or better in Slot III | 25% | 88% | 100% | 100% | 100% |
| T3+ in Slot III | 12% | 62% | 87% | 98% | 100% |
| Victoria | 0% | 0% | 12% | 23% | 51% |
| SAYONARA | 0% | 0% | 12% | 24% | 45% |
| **Full set** (SAYONARA + Wave Blade + Victoria) | 0% | 0% | 0.3% | 3.4% | 17% |

Random chests: by 30 min avg 1.5 (23% get none), by 60 min avg 2.9.
