// Shared records for Oslo Simulator. One Durable Object holds everything and keeps a WebSocket open to each player.
// A browser is known by a random secret it made itself. Others only ever see a hash of it.
import { DurableObject } from 'cloudflare:workers';
import { N, FL, NF, checkLeg, checkFlight, costOf, valueOf, okPay, AM, FI, TX, BTS, BTL, SL, SB, HK, SP, PK, PO, okShift, okTaxi, okRaceT, okBall, okHockey, okSprint, okPenalty, cleanName, okName, keyOf, cleanVia } from './check.js';
import { homesPath } from './homes.js';
export { Homes } from './homes.js';
import HIDDEN from './hidden-names.json' with { type: 'json' };

const TOP = 10, KEEP = 5, NAMES = 12, MAX = 600000, PER_MINUTE = 90, LIVE_PER_MINUTE = 450;
const hidden = new Set(HIDDEN.map(n => keyOf(cleanName(n))));
const fin = (v, m = 1e5) => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= m ? Math.round(v * 100) / 100 : 0;
function cleanAt(p) {
  if (!p || typeof p !== 'object') return null;
  const n = cleanName(p.nm), o = { nm: okName(n) ? n : '', x: fin(p.x, 3e4), y: fin(p.y, 3e4), z: fin(p.z, 9e3), a: fin(p.a, 7), m: p.m | 0, ty: p.ty | 0, l: p.l | 0, c: fin(p.c, 9e4), n: p.n | 0, tot: fin(p.tot, 4e5), r: typeof p.r === 'string' && /^[0-9a-z]{2,16}$/.test(p.r) ? p.r : null };
  if (p.go && typeof p.go.id === 'string' && /^[0-9a-z]{2,16}$/.test(p.go.id)) o.go = { id: p.go.id, t: fin(p.go.t, 9e15) || Date.now() };
  return o;
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url), city = () => env.CITY.get(env.CITY.idFromName('oslo'), { locationHint: 'weur' });
    if (url.pathname === '/live') {
      if (req.headers.get('Upgrade')?.toLowerCase() !== 'websocket') return new Response('WebSocket only', { status: 426 });
      if (!env.PAGES.split(/[\s,]+/).includes(req.headers.get('Origin') || '')) return new Response('This page may not use the server', { status: 403 });
      return city().fetch(req);
    }
    if (homesPath(url.pathname)) return env.HOMES.get(env.HOMES.idFromName('oslo'), { locationHint: 'weur' }).fetch(req);
    if (url.pathname === '/') return Response.redirect(env.GAME, 302);
    if (url.pathname === '/status') return new Response('The Oslo Simulator server is running.\n', { headers: { 'content-type': 'text/plain; charset=utf-8' } });
    return new Response('Not found', { status: 404 });
  },
};

export class City extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS player(id TEXT, k TEXT, n TEXT, tot REAL DEFAULT 0, kr INTEGER DEFAULT 0, at INTEGER, PRIMARY KEY(id,k)) WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS leg(id TEXT, k TEXT, i INTEGER, t REAL, m TEXT, p TEXT, at INTEGER, PRIMARY KEY(id,k,i));
      CREATE INDEX IF NOT EXISTS leg_t ON leg(i,t);`);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }
  rows(q, ...a) { return this.sql.exec(q, ...a).toArray(); }

  async fetch(req) {
    const ip = req?.headers?.get('CF-Connecting-IP') || '', all = this.ctx.getWebSockets();
    if (all.length >= (+this.env?.MAX_WS || 2500)) return new Response('Too many players', { status: 429 });
    if (ip) { let n = 0; for (const w of all) if (w.deserializeAttachment?.()?.ip === ip && ++n >= (+this.env?.PER_IP_WS || 64)) return new Response('Too many connections', { status: 429 }); }
    const { 0: mine, 1: theirs } = new WebSocketPair();
    const pid = [...crypto.getRandomValues(new Uint8Array(6))].map(b => b.toString(16).padStart(2, '0')).join('');
    this.ctx.acceptWebSocket(theirs); theirs.serializeAttachment({ id: '', pid, ip, w: 0, c: 0, pw: 0, pc: 0, p: null });
    return new Response(null, { status: 101, webSocket: mine });
  }

  async webSocketMessage(ws, raw) {
    if (typeof raw !== 'string' || raw.length > MAX) return ws.close(1008, 'too much');
    const a = ws.deserializeAttachment(), now = Date.now(), live = raw.length < 500 && raw.startsWith('{"at":');
    if (live) { if (now - (a.pw || 0) > 60000) { a.pw = now; a.pc = 0; } a.pc = (a.pc || 0) + 1; ws.serializeAttachment(a); if (a.pc > LIVE_PER_MINUTE) return ws.close(1008, 'too much'); }
    else { if (now - a.w > 60000) { a.w = now; a.c = 0; } a.c++; ws.serializeAttachment(a); if (a.c > PER_MINUTE) return ws.close(1008, 'too much'); }
    let q; try { q = JSON.parse(raw); } catch { return ws.close(1007, 'not JSON'); }
    if (!q || typeof q !== 'object') return;
    if (typeof q.hi === 'string') {
      if (!/^[0-9a-f]{32}$/.test(q.hi)) return ws.close(1008, 'bad key');
      const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(q.hi)));
      a.id = [...h.slice(0, 10)].map(b => b.toString(16).padStart(2, '0')).join('');
      if (!a.pid) a.pid = [...crypto.getRandomValues(new Uint8Array(6))].map(b => b.toString(16).padStart(2, '0')).join('');
      ws.serializeAttachment(a);
      return this.tell(ws, { id: a.id, peer: a.pid, board: this.board(a.id), peers: this.peers(a.pid) });
    }
    if (!a.id) return;
    if ('at' in q) {
      if (q.at === null) { if (a.p) { a.p = null; ws.serializeAttachment(a); this.relay(ws, { left: a.pid }); } return; }
      const p = cleanAt(q.at); if (!p) return;
      const joined = !a.p; a.p = p; ws.serializeAttachment(a);
      return this.relay(ws, { peer: { peer: a.pid, by: a.id, presence: p }, joined });
    }
    if (q.ghost) {
      const gid = String(q.ghost.id || ''), gi = q.ghost.i | 0;
      if (!/^[0-9a-f]{20}$/.test(gid) || gi < 0 || gi >= FL + NF) return this.tell(ws, { ghost: q.ghost.q, t: 0, p: null });
      const r = this.rows('SELECT t,p FROM leg WHERE id=? AND i=? AND p IS NOT NULL ORDER BY t LIMIT 1', gid, gi)[0];
      return this.tell(ws, { ghost: q.ghost.q, t: r?.t ?? 0, p: r ? JSON.parse(r.p) : null });
    }
    if (q.save) {
      const no = [], changed = this.save(a.id, q.save, no);
      this.tell(ws, { saved: q.save.q, no });
      if (changed) this.everyone();
    }
  }
  leave(ws) { const a = ws.deserializeAttachment?.(); if (a?.p && a?.pid) { a.p = null; try { ws.serializeAttachment(a); } catch {} this.relay(ws, { left: a.pid }); } }
  webSocketClose(ws) { this.leave(ws); try { ws.close(); } catch {} }
  webSocketError(ws) { this.leave(ws); }
  tell(ws, m) { try { ws.send(JSON.stringify(m)); } catch {} }
  relay(from, m) { for (const ws of this.ctx.getWebSockets()) if (ws !== from && ws.deserializeAttachment?.()?.id) this.tell(ws, m); }
  peers(skip) {
    const out = [];
    for (const ws of this.ctx.getWebSockets()) { const a = ws.deserializeAttachment?.(); if (a?.id && a?.p && a.pid !== skip) out.push({ peer: a.pid, by: a.id, presence: a.p }); }
    return out;
  }
  everyone() {
    const top = this.top();
    for (const ws of this.ctx.getWebSockets()) { const id = ws.deserializeAttachment()?.id; if (id) this.tell(ws, { board: this.board(id, top) }); }
  }

  // one named player's new results. What cannot be right is left out and named in `no`
  save(id, s, no) {
    const n = cleanName(s.n), k = keyOf(n), now = Date.now(); if (!okName(n)) { no.push('name'); return false; }
    return this.ctx.storage.transactionSync(() => {
      const old = this.rows('SELECT tot,kr FROM player WHERE id=? AND k=?', id, k)[0];
      if (!old && this.rows('SELECT count(*) c FROM player WHERE id=?', id)[0].c >= NAMES) { no.push('too many names'); return false; }
      let ch = false;
      for (const g of Array.isArray(s.legs) ? s.legs.slice(0, N) : []) {
        const fly = g?.i >= FL, why = fly ? checkFlight(g.i - FL, g.t, g.p) : checkLeg(g?.i, g?.t, g?.p); if (why) { no.push('leg ' + ((g?.i | 0) + 1) + ': ' + why); continue; }
        const was = this.rows('SELECT t FROM leg WHERE id=? AND k=? AND i=?', id, k, g.i)[0]; const cost = fly ? costOf(g.i - FL, g.t) : g.t; if (was && was.t <= cost) continue;
        this.sql.exec('INSERT OR REPLACE INTO leg VALUES(?,?,?,?,?,?,?)', id, k, g.i, Math.round(cost * 10) / 10, cleanVia(g.m), g.i === FL + 3 ? null : JSON.stringify(g.p.map(Math.round)), now);
        // only the fastest routes are kept, the rest would never be shown
        this.sql.exec('UPDATE leg SET p=NULL WHERE i=? AND p IS NOT NULL AND t>(SELECT max(t) FROM (SELECT t FROM leg WHERE i=? ORDER BY t LIMIT ?))', g.i, g.i, KEEP); ch = true;
      }
      let tot = old?.tot || 0, kr = old?.kr || 0;
      if (typeof s.tot === 'number' && s.tot > 0 && s.tot < 360000 && (!tot || s.tot < tot)) {
        const q = this.rows('SELECT count(*) c, sum(t) s FROM leg WHERE id=? AND k=? AND i<?', id, k, N)[0];
        if (q.c === N && s.tot >= q.s - 0.6) { tot = Math.round(s.tot * 10) / 10; ch = true; } else no.push('total');
      }
      if (s.kr > kr) { if (okPay(s.kr, s.clog)) { kr = s.kr; ch = true; } else no.push('shift'); }
      if (typeof s.am === 'number') {
        const was = this.rows('SELECT t FROM leg WHERE id=? AND k=? AND i=?', id, k, AM)[0];
        if (!okShift(s.am)) no.push('ambulance shift');
        else if (!was || costOf(4, s.am) < was.t) { this.sql.exec('INSERT OR REPLACE INTO leg VALUES(?,?,?,?,?,?,?)', id, k, AM, costOf(4, s.am), '', null, now); ch = true; }
      }
      for (const [val, slot, ok, hi, tag] of [[s.fi, FI, okShift, true, 'fire shift'], [s.po, PO, okShift, true, 'police shift'], [s.tx, TX, okTaxi, true, 'taxi shift'], [s.bts, BTS, okRaceT, false, 'fjord short'], [s.btl, BTL, okRaceT, false, 'fjord long'], [s.sl, SL, okRaceT, false, 'sled race'], [s.sb, SB, okBall, true, 'slåball'], [s.hk, HK, okHockey, true, 'hockey'], [s.sp, SP, okSprint, false, 'sprint'], [s.pk, PK, okPenalty, true, 'penalty']]) {
        if (typeof val !== 'number') continue;
        if (!ok(val)) { no.push(tag); continue; }
        const cost = hi ? costOf(4, val) : slot === SP ? Math.round(val * 100) / 100 : Math.round(val * 10) / 10, was = this.rows('SELECT t FROM leg WHERE id=? AND k=? AND i=?', id, k, slot)[0];
        if (!was || cost < was.t) { this.sql.exec('INSERT OR REPLACE INTO leg VALUES(?,?,?,?,?,?,?)', id, k, slot, cost, '', null, now); ch = true; }
      }
      if (ch) this.sql.exec('INSERT INTO player VALUES(?,?,?,?,?,?) ON CONFLICT(id,k) DO UPDATE SET tot=excluded.tot,kr=excluded.kr,at=excluded.at', id, k, n, tot, kr, now);
      return ch;
    });
  }

  // everybody who is among the best at something
  top() {
    const S = new Set(), add = r => { let c = 0; for (const v of r) { if (hidden.has(v.k)) continue; S.add(v.id + ' ' + v.k); if (++c >= TOP) break; } }, lim = TOP + hidden.size;
    for (let i = 0; i <= PO; i++) if (i < N || i >= FL) add(this.rows('SELECT id,k FROM leg WHERE i=? ORDER BY t LIMIT ?', i, lim));
    add(this.rows('SELECT id,k FROM player WHERE tot>0 ORDER BY tot LIMIT ?', lim)); add(this.rows('SELECT id,k FROM player WHERE kr>0 ORDER BY kr DESC LIMIT ?', lim));
    return [...S].map(v => this.one(v.slice(0, 20), v.slice(21)));
  }
  one(id, k) {
    const q = this.rows('SELECT n,tot,kr FROM player WHERE id=? AND k=?', id, k)[0], l = Array(N).fill(0), m = Array(N).fill(''), fl = Array(NF).fill(0); let am = 0, fi = 0, po = 0, tx = 0, bts = 0, btl = 0, sl = 0, sb = 0, hk = 0, sp = 0, pk = 0;
    for (const g of this.rows('SELECT i,t,m FROM leg WHERE id=? AND k=?', id, k)) if (g.i === AM) am = valueOf(4, g.t); else if (g.i === FI) fi = valueOf(4, g.t); else if (g.i === PO) po = valueOf(4, g.t); else if (g.i === TX) tx = valueOf(4, g.t); else if (g.i === BTS) bts = g.t; else if (g.i === BTL) btl = g.t; else if (g.i === SL) sl = g.t; else if (g.i === SB) sb = valueOf(4, g.t); else if (g.i === HK) hk = valueOf(4, g.t); else if (g.i === SP) sp = g.t; else if (g.i === PK) pk = valueOf(4, g.t); else if (g.i >= FL) fl[g.i - FL] = Math.round(valueOf(g.i - FL, g.t) * 10) / 10; else { l[g.i] = g.t; m[g.i] = g.m; }
    return { id, k, n: q.n, l, m, tot: q.tot, kr: q.kr, am, fi, po, tx, bts, btl, sl, sb, hk, sp, pk, fl };
  }
  // the best, and always this browser's own players
  board(id, top = this.top()) {
    const out = {}; for (const v of top) if (v.id !== id) (out[v.id] ??= []).push(v);
    out[id] = this.rows('SELECT k FROM player WHERE id=?', id).map(r => this.one(id, r.k));
    for (const i in out) out[i] = out[i].map(({ id, k, ...v }) => v);
    return out;
  }
}
