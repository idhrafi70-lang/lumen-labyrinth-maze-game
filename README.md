# Lumen Labyrinth — The Sunken Star Garden

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/idhrafi70-lang/lumen-labyrinth-maze-game/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/idhrafi70-lang/lumen-labyrinth-maze-game/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

Entered in the [make.fun best maze game bounty](https://make.fun/bounty/best-maze-game-20261212-1200).

A moonlit maze game for the desktop browser. You are the lantern keeper of a
sunken star garden: three **star seeds** are hidden at the far dead ends of
the labyrinth, and only with all three does the golden **exit portal** unlock.

- **The maze** is generated fresh every run (seeded, so a seed always grows
  the same garden) across five depths, from Dawn Hedge to Star Vault.
- **The map fills as you go** — explored corridors glow warm, the rest sleeps
  under blue fog, and the panel minimap reveals only where you have walked.
- **Every run is timed and counted**: time, steps, score and map percentage
  sit in the header; par steps are shown beside the level picker.
- **Shades** wander the corridors and drift toward your lantern when close;
  being caught costs +5 seconds and sends you back to the gate.
- **Hint** sends fireflies along the true route to the next star seed (or the
  portal) for a few seconds, at a 150-point cost.

## Play

Serve `game/` with any static server, or run `node serve.ts` and open
http://localhost:8080. No network, no build step, no dependencies.

- **WASD / arrow keys** — walk (hold to keep going)
- **Click a tile** — walk the shortest open route there
- **H** hint · **R** restart · **N** new maze · **M** mute · **1–5** level
- **Enter** — next level after escaping

All art is drawn in canvas code and all sound is synthesized with WebAudio.

## Layout

- `game/index.html` — the page; `game/src/` — config, seeded random, maze
  generation + pathfinding, world rules, renderer, input, audio, screenshot
  staging (`?shot=start|play|end&seed=N` plays the real game to that moment)
- `main.ts` — hands the entry in: copies `game/` + `screenshots/` to
  `/output` (or `$MAKEFUN_OUTPUT_DIR`) and writes `dossier.json`
- `vendor/makefun-game.ts` — the make.fun kit library, unchanged
- `screenshots/` — real renders of the game, first by name is the cover

MIT licensed; see `LICENSE`.
