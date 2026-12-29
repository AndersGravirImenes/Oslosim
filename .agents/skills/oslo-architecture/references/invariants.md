# Oslo Simulator Invariants & Regression Traps

Use this checklist when planning, implementing, or reviewing changes.

## Hard Architectural Invariants
1. **Zero build step:** plain HTML, CSS, JS, WebGL 2. No bundler and no npm packages in the game itself (`server/` has devDependency `wrangler`; `kollen/` is the sole exception using three.js and is excluded from the apps).
2. **Generated map data:** never hand-edit `data/b*_*.json`, `data/h*_*.webp`, or `data/s*_*.webp`. Only scripts under `tools/` make them. For `data/transit.json`, use a script for anything longer than a name.
3. **Simulation / rendering split:** `common.js`, `sim.js`, and `transit.js` decide what happens; `gfx.js` and `worker.js` only draw (no `fetch()`).
4. **Deterministic `transit.js`:** departures follow from the simulation clock alone — no `Math.random()`, `Date.now()`, `new Date()`, or local time.
5. **Worker & Node-VM compatibility:** `common.js`, `earcut.js`, `extra.js`, `portals.js`, `worker.js` run in a concatenated Web Worker blob (`main.js`) and (minus `portals.js`) inside Node `vm` (`tools/tests/buildings.js`).
6. **`house.js` dual runtime & backwards compatibility:** shared with `server/`; no DOM access, and saved houses created under older rules must remain accepted.
7. **Privacy boundary:** player names, positions, and photos stay where they are today. Do not send new data to any server without asking.
8. **Attribution:** keep `#credit` visible with both `OpenStreetMap` and `Kartverket` links on every screen and viewport.
9. **Publish whitelist:** `tools/files.py` only publishes `*.js` (root), `index.html`, `privacy.html`, `manifest.webmanifest`, `THIRD_PARTY.md`, `data/`, `fonts/`, `icons/`. Keep agent tooling under `.agents/` and `tools/` so it never ships to players or apps.
10. **Git workflow:** merge branches with a merge commit (not squash) so app `files.txt` history matching keeps working (`README.md`). Commit/push only when explicitly requested.

## Regression Traps From Recent Bugfixes
- **Mirrored steering / aim:** verify left/right keys and touch controls match screen-left/screen-right under the active camera (caught in `paperboy.js`, `skate.js`, `calgames.js`, `ullevaal.js`, `osloarcade.js` in `17137db`).
- **World placement:** verify mini-game courses, rails, and props sit off water, houses, and trees unless intended (e.g. Bygdøy allé, Rådhusplassen, Operataket west slope, Tjuvholmen deck).
- **Stale state on exit / switch:** leaving a mini-game (especially during countdown) must stop countdowns, hide `OSLO_RETRO.gauge(false)`, clear body mode classes, clear stale street signs/speedometer readings, and suppress other games' triggers during an active run (caught in `5158cc6` and `17137db`).
- **Mobile portrait & landscape layouts:** verify HUD/score doesn't cover the player, keycap hints (`<kbd>`) are hidden on touch devices, and `#credit` stays visible.
- **Bilingual text (`lang.js`):** default locale is `'nb'` (Norwegian Bokmål). Add translations for every new English UI string, label, or hint.
- **Encoded shader/mesh limits:** watch packed attribute ranges (e.g., `5158cc6` fixed walkers/runners disappearing when a step counter crossed `90–140`, which overlapped a tunnel-cut sentinel).
