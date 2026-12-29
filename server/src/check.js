// Decides whether a result could have happened. Every leg time comes with the route that was travelled:
// x, y, z in decimetres and the way of travel, sampled every two seconds of the leg clock, plus one last sample at the goal.
import LEGS from './legs.json' with { type: 'json' };
import FLIGHTS from './flights.json' with { type: 'json' };
export const N = LEGS.length;
const TOP = 55, JUMP = 600, MODE_TOP = [10, 19, 15, TOP, TOP, TOP]; // m/s per mode (foot, bike, scooter, car/PT/tunnel); metres between a platform and the street
const num = v => typeof v === 'number' && Number.isFinite(v);
const inBox = (x, y) => x >= -75000 && x <= 125000 && y >= -85000 && y <= 85000; // data/meta.json grid in dm + 500 m margin

export const cleanName = v => typeof v === 'string' ? [...v.slice(0, 200).normalize('NFC').replace(/[\p{C}\p{Zl}\p{Zp}]/gu, ' ').replace(/\s+/g, ' ').trim()].slice(0, 20).join('').trim() : '';
export const okName = n => /[\p{L}\p{N}]/u.test(n);
export const keyOf = n => n.toLowerCase();

const VIA = ['On foot', 'Bike', 'E-scooter', 'Car', 'Public transport'];
export const cleanVia = v => { const s = String(v ?? ''); return VIA.filter(w => s.includes(w)).join(' + ').slice(0, 60); };

// returns '' when the leg is fine, otherwise the reason it is refused
export function checkLeg(i, t, p) {
  if (!Number.isInteger(i) || i < 0 || i >= N) return 'no such leg';
  if (!num(t) || t <= 15 || t >= 36000) return 'time out of range';
  if (!Array.isArray(p) || p.length < 8 || p.length % 4 || p.length > 72008) return 'no route';
  if (!p.every(v => num(v) && Math.abs(v) < 2e5)) return 'route is not numbers';
  const n = p.length / 4, { s, e } = LEGS[i], far = (k, q) => Math.hypot(p[k * 4] / 10 - q[0], p[k * 4 + 1] / 10 - q[1]);
  if (p[3] !== 0 || far(0, s) > 130) return 'does not begin on foot at the start';
  if (far(n - 1, e) > 20) return 'does not end at the goal';
  for (let k = 0; k < n; k++) {
    const a = k * 4;
    if (!inBox(p[a], p[a + 1])) return 'outside Oslo';
    if (p[a + 2] < -800 || p[a + 2] > 800) return 'height out of range';
    if (!Number.isInteger(p[a + 3]) || p[a + 3] < 0 || p[a + 3] > 5) return 'unknown mode';
  }
  // n-1 samples were taken at 0, 2, 4 ... seconds, so the clock stopped between 2(n-2) and 2(n-1). Speeding fines add 5 s each
  const lo = 2 * (n - 2) - 0.3, hi = 2 * (n - 1) + 0.3, fines = Math.max(0, Math.ceil((t - hi) / 5));
  if (t - fines * 5 < lo) return 'time does not fit the route';
  let lastJump = -9;
  for (let k = 1; k < n; k++) {
    const a = (k - 1) * 4, b = k * 4, d = Math.hypot(p[b] - p[a], p[b + 1] - p[a + 1]) / 10, ride = (p[a + 3] === 4) !== (p[b + 3] === 4);
    const top = Math.max(MODE_TOP[p[a + 3]], MODE_TOP[p[b + 3]]);
    if (d > top * 2) {
      if (!ride || d > JUMP || k - lastJump < 3) return 'jumps through the city';
      lastJump = k;
    }
  }
  return '';
}

// Flights are kept as 20 to 24: three trips on time, landing points, and distance. The route has the same form, with height above the sea
export const FL = 20, NF = 5;
export const costOf = (k, v) => k < 3 ? v : k === 3 ? 1000 - v : 100000 - v; // so that the lowest is always the best
export const valueOf = costOf;
export function checkFlight(k, v, p) {
  if (!Number.isInteger(k) || k < 0 || k >= NF || !num(v)) return 'no such flight';
  if (k === 3) return Number.isInteger(v) && v > 0 && v <= 300 ? '' : 'points out of range';
  if (k < 3 ? v <= 0 || v >= 36000 : v <= 0 || v > 26000) return k < 3 ? 'time out of range' : 'distance out of range';
  if (!Array.isArray(p) || p.length < 12 || p.length % 4 || p.length > 20000) return 'no route';
  if (!p.every(q => num(q) && Math.abs(q) < 2e5)) return 'route is not numbers';
  const n = p.length / 4, F = FLIGHTS.trips[k], s = k === 4 ? FLIGHTS.holm : F.s, far = (i, q) => Math.hypot(p[i * 4] / 10 - q[0], p[i * 4 + 1] / 10 - q[1]);
  if (far(0, s) > 40) return 'does not begin at the take-off';
  for (let i = 0; i < n; i++) {
    const a = i * 4;
    if (!inBox(p[a], p[a + 1])) return 'outside Oslo';
    if (p[a + 2] < -500) return 'height out of range';
    if (p[a + 2] > 7700) return 'flies too high';
  }
  for (let i = 1; i < n; i++) {
    const a = (i - 1) * 4, b = i * 4; if (Math.hypot(p[b] - p[a], p[b + 1] - p[a + 1]) / 10 > 66) return 'flies too fast';
    if ((p[b + 2] - p[a + 2]) / 10 > 32) return 'climbs too fast'; if (p[b + 2] > 7700) return 'flies too high';
  }
  if (k === 4) return Math.abs(far(n - 1, s) - v) > 2 ? 'distance does not fit the route' : '';
  const d = far(n - 1, F.e), t = v - Math.max(0, d - 5); if (d > 121) return 'does not end at the mark';
  return t < 2 * (n - 2) - 0.5 || t > 2 * (n - 1) + 0.5 ? 'time does not fit the route' : '';
}
export function okPay(v, log) {
  if (!Number.isInteger(v) || v <= 0 || v > 4000) return false;
  if (log === undefined) return v <= 1600;
  if (!Array.isArray(log) || log.length < 3 || log.length > 80) return false;
  let sum = 0, box = 0, pt = 0, px = -56, py = 544;
  for (let i = 0; i < log.length; i++) {
    const e = log[i]; if (!Array.isArray(e) || e.length !== 4 || !e.every(num)) return false;
    const [t, x, y, pay] = e;
    if (i === 0) { if (t !== 0 || Math.hypot(x + 56, y - 544) > 25 || pay !== 0) return false; continue; }
    if (t < pt || t > 605 || Math.abs(x) > 2e4 || Math.abs(y) > 2e4) return false;
    // bikes and e-scooters top out under 13 m/s even downhill, plus a small stop radius margin
    if (Math.hypot(x - px, y - py) > (t - pt) * 14.5 + 32) return false;
    if (pay === 0) { if (++box > 3) return false; }
    else { if (!Number.isInteger(pay) || pay < 0 || pay > 420 || --box < 0) return false; sum += pay; }
    pt = t; px = x; py = y;
  }
  return sum === v;
}
// Ambulance, fire and police shifts are kept without a route. Points come in steps of five
export const AM = 25, FI = 26, TX = 27, BTS = 28, BTL = 29, SL = 30, SB = 31, HK = 32, SP = 33, PK = 34, PO = 35;
export const okShift = v => Number.isInteger(v) && v > 0 && v <= 6000 && v % 5 === 0;
export const okTaxi = v => Number.isInteger(v) && v > 0 && v <= 15000;
// slåball goes on until three outs, so the ceiling is only what the game itself will show (list in race.js)
export const okBall = v => Number.isInteger(v) && v > 0 && v < 20000;
export const okHockey = v => Number.isInteger(v) && v > 0 && v <= 200;
export const okSprint = v => num(v) && v >= 5 && v < 300;
export const okPenalty = v => Number.isInteger(v) && v > 0 && v <= 5;
export const okRaceT = v => num(v) && v > 10 && v < 3600;
