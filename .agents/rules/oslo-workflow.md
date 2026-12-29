---
trigger: always_on
description: "Core workflow, delegation pattern, verification gate, and hard red lines for Oslo Simulator."
---

# Oslo Simulator Agent Workflow

Always follow `CLAUDE.md`. Keep the game plain HTML, CSS, and JavaScript with WebGL 2 — no build step and no packages in the game. Match the dense style of the file you edit and do not reformat untouched lines.

## Delegation (Carbon Plans, Lighter Agents Execute)

- **Architect / Planner (`Gemini Carbon` or `oslo-architect`):** scope the task read-only, lock down shared globals and contracts, split work into disjoint file sets, and review results.
- **Research (`oslo-researcher`, `flash`):** locate files, line numbers, globals, `index.html` script order, and `lang.js` keys without modifying files.
- **Implement (`oslo-implementer`, `flash`):** apply one bounded brief at a time and escalate immediately if contracts are ambiguous or checks fail twice.
- **Verify (`oslo-verifier`, `flash`):** independently inspect `git diff` and run `bash tools/tests/verify.sh --changed` (plus `--draws` for rendering/startup/UI changes).

## Verification Gate

- Run `bash tools/tests/verify.sh --changed` (or `--fast` / `--full`) before finishing code edits.
- State clearly what you tested (automated commands and any in-browser checks) and what you did not test (matches `CLAUDE.md` rule 14).

## Hard Red Lines

- Never hand-edit generated map files: `data/b*_*.json`, `data/h*_*.webp`, `data/s*_*.webp`.
- Keep the OpenStreetMap and Kartverket `#credit` line visible.
- Never send new player names, positions, or photos to a server without explicit approval.
- Commit and push only when explicitly asked.
