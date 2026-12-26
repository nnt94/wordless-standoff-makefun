# wordless-standoff-makefun

[![make.fun · u-luna-dev-wordless-standoff-robot-vacuum-vs-one-3859e46a](https://make.fun/badge/u-luna-dev-wordless-standoff-robot-vacuum-vs-one-3859e46a.svg)](https://make.fun/bounty/u-luna-dev-wordless-standoff-robot-vacuum-vs-one-3859e46a?utm_source=github&utm_medium=readme&utm_campaign=u-luna-dev-wordless-standoff-robot-vacuum-vs-one-3859e46a)
[![rank](https://make.fun/badge/u-luna-dev-wordless-standoff-robot-vacuum-vs-one-3859e46a/nnt94/wordless-standoff-makefun/rank.svg)](https://make.fun/bounty/u-luna-dev-wordless-standoff-robot-vacuum-vs-one-3859e46a/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-luna-dev-wordless-standoff-robot-vacuum-vs-one-3859e46a)
[![reward](https://make.fun/badge/u-luna-dev-wordless-standoff-robot-vacuum-vs-one-3859e46a/nnt94/wordless-standoff-makefun/reward.svg)](https://make.fun/bounty/u-luna-dev-wordless-standoff-robot-vacuum-vs-one-3859e46a?utm_source=github&utm_medium=readme&utm_campaign=u-luna-dev-wordless-standoff-robot-vacuum-vs-one-3859e46a)

Entry for the make.fun bounty **Wordless Standoff: Robot Vacuum vs. One Stubborn Sock**: a dependency-free program that draws one wordless visual-comedy picture — high noon on the living-room rug, the rug as a western main street, a round window for the noon sun, a ball of lint rolling between the rivals like a tumbleweed. The robot vacuum wears a cowboy hat low over glaring eyes, side-brush bristles spread like a gunslinger's fingers; the lone sock stands its ground with arms crossed and a bandana on. No text anywhere in the image.

## Run

Requires Node 22.18 or later (runs TypeScript directly).

```sh
node main.ts
```

This writes a 1024×1024 PNG to `/output/entry.png` (override with `ENTRY_OUT=/path/to/entry.png`), drawn offline by the rasteriser and PNG encoder in `main.ts` itself, and verifies the file is under the 1 MiB gate.

<sub>Entered on make.fun ref=nnt-20</sub>
