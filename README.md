# 🌻 Sunpatch Hollow

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/Tuapaaas/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/Tuapaaas/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

**Sunpatch Hollow** is a complete, original 2D gardening game that plays offline in a desktop browser from static files. Plant seeds, water them, watch them grow through the seasons, harvest the ripe crops and sell them for coins — then spend the coins on more seeds and chase the season goal.

## How to play

- **Plant** — pick a seed in the Seed Shop (left panel), take the Trowel, and click an empty plot.
- **Water** — take the Watering Can and click a plot. Watered soil stays damp for two days, and only watered crops grow overnight.
- **Grow** — press **End Day** (or `E`). Watered crops grow a stage; crops in their favourite season grow two stages.
- **Harvest** — when a crop is ripe (★ RIPE ★), take the Harvest Basket and click it.
- **Sell** — press **Sell All** (or `S`) to turn the harvest basket into coins. In-season crops sell for +50%.
- **Seasons** — a year is Spring, Summer, Autumn, Winter, seven days each. Every crop has one favourite season: lettuce and carrots love Spring, tomatoes and sunflowers love Summer, pumpkins love Autumn, frostberries love Winter. Planting against the season is the real choice: a slow pumpkin planted in Spring still pays, but the same seed in Autumn pays half as much again and grows twice as fast.
- **Goal** — earn 120 coins in a season. The progress bar in the right panel tracks it.

## Controls

| Input | Action |
| --- | --- |
| Mouse click | Use the tool in hand on a plot / button / seed |
| `1` `2` `3` `4` | Watering Can / Trowel / Harvest Basket / Shovel |
| `E` | End Day |
| `S` | Sell All harvest |
| `M` | Mute / unmute sound |

## Layout

```
game/
  index.html        the page (loads the game)
  style.css         page shell styles
  js/main.js        boot, input, main loop, ?shot= screenshot states
  js/crops.js       the crop catalogue (growth times, prices, seasons)
  js/garden.js      beds, plots, planting / watering / harvest rules
  js/seasons.js     the four-season calendar
  js/audio.js       synthesised WebAudio sounds (no audio files)
  js/render.js      all canvas drawing (beds, plants, HUD, tools)
main.ts             hands the entry in (copies game/ + screenshots/, writes dossier.json)
serve.ts            tiny local static server: node serve.ts
screenshots/        1-cover, 2-play, 3-harvest — real renders of the game
vendor/             makefun-game.ts (kit file, unchanged)
```

Everything is drawn in code (Canvas 2D shapes) and every sound is synthesised in code (WebAudio oscillators). No libraries, no network requests, no build step.

## Screenshot states

The game reads `?shot=` at boot for reproducible screenshots:

- `?shot=start` — a fresh garden with crops at varied growth stages
- `?shot=play` — mid-game: watering can in hand, mixed growth, stocked basket
- `?shot=end` — harvest festival: ripe beds, full basket, season summary

## Play it locally

```sh
node serve.ts
# open http://localhost:8080
```

## License

MIT — see [LICENSE](LICENSE).
