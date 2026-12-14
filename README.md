# WAGGLEDANCE — smoke, sting and pheromone trails on a 108-hex hive war: 10 classes, 40 abilities, 18 foes, 6 bosses, 18 maps, 14 terrains, 16 relics

[![make.fun bounty](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/competitions/best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Abkhas/tactics-vm-waggledance-entry/rank.svg)](https://make.fun/competitions/best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Abkhas/tactics-vm-waggledance-entry/reward.svg)](https://make.fun/competitions/best-turn-based-tactics-game-20261213-1600)

Turn-based tactics on a 12×9 = 108-hex apiary. Queen Vespa the Usurper and her
hornet court race your hive to 60 nectar in 12 turns while a beekeeper's smoke
wall eats one column a turn and reaches the hive on turn 10.

Every decision is priced on the sheet before you commit:

- **Sting = permadeath.** 11–14 damage, the stinger dies either way, morale −1.
  Blind pressing is negative-EV by construction.
- **Smoke calms hornets and blinds your own hit** (−10 inside, smoked bees
  cannot sting), and the smoke option costs 6 nectar to drift.
- **Pheromone trails** give +15 hit and +1 move along gold hexes; foes break
  them and the log says exactly what you lost.
- **Waggle dance** marks a hex for +15 hit next turn — and Vespa reads the
  dance and repositions. Priced information.
- **Forecast is complete:** hit % with every signed modifier, damage range,
  HP → HP, KILL or not, counter damage, tempo, and who dies.

10 classes × 4 abilities = 40 priced abilities, 18 foe types with telegraphed
intents, 6 named bosses with phase-2 at half HP, 18 campaign maps with stars
and par, 14 terrains with real move/hit/cover effects, 16 relics picked
1-of-3 between maps (relic / recruit / repair). Roster wounds and permadeath
persist; the run can be lost.

## Play

Open `game/index.html` in desktop Chrome (offline, no network), or serve the
repository root. Click a bee, click a highlighted hex to move, press 1–4 or
click an ability, click a foe to resolve it. Space ends the turn, M opens the
18-map campaign, R restarts. `#shot1`–`#shot4` load the screenshot states.

## Layout

- `game/index.html` — static page, canvas 1024×640
- `game/src/data.js` — audited tables: classes, abilities, foes, bosses, maps, terrains, relics
- `game/src/sim.js` — hex sim, forecast math, trails/smoke/waggle/nectar/morale
- `game/src/render.js` — board, headline fork, turn order, forecast panel
- `game/src/main.js` — input, screens, campaign progress
- `main.ts` — hand-in: copies `game/` + `screenshots/` to `/output`, writes the dossier
- `vendor/makefun-game.ts` — kit library, unchanged
- `screenshots/` — 4 real renders, cover first

MIT licensed. Built for the make.fun turn-based tactics bounty:
https://make.fun/competitions/best-turn-based-tactics-game-20261213-1600
