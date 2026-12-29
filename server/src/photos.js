// Fronts of buildings, read from photos that players take. A photo waits here until the reader (server/photos/reader.py) fetches it, and is deleted as soon as the answer is in.
// The player who took it sees the result and decides. Then everyone sees it: the latest approved one for each building.
// The colour always comes from the photo; the player may only correct the kind of front. Off until the secret WORK_KEY is set.
const MIN = 60e3, DAY = 864e5, WAIT = 30 * MIN, SIZE = 400000, A_DAY = 30, QUEUE = 200, STYLES = ['wood', 'plaster', 'shops', 'office'], GRID = [-7000, -8000, 12000, 8000];
export const PHOTO_BODY = SIZE + 1000, photoPath = p => /^\/(photo|front|work)(\/|$)/.test(p);

export class Photos {
  constructor(sql, No, secret) {
    this.rows = (q, ...a) => sql.exec(q, ...a).toArray(); this.No = No; this.secret = secret;
    sql.exec(`CREATE TABLE IF NOT EXISTS photo(id TEXT PRIMARY KEY, user TEXT, x REAL, y REAL, jpeg TEXT, state TEXT, style TEXT, wall TEXT, why TEXT, at INTEGER, fetched INTEGER DEFAULT 0, lat REAL, lon REAL, dir REAL, time INTEGER);
      CREATE TABLE IF NOT EXISTS front(x REAL, y REAL, user TEXT, style TEXT, wall TEXT, at INTEGER, lat REAL, lon REAL, dir REAL, time INTEGER, PRIMARY KEY(x,y,user));`);
  }
  sweep(now) { this.rows("UPDATE photo SET jpeg=NULL,state='no',why='Nobody was there to read the photo. Try again later' WHERE state='waiting' AND at<?", now - WAIT); this.rows('DELETE FROM photo WHERE at<?', now - DAY); }
  all() { return this.rows('SELECT x,y,style,wall,max(at) FROM front GROUP BY x,y').map(f => [f.x, f.y, f.style, f.wall]); }
  place(q) { const p = q?.at; if (!Array.isArray(p) || p.length !== 2 || !p.every(v => typeof v === 'number' && isFinite(v)) || p[0] < GRID[0] || p[1] < GRID[1] || p[0] > GRID[2] || p[1] > GRID[3]) throw new this.No(400, 'That is not a place in the city'); return p.map(v => Math.round(v * 10) / 10); }

  // where the camera stood, which way it pointed and when, as far as the photo says so. Kept with the building for us, never given to other players or to the reader
  taken(t) { const n = (v, a, b) => typeof v === 'number' && v >= a && v <= b ? v : null, lat = n(t?.lat, 59.7, 60.2), lon = n(t?.lon, 10.4, 11.2), time = n(t?.time, 6e11, Date.now() + DAY); return [lat === null || lon === null ? null : lat, lat === null ? null : lon, n(t?.dir, 0, 360), time && Math.round(time)]; }

  // what a player who has logged in may do
  async call(req, path, user, body) {
    const No = this.No, m = req.method + ' ' + path, now = Date.now();
    if (m === 'POST /photo') {
      const q = await body(PHOTO_BODY), [x, y] = this.place(q), j = q.jpeg; if (typeof j !== 'string' || j.length > SIZE || !/^\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(j)) throw new No(400, 'That is not a photo we can use');
      if (this.rows('SELECT count(*) c FROM photo WHERE user=?', user)[0].c >= A_DAY) throw new No(429, 'That is enough photos for today'); if (this.rows("SELECT count(*) c FROM photo WHERE state='waiting'")[0].c >= QUEUE) throw new No(429, 'Many photos are waiting. Try again later');
      // a new photo takes the place of one that is still waiting
      this.rows("UPDATE photo SET jpeg=NULL,state='no',why='Replaced by a newer photo' WHERE user=? AND state='waiting'", user);
      const id = this.secret(8); this.rows("INSERT INTO photo(id,user,x,y,jpeg,state,at,lat,lon,dir,time) VALUES(?,?,?,?,?,'waiting',?,?,?,?,?)", id, user, x, y, j, now, ...this.taken(q.taken)); return { id };
    }
    const id = /^\/photo\/([0-9a-f]{16})$/.exec(path)?.[1];
    if (id && req.method === 'GET') { const p = this.rows('SELECT state,style,wall,why FROM photo WHERE id=? AND user=?', id, user)[0]; if (!p) throw new No(404, 'That photo is gone'); return p; }
    if (id && req.method === 'DELETE') { this.rows("UPDATE photo SET jpeg=NULL,state='no',why='' WHERE id=? AND user=?", id, user); return { ok: true }; }
    if (m === 'POST /front') {
      const q = await body(), p = this.rows("SELECT * FROM photo WHERE id=? AND user=? AND state='read'", String(q.photo), user)[0]; if (!p) throw new No(404, 'That photo is gone'); const style = q.style ?? p.style; if (!STYLES.includes(style)) throw new No(400, 'There is no such front');
      this.rows('INSERT OR REPLACE INTO front VALUES(?,?,?,?,?,?,?,?,?,?)', p.x, p.y, user, style, p.wall, now, p.lat, p.lon, p.dir, p.time); this.rows("UPDATE photo SET state='used' WHERE id=?", p.id); return { fronts: this.all() };
    }
    // taking it back: the one somebody else approved before comes back, or the front from the map
    if (m === 'DELETE /front') { const [x, y] = this.place(await body()); this.rows('DELETE FROM front WHERE x=? AND y=? AND user=?', x, y, user); return { fronts: this.all() }; }
    throw new No(404, 'Not found');
  }
  // what the reader does: fetch the oldest photo, and send the answer. If it stops halfway, another gets the same photo after two minutes
  async work(path, body) {
    const now = Date.now(), id = /^\/work\/([0-9a-f]{16})$/.exec(path)?.[1];
    if (path === '/work') { const p = this.rows("UPDATE photo SET fetched=? WHERE id=(SELECT id FROM photo WHERE state='waiting' AND fetched<? ORDER BY at LIMIT 1) RETURNING id,jpeg", now, now - 2 * MIN)[0]; return p || {}; }
    if (!id) throw new this.No(404, 'Not found'); const q = await body(), good = STYLES.includes(q.style) && /^#[0-9a-f]{6}$/.test(q.wall);
    if (!good && typeof q.no !== 'string') throw new this.No(400, 'What?');
    this.rows("UPDATE photo SET jpeg=NULL,state=?,style=?,wall=?,why=? WHERE id=? AND state='waiting'", good ? 'read' : 'no', good ? q.style : null, good ? q.wall : null, good ? null : q.no.slice(0, 120), id); return { ok: true };
  }
  // when an account is deleted: its photos, and the fronts it has approved
  forget(user) { this.rows('DELETE FROM photo WHERE user=?', user); this.rows('DELETE FROM front WHERE user=?', user); }
  // by hand: every approved front, and taking away all of them for one building
  list() { return this.rows('SELECT x,y,style,wall,at,lat,lon,dir,time FROM front ORDER BY at DESC LIMIT 500'); }
  remove(q) { const [x, y] = this.place(q); this.rows('DELETE FROM front WHERE x=? AND y=?', x, y); }
}
