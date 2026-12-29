# Oslo Simulator

A browser game set in a true-scale model of Oslo, seen from above. Walk, cycle, drive or take the tram or train through the real streets, hills and buildings.

- **Explore freely:** go wherever you like, by day or night, in summer, rain, fog or snow — and swim in the Oslofjord.
- **Race:** ten linked legs between landmarks, against the clock.
- **Bike courier:** a ten minute shift with orders between real shops and street addresses.
- **Ambulance:** ten minutes to bring patients from real street addresses to Oslo's hospitals, with traffic that gives way to the siren.
- **Fire service:** ten minutes in the fire engine to put out fires across Oslo with the roof water cannon, refilling at the city's five fire stations.
- **Paraglider:** take off from Holmenkollen, find rising air and land on a mark.
- **Build your home:** pick a house in the city, change it and fill the garden. Houses are saved in your own browser; you only log in when you want to claim one and show it to everyone.

## Run it

The game is plain HTML, CSS and JavaScript with WebGL 2. There is no build step. From this folder:

```
python3 -m http.server 8000
```

Then open http://localhost:8000. Opening `index.html` directly from disk does not work, because the game loads its map files over HTTP.

To host it, serve this folder from any static web host. On GitHub Pages, choose *Deploy from a branch*, branch `main`, folder `/ (root)`.

## Shared records

Players type a name to begin. Each name's best results are saved in the player's own browser, and shared with everyone through a small server in `server/`, which runs on Cloudflare Workers with one Durable Object. The game itself is served by GitHub Pages.

- `wrangler.jsonc` describes the server. When the repository is connected to Cloudflare, every push to `main` deploys it. `PAGES` lists the web addresses that may use it.
- `online.js` holds the server's address. Without contact the game works as usual and sends the results later.
- There is no login. Each browser makes a random key, and others only see a hash of it.
- Every leg time is sent with the route that was travelled, and the server refuses times that do not fit (`server/src/check.js`).
- Flights are checked the same way, except landing points, which only have a ceiling. So do the points and times from the ambulance, fire service, taxi, fjord race, sled race and slåball, which come without a route. Courier shifts come with a timestamped pickup and delivery log.
- To hide a name from the lists, add it to `server/src/hidden-names.json`.
- Tests: in `server/`, run `npm install`, then `npm run dev -- --var "PAGES:http://localhost:8126"`, and `npm test` in another terminal.

## Shared houses

`server/src/homes.js` keeps the houses that people show to everyone, in a Durable Object of its own (`Homes`).

- Anyone who logs in may take one free house, their own or not. First come, first served.
- Only a hash of the account and the house itself are stored. No name, e-mail or address is asked for.
- `house.js` holds the rules for a design. The page and the server use the same file.
- `server/src/mcp.js` lets an AI build: the owner gets an address under `/mcp/` in the builder and adds it to their AI as an MCP server. It can look, try a design, save it and undo, for that one house. With the style `custom` it builds a real house from photos, part by part; the photos stay with the AI. `picture.js` draws what the AI sees, from the same shapes as the game.
- Secrets, set with `wrangler secret put`: `GOOGLE_ID`, `GOOGLE_SECRET`, `ID_SALT`, `ADMIN_KEY`. Facebook login is written too, and is off until `FACEBOOK_ID` and `FACEBOOK_SECRET` are set; then one person can take a house with each, and `privacy.html` must mention it. A login without its secrets is not offered. In Google Cloud, make an OAuth client of the type Web application with the return address `https://<the server>/login/google/svar`. Only the scope `openid` is used.
- Apple login is off until `APPLE_ID` (a Services ID), `APPLE_TEAM`, `APPLE_KEY_ID` and `APPLE_KEY` are set. They need a paid Apple developer account: make an App ID with Sign in with Apple, a Services ID with the return address `https://<the server>/login/apple/svar`, and a key for it. `APPLE_KEY` is the text of the `.p8` file on one line, without the first and last line. `server/node/apple-nokler.sh` checks the four with Apple and puts them on the Linux server. Here too one person can take a house with each login. The App Store asks for a choice like this beside Google.
- "Delete my account" (`DELETE /me`) removes the house, the photos and approved fronts, the AI address, the reports and every login of that account, and asks Apple to end the connection. Put the server out before the page when this changes. `delete.html` does the same without the game; Google Play asks for such an address.
- Houses that three people report are hidden. `POST /admin` with `Authorization: Bearer <ADMIN_KEY>` and `{"do":"list"}`, or `show`, `hide` or `remove` with an `id`, handles them.
- The houses can also run on an ordinary Linux server, without Cloudflare: `server/node/serve.js`, with `server/node/oslosim-hus.service` as an example. That is what runs at `hus.oslosim.no`, the address `build.js` uses; `OSLO_HOMES` in the page overrides it.
- Tests: in `server/`, run `node dev/homes.js` (or `node dev/homes.js --node` for the Linux version), and `node --test test/homes.test.js` in another terminal.

## Photos of buildings

A player who has logged in can take a photo of a building, and it gets that wall colour and kind of front for everyone.

- `photo.js` makes the photo small, suggests the building from the position and compass, and shows the result before the player approves it. One approval is enough; the latest one counts, and each player can take back their own.
- `server/src/photos.js` keeps the queue and the approved fronts, beside the shared houses. A photo is deleted when it has been read, or after 30 minutes. At most 30 photos a day for each account. Where, in which direction and when a photo was taken is kept with the approved front. Only `/admin` shows it, not the game or the reader.
- `server/photos/reader.py` runs on a computer with Gemma in Ollama and fetches photos from the queue, so nothing on that computer is open to the network. Gemma sorts out photos that cannot be used and tells the kind of front; the exact colour is measured in the photo.
- `server/photos/closer.py` takes a closer look, with about twenty small questions on parts of the building. It is used for public photos, and for player photos when `--closer`/`CLOSER=1` is set or the quick read disagrees with the follow-up wall/shop check.
- It is off until the server has the secret `WORK_KEY`, which the reader must have too. In the iPhone and Android apps, login and building photos use the native bridge when `OSLO_APP_BRIDGE` is present (older app builds keep them off).
- `POST /admin` with `{"do":"fronts"}` lists the approved fronts, and `{"do":"remove-front","at":[x,y]}` removes one.

Players who turn on “Show me in the city” or join a live race share their live position with others through `City` in `server/src/index.js` without storing it.

## Files

| File | What it does |
|---|---|
| `main.js` | Loading, controls, on-screen display and map |
| `sim.js` | Player, vehicles, traffic and pedestrians |
| `transit.js` | Metro, tram, bus, train and harbour ferry lines and timetable (`tools/city/ferries.js` builds the ferries, `tools/city/trains/` the trains) |
| `race.js`, `courier.js`, `ambulance.js`, `fire.js`, `flight.js` | The rules of each game, and the menu |
| `kollenhopp.js`, `kollen/` | A hidden game: the ski jump at Holmenkollen. It is on purpose not in the menu or on the map, and can only be opened with R close to the hill. `kollen/` is a page of its own, fetched when it is opened, and the only place that uses a library (three.js). Not in the apps |
| `heli.js` | The helicopter at houses with a helipad: taking off, flying and landing |
| `sound.js`, `lang.js` | Procedural Web Audio sound, and Norwegian / English switcher |
| `app.js`, `sw.js`, `manifest.webmanifest`, `icons/` | The game on the home screen of a phone, and the copy that works without a network. On your own computer the copy is off, unless the address ends with `?app`. `tools/icons/icon.py` draws the icons |
| `android/` | The same for Android phones and tablets. Open the folder in Android Studio. Each build copies the game in. The app people download is `gradle assembleRelease`, signed with a key that is not in the project, and put in a GitHub release as `oslosim.apk`. `gradle bundleRelease` makes the package for Google Play; `android/play.md` has the texts and steps. Raise `versionCode` each time |
| `tools/files.py` | The list of files the apps use to fetch what is new from oslosim.no. It is made when the page is published. Merge branches with a merge commit, not squash, or apps built from the branch will not update |
| `ios/` | The game as an iPhone and iPad app with the whole city inside. Open `ios/OsloSim.xcodeproj` in Xcode and choose your own team under Signing. Each build copies the game in with `ios/files.sh`. Login and building photos use `OSLO_APP_BRIDGE` (`ASWebAuthenticationSession` returning to `oslosim://login`). `PrivacyInfo.xcprivacy` tells Apple what `privacy.html` says; change them together. `ios/testflight.md` has the texts and steps for TestFlight. Raise `CURRENT_PROJECT_VERSION` for each upload |
| `rules.js` | The rules a player accepts before anything is shared, and the players and houses hidden on this device. Raise `EDITION` when the rules change, and everybody is asked again |
| `online.js`, `server/` | Shared records and live races: the game's side, and the server |
| `gfx.js`, `worker.js` | Drawing, and building the 3D shapes |
| `extra.js`, `data/extra.json` | Buildings and landmarks drawn by hand (including Monolitten, Nasjonalmuseet, Sørenga sjøbad and Tjuvholmen sjøbad), and which mapped buildings they replace. `tools/` does not touch them |
| `data/holmenkollen.json` | The ski jump in the city, in the same form. Made from the model in `kollen/` by `tools/city/holmenkollen.py`, so change it there |
| `portals.js` | Openings of tunnels for cars, trains, metro and trams: frame, roof, side walls and the dark mouth. Runs in the tile workers |
| `house.js` | Player houses: what a design may contain, its limits, and how it becomes parts. Uses nothing from the page |
| `build.js` | The house builder: picking a house, estimating the lot, the panel (kid-friendly 3-tab mode by default in the Android app, adult mode by default on the web), and touring shared houses |
| `photo.js` | A photo of a real building gives it its colour and front: the player's side |
| `common.js`, `earcut.js`, `flatqueue.js`, `suncalc.js` | Data decoder, polygon triangulation, binary heap for A\* routing, and live Oslo solar altitude |
| `data/ambulance.json` | Hospitals, and call addresses with driving distances, made from OpenStreetMap by `tools/city/ambulance1.py` and `ambulance2.py` |
| `data/cycle.json` | Bike lanes: side, width and colour for each street, made from OpenStreetMap by `tools/city/cycle.py` |
| `data/tunnels.json` | Car tunnels: the level of each piece (when it is not -1), and pairs of pieces that cross or lie side by side without being joined. The numbers are those of the streets in `data/roads.json`. Made from OpenStreetMap by `tools/city/tunnels/`: `tags.py`, `streets.js`, `levels.py` |
| `data/homes.json` | Buildings measured in photos or plans, as lists of simple parts. Made with `tools/city/homegen.py` (a private house), `unigen.py` (Universitetsplassen), `ntgen.py` (National Theatre), `stgen.py` (Stortinget), `dkgen.py` (Deichman Bjørvika), `opgen.py` (the Opera House) and `landmarks.py` (City Hall, the Royal Palace and MUNCH), run in that order. `stground.py` shapes the terrace in front of Stortinget in `data/h2_2.webp`, and `opground.py` the walkable roof of the Opera House and the promenade by its footbridge in `data/h2_2.webp` and `data/s2_2.webp`. No photos are stored |
| `tools/city/fronts.py`, `fronts.json` | Wall colour and kind of front for buildings seen in photos, so far 42 around Majorstuen and 3239 elsewhere in Oslo. The script puts them into the map tiles, and is run after `pack3.py`. The list names the photo on Wikimedia Commons, Panoramax or Mapillary (the last two CC BY-SA 4.0) that each was read from. No photos are stored |
| `fonts/` | The Overpass typeface |
| `data/` | The city, in tiles of 1 x 1 km, plus streets, transit and addresses |
| `tools/city/bridges/dig.py` | Digs out a road where the height scan had left the bank under a bridge, and makes what crosses it a bridge: Drammensveien under the railway at Skøyen, and Ring 3 at Holmenveien and Gjerdrums vei. Run after the scripts that make heights, map tiles, streets and lines |
| `tools/extract/`, `tools/city/` | Scripts that made `data/` from the sources below |
| `CONTRIBUTING.md`, `CLAUDE.md` | How to help, for people and for AI agents |
| `tools/tests/` | Automated play tests. `node tools/tests/transit.js` checks the tram, metro, bus, ferry and train lines. `node tools/tests/trains.js` checks that no two trains touch. `node tools/tests/house.js` checks the rules for player houses. `node tools/tests/draws.js` opens the game in Chrome and checks that the city is drawn (about a minute). `node tools/tests/treecheck.js` checks tree placement |

The scripts in `tools/` are working scripts, kept as they were used. They expect folders under `/home/claude/` (`build`, `city`, `site3`) and the raw downloads, which are too large to keep here: the OpenStreetMap extract of Oslo from BBBike, and Kartverket's 1 m height models (DTM1 and DOM1) from hoydedata.no. To run the game you do not need them.

## Coordinates

Metres east (x) and north (y) of 59.91 N, 10.75 E. The model covers x -7000 to 12000 and y -8000 to 8000.

## Credits and licences

- Map data: © OpenStreetMap contributors, [Open Database License (ODbL)](https://www.openstreetmap.org/copyright). The map data in `data/` is derived from OpenStreetMap and is made available under the ODbL.
- Heights: ©Kartverket, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The height data has been processed for the game.
- Colours and kinds of fronts: our own readings of photos from Mapillary, Panoramax and Wikimedia Commons. The photos themselves are not in the game or in this repository. `tools/city/fronts.json` names the photo each reading was made from.
- `earcut.js`: Mapbox, ISC licence, see `THIRD_PARTY.md`.
- Typeface: Overpass, SIL Open Font License 1.1, see `fonts/OFL.txt`.

The credit line at the bottom of the game must stay visible.
