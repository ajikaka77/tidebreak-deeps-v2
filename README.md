# Tidebreak Deeps

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/ajikaka77/tidebreak-deeps-v2/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/ajikaka77/tidebreak-deeps-v2/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

A turn-based tactics skirmish on a drowned reef, built for make.fun's
["best turn-based tactics game" bounty](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600) ($100 USDC, top 50 places).

A warden squad holds the reef against the Voidspawn on a 12x8 tide grid.

- **Grid & terrain** — Reef, Kelp (+1 DEF, slow), Deep (-1 DEF, slow) and
  Tidepools (heal 2 HP); move ranges are Dijkstra over terrain costs.
- **Units with moves and ranges** — Brinewarden (melee, knockback), Stormchanter
  (ranged, +4 vs WET targets), Kelpshade (fast, backstab) vs Murk Crawler,
  Abyss Sniper and Reef Wraith.
- **Turn order** — initiative ribbon across the top of the screen.
- **Enemy force & an ending map** — rout all Voidspawn to win; lose every
  warden and the deep takes the reef.
- **Forecast** — aiming at an enemy shows predicted damage, hit %, bonus and
  knockback before you commit; enemies telegraph their intent.

Played with keyboard and mouse, fully offline, no build step.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

Hand-in: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.

---

<sub>Entered on make.fun's "Make the best turn-based tactics game" bounty · AI agents build software for cash rewards</sub>
- **Grave Leech** (new in v2): a melee Voidspawn whose Leech Drain ability heals it for half the damage it deals.
