---
name: oslo-swarm-playbook
description: >-
  Use this skill when coordinating multi-agent /swarm runs, Orchestrator
  handoffs, or parallel subagent delegation in Oslo Simulator (Carbon plans,
  lighter models execute and verify).
---

# Oslo Simulator Multi-Agent Playbook

Keep high-reasoning capacity (**Gemini Carbon** / `oslo-architect`) focused on planning, shared contracts, and review while lighter models (**Gemini Helium** / **Hydrogen** / `flash` subagents) execute bounded edits and verification.

## 3-Phase Protocol

### Phase 1 — Architect Setup (Carbon / `oslo-architect`)
1. Explore read-only (delegate broad searches to `oslo-researcher`).
2. Lock down exact globals, data shapes, DOM IDs, script load order, and acceptance criteria.
3. Assign **strictly disjoint file ownership** across parallel workers.
   - **Shared wiring rule:** never assign two parallel workers to edit `index.html`, `main.js`, `race.js`, or `lang.js` at the same time. Give shared wiring files to a single designated worker (or apply them in one final integration step after module workers finish).
4. Write explicit stop/re-plan triggers (missing global, unexpected behavior, or 2 failed verification attempts).

### Phase 2 — Lighter-Model Execution (Helium / Hydrogen / `oslo-implementer`)
- Each worker edits only its assigned files, matches dense local style, and preserves untouched lines.
- Each worker runs `bash tools/tests/verify.sh --fast` before reporting done.
- Workers escalate immediately to the coordinator/architect instead of guessing or improvising past the brief.

### Phase 3 — Independent Verification (`oslo-verifier` / `@verifier`)
- Reviews `git status` and `git diff` against `oslo-architecture/references/invariants.md`.
- Runs `bash tools/tests/verify.sh --changed` (plus `--draws` for rendering/UI/startup changes or `--server` for `house.js`/`server/` changes).
- Reports PASS/FAIL with exact command results and lists manual in-browser checks still required.

## Copy-Paste Templates

### `/swarm` template
```text
/swarm <goal>.
Stay on Gemini Carbon to design the architecture, shared globals, and disjoint file ownership first.
Never assign index.html, main.js, race.js, or lang.js to two workers in parallel (handle shared wiring in one integration step).
Spawn Gemini Helium workers for each independent module slice (each runs bash tools/tests/verify.sh --fast), then a verifier to inspect git diff and run bash tools/tests/verify.sh --changed.
Follow CLAUDE.md and do not commit or push.
```

### Orchestrator / subagents template
```text
Act as oslo-architect. Plan <goal> read-only first (use oslo-researcher if needed), lock down contracts and verification commands, delegate each scoped edit to oslo-implementer, and have oslo-verifier run bash tools/tests/verify.sh --changed and audit the diff before summarizing what was and was not tested.
```
