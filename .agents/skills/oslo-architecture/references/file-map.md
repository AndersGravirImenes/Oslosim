# Oslo Simulator File Map

Matches `index.html` script order and `README.md`.

## Core Engine & Rendering
| File | Role |
|---|---|
| `index.html` | Page layout, CSS, HUD, start menu, `#credit`, and `<script>` load order |
| `suncalc.js` | Live Oslo solar and moon altitude/azimuth |
| `flatqueue.js` | Binary heap for A\* routing |
| `common.js` | Shared OSM decoder (`Reader`, `b64`, `parseRoads`), parking/cycle/tram lanes, tile splitter |
| `earcut.js` | Polygon triangulation (worker bundle; Mapbox ISC) |
| `gfx.js` | WebGL 2 renderer (drawing only, no `fetch()`) |
| `sim.js` | `City`, `Player`, vehicles, traffic, and pedestrians |
| `transit.js` | Deterministic `Transit` timetable (metro, tram, bus, train, harbour ferry) |
| `extra.js` | Hand-drawn landmarks loader/replacement logic (worker bundle + `buildings.js`) |
| `portals.js` | Tunnel mouths/frames/walls (worker bundle) |
| `worker.js` | Tile mesh and tree builder (worker bundle, drawing only) |
| `race.js` | 10-leg race, transit boarding/riding (`// riding`), shared game menu hooks |
| `main.js` | Asset loading, terrain `hg`/`hgt`, `world`, tile workers, `window.OSLO`, loop |
| `sound.js` | Procedural Web Audio sound |
| `lang.js` | Norwegian Bokmål (`nb`, default) / English switcher |
| `app.js`, `sw.js`, `manifest.webmanifest`, `icons/` | PWA install & offline cache (`?app` on localhost) |

## City Jobs & Free Play
| File | Role |
|---|---|
| `courier.js` | Bike courier 10-minute shift |
| `ambulance.js` | Ambulance shift to Oslo's hospitals |
| `fire.js` | Fire engine shift with roof water cannon & stations |
| `police.js` | Police patrol shift from Grønland |
| `hunt.js` | Discover Oslo treasure hunt (6 stars) |
| `taxi.js` | Taxi shift with smooth-driving tips |
| `fun.js` | Spikersuppa ice, seasonal/free-play fun helpers |
| `flight.js` | Paraglider from Holmenkollen |
| `heli.js` | Helicopter at houses with a helipad |

## Outdoor & Sports Games
| File | Role |
|---|---|
| `slaball.js` | Slåball in Frogner Park |
| `stadium.js` | 100 m sprint at Bislett Stadion |
| `biathlon.js` | Holmenkollen Biathlon |
| `kollenhopp.js`, `kollen/` | Hidden ski jump at Holmenkollen (only page using three.js; excluded from apps) |

## Retro Arcade & Tycoon Games
Loaded after `retro.js` (which defines `OSLO_RETRO`):
- **Arcade / sports events:** `skiordie.js` (Kollen Chaos), `bislett.js` (Bislett Pentathlon), `skate.js` (Skate Oslo), `calgames.js` (Fjord Fun), `cannon.js` (Fortress Duel), `paperboy.js` (Paper Route Oslo), `ullevaal.js` (Penalty King), `osloarcade.js` (City Games), `northug.js` (Nordmarka Ski Marathon)
- **Tycoon / management:** `tycoon.js` (Kristiania Railways 1896), `simtower.js` (Top Floor Oslo), `simcity.js` (Oslo City Planner), `coaster.js` (Park Boss), `hospital.js` (Hospital Boss), `harbor.js` (Harbour Boss), `transport.js` (Transit Boss), `manager.js` (Football Boss), `festival.js` (Festival Boss), `nordmarka.js` (Trail Boss)

## Houses, Photos & Online
| File | Role |
|---|---|
| `house.js` | Shared house design rules & part builder (browser + `server/`, no DOM) |
| `build.js` | House builder panel & touring shared houses (`Homes`) |
| `photo.js` | Client side of building front photos |
| `online.js` | Leaderboard/live-race server address & offline queue |

## Server & Native Apps
| Path | Role |
|---|---|
| `wrangler.jsonc` | Cloudflare Workers config for `server/` |
| `server/src/` | `index.js`, `check.js`, `homes.js`, `mcp.js`, `photos.js`, `picture.js`, JSON config |
| `server/node/` | Linux standalone house server (`serve.js`, `oslosim-hus.service`) |
| `server/dev/homes.js` | Local mock-login runner for `homes.test.js` (`--node` flag) |
| `server/test/` | `homes.test.js` (6 tests), `server.test.js` (needs `npm ci` / wrangler) |
| `server/photos/` | Ollama Gemma photo readers (`reader.py`, `closer.py`) |
| `android/`, `ios/` | Native wrappers copying game files via `build.gradle` and `ios/files.sh` |

## Data, Tools & Tests
| Path | Role |
|---|---|
| `data/` | 1×1 km tiles (`b*_*.json`, `h*_*.webp`, `s*_*.webp` — **generated, never hand-edit**), `roads.json`, `transit.json`, `cycle.json`, `tunnels.json`, `extra.json`, `holmenkollen.json`, `homes.json`, `ambulance.json`, `meta.json`, `race.json` |
| `tools/files.py` | Generates `files.txt` app update manifest during publish/build |
| `tools/city/`, `tools/extract/` | Working scripts that generated `data/` (including `fronts.json` / `fronts.py`) |
| `tools/tests/` | `invariants.js`, `verify.sh`, `transit.js`, `trains.js`, `house.js`, `buildings.js`, `draws.js`, `treecheck.js`, plus focused play scripts |
| `.github/workflows/check.yml` | CI checks (`check`, `draws`, manual `publish` to GitHub Pages on `akselfridstrom-dotcom/Oslosim`) |
