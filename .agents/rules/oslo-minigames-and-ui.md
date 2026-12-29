---
trigger: glob
globs: "index.html, main.js, race.js, lang.js, retro.js, courier.js, ambulance.js, fire.js, police.js, taxi.js, hunt.js, fun.js, slaball.js, stadium.js, flight.js, heli.js, skiordie.js, bislett.js, skate.js, calgames.js, cannon.js, paperboy.js, ullevaal.js, osloarcade.js, northug.js, tycoon.js, simtower.js, simcity.js, kollenhopp.js, coaster.js, hospital.js, harbor.js, transport.js, manager.js, festival.js, nordmarka.js, biathlon.js"
description: "Mini-game controls, world placement, HUD teardown, mobile layout, and Norwegian/English i18n rules."
---

# Mini-Games & UI Rules

- **Steering and aim parity:** Verify left/right keys and touch controls move left/right on screen for the active camera orientation (never mirrored). Check both movement and aim/throw directions.
- **World placement:** Courses, rails, targets, and props must sit on valid ground, track, or water — never clipping into houses, trees, or the fjord unintentionally.
- **Clean teardown:** Leaving a mini-game (including during countdown) must stop countdowns and timers, hide shared gauges (`OSLO_RETRO.gauge(false)`), remove body mode classes, clear stale street signs and speedometer readings, and keep triggers from other games hidden while one is running.
- **Bilingual UI:** Keep English source strings in HTML/JS and add matching Norwegian Bokmål translations in `lang.js` (the default locale is `'nb'`).
- **Desktop and mobile (`pointer: coarse`):** Check upright and landscape phone layouts; hide keyboard keycap hints on touch devices where `<kbd>` is hidden; keep `#credit` unobstructed on every screen.
- **Script load order:** Any new `<script>` in `index.html` must respect dependency order (`common.js` -> engine -> `retro.js` -> mini-games -> `race.js` -> `main.js` -> `lang.js` -> `app.js`).
