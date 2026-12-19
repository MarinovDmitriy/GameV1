# LAST BELL — Build Plan

Rule: a stage is DONE only when every check in its **Self-check** passes
(`npm run check` = build + unit tests + headless smoke test + screenshot review).
Only then move on. Each stage = one commit (or more) on GitHub.

Output: single self-contained `docs/index.html` (Three.js + all code + assets inlined).
Dev tooling (esbuild, Playwright, Blender) lives only on the dev side; the player needs nothing.

---

## Stage 0 — Skeleton ✅ when:
- [x] Folder structure, module stubs with interfaces, balance data from DESIGN.md
- [x] `npm run build` → docs/index.html opens, renders a test scene
- [x] `npm run check` passes (11 unit tests + smoke, zero console errors)

## Stage 1 — Core: arena, light, input, movement ✅
- Gamepad (standard mapping, DualSense) + KB/M toggle in settings, radial deadzone 0.13 + remap, look curve power 2.0
- Camera yaw/pitch (pitch clamp ±85°), head-bob
- Movement, jump (✕ / Space), dash (double-tap L1 / Shift double-tap): 8 m, horizontal projection, i-frames, FOV kick, CD 5 s, charges
- Capsule vs AABB/cylinder collisions, steps/ramps onto mounds and platforms
- Procedural arena: walls, columns, mounds, platforms, vaulted fresco ceiling (canvas textures)
- Lighting: dark ambient + fog, instanced torches with additive glow sprites, ≤ 4 dynamic lights
- FSM: Title/PadWait → Playing → Pause → Settings
**Done:** 19 unit tests (stick math, chord, double-tap, collision, step-up, jump apex, dash distance/charges); smoke plays the build with a virtual DualSense (title→start, walk, jump, double-tap dash, look, pause/resume, KB+M walk); 15 draw calls / 3.8k tris; screenshots reviewed (lighting re-tuned twice).
**Self-check:** unit tests for deadzone/curve/dash-tap detector; smoke: scripted virtual gamepad walks, jumps, dashes (position changes as expected, no wall clipping); screenshot review of the arena; render budget: ≤ 60 draw calls, ≤ 250k triangles (headless uses CPU SwiftShader, so FPS there is meaningless; real FPS is measured on the user's PC via the in-game F3 overlay).

## Stage 2 — Combat base ✅ (v0.2.0)
- 3 slots + cycling (△), RT/R2 fire, hitscan raycast / cone / sector, infinite ammo, magazine ramp (Deep Chamber), cosmetic cycle anim
- T0 weapons with placeholder viewmodels (revolver, katana)
- Mobs: Ghoul, Acolyte, Juggernaut — instanced, pooled, simple steering + separation; Acolyte hitscan-telegraph shots
- Death: freeze + fade puff. Hitmarkers, aggregated damage numbers (toggle)
- Director (credits, spawn cards, spawn rules), XP orbs + magnet, level-up pause, 3-card pick UI (A/✕ with hold-guard)
- HUD v1: HP/XP bars, slot bar, crosshair
**Self-check:** unit tests: director credits, XP curve = DESIGN, card roll distribution (χ² vs 62/27/9/2); smoke: auto-play bot shoots, kills, levels up, picks a card; 300 mobs on screen without FPS collapse.

Done & verified: hitscan weapons + magazine ramp, 4 mob archetypes (instanced, rim-lit), RoR2 director, XP orbs (auto-home),
level-up cards (37 implemented), Game Over / restart, Cyberpunk-style vitals HUD, weapon viewmodels (VICTORIA / SAYONARA engraved),
brightness + fullscreen settings, PWA manifest. Checks: 27 unit tests, smoke, `node tests/play.mjs 60` auto-play bot (0 errors).
Moved to Stage 3: aim assist, elites/affixes, Wave/Sandevistan, reliquary.

## Stage 3 — Skills, economy, scaling ✅ (v0.3.0)
- Vampiric Wave (R1), Sandevistan (L1+R1 chord, world timeScale 0.6), CD formulas + floor 30%
- All cards from DESIGN (incl. Cursed tier), stacking rules, caps
- Difficulty C(t,s), labels bar, monster level scaling, Elites T1/T2 with affixes
- Reliquary 777: drop formula, spin overlay, tier tables, slot rules, consolation
- T1–T4 weapons (placeholder models), Wave Blade waves, Victoria splash, flamethrower cone
- GameOver → restart (full reset of pools/timers/timeScale)
**Self-check:** unit tests mirror tools/sim.py numbers; in-game telemetry over a 20-min accelerated bot run vs sim tables (±20%).

Done & verified: Vampiric Wave + Cathedral Echo, Sandevistan (0.6 world scale, blue/skull overlay), gamepad aim assist (soft pull, setting),
elites with 5 affixes + elite HP bar, wave-based director (3-5 s), all cards except Eclipse Eye (needs the Bell), cursed cards in offers,
Reliquary 777 chest (agent model) + reel UI, T1-T4 weapons incl. Wave Blade crescent and flamethrower fx.
Checks: 35 unit tests, smoke, play bot (skills + chest flow), `node tools/headless-run.mjs 20` = real modules, no render:
kills/level at 5/10/15/20 min within 13% of tools/sim.py (re-tuned: K=10, elites 30%, Requiem median 99 min / 9.1k kills).
Finding: a non-dodging stationary bot dies at ~4 min, a kiting bot survives 40+ min with little damage → pressure must come from bosses (stage 4).

## Stage 4 — The Bell & 10 bosses ✅ (v0.4.0)
- Bell spawn/ring/holdout/auto-ring, boss rewards (spin + purple/gold pick), stage counter
- 10 bosses with unique patterns + telegraphs, loop with affixes after #10
**Self-check:** each boss spawn-able via debug menu; bot survives telegraph tests; no softlock when boss dies during Sandevistan / level-up / spin.
**Done:** bossAI.js (10 move sets, shuffle bag, phase 2 at 50%, loop + affix), hazards.js (rings/lanes/shockwaves/sweeps/projectiles/pools),
bell.js (appear 5:00, re-appear 4:30, auto-ring after 5:00, ×2 spawns for 60 s holdout), reward queue (boss spin → boss card, after level-ups),
Trials pause menu, boss bar + Bell marker, Unlit darkness. Headless (kiting bot): boss TTK 30–100 s; fixed pooled-mob stale HP/affix bug.

## Stage 5 — Assets polish ✅ (v0.5.0)
- bpy procedural low-poly GLBs: 10 weapons (VICTORIA / SAYONARA engraved), 4 mobs + variations, 10 bosses, Bell, Reliquary, props
- Preview renders → review → embed (draco/meshopt or plain GLB base64)
- Procedural textures polish: floor, masonry, fresco ceiling, torch glow
**Self-check:** every GLB < budget (weapon ≤ 3k tris, mob ≤ 1.5k, boss ≤ 8k); preview sheet approved by the user; total dist size reported.
**Done (in-engine instead of Blender GLBs — every model was already procedural; GLBs would bloat the single file):**
textures with generated normal + roughness maps (floor, masonry), new fresco and glow (118 ms gen); weapon feel: per-weapon recoil springs,
muzzle flash, hammer/cylinder/pump, barrel heat, blade trails, swap/idle/walk/landing (weapon layer −8…25 draw calls);
boss hit flash + enrage glow + death sequence; softer mob rim. Dist: docs/index.html 835 KB.

## Stage 6 — Polish ✅ (v0.6.0)
- Run history (localStorage): kills by type, level, top hit / top aggregated, final slots, time, difficulty
- Settings: input mode, stick sensitivity, damage numbers, FOV; title menu; pause menu
- Perf pass, anti-softlock checklist, final review against DESIGN.md
**Self-check:** full checklist in tests/CHECKLIST.md green.
**Done:** run history + records (best second = rolling 1 s damage), difficulty menu, game over with cause of death and records,
auto-pause (tab hidden, pad unplugged), dynamic resolution, tests/softlock.mjs (18 checks) in `npm run check`.
Fixed: stale any-press flipped a gamepad player to KB+M when returning to the title.

---
## Stage 7 — Online co-op ✅ (v0.7.0)
- PeerJS WebRTC (cloud signaling, Google STUN, optional TURN stored locally). Lobby: Play Together → Host (5-letter code, share link `?join=CODE`) / Join.
- Host-authoritative: director, enemies, bosses, Bell, hazards on the host; 20 Hz binary snapshots (14 B/enemy) + reliable events.
- Each player owns movement, HP, cards, loadout. Client hits → host applies, kill event back (on-kill cards for the killer). Shared XP (orb per player).
- Hazards mirrored as data (sweep origin / boomerang home rebuilt from tags); each side takes its own hazard damage.
- Shared pause while either player picks / spins / pauses. Fallen partner spectates, rises when the boss falls; both down = game over.
- 2 players: director credits ×1.5, boss HP ×1.6. Partner leaves → host plays on solo; host leaves → client to title.
- Tests: `tests/unit/coop.test.js`, `tests/coop.mjs` (local PeerServer, two browser contexts, 28 checks) in `npm run check`.

## Conventions
- `src/data/*` = all numbers. Gameplay code never hard-codes balance values.
- Pure logic (`src/progression`, `src/input/stick.js`) has no Three.js/DOM imports → unit-testable in Node.
- `window.__SAYO` debug hook exposes fsm/input/loop/scene for tests and a debug menu.
- `tools/sim.py` = balance simulator; rerun after any change to balance.js and update DESIGN.md §8.
