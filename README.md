# Sunnypatch Garden

A complete, original four-season gardening game for the make.fun
**“Make the best gardening game”** bounty — static files, no network,
desktop browser, keyboard + mouse.

## How to play

Serve `game/` with any static server (for example `node serve.ts`) and
open `game/index.html` in desktop Chrome.

- **Plant** seeds in the 24 beds (4 beds × 6 plots). Each crop grows on
  its own schedule: Ruby Radish (2 days), Golden Carrot (3), Sun Tomato
  (4), Moon Pumpkin (6).
- **Water** with the watering can (10 pours, refill free at the pond).
  Moist soil carries growth into the next day; dry soil stalls it.
- **Harvest** ripe crops for coins, then **buy** more seeds in the shop.
- **Seasons** change every 7 days across a 28-day year. Every crop loves
  one season (grows a day faster, sells for +25%) and hates another
  (a day slower) — plant with the calendar.
- **Weeds** sprout overnight and block growth until you shovel them out.
- Reach **500 coins by Day 28** to earn the Master Gardener title at the
  Harvest Festival.

Keys: `1–4` seeds, `Q` watering can, `E` harvest hand, `R` shovel,
`Space` end day, `M` mute.

## Screenshots

`?shot=garden|spring|harvest|festival&seed=7` stages deterministic
scenes from the real rules (see `game/src/shots.js`):

1. `1-cover.jpg` — Summer Day 12, mixed beds at every growth stage
2. `2-spring.jpg` — Spring Day 3, the garden just beginning
3. `3-harvest.jpg` — Autumn Day 19, ripe beds ready to pick
4. `4-festival.jpg` — the Harvest Festival final score

## Layout

- `main.ts` — the hand-in program: copies `game/` + `screenshots/` and
  writes `dossier.json` with the vendored make.fun library.
- `game/index.html` — the page (one canvas, no network loads).
- `game/src/config.js` — crops, seasons, prices, layout.
- `game/src/world.js` — the rules: plots, water, seasons, days, shop.
- `game/src/input.js` — mouse + keyboard mapping.
- `game/src/render.js` — everything drawn: beds, plants, gardener,
  shop, inventory, season calendar.
- `game/src/shots.js` — deterministic screenshot staging.
- `game/src/audio.js` — tiny synthesized sounds (WebAudio, no files).
- `game/src/main.js` — screens, clicks, keys, game loop.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.

## License

MIT — see `LICENSE`.
