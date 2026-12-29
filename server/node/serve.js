// The shared houses and the AI address on an ordinary Linux server: Node 22.13 or later, one database file, nothing to install.
// Settings come from the environment, see oslosim-hus.service. It listens only on this machine, on SOCKET (a file) or PORT; a web server in front brings HTTPS.
import http from 'node:http'; import fs from 'node:fs'; import { registerHooks } from 'node:module'; import { DatabaseSync } from 'node:sqlite';
registerHooks({ resolve: (name, ctx, next) => name === 'cloudflare:workers' ? { url: new URL('./cloudflare.js', import.meta.url).href, shortCircuit: true } : next(name, ctx) });
const { Homes, homesPath } = await import('../src/homes.js'), { PHOTO_BODY } = await import('../src/photos.js');

const env = process.env, PUBLIC = new URL(env.PUBLIC_URL).origin, MAX = 80000, PER_MINUTE = +env.PER_MINUTE || 240;
const db = new DatabaseSync(env.DATABASE || 'homes.db'); db.exec('PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL; PRAGMA busy_timeout=3000; PRAGMA secure_delete=ON;');
const known = new Map(), run = (q, a) => { if (/^\s*CREATE/.test(q)) { db.exec(q); return []; } let s = known.get(q); if (!s) known.set(q, s = db.prepare(q)); return s.all(...a); };
const homes = new Homes({ storage: { sql: { exec(q, ...a) { const r = run(q, a); return { toArray: () => r }; } } } }, env);

// photos that nobody read are deleted on time, also when no one is playing, and what has been deleted does not stay behind in the log of the database
setInterval(() => { try { homes.sweep(Date.now()); db.exec('PRAGMA wal_checkpoint(TRUNCATE)'); } catch (e) { console.error(e); } }, 60e3).unref();

// two plain pages, which Google asks for before everyone may log in
const HEAD = '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Oslo Simulator: your house</title><style>:root{color-scheme:dark}body{margin:0;background:#0c1016;color:#e8edf2;font:17px/1.55 system-ui,sans-serif}main{max-width:60ch;margin:0 auto;padding:56px 20px}h1{font-size:34px;line-height:1.15}a{color:#ffd23c}</style>';
const PAGE = { '/': HEAD + `<main><h1>Oslo Simulator</h1><p>Oslo Simulator is a free browser game set in the real Oslo. In it you can pick a house, build it the way you like and show it to everyone.</p><p>This server keeps the shared houses. You log in with Google so that each person has one house. We ask only for the ID of your account, not your name or e-mail.</p><p><a href="${env.GAME || 'https://akselfridstrom-dotcom.github.io/Oslosim/'}">Play the game</a> · <a href="/privacy">Privacy</a></p></main></html>` };
try { PAGE['/privacy'] = fs.readFileSync(new URL('../../privacy.html', import.meta.url), 'utf8').replaceAll('href="./"', 'href="/"'); } catch { console.warn('privacy.html is missing'); }

// calls a minute from one address; the web server in front tells whose they are
let calls = new Map(); setInterval(() => { calls = new Map(); }, 60e3).unref();
const say = (res, status, text) => { res.writeHead(status, { 'content-type': 'text/plain; charset=utf-8' }); res.end(text + '\n'); };
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, PUBLIC); if (url.pathname === '/status') return say(res, 200, 'The Oslo Simulator houses are running.'); if (url.origin === PUBLIC && Object.hasOwn(PAGE, url.pathname) && ['GET', 'HEAD'].includes(req.method)) { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'max-age=300', 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'" }); return res.end(PAGE[url.pathname]); }
    if (url.origin !== PUBLIC || !homesPath(url.pathname)) return say(res, 404, 'Not found');
    const trust = !!(env.SOCKET || env.TRUST_PROXY === '1'), who = String((trust && req.headers['x-forwarded-for']) || req.socket.remoteAddress || '').split(',').at(-1).trim();
    if (!calls.has(who) && calls.size >= 10000) calls.delete(calls.keys().next().value);
    const n = (calls.get(who) || 0) + 1; calls.set(who, n); if (n > PER_MINUTE) return say(res, 429, 'Too fast');
    let size = 0; const parts = []; for await (const p of req) { if ((size += p.length) > (url.pathname === '/photo' ? PHOTO_BODY : MAX)) { res.setHeader('connection', 'close'); return say(res, 413, 'Too much'); } parts.push(p); }
    const headers = new Headers(); for (const k of ['origin', 'authorization', 'content-type']) if (req.headers[k]) headers.set(k, req.headers[k]); if (who) headers.set('cf-connecting-ip', who);
    const out = await homes.fetch(new Request(url, { method: req.method, headers, body: ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(parts) }));
    res.writeHead(out.status, Object.fromEntries(out.headers)); res.end(Buffer.from(await out.arrayBuffer()));
  } catch (e) { console.error(e); if (!res.headersSent) say(res, 500, 'Something went wrong'); else res.end(); }
});
server.requestTimeout = 15e3; server.headersTimeout = 10e3; server.maxConnections = 500;
const ready = () => { if (env.SOCKET) fs.chmodSync(env.SOCKET, parseInt(env.SOCKET_MODE || '660', 8)); console.log('Houses at ' + PUBLIC); };
if (env.SOCKET) { fs.rmSync(env.SOCKET, { force: true }); server.listen(env.SOCKET, ready); } else server.listen(+env.PORT || 8790, '127.0.0.1', ready);
for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => { server.close(() => { db.close(); process.exit(0); }); server.closeIdleConnections(); setTimeout(() => process.exit(0), 4000).unref(); });
