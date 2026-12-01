# VOIDBLOOM — a neon reef arena

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/algifarri/makefun-best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/algifarri/makefun-best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

An original arcade game for the [make.fun bounty](https://make.fun/bounty/best-arcade-game-20261201-2000). You pilot a bloom-ship through a neon reef: blast the thorns, drink the pollen, and do not die. Waves escalate from drifting thorns to charging darts, splitting hexes and orb-weaving spinners — and a kill made up close pays the BRAVE bonus.

## How to play

Serve `game/` with any static server (`node serve.ts`, then open http://localhost:8080) — the game runs fully offline, no network requests, no libraries.

|  | Key |
|---|---|
| Fly | WASD / arrow keys |
| Aim | Mouse |
| Fire (hold) | Mouse button, or Space |
| Dash | Shift, or right-click |
| Pause / mute | P or Esc / M |
| Instant restart | R |

The score sits at the top, your ships in the top-left corner, the wave number top-right. Chain kills to build the combo multiplier (up to x8); it fades after three seconds without a kill. Clearing a wave pays a bonus. Pollen is worth points, hearts grant an extra ship, stars grant six seconds of rapid fire. Lose all three ships and the game over screen shows your final score, the wave you reached, and how many thorns you shattered.

## Layout

- `game/index.html` — the page; `game/src/main.js` — the boot, the frame loop, the screens
- `game/src/config.js` — every tuning number in one place
- `game/src/world.js` — the arena: the ship, the thorn kinds, waves, scoring, collisions
- `game/src/render.js` — all drawing: the reef, the thorns, the ship, the HUD
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — sounds synthesised with WebAudio, no audio files
- `game/src/shots.js` — the staged screenshot scenes (an autopilot plays the real rules)
- `game/src/random.js` — the seeded generator behind the reef
- `main.ts` — the hand-in program (copies `game/` + `screenshots/`, writes `dossier.json`)
- `screenshots/` — four real renders of the game's own code
