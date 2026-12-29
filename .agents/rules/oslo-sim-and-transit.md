---
trigger: glob
globs: "common.js, sim.js, transit.js, gfx.js, worker.js, portals.js, extra.js, data/transit.json, data/extra.json"
description: "Core simulation, rendering separation, transit determinism, and coordinate invariants for Oslo Simulator."
---

# Simulation, Rendering & Transit Rules

- **Simulation vs. rendering:** `common.js`, `sim.js`, and `transit.js` decide what happens; `gfx.js` and `worker.js` only draw. Do not add `fetch()` calls or gameplay state mutations inside `gfx.js` or `worker.js`.
- **Deterministic timetable:** In `transit.js`, every departure must follow from the simulation clock alone so all racers meet the same vehicles. Never use `Math.random()`, `Date.now()`, `new Date()`, or local time in `transit.js`.
- **Worker bundle contract:** `main.js` builds the tile worker blob by concatenating `common.js`, `earcut.js`, `extra.js`, `portals.js`, and `worker.js` (and `tools/tests/buildings.js` evaluates `common.js`, `earcut.js`, `extra.js`, and `worker.js` inside a Node `vm` context). Keep globals compatible with browser pages, Web Workers, and Node VM without DOM-only assumptions.
- **Coordinate system:** Metres east (`x`) and north (`y`) of `59.91°N, 10.75°E`, covering `x ∈ [-7000, 12000]` and `y ∈ [-8000, 8000]`.
- **Editing transit data:** Use a script rather than hand-editing `data/transit.json` for anything longer than a name.
- **Verification after changes:**
  - After changing routes, speeds, or departures: run `bash tools/tests/verify.sh --fast`, then watch a busy junction such as Jernbanetorget for a few minutes in the game for vehicles that stop for good.
  - After changing `extra.js`, `data/extra.json`, or `tools/city/fronts.json`: run `bash tools/tests/verify.sh --buildings`.
  - After changing how the game draws or starts: run `bash tools/tests/verify.sh --draws`.
