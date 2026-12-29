// Zero-dependency unit tests for server/src/check.js anti-cheat bounds and validators.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  checkLeg, checkFlight, okPay, okShift, okTaxi, okRaceT,
  okBall, okHockey, okSprint, okPenalty, cleanName, okName, cleanVia
} from '../src/check.js';
import LEGS from '../src/legs.json' with { type: 'json' };
import FLIGHTS from '../src/flights.json' with { type: 'json' };
import RACE from '../../data/race.json' with { type: 'json' };

const mkRoute = (i, v = 8, pen = 0) => {
  const { s, e } = LEGS[i], L = Math.hypot(e[0] - s[0], e[1] - s[1]), p = [];
  for (let c = 0; c * v < L; c += 2) {
    p.push(
      Math.round((s[0] + (e[0] - s[0]) * c * v / L) * 10),
      Math.round((s[1] + (e[1] - s[1]) * c * v / L) * 10),
      0,
      c ? 1 : 0
    );
  }
  p.push(Math.round(e[0] * 10), Math.round(e[1] * 10), 0, 0);
  return { t: Math.round(L / v * 10) / 10 + pen, p };
};

const mkFlight = (k, off = 0, v = 22) => {
  const F = FLIGHTS.trips[k] || FLIGHTS.trips[1];
  const s = k === 4 ? FLIGHTS.holm : F.s, e = F.e;
  const L = Math.hypot(e[0] - s[0], e[1] - s[1]);
  const ux = (e[0] - s[0]) / L, uy = (e[1] - s[1]) / L, D = L - off, p = [];
  for (let c = 0; c * v < D; c += 2) {
    p.push(Math.round((s[0] + ux * c * v) * 10), Math.round((s[1] + uy * c * v) * 10), 4000, 0);
  }
  p.push(Math.round((s[0] + ux * D) * 10), Math.round((s[1] + uy * D) * 10), 300, 0);
  return { t: Math.round((D / v + Math.max(0, off - 5)) * 10) / 10, p, D };
};

test('checkLeg accepts generated routes and all 30 real rival traces', () => {
  for (let i = 0; i < LEGS.length; i++) {
    for (const pen of [0, 5, 15, 60]) {
      const r = mkRoute(i, 8, pen);
      assert.equal(checkLeg(i, r.t, r.p), '', `leg ${i} pen ${pen}`);
    }
  }
  let checked = 0;
  for (const [i, g] of RACE.legs.entries()) {
    for (const [j, [t, p]] of g.riv.entries()) {
      assert.equal(checkLeg(i, t, p), '', `rival trace leg ${i} riv ${j}`);
      checked++;
    }
  }
  assert.equal(checked, 30);
});

test('checkLeg rejects out-of-Oslo coords, bad heights, bad modes, and jump abuse', () => {
  const base = mkRoute(0);

  const oob = base.p.slice();
  oob[4] = 150000;
  assert.equal(checkLeg(0, base.t, oob), 'outside Oslo');

  const hiZ = base.p.slice();
  hiZ[6] = 900;
  assert.equal(checkLeg(0, base.t, hiZ), 'height out of range');

  const loZ = base.p.slice();
  loZ[6] = -900;
  assert.equal(checkLeg(0, base.t, loZ), 'height out of range');

  for (const badMode of [6, -1, 1.5]) {
    const bm = base.p.slice();
    bm[7] = badMode;
    assert.equal(checkLeg(0, base.t, bm), 'unknown mode', `mode ${badMode}`);
  }

  const fast = mkRoute(0, 90);
  assert.equal(checkLeg(0, fast.t, fast.p), 'jumps through the city');

  // Rapid alternating m=0/4/0/4 jump abuse (k - lastJump < 3) must be rejected
  const s = LEGS[0].s, e = LEGS[0].e;
  const dx = e[0] - s[0], dy = e[1] - s[1], L = Math.hypot(dx, dy);
  const ux = dx / L, uy = dy / L;
  const pt = (d, m) => [Math.round((s[0] + ux * d) * 10), Math.round((s[1] + uy * d) * 10), 0, m];
  const alt = [...pt(0, 0), ...pt(250, 4), ...pt(500, 0), ...pt(750, 4)];
  let dNow = 750;
  while (dNow + 20 < L) { dNow += 20; alt.push(...pt(dNow, 1)); }
  alt.push(Math.round(e[0] * 10), Math.round(e[1] * 10), 0, 0);
  const altT = Math.round(((alt.length / 4 - 1) * 2) * 10) / 10;
  assert.equal(checkLeg(0, altT, alt), 'jumps through the city');

  // Legitimate single 0 -> 4 platform jump <= 600 m followed >= 3 samples later by 4 -> 0 exit jump
  const okPt = [...pt(0, 0), ...pt(250, 4), ...pt(300, 4), ...pt(350, 4), ...pt(600, 0)];
  let d2 = 600;
  while (d2 + 20 < L) { d2 += 20; okPt.push(...pt(d2, 1)); }
  okPt.push(Math.round(e[0] * 10), Math.round(e[1] * 10), 0, 0);
  const okPtT = Math.round(((okPt.length / 4 - 1) * 2) * 10) / 10;
  assert.equal(checkLeg(0, okPtT, okPt), '');
});

test('checkFlight validates bounds, altitudes, and value ranges', () => {
  for (const k of [0, 1, 2]) {
    const f = mkFlight(k);
    assert.equal(checkFlight(k, f.t, f.p), '');
  }
  assert.equal(checkFlight(3, 211, null), '');
  assert.equal(checkFlight(3, 0, null), 'points out of range');
  assert.equal(checkFlight(3, 301, null), 'points out of range');

  const far = mkFlight(1);
  assert.equal(checkFlight(4, Math.round(far.D), far.p), '');
  assert.equal(checkFlight(0, 0, far.p), 'time out of range');
  assert.equal(checkFlight(0, -5, far.p), 'time out of range');
  assert.equal(checkFlight(4, 0, far.p), 'distance out of range');
  assert.equal(checkFlight(4, 26001, far.p), 'distance out of range');

  const f0 = mkFlight(0);
  const oob = f0.p.slice();
  oob[4] = -80000;
  assert.equal(checkFlight(0, f0.t, oob), 'outside Oslo');

  const hi0 = f0.p.slice();
  hi0[2] = 7701;
  assert.equal(checkFlight(0, f0.t, hi0), 'flies too high');

  const loZ = f0.p.slice();
  loZ[6] = -501;
  assert.equal(checkFlight(0, f0.t, loZ), 'height out of range');
});

test('validators for shifts, arcade scores, names, and transport modes', () => {
  assert.equal(okPay(1600), true);
  assert.equal(okPay(1605), false);
  assert.equal(okPay(1850, [
    [0, -56, 544, 0], [25, 110, 610, 0], [85, 480, 920, 370], [120, 520, 960, 0], [190, 120, 520, 370],
    [220, 80, 480, 0], [295, -350, 310, 370], [330, -390, 290, 0], [410, 90, 610, 370], [450, 140, 640, 0], [540, -180, 420, 370]
  ]), true);
  assert.equal(okPay(300, [[0, -56, 544, 0], [2, 3000, 3000, 0], [4, 6000, 6000, 300]]), false);

  assert.equal(okShift(640), true);
  assert.equal(okShift(642), false);
  assert.equal(okShift(6005), false);
  assert.equal(okTaxi(1200), true);
  assert.equal(okTaxi(15001), false);
  assert.equal(okRaceT(61.2), true);
  assert.equal(okRaceT(9.9), false);
  assert.equal(okBall(437), true);
  assert.equal(okBall(20000), false);
  assert.equal(okHockey(7), true);
  assert.equal(okHockey(201), false);
  assert.equal(okSprint(14.2), true);
  assert.equal(okSprint(4.9), false);
  assert.equal(okPenalty(4), true);
  assert.equal(okPenalty(6), false);

  assert.equal(cleanName('  Ola\nNordmann  '), 'Ola Nordmann');
  assert.equal(okName('Ærlig'), true);
  assert.equal(okName('!!!'), false);
  assert.equal(cleanVia('Bike + Teleport + Public transport'), 'Bike + Public transport');
});
