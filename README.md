# Survival

**Raft, but in space.** A static, no-build browser survival game by LeFunStuff.

You drift on a small scrap platform among the stars. Debris floats past — grapple it in, expand your hull, install life support, and keep oxygen, food, water and power alive while micrometeorites, solar flares and a void shark try to end the run. Derelict stations drift by for looting. Permadeath; score is survival.

## Play

Open `index.html` in any browser, or play the GitHub Pages build:
https://lefunstuff.github.io/Survival/

Phone-first (Android portrait), touch controls, run autosaves in `localStorage`.

## How to play

- **Hook** — tap drifting debris to grapple it in (scrap, ice, polymer, electronics, food packs, O₂ canisters). Tap your platform to walk there.
- **Build** — hull tiles to expand; solar panel, O₂ recycler, water purifier, storage crate, thruster.
- **Craft** — harpoon (tap the void shark to fight it), cooked meals.
- **Use** — eat, drink, melt ice, crack O₂ canisters.
- Hazards: micrometeorites smash tiles, solar flares drain power, the void shark bites platform edges off.
- Derelict stations: tap to dock and loot before they drift away.

## Version

v0.1 — first playable: core hook/expand/craft loop, five survival stats, hazards, derelicts, permadeath + legacy best score, local save.

## Tech

Plain HTML/CSS/JS, canvas rendering, no build step, no dependencies. `index.html` + `css/main.css` + `js/game.js`.
