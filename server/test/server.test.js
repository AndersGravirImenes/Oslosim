// Start `npm run dev -- --var "PAGES:http://localhost:8126"` first
import test from 'node:test'; import assert from 'node:assert';
import { checkLeg } from '../src/check.js'; import LEGS from '../src/legs.json' with { type: 'json' };
const HOST = process.env.HOST || 'localhost:8787', PAGE = process.env.PAGE || 'http://localhost:8126';
const route = (i, v = 8, pen = 0) => { const { s, e } = LEGS[i], L = Math.hypot(e[0] - s[0], e[1] - s[1]), p = []; let c = 0; for (; c * v < L; c += 2) p.push(...[0, 1].map(k => Math.round((s[k] + (e[k] - s[k]) * c * v / L) * 10)), 0, c ? 1 : 0); p.push(Math.round(e[0] * 10), Math.round(e[1] * 10), 0, 0); return { i, t: Math.round(L / v * 10) / 10 + pen, m: 'Bike', p }; };
const hex = () => [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
const join = (key = hex()) => new Promise((ok, no) => { const w = new WebSocket('ws://' + HOST + '/live', { headers: { Origin: PAGE } }), got = []; w.got = got; w.key = key;
  w.wait = async f => { for (let i = 0; i < 100; i++) { const k = got.findIndex(f); if (k >= 0) return got.splice(k, 1)[0]; await new Promise(r => setTimeout(r, 30)); } throw Error('nothing came'); };
  w.onmessage = e => got.push(e.data === 'pong' ? 'pong' : JSON.parse(e.data)); w.onopen = async () => { w.send(JSON.stringify({ hi: key })); const m = await w.wait(m => m.id); w.id = m.id; w.first = m.board; ok(w); }; w.onerror = () => no(Error('refused')); });
const save = async (w, s) => { const q = Math.random(); w.send(JSON.stringify({ save: { q, ...s } })); return (await w.wait(m => m.saved === q)).no; };

test('routes', () => {
  for (const g of LEGS.keys()) for (const pen of [0, 5, 15, 60]) assert.equal(checkLeg(g, route(g, 8, pen).t, route(g, 8, pen).p), '');
  const r = route(0); assert.ok(checkLeg(0, 20, r.p)); assert.ok(checkLeg(0, r.t - 10, r.p)); assert.ok(checkLeg(1, r.t, r.p)); assert.ok(checkLeg(0, r.t, null)); assert.ok(checkLeg(0, NaN, r.p));
  const f = route(0, 90); assert.match(checkLeg(0, f.t, f.p), /jumps/); const c = route(0); c.p[3] = 3; assert.match(checkLeg(0, c.t, c.p), /on foot/);
  const oob = route(0); oob.p[4] = 150000; assert.match(checkLeg(0, oob.t, oob.p), /outside Oslo/);
  const badZ = route(0); badZ.p[6] = 900; assert.match(checkLeg(0, badZ.t, badZ.p), /height/);
  const badM = route(0); badM.p[7] = 6; assert.match(checkLeg(0, badM.t, badM.p), /mode/);
  const { s, e } = LEGS[0], dx = e[0] - s[0], dy = e[1] - s[1], L = Math.hypot(dx, dy), pt = (d, m) => [Math.round((s[0] + dx / L * d) * 10), Math.round((s[1] + dy / L * d) * 10), 0, m];
  const alt = [...pt(0, 0), ...pt(250, 4), ...pt(500, 0), ...pt(750, 4)]; for (let d = 770; d < L; d += 20) alt.push(...pt(d, 1)); alt.push(Math.round(e[0] * 10), Math.round(e[1] * 10), 0, 0);
  assert.match(checkLeg(0, (alt.length / 4 - 1) * 2, alt), /jumps/);
});
test('one player posts, another sees it at once', async () => {
  const a = await join(), b = await join(); assert.notEqual(a.id, b.id); assert.deepEqual(await save(a, { n: 'Kari', legs: [route(0, 9)] }), []);
  const m = await b.wait(m => m.board?.[a.id]); assert.equal(m.board[a.id][0].n, 'Kari'); assert.equal(m.board[a.id][0].l[0], route(0, 9).t);
  b.send(JSON.stringify({ ghost: { id: a.id, i: 0, q: 7 } })); const g = await b.wait(m => m.ghost === 7); assert.equal(g.t, route(0, 9).t); assert.equal(g.p.length, route(0, 9).p.length);
  assert.ok(!JSON.stringify(m).includes(a.key)); assert.deepEqual(await save(a, { n: 'Kari', legs: [route(0, 5)] }), []); // slower: kept as it was
  const again = await join(a.key); assert.equal(again.id, a.id); assert.equal(again.first[a.id][0].l[0], route(0, 9).t); for (const w of [a, b, again]) w.close();
});
test('cheating is refused', async () => {
  const a = await join(); const f = route(2); assert.equal((await save(a, { n: 'Juks', legs: [{ ...f, t: 16 }] })).length, 1);
  assert.deepEqual(await save(a, { n: 'Juks', tot: 500 }), ['total']); assert.deepEqual(await save(a, { n: 'Juks', kr: 99999 }), ['shift']); assert.deepEqual(await save(a, { n: '!!', kr: 100 }), ['name']);
  // high shift without delivery log, teleporting courier, or mismatched sum are all refused
  assert.deepEqual(await save(a, { n: 'Juks', kr: 2100 }), ['shift']);
  assert.deepEqual(await save(a, { n: 'Juks', kr: 300, clog: [[0, -56, 544, 0], [2, 3000, 3000, 0], [4, 6000, 6000, 300]] }), ['shift']);
  assert.deepEqual(await save(a, { n: 'Juks', kr: 300, clog: [[0, -56, 544, 0], [30, 100, 600, 0], [90, 400, 800, 150]] }), ['shift']);
  assert.deepEqual(await save(a, { n: 'Ærlig', kr: 640 }), []);
  assert.deepEqual(await save(a, { n: 'Ærlig', kr: 1850, clog: [
    [0, -56, 544, 0], [25, 110, 610, 0], [85, 480, 920, 370], [120, 520, 960, 0], [190, 120, 520, 370],
    [220, 80, 480, 0], [295, -350, 310, 370], [330, -390, 290, 0], [410, 90, 610, 370], [450, 140, 640, 0], [540, -180, 420, 370]
  ] }), []);
  const m = await a.wait(m => m.board?.[a.id]?.[0].kr > 640); assert.deepEqual(m.board[a.id].map(v => v.n), ['Ærlig']); assert.equal(m.board[a.id][0].kr, 1850);
  await assert.rejects(new Promise((ok, no) => { const w = new WebSocket('ws://' + HOST + '/live', { headers: { Origin: 'https://evil.example' } }); w.onopen = ok; w.onerror = () => no(Error('refused')); })); a.close();
});
test('flights', async () => {
  const F = [[[-4766, 6117], [134, -282]], [[-4766, 6117], [-2496, 1532]], [[3040, 5290], [-1148, 640]]];
  const fly = (k, off = 0, v = 22) => { const [s, e] = F[k], L = Math.hypot(e[0] - s[0], e[1] - s[1]), u = [(e[0] - s[0]) / L, (e[1] - s[1]) / L], D = L - off, p = []; for (let c = 0; c * v < D; c += 2) p.push(Math.round((s[0] + u[0] * c * v) * 10), Math.round((s[1] + u[1] * c * v) * 10), 4000, 0); p.push(Math.round((s[0] + u[0] * D) * 10), Math.round((s[1] + u[1] * D) * 10), 300, 0); return { i: 20 + k, t: Math.round((D / v + Math.max(0, off - 5)) * 10) / 10, p, D }; };
  const a = await join(), b = await join(), put = legs => save(a, { n: 'Pilot', legs });
  for (const k of [0, 1, 2]) for (const o of [0, 40]) assert.deepEqual(await put([fly(k, o)]), []);
  assert.deepEqual(await put([{ i: 23, t: 211 }]), []); const far = fly(1); assert.deepEqual(await put([{ i: 24, t: Math.round(far.D), p: far.p }]), []);
  for (const bad of [{ i: 23, t: 301 }, { ...fly(0), t: 60 }, fly(0, 200), fly(0, 0, 45), { i: 24, t: 9000, p: far.p }, { i: 24, t: 20000 }, { i: 25, t: 5 }, { ...fly(1), i: 20 }, { i: 15, t: 100, p: far.p }]) assert.equal((await put([bad])).length, 1);
  const c = await join(), r = c.first[a.id][0]; assert.deepEqual(r.fl, [fly(0).t, fly(1).t, fly(2).t, 211, Math.round(far.D)]); assert.deepEqual(r.l, Array(10).fill(0));
  b.send(JSON.stringify({ ghost: { id: a.id, i: 21, q: 3 } })); const g = await b.wait(m => m.ghost === 3); assert.equal(g.t, fly(1).t); assert.ok(g.p.length > 100); for (const w of [a, b, c]) w.close();
});
test('ambulance shifts', async () => {
  const a = await join(), b = await join(), put = am => save(a, { n: 'Sjåfør', am });
  assert.deepEqual(await put(640), []); const m = await b.wait(m => m.board?.[a.id]); assert.equal(m.board[a.id][0].am, 640); assert.deepEqual(m.board[a.id][0].fl, Array(5).fill(0));
  assert.deepEqual(await put(300), []); assert.deepEqual(await put(935), []); for (const bad of [-5, 0, 6005, 642, 'x', NaN]) await put(bad);
  assert.deepEqual(await put(9999), ['ambulance shift']); const c = await join(); assert.equal(c.first[a.id][0].am, 935); for (const w of [a, b, c]) w.close();
});
test('fire, police, taxi, fjord, sled, slåball, hockey, sprint and penalty', async () => {
  const a = await join(), b = await join(), put = s => save(a, { n: 'Allsidig', ...s }), one = { fi: 300, po: 870, tx: 1234, bts: 61.2, btl: 150.4, sl: 32.1, sb: 437, hk: 7, sp: 14.2, pk: 4 };
  assert.deepEqual(await put(one), []); const m = await b.wait(m => m.board?.[a.id]); for (const k in one) assert.equal(m.board[a.id][0][k], one[k], k); assert.deepEqual(m.board[a.id][0].fl, Array(5).fill(0));
  for (const bad of [0, -5, 872, 9999]) assert.deepEqual(await put({ po: bad }), ['police shift']);
  assert.deepEqual(await put({ sb: 200 }), []); assert.deepEqual(await put({ sb: 902 }), []); // lower: kept as it was
  for (const bad of [0, -5, 12.5, 20000]) assert.deepEqual(await put({ sb: bad }), ['slåball']);
  for (const bad of [0, -1, 1.5, 201]) assert.deepEqual(await put({ hk: bad }), ['hockey']);
  for (const bad of [0, 3, 400]) assert.deepEqual(await put({ sp: bad }), ['sprint']);
  for (const bad of [0, 6, 2.5]) assert.deepEqual(await put({ pk: bad }), ['penalty']); const c = await join(); assert.equal(c.first[a.id][0].po, 870); assert.equal(c.first[a.id][0].sb, 902); assert.equal(c.first[a.id][0].hk, 7); assert.equal(c.first[a.id][0].sp, 14.2); assert.equal(c.first[a.id][0].pk, 4); for (const w of [a, b, c]) w.close();
});
test('all ten and the total', async () => {
  const a = await join(), L = LEGS.map((_, i) => route(i)), s = L.reduce((x, g) => x + g.t, 0); for (const g of L) assert.deepEqual(await save(a, { n: 'Ola', legs: [g] }), []);
  assert.deepEqual(await save(a, { n: 'Ola', tot: s - 30 }), ['total']); assert.deepEqual(await save(a, { n: 'Ola', tot: s + 20 }), []); a.close();
});
test('forty players at once', async () => {
  const W = await Promise.all(Array.from({ length: 40 }, () => join())), t0 = Date.now(); await Promise.all(W.map((w, j) => save(w, { n: 'Spiller ' + j, legs: [route(4, 6 + j / 20)] })));
  const best = route(4, 6 + 39 / 20).t; await Promise.all(W.map(w => w.wait(m => m.board && Object.values(m.board).flat().some(v => v.l[4] === best)))); console.log('40 results shared with 40 players in', Date.now() - t0, 'ms'); for (const w of W) w.close();
});
test('live presence and race invites', async () => {
  const a = await join(), b = await join();
  a.send(JSON.stringify({ at: { nm: 'Kari', x: 120.4, y: -45.2, a: 1.5, m: 1, go: { id: 'race123', t: 1000 } } }));
  const up = await b.wait(m => m.peer?.by === a.id);
  assert.equal(up.joined, true); assert.equal(up.peer.presence.nm, 'Kari'); assert.equal(up.peer.presence.go.id, 'race123');
  const c = await join(); assert.ok(Array.isArray(c.got));
  a.send(JSON.stringify({ at: null }));
  const left = await b.wait(m => m.left === up.peer.peer);
  assert.equal(left.left, up.peer.peer);
  for (const w of [a, b, c]) w.close();
});
