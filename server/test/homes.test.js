// Homes, with stand-ins for Google, Apple and Facebook. Start the server with `node dev/homes.js` first; without it these tests are skipped
import test, { before, after } from 'node:test'; import assert from 'node:assert'; import http from 'node:http';
import { generateKeyPairSync, createSign, createHash, randomBytes } from 'node:crypto';
import { FAKE, PORT, PAGE } from '../dev/homes.js';
const HOST = 'http://localhost:' + PORT, sha = s => createHash('sha256').update(s).digest('hex'), rnd = () => randomBytes(32).toString('hex');
const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 }), other = generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey, u = v => Buffer.from(JSON.stringify(v)).toString('base64url');
const skip = await fetch(HOST + '/status').then(() => false, () => 'the homes server is not running');
const PEOPLE = { kari: ['g1', 'Kari', 'Nordmann'], ola: ['g2', 'Ola', 'Nordmann'], per: ['g3', 'Per', 'Hansen'], una: ['g4', 'Una', 'Lie'], ida: ['g5', 'Ida', 'Berg'] }; let twist = {}, nonce = '', key = privateKey, srv, ended = [], deaf = false;
before(() => skip || new Promise(ok => { srv = http.createServer(async (q, r) => {
  let b = ''; for await (const c of q) b += c; const p = new URL(q.url, FAKE), f = new URLSearchParams(b), out = o => { r.setHeader('content-type', 'application/json'); r.end(JSON.stringify(o)); };
  if (p.pathname === '/keys') return out({ keys: [{ ...publicKey.export({ format: 'jwk' }), kid: 'k' }] });
  if (p.pathname === '/token') { const w = PEOPLE[f.get('code')]; if (!w || f.get('client_secret') !== 'gs') { r.statusCode = 400; return out({}); } const t = u({ alg: 'RS256', kid: 'k' }) + '.' + u({ iss: 'https://accounts.google.com', aud: 'gid', exp: Date.now() / 1000 + 600, nonce, sub: w[0], ...twist }); return out({ id_token: t + '.' + createSign('RSA-SHA256').update(t).sign(key).toString('base64url') }); }
  if (p.pathname === '/atoken' || p.pathname === '/arevoke') {
    const [h, c, s] = f.get('client_secret').split('.'), J = v => JSON.parse(Buffer.from(v, 'base64url')); assert.deepEqual(J(h), { alg: 'ES256', kid: 'kid' }); const q = J(c); assert.deepEqual([q.iss, q.sub, q.aud, f.get('client_id')], ['team', 'aid', 'https://appleid.apple.com', 'aid']); assert.ok(q.exp - q.iat <= 600); assert.equal(Buffer.from(s, 'base64url').length, 64);
    if (p.pathname === '/arevoke') { ended.push(f.get('token')); if (deaf) r.statusCode = 400; return out({}); }
    const t = u({ alg: 'RS256', kid: 'k' }) + '.' + u({ iss: 'https://appleid.apple.com', aud: 'aid', exp: Date.now() / 1000 + 600, nonce, sub: 'a-' + f.get('code'), ...twist }); return out({ refresh_token: 'R-' + f.get('code'), id_token: t + '.' + createSign('RSA-SHA256').update(t).sign(key).toString('base64url') });
  }
  if (p.pathname === '/fb/oauth/access_token') return out({ access_token: 'T' + f.get('code') });
  if (p.pathname === '/fb/me') return out(p.searchParams.get('appsecret_proof') ? { id: '77' } : {});
  r.statusCode = 404; r.end();
}).listen(+new URL(FAKE).port, ok); }));
after(() => srv?.close());
const call = async (m, p, t, b, o = PAGE) => { const r = await fetch(HOST + p, { method: m, headers: { Origin: o, ...(t ? { Authorization: 'Bearer ' + t } : {}) }, body: b && JSON.stringify(b) }); return { s: r.status, ...(await r.json()) }; };
const begin = async (who, v, back = PAGE + '/') => { const r = await fetch(HOST + `/login/${who}?` + new URLSearchParams({ back, challenge: sha(v) }), { redirect: 'manual' }); return r.status === 302 ? new URL(r.headers.get('location')) : r.status; };
const finish = async (who, code, state) => { const r = await fetch(HOST + `/login/${who}/svar?` + new URLSearchParams({ code, state }), { redirect: 'manual' }); return r.status === 302 ? r.headers.get('location') : r.status; };
const enter = async (code, who = 'google') => { const v = rnd(), a = await begin(who, v); nonce = a.searchParams.get('nonce'); const to = await finish(who, code, a.searchParams.get('state')); assert.ok(to.startsWith(PAGE + '/#login='), String(to)); return call('POST', '/login/done', '', { code: to.split('=')[1], verifier: v }); };
const design = o => ({ style: 'wood', floors: 2, w: 8, d: 8, u: 0, v: 12, roof: 'gable', top: 'none', wall: '#ffffff', roofColour: '#112233', trim: 'none', fence: 'none', yard: 'keep', items: [{ k: 'palm', u: -5, v: 3, a: 0 }], ...o });
const house = (x, o) => ({ v: 1, id: 'a', origin: [x, 0], u: [1, 0], level: 5, size: [20, 28], hide: [[x, 12]], near: [], design: design(), ...o });

test('login', { skip }, async () => {
  const k = await enter('kari'); assert.match(k.token, /^[0-9a-f]{64}$/); assert.equal((await call('GET', '/me', k.token)).home, null); assert.equal((await call('GET', '/me', rnd())).s, 401);
  assert.equal(await begin('google', 'x', 'https://evil.example/'), 400); assert.equal(await begin('google', 'x', 'evil://login'), 400); assert.equal(await begin('constructor', 'x'), 404); assert.equal(await finish('google', 'kari', rnd()), 400);
  // native app custom-scheme callback
  const nv = rnd(), na = await begin('google', nv, 'oslosim://login'); assert.ok(na instanceof URL, String(na)); nonce = na.searchParams.get('nonce');
  const nto = await finish('google', 'kari', na.searchParams.get('state')); assert.ok(String(nto).startsWith('oslosim://login#login='), String(nto));
  assert.match((await call('POST', '/login/done', '', { code: nto.split('=')[1], verifier: nv })).token, /^[0-9a-f]{64}$/);
  assert.equal((await call('GET', '/me', k.token, undefined, 'oslo://app')).s, 200);
  assert.equal((await call('GET', '/me', k.token, undefined, 'https://appassets.androidplatform.net')).s, 200);
  assert.equal((await call('GET', '/me', k.token, undefined, 'https://evil.example')).s, 403);
  // the code is worth nothing without the page's own secret, and works once
  const v = rnd(), a = await begin('google', v); nonce = a.searchParams.get('nonce'); const st = a.searchParams.get('state'), code = (await finish('google', 'kari', st)).split('=')[1]; assert.equal(await finish('google', 'kari', st), 400);
  assert.equal((await call('POST', '/login/done', '', { code, verifier: rnd() })).s, 403); assert.equal((await call('POST', '/login/done', '', { code, verifier: v })).s, 403);
  // a forged answer from Google
  for (const t of [{ aud: 'other' }, { iss: 'https://evil.example' }, { exp: 1 }, { nonce: 'old' }]) { twist = t; const b = await begin('google', rnd()); nonce = b.searchParams.get('nonce'); assert.equal(await finish('google', 'kari', b.searchParams.get('state')), PAGE + '/#login=no'); } twist = {};
  key = other; const c = await begin('google', rnd()); nonce = c.searchParams.get('nonce'); assert.equal(await finish('google', 'kari', c.searchParams.get('state')), PAGE + '/#login=no'); key = privateKey;
  const f = await enter('q', 'facebook'); assert.match(f.token, /^[0-9a-f]{64}$/);
});
test('first come, first served, one house each', { skip }, async () => {
  const k = (await enter('kari')).token, p = (await enter('per')).token, h = house(0), put = (t, house) => call('POST', '/home', t, { house });
  assert.equal((await put('', h)).s, 401);
  for (const bad of [null, { ...h, hide: [[100, 12]] }, { ...h, size: [50, 55] }, { ...h, level: 9000 }, { ...h, near: [[900, 0]] }, { ...h, design: design({ floors: 99 }) }]) assert.equal((await put(k, bad)).s, 400);
  const ok = await put(k, { ...h, evil: '<script>' }); assert.equal(ok.s, 200, ok.error);
  const all = await call('GET', '/homes'), txt = JSON.stringify(all); assert.equal(all.homes.length, 1); for (const w of ['evil', 'g1', 'user']) assert.ok(!txt.includes(w), w + ' leaks');
  assert.equal((await put(p, house(12))).s, 409); // overlaps
  assert.equal((await put(k, house(300))).s, 409); // a second house
  const two = await Promise.all([put(p, house(100)), (await enter('ola'), put((await enter('una')).token, house(105)))]); assert.deepEqual(two.map(r => r.s).sort(), [200, 409]); // two at once
  assert.equal((await call('GET', '/homes')).homes.length, 2); for (const w of ['per', 'una']) await call('DELETE', '/home', (await enter(w)).token);
});
test('the owner changes it, nobody else can', { skip }, async () => {
  const k = (await enter('kari')).token, p = (await enter('per')).token; assert.equal((await call('PUT', '/home', k, { design: design({ floors: 3 }) })).home.design.floors, 3);
  assert.equal((await call('PUT', '/home', p, { design: design() })).s, 404); for (const d of [null, design({ floors: 99 }), design({ wall: 'x' }), design({ u: 400 })]) assert.equal((await call('PUT', '/home', k, { design: d })).s, 400);
  assert.deepEqual((await call('PUT', '/home', k, { design: design(), origin: [500, 500], size: [40, 40] })).home.origin, [0, 0]); assert.equal((await call('GET', '/homes', '', undefined, 'https://evil.example')).s, 403);
});
test('reports and removal', { skip }, async () => {
  { const id = (await call('GET', '/homes')).homes[0].id, r = await fetch(HOST + '/h/' + id), h = await r.text(); assert.equal(r.status, 200); assert.ok(h.includes('#hus=' + id) && h.includes(`/h/${id}.png`)); assert.ok(!/Kari|Nordmann|g1/.test(h)); const p = await fetch(HOST + `/h/${id}.png?x`); assert.equal(p.headers.get('content-type'), 'image/png'); assert.ok((await p.arrayBuffer()).byteLength > 2000); for (const no of ['0'.repeat(16), 'x', id + '/..', id + '.png.html']) assert.equal((await fetch(HOST + '/h/' + no, { redirect: 'manual' })).status, 302); }
  const id = (await call('GET', '/homes')).homes[0].id; for (const w of ['ida', 'ida', 'per']) await call('POST', '/report', (await enter(w)).token, { id }); assert.equal((await call('GET', '/homes')).homes.length, 1); await call('POST', '/report', (await enter('una')).token, { id }); assert.equal((await call('GET', '/homes')).homes.length, 0);
  assert.equal((await call('POST', '/admin', rnd(), { do: 'show', id })).s, 403); assert.equal((await call('POST', '/admin', 'admin', { do: 'show', id })).s, 200); assert.equal((await call('GET', '/homes')).homes.length, 1);
  const k = (await enter('kari')).token; assert.equal((await call('DELETE', '/home', k)).s, 200); assert.equal((await call('GET', '/homes')).homes.length, 0); await call('POST', '/me/out', k); assert.equal((await call('GET', '/me', k)).s, 401);
});
test('an AI builds on one house', { skip }, async () => {
  const k = (await enter('kari')).token; assert.equal((await call('POST', '/key', k)).s, 404); await call('POST', '/home', k, { house: house(0) }); const { key: ai } = await call('POST', '/key', k); let n = 0;
  const rpc = async (method, params, a = ai, h = {}) => { const r = await fetch(HOST + '/mcp' + (a ? '/' + a : ''), { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', ...h }, body: JSON.stringify({ jsonrpc: '2.0', id: ++n, method, params }) }), t = await r.text(); return { s: r.status, ...(t ? JSON.parse(t) : {}) }; }, use = async (name, args = {}) => (await rpc('tools/call', { name, arguments: args })).result;
  assert.equal((await rpc('initialize', { protocolVersion: '2025-06-18' })).result.protocolVersion, '2025-06-18'); assert.deepEqual((await rpc('tools/list')).result.tools.map(t => t.name), ['look', 'try_design', 'save_design', 'undo']);
  assert.equal((await rpc('initialize', {}, rnd().slice(0, 48))).s, 404); assert.equal((await rpc('tools/list', {}, '')).s, 404); assert.equal((await rpc('tools/list', {}, '', { Authorization: 'Bearer ' + ai })).s, 200); assert.equal((await rpc('nothing')).error.code, -32601); assert.equal((await rpc('tools/call', { name: 'toString' })).error.code, -32602);
  const see = await use('look'), png = Buffer.from(see.content.find(c => c.type === 'image').data, 'base64'); assert.equal(png.subarray(1, 4).toString(), 'PNG'); assert.ok(png.length > 2000); assert.match(see.content[0].text, /20 m wide/);
  const now = async () => (await call('GET', '/me', k)).home.design; const before_ = await now(), t = await use('try_design', { design: { floors: 3 } }); assert.ok(!t.isError); assert.deepEqual(await now(), before_); // trying saves nothing
  for (const d of [{ floors: 99 }, { size: [90, 90] }, { u: 400 }, { wall: 'red' }, { items: [{ k: 'pool', u: 0, v: 12, a: 0 }] }, { items: 'x' }, null, [], { items: [null] }]) assert.equal((await use('save_design', { design: d })).isError, true, JSON.stringify(d)); assert.deepEqual(await now(), before_);
  assert.ok(!(await use('save_design', { design: { style: 'castle', roof: 'hip' } })).isError); assert.equal((await now()).style, 'castle'); assert.ok(!(await use('undo')).isError); assert.deepEqual(await now(), before_); assert.equal((await use('undo')).isError, true);
  const own = { style: 'custom', h: 6, rh: 3, roof: 'gable', parts: [{ t: 'block', u: 0, v: 5, w: 3, d: 3, z: 0, h: 3, c: '#ffffff', roof: 'flat', rh: 0, roofColour: '#222222', evil: 1 }, { t: 'window', side: 'front', on: 1, at: .5, z: 1, w: 1, h: 1, kind: 'cross', c: '#ffffff' }], items: [] }, built = await use('save_design', { design: own });
  assert.ok(!built.isError, built.content[0].text); assert.equal(built.content.filter(c => c.type === 'image').length, 2); const got = await now(); assert.equal(got.parts.length, 2); assert.ok(!JSON.stringify(got).includes('evil')); assert.equal((await use('try_design', { design: { parts: [{ t: 'window', side: 'front', on: 0, at: 40, z: 1, w: 1, h: 1, kind: 'cross', c: '#ffffff' }] } })).isError, true); await use('save_design', { design: { style: 'wood' } }); assert.ok(!('parts' in await now()));
  const p = (await enter('per')).token; await call('POST', '/home', p, { house: house(100) }); await use('save_design', { design: { floors: 4 } }); assert.equal((await call('GET', '/me', p)).home.design.floors, 2); // nobody else's house
  const fresh = (await call('POST', '/key', k)).key; assert.equal((await rpc('ping')).s, 404); assert.equal((await rpc('ping', {}, fresh)).s, 200); let last; for (let i = 0; i < 61; i++) last = (await rpc('ping', {}, fresh)).s; assert.equal(last, 429); await call('DELETE', '/home', k); assert.equal((await rpc('ping', {}, fresh)).s, 404);
});

test('photos of buildings', { skip }, async () => {
  const k = (await enter('kari')).token, p = (await enter('per')).token, at = [-1916.72, 2079.5], jpeg = '/9j/' + 'A'.repeat(200000), key = { Authorization: 'Bearer work' }, spot = '[-1916.7,2079.5,';
  const work = async (path, b = {}, h = key) => { const r = await fetch(HOST + '/work' + path, { method: 'POST', headers: h, body: JSON.stringify(b) }); return { s: r.status, ...(await r.json()) }; }, fronts = async () => JSON.stringify((await call('GET', '/homes')).fronts);
  assert.equal((await call('GET', '/homes')).photos, true); assert.equal((await call('POST', '/photo', '', { at, jpeg })).s, 401); assert.equal((await work('', {}, {})).s, 403); assert.equal((await work('', {}, { Authorization: 'Bearer admin' })).s, 403);
  for (const bad of [{ at: [1, 99999], jpeg }, { at: ['1', 2], jpeg }, { at, jpeg: 'R0lGOD' }, { at }, { at, jpeg: jpeg + '<' }]) assert.equal((await call('POST', '/photo', k, bad)).s, 400);
  assert.equal((await call('POST', '/photo', k, { at, jpeg: '/9j/' + 'A'.repeat(500000) }).catch(() => ({ s: 413 }))).s, 413);
  // a newer photo replaces the one that waits, and the reader gets each only once
  const taken = { lat: 59.9287, lon: 10.7158, dir: 53.5, time: 1766840000000, evil: 'x' }, old = await call('POST', '/photo', k, { at, jpeg }), a = await call('POST', '/photo', k, { at, jpeg, taken }); assert.equal(a.s, 200, a.error); assert.equal((await call('GET', '/photo/' + old.id, k)).state, 'no');
  const w = await work(''); assert.equal(w.id, a.id); assert.equal(w.jpeg, jpeg); assert.deepEqual(Object.keys(w).sort(), ['id', 'jpeg', 's']); // the reader is not told where or when assert.equal((await work('')).id, undefined); assert.equal((await call('GET', '/photo/' + a.id, k)).state, 'waiting'); assert.equal((await call('GET', '/photo/' + a.id, p)).s, 404);
  assert.equal((await call('POST', '/front', k, { photo: a.id })).s, 404); // nothing to approve yet
  assert.equal((await work('/' + a.id, { style: 'castle', wall: '#ffffff' })).s, 400); assert.equal((await work('/' + a.id, { style: 'plaster', wall: '#e2d087' })).s, 200); assert.equal((await work('/' + a.id, { style: 'wood', wall: '#000000' })).s, 200);
  assert.deepEqual(await call('GET', '/photo/' + a.id, k), { s: 200, state: 'read', style: 'plaster', wall: '#e2d087', why: null }); assert.ok(!(await fronts()).includes(spot), 'nobody sees it before it is approved');
  assert.equal((await call('POST', '/front', p, { photo: a.id })).s, 404); assert.equal((await call('POST', '/front', k, { photo: a.id, style: 'castle' })).s, 400);
  assert.equal((await call('POST', '/front', k, { photo: a.id, style: 'shops', wall: '#000000' })).s, 200); assert.ok((await fronts()).includes(spot + '"shops","#e2d087"]')); assert.equal((await call('POST', '/front', k, { photo: a.id })).s, 404); // works once, and the colour is the photo's
  // somebody else's later photo wins, until they take it back
  const b = await call('POST', '/photo', p, { at, jpeg }); await work(''); await work('/' + b.id, { style: 'wood', wall: '#8b3a3a' }); await call('POST', '/front', p, { photo: b.id }); assert.ok((await fronts()).includes(spot + '"wood","#8b3a3a"]'));
  await call('DELETE', '/front', p, { at }); assert.ok((await fronts()).includes(spot + '"shops"'));
  const c = await call('POST', '/photo', p, { at, jpeg }); await work(''); await work('/' + c.id, { no: 'Too dark' }); assert.equal((await call('GET', '/photo/' + c.id, p)).why, 'Too dark'); assert.equal((await call('POST', '/front', p, { photo: c.id })).s, 404);
  const admin = b => fetch(HOST + '/admin', { method: 'POST', headers: { Authorization: 'Bearer admin' }, body: JSON.stringify(b) }).then(r => r.json()); const F = (await admin({ do: 'fronts' })).fronts; assert.equal(F.length, 1); assert.deepEqual([F[0].lat, F[0].lon, F[0].dir, F[0].time], [59.9287, 10.7158, 53.5, 1766840000000]); for (const s of ['59.9287', '10.7158', '1766840000000']) assert.ok(!(await fronts()).includes(s), 'where and when leaks');
  const d = await call('POST', '/photo', p, { at, jpeg, taken: { lat: '59.9', lon: 10.7, dir: 900, time: 5 } }); assert.equal(d.s, 200); await work(''); await work('/' + d.id, { style: 'wood', wall: '#8b3a3a' }); await call('POST', '/front', p, { photo: d.id }); const G = (await admin({ do: 'fronts' })).fronts.find(f => f.wall === '#8b3a3a'); assert.deepEqual([G.lat, G.lon, G.dir, G.time], [null, null, null, null]); await admin({ do: 'remove-front', at }); assert.ok(!(await fronts()).includes(spot));
});

test('Apple', { skip }, async () => {
  assert.ok((await call('GET', '/homes')).login.includes('apple')); const a = await begin('apple', rnd()); assert.equal(a.searchParams.get('scope'), null); assert.ok(a.searchParams.get('redirect_uri').endsWith('/login/apple/svar'));
  const k = await enter('liv', 'apple'); assert.match(k.token, /^[0-9a-f]{64}$/); assert.equal((await call('GET', '/me', k.token)).s, 200);
  for (const t of [{ aud: 'gid' }, { iss: 'https://accounts.google.com' }, { exp: 1 }, { nonce: 'old' }]) { twist = t; const b = await begin('apple', rnd()); nonce = b.searchParams.get('nonce'); assert.equal(await finish('apple', 'liv', b.searchParams.get('state')), PAGE + '/#login=no'); } twist = {};
  // an answer that was started with one of them does not count with the other
  const g = await begin('google', rnd()); assert.equal(await finish('apple', 'liv', g.searchParams.get('state')), 400);
});
test('deleting the account', { skip }, async () => {
  const one = (await enter('liv', 'apple')).token, two = (await enter('liv', 'apple')).token, p = (await enter('per')).token, at = [-1900, 2000], jpeg = '/9j/' + 'A'.repeat(2000), work = (path, b = {}) => fetch(HOST + '/work' + path, { method: 'POST', headers: { Authorization: 'Bearer work' }, body: JSON.stringify(b) }).then(r => r.json());
  assert.equal((await call('DELETE', '/me')).s, 401); await call('DELETE', '/home', p); const his = (await call('POST', '/home', p, { house: house(100) })).home; assert.ok(his);
  assert.equal((await call('POST', '/home', one, { house: house(600) })).s, 200); const { key: ai } = await call('POST', '/key', one); await call('POST', '/report', one, { id: his.id });
  const f = await call('POST', '/photo', one, { at, jpeg }); await work(''); await work('/' + f.id, { style: 'wood', wall: '#8b3a3a' }); assert.equal((await call('POST', '/front', one, { photo: f.id })).s, 200); const wait = await call('POST', '/photo', one, { at, jpeg }); assert.equal(wait.s, 200);
  const before = await call('GET', '/homes'); assert.equal(before.homes.length, 2); assert.ok(before.fronts.some(q => q[0] === at[0]));
  // a code that is on its way in is worth nothing afterwards
  const v = rnd(), b = await begin('apple', v); nonce = b.searchParams.get('nonce'); const code = (await finish('apple', 'liv', b.searchParams.get('state'))).split('=')[1];
  ended = []; assert.deepEqual(await call('DELETE', '/me', one), { s: 200, ok: true }); assert.deepEqual(ended, ['R-liv']);
  for (const t of [one, two]) assert.equal((await call('GET', '/me', t)).s, 401); assert.equal((await call('POST', '/login/done', '', { code, verifier: v })).s, 403); assert.equal((await fetch(HOST + '/mcp/' + ai, { method: 'POST', body: '{}' })).status, 404); assert.deepEqual(await work(''), {}, 'the photo that waited is gone');
  const now = await call('GET', '/homes'); assert.deepEqual(now.homes.map(h => h.id), [his.id]); assert.ok(!now.fronts.some(q => q[0] === at[0]));
  const L = await fetch(HOST + '/admin', { method: 'POST', headers: { Authorization: 'Bearer admin' }, body: '{"do":"list"}' }).then(r => r.json()); assert.equal(L.homes.find(h => h.id === his.id).reports, 0);
  // the same person can come back, with nothing left. Logging out forgets the token, and an Apple that does not answer stops nothing
  const again = (await enter('liv', 'apple')).token; assert.equal((await call('GET', '/me', again)).home, null); deaf = true; ended = []; assert.equal((await call('DELETE', '/me', again)).s, 200); deaf = false; assert.equal(ended.length, 1); assert.equal((await call('GET', '/me', again)).s, 401);
  ended = []; assert.equal((await call('DELETE', '/me', p)).s, 200); assert.equal(ended.length, 0); assert.equal((await call('GET', '/homes')).homes.length, 0);
});
test('serve.js ignores spoofed X-Forwarded-For without TRUST_PROXY=1', async () => {
  const { spawn } = await import('node:child_process');
  const { mkdtempSync, rmSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const path = await import('node:path');
  const net = await import('node:net');
  const { fileURLToPath } = await import('node:url');
  const dir = mkdtempSync(path.join(tmpdir(), 'oslo-xff-'));
  const port = await new Promise(ok => { const s = net.createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); }); });
  const srvUrl = fileURLToPath(new URL('../node/serve.js', import.meta.url));
  const child = spawn(process.execPath, [srvUrl], {
    env: { ...process.env, PORT: String(port), PUBLIC_URL: `http://127.0.0.1:${port}`, DATABASE: path.join(dir, 'homes.db'), PAGES: PAGE, PER_MINUTE: '3', TRUST_PROXY: '0' },
    stdio: 'ignore',
  });
  try {
    let up = false;
    for (let i = 0; i < 40; i++) {
      if (await fetch(`http://127.0.0.1:${port}/status`).then(r => r.ok, () => false)) { up = true; break; }
      await new Promise(r => setTimeout(r, 100));
    }
    assert.ok(up, 'serve.js failed to start');
    const req = ip => fetch(`http://127.0.0.1:${port}/homes`, { headers: { Origin: PAGE, 'X-Forwarded-For': ip } }).then(r => r.status);
    assert.equal(await req('10.0.0.1'), 200);
    assert.equal(await req('10.0.0.2'), 200);
    assert.equal(await req('10.0.0.3'), 200);
    assert.equal(await req('10.0.0.4'), 429);
  } finally {
    if (child.exitCode === null && child.signalCode === null) {
      const done = new Promise(r => child.once('exit', r));
      child.kill('SIGTERM');
      await done;
    }
    rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
  }
});
