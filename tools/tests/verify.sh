#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT"

usage() {
  cat <<'EOF'
Usage: bash tools/tests/verify.sh [OPTION]

Options:
  --fast             Syntax checks, static invariants, transit, trains, and house tests (default)
  --buildings        Run every-building geometry and fronts check
  --trees [TILES]    Run treecheck.js (optionally on comma-separated tile list, e.g. 8_8,9_8)
  --server           Run server homes tests (and server.test.js if wrangler is installed)
  --draws            Run headless Chrome rendering check (tools/tests/draws.js)
  --games            Run headless Chrome mini-game smoke check (tools/tests/games.js)
  --changed          Run --fast plus any suite triggered by git-changed/untracked files
  --full             Run --fast, --buildings, --server, --draws, and --games
  -h, --help         Show this help
EOF
}

run_syntax() {
  local files=() f
  for f in *.js server/src/*.js server/node/*.js server/test/check.test.js; do
    [ -f "$f" ] && files+=("$f")
  done
  for f in \
    tools/tests/transit.js \
    tools/tests/trains.js \
    tools/tests/house.js \
    tools/tests/buildings.js \
    tools/tests/draws.js \
    tools/tests/games.js \
    tools/tests/treecheck.js \
    tools/tests/invariants.js \
    tools/city/islands.js \
    tools/city/ferries.js \
    tools/city/router.js \
    tools/city/bridges/feet.js \
    tools/city/trains/near.js \
    tools/city/tunnels/streets.js; do
    [ -f "$f" ] && files+=("$f")
  done
  if [ -d .agents/hooks ]; then
    for f in .agents/hooks/*.mjs; do
      [ -f "$f" ] && files+=("$f")
    done
  fi
  for f in "${files[@]}"; do
    node --check "$f"
  done
  echo "ok: syntax check (${#files[@]} files)"
}

run_fast() {
  echo "==> fast checks"
  run_syntax
  node tools/tests/invariants.js
  node tools/tests/transit.js
  node tools/tests/trains.js
  node tools/tests/house.js
}

run_buildings() {
  echo "==> buildings check"
  node tools/tests/buildings.js
}

run_trees() {
  local tiles="${1:-}"
  echo "==> tree check${tiles:+ ($tiles)}"
  if [ -n "$tiles" ]; then
    node tools/tests/treecheck.js . "$tiles"
  else
    node tools/tests/treecheck.js
  fi
}

run_server() {
  echo "==> server checks"
  node --test "$ROOT/server/test/check.test.js"
  (
    set -euo pipefail
    cd "$ROOT/server"
    log="$(mktemp)"
    setsid node dev/homes.js --node > "$log" 2>&1 &
    PID=$!
    cleanup() {
      kill -- -"$PID" 2>/dev/null || kill "$PID" 2>/dev/null || true
      rm -f "$log"
    }
    trap cleanup EXIT
    ok=0
    for _ in $(seq 1 30); do
      if curl -sf http://localhost:8788/status >/dev/null; then
        ok=1
        break
      fi
      sleep 0.25
    done
    if [ "$ok" -ne 1 ]; then
      echo "FAILED server homes failed to start on :8788" >&2
      cat "$log" >&2 || true
      exit 1
    fi
    node --test test/homes.test.js
  )

  if [ -x "$ROOT/server/node_modules/.bin/wrangler" ]; then
    echo "==> server records check (wrangler)"
    (
      set -euo pipefail
      cd "$ROOT/server"
      log="$(mktemp)"
      setsid ./node_modules/.bin/wrangler dev -c ../wrangler.jsonc --port 8787 --var "PAGES:http://localhost:8126" > "$log" 2>&1 &
      PID=$!
      cleanup() {
        kill -- -"$PID" 2>/dev/null || kill "$PID" 2>/dev/null || true
        rm -f "$log"
      }
      trap cleanup EXIT
      ok=0
      for _ in $(seq 1 30); do
        if curl -sf http://localhost:8787/status >/dev/null; then
          ok=1
          break
        fi
        sleep 1
      done
      if [ "$ok" -ne 1 ]; then
        echo "FAILED wrangler dev failed to start on :8787" >&2
        cat "$log" >&2 || true
        exit 1
      fi
      node --test test/server.test.js
    )
  else
    echo "Note: skipping server.test.js (run \"cd server && npm ci\" to enable wrangler records tests)"
  fi
}

run_draws() {
  echo "==> draws check (headless Chrome)"
  if [ -z "${CHROME:-}" ] && ! command -v google-chrome >/dev/null 2>&1 && ! command -v chromium >/dev/null 2>&1 && ! command -v chromium-browser >/dev/null 2>&1 && [ ! -f "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" ]; then
    echo "FAILED Chrome was not found (set CHROME=/path/to/chrome to run --draws)" >&2
    exit 1
  fi
  node tools/tests/draws.js
}

run_games() {
  echo "==> games check (headless Chrome)"
  if [ -z "${CHROME:-}" ] && ! command -v google-chrome >/dev/null 2>&1 && ! command -v chromium >/dev/null 2>&1 && ! command -v chromium-browser >/dev/null 2>&1 && [ ! -f "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" ]; then
    echo "FAILED Chrome was not found (set CHROME=/path/to/chrome to run --games)" >&2
    exit 1
  fi
  node tools/tests/games.js
}

run_changed() {
  run_fast
  local changed need_buildings=0 need_server=0 need_draws=0 need_games=0 f
  changed="$(
    {
      git diff --name-only HEAD 2>/dev/null || true
      git ls-files --others --exclude-standard 2>/dev/null || true
    } | sort -u
  )"
  if [ -z "$changed" ]; then
    echo "ok: no changed files detected beyond --fast"
    return 0
  fi
  while IFS= read -r f; do
    [ -z "$f" ] && continue
    if [[ "$f" =~ ^(extra\.js|worker\.js|common\.js|data/extra\.json|data/holmenkollen\.json|data/b[0-9]+_[0-9]+\.json|tools/city/fronts\.json)$ ]]; then
      need_buildings=1
    fi
    if [[ "$f" =~ ^(house\.js|wrangler\.jsonc|server/) ]]; then
      need_server=1
    fi
    if [[ "$f" =~ ^(index\.html|main\.js|gfx\.js|worker\.js|portals\.js|common\.js|extra\.js|lang\.js|race\.js)$ ]]; then
      need_draws=1
    fi
    if [[ "$f" =~ ^(index\.html|main\.js|race\.js|lang\.js|retro\.js|courier\.js|ambulance\.js|fire\.js|police\.js|taxi\.js|hunt\.js|fun\.js|slaball\.js|stadium\.js|flight\.js|heli\.js|skiordie\.js|bislett\.js|skate\.js|calgames\.js|cannon\.js|paperboy\.js|ullevaal\.js|osloarcade\.js|northug\.js|tycoon\.js|simtower\.js|simcity\.js|kollenhopp\.js|coaster\.js|hospital\.js|harbor\.js|transport\.js|manager\.js|festival\.js|nordmarka\.js|biathlon\.js)$ ]]; then
      need_games=1
    fi
  done <<< "$changed"

  local triggered=() skipped=()
  if [ "$need_buildings" -eq 1 ]; then triggered+=("buildings"); else skipped+=("buildings"); fi
  if [ "$need_server" -eq 1 ]; then triggered+=("server"); else skipped+=("server"); fi
  if [ "$need_draws" -eq 1 ]; then triggered+=("draws"); else skipped+=("draws"); fi
  if [ "$need_games" -eq 1 ]; then triggered+=("games"); else skipped+=("games"); fi

  echo "changed-file escalation: triggered=[${triggered[*]:-none}] skipped=[${skipped[*]:-none}]"
  [ "$need_buildings" -eq 1 ] && run_buildings
  [ "$need_server" -eq 1 ] && run_server
  [ "$need_draws" -eq 1 ] && run_draws
  [ "$need_games" -eq 1 ] && run_games
  return 0
}

mode="${1:---fast}"
case "$mode" in
  --fast) run_fast ;;
  --buildings) run_buildings ;;
  --trees) shift; run_trees "${1:-}" ;;
  --server) run_server ;;
  --draws) run_draws ;;
  --games) run_games ;;
  --changed) run_changed ;;
  --full)
    run_fast
    run_buildings
    run_server
    run_draws
    run_games
    ;;
  -h|--help) usage ;;
  *)
    echo "Unknown option: $mode" >&2
    usage >&2
    exit 2
    ;;
esac
