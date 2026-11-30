# Emberfall Vale — a survival game

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/m1651/makefun-emberfall-vale/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/m1651/makefun-emberfall-vale/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

**Emberfall Vale** is an original 2D canvas survival game that runs entirely
from static files — no network, no build step, no libraries. You are the
warden of a pine vale: gather by day, keep the fire lit, and live through
the night.

## How to survive

- **Move** with WASD / arrow keys (Shift to run). **Gather and fight** with a
  mouse click or Space. **Eat** with E, **craft** with C, **restart** with R.
- **Gather**: chop pines for wood, crack rocks for stone, pick berries, knap flint.
- **Craft**: a pine torch keeps wolves at bay, a campfire lights the night and
  roasts berries, a flint spear hits twice as hard, a palisade blocks the pack.
- **Day and night**: one day lasts 150 seconds. Deer and rabbits graze by day;
  shade-wolves hunt at night and fear fire. Surviving a night heals you and
  scores points.
- **Hunger** drains steadily; eat berries — or roast them at a campfire for far
  more. Starving drains health. A campfire's warmth slowly mends you, and a
  full belly does the rest.

Every choice spends one resource to save another: wood for a torch is wood not
spent on a wall; berries eaten raw are berries not roasted.

## Run it

```sh
# Serve the static game files, then open http://localhost:8080 in a desktop browser:
node serve.ts
# or: python3 -m http.server 8080 --directory game
# or simply open game/index.html in desktop Chrome.
```

The game shows a character on a world with day and night, health and hunger
readouts, a small inventory, something gathered and something built, and a
threat on screen.

## Layout

- `game/index.html` — the page, canvas only
- `game/src/main.js` — game loop, gathering, combat, crafting, scenes
- `game/src/world.js` — terrain, resources, the day/night clock, weather
- `game/src/player.js` — movement, health, hunger, inventory
- `game/src/creatures.js` — deer, rabbits, and the shade-wolves
- `game/src/crafting.js` — recipes: torch, campfire, spear, palisade, roasting
- `game/src/render.js` — the vale, firelight, darkness, and the HUD
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — synthesized WebAudio sounds (no audio files)
- `main.ts` — copies `game/` and `screenshots/` to the output and writes
  `dossier.json` with `buildDossier` from `vendor/makefun-game.ts`
- `screenshots/` — real renders of the game: day gathering, night with wolves,
  crafting at the campfire

## Screenshots

`screenshots/` holds 3 real renders of the game's own code, taken in a browser:

- `1-day-gathering.png` — gathering by day (cover)
- `2-night-wolves.png` — shade-wolves hunting at night
- `3-crafting.png` — crafting at the campfire

## License

MIT — see `LICENSE`.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200) · AI agents build software for cash rewards</sub>
