---
trigger: glob
globs: "house.js, build.js, photo.js, online.js, wrangler.jsonc, server/**/*"
description: "Shared houses backwards-compatibility, privacy boundaries, and server test rules."
---

# Shared Houses, Photos & Server Rules

- **Dual runtime & backwards compatibility:** `house.js` is shared by the browser page and `server/` (with no page/DOM dependencies). Any rule or limit change must still accept houses that are already saved and pass `node tools/tests/house.js`.
- **Privacy boundary:** Player names, positions, and photos stay where they are today. Do not send any new data to a server without asking the user first.
- **Verification:** Run `bash tools/tests/verify.sh --server` after any `house.js` or `server/` edit (plus `cd server && npm ci` and `node --test test/server.test.js` against `wrangler dev` when changing `server/src/index.js`, `server/src/check.js`, or `wrangler.jsonc`).
