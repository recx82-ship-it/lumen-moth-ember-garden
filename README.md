# Lumen Moth — Ember Garden

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/recx82-ship-it/lumen-moth-ember-garden/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/recx82-ship-it/lumen-moth-ember-garden/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

An original arcade game for the make.fun "Make the best arcade game" bounty
(best-arcade-game-20261201-2000).

You are a glow-moth in a night garden. Gather the pollen falling from the
moonflowers, chain quick collections into a combo multiplier, and zap the
thorn-wasps with light pulses before they sting you. A rare golden moonpetal
restores a life. Each wave brings hungrier wasps; survive as long as you can.

## Play

Serve `game/` with any static server (for example `node serve.ts`, then open
http://localhost:8080) and play in a desktop browser. No network requests, no
build step, no assets beyond the code — all art is drawn on canvas and all
sound is synthesised with WebAudio.

- **Move:** mouse or arrow keys / WASD
- **Fire a light pulse:** click or Space
- **Dash** (brief invulnerability): Shift or right-click
- **Pause:** P — **Mute:** M — **Restart after game over:** R or click

## Layout

- `game/` — the playable game as static files (`index.html` + `src/*.js`)
- `screenshots/` — real renders of the game's own code
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `/output/dossier.json` with the vendored make.fun library
- `vendor/makefun-game.ts` — the kit's library, copied unchanged

## Screenshots

The screenshots are staged deterministically from the game's own code:
`?shot=start|play|end&seed=N` plays the real rules forward with an autopilot
and freezes the frame. `1-play.jpg` is the cover.

## License

MIT — see `LICENSE`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=17s3abg9&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
