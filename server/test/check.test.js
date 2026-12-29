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

test('checkLeg enforces per-mode speed caps while keeping cars and rivals valid', () => {
  const mkModeRoute = (mode, v) => {
    const { s, e } = LEGS[0], dx = e[0] - s[0], dy = e[1] - s[1], L = Math.hypot(dx, dy);
    const ux = dx / L, uy = dy / L, p = [Math.round(s[0] * 10), Math.round(s[1] * 10), 0, 0];
    let d = Math.min(L, v * 2);
    // first step transitions from start (mode 0) so use a valid step with target mode
    if (mode !== 0) { p.push(Math.round((s[0] + ux * 10) * 10), Math.round((s[1] + uy * 10) * 10), 0, mode); d = 10 + v * 2; }
    while (d < L) {
      p.push(Math.round((s[0] + ux * d) * 10), Math.round((s[1] + uy * d) * 10), 0, mode);
      d += v * 2;
    }
    p.push(Math.round(e[0] * 10), Math.round(e[1] * 10), 0, mode);
    const t = Math.round((p.length / 4 - 1) * 2 * 10) / 10;
    return { t, p };
  };
  const footFast = mkModeRoute(0, 20);
  assert.equal(checkLeg(0, footFast.t, footFast.p), 'jumps through the city');
  const bikeFast = mkModeRoute(1, 30);
  assert.equal(checkLeg(0, bikeFast.t, bikeFast.p), 'jumps through the city');
  const scootFast = mkModeRoute(2, 25);
  assert.equal(checkLeg(0, scootFast.t, scootFast.p), 'jumps through the city');
  const carOk = mkModeRoute(3, 45);
  assert.equal(checkLeg(0, carOk.t, carOk.p), '');
});

test('Homes and City security invariants (flow FIFO, IP limit, LRU shots, MCP renders, WS caps)', async () => {
  const { registerHooks } = await import('node:module');
  const { DatabaseSync } = await import('node:sqlite');
  const { createHash, randomBytes } = await import('node:crypto');
  registerHooks({ resolve: (name, ctx, next) => name === 'cloudflare:workers' ? { url: new URL('../node/cloudflare.js', import.meta.url).href, shortCircuit: true } : next(name, ctx) });
  const { Homes } = await import('../src/homes.js');
  const { City } = await import('../src/index.js');

  const mkSql = () => {
    const db = new DatabaseSync(':memory:'), cache = new Map();
    return {
      db,
      exec(q, ...a) {
        if (/^\s*(CREATE|PRAGMA)/.test(q)) { db.exec(q); return { toArray: () => [] }; }
        let s = cache.get(q); if (!s) cache.set(q, s = db.prepare(q));
        const r = s.all(...a);
        return { toArray: () => r };
      },
    };
  };

  // 1. flow 5000-row cap FIFO eviction + 2. per-IP login limit
  const hSql = mkSql();
  const hEnv = { PAGES: 'https://oslosim.no', GOOGLE_ID: 'gid', GOOGLE_SECRET: 'gs', GOOGLE_AUTH: 'https://auth.example/a', LOGIN_PER_MINUTE: '3', PER_MINUTE: '1000', GAME: 'https://oslosim.no/' };
  const homes = new Homes({ storage: { sql: hSql } }, hEnv);
  const now = Date.now(), ins = hSql.db.prepare('INSERT INTO flow VALUES(?,?,?,?,?,?)');
  hSql.db.exec('BEGIN');
  for (let i = 0; i < 5000; i++) ins.run('s' + i.toString(16).padStart(63, '0'), 'google', 'n', 'c', 'https://oslosim.no/', now - 10000 + i);
  hSql.db.exec('COMMIT');
  const loginReq = (ip, ch = 'a'.repeat(64)) => homes.fetch(new Request(`https://hus.oslosim.no/login/google?back=${encodeURIComponent('https://oslosim.no/')}&challenge=${ch}`, { headers: { 'CF-Connecting-IP': ip } }));
  assert.equal((await loginReq('1.2.3.4')).status, 302);
  const cnt = hSql.db.prepare('SELECT count(*) c FROM flow').get().c;
  assert.ok(cnt <= 4501, `expected FIFO eviction to <=4501 rows, got ${cnt}`);
  assert.equal((await loginReq('1.2.3.4')).status, 302);
  assert.equal((await loginReq('1.2.3.4')).status, 302);
  assert.equal((await loginReq('1.2.3.4')).status, 429);
  assert.equal((await loginReq('5.6.7.8')).status, 302);

  // 3. shots LRU eviction (201 entries evicts #2 after touching #1)
  const sampleDesign = { style: 'wood', floors: 2, w: 8, d: 8, u: 0, v: 12, roof: 'gable', top: 'none', wall: '#ffffff', roofColour: '#112233', trim: 'none', fence: 'none', yard: 'keep', items: [] };
  const sampleJson = JSON.stringify({ v: 1, id: 'x', origin: [0, 0], u: [1, 0], level: 5, size: [20, 28], hide: [[0, 12]], near: [], design: sampleDesign });
  const ids = Array.from({ length: 201 }, (_, i) => i.toString(16).padStart(16, '0'));
  const insHome = hSql.db.prepare('INSERT INTO home(id,user,json,at,hidden) VALUES(?,?,?,?,0)');
  for (let i = 0; i < ids.length; i++) insHome.run(ids[i], 'u' + i, sampleJson, now);
  homes.shots.clear();
  for (let i = 0; i < 200; i++) homes.shots.set(ids[i], { json: sampleJson, png: new Uint8Array([1]) });
  assert.equal((await homes.fetch(new Request(`https://hus.oslosim.no/h/${ids[0]}.png`))).status, 200);
  assert.equal((await homes.fetch(new Request(`https://hus.oslosim.no/h/${ids[200]}.png`))).status, 200);
  assert.equal(homes.shots.size, 200);
  assert.equal(homes.shots.has(ids[0]), true);
  assert.equal(homes.shots.has(ids[1]), false);
  assert.equal(homes.shots.has(ids[200]), true);

  // 4. MCP render budget (RENDERS = 30 rejects 31st tools/call before CALLS = 60)
  const key = randomBytes(24).toString('hex');
  const keyHash = createHash('sha256').update(key).digest('hex');
  hSql.db.prepare('INSERT INTO key VALUES(?,?)').run('u0', keyHash);
  const rpc = (method, params) => homes.fetch(new Request(`https://hus.oslosim.no/mcp/${key}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) }));
  let status;
  for (let i = 0; i < 30; i++) {
    status = (await rpc('tools/call', { name: 'undo', arguments: {} })).status;
    assert.equal(status, 200, `call ${i + 1}`);
  }
  assert.equal((await rpc('tools/call', { name: 'undo', arguments: {} })).status, 429);
  assert.equal((await rpc('ping', {})).status, 200);

  // 5. City per-IP WebSocket connection cap & invalid ghost ID short-circuit
  const sockets = [], sent = [];
  const origPair = globalThis.WebSocketPair, origResp = globalThis.Response, origReqResp = globalThis.WebSocketRequestResponsePair;
  globalThis.WebSocketRequestResponsePair = class { constructor(a, b) { this.req = a; this.res = b; } };
  globalThis.WebSocketPair = function() {
    const mk = () => { let att = null; return { accept() {}, send(m) { sent.push(JSON.parse(m)); }, close() {}, serializeAttachment(v) { att = v; }, deserializeAttachment() { return att; } }; };
    return { 0: mk(), 1: mk() };
  };
  globalThis.Response = class MockResp { constructor(body, init) { this.body = body; this.status = init?.status ?? 200; this.webSocket = init?.webSocket; } };
  try {
    const cSql = mkSql();
    let queries = 0;
    const wrappedSql = { exec(q, ...a) { if (/SELECT t,p FROM leg/.test(q)) queries++; return cSql.exec(q, ...a); } };
    const ctx = {
      storage: { sql: wrappedSql, transactionSync: fn => fn() },
      setWebSocketAutoResponse() {},
      acceptWebSocket(ws) { sockets.push(ws); },
      getWebSockets() { return sockets; },
    };
    const city = new City(ctx, { PER_IP_WS: '3', MAX_WS: '10' });
    const wsReq = ip => city.fetch(new Request('https://oslosim.example/live', { headers: { 'CF-Connecting-IP': ip } }));
    assert.equal((await wsReq('9.9.9.9')).status, 101);
    assert.equal((await wsReq('9.9.9.9')).status, 101);
    assert.equal((await wsReq('9.9.9.9')).status, 101);
    assert.equal((await wsReq('9.9.9.9')).status, 429);
    assert.equal((await wsReq('8.8.8.8')).status, 101);
    const ws0 = sockets[0];
    await city.webSocketMessage(ws0, JSON.stringify({ hi: 'b'.repeat(32) }));
    queries = 0; sent.length = 0;
    await city.webSocketMessage(ws0, JSON.stringify({ ghost: { id: 'bad-id', i: 0, q: 1 } }));
    assert.equal(queries, 0);
    assert.deepEqual(sent[0], { ghost: 1, t: 0, p: null });
    await city.webSocketMessage(ws0, JSON.stringify({ ghost: { id: 'a'.repeat(20), i: 99, q: 2 } }));
    assert.equal(queries, 0);
    assert.deepEqual(sent[1], { ghost: 2, t: 0, p: null });
  } finally {
    globalThis.WebSocketPair = origPair;
    globalThis.Response = origResp;
    globalThis.WebSocketRequestResponsePair = origReqResp;
  }
});
