# Serut Es — Tropical Curling Club

[![make.fun](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/4carakter/best-curling-game-20261228/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/4carakter/best-curling-game-20261228/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

Entry for the make.fun bounty **Make the best curling game**:
<https://make.fun/bounty/best-curling-game-20261228-2125>

A complete curling match in a lantern-lit timber hall: **Merah** (you, chili
red) against **Langit** (the AI skip, sky blue). Four ends, eight stones a
side per end, the hammer throwing last, and a top-down sheet with the house,
both teams' stones, sweepers and their frosty brush trail — end, hammer and
score always on screen.

![Sweeping a stone toward the house](screenshots/1-sweep.jpg)

## How to play

- **Mouse** aims (dotted line previews the curl) · **hold SPACE / mouse** to
  charge power, release to deliver · **← →** fine aim
- **Q / E** set the turn — the stone bends harder as it slows
- While your stone slides, **hold the mouse / mash S to SWEEP**: the brushes
  melt a film of water, so the stone carries farther and holds its line
- Real rules: hog-line and back-line removals, only the team nearest the
  button scores (one per counting stone), the non-scoring team takes the
  hammer, blank ends keep it, a tied match goes to an extra end
- The Langit skip reads the house and calls draws, centre guards, freezes,
  peels and takeouts — three difficulties (1 / 2 / 3 on the title screen)
- Granite collisions with momentum transfer, procedural WebAudio ice rumble,
  clack and brush swish · **H** help · **P** pause · **M** mute · **R** restart

## Run

Static files, no build step, no network: open `game/index.html` in desktop
Chrome, or serve locally with `node serve.ts`. Tests: `node tests/test.mjs`.
Hand-in: `MAKEFUN_OUTPUT_DIR=out node main.ts`.

Original idea, art (all canvas-drawn), names and procedural WebAudio sounds.
MIT license.
