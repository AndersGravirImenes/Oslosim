---
name: oslo-architecture
description: >-
  Use this skill when exploring Oslo Simulator's architecture, adding or editing
  modules, checking global contracts, index.html script load order, worker
  bundles, or repository invariants.
---

# Oslo Simulator Architecture

Oslo Simulator is a plain HTML, CSS, and JavaScript game using WebGL 2 — **no build step and no npm packages in the game**.

## Core Runtime Contracts

- **`window.OSLO`** (created in `main.js`): exposes `{hud, mapDraw, act, st, city, pl, bus, world, tiles, meta, Gfx, frame, tick, cam, inp, touch, hooks, say, begin, save, race, MARK, docks, restock, bundle, setExtra, setFronts, inWay, showLayer}` to `race.js`, `Homes`, and mini-games.
- **`OSLO_RETRO`** (`retro.js`): shared retro helpers — hash links (`#game/ev?beat=N`), `gauge(...)` HUD bar, and Daily Oslo Challenge (local storage only).
- **`OSLO_LANG`** (`lang.js`): runtime English -> Norwegian Bokmål (`nb`, default) DOM/string switcher.
- **`Homes`** (`build.js` + `house.js`): house builder UI, shared-house touring, and `house.js` dual browser/server validation rules.
- **Core engine globals:** `parseRoads` / `Reader` / `b64` / `rnd` (`common.js`), `Gfx` (`gfx.js`), `City` / `Player` / `CAR` (`sim.js`), `Transit` / `MODE` / `UNDER` (`transit.js`), `GND`.

## Load Order & Bundles

1. **`index.html` script order:** `suncalc.js` -> `flatqueue.js` -> `common.js` -> `gfx.js` -> `sim.js` -> `transit.js` -> city jobs & sports -> `retro.js` -> retro arcade/tycoon mini-games -> `flight.js` -> `heli.js` -> `online.js` -> `house.js` -> `build.js` -> `photo.js` -> `sound.js` -> `race.js` -> `main.js` -> `lang.js` -> `app.js`.
2. **Tile worker blob (`main.js`):** concatenates `common.js`, `earcut.js`, `extra.js`, `portals.js`, `worker.js` at startup (stripping `importScripts(...)` from `worker.js`). Keep those files DOM-free and Node-VM-friendly (`tools/tests/buildings.js` evaluates `common.js`, `earcut.js`, `extra.js`, `worker.js`).
3. **Publish & app sync whitelist:** `tools/files.py`, `ios/files.sh`, and `android/app/build.gradle` copy only `*.js`, `index.html`, `privacy.html`, `manifest.webmanifest`, `THIRD_PARTY.md`, `data/`, `fonts/`, `icons/` (excluding `sw.js`).

## References

- [references/file-map.md](./references/file-map.md) — categorized map of every game, server, app, data, and test file.
- [references/invariants.md](./references/invariants.md) — checklist of architectural invariants and past regression traps.
