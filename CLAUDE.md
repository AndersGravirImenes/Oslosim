# For AI agents working on Oslo Simulator

Read `README.md` for what each file does, and `CONTRIBUTING.md` for the fields in `data/transit.json`.

- Plain HTML, CSS and JavaScript with WebGL 2. No build step and no packages in the game. Keep it so.
- Run: `python3 -m http.server 8000`. Check: `node tools/tests/transit.js`, `node tools/tests/house.js`, `node tools/tests/buildings.js` (every building; run it after changing `data/extra.json`, `extra.js` or `tools/city/fronts.json`), and `node tools/tests/draws.js` (needs Chrome, about a minute) if you changed how the game draws or starts. For `server/`: `node dev/homes.js --node`, then `node --test test/homes.test.js` in another terminal. Node 22 or later.
- The code is dense, with short names and comments that say why. Follow the file you are in, and do not reformat lines you do not change.
- Never edit `data/b*_*.json`, `h*_*.webp` or `s*_*.webp` by hand: scripts make them. `data/transit.json` may be edited, with a script rather than by hand for anything longer than a name.
- `common.js`, `sim.js` and `transit.js` decide what happens; `gfx.js` and `worker.js` only draw. A departure must follow from the clock alone, so that everyone in a race meets the same one: no random numbers and no local time in `transit.js`.
- Trams and buses share the streets with traffic. After changing routes, speed or departures, watch a busy place such as Jernbanetorget for a few minutes in the game, and look for vehicles that stop for good.
- `house.js` is also used by the server that keeps shared houses. A change in its rules must still accept houses that are already saved.
- Player names, positions and photos stay where they are today. Do not send anything new to a server without asking.
- Keep the credit line for OpenStreetMap and Kartverket visible.
- Say in the pull request what you tried in the game, and what you did not.
- Commit and push only when the person asks for it.
