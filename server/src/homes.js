// Houses that people have built in the city, seen by everyone. Separate from the records: its own Durable Object, its own tables.
// Anyone who logs in with Google (or Apple or Facebook, when their secrets are set) may take one free house, their own or not: first come, first served.
// The login only tells accounts apart. No name, e-mail or address is asked for or kept: only a hash of the account.
import { DurableObject } from 'cloudflare:workers';
import House from '../../house.js';
import { mcp, refuse } from './mcp.js';
import { picture } from './picture.js';
import { Photos, photoPath } from './photos.js';

const MIN = 60e3, DAY = 864e5, LIFE = 30 * DAY, REPORTS = 3, HOUSES = 5000, CALLS = 60, RENDERS = 30;
const hex = b => [...new Uint8Array(b)].map(v => v.toString(16).padStart(2, '0')).join('');
const hash = async s => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
const secret = (n = 32) => hex(crypto.getRandomValues(new Uint8Array(n)));
const b64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const b64url = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const pages = env => env.PAGES.split(/[\s,]+/);
const ipOf = req => req.headers.get('CF-Connecting-IP') || '';
const esc = s => String(s).replace(/[&"<>\x00]/g, c => ({ '&': '&amp;', '"': '&quot;', '<': '&lt;', '>': '&gt;', '\x00': '' }[c]));
const jwks = new Map();
class No extends Error { constructor(status, why) { super(why); this.status = status; } }

// ---------- a lot, and whether two of them meet
const frame = h => { const l = Math.hypot(...h.u); return [h.u[0] / l, h.u[1] / l]; };
const into = (h, x, y) => { const [a, b] = frame(h), p = x - h.origin[0], q = y - h.origin[1]; return [p * a + q * b, q * a - p * b]; };
const inLot = (h, x, y, m = 0) => { const [u, v] = into(h, x, y); return Math.abs(u) <= h.size[0] / 2 + m && v >= -m && v <= h.size[1] + m; };
const corners = h => { const [a, b] = frame(h), [w, d] = h.size; return [[-w / 2, 0], [w / 2, 0], [w / 2, d], [-w / 2, d]].map(([u, v]) => [h.origin[0] + a * u - b * v, h.origin[1] + b * u + a * v]); };
export const meet = (g, h) => { const G = corners(g), H = corners(h); for (const q of [g, h]) { const [a, b] = frame(q); for (const [x, y] of [[a, b], [-b, a]]) { const s = P => P.map(p => p[0] * x + p[1] * y), S = s(G), T = s(H); if (Math.max(...S) < Math.min(...T) + .3 || Math.max(...T) < Math.min(...S) + .3) return false; } } return true; };
// only the fields we know, so nothing else can be stored or passed on
const clean = h => ({ v: 1, id: 'x', origin: h.origin, u: h.u, level: h.level, size: h.size, hide: h.hide, near: h.near ?? [], ...(h.map ? { map: { h: h.map.h, outline: h.map.outline } } : {}), design: cleanDesign(h.design) });
const cleanDesign = d => ({ style: d.style, floors: d.floors, w: d.w, d: d.d, u: d.u, v: d.v, roof: d.roof, top: d.top, wall: d.wall, roofColour: d.roofColour, trim: d.trim, fence: d.fence, yard: d.yard, ...(d.style === 'custom' ? { h: d.h, rh: d.rh, parts: d.parts.map(p => Object.fromEntries(['t', ...Object.keys(House.PART[p.t])].map(k => [k, p[k]]))) } : {}), items: d.items.map(({ k, u, v, a }) => ({ k, u, v, a })) });
function sound(h) {
  const bad = House.valid(h && typeof h === 'object' ? { ...h, id: 'x' } : h); if (bad.length) throw new No(400, bad[0]);
  if (h.size.some(v => v > 45) || h.level < -5 || h.level > 600) throw new No(400, 'That lot is not possible');
  if (!h.hide.every(p => inLot(h, ...p, 1)) || (h.near || []).some(p => !inLot(h, ...p, 40))) throw new No(400, 'The house is not on its lot');
  return clean(h);
}

// ---------- the services outside. Each address can be changed, so the tests can bring their own
const ask = async (url, o = {}) => { let r; try { r = await fetch(url, { ...o, signal: AbortSignal.timeout(8000) }); } catch { throw new No(502, 'A service we need did not answer. Try again'); } return r; };
// Google and Apple answer with a signed note about who it is
async function signed(name, token, keysAt, aud, iss, nonce) {
  const no = () => new No(403, name + ' did not confirm the login'), [h, b, s] = String(token || '').split('.'); if (!s) throw no();
  const txt = v => JSON.parse(new TextDecoder().decode(b64(v))), head = txt(h), c = txt(b);
  let cached = jwks.get(keysAt), jwk = cached && Date.now() - cached.at < 5 * MIN ? cached.keys.find(k => k.kid === head.kid) : null;
  if (!jwk) { const keys = (await (await ask(keysAt)).json()).keys; if (Array.isArray(keys)) { jwks.set(keysAt, { at: Date.now(), keys }); jwk = keys.find(k => k.kid === head.kid); } }
  if (!jwk || head.alg !== 'RS256') throw no();
  const key = await crypto.subtle.importKey('jwk', { kty: jwk.kty, n: jwk.n, e: jwk.e }, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64(s), new TextEncoder().encode(h + '.' + b));
  if (!ok || c.aud !== aud || !iss.includes(c.iss) || !(c.exp * 1000 > Date.now() - 30e3) || c.nonce !== nonce || !c.sub) throw no();
  return c.sub;
}
// Apple has no fixed secret: we sign a short-lived one with the key from the developer account. APPLE_KEY is the .p8 file, also as one line without its first and last
async function appleSecret(e) {
  const u = v => b64url(new TextEncoder().encode(JSON.stringify(v))), now = Math.floor(Date.now() / 1000), t = u({ alg: 'ES256', kid: e.APPLE_KEY_ID }) + '.' + u({ iss: e.APPLE_TEAM, iat: now, exp: now + 300, aud: 'https://appleid.apple.com', sub: e.APPLE_ID });
  const key = await crypto.subtle.importKey('pkcs8', b64(e.APPLE_KEY.replace(/-----[^-]+-----|\\n|\s/g, '')), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  return t + '.' + b64url(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(t)));
}
// who() gives the ID of the account, and for Apple also a token, which is needed to end the connection when the account is deleted
const LOGIN = {
  google: {
    on: e => e.GOOGLE_ID && e.GOOGLE_SECRET,
    url: (e, back, state, nonce) => (e.GOOGLE_AUTH || 'https://accounts.google.com/o/oauth2/v2/auth') + '?' + new URLSearchParams({ client_id: e.GOOGLE_ID, redirect_uri: back, response_type: 'code', scope: 'openid', state, nonce, prompt: 'select_account' }),
    async who(e, code, back, nonce) {
      const r = await ask(e.GOOGLE_TOKEN || 'https://oauth2.googleapis.com/token', { method: 'POST', body: new URLSearchParams({ code, client_id: e.GOOGLE_ID, client_secret: e.GOOGLE_SECRET, redirect_uri: back, grant_type: 'authorization_code' }) });
      return { sub: await signed('Google', r.ok && (await r.json()).id_token, e.GOOGLE_KEYS || 'https://www.googleapis.com/oauth2/v3/certs', e.GOOGLE_ID, ['accounts.google.com', 'https://accounts.google.com'], nonce) };
    },
  },
  // without a scope Apple gives neither name nor e-mail, and answers with an ordinary address like the others
  apple: {
    on: e => e.APPLE_ID && e.APPLE_TEAM && e.APPLE_KEY_ID && e.APPLE_KEY,
    url: (e, back, state, nonce) => (e.APPLE_AUTH || 'https://appleid.apple.com/auth/authorize') + '?' + new URLSearchParams({ client_id: e.APPLE_ID, redirect_uri: back, response_type: 'code', state, nonce }),
    async who(e, code, back, nonce) {
      const r = await ask(e.APPLE_TOKEN || 'https://appleid.apple.com/auth/token', { method: 'POST', body: new URLSearchParams({ code, client_id: e.APPLE_ID, client_secret: await appleSecret(e), redirect_uri: back, grant_type: 'authorization_code' }) }), q = r.ok ? await r.json() : {};
      return { sub: await signed('Apple', q.id_token, e.APPLE_KEYS || 'https://appleid.apple.com/auth/keys', e.APPLE_ID, ['https://appleid.apple.com'], nonce), token: q.refresh_token };
    },
    async end(e, token) { const r = await ask(e.APPLE_REVOKE || 'https://appleid.apple.com/auth/revoke', { method: 'POST', body: new URLSearchParams({ client_id: e.APPLE_ID, client_secret: await appleSecret(e), token, token_type_hint: 'refresh_token' }) }); if (!r.ok) throw Error('Apple did not end the connection: ' + r.status); },
  },
  facebook: {
    on: e => e.FACEBOOK_ID && e.FACEBOOK_SECRET,
    url: (e, back, state) => (e.FACEBOOK_AUTH || 'https://www.facebook.com/v22.0/dialog/oauth') + '?' + new URLSearchParams({ client_id: e.FACEBOOK_ID, redirect_uri: back, response_type: 'code', scope: 'public_profile', state }),
    async who(e, code, back) {
      const g = e.FACEBOOK_GRAPH || 'https://graph.facebook.com/v22.0', r = await ask(g + '/oauth/access_token', { method: 'POST', body: new URLSearchParams({ code, client_id: e.FACEBOOK_ID, client_secret: e.FACEBOOK_SECRET, redirect_uri: back }) });
      const t = r.ok && (await r.json()).access_token; if (!t) throw new No(403, 'Facebook did not confirm the login');
      const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(e.FACEBOOK_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']), proof = hex(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(t)));
      const m = await ask(g + '/me?' + new URLSearchParams({ fields: 'id', access_token: t, appsecret_proof: proof })), v = m.ok ? await m.json() : {}; if (!v.id) throw new No(403, 'Facebook did not confirm the login');
      return { sub: String(v.id) };
    },
  },
};
export const homesPath = p => p === '/homes' || photoPath(p) || /^\/(h|home|login|me|key|mcp|report|admin)(\/|$)/.test(p);
const reply = (o, origin, status = 200, more = {}) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...(origin ? { 'access-control-allow-origin': origin, vary: 'Origin' } : {}), ...more } });

export class Homes extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.sql = ctx.storage.sql; this.calls = new Map(); this.shots = new Map(); this.ips = new Map(); this.writes = new Map(); this.listCache = null;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS flow(state TEXT PRIMARY KEY, who TEXT, nonce TEXT, challenge TEXT, back TEXT, at INTEGER);
      CREATE TABLE IF NOT EXISTS done(code TEXT PRIMARY KEY, challenge TEXT, user TEXT, at INTEGER);
      CREATE TABLE IF NOT EXISTS session(token TEXT PRIMARY KEY, user TEXT, at INTEGER);
      CREATE TABLE IF NOT EXISTS home(id TEXT PRIMARY KEY, user TEXT UNIQUE, json TEXT, at INTEGER, hidden INTEGER DEFAULT 0, prev TEXT);
      CREATE TABLE IF NOT EXISTS key(user TEXT PRIMARY KEY, key TEXT UNIQUE);
      CREATE TABLE IF NOT EXISTS report(home TEXT, user TEXT, at INTEGER, PRIMARY KEY(home,user));
      CREATE TABLE IF NOT EXISTS apple(user TEXT PRIMARY KEY, token TEXT, at INTEGER);`);
    this.photos = new Photos(this.sql, No, secret);
  }
  rows(q, ...a) { return this.sql.exec(q, ...a).toArray(); }
  sweep(now) { for (const [t, l] of [['flow', 10 * MIN], ['done', 2 * MIN], ['session', LIFE], ['apple', LIFE]]) this.sql.exec(`DELETE FROM ${t} WHERE at<?`, now - l); this.photos.sweep(now); }
  limit(m, k, max, cap = 4096, win = MIN) {
    const now = Date.now(), c = m.get(k);
    if (!c || now - c.at > win) { if (c) m.delete(k); else if (m.size >= cap) m.delete(m.keys().next().value); m.set(k, { at: now, n: 1 }); return true; }
    return ++c.n <= max;
  }

  async fetch(req) {
    const url = new URL(req.url), o = req.headers.get('Origin') || '', origin = pages(this.env).includes(o) ? o : '', ip = ipOf(req);
    try {
      this.sweep(Date.now());
      if (url.pathname === '/admin' && req.method === 'POST') return await this.admin(req);
      if (/^\/work(\/|$)/.test(url.pathname) && req.method === 'POST') { await this.keyed(req, this.env.WORK_KEY); return reply(await this.photos.work(url.pathname, () => this.body(req))); }
      if (ip && !this.limit(this.ips, ip, +(this.env.PER_MINUTE || 240))) throw new No(429, 'Too fast');
      if (url.pathname.startsWith('/login/') && req.method === 'GET') return await this.login(url, ip);
      if (url.pathname.startsWith('/h/') && ['GET', 'HEAD'].includes(req.method)) return await this.card(url);
      if (url.pathname.startsWith('/mcp')) return await this.agent(req, url);
      if (!origin) throw new No(403, 'This page may not use the server');
      if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: { 'access-control-allow-origin': origin, 'access-control-allow-methods': 'GET,POST,PUT,DELETE', 'access-control-allow-headers': 'authorization,content-type', 'access-control-max-age': '86400', vary: 'Origin' } });
      return reply(await this.call(req, url.pathname, ip), origin);
    } catch (e) { if (!(e instanceof No)) console.error(e); return reply({ error: e instanceof No ? e.message : 'Something went wrong' }, origin, e.status || 500); }
  }
  async body(req, max = 80000) { const t = await req.text(); if (t.length > max) throw new No(413, 'Too much'); try { const q = JSON.parse(t); if (q && typeof q === 'object') return q; } catch {} throw new No(400, 'Not JSON'); }

  // ---------- logging in: the page makes a secret, and only the page that knows it can fetch the login
  async login(url, ip = '') {
    const [, , who, step] = url.pathname.split('/'), P = Object.hasOwn(LOGIN, who) ? LOGIN[who] : null, here = url.origin + '/login/' + who + '/svar', now = Date.now(); if (!P || !P.on(this.env)) throw new No(404, 'This login is not set up');
    if (!step) {
      const back = url.searchParams.get('back') || '', challenge = url.searchParams.get('challenge') || '', native = back === 'oslosim://login'; let b; try { b = native ? null : new URL(back); } catch {}
      if ((!native && (!b || !pages(this.env).includes(b.origin))) || !/^[0-9a-f]{64}$/.test(challenge)) throw new No(400, 'Start from the game');
      if (ip && !this.limit(this.ips, 'login:' + ip, +(this.env.LOGIN_PER_MINUTE || 60))) throw new No(429, 'Too many logins right now');
      if (this.rows('SELECT count(*) c FROM flow')[0].c >= 5000) this.sql.exec('DELETE FROM flow WHERE state IN (SELECT state FROM flow ORDER BY at LIMIT 500)');
      const state = secret(), nonce = secret(16); this.sql.exec('INSERT INTO flow VALUES(?,?,?,?,?,?)', state, who, nonce, challenge, native ? 'oslosim://login' : b.origin + b.pathname, now);
      return new Response(null, { status: 302, headers: { location: P.url(this.env, here, state, nonce), 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' } });
    }
    if (step !== 'svar') throw new No(404, 'Not found');
    const f = this.rows('DELETE FROM flow WHERE state=? AND who=? RETURNING *', url.searchParams.get('state') || '', who)[0]; if (!f) throw new No(400, 'That login has run out. Start again from the game');
    const to = h => new Response(null, { status: 302, headers: { location: f.back + '#' + h, 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' } }), code = url.searchParams.get('code'); if (!code) return to('login=no');
    let q; try { q = await P.who(this.env, code, here, f.nonce); } catch (e) { if (!(e instanceof No)) console.error(e); return to('login=no'); }
    const once = secret(), user = await hash(who + ':' + q.sub + ':' + (this.env.ID_SALT || '')); if (q.token) this.sql.exec('INSERT OR REPLACE INTO apple VALUES(?,?,?)', user, q.token, now); this.sql.exec('INSERT INTO done VALUES(?,?,?,?)', await hash(once), f.challenge, user, now); return to('login=' + once);
  }
  async user(req) { const t = /^Bearer ([0-9a-f]{64})$/.exec(req.headers.get('Authorization') || '')?.[1], s = t && this.rows('SELECT * FROM session WHERE token=?', await hash(t))[0]; if (!s) throw new No(401, 'Log in first'); return s; }
  mine(user) { const h = this.rows('SELECT id,json,hidden FROM home WHERE user=?', user)[0]; return h ? { ...JSON.parse(h.json), id: h.id, hidden: !!h.hidden } : null; }

  async call(req, path, ip = '') {
    const m = req.method + ' ' + path, now = Date.now();
    if (m === 'GET /homes') return this.listCache ??= { homes: this.rows('SELECT id,json FROM home WHERE hidden=0').map(r => { const { map, ...h } = JSON.parse(r.json); return { ...h, id: r.id }; }), login: Object.keys(LOGIN).filter(k => LOGIN[k].on(this.env)), photos: !!this.env.WORK_KEY, fronts: this.photos.all() };
    if (m === 'POST /login/done') {
      if (ip && !this.limit(this.ips, 'done:' + ip, +(this.env.LOGIN_PER_MINUTE || 60))) throw new No(429, 'Too many logins right now');
      const q = await this.body(req), d = this.rows('DELETE FROM done WHERE code=? RETURNING *', await hash(String(q.code)))[0]; if (!d || await hash(String(q.verifier)) !== d.challenge) throw new No(403, 'That login has run out. Try again');
      const token = secret(); this.sql.exec('INSERT INTO session VALUES(?,?,?)', await hash(token), d.user, now); return { token, home: this.mine(d.user) };
    }
    const s = await this.user(req);
    if (req.method !== 'GET' && path !== '/me/out' && !this.limit(this.writes, s.user, CALLS)) throw new No(429, 'Too fast. Wait a minute');
    if (photoPath(path)) { if (!this.env.WORK_KEY) throw new No(404, 'Photos are not read here yet'); const res = await this.photos.call(req, path, s.user, max => this.body(req, max)); if (path === '/front' && (req.method === 'POST' || req.method === 'DELETE')) this.listCache = null; return res; }
    if (m === 'GET /me') return { home: this.mine(s.user) };
    if (m === 'POST /me/out') { this.sql.exec('DELETE FROM session WHERE token=?', s.token); this.sql.exec('DELETE FROM apple WHERE user=? AND NOT EXISTS(SELECT 1 FROM session WHERE user=?)', s.user, s.user); return { ok: true }; }
    if (m === 'DELETE /me') { await this.forget(s.user); return { ok: true }; }
    if (m === 'POST /home') {
      const h = sound((await this.body(req)).house); if (this.mine(s.user)) throw new No(409, 'You already have a house. Remove it first');
      const R = this.rows('SELECT json FROM home'); if (R.length >= HOUSES) throw new No(429, 'The city is full'); if (R.some(r => meet(h, JSON.parse(r.json)))) throw new No(409, 'Somebody has already moved in here');
      this.sql.exec('INSERT INTO home(id,user,json,at) VALUES(?,?,?,?)', secret(8), s.user, JSON.stringify(h), now); this.listCache = null; return { home: this.mine(s.user) };
    }
    if (m === 'PUT /home') {
      if (!this.mine(s.user)) throw new No(404, 'You have no house here yet'); return { home: this.save(s.user, (await this.body(req)).design) };
    }
    if (m === 'DELETE /home') { const h = this.rows('DELETE FROM home WHERE user=? RETURNING id', s.user)[0]; if (h) { this.sql.exec('DELETE FROM report WHERE home=?', h.id); this.listCache = null; } this.sql.exec('DELETE FROM key WHERE user=?', s.user); return { ok: true }; }
    // the address an AI uses to build on this house, and nothing else. A new one replaces the old
    if (m === 'POST /key') { if (!this.mine(s.user)) throw new No(404, 'You have no house here yet'); const k = secret(24); this.sql.exec('INSERT OR REPLACE INTO key VALUES(?,?)', s.user, await hash(k)); return { key: k }; }
    if (m === 'DELETE /key') { this.sql.exec('DELETE FROM key WHERE user=?', s.user); return { ok: true }; }
    if (m === 'POST /report') {
      const id = String((await this.body(req)).id); if (!this.rows('SELECT 1 FROM home WHERE id=?', id).length) throw new No(404, 'That house is gone'); if (this.rows('SELECT count(*) c FROM report WHERE user=? AND at>?', s.user, now - DAY)[0].c >= 10) throw new No(429, 'That is enough reports for today');
      this.sql.exec('INSERT OR IGNORE INTO report VALUES(?,?,?)', id, s.user, now); if (this.rows('SELECT count(*) c FROM report WHERE home=?', id)[0].c >= REPORTS) { this.sql.exec('UPDATE home SET hidden=1 WHERE id=?', id); this.listCache = null; } return { ok: true };
    }
    throw new No(404, 'Not found');
  }
  // the whole account: everything that is kept about it, on every device. What Apple says does not stop it
  async forget(user) {
    const t = this.rows('SELECT token FROM apple WHERE user=?', user)[0]?.token; this.sql.exec('DELETE FROM report WHERE user=? OR home IN(SELECT id FROM home WHERE user=?)', user, user);
    for (const k of ['home', 'key', 'session', 'done', 'apple']) this.sql.exec(`DELETE FROM ${k} WHERE user=?`, user); this.photos.forget(user); this.calls.delete(user); this.writes.delete(user); this.listCache = null;
    if (t && LOGIN.apple.on(this.env)) try { await LOGIN.apple.end(this.env, t); } catch (e) { console.error(e); }
  }
  // the link people share: a page with a picture for the chat it is pasted in, which sends everybody else on to the house in the game
  async card(url) {
    const [, id, png] = /^\/h\/([0-9a-f]{16})(\.png)?$/.exec(url.pathname) || [], h = id && this.rows('SELECT json FROM home WHERE id=? AND hidden=0', id)[0], game = this.env.GAME || 'https://oslosim.no/';
    if (!h) return new Response(null, { status: 302, headers: { location: game, 'cache-control': 'no-store' } });
    if (png) {
      let s = this.shots.get(id);
      if (s?.json === h.json) { this.shots.delete(id); this.shots.set(id, s); }
      else { const q = JSON.parse(h.json); s = { json: h.json, png: b64(await picture(q.design, q.size)) }; if (!this.shots.has(id) && this.shots.size >= 200) this.shots.delete(this.shots.keys().next().value); this.shots.set(id, s); }
      return new Response(s.png, { headers: { 'content-type': 'image/png', 'cache-control': 'public, max-age=600' } });
    }
    const to = esc(game + '#hus=' + id), at = esc(url.origin + '/h/' + id), t = 'Come and see my house in Oslo', d = 'Built in Oslo Simulator, a free game in the real Oslo. Click to go straight there.', v = (h.json.length * 7 + JSON.parse(h.json).design.items.length).toString(36);
    return new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${t}</title><meta name="description" content="${d}"><meta property="og:title" content="${t}"><meta property="og:description" content="${d}"><meta property="og:type" content="website"><meta property="og:url" content="${at}"><meta property="og:image" content="${at}.png?${v}"><meta property="og:image:width" content="840"><meta property="og:image:height" content="420"><meta name="twitter:card" content="summary_large_image"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url=${to}"></head><body><p><a href="${to}">${t}</a></p></body></html>`, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=300', 'content-security-policy': "default-src 'none'; base-uri 'none'; frame-ancestors 'none'" } });
  }
  // the lot stays where it is: only the design changes, and the one before it is kept for undo
  save(user, design) {
    const h = this.rows('SELECT id,json FROM home WHERE user=?', user)[0], n = JSON.stringify(sound({ ...JSON.parse(h.json), design })); if (n !== h.json) { this.sql.exec('UPDATE home SET json=?,prev=?,at=? WHERE id=?', n, h.json, Date.now(), h.id); this.listCache = null; } return this.mine(user);
  }
  undo(user) { if (!this.rows('UPDATE home SET json=prev,prev=NULL,at=? WHERE user=? AND prev IS NOT NULL RETURNING id', Date.now(), user).length) return null; this.listCache = null; return this.mine(user); }
  // the key is in the address, since not every AI can send a header of its own; a header works too
  async agent(req, url) {
    const k = /^\/mcp\/([0-9a-f]{48})$/.exec(url.pathname)?.[1] || /^Bearer ([0-9a-f]{48})$/.exec(req.headers.get('Authorization') || '')?.[1], u = k && this.rows('SELECT user FROM key WHERE key=?', await hash(k))[0]?.user; if (!u) return refuse(404, 'This address is not in use. The owner can make a new one in the game');
    if (!this.limit(this.calls, u, CALLS, 2000)) return refuse(429, 'Too fast. Wait a minute');
    return mcp(req, { get: () => this.mine(u), save: d => this.save(u, d), undo: () => this.undo(u), render: () => this.limit(this.calls, 'r:' + u, RENDERS, 2000) });
  }
  async keyed(req, key) { if (!key || await hash(req.headers.get('Authorization') || '') !== await hash('Bearer ' + key)) throw new No(403, 'No'); }
  // hide, show or remove a house by hand: needs the secret ADMIN_KEY
  async admin(req) {
    await this.keyed(req, this.env.ADMIN_KEY); const q = await this.body(req), id = String(q.id);
    if (q.do === 'fronts') return reply({ fronts: this.photos.list() }); if (q.do === 'remove-front') { this.photos.remove(q); this.listCache = null; return reply({ ok: true }); }
    if (q.do === 'list') return reply({ homes: this.rows('SELECT id,hidden,(SELECT count(*) FROM report WHERE home=id) reports FROM home ORDER BY reports DESC LIMIT 200') });
    if (q.do === 'remove') { this.sql.exec('DELETE FROM key WHERE user=(SELECT user FROM home WHERE id=?)', id); this.sql.exec('DELETE FROM home WHERE id=?', id); } else if (q.do === 'hide' || q.do === 'show') this.sql.exec('UPDATE home SET hidden=? WHERE id=?', q.do === 'hide' ? 1 : 0, id); else throw new No(400, 'What?');
    if (q.do !== 'hide') this.sql.exec('DELETE FROM report WHERE home=?', id); this.listCache = null; return reply({ ok: true });
  }
}
