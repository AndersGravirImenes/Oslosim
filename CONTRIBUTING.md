# Help improve Oslo Simulator

*Norsk lenger ned.*

The game is at [oslosim.no](https://oslosim.no). It is published from `main` in [akselfridstrom-dotcom/Oslosim](https://github.com/akselfridstrom-dotcom/Oslosim), so send pull requests there.

## Found something wrong?

[Tell us in a form](https://github.com/akselfridstrom-dotcom/Oslosim/issues/new/choose). You need a free GitHub account, but no code. For trams, metro and buses, say which line and which stop.

Is the real map wrong, such as a missing stop or a street that has moved? Fix it in [OpenStreetMap](https://www.openstreetmap.org). The game's lines come from there, and are brought in again now and then.

## Want to change it yourself?

New here? Pick one of the [good first issues](https://github.com/akselfridstrom-dotcom/Oslosim/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22).

1. Fork this repository, and make a branch.
2. Run it: `python3 -m http.server 8000`, and open http://localhost:8000. There is no build step.
3. Make one change at a time.
4. Check it: `node tools/tests/transit.js` and `node tools/tests/house.js` (and `node tools/tests/treecheck.js` if you changed trees, streets or tiles, and `node tools/tests/draws.js`, which needs Chrome, if you changed how the game draws or starts). You need Node 22 or later.
5. Try it in the game, and open a pull request. Say what you changed and what you looked at. A picture helps.

The checks run by themselves on every pull request, and somebody looks at it before it goes out. Merging into `main` does not change oslosim.no. That happens when one of us publishes: Actions → Check → Run workflow, on `main`, or `gh workflow run check.yml --ref main`. Working with an AI is fine. It should read `CLAUDE.md` first, and you should have tried the result yourself.

There is no licence for the code yet, so ask before you use it anywhere else. By sending a change, you say that you made it or may share it, and that it may be used in both copies of the game.

## Trams, metro and buses

| What | Where |
|---|---|
| Lines, stops, tunnels, metro entrances and city bikes | `data/transit.json` |
| Timetable, how vehicles move, and the space between them | `transit.js` |
| Boarding, departures and getting off | `race.js`, from `// riding` |
| How the vehicles look | `gfx.js` |
| The scripts that made the lines from OpenStreetMap | `tools/city/gen/pt2.py`, `pt3.py`, and `tools/city/trains/` for the trains |

In `data/transit.json`, `pv` has top speed (m/s), acceleration, seconds at a stop and seconds between departures for metro (`T`), tram (`t`) and bus (`b`). Each line runs one way, and has:

| Field | Meaning |
|---|---|
| `m`, `r`, `to` | Kind, number and last stop |
| `p` | The route: a start, then steps east and north, in tenths of a metre |
| `z` | Height over the ground at each point, in tenths of a metre. Below 0 where a track goes under a street and the ground in the model rises over it |
| `u` | `1` for each point in a tunnel, `0` in the open, or just 0 if there are none |
| `st` | Stops: metres from the start, and name |
| `ph` | When the first departure leaves, in seconds |

Trains (`r`) have their own fields as well: `H` seconds between departures, `v` speed (m/s) between each pair of stops, `d` seconds at each stop, `n` number of cars and `c` colour. An end without a name is where the train runs out of the map. `sta` has the ways in from the street for each station. Trains do not wait for each other: the timetable is worked out so that no two need the same track at once. After changing it, run `node tools/tests/trains.js`.

Everyone in a race meets the same timetable, so changes to speed or departures also change what is a good time. Mention it if you change them.

## Norsk

**Har du funnet en feil?** [Meld fra i skjemaet](https://github.com/akselfridstrom-dotcom/Oslosim/issues/new/choose). Du trenger en gratis GitHub-konto, men ingen kode. Er det kartet som er feil, for eksempel en holdeplass som mangler, kan du rette det i [OpenStreetMap](https://www.openstreetmap.org).

**Vil du endre noe selv?** Se gjerne etter en [liten startoppgave](https://github.com/akselfridstrom-dotcom/Oslosim/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22). Lag en fork, gjør én endring om gangen, kjør `node tools/tests/transit.js` og `node tools/tests/house.js` (og `node tools/tests/treecheck.js` hvis du endrer trær eller gater), prøv i spillet og send en pull request. Du kan skrive på norsk. Alt blir sjekket automatisk og sett på av et menneske før det går ut, og oslosim.no oppdateres når en av oss trykker på knappen for publisering (Actions → Check → Run workflow). Bruk gjerne en AI, men prøv resultatet selv.
