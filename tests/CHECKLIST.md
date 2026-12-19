# LAST BELL — release checklist

`npm run check` runs everything automated below (build → unit → smoke → softlock).

## Automated
| Area | Check | Where |
|---|---|---|
| Economy | difficulty, director waves, elites, XP curve, reliquary odds, cards (cap/floor rules) | tests/unit/stage2–3 |
| Bosses | all 10 bosses use every move and can hurt the player; HP scaling + loop; shared HP parts; parts die with master | tests/unit/stage4 |
| Bell | appear → ready → auto-ring → holdout ×2 spawns → clear → next; Eclipse halves holdout, +50% boss HP | tests/unit/stage4 |
| History | rolling 1 s burst, newest-first cap 50, corrupt storage tolerated, records | tests/unit/stage6 |
| Boot | title, pad-blocked sandbox (permissions policy), keyboard-only start | tests/smoke.mjs |
| Controls | walk, jump, L1 double-tap dash, KB+M dash, pause/resume, controls screen, real mouse clicks on menus, FOV arrows both ways | tests/smoke.mjs |
| Trials | pause → Trials → summon boss through the real Bell flow | tests/smoke.mjs |
| Budget | ≤ 120 draw calls / ≤ 400k tris for the whole frame, incl. the Herald | tests/smoke.mjs |
| Softlock | boss dies during Sandevistan → spin → tribute → play, world speed restored | tests/softlock.mjs |
| Softlock | boss dies with a level-up pending → cards → spin → tribute → play | tests/softlock.mjs |
| Softlock | death with rewards queued + darkness → game over → restart is clean (queue, Bell, hazards, light, time scale) | tests/softlock.mjs |
| Softlock | Trials re-summon while a boss lives: no reward, no stage | tests/softlock.mjs |
| Flow | difficulty menu, game over stats, history saved on death and abandon, history overlay open/close | tests/softlock.mjs |
| Flow | auto-pause on tab hidden / app backgrounded and on gamepad unplugged | tests/softlock.mjs |
| Perf | 300 mobs: AI ≈ 1 ms/step, ~70 calls | tools/stress.mjs |
| Balance | headless real-module runs (kiting bot, bosses on): TTK 30–100 s, economy within 13% of sim | tools/headless-run.mjs |

## Manual (on device)
- [ ] Phone + DualSense: FPS (Create → overlay), dynamic resolution kicks in below 40 FPS and recovers
- [ ] Added to Home Screen → launches fullscreen landscape
- [ ] Every boss feels dodgeable when you stop to aim; telegraphs readable in the Unlit King's darkness
- [ ] VICTORIA / SAYONARA engravings readable in play
- [ ] A full run to boss #3+ with no stalls
