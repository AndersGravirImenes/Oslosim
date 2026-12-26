// A small picture of a house for the AI that builds it: from above on the left, at an angle from the street on the right.
// The shapes come from extra.js, the same file that draws them in the game. Colours and light are simpler.
import House from '../../house.js';
import draw from '../../extra.js';

const W = 420, H = 420, SHOW = ['#e8b030', '#f03090', '#8030d0', '#90e020', '#20b0c0'];
const rgbm = (r, g, b, m) => (r | g << 8 | b << 16 | m << 24) >>> 0, hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), noop = () => {};
const quad = (I, a, b, c, d) => I.push(a, b, c, a, c, d);
const mesh = () => ({ p: [], c: [], v(x, y, z, a, b, c, d, n, col) { this.p.push(x, y, z); this.c.push(col); return this.c.length - 1; } });
function box(M, I, cx, cy, ux, uy, hl, hw, z0, z1, c, ct) {
  const p = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [cx + ux * hl * a - uy * hw * b, cy + uy * hl * a + ux * hw * b]), v = (q, z, k) => M.v(q[0], q[1], z, 0, 0, 0, 0, 0, k);
  for (let i = 0; i < 4; i++) { const a = p[i], b = p[(i + 1) % 4]; quad(I, v(a, z0, c), v(b, z0, c), v(b, z1, c), v(a, z1, c)); } quad(I, ...p.map(q => v(q, z1, ct ?? c)));
}
// extra.js is written for the tile workers, where these are at hand
Object.assign(globalThis, { rgbm, quad, box, fill: noop, nrm: () => 0, UP: 0, inRing: () => false, rnd: n => { const v = Math.sin(n * 12.9898) * 43758.5453; return v - Math.floor(v); } });

export async function picture(design, size) {
  const [w, d] = size, h = House.build({ id: 'x', origin: [0, 0], u: [1, 0], level: 0, hide: [], size, design }), B = mesh(), K = [], cars = [], wood = [], g = (r, c, z) => { const k = rgbm(...hex(c), 0); quad(K, ...[[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]].map(p => B.v(p[0], p[1], z, 0, 0, 0, 0, 0, k))); };
  g([-w / 2 - 3, -7, w / 2 + 3, -1.5], '#55585c', -.1); g([-w / 2, 0, w / 2, d], { lawn: '#6f9a4a', stone: '#b8b2a6', keep: '#8fa06a' }[design.yard], -.05);
  draw({ ...h, parts: h.parts.filter(p => p.t !== 'paving') }, { ox: 0, oy: 0, M: mesh(), I: [[], [], [], []], B, K, HG: () => 0, seg: [], ras: [], rf: [], cars, wood });
  for (const [x, y, , a, ty, p] of cars) { const k = rgbm(...hex(SHOW[(p | 0) - 1]), 0), c = Math.cos(a), s = Math.sin(a); box(B, K, x, y, c, s, 2.2, .9, .2, .85, k); box(B, K, x - c * .2, y - s * .2, c, s, 1.1, .75, .85, 1.4, rgbm(30, 34, 40, 0), k); }
  for (const [x, y, s, k] of wood) { const t = k | 0, c = rgbm(...hex(['#4c7a34', '#2f5a35', '#5d8a40'][t]), 0); if (t < 2) box(B, K, x, y, 1, 0, .2, .2, 0, s, rgbm(110, 80, 50, 0)); for (let i = 0; i < 4; i++) { const r = t === 1 ? s * (.55 - i * .13) : s * [.6, .8, .7, .35][i], z = t === 2 ? s * i * .22 : s * (t ? .5 + i * .6 : .9 + i * .4); box(B, K, x, y, i % 2 ? .7071 : 1, i % 2 ? .7071 : 0, r, r, z, z + s * (t === 2 ? .25 : t ? .6 : .42), c); } }
  const px = new Uint8Array(W * 2 * H * 3).fill(232), zb = new Float32Array(W * 2 * H).fill(-1e9), P = B.p, L = [-.45, -.55, .7];
  // [screen x, screen y, nearness] for the two views
  const C = Math.cos(.95), S = Math.sin(.95), T = .42, ct = Math.cos(T), st = Math.sin(T), m = (d - 7) / 2, views = [(x, y, z) => [x, y - m, z], (x, y, z) => { const a = x * ct - (y - m) * st, b = x * st + (y - m) * ct; return [a, b * S * .82 + z * C, z * S - b * C]; }];
  views.forEach((f, q) => {
    const k = q ? W / (Math.hypot(w + 6, d + 7) * 1.02) : W / (Math.max(w + 7, d + 9)), cy = q ? H * .56 : H / 2, x0 = q * W, V = new Float32Array(P.length); for (let i = 0; i < P.length; i += 3) { const [a, b, c] = f(P[i], P[i + 1], P[i + 2]); V[i] = x0 + W / 2 + a * k; V[i + 1] = cy - b * k; V[i + 2] = c; }
    for (let i = 0; i < K.length; i += 3) {
      const a = K[i] * 3, b = K[i + 1] * 3, c = K[i + 2] * 3, ax = V[a], ay = V[a + 1], bx = V[b], by = V[b + 1], cx = V[c], y3 = V[c + 1], D = (bx - ax) * (y3 - ay) - (cx - ax) * (by - ay); if (Math.abs(D) < .01) continue;
      const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1, e = nz < 0 || (Math.abs(nz) < l * .01 && ny > 0) ? -1 : 1;
      const col = B.c[K[i]], mt = col >>> 24, light = mt === 40 || mt === 43 ? 1.1 : .62 + .5 * Math.max(0, (nx * L[0] + ny * L[1] + nz * L[2]) / l * e), glass = mt === 3, R = [0, 8, 16].map(s => Math.min(255, (col >> s & 255) * light * (glass ? .62 : 1) | 0));
      const p0 = Math.max(x0, Math.ceil(Math.min(ax, bx, cx) - .5)), p1 = Math.min(x0 + W - 1, Math.floor(Math.max(ax, bx, cx) - .5)), r0 = Math.max(0, Math.ceil(Math.min(ay, by, y3) - .5)), r1 = Math.min(H - 1, Math.floor(Math.max(ay, by, y3) - .5));
      for (let y = r0; y <= r1; y++) for (let x = p0; x <= p1; x++) { const X = x + .5 - ax, Y = y + .5 - ay, s = (X * (y3 - ay) - (cx - ax) * Y) / D, t = ((bx - ax) * Y - X * (by - ay)) / D; if (s < 0 || t < 0 || s + t > 1) continue; const z = V[a + 2] + (V[b + 2] - V[a + 2]) * s + (V[c + 2] - V[a + 2]) * t, o = y * W * 2 + x; if (z <= zb[o]) continue; zb[o] = z;
        let v = R; if (mt === 43) { const u = P[a] + ux * s + vx * t, w_ = P[a + 1] + uy * s + vy * t, n = (Math.floor(u / 1.1) * 7 + Math.floor(w_ / 1.1) * 13) & 3; v = [[240, 60, 160], [70, 200, 230], [240, 210, 60], [140, 80, 230]][n]; }
        px[o * 3] = v[0]; px[o * 3 + 1] = v[1]; px[o * 3 + 2] = v[2]; }
    }
  });
  return png(px, W * 2, H);
}
const TAB = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ n >>> 1 : n >>> 1; return n >>> 0; });
async function png(px, w, h) {
  const raw = new Uint8Array((w * 3 + 1) * h); for (let y = 0; y < h; y++) raw.set(px.subarray(y * w * 3, (y + 1) * w * 3), y * (w * 3 + 1) + 1);
  const z = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer()), out = [Uint8Array.of(137, 80, 78, 71, 13, 10, 26, 10)];
  const part = (n, d) => { const b = new Uint8Array(d.length + 12), v = new DataView(b.buffer); v.setUint32(0, d.length); b.set([...n].map(c => c.charCodeAt(0)), 4); b.set(d, 8); let c = 0xffffffff; for (let i = 4; i < d.length + 8; i++) c = TAB[(c ^ b[i]) & 255] ^ c >>> 8; v.setUint32(d.length + 8, (c ^ 0xffffffff) >>> 0); out.push(b); };
  const i = new Uint8Array(13), v = new DataView(i.buffer); v.setUint32(0, w); v.setUint32(4, h); i.set([8, 2, 0, 0, 0], 8); part('IHDR', i); part('IDAT', z); part('IEND', new Uint8Array(0));
  let s = ''; for (const b of out) for (let q = 0; q < b.length; q += 8192) s += String.fromCharCode(...b.subarray(q, q + 8192)); return btoa(s);
}
