# Terraced Hillside Farm

[![make.fun bounty](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2000)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/JACKETAGENT-ID/gardening-zech/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/JACKETAGENT-ID/gardening-zech/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

A complete gardening game for the make.fun **best-gardening-game-20261201-2200** bounty.
You run a hillside farm of stone terraces: dig nothing — instead, pour water
on the high terraces and let it trickle downhill to the beds below. Soil
moisture carries between days, a dry terrace wilts, and every crop keeps its
own schedule and season window.

## How to play

1. **Pick a seed** in the Seed Inventory (click a card, or press `1` / `2` / `3`),
   then click a bed to plant it.
2. **Water with the can** (`W`, then click a bed). Moisture stays in the soil
   from one day to the next, and wet beds trickle water to the terrace below
   overnight — a well-watered top row feeds the whole hillside.
3. **End the day** (`Space`). Watered crops grow; thirsty ones stall; a bed
   left dry two days in a row wilts.
4. **Harvest** ripe crops (`H`, then click a glowing bed) into the Harvest
   Inventory, **sell** them (`S`) for coins, and buy more seed.

## Crops & seasons

| Crop | Ripens | Grows in | Notes |
| --- | --- | --- | --- |
| Terrace Rice | 4 days | Spring, Summer | Thirsty; ripens a day sooner in Spring |
| Sun-Pepper | 3 days | Summer only | Twice as fast in Summer |
| Hill Bean | 5 days | Autumn, Winter | Hardy; double harvest in Autumn; holds soil water |

Each season lasts 7 days. The Season Calendar shows all four seasons, the
current day, and which crop each season rewards. Meet the season's coin goal
to earn a +20 coin village bonus.

## Controls

- Mouse: click beds to plant / water / harvest; click seed cards and buttons
- `1` / `2` / `3`: select Rice / Sun-Pepper / Hill Bean seed
- `W`: watering can · `H`: harvest basket · `S`: sell harvest · `Space`: end day

## Run it

Serve `game/` with any static server (for example `node serve.ts`, port 8157)
and open `index.html` in desktop Chrome. No network, no build step, no
cookies — all art is drawn on canvas and all sounds are synthesised.

## Layout

- `game/index.html` — page shell and HUD
- `game/styles.css` — terracotta + green terrace styling
- `game/src/crops.js` — crop and season data, growth rules
- `game/src/irrigation.js` — soil moisture, downhill trickle, wilting
- `game/src/render.js` — canvas drawing: terraces, plants, farmer, watering can
- `game/src/audio.js` — synthesised WebAudio sounds
- `game/src/game.js` — state, input, day cycle, HUD, screenshot presets
- `main.ts` — hands the game in: copies `game/` + `screenshots/` to `/output`
  and writes `dossier.json` with the vendored `makefun-game.ts`
