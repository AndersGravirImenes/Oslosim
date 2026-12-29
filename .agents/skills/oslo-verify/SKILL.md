---
name: oslo-verify
description: >-
  Use this skill when verifying code changes, running test suites, checking
  invariants, or preparing a pull request summary in Oslo Simulator.
---

# Oslo Simulator Verification

Use `tools/tests/verify.sh` as the single entry point for automated checks (Node 22+, zero npm installs required for core checks).

## Commands

| Goal | Command |
|---|---|
| Quick inner loop (syntax, invariants, transit, trains, house) | `bash tools/tests/verify.sh --fast` |
| Smart diff-based check (runs `--fast` + suites triggered by changed files) | `bash tools/tests/verify.sh --changed` |
| Every building, landmark replacement, and photo front | `bash tools/tests/verify.sh --buildings` |
| Tree placement (pass comma-separated tiles like `8_8,9_8` for speed) | `bash tools/tests/verify.sh --trees [tiles]` |
| Shared houses server tests (plus `server.test.js` if wrangler installed) | `bash tools/tests/verify.sh --server` |
| Headless Chrome WebGL rendering check (desktop & phone, ~1 min) | `bash tools/tests/verify.sh --draws` |
| Headless Chrome mini-game smoke & mobile credit-line check | `bash tools/tests/verify.sh --games` |
| Full local CI mirror (`--fast`, `--buildings`, `--server`, `--draws`, `--games`) | `bash tools/tests/verify.sh --full` |

## Escalation Rules

- `--changed` automatically escalates to:
  - `--buildings` for `extra.js`, `worker.js`, `common.js`, `data/extra.json`, `data/holmenkollen.json`, `data/b*_*.json`, `tools/city/fronts.json`
  - `--server` for `house.js`, `wrangler.jsonc`, `server/`
  - `--draws` for `index.html`, `main.js`, `gfx.js`, `worker.js`, `portals.js`, `common.js`, `extra.js`, `lang.js`, `race.js`
  - `--games` for `index.html`, `main.js`, `race.js`, `lang.js`, `retro.js`, and mini-game/job scripts (`police.js`, `festival.js`, `nordmarka.js`, `biathlon.js`, etc.)
- Run `cd server && npm ci` first if you changed `server/src/index.js`, `server/src/check.js`, or `wrangler.jsonc` and need `test/server.test.js`.

## Manual Browser Checks

Start the game locally with `python3 -m http.server 8000` and open `http://localhost:8000`:

- **Transit / traffic / route changes:** watch a busy junction such as Jernbanetorget for a few minutes and look for vehicles that stop for good.
- **UI / mini-game changes:** test on both desktop and a phone-sized touch viewport (`pointer: coarse`), checking steering direction, clean teardown (including exiting during countdown), Norwegian (`nb`) and English text, and `#credit` visibility.

## Reporting Format

Per `CLAUDE.md`, state explicitly in your final report or PR description:
1. Automated checks run (and exact results).
2. What you tried in the game (browser/viewport/scenario).
3. What you did **not** test (e.g. real phone, Wrangler records server if skipped, live traffic observation).
