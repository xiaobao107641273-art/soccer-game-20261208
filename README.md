# Dusk Derby Soccer

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/xiaobao107641273-art/soccer-game-20261208/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/xiaobao107641273-art/soccer-game-20261208/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

A complete, original 5-a-side soccer game for the make.fun "Make the best soccer game" bounty. Pure HTML5 Canvas, static files only, zero network requests, WebAudio-synthesised sounds.

**The match:** Ember Foxes (crimson) vs Harbor Gulls (azure) in the Ember Cup Final — a 3-minute match (two 90-second halves, sides swap at half-time) under floodlights at dusk, in front of a bobbing crowd.

**What is in the game**

- A full match that can end: kick-off, two halves, half-time, full-time screen with the result and match stats (shots, passes, possession)
- Ball physics: dribbling, passing with a lead, rising shots, deflections, goalkeeper dives and saves
- Team AI: pressing, shape-holding, support runs, goalkeeper positioning and rushes; AI teammates shoot and pass under pressure
- Restarts: throw-ins, goal kicks and kick-offs after goals; goal celebrations with a banner and a roaring crowd
- Player controls: WASD/arrows to move, Space to pass, K to shoot, X to tackle, Shift to sprint (stamina), Tab to switch player, mouse click to run somewhere or pass to a clicked teammate; P pauses, M mutes
- Atmosphere: dusk sky, floodlights, two tiers of crowd, mowing stripes, marked pitch, nets, shadows, synthesized kick/whistle/cheer sounds

**Controls**

| Key | Action |
| --- | --- |
| WASD / arrows | Move the controlled player (gold ring) |
| Space | Pass (aim with movement keys, or click a teammate) |
| K | Shoot at goal |
| X | Slide tackle |
| Shift | Sprint (drains stamina) |
| Tab / Q | Switch to the nearest player |
| Mouse click | Run to a spot, or pass to a clicked teammate |
| P | Pause · M | Mute · Enter | Start / play again |

**Run it**

```sh
node serve.ts   # then open http://localhost:8080
```

**Screenshots** (real browser renders, staged deterministically with `?shot=<name>&seed=7`):

1. `1-kickoff.jpg` — first-half action, Foxes building an attack, 1–0
2. `2-goal.jpg` — a goal: ball in the net, GOAL banner, crowd erupting
3. `3-save.jpg` — the Foxes keeper diving to smother a Gulls shot
4. `4-fulltime.jpg` — full-time: Foxes 3–2, match stats

**Layout**

- `game/src/config.js` — constants, teams, pitch geometry
- `game/src/random.js` — seeded RNG
- `game/src/world.js` — match simulation: physics, AI, restarts, goals
- `game/src/render.js` — all Canvas drawing: stadium, pitch, players, HUD, screens
- `game/src/input.js` — keyboard and mouse state
- `game/src/audio.js` — WebAudio-synthesised sounds
- `game/src/shots.js` — deterministic screenshot staging
- `game/src/main.js` — bootstrap, fixed-step loop, screen flow

License: MIT.
