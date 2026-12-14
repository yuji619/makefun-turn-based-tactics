[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/yuji619/makefun-turn-based-tactics/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/yuji619/makefun-turn-based-tactics/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

# Thornbanner Tactics

A turn-based tactics campaign in three maps. The Ashen Company has seized the
vale; lead five heroes — Bram the knight, Sella the lancer, Wren the archer,
Odric the embermage and Mira the dawncleric — across the Ember Ford and the
Ruins of Cael, then bring down Warlord Vex at Thornbanner Keep. Every map
ends: rout the enemy force, or fell the warlord, before the turn limit runs out.

![The battlefield: grid, move and range highlights, turn order, danger zone](screenshots/1-battlefield.jpg)

## The campaign

- **A grid that matters** — 12×9 battlefields with pinewood (+1 DEF, −15% enemy
  hit), highland (+1 DEF, +10% hit, bows reach one tile further), watchforts
  (+2 DEF, heal 3 HP a turn), rivers crossed only at bridges, and ruined walls.
  Movement is true pathfinding over terrain costs; enemies block your path.
- **Units with moves and ranges** — click a hero and the board shows blue move
  tiles and the red attack-range ring; five classes with distinct movement
  (3–6), ranges (melee, 1–2, a bow's 2–3 dead zone) and a rechargeable special
  ability each: Shield Slam stuns, Thorn Charge rewards distance, Sky Volley
  out-ranges counters, Cinder Nova splashes, Dawn Radiance heals the line.
- **An exact battle forecast** — before you commit, the panel shows damage,
  hit %, crit chance and damage, whether the strike is lethal, and exactly
  what counter-attack comes back. Defenders counter when you stand in their
  range; nobody counters a killing blow.
- **A turn order you can read** — the strip across the top lists every unit by
  speed, greys out those who have acted, and rings whoever is moving. Toggle
  the **danger zone** to hatch every tile the enemy can strike next turn.
- **An enemy that plays** — raiders, brutes, stalkers, hexers and a warlord
  evaluate every tile they can reach: expected damage, kill bonuses, the
  counter they would eat, defensive ground — and a taste for your back line.
- **A campaign, not a skirmish** — heroes gain XP from hits, kills and mending,
  level up, and carry levels and 60%-mended wounds between maps. Three
  difficulties, a turn limit per map, and a graded (D–S) victory settlement.

![Battle forecast: exact damage, hit, crit and counter](screenshots/2-forecast.jpg)

## Controls

| Input | Action |
| --- | --- |
| Mouse click | Select hero, move on blue tiles, target a pulsing enemy, confirm |
| Tab | Next hero who can still act |
| Arrow keys + Enter | Move the cursor, confirm a tile |
| E or Space | End turn |
| D | Toggle enemy danger zone |
| Esc | Cancel targeting / clear selection |
| M | Mute / unmute |
| H | Help |

## Running it

The game is static files under `game/` with no build step and no network
requests — every figure and tile is SVG drawn in code, every sound is
synthesised with WebAudio. Serve it locally with Node 22:

```sh
node serve.ts        # then open http://localhost:8080
```

Any static HTTP server pointed at `game/` works just as well. Screenshot
states are deterministic: `?shot=battlefield|forecast|enemy|victory&seed=7`
(see `shots.json`). The make.fun entry program is `main.ts`; outside the
grader, `MAKEFUN_OUTPUT_DIR=out node main.ts` writes the dossier.

## Layout

- `game/` — the playable game (`index.html`, `style.css`, `src/data.js`,
  `src/main.js`, `src/audio.js`)
- `main.ts` — entry program that hands in `game/`, `screenshots/` and the dossier
- `vendor/makefun-game.ts` — make.fun library, copied from the kit unchanged
- `serve.ts` — tiny static server for local play
- `screenshots/` — real renders of the game (see `shots.json`)

MIT licensed. Original names, art, sounds and numbers throughout.
